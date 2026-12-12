import { Router } from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
  getLeases, getInvoices, payInvoice, splitUtilityBill, getMessAttendance, submitMessAttendance, getMessSummary,
  getLaundrySlots, bookLaundrySlot, getWifiDevices, registerWifiDevice, getWifiUsage, getParkingPermits,
  requestParkingPermit, getApplianceRentals, requestApplianceRental, getApplianceSummary, getParcels,
  getOutpasses, createOutpass, getTransfers, createTransferRequest, getMaintenanceTickets,
  createMaintenanceTicket, getHousekeepingRequests, scheduleHousekeeping, getEmergencyContact,
  saveEmergencyContact, getSosAlerts, triggerSosAlert, getAnnouncements,
} from '../controllers/studentOperationsController.js';

const router = Router();
router.use(protect, authorize('student'));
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
router.post('/maintenance/tickets', createMaintenanceTicket);
router.get('/housekeeping/requests', getHousekeepingRequests);
router.post('/housekeeping/requests', scheduleHousekeeping);
router.get('/emergency-contacts/:tenantId', getEmergencyContact);
router.put('/emergency-contacts/:tenantId', saveEmergencyContact);
router.get('/sos', getSosAlerts);
router.post('/sos', triggerSosAlert);
router.get('/announcements', getAnnouncements);

export default router;
