import api from './api';

export const getPropertyReviews = async (propertyId, params = {}) => {
  const response = await api.get(`/reviews/${propertyId}`, { params });
  return response.data;
};

export const createReview = async (propertyId, payload) => {
  const response = await api.post(`/reviews/${propertyId}`, payload);
  return response.data;
};

export const updateReview = async (reviewId, payload) => {
  const response = await api.patch(`/reviews/${reviewId}`, payload);
  return response.data;
};

export const deleteReview = async (reviewId) => {
  const response = await api.delete(`/reviews/${reviewId}`);
  return response.data;
};
