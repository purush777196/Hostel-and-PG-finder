import { Router } from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  getLeases, getInvoices, payInvoice, splitUtilityBill, getMessAttendance, submitMessAttendance, getMessSummary,
  getLaundrySlots, bookLaundrySlot, getWifiDevices, registerWifiDevice, getWifiUsage, getParkingPermits,
  requestParkingPermit, getApplianceRentals, requestApplianceRental, getApplianceSummary, getParcels,
  getOutpasses, createOutpass, getTransfers, createTransferRequest, getMaintenanceTickets,
  createMaintenanceTicket, getHousekeepingRequests, scheduleHousekeeping, getEmergencyContact,
  saveEmergencyContact, getSosAlerts, triggerSosAlert, getAnnouncements,
  createOwnerRecord, updateOperation, getNightRollCall, getHousekeepingSummary,
  getParkingOccupancy, getOverdueParcels, getInspections, createInspection,
  compareInspections, evaluateMoveOut, settleMoveOut, getSosSummary, exportCsv,
  createAnnouncement,
} from '../controllers/studentOperationsController.js';

const router = Router();
router.use(protect, authorize('student', 'owner', 'admin'));
router.get('/leases', getLeases);
router.get('/invoices', getInvoices);
router.patch('/invoices/:id/pay', payInvoice);
router.post('/utilities/split', splitUtilityBill);
router.get('/mess/attendance', getMessAttendance);
router.post('/mess/attendance', submitMessAttendance);
router.get('/mess/summary', getMessSummary);
router.get('/laundry/slots', getLaundrySlots);
router.post('/laundry/slots', bookLaundrySlot);
router.get('/wifi/devices', getWifiDevices);
router.post('/wifi/devices', registerWifiDevice);
router.get('/wifi/usage', getWifiUsage);
router.get('/parking/permits', getParkingPermits);
router.post('/parking/permits', requestParkingPermit);
router.get('/appliances/rentals', getApplianceRentals);
router.post('/appliances/rentals', requestApplianceRental);
router.get('/appliances/summary', getApplianceSummary);
router.get('/parcels', getParcels);
router.get('/outpasses', getOutpasses);
router.post('/outpasses', createOutpass);
router.get('/transfers', getTransfers);
router.post('/transfers', createTransferRequest);
router.get('/maintenance/tickets', getMaintenanceTickets);
router.get('/maintenance', getMaintenanceTickets);
router.post('/maintenance/tickets', createMaintenanceTicket);
router.get('/housekeeping/requests', getHousekeepingRequests);
router.get('/housekeeping', getHousekeepingRequests);
router.post('/housekeeping/requests', scheduleHousekeeping);
router.get('/emergency-contacts/:tenantId', getEmergencyContact);
router.put('/emergency-contacts/:tenantId', saveEmergencyContact);
router.get('/sos', getSosAlerts);
router.post('/sos', triggerSosAlert);
router.get('/announcements', getAnnouncements);

// Owner and warden operations
router.post('/leases', authorize('owner', 'admin'), createOwnerRecord('lease'));
router.post('/invoices', authorize('owner', 'admin'), createOwnerRecord('invoice'));
router.patch('/transfers/:id/review', authorize('owner', 'admin'), updateOperation('transfer', ['status', 'reviewNote', 'reviewedAt']));
router.post('/parcels', authorize('owner', 'admin'), createOwnerRecord('parcel'));
router.get('/parcels/overdue', authorize('owner', 'admin'), getOverdueParcels);
router.patch('/parcels/:id/pickup', authorize('owner', 'admin'), updateOperation('parcel', ['status', 'claimantId', 'pickedUpAt']));
router.patch('/outpasses/:id/status', authorize('owner', 'admin'), updateOperation('outpass', ['status', 'reviewNote', 'reviewedAt', 'checkedOutAt', 'returnedAt']));
router.get('/outpasses/roll-call', authorize('owner', 'admin'), getNightRollCall);
router.get('/inspections', authorize('owner', 'admin'), getInspections);
router.post('/inspections', authorize('owner', 'admin'), createInspection);
router.post('/inspections/compare', authorize('owner', 'admin'), compareInspections);
router.post('/move-out/evaluate', authorize('owner', 'admin'), evaluateMoveOut);
router.post('/move-out/settle', authorize('owner', 'admin'), settleMoveOut);
router.patch('/maintenance/:id/status', authorize('owner', 'admin'), updateOperation('maintenance', ['status', 'resolutionNotes']));
router.patch('/housekeeping/:id/status', authorize('owner', 'admin'), updateOperation('housekeeping', ['status', 'completionNotes']));
router.get('/housekeeping/summary', authorize('owner', 'admin'), getHousekeepingSummary);
router.patch('/sos/:id/acknowledge', authorize('owner', 'admin'), updateOperation('sos', [], { status: 'acknowledged' }));
router.patch('/sos/:id/resolve', authorize('owner', 'admin'), updateOperation('sos', [], { status: 'resolved' }));
router.get('/sos/summary', authorize('owner', 'admin'), getSosSummary);
router.post('/announcements', authorize('owner', 'admin'), createAnnouncement);
router.get('/parking/occupancy', authorize('owner', 'admin'), getParkingOccupancy);
router.get('/export/:reportType', authorize('owner', 'admin'), exportCsv);

export default router;
