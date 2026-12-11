import api from './api';

// ==================== LEASES ====================
export const getLeases = async (params = {}) => {
  const response = await api.get('/operations/leases', { params });
  return response.data;
};

export const createLease = async (data) => {
  const response = await api.post('/operations/leases', data);
  return response.data;
};

// ==================== RENT INVOICES ====================
export const getInvoices = async (params = {}) => {
  const response = await api.get('/operations/invoices', { params });
  return response.data;
};

export const createInvoice = async (data) => {
  const response = await api.post('/operations/invoices', data);
  return response.data;
};

export const payInvoice = async (id, data) => {
  const response = await api.patch(`/operations/invoices/${id}/pay`, data);
  return response.data;
};

// ==================== UTILITY SPLITS ====================
export const splitUtilityBill = async (data) => {
  const response = await api.post('/operations/utilities/split', data);
  return response.data;
};

// ==================== MAINTENANCE TICKETS ====================
export const getMaintenanceTickets = async (params = {}) => {
  const response = await api.get('/operations/maintenance', { params });
  return response.data;
};

export const createMaintenanceTicket = async (data) => {
  const response = await api.post('/operations/maintenance', data);
  return response.data;
};

export const updateMaintenanceTicketStatus = async (id, data) => {
  const response = await api.patch(`/operations/maintenance/${id}/status`, data);
  return response.data;
};

// ==================== HOUSEKEEPING ====================
export const getHousekeepingRequests = async (params = {}) => {
  const response = await api.get('/operations/housekeeping', { params });
  return response.data;
};

export const createHousekeepingRequest = async (data) => {
  const response = await api.post('/operations/housekeeping', data);
  return response.data;
};

export const updateHousekeepingStatus = async (id, data) => {
  const response = await api.patch(`/operations/housekeeping/${id}/status`, data);
  return response.data;
};

export const getHousekeepingSummary = async (params = {}) => {
  const response = await api.get('/operations/housekeeping/summary', { params });
  return response.data;
};

// ==================== MESS ATTENDANCE ====================
export const getMessAttendance = async (params = {}) => {
  const response = await api.get('/operations/mess/attendance', { params });
  return response.data;
};

export const markMessAttendance = async (data) => {
  const response = await api.post('/operations/mess/attendance', data);
  return response.data;
};

export const getMessSummary = async (params = {}) => {
  const response = await api.get('/operations/mess/summary', { params });
  return response.data;
};

// ==================== LAUNDRY SLOTS ====================
export const getLaundrySlots = async (params = {}) => {
  const response = await api.get('/operations/laundry/slots', { params });
  return response.data;
};

export const createLaundrySlot = async (data) => {
  const response = await api.post('/operations/laundry/slots', data);
  return response.data;
};

export const updateLaundrySlot = async (id, data) => {
  const response = await api.patch(`/operations/laundry/slots/${id}`, data);
  return response.data;
};

// ==================== GATE PARCELS ====================
export const getParcels = async (params = {}) => {
  const response = await api.get('/operations/parcels', { params });
  return response.data;
};

export const createParcel = async (data) => {
  const response = await api.post('/operations/parcels', data);
  return response.data;
};

export const pickupParcel = async (id, data) => {
  const response = await api.patch(`/operations/parcels/${id}/pickup`, data);
  return response.data;
};

export const getOverdueParcels = async (params = {}) => {
  const response = await api.get('/operations/parcels/overdue', { params });
  return response.data;
};

// ==================== ROOM TRANSFERS ====================
export const getRoomTransfers = async (params = {}) => {
  const response = await api.get('/operations/transfers', { params });
  return response.data;
};

export const createRoomTransfer = async (data) => {
  const response = await api.post('/operations/transfers', data);
  return response.data;
};

export const reviewRoomTransfer = async (id, data) => {
  const response = await api.patch(`/operations/transfers/${id}/review`, data);
  return response.data;
};

// ==================== MOVE-OUT SETTLEMENTS ====================
export const evaluateMoveOut = async (data) => {
  const response = await api.post('/operations/move-out/evaluate', data);
  return response.data;
};

export const settleMoveOut = async (data) => {
  const response = await api.post('/operations/move-out/settle', data);
  return response.data;
};

// ==================== ROOM INSPECTIONS ====================
export const getInspections = async (params = {}) => {
  const response = await api.get('/operations/inspections', { params });
  return response.data;
};

export const createInspection = async (data) => {
  const response = await api.post('/operations/inspections', data);
  return response.data;
};

export const compareInspections = async (data) => {
  const response = await api.post('/operations/inspections/compare', data);
  return response.data;
};

// ==================== EMERGENCY CONTACTS ====================
export const getEmergencyContact = async (tenantId) => {
  const response = await api.get(`/operations/emergency-contacts/${tenantId}`);
  return response.data;
};

