import { Response, NextFunction } from 'express';
import * as adminNotificationService from '../services/adminNotificationService';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';

export const getNotifications = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const notifications = await adminNotificationService.getNotificationsForAdmin(
      req.user.id
    );
    res.json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const { id } = req.params;
    const notification = await adminNotificationService.markNotificationAsRead(
      req.user.id,
      id
    );
    res.json({
      success: true,
      message: 'Notification marked as read',
      data: notification,
    });
  } catch (error) {
    next(error);
  }
};
