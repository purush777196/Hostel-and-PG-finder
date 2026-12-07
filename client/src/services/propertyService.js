import api from './api';

/**
 * Build multipart FormData from a structured property payload and file list.
 * Supports both create and edit modes (preserving existingImages).
 */
export const buildPropertyFormData = (propertyData, newFiles = [], existingImages = null) => {
  const formData = new FormData();

  if (propertyData.status) {
    formData.append('status', propertyData.status);
  }
  formData.append('name', (propertyData.name || '').trim());
  formData.append('description', (propertyData.description || '').trim());
  if (propertyData.genderType) {
    formData.append('genderType', propertyData.genderType);
  }
  formData.append('location', JSON.stringify(propertyData.location || {}));
  formData.append('rooms', JSON.stringify(propertyData.rooms || []));
  formData.append('amenities', JSON.stringify(propertyData.amenities || []));
  formData.append('houseRules', JSON.stringify(propertyData.houseRules || []));
  formData.append('foodMenu', JSON.stringify(propertyData.foodMenu || []));
  formData.append('nearbyLandmarks', JSON.stringify(propertyData.nearbyLandmarks || []));

  if (existingImages !== null) {
    formData.append('existingImages', JSON.stringify(existingImages));
  }

  newFiles.forEach((file) => {
    formData.append('images', file);
  });

  return formData;
};

/**
 * Fetch all properties owned by the current owner.
 */
export const getMyProperties = async () => {
  const response = await api.get('/properties/my-listings');
  return response.data;
};

/**
 * Fetch a single property by ID.
 */
export const getPropertyById = async (id) => {
  const response = await api.get(`/properties/${id}`);
  return response.data;
};

/**
 * Create a new property listing.
 */
export const createProperty = async (payload) => {
  const isFormData = payload instanceof FormData;
  const response = await api.post('/properties', payload, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  });
  return response.data;
};

/**
 * Update an existing property listing.
 */
export const updateProperty = async (id, payload) => {
  const isFormData = payload instanceof FormData;
  const response = await api.put(`/properties/${id}`, payload, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  });
  return response.data;
};

/**
 * Quickly update available beds for a specific sharing type on a property.
 */
export const updateBedAvailability = async (id, { sharingType, availableBeds }) => {
  const response = await api.patch(`/properties/${id}/beds`, {
    sharingType,
    availableBeds,
  });
  return response.data;
};

/**
 * Delete a property listing.
 */
export const deleteProperty = async (id) => {
  const response = await api.delete(`/properties/${id}`);
  return response.data;
};
