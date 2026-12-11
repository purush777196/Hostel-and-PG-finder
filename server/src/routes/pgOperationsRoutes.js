import { Router } from 'express';
import Lease from '../models/Lease.js';
import RentInvoice from '../models/RentInvoice.js';
import MaintenanceTicket from '../models/MaintenanceTicket.js';
import Housekeeping from '../models/Housekeeping.js';
import MessAttendance from '../models/MessAttendance.js';
import LaundrySlot from '../models/LaundrySlot.js';
import Parcel from '../models/Parcel.js';
import RoomTransfer from '../models/RoomTransfer.js';
import MoveOutSettlement from '../models/MoveOutSettlement.js';
import RoomInspection from '../models/RoomInspection.js';
import EmergencyContact from '../models/EmergencyContact.js';
import SosAlert from '../models/SosAlert.js';
import Outpass from '../models/Outpass.js';
import ParkingPermit from '../models/ParkingPermit.js';
import ApplianceRental from '../models/ApplianceRental.js';
import WifiDevice from '../models/WifiDevice.js';
import Announcement from '../models/Announcement.js';
import {
  calculateProratedRent,
  evaluateNoticePeriod,
  calculateDepositRefund,
} from '../utils/leaseHelper.js';
import { buildMonthlyInvoiceSummary, calculateLateFee } from '../utils/rentInvoiceHelper.js';
import { calculateMeterUsage, splitUtilityBill } from '../utils/utilitySplitHelper.js';
import {
  validateMaintenanceTicket,
  canTransitionTicketStatus,
  evaluateTicketSla,
} from '../utils/maintenanceHelper.js';
import {
  validateCleaningRequest,
  summarizeHousekeepingProgress,
} from '../utils/housekeepingHelper.js';
import {
  canOptOutOfMeal,
  summarizeMealHeadcount,
  calculateMessRebate,
} from '../utils/messAttendanceHelper.js';
import {
  validateLaundryBooking,
  summarizeMachineAvailability,
} from '../utils/laundrySlotHelper.js';
import {
  validateParcelEntry,
  evaluateUnclaimedParcels,
  canMarkParcelPickedUp,
} from '../utils/parcelLogHelper.js';
import {
  validateRoomTransferRequest,
  calculateTransferRentAdjustment,
  calculateTransferDepositAdjustment,
} from '../utils/roomTransferHelper.js';
import {
  evaluateMoveOutNotice,
  calculateDepositSettlement,
} from '../utils/moveOutSettlementHelper.js';
import {
  validateInspectionChecklist,
  compareRoomInspections,
} from '../utils/roomInspectionHelper.js';
import {
  validateEmergencyContact,
  classifySosAlert,
  summarizeActiveSosAlerts,
} from '../utils/emergencySosHelper.js';
import {
  validateLeaveOutpassRequest,
  summarizeNightRollCall,
} from '../utils/leaveOutpassHelper.js';
import {
  validateParkingPermitRequest,
  summarizeParkingOccupancy,
} from '../utils/parkingSlotHelper.js';
import {
  validateApplianceRental,
  calculateApplianceRentalSummary,
} from '../utils/applianceRentalHelper.js';
import {
  validateWifiDeviceRegistration,
  calculateWifiUsageSummary,
} from '../utils/wifiAccessHelper.js';
import {
  validateVisitorRequest,
  evaluateGateCurfewStatus,
} from '../utils/visitorPassHelper.js';
import { buildNotificationPayload, summarizeUnreadNotifications, shouldTriggerRentReminder } from '../utils/notificationHelper.js';

const router = Router();