export const updateEmergencyContact = async (tenantId, data) => {
  const response = await api.put(`/operations/emergency-contacts/${tenantId}`, data);
  return response.data;
};

// ==================== SOS ALERTS ====================
export const getSosAlerts = async (params = {}) => {
  const response = await api.get('/operations/sos', { params });
  return response.data;
};

export const createSosAlert = async (data) => {
  const response = await api.post('/operations/sos', data);
  return response.data;
};

export const acknowledgeSosAlert = async (id, data) => {
  const response = await api.patch(`/operations/sos/${id}/acknowledge`, data);
  return response.data;
};

export const resolveSosAlert = async (id, data) => {
  const response = await api.patch(`/operations/sos/${id}/resolve`, data);
  return response.data;
};

export const getSosSummary = async (params = {}) => {
  const response = await api.get('/operations/sos/summary', { params });
  return response.data;
};

// ==================== OUTPASSES ====================
export const getOutpasses = async (params = {}) => {
  const response = await api.get('/operations/outpasses', { params });
  return response.data;
};

export const createOutpass = async (data) => {
  const response = await api.post('/operations/outpasses', data);
  return response.data;
};

export const updateOutpassStatus = async (id, data) => {
  const response = await api.patch(`/operations/outpasses/${id}/status`, data);
  return response.data;
};

export const getNightRollCall = async (params = {}) => {
  const response = await api.get('/operations/outpasses/roll-call', { params });
  return response.data;
};

// ==================== PARKING PERMITS ====================
export const getParkingPermits = async (params = {}) => {
  const response = await api.get('/operations/parking', { params });
  return response.data;
};

export const createParkingPermit = async (data) => {
  const response = await api.post('/operations/parking', data);
  return response.data;
};

export const updateParkingPermit = async (id, data) => {
  const response = await api.patch(`/operations/parking/${id}`, data);
  return response.data;
};

export const getParkingOccupancy = async (params = {}) => {
  const response = await api.get('/operations/parking/occupancy', { params });
  return response.data;
};

// ==================== ROOM MANAGEMENT (via properties) ====================
export const getRooms = async (params = {}) => {
  const { propertyId, ...rest } = params;
  const response = await api.get(`/properties/${propertyId}/rooms`, { params: rest });
  return response.data;
};

export const createRoom = async (propertyId, data) => {
  const response = await api.post(`/properties/${propertyId}/rooms`, data);
  return response.data;
};

export const updateRoom = async (propertyId, roomId, data) => {
  const response = await api.patch(`/properties/${propertyId}/rooms/${roomId}`, data);
  return response.data;
};

// ==================== ROOM TRANSFER REVIEW ALIASES ====================
export const approveRoomTransfer = async (id, data) => {
  const response = await api.patch(`/operations/transfers/${id}/review`, { ...data, status: 'approved' });
  return response.data;
};

export const rejectRoomTransfer = async (id, data) => {
  const response = await api.patch(`/operations/transfers/${id}/review`, { ...data, status: 'rejected' });
  return response.data;
};

// ==================== APPLIANCE RENTALS ====================
export const getApplianceRentals = async (params = {}) => {
  const response = await api.get('/operations/appliances', { params });
  return response.data;
};

export const createApplianceRental = async (data) => {
  const response = await api.post('/operations/appliances', data);
  return response.data;
};

export const getApplianceSummary = async (params = {}) => {
  const response = await api.get('/operations/appliances/summary', { params });
  return response.data;
};

// ==================== WIFI DEVICES ====================
export const getWifiDevices = async (params = {}) => {
  const response = await api.get('/operations/wifi/devices', { params });
  return response.data;
};

export const createWifiDevice = async (data) => {
  const response = await api.post('/operations/wifi/devices', data);
  return response.data;
};

export const getWifiUsage = async (params = {}) => {
  const response = await api.get('/operations/wifi/usage', { params });
  return response.data;
};

// ==================== ANNOUNCEMENTS ====================
export const getAnnouncements = async (params = {}) => {
  const response = await api.get('/operations/announcements', { params });
  return response.data;
};

export const createAnnouncement = async (data) => {
  const response = await api.post('/operations/announcements', data);
  return response.data;
};

export const markAnnouncementRead = async (id, userId) => {
  const response = await api.patch(`/operations/announcements/${id}/read`, { userId });
  return response.data;
};

export const acknowledgeAnnouncement = async (id, userId) => {
  const response = await api.patch(`/operations/announcements/${id}/acknowledge`, { userId });
  return response.data;
};

export const updateAnnouncement = async (id, data) => {
  const response = await api.patch(`/operations/announcements/${id}`, data);
  return response.data;
};

// ==================== VISITOR PASSES ====================
export const getVisitorPasses = async (params = {}) => {
  const response = await api.get('/operations/visitor-passes', { params });
  return response.data;
};

export const createVisitorPass = async (data) => {
  const response = await api.post('/operations/visitor-passes', data);
  return response.data;
};

