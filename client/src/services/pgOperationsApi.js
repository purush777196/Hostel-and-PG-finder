import api from './api';

const data = (promise) => promise
  .then((response) => response.data?.data ?? response.data)
  .catch((error) => {
    const detail = error?.data || error?.response?.data || {};
    const message = detail.message || detail.error || (Array.isArray(detail.errors) ? detail.errors.join(', ') : '') || error?.message || 'Request failed. Please try again.';
    throw new Error(message);
  });

export const getLeases = () => data(api.get('/operations/leases'));
export const getInvoices = (params) => data(api.get('/operations/invoices', { params }));
export const payInvoice = (id, paymentMethod) => data(api.patch(`/operations/invoices/${id}/pay`, { paymentMethod }));
export const splitUtilityBill = (payload) => data(api.post('/operations/utilities/split', payload));
export const getMessAttendance = (params) => data(api.get('/operations/mess/attendance', { params }));
export const submitMessAttendance = (payload) => data(api.post('/operations/mess/attendance', payload));
export const getMessSummary = (params) => data(api.get('/operations/mess/summary', { params }));
export const getLaundrySlots = (params) => data(api.get('/operations/laundry/slots', { params }));
export const bookLaundrySlot = (payload) => data(api.post('/operations/laundry/slots', payload));
export const getWifiDevices = () => data(api.get('/operations/wifi/devices'));
export const registerWifiDevice = (payload) => data(api.post('/operations/wifi/devices', payload));
export const getWifiUsage = (params) => data(api.get('/operations/wifi/usage', { params }));
export const getParkingPermits = () => data(api.get('/operations/parking/permits'));
export const requestParkingPermit = (payload) => data(api.post('/operations/parking/permits', payload));
export const getApplianceRentals = () => data(api.get('/operations/appliances/rentals'));
export const requestApplianceRental = (payload) => data(api.post('/operations/appliances/rentals', payload));
export const getApplianceSummary = (params) => data(api.get('/operations/appliances/summary', { params }));
export const getParcels = () => data(api.get('/operations/parcels'));
export const getOutpasses = () => data(api.get('/operations/outpasses'));
export const createOutpass = (payload) => data(api.post('/operations/outpasses', payload));
export const getTransfers = () => data(api.get('/operations/transfers'));
export const createTransferRequest = (payload) => data(api.post('/operations/transfers', payload));
export const getMaintenanceTickets = () => data(api.get('/operations/maintenance/tickets'));
export const createMaintenanceTicket = (payload) => data(api.post('/operations/maintenance/tickets', payload));
export const getHousekeepingRequests = () => data(api.get('/operations/housekeeping/requests'));
export const scheduleHousekeeping = (payload) => data(api.post('/operations/housekeeping/requests', payload));
export const getEmergencyContact = (tenantId) => data(api.get(`/operations/emergency-contacts/${tenantId}`));
export const saveEmergencyContact = (tenantId, payload) => data(api.put(`/operations/emergency-contacts/${tenantId}`, payload));
export const getSosAlerts = () => data(api.get('/operations/sos'));
export const triggerSosAlert = (payload) => data(api.post('/operations/sos', payload));
export const getAnnouncements = () => data(api.get('/operations/announcements'));

// Owner and warden operations
export const getProperties = (params) => data(api.get('/properties/my-listings', { params }));
export const createProperty = (payload) => data(api.post('/properties', payload));
export const updateProperty = (id, payload) => data(api.put(`/properties/${id}`, payload));
export const createLease = (payload) => data(api.post('/operations/leases', payload));
export const createInvoice = (payload) => data(api.post('/operations/invoices', payload));
export const reviewTransferRequest = (id, payload) => data(api.patch(`/operations/transfers/${id}/review`, payload));
export const logParcel = (payload) => data(api.post('/operations/parcels', payload));
export const markParcelPickedUp = (id, payload = {}) => data(api.patch(`/operations/parcels/${id}/pickup`, { ...payload, status: 'picked_up', pickedUpAt: new Date().toISOString() }));
export const getOverdueParcels = () => data(api.get('/operations/parcels/overdue'));
export const updateOutpassStatus = (id, payload) => data(api.patch(`/operations/outpasses/${id}/status`, payload));
export const getNightRollCall = (params) => data(api.get('/operations/outpasses/roll-call', { params }));
export const getInspections = (params) => data(api.get('/operations/inspections', { params }));
export const createInspection = (payload) => data(api.post('/operations/inspections', payload));
export const compareInspections = (payload) => data(api.post('/operations/inspections/compare', payload));
export const evaluateMoveOut = (payload) => data(api.post('/operations/move-out/evaluate', payload));
export const settleMoveOut = (payload) => data(api.post('/operations/move-out/settle', payload));
export const updateMaintenanceStatus = (id, payload) => data(api.patch(`/operations/maintenance/${id}/status`, payload));
export const updateHousekeepingStatus = (id, payload) => data(api.patch(`/operations/housekeeping/${id}/status`, payload));
export const getHousekeepingSummary = (params) => data(api.get('/operations/housekeeping/summary', { params }));
export const acknowledgeSosAlert = (id) => data(api.patch(`/operations/sos/${id}/acknowledge`));
export const resolveSosAlert = (id) => data(api.patch(`/operations/sos/${id}/resolve`));
export const getSosSummary = () => data(api.get('/operations/sos/summary'));
export const createAnnouncement = (payload) => data(api.post('/operations/announcements', payload));
export const getParkingOccupancy = (params) => data(api.get('/operations/parking/occupancy', { params }));
export const downloadCsvReport = async (reportType) => {
  const response = await api.get(`/operations/export/${reportType}`, { responseType: 'blob' });
  const href = URL.createObjectURL(response.data);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = `${reportType}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(href);
};

export default {
  getLeases, getInvoices, payInvoice, splitUtilityBill, getMessAttendance, submitMessAttendance, getMessSummary,
  getLaundrySlots, bookLaundrySlot, getWifiDevices, registerWifiDevice, getWifiUsage, getParkingPermits,
  requestParkingPermit, getApplianceRentals, requestApplianceRental, getApplianceSummary, getParcels,
  getOutpasses, createOutpass, getTransfers, createTransferRequest, getMaintenanceTickets,
  createMaintenanceTicket, getHousekeepingRequests, scheduleHousekeeping, getEmergencyContact,
  saveEmergencyContact, getSosAlerts, triggerSosAlert, getAnnouncements,
  getProperties, createProperty, updateProperty, createLease, createInvoice,
  reviewTransferRequest, logParcel, markParcelPickedUp, getOverdueParcels,
  updateOutpassStatus, getNightRollCall, getInspections, createInspection,
  compareInspections, evaluateMoveOut, settleMoveOut, updateMaintenanceStatus,
  updateHousekeepingStatus, getHousekeepingSummary, acknowledgeSosAlert,
  resolveSosAlert, getSosSummary, createAnnouncement, getParkingOccupancy, downloadCsvReport,
};
