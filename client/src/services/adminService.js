import api from './api';

export const getAdminDashboard = async () => {
  const response = await api.get('/admin/dashboard');
  return response.data;
};

export const getPendingProperties = async (params = {}) => {
  const response = await api.get('/admin/properties/pending', { params });
  return response.data;
};

export const approveProperty = async (propertyId) => {
  const response = await api.patch(`/admin/properties/${propertyId}/approve`);
  return response.data;
};

export const rejectProperty = async (propertyId, reason) => {
  const response = await api.patch(`/admin/properties/${propertyId}/reject`, { reason });
  return response.data;
};