export const updateVisitorPassStatus = async (id, data) => {
  const response = await api.patch(`/operations/visitor-passes/${id}/status`, data);
  return response.data;
};

export const checkVisitorCurfew = async (params = {}) => {
  const response = await api.get('/operations/visitor-passes/curfew', { params });
  return response.data;
};

// ==================== NOTIFICATIONS ====================
export const createNotification = async (data) => {
  const response = await api.post('/operations/notifications', data);
  return response.data;
};

export const getNotificationSummary = async (notifications) => {
  const response = await api.get('/operations/notifications/summary', { params: { notifications: JSON.stringify(notifications) } });
  return response.data;
};

export const checkRentReminder = async (data) => {
  const response = await api.post('/operations/notifications/rent-reminder', data);
  return response.data;
};

// ==================== CSV EXPORT ====================
export const exportReport = async (reportType, params = {}) => {
  const response = await api.get(`/operations/export/${reportType}`, { params, responseType: 'blob' });
  return response.data;
};

// ==================== ADMIN MODERATION ====================
export const getPendingProperties = async (params = {}) => {
  const response = await api.get('/admin/properties/pending', { params });
  return response.data;
};

export const getPropertiesForAdmin = async (params = {}) => {
  // Alias for getPendingProperties with status='all' to get all properties
  return getPendingProperties({ ...params, status: params.status || 'all' });
};

export const verifyProperty = async (id, data) => {
  const response = await api.patch(`/admin/properties/${id}/verify`, data);
  return response.data;
};

export const getVerificationChecklist = async (propertyId) => {
  const response = await api.get(`/admin/properties/${propertyId}/verification-checklist`);
  return response.data;
};

export const getListingCompleteness = async (params = {}) => {
  const response = await api.get('/admin/listings/completeness', { params });
  return response.data;
};

export const getAdminReviews = async (params = {}) => {
  const response = await api.get('/admin/reviews', { params });
  return response.data;
};

export const getPropertyReviews = async (propertyId) => {
  return getAdminReviews({ propertyId });
};

export const moderateReview = async (id, data) => {
  const response = await api.patch(`/admin/reviews/${id}/moderate`, data);
  return response.data;
};

export const getAdminStats = async () => {
  const response = await api.get('/admin/stats');
  return response.data;
};

export default {
  // Leases
  getLeases,
  createLease,
  // Invoices
  getInvoices,
  createInvoice,
  payInvoice,
  // Utilities
  splitUtilityBill,
  // Maintenance
  getMaintenanceTickets,
  createMaintenanceTicket,
  updateMaintenanceTicketStatus,
  // Housekeeping
  getHousekeepingRequests,
  createHousekeepingRequest,
  updateHousekeepingStatus,
  getHousekeepingSummary,
  // Mess
  getMessAttendance,
  markMessAttendance,
  getMessSummary,
  // Laundry
  getLaundrySlots,
  createLaundrySlot,
  updateLaundrySlot,
  // Parcels
  getParcels,
  createParcel,
  pickupParcel,
  getOverdueParcels,
  // Transfers
  getRoomTransfers,
  createRoomTransfer,
  reviewRoomTransfer,
  // Move-out
  evaluateMoveOut,
  settleMoveOut,
  // Inspections
  getInspections,
  createInspection,
  compareInspections,
  // Emergency
  getEmergencyContact,
  updateEmergencyContact,
  // SOS
  getSosAlerts,
  createSosAlert,
  acknowledgeSosAlert,
  resolveSosAlert,
  getSosSummary,
  // Outpasses
  getOutpasses,
  createOutpass,
  updateOutpassStatus,
  getNightRollCall,
  // Parking
  getParkingPermits,
  createParkingPermit,
  updateParkingPermit,
  getParkingOccupancy,
  // Room Management
  getRooms,
  createRoom,
  updateRoom,
  // Room Transfer Review Aliases
  approveRoomTransfer,
  rejectRoomTransfer,
  // Appliances
  getApplianceRentals,
  createApplianceRental,
  getApplianceSummary,
  // WiFi
  getWifiDevices,
  createWifiDevice,
  getWifiUsage,
  // Announcements
  getAnnouncements,
  createAnnouncement,
  markAnnouncementRead,
  acknowledgeAnnouncement,
  updateAnnouncement,
  // Visitor Passes
  getVisitorPasses,
  createVisitorPass,
  updateVisitorPassStatus,
  checkVisitorCurfew,
  // Notifications
  createNotification,
  getNotificationSummary,
  checkRentReminder,
  // Export
  exportReport,
  // Admin
  getPendingProperties,
  getPropertiesForAdmin,
  verifyProperty,
  getVerificationChecklist,
  getListingCompleteness,
  getAdminReviews,
  getPropertyReviews,
  moderateReview,
  getAdminStats,
};