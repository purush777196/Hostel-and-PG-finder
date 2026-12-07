import api from './api';

/**
 * Create a new booking or visit request
 * @param {{ propertyId: string, requestType: 'visit' | 'booking', preferredDate: string, sharingType?: number }} payload
 */
export const createBooking = async (payload) => {
  const response = await api.post('/bookings', payload);
  return response.data;
};

/**
 * Fetch bookings created by the logged-in seeker
 */
export const getMyBookings = async (params = {}) => {
  const response = await api.get('/bookings/my', { params });
  return response.data;
};

/**
 * Fetch incoming booking/visit requests for the logged-in owner
 */
export const getOwnerBookings = async (params = {}) => {
  const response = await api.get('/bookings/owner', { params });
  return response.data;
};

/**
 * Update booking status (confirm/reject by owner, cancel by seeker)
 */
export const updateBookingStatus = async (bookingId, status) => {
  const response = await api.patch(`/bookings/${bookingId}/status`, { status });
  return response.data;
};
