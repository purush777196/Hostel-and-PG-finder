import mongoose from 'mongoose';
import StudentOperation from '../models/StudentOperation.js';
import { splitUtilityBill as calculateUtilitySplit } from '../utils/utilitySplitHelper.js';

const tenant = (req) => req.user._id || req.user.id;
const plain = (record) => ({ _id: record._id, ...record.payload, createdAt: record.createdAt, updatedAt: record.updatedAt });

const list = (type, filter = {}) => async (req, res, next) => {
  try {
    const records = await StudentOperation.find({ tenantId: tenant(req), type, ...filter }).sort({ createdAt: -1 });
    res.json({ success: true, data: records.map(plain) });
  } catch (error) { next(error); }
};

const create = (type, normalize = (body) => body) => async (req, res, next) => {
  try {
    const record = await StudentOperation.create({ tenantId: tenant(req), type, payload: normalize(req.body || {}) });
    res.status(201).json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};

const summary = (type, compute) => async (req, res, next) => {
  try {
    const records = await StudentOperation.find({ tenantId: tenant(req), type }).sort({ createdAt: -1 });
    res.json({ success: true, data: compute(records.map(plain), req) });
  } catch (error) { next(error); }
};

export const getLeases = list('lease');
export const getInvoices = list('invoice');
export const getMessAttendance = list('messAttendance');
export const submitMessAttendance = create('messAttendance', (body) => ({ ...body, date: body.date || new Date().toISOString().slice(0, 10) }));
export const getMessSummary = summary('messAttendance', (rows) => {
  const skippedMeals = rows.reduce((count, row) => count + Object.values(row.meals || {}).filter((selected) => !selected).length, 0);
  return { skippedMeals, estimatedRebate: Number((skippedMeals * 45).toFixed(2)), attendanceDays: rows.length };
});
export const getLaundrySlots = async (req, res, next) => {
  try {
    const date = String(req.query.date || new Date().toISOString().slice(0, 10));
    const rows = await StudentOperation.find({ tenantId: tenant(req), type: 'laundrySlot', 'payload.date': date });
    const times = [
      ['morning', '07:00–09:00'], ['midday', '11:00–13:00'], ['afternoon', '15:00–17:00'], ['evening', '19:00–21:00'],
    ];
    res.json({ success: true, data: times.map(([slot, label]) => ({ slot, label, booked: rows.some((row) => row.payload.slot === slot), date })) });
  } catch (error) { next(error); }
};
export const bookLaundrySlot = create('laundrySlot');
export const getWifiDevices = list('wifiDevice');
export const registerWifiDevice = create('wifiDevice', (body) => ({ ...body, status: 'active' }));
export const getWifiUsage = summary('wifiUsage', (rows) => rows[0] || { usedGb: 0, totalAllocatedGb: 100, remainingGb: 100, throttled: false });
export const getParkingPermits = list('parkingPermit');
export const requestParkingPermit = create('parkingPermit', (body) => ({ ...body, status: 'pending' }));
export const getApplianceRentals = list('applianceRental');
export const requestApplianceRental = create('applianceRental', (body) => ({ ...body, status: 'pending' }));
export const getApplianceSummary = summary('applianceRental', (rows) => rows.reduce((out, row) => ({ monthlyTotal: out.monthlyTotal + Number(row.monthlyFee || 0), depositTotal: out.depositTotal + Number(row.deposit || 0) }), { monthlyTotal: 0, depositTotal: 0 }));
export const getParcels = list('parcel');
export const getOutpasses = list('outpass');
export const createOutpass = create('outpass', (body) => ({ ...body, status: 'pending' }));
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
    const record = await StudentOperation.findOneAndUpdate(
      { tenantId: ownerId, type: 'emergencyContact' },
      { $set: { payload: req.body || {}, tenantId: ownerId, type: 'emergencyContact' } },
      { new: true, upsert: true, runValidators: true }
    );
    res.json({ success: true, data: plain(record) });
  } catch (error) { next(error); }
};
export const getSosAlerts = list('sos');
export const triggerSosAlert = create('sos', (body) => ({ ...body, status: 'sent', severity: body.category === 'medical' || body.category === 'fire' ? 'critical' : 'high', notifiedContacts: body.notifiedContacts || [] }));
export const getAnnouncements = list('announcement');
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
