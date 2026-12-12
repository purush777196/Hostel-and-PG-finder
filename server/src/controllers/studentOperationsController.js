import mongoose from 'mongoose';
import StudentOperation from '../models/StudentOperation.js';
import { splitUtilityBill as calculateUtilitySplit } from '../utils/utilitySplitHelper.js';
import { validateWifiDeviceRegistration } from '../utils/wifiAccessHelper.js';
import { validateInspectionChecklist } from '../utils/roomInspectionHelper.js';

const tenant = (req) => req.user._id || req.user.id;
const plain = (record) => ({ _id: record._id, ...record.payload, createdAt: record.createdAt, updatedAt: record.updatedAt });

const ownerScope = (req) => req.user.role === 'owner' || req.user.role === 'admin';
const scopedQuery = (req, type, filter = {}) => ({ [ownerScope(req) ? 'ownerId' : 'tenantId']: tenant(req), type, ...filter });

const list = (type, filter = {}) => async (req, res, next) => {
  try {
    const records = await StudentOperation.find(scopedQuery(req, type, filter)).sort({ createdAt: -1 });
    res.json({ success: true, data: records.map(plain) });
  } catch (error) { next(error); }
};

const create = (type, normalize = (body) => body) => async (req, res, next) => {
  try {
    let ownerId = ownerScope(req) ? tenant(req) : undefined;
    if (!ownerId) {
      const activeLease = await StudentOperation.findOne({ tenantId: tenant(req), type: 'lease', 'payload.status': 'active' });
      ownerId = activeLease?.ownerId;
    }
    const record = await StudentOperation.create({ tenantId: normalize(req.body || {}).tenantId || tenant(req), ownerId, type, payload: normalize(req.body || {}) });
    res.status(201).json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};

const summary = (type, compute) => async (req, res, next) => {
  try {
    const records = await StudentOperation.find(scopedQuery(req, type)).sort({ createdAt: -1 });
    res.json({ success: true, data: compute(records.map(plain), req) });
  } catch (error) { next(error); }
};

export const getLeases = list('lease');
export const getInvoices = list('invoice');
export const getMessAttendance = list('messAttendance');
export const submitMessAttendance = async (req, res, next) => {
  try {
    const date = req.body?.date || new Date().toISOString().slice(0, 10);
    const record = await StudentOperation.findOneAndUpdate(
      { tenantId: tenant(req), type: 'messAttendance', 'payload.date': date },
      { $set: { tenantId: tenant(req), type: 'messAttendance', payload: { date, meals: req.body?.meals || {} } } },
      { new: true, upsert: true }
    );
    res.json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};
export const getMessSummary = summary('messAttendance', (rows) => {
  const skippedMeals = rows.reduce((count, row) => count + Object.values(row.meals || {}).filter((selected) => !selected).length, 0);
  return { skippedMeals, estimatedRebate: Number((skippedMeals * 45).toFixed(2)), attendanceDays: rows.length };
});
export const getLaundrySlots = async (req, res, next) => {
  try {
    const date = String(req.query.date || new Date().toISOString().slice(0, 10));
    const rows = await StudentOperation.find({ type: 'laundrySlot', 'payload.date': date });
    const times = [
      ['morning', '07:00–09:00'], ['midday', '11:00–13:00'], ['afternoon', '15:00–17:00'], ['evening', '19:00–21:00'],
    ];
    res.json({ success: true, data: times.map(([slot, label]) => ({ slot, label, booked: rows.some((row) => row.payload.slot === slot), date })) });
  } catch (error) { next(error); }
};
export const bookLaundrySlot = async (req, res, next) => {
  try {
    const { date, slot } = req.body || {};
    if (!date || !['morning', 'midday', 'afternoon', 'evening'].includes(slot)) return res.status(400).json({ success: false, message: 'Select a date and a valid laundry slot.' });
    const alreadyBooked = await StudentOperation.exists({ type: 'laundrySlot', 'payload.date': date, 'payload.slot': slot });
    if (alreadyBooked) return res.status(409).json({ success: false, message: 'That laundry slot has already been booked.' });
    const activeLease = await StudentOperation.findOne({ tenantId: tenant(req), type: 'lease', 'payload.status': 'active' });
    const record = await StudentOperation.create({ tenantId: tenant(req), ownerId: activeLease?.ownerId, type: 'laundrySlot', payload: req.body });
    res.status(201).json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};
export const getWifiDevices = list('wifiDevice');
export const registerWifiDevice = async (req, res, next) => {
  try {
    const existing = (await StudentOperation.find({ tenantId: tenant(req), type: 'wifiDevice' })).map(plain);
    const lease = await StudentOperation.findOne({ tenantId: tenant(req), type: 'lease', 'payload.status': 'active' });
    const validation = validateWifiDeviceRegistration({ tenantId: tenant(req), roomNumber: lease?.payload?.roomNumber || 'unassigned', ...req.body, existingDevices: existing });
    if (validation.errors.length) return res.status(400).json({ success: false, errors: validation.errors, message: validation.errors.join(', ') });
    const record = await StudentOperation.create({ tenantId: tenant(req), ownerId: lease?.ownerId, type: 'wifiDevice', payload: { ...req.body, macAddress: validation.device?.macAddress || req.body.macAddress, status: 'active' } });
    res.status(201).json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};
export const getWifiUsage = summary('wifiUsage', (rows) => rows[0] || { usedGb: 0, totalAllocatedGb: 100, remainingGb: 100, throttled: false });
export const getParkingPermits = list('parkingPermit');
export const requestParkingPermit = create('parkingPermit', (body) => ({ ...body, status: 'pending' }));
export const getApplianceRentals = list('applianceRental');
export const requestApplianceRental = create('applianceRental', (body) => ({ ...body, status: 'pending' }));
export const getApplianceSummary = summary('applianceRental', (rows) => rows.reduce((out, row) => ({ monthlyTotal: out.monthlyTotal + Number(row.monthlyFee || 0), depositTotal: out.depositTotal + Number(row.deposit || 0) }), { monthlyTotal: 0, depositTotal: 0 }));
export const getParcels = list('parcel');
export const getOutpasses = list('outpass');
export const createOutpass = async (req, res, next) => {
  try {
    const start = new Date(req.body?.departureTime);
    const end = new Date(req.body?.expectedReturnTime);
    const reasons = ['home_visit', 'medical', 'academic', 'personal', 'emergency'];
    if (!reasons.includes(req.body?.reason) || !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) {
      return res.status(400).json({ success: false, message: 'Choose a valid reason, departure time, and later return time.' });
    }
    const lease = await StudentOperation.findOne({ tenantId: tenant(req), type: 'lease', 'payload.status': 'active' });
    const record = await StudentOperation.create({ tenantId: tenant(req), ownerId: lease?.ownerId, type: 'outpass', payload: { ...req.body, durationHours: Number(((end - start) / 3600000).toFixed(1)), status: 'pending' } });
    res.status(201).json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};
export const getTransfers = list('transfer');
export const createTransferRequest = create('transfer', (body) => ({ ...body, status: 'pending' }));
export const getMaintenanceTickets = list('maintenance');
export const createMaintenanceTicket = create('maintenance', (body) => ({ ...body, status: 'open' }));
export const getHousekeepingRequests = list('housekeeping');
export const scheduleHousekeeping = create('housekeeping', (body) => ({ ...body, status: 'scheduled' }));
export const getEmergencyContact = async (req, res, next) => {
  try {
    const ownerId = String(tenant(req));
    if (req.params.tenantId !== ownerId && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'You can only view your own emergency contact.' });
    const record = await StudentOperation.findOne({ tenantId: ownerId, type: 'emergencyContact' });
    res.json({ success: true, data: record ? plain(record) : {} });
  } catch (error) { next(error); }
};
export const saveEmergencyContact = async (req, res, next) => {
  try {
    const ownerId = String(tenant(req));
    if (req.params.tenantId !== ownerId && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'You can only update your own emergency contact.' });
    if (!req.body?.guardianName || !/^\d{10}$/.test(String(req.body.phone || '').replace(/\D/g, ''))) return res.status(400).json({ success: false, message: 'Guardian name and a valid 10-digit phone number are required.' });
    const record = await StudentOperation.findOneAndUpdate(
      { tenantId: ownerId, type: 'emergencyContact' },
      { $set: { payload: req.body || {}, tenantId: ownerId, type: 'emergencyContact' } },
      { new: true, upsert: true, runValidators: true }
    );
    res.json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};
export const getSosAlerts = list('sos');
export const triggerSosAlert = async (req, res, next) => {
  try {
    const categories = ['medical', 'security', 'fire', 'power_hazard', 'other'];
    if (!categories.includes(req.body?.category) || !String(req.body?.description || '').trim()) return res.status(400).json({ success: false, message: 'Choose an emergency category and describe what is happening.' });
    const contact = await StudentOperation.findOne({ tenantId: tenant(req), type: 'emergencyContact' });
    const notifiedContacts = ['On-duty warden', ...(contact?.payload?.phone ? [`Guardian (${contact.payload.phone})`] : [])];
    const lease = await StudentOperation.findOne({ tenantId: tenant(req), type: 'lease', 'payload.status': 'active' });
    const record = await StudentOperation.create({ tenantId: tenant(req), ownerId: lease?.ownerId, type: 'sos', payload: { ...req.body, status: 'active', severity: ['medical', 'fire', 'power_hazard'].includes(req.body.category) ? 'critical' : 'high', notifiedContacts } });
    res.status(201).json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};
export const getAnnouncements = async (req, res, next) => {
  try {
    let query;
    if (ownerScope(req)) query = { ownerId: tenant(req), type: 'announcement' };
    else {
      const lease = await StudentOperation.findOne({ tenantId: tenant(req), type: 'lease', 'payload.status': 'active' });
      query = lease?.ownerId
        ? { type: 'announcement', $or: [{ tenantId: tenant(req) }, { ownerId: lease.ownerId }] }
        : { tenantId: tenant(req), type: 'announcement' };
    }
    const records = await StudentOperation.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: records.map(plain) });
  } catch (error) { next(error); }
};
export const payInvoice = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid invoice id.' });
    const invoice = await StudentOperation.findOne({ _id: req.params.id, tenantId: tenant(req), type: 'invoice' });
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found.' });
    invoice.payload = { ...invoice.payload, status: 'paid', paymentMethod: req.body.paymentMethod || 'upi', paidAt: new Date().toISOString() };
    await invoice.save();
    res.json({ success: true, data: plain(invoice) });
  } catch (error) { next(error); }
};
export const splitUtilityBill = (req, res) => {
  const split = calculateUtilitySplit(req.body || {});
  res.json({ success: true, data: split });
};

export const createOwnerRecord = (type) => async (req, res, next) => {
  try {
    const tenantId = req.body?.tenantId;
    if (!tenantId || !mongoose.isValidObjectId(tenantId)) return res.status(400).json({ success: false, message: 'A valid tenantId is required.' });
    const record = await StudentOperation.create({ tenantId, ownerId: tenant(req), type, payload: req.body });
    res.status(201).json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};

export const createAnnouncement = async (req, res, next) => {
  try {
    if (!req.body?.title || !req.body?.message) return res.status(400).json({ success: false, message: 'Announcement title and message are required.' });
    const record = await StudentOperation.create({ tenantId: tenant(req), ownerId: tenant(req), type: 'announcement', payload: { ...req.body, createdAt: new Date().toISOString() } });
    res.status(201).json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};

export const updateOperation = (type, fields, defaults = {}) => async (req, res, next) => {
  try {
    const record = await StudentOperation.findOne(scopedQuery(req, type, { _id: req.params.id }));
    if (!record) return res.status(404).json({ success: false, message: 'Operation record not found.' });
    record.payload = { ...record.payload, ...defaults, ...Object.fromEntries(fields.filter((field) => req.body?.[field] !== undefined).map((field) => [field, req.body[field]])) };
    await record.save();
    res.json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};

export const getNightRollCall = async (req, res, next) => {
  try {
    const [records, leases] = await Promise.all([
      StudentOperation.find(scopedQuery(req, 'outpass')).sort({ createdAt: -1 }),
      StudentOperation.find(scopedQuery(req, 'lease', { 'payload.status': 'active' })),
    ]);
    const rows = records.map(plain);
    const away = rows.filter((row) => ['checked_out', 'overdue'].includes(row.status));
    const overdue = away.filter((row) => row.status === 'overdue' || (row.expectedReturnTime && new Date(row.expectedReturnTime) < new Date()));
    res.json({ success: true, data: { awayCount: away.length, overdueReturnCount: overdue.length, expectedInHostel: Math.max(0, leases.length - away.length), away } });
  } catch (error) { next(error); }
};
export const getHousekeepingSummary = summary('housekeeping', (rows) => {
  const completed = rows.filter((row) => row.status === 'completed').length;
  return { total: rows.length, completed, completionRatePercent: rows.length ? Math.round(completed / rows.length * 100) : 0 };
});
export const getParkingOccupancy = summary('parkingPermit', (rows) => ['bicycle', 'two_wheeler', 'car'].map((vehicleType) => {
  const active = rows.filter((row) => row.vehicleType === vehicleType && row.status === 'active').length;
  const capacity = { bicycle: 24, two_wheeler: 36, car: 12 }[vehicleType];
  return { vehicleType, active, capacity, percent: Math.min(100, Math.round(active / capacity * 100)) };
}));
export const getOverdueParcels = list('parcel', { 'payload.status': 'pending' });
export const getInspections = list('inspection');
export const createInspection = async (req, res, next) => {
  try {
    const validation = validateInspectionChecklist(req.body || {});
    if (!validation.valid) return res.status(400).json({ success: false, errors: validation.errors, message: validation.errors.join(', ') });
    const record = await StudentOperation.create({ tenantId: validation.report.tenantId, ownerId: tenant(req), type: 'inspection', payload: validation.report });
    res.status(201).json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};
export const compareInspections = (req, res, next) => {
  import('../utils/roomInspectionHelper.js').then(({ compareRoomInspections }) => {
    res.json({ success: true, data: compareRoomInspections(req.body || {}) });
  }).catch(next);
};
export const evaluateMoveOut = (req, res, next) => {
  import('../utils/moveOutSettlementHelper.js').then(({ evaluateMoveOutNotice }) => {
    const result = evaluateMoveOutNotice(req.body || {});
    if (!result.valid) return res.status(400).json({ success: false, message: result.error });
    res.json({ success: true, data: result });
  }).catch(next);
};
export const settleMoveOut = (req, res, next) => {
  import('../utils/moveOutSettlementHelper.js').then(async ({ calculateDepositSettlement }) => {
    const result = calculateDepositSettlement(req.body || {});
    const record = await StudentOperation.create({ tenantId: req.body.tenantId, ownerId: tenant(req), type: 'settlement', payload: { ...req.body, ...result } });
    res.status(201).json({ success: true, data: plain(record) });
  }).catch(next);
};
export const getSosSummary = summary('sos', (rows) => ({ active: rows.filter((row) => ['sent', 'active', 'acknowledged'].includes(row.status)).length, critical: rows.filter((row) => row.severity === 'critical' && ['sent', 'active', 'acknowledged'].includes(row.status)).length }));
export const exportCsv = async (req, res, next) => {
  try {
    const map = { invoices: 'invoice', roll_call: 'outpass', parcels: 'parcel', parking: 'parkingPermit' };
    const type = map[req.params.reportType];
    if (!type) return res.status(400).json({ success: false, message: 'Unknown report type.' });
    const rows = (await StudentOperation.find(scopedQuery(req, type)).sort({ createdAt: -1 })).map((record) => plain(record));
    const headers = [...new Set(rows.flatMap((row) => Object.keys(row).filter((key) => key !== '_id')))];
    const quote = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const csv = [headers.map(quote).join(','), ...rows.map((row) => headers.map((key) => quote(typeof row[key] === 'object' ? JSON.stringify(row[key]) : row[key])).join(','))].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${req.params.reportType}.csv"`);
    res.send(csv);
  } catch (error) { next(error); }
};