// ==================== LEASES ====================
router.get('/leases', async (req, res) => {
  try {
    const { tenantId, propertyId, status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [leases, total] = await Promise.all([
      Lease.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).populate('propertyId', 'name'),
      Lease.countDocuments(query),
    ]);

    res.json({ success: true, data: leases, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/leases', async (req, res) => {
  try {
    const lease = await Lease.create(req.body);
    res.status(201).json({ success: true, data: lease });
  } catch (err) {
    res.status(400).json({ error: err.message, errors: err.errors ? Object.values(err.errors).map(e => e.message) : undefined });
  }
});

// ==================== RENT INVOICES ====================
router.get('/invoices', async (req, res) => {
  try {
    const { tenantId, propertyId, leaseId, status, billingMonth, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (leaseId) query.leaseId = leaseId;
    if (status) query.status = status;
    if (billingMonth) query.billingMonth = billingMonth;

    const skip = (Number(page) - 1) * Number(limit);
    const [invoices, total] = await Promise.all([
      RentInvoice.find(query).sort({ billingMonth: -1 }).skip(skip).limit(Number(limit)),
      RentInvoice.countDocuments(query),
    ]);

    res.json({ success: true, data: invoices, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/invoices', async (req, res) => {
  try {
    const invoice = await RentInvoice.create(req.body);
    res.status(201).json({ success: true, data: invoice });
  } catch (err) {
    res.status(400).json({ error: err.message, errors: err.errors ? Object.values(err.errors).map(e => e.message) : undefined });
  }
});

router.patch('/invoices/:id/pay', async (req, res) => {
  try {
    const { amount, method, reference, notes } = req.body;
    const invoice = await RentInvoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const newAmountPaid = (invoice.amountPaid || 0) + Number(amount);
    const lateFeeResult = calculateLateFee({ dueDate: invoice.dueDate, paymentDate: new Date() });
    const summary = buildMonthlyInvoiceSummary({
      baseRent: invoice.baseRent,
      foodCharges: invoice.foodCharges,
      electricityCharges: invoice.electricityCharges,
      lateFee: lateFeeResult.valid ? lateFeeResult.lateFeeAmount : 0,
      discount: invoice.discount,
      amountPaid: newAmountPaid,
      isOverdue: lateFeeResult.valid && lateFeeResult.daysPastDue > 5,
    });

    invoice.amountPaid = newAmountPaid;
    invoice.status = summary.status;
    invoice.payments.push({ amount: Number(amount), method, reference, notes, paidAt: new Date() });
    await invoice.save();

    res.json({ success: true, data: invoice });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== UTILITY SPLITS ====================
router.post('/utilities/split', async (req, res) => {
  try {
    const { type, totalAmount, occupants, previousReading, currentReading, ratePerUnit, freeUnits, fixedCharge } = req.body;

    let totalBill;
    if (type === 'electricity' || type === 'water') {
      const meterResult = calculateMeterUsage({ previousReading, currentReading, ratePerUnit, freeUnits, fixedCharge });
      if (!meterResult.valid) return res.status(400).json({ error: meterResult.error });
      totalBill = meterResult.totalBill;
    } else {
      totalBill = totalAmount;
    }

    const splitResult = splitUtilityBill({ totalAmount: totalBill, occupants });
    res.json({ success: true, data: splitResult });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== MAINTENANCE TICKETS ====================
router.get('/maintenance', async (req, res) => {
  try {
    const { tenantId, propertyId, status, category, priority, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (status) query.status = status;
    if (category) query.category = category;
    if (priority) query.priority = priority;

    const skip = (Number(page) - 1) * Number(limit);
    const [tickets, total] = await Promise.all([
      MaintenanceTicket.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      MaintenanceTicket.countDocuments(query),
    ]);

    res.json({ success: true, data: tickets, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/maintenance', async (req, res) => {
  try {
    const validation = validateMaintenanceTicket(req.body);
    if (!validation.valid) return res.status(400).json({ error: 'Validation failed', errors: validation.errors });

    const slaResult = evaluateTicketSla({ createdAt: new Date(), priority: validation.normalized.priority, status: 'open' });
    const ticket = await MaintenanceTicket.create({
      ...validation.normalized,
      tenantId: req.body.tenantId,
      propertyId: req.body.propertyId,
      roomId: req.body.roomId,
      slaDeadline: slaResult.valid ? new Date(slaResult.deadline) : undefined,
    });

    res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/maintenance/:id/status', async (req, res) => {
  try {
    const { status, resolutionNotes } = req.body;
    const ticket = await MaintenanceTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

    if (!canTransitionTicketStatus(ticket.status, status)) {
      return res.status(400).json({ error: `Cannot transition from ${ticket.status} to ${status}` });
    }

    ticket.status = status;
    if (resolutionNotes) ticket.resolutionNotes = resolutionNotes;
    if (status === 'resolved') ticket.resolvedAt = new Date();
    if (status === 'closed') ticket.closedAt = new Date();

    const slaResult = evaluateTicketSla({ createdAt: ticket.createdAt, priority: ticket.priority, status }, new Date());
    if (slaResult.valid) {
      ticket.isOverdue = slaResult.isOverdue;
      ticket.hoursOverdue = slaResult.hoursOverdue;
    }

    await ticket.save();
    res.json({ success: true, data: ticket });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== HOUSEKEEPING ====================
router.get('/housekeeping', async (req, res) => {
  try {
    const { tenantId, propertyId, status, scheduledDate, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (status) query.status = status;
    if (scheduledDate) query.scheduledDate = scheduledDate;

    const skip = (Number(page) - 1) * Number(limit);
    const [requests, total] = await Promise.all([
      Housekeeping.find(query).sort({ scheduledDate: 1, slot: 1 }).skip(skip).limit(Number(limit)),
      Housekeeping.countDocuments(query),
    ]);

    res.json({ success: true, data: requests, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/housekeeping', async (req, res) => {
  try {
    const existing = await Housekeeping.find({
      propertyId: req.body.propertyId,
      scheduledDate: req.body.scheduledDate,
      status: { $in: ['scheduled', 'in_progress'] },
    }).lean();

    const validation = validateCleaningRequest({
      ...req.body,
      existingRequests: existing,
    });

    if (!validation.valid) return res.status(400).json({ error: 'Validation failed', errors: validation.errors });

    const request = await Housekeeping.create({
      ...validation.request,
      propertyId: req.body.propertyId,
    });
    res.status(201).json({ success: true, data: request });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/housekeeping/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const request = await Housekeeping.findById(req.params.id);
    if (!request) return res.status(404).json({ error: 'Housekeeping request not found' });

    request.status = status;
    if (status === 'completed') {
      request.completedAt = new Date();
      request.completedBy = req.body.completedBy;
    }
    await request.save();
    res.json({ success: true, data: request });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/housekeeping/summary', async (req, res) => {
  try {
    const { propertyId, targetDate, totalRooms } = req.query;
    const requests = await Housekeeping.find({ propertyId, scheduledDate: targetDate }).lean();
    const summary = summarizeHousekeepingProgress({ totalRooms: Number(totalRooms), requests, targetDate });
    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== MESS ATTENDANCE ====================
router.get('/mess/attendance', async (req, res) => {
  try {
    const { tenantId, propertyId, mealDate, mealSlot, page = 1, limit = 50 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (mealDate) query.mealDate = mealDate;
    if (mealSlot) query.mealSlot = mealSlot;

    const skip = (Number(page) - 1) * Number(limit);
    const [records, total] = await Promise.all([
      MessAttendance.find(query).sort({ mealDate: -1, mealSlot: 1 }).skip(skip).limit(Number(limit)),
      MessAttendance.countDocuments(query),
    ]);

    res.json({ success: true, data: records, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/mess/attendance', async (req, res) => {
  try {
    const { tenantId, propertyId, mealDate, mealSlot, optedOut } = req.body;

    const canOptOut = canOptOutOfMeal({ mealDate, mealSlot, cutoffHoursBefore: 2 }, new Date());
    if (optedOut && !canOptOut.allowed) {
      return res.status(400).json({ error: 'Cutoff time passed for opting out of this meal' });
    }

    const record = await MessAttendance.findOneAndUpdate(
      { tenantId, mealDate, mealSlot },
      { tenantId, propertyId, mealDate, mealSlot, optedOut, optedOutAt: optedOut ? new Date() : null },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({ success: true, data: record });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/mess/summary', async (req, res) => {
  try {
    const { propertyId, targetDate, mealSlot, totalActiveResidents } = req.query;
    const optOuts = await MessAttendance.find({ propertyId, mealDate: targetDate, mealSlot }).lean();
    const summary = summarizeMealHeadcount({ totalActiveResidents: Number(totalActiveResidents), optOuts, targetDate, mealSlot });
    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== LAUNDRY SLOTS ====================
router.get('/laundry/slots', async (req, res) => {
  try {
    const { tenantId, propertyId, machineId, bookingDate, status, page = 1, limit = 50 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (machineId) query.machineId = machineId;
    if (bookingDate) query.bookingDate = bookingDate;
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [slots, total] = await Promise.all([
      LaundrySlot.find(query).sort({ bookingDate: 1, slot: 1 }).skip(skip).limit(Number(limit)),
      LaundrySlot.countDocuments(query),
    ]);

    res.json({ success: true, data: slots, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/laundry/slots', async (req, res) => {
  try {
    const existing = await LaundrySlot.find({ propertyId: req.body.propertyId }).lean();
    const validation = validateLaundryBooking({ ...req.body, existingBookings: existing });
    if (!validation.valid) {
      const status = validation.error === 'Selected machine is already booked for this slot' ? 409 : 400;
      return res.status(status).json({ success: false, error: validation.error || 'Validation failed', errors: validation.errors });
    }

    const slot = await LaundrySlot.create({
      ...validation.booking,
      propertyId: req.body.propertyId,
      bookingDate: validation.booking.date,
    });
    res.status(201).json({ success: true, data: slot });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/laundry/slots/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const slot = await LaundrySlot.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: 'Laundry slot not found' });

    slot.status = status;
    if (status === 'completed') slot.completedAt = new Date();
    await slot.save();
    res.json({ success: true, data: slot });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== GATE PARCEL LOG ====================
router.get('/parcels', async (req, res) => {
  try {
    const { tenantId, propertyId, status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [parcels, total] = await Promise.all([
      Parcel.find(query).sort({ receivedAt: -1 }).skip(skip).limit(Number(limit)),
      Parcel.countDocuments(query),
    ]);

    res.json({ success: true, data: parcels, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/parcels', async (req, res) => {
  try {
    const validation = validateParcelEntry(req.body);
    if (!validation.valid) return res.status(400).json({ error: 'Validation failed', errors: validation.errors });

    const parcel = await Parcel.create({
      ...validation.entry,
      tenantId: req.body.recipientId,
      propertyId: req.body.propertyId,
    });
    res.status(201).json({ success: true, data: parcel });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/parcels/:id/pickup', async (req, res) => {
  try {
    const { claimedById } = req.body;
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ error: 'Parcel not found' });

    const canPickup = canMarkParcelPickedUp({ status: parcel.status, recipientId: parcel.recipientId, claimedById });
    if (!canPickup.allowed) return res.status(400).json({ error: canPickup.reason });

    parcel.status = canPickup.nextStatus;
    parcel.pickedUpAt = new Date();
    parcel.pickedUpBy = claimedById;
    await parcel.save();

    res.json({ success: true, data: parcel });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/parcels/overdue', async (req, res) => {
  try {
    const { propertyId, maxRetentionHours = 72, perishableRetentionHours = 6 } = req.query;
    const parcels = await Parcel.find({ propertyId }).lean();
    const result = evaluateUnclaimedParcels(parcels, { maxRetentionHours: Number(maxRetentionHours), perishableRetentionHours: Number(perishableRetentionHours) });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== ROOM TRANSFERS ====================
router.get('/transfers', async (req, res) => {
  try {
    const { tenantId, propertyId, status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [transfers, total] = await Promise.all([
      RoomTransfer.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      RoomTransfer.countDocuments(query),
    ]);

    res.json({ success: true, data: transfers, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/transfers', async (req, res) => {
  try {
    const validation = validateRoomTransferRequest(req.body);
    if (!validation.valid) return res.status(400).json({ error: 'Validation failed', errors: validation.errors });

    const transfer = await RoomTransfer.create({
      ...validation.request,
      propertyId: req.body.propertyId,
      currentLeaseId: req.body.currentLeaseId,
      currentBedNumber: req.body.currentBedNumber,
      targetBedNumber: req.body.targetBedNumber,
      targetSharingType: req.body.targetSharingType,
      targetMonthlyRent: req.body.targetMonthlyRent,
      targetSecurityDeposit: req.body.targetSecurityDeposit,
      reason: req.body.reason,
      effectiveDate: req.body.effectiveDate ? new Date(req.body.effectiveDate) : undefined,
    });
    res.status(201).json({ success: true, data: transfer });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/transfers/:id/review', async (req, res) => {
  try {
    const { status, reviewNotes, effectiveDate } = req.body;
    const transfer = await RoomTransfer.findById(req.params.id);
    if (!transfer) return res.status(404).json({ error: 'Transfer request not found' });

    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status for review' });
    }

    transfer.status = status;
    transfer.reviewedBy = req.body.reviewedBy;
    transfer.reviewedAt = new Date();
    transfer.reviewNotes = reviewNotes;
    if (effectiveDate) transfer.effectiveDate = new Date(effectiveDate);

    if (status === 'approved') {
      const lease = await Lease.findById(transfer.currentLeaseId);
      if (lease) {
        lease.status = 'transferred';
        lease.terminatedAt = new Date();
        lease.terminationReason = 'Room transfer';
        await lease.save();

        await Lease.create({
          tenantId: transfer.tenantId,
          propertyId: transfer.propertyId,
          roomId: transfer.targetRoomId,
          bedNumber: transfer.targetBedNumber,
          sharingType: transfer.targetSharingType,
          monthlyRent: transfer.targetMonthlyRent,
          securityDeposit: transfer.targetSecurityDeposit,
          moveInDate: transfer.effectiveDate || new Date(),
          status: 'active',
        });
      }
    }

    await transfer.save();
    res.json({ success: true, data: transfer });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== MOVE-OUT SETTLEMENTS ====================
router.post('/move-out/evaluate', async (req, res) => {
  try {
    const noticeEval = evaluateMoveOutNotice(req.body);
    if (!noticeEval.valid) return res.status(400).json({ error: noticeEval.error });

    const settlement = await MoveOutSettlement.create({
      ...req.body,
      noticeCompliance: noticeEval,
      status: 'evaluated',
    });

    res.status(201).json({ success: true, data: settlement });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/move-out/settle', async (req, res) => {
  try {
    const depositEval = calculateDepositSettlement(req.body);
    const settlement = await MoveOutSettlement.findByIdAndUpdate(
      req.body.settlementId,
      { depositSettlement: depositEval, status: 'settled', settledBy: req.body.settledBy, settledAt: new Date() },
      { new: true }
    );
    if (!settlement) return res.status(404).json({ error: 'Settlement not found' });

    res.json({ success: true, data: settlement });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== ROOM INSPECTIONS ====================
router.get('/inspections', async (req, res) => {
  try {
    const { tenantId, propertyId, inspectionType, leaseId, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (inspectionType) query.inspectionType = inspectionType;
    if (leaseId) query.leaseId = leaseId;

    const skip = (Number(page) - 1) * Number(limit);
    const [inspections, total] = await Promise.all([
      RoomInspection.find(query).sort({ inspectedAt: -1 }).skip(skip).limit(Number(limit)),
      RoomInspection.countDocuments(query),
    ]);

    res.json({ success: true, data: inspections, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/inspections', async (req, res) => {
  try {
    const validation = validateInspectionChecklist(req.body);
    if (!validation.valid) return res.status(400).json({ error: 'Validation failed', errors: validation.errors });

    const inspection = await RoomInspection.create(validation.report);
    res.status(201).json({ success: true, data: inspection });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/inspections/compare', async (req, res) => {
  try {
    const { moveInItems, moveOutItems } = req.body;
    const comparison = compareRoomInspections({ moveInItems, moveOutItems });
    res.json({ success: true, data: comparison });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== EMERGENCY CONTACTS ====================
router.get('/emergency-contacts/:tenantId', async (req, res) => {
  try {
    const contact = await EmergencyContact.findOne({ tenantId: req.params.tenantId });
    if (!contact) return res.status(404).json({ error: 'Emergency contact not found' });
    res.json({ success: true, data: contact });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/emergency-contacts/:tenantId', async (req, res) => {
  try {
    const validation = validateEmergencyContact({ ...req.body, tenantId: req.params.tenantId });
    if (!validation.valid) return res.status(400).json({ error: 'Validation failed', errors: validation.errors });

    const contact = await EmergencyContact.findOneAndUpdate(
      { tenantId: req.params.tenantId },
      {
        ...validation.contact,
        propertyId: req.body.propertyId,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json({ success: true, data: contact });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== SOS ALERTS ====================
router.get('/sos', async (req, res) => {
  try {
    const { tenantId, propertyId, status, category, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (status) query.status = status;
    if (category) query.category = category;

    const skip = (Number(page) - 1) * Number(limit);
    const [alerts, total] = await Promise.all([
      SosAlert.find(query).sort({ triggeredAt: -1 }).skip(skip).limit(Number(limit)),
      SosAlert.countDocuments(query),
    ]);

    res.json({ success: true, data: alerts, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/sos', async (req, res) => {
  try {
    const classification = classifySosAlert(req.body);
    if (!classification.valid) return res.status(400).json({ error: classification.error });

    const alert = await SosAlert.create({
      ...classification.alert,
      propertyId: req.body.propertyId,
    });
    res.status(201).json({ success: true, data: alert });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/sos/:id/acknowledge', async (req, res) => {
  try {
    const alert = await SosAlert.findById(req.params.id);
    if (!alert) return res.status(404).json({ error: 'SOS alert not found' });

    alert.status = 'acknowledged';
    alert.acknowledgedBy = req.body.acknowledgedBy;
    alert.acknowledgedAt = new Date();
    await alert.save();

    res.json({ success: true, data: alert });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/sos/:id/resolve', async (req, res) => {
  try {
    const alert = await SosAlert.findById(req.params.id);
    if (!alert) return res.status(404).json({ error: 'SOS alert not found' });

    alert.status = 'resolved';
    alert.resolvedBy = req.body.resolvedBy;
    alert.resolvedAt = new Date();
    alert.resolutionNotes = req.body.resolutionNotes;
    await alert.save();

    res.json({ success: true, data: alert });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/sos/summary', async (req, res) => {
  try {
    const { propertyId } = req.query;
    const alerts = await SosAlert.find({ propertyId }).lean();
    const summary = summarizeActiveSosAlerts(alerts, new Date());
    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== LEAVE / OUTPASS ====================
router.get('/outpasses', async (req, res) => {
  try {
    const { tenantId, propertyId, status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [outpasses, total] = await Promise.all([
      Outpass.find(query).sort({ departureTime: -1 }).skip(skip).limit(Number(limit)),
      Outpass.countDocuments(query),
    ]);

    res.json({ success: true, data: outpasses, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/outpasses', async (req, res) => {
  try {
    const validation = validateLeaveOutpassRequest(req.body);
    if (!validation.valid) return res.status(400).json({ error: 'Validation failed', errors: validation.errors });

    const outpass = await Outpass.create({
      ...validation.outpass,
      propertyId: req.body.propertyId,
    });
    res.status(201).json({ success: true, data: outpass });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/outpasses/:id/status', async (req, res) => {
  try {
    const { status, reviewedBy, rejectionReason } = req.body;
    const outpass = await Outpass.findById(req.params.id);
    if (!outpass) return res.status(404).json({ error: 'Outpass not found' });

    outpass.status = status;
    if (status === 'approved') {
      outpass.reviewedBy = reviewedBy;
      outpass.reviewedAt = new Date();
    } else if (status === 'rejected') {
      outpass.reviewedBy = reviewedBy;
      outpass.reviewedAt = new Date();
      outpass.rejectionReason = rejectionReason;
    } else if (status === 'checked_out') {
      outpass.checkedOutAt = new Date();
      outpass.checkedOutBy = reviewedBy;
    } else if (status === 'returned') {
      outpass.returnedAt = new Date();
      outpass.returnedBy = reviewedBy;
    }
    await outpass.save();

    res.json({ success: true, data: outpass });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/outpasses/roll-call', async (req, res) => {
  try {
    const { propertyId, totalActiveResidents } = req.query;
    const outpasses = await Outpass.find({ propertyId, status: { $in: ['checked_out', 'overdue'] } }).lean();
    const summary = summarizeNightRollCall({ totalActiveResidents: Number(totalActiveResidents), outpasses }, new Date());
    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== PARKING PERMITS ====================
router.get('/parking', async (req, res) => {
  try {
    const { tenantId, propertyId, status, vehicleType, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (status) query.status = status;
    if (vehicleType) query.vehicleType = vehicleType;

    const skip = (Number(page) - 1) * Number(limit);
    const [permits, total] = await Promise.all([
      ParkingPermit.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      ParkingPermit.countDocuments(query),
    ]);

    res.json({ success: true, data: permits, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/parking', async (req, res) => {
  try {
    const existing = await ParkingPermit.find({ propertyId: req.body.propertyId }).lean();
    const validation = validateParkingPermitRequest({ ...req.body, existingPermits: existing });
    if (!validation.valid) return res.status(400).json({ error: 'Validation failed', errors: validation.errors });

    const permit = await ParkingPermit.create({
      ...validation.permit,
      propertyId: req.body.propertyId,
    });
    res.status(201).json({ success: true, data: permit });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/parking/occupancy', async (req, res) => {
  try {
    const { propertyId } = req.query;
    const permits = await ParkingPermit.find({ propertyId }).lean();
    const summary = summarizeParkingOccupancy({ permits });
    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/parking/:id', async (req, res) => {
  try {
    const { status, revokedReason } = req.body;
    const permit = await ParkingPermit.findById(req.params.id);
    if (!permit) return res.status(404).json({ error: 'Parking permit not found' });

    if (status) permit.status = status;
    if (revokedReason) permit.revokedReason = revokedReason;
    if (status === 'revoked') permit.revokedAt = new Date();
    if (status === 'expired') permit.expiresAt = new Date();

    await permit.save();
    res.json({ success: true, data: permit });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== APPLIANCE RENTALS ====================
router.get('/appliances', async (req, res) => {
  try {
    const { tenantId, propertyId, status, applianceType, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (status) query.status = status;
    if (applianceType) query.applianceType = applianceType;

    const skip = (Number(page) - 1) * Number(limit);
    const [rentals, total] = await Promise.all([
      ApplianceRental.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      ApplianceRental.countDocuments(query),
    ]);

    res.json({ success: true, data: rentals, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/appliances', async (req, res) => {
  try {
    const existing = await ApplianceRental.find({ propertyId: req.body.propertyId }).lean();
    const validation = validateApplianceRental({ ...req.body, existingRentals: existing });
    if (!validation.valid) return res.status(400).json({ error: 'Validation failed', errors: validation.errors });

    const defaults = {
      air_cooler: { monthlyFee: 600, deposit: 1000 },
      mini_fridge: { monthlyFee: 800, deposit: 1500 },
      study_desk: { monthlyFee: 300, deposit: 500 },
      ergonomic_chair: { monthlyFee: 250, deposit: 500 },
      mattress: { monthlyFee: 200, deposit: 400 },
      heater: { monthlyFee: 350, deposit: 600 },
    };
    const defaultRates = defaults[req.body.applianceType] || { monthlyFee: 0, deposit: 0 };

    const rental = await ApplianceRental.create({
      ...validation.rental,
      propertyId: req.body.propertyId,
      monthlyFee: req.body.monthlyFee ?? defaultRates.monthlyFee,
      deposit: req.body.deposit ?? defaultRates.deposit,
    });

    res.status(201).json({ success: true, data: rental });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/appliances/summary', async (req, res) => {
  try {
    const { propertyId } = req.query;
    const rentals = await ApplianceRental.find({ propertyId }).lean();
    const summary = calculateApplianceRentalSummary({ rentals });
    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== WIFI DEVICES ====================
router.get('/wifi/devices', async (req, res) => {
  try {
    const { tenantId, propertyId, status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (tenantId) query.tenantId = tenantId;
    if (propertyId) query.propertyId = propertyId;
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [devices, total] = await Promise.all([
      WifiDevice.find(query).sort({ registeredAt: -1 }).skip(skip).limit(Number(limit)),
      WifiDevice.countDocuments(query),
    ]);

    res.json({ success: true, data: devices, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/wifi/devices', async (req, res) => {
  try {
    const existing = await WifiDevice.find({ propertyId: req.body.propertyId }).lean();
    const validation = validateWifiDeviceRegistration({ ...req.body, existingDevices: existing });
    if (!validation.valid) {
      const status = validation.errors?.includes('MAC address is already registered') ? 409 : 400;
      return res.status(status).json({ success: false, error: 'Validation failed', errors: validation.errors });
    }

    const device = await WifiDevice.create({
      ...validation.device,
      propertyId: req.body.propertyId,
    });
    res.status(201).json({ success: true, data: device });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.get('/wifi/usage', async (req, res) => {
  try {
    const { tenantId, propertyId, baseQuotaGb, topupPacks, usedGb } = req.query;
    const summary = calculateWifiUsageSummary({
      baseQuotaGb: Number(baseQuotaGb) || 100,
      topupPacks: topupPacks ? JSON.parse(topupPacks) : [],
      usedGb: Number(usedGb) || 0,
    });
    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== ANNOUNCEMENTS ====================
router.get('/announcements', async (req, res) => {
  try {
    const { propertyId, category, priority, isActive, isPinned, targetAudience, page = 1, limit = 20 } = req.query;
    const query = {};
    if (propertyId) query.propertyId = propertyId;
    if (category) query.category = category;
    if (priority) query.priority = priority;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (isPinned !== undefined) query.isPinned = isPinned === 'true';
    if (targetAudience) query.targetAudience = targetAudience;

    const skip = (Number(page) - 1) * Number(limit);
    const [announcements, total] = await Promise.all([
      Announcement.find(query).sort({ isPinned: -1, publishedAt: -1 }).skip(skip).limit(Number(limit)),
      Announcement.countDocuments(query),
    ]);

    res.json({ success: true, data: announcements, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/announcements', async (req, res) => {
  try {
    const announcement = await Announcement.create(req.body);
    res.status(201).json({ success: true, data: announcement });
  } catch (err) {
    res.status(400).json({ error: err.message, errors: err.errors ? Object.values(err.errors).map(e => e.message) : undefined });
  }
});

router.patch('/announcements/:id/read', async (req, res) => {
  try {
    const { userId } = req.body;
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) return res.status(404).json({ error: 'Announcement not found' });

    if (userId && !announcement.readBy.some(id => id.toString() === userId)) {
      announcement.readBy.push(userId);
      await announcement.save();
    }

    res.json({ success: true, data: announcement });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/announcements/:id/acknowledge', async (req, res) => {
  try {
    const { userId } = req.body;
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) return res.status(404).json({ error: 'Announcement not found' });

    if (!announcement.acknowledgmentRequired) {
      return res.status(400).json({ error: 'This announcement does not require acknowledgment' });
    }

    if (userId && !announcement.acknowledgedBy.some(id => id.toString() === userId)) {
      announcement.acknowledgedBy.push(userId);
      await announcement.save();
    }

    res.json({ success: true, data: announcement });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/announcements/:id', async (req, res) => {
  try {
    const { isActive, isPinned, expiresAt } = req.body;
    const announcement = await Announcement.findByIdAndUpdate(
      req.params.id,
      { ...(isActive !== undefined && { isActive }), ...(isPinned !== undefined && { isPinned }), ...(expiresAt && { expiresAt: new Date(expiresAt) }) },
      { new: true }
    );
    if (!announcement) return res.status(404).json({ error: 'Announcement not found' });
    res.json({ success: true, data: announcement });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== VISITOR PASSES ====================
router.get('/visitor-passes', async (req, res) => {
  try {
    const { propertyId, tenantId, status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (propertyId) query.propertyId = propertyId;
    if (tenantId) query.tenantId = tenantId;
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const VisitorPass = (await import('../models/VisitorPass.js')).default;
    const [passes, total] = await Promise.all([
      VisitorPass.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      VisitorPass.countDocuments(query),
    ]);

    res.json({ success: true, data: passes, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/visitor-passes', async (req, res) => {
  try {
    const validation = validateVisitorRequest(req.body);
    if (!validation.valid) return res.status(400).json({ error: 'Validation failed', errors: validation.errors });

    const VisitorPass = (await import('../models/VisitorPass.js')).default;
    const pass = await VisitorPass.create({
      ...validation.normalized,
      tenantId: req.body.tenantId,
      propertyId: req.body.propertyId,
      status: 'pending',
    });
    res.status(201).json({ success: true, data: pass });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/visitor-passes/:id/status', async (req, res) => {
  try {
    const { status, reviewedBy, rejectionReason } = req.body;
    const VisitorPass = (await import('../models/VisitorPass.js')).default;
    const pass = await VisitorPass.findById(req.params.id);
    if (!pass) return res.status(404).json({ error: 'Visitor pass not found' });

    pass.status = status;
    if (status === 'approved') {
      pass.reviewedBy = reviewedBy;
      pass.reviewedAt = new Date();
      pass.approvedAt = new Date();
    } else if (status === 'rejected') {
      pass.reviewedBy = reviewedBy;
      pass.reviewedAt = new Date();
      pass.rejectionReason = rejectionReason;
    } else if (status === 'checked_in') {
      pass.checkedInAt = new Date();
      pass.checkedInBy = reviewedBy;
    } else if (status === 'checked_out') {
      pass.checkedOutAt = new Date();
      pass.checkedOutBy = reviewedBy;
    }
    await pass.save();

    res.json({ success: true, data: pass });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/visitor-passes/curfew', async (req, res) => {
  try {
    const { checkInTime, checkOutTime, curfewHour, graceMinutes } = req.query;
    const result = evaluateGateCurfewStatus({
      checkInTime,
      checkOutTime: checkOutTime || new Date(),
      curfewHour: Number(curfewHour) || 22,
      graceMinutes: Number(graceMinutes) || 15,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== NOTIFICATIONS ====================
router.post('/notifications', async (req, res) => {
  try {
    const result = buildNotificationPayload(req.body);
    if (!result.valid) return res.status(400).json({ error: 'Validation failed', errors: result.errors });
    res.json({ success: true, data: result.payload });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/notifications/summary', async (req, res) => {
  try {
    const { notifications } = req.query;
    const notifs = notifications ? JSON.parse(notifications) : [];
    const summary = summarizeUnreadNotifications(notifs);
    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/notifications/rent-reminder', async (req, res) => {
  try {
    const { dueDate, isPaid, remindDaysBefore } = req.body;
    const result = shouldTriggerRentReminder({ dueDate, isPaid, remindDaysBefore }, new Date());
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== CSV EXPORT ====================
function convertToCSV(data, headers) {
  if (!data || data.length === 0) return headers.join(',');
  const rows = data.map(item => headers.map(h => {
    const value = item[h];
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }).join(','));
  return [headers.join(','), ...rows].join('\n');
}

router.get('/export/:reportType', async (req, res) => {
  try {
    const { reportType } = req.params;
    const { propertyId, startDate, endDate, tenantId, status } = req.query;

    let data = [];
    let headers = [];
    let filename = `${reportType}-export-${Date.now()}.csv`;

    const query = {};
    if (propertyId) query.propertyId = propertyId;
    if (tenantId) query.tenantId = tenantId;
    if (status) query.status = status;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    switch (reportType) {
      case 'leases': {
        const Lease = (await import('../models/Lease.js')).default;
        data = await Lease.find(query).sort({ createdAt: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'roomId', 'bedNumber', 'sharingType', 'monthlyRent', 'securityDeposit', 'moveInDate', 'status', 'rentDueDay'];
        filename = `leases-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'invoices': {
        const RentInvoice = (await import('../models/RentInvoice.js')).default;
        data = await RentInvoice.find(query).sort({ billingMonth: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'leaseId', 'billingMonth', 'baseRent', 'foodCharges', 'electricityCharges', 'totalAmount', 'amountPaid', 'status', 'dueDate'];
        filename = `invoices-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'maintenance': {
        const MaintenanceTicket = (await import('../models/MaintenanceTicket.js')).default;
        data = await MaintenanceTicket.find(query).sort({ createdAt: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'roomId', 'title', 'category', 'priority', 'status', 'assignedTo', 'slaDeadline', 'isOverdue', 'createdAt'];
        filename = `maintenance-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'housekeeping': {
        const Housekeeping = (await import('../models/Housekeeping.js')).default;
        data = await Housekeeping.find(query).sort({ scheduledDate: 1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'roomId', 'scheduledDate', 'slot', 'status', 'type', 'createdAt'];
        filename = `housekeeping-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'mess': {
        const MessAttendance = (await import('../models/MessAttendance.js')).default;
        data = await MessAttendance.find(query).sort({ mealDate: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'mealDate', 'mealSlot', 'optedOut', 'createdAt'];
        filename = `mess-attendance-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'laundry': {
        const LaundrySlot = (await import('../models/LaundrySlot.js')).default;
        data = await LaundrySlot.find(query).sort({ bookingDate: 1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'machineId', 'bookingDate', 'slot', 'status', 'createdAt'];
        filename = `laundry-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'parcels': {
        const Parcel = (await import('../models/Parcel.js')).default;
        data = await Parcel.find(query).sort({ receivedAt: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'trackingNumber', 'courier', 'status', 'receivedAt', 'pickedUpAt'];
        filename = `parcels-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'transfers': {
        const RoomTransfer = (await import('../models/RoomTransfer.js')).default;
        data = await RoomTransfer.find(query).sort({ createdAt: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'currentRoomId', 'targetRoomId', 'status', 'effectiveDate', 'createdAt'];
        filename = `transfers-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'moveout': {
        const MoveOutSettlement = (await import('../models/MoveOutSettlement.js')).default;
        data = await MoveOutSettlement.find(query).sort({ createdAt: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'status', 'noticeDate', 'moveOutDate', 'depositSettlement', 'createdAt'];
        filename = `moveout-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'inspections': {
        const RoomInspection = (await import('../models/RoomInspection.js')).default;
        data = await RoomInspection.find(query).sort({ inspectedAt: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'leaseId', 'inspectionType', 'overallCondition', 'inspectedAt', 'createdAt'];
        filename = `inspections-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'sos': {
        const SosAlert = (await import('../models/SosAlert.js')).default;
        data = await SosAlert.find(query).sort({ triggeredAt: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'category', 'status', 'triggeredAt', 'acknowledgedAt', 'resolvedAt'];
        filename = `sos-alerts-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'outpasses': {
        const Outpass = (await import('../models/Outpass.js')).default;
        data = await Outpass.find(query).sort({ departureTime: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'purpose', 'status', 'departureTime', 'expectedReturnTime', 'actualReturnTime'];
        filename = `outpasses-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'parking': {
        const ParkingPermit = (await import('../models/ParkingPermit.js')).default;
        data = await ParkingPermit.find(query).sort({ createdAt: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'vehicleType', 'vehicleNumber', 'status', 'startDate', 'endDate'];
        filename = `parking-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'appliances': {
        const ApplianceRental = (await import('../models/ApplianceRental.js')).default;
        data = await ApplianceRental.find(query).sort({ createdAt: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'applianceType', 'monthlyFee', 'deposit', 'status', 'startDate', 'endDate'];
        filename = `appliances-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'wifi': {
        const WifiDevice = (await import('../models/WifiDevice.js')).default;
        data = await WifiDevice.find(query).sort({ registeredAt: -1 }).lean();
        headers = ['_id', 'tenantId', 'propertyId', 'deviceName', 'macAddress', 'status', 'dataQuotaGb', 'usedGb', 'registeredAt'];
        filename = `wifi-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      case 'announcements': {
        data = await Announcement.find(query).sort({ publishedAt: -1 }).lean();
        headers = ['_id', 'propertyId', 'title', 'category', 'priority', 'targetAudience', 'isPinned', 'isActive', 'publishedAt', 'expiresAt'];
        filename = `announcements-${propertyId || 'all'}-${Date.now()}.csv`;
        break;
      }
      default:
        return res.status(400).json({ error: `Unknown report type: ${reportType}. Available: leases, invoices, maintenance, housekeeping, mess, laundry, parcels, transfers, moveout, inspections, sos, outpasses, parking, appliances, wifi, announcements` });
    }

    const csv = convertToCSV(data, headers);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;