import * as adminService from '../services/adminService.js';

export const getPendingProperties = async (req, res, next) => {
  try {
    const result = await adminService.getPendingProperties(req.query);
    return res.status(200).json({
      success: true,
      data: result.properties,
      totalPending: result.totalPending,
      pagination: result.pagination,
    });
  } catch (error) {
    return next(error);
  }
};

export const approveProperty = async (req, res, next) => {
  try {
    const adminId = req.user._id || req.user.id;
    const updated = await adminService.approveProperty(req.params.id, adminId);
    return res.status(200).json({
      success: true,
      message: 'Property approved successfully',
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const rejectProperty = async (req, res, next) => {
  try {
    const adminId = req.user._id || req.user.id;
    const reason = req.body.reason ?? req.body.rejectionReason;
    const updated = await adminService.rejectProperty(req.params.id, adminId, reason);
    return res.status(200).json({
      success: true,
      message: 'Property rejected successfully',
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const getDashboardStats = async (req, res, next) => {
  try {
    const stats = await adminService.getDashboardStats();
    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    return next(error);
  }
};
