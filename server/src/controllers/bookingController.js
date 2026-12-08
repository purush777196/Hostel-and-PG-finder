import * as bookingService from '../services/bookingService.js';

export const createBooking = async (req, res, next) => {
  try {
    const seekerId = req.user._id || req.user.id;
    const booking = await bookingService.createBooking(seekerId, req.body);

    return res.status(201).json({
      success: true,
      message: 'Booking request created successfully',
      data: booking,
    });
  } catch (error) {
    return next(error);
  }
};

export const getMyBookings = async (req, res, next) => {
  try {
    const seekerId = req.user._id || req.user.id;
    const result = await bookingService.getSeekerBookings(seekerId, req.query);

    return res.status(200).json({
      success: true,
      data: result.bookings,
      pagination: result.pagination,
    });
  } catch (error) {
    return next(error);
  }
};

export const getOwnerBookings = async (req, res, next) => {
  try {
    const ownerId = req.user._id || req.user.id;
    const result = await bookingService.getOwnerBookings(ownerId, req.query);

    return res.status(200).json({
      success: true,
      data: result.bookings,
      pagination: result.pagination,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateBookingStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const updatedBooking = await bookingService.updateBookingStatus(id, req.user, status);

    return res.status(200).json({
      success: true,
      message: `Booking ${status} successfully`,
      data: updatedBooking,
    });
  } catch (error) {
    return next(error);
  }
};
