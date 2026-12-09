/**
 * Determines bed availability status ('sold_out' | 'limited' | 'available')
 * from available and total bed counts.
 */
export const getAvailabilityStatus = (availableBeds, totalBeds) => {
  const available = Number(availableBeds);
  const total = Number(totalBeds);

  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(available) || available <= 0) {
    return 'sold_out';
  }

  if (available <= 2 || available / total <= 0.25) {
    return 'limited';
  }

  return 'available';
};

/**
 * Validates room capacity and rent invariants for an array of room configurations.
 */
export const validateRoomCapacities = (rooms = []) => {
  const errors = [];

  if (!Array.isArray(rooms) || rooms.length === 0) {
    errors.push('At least one room configuration is required');
    return { valid: false, errors };
  }

  rooms.forEach((room, index) => {
    if (!room || typeof room !== 'object' || Array.isArray(room)) {
      errors.push(`rooms[${index}] must be an object`);
      return;
    }

    const totalBedsValid = Number.isInteger(room.totalBeds) && room.totalBeds >= 1;
    if (!totalBedsValid) {
      errors.push(`rooms[${index}].totalBeds must be an integer >= 1`);
    }

    const availableBedsValid =
      Number.isInteger(room.availableBeds) && room.availableBeds >= 0;
    if (!availableBedsValid) {
      errors.push(`rooms[${index}].availableBeds must be an integer >= 0`);
    } else if (totalBedsValid && room.availableBeds > room.totalBeds) {
      errors.push(`rooms[${index}].availableBeds cannot exceed totalBeds`);
    }

    const monthlyRentValid =
      typeof room.monthlyRent === 'number' &&
      Number.isFinite(room.monthlyRent) &&
      room.monthlyRent >= 0;
    if (!monthlyRentValid) {
      errors.push(`rooms[${index}].monthlyRent must be a finite number >= 0`);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Returns a shallow-cloned room object with availableBeds adjusted by delta
 * and clamped within [0, room.totalBeds].
 */
export const adjustRoomAvailableBeds = (room, delta) => {
  if (!room || typeof room !== 'object') {
    return room;
  }

  const maxBeds = Math.max(0, Number(room.totalBeds) || 0);
  const currentBeds = Number(room.availableBeds) || 0;
  const shift = Number(delta) || 0;
  const nextBeds = Math.min(maxBeds, Math.max(0, currentBeds + shift));

  return {
    ...room,
    availableBeds: nextBeds,
  };
};
