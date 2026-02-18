import { Request, Response, NextFunction } from 'express';
import * as notificationService from '../services/notificationService';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';

export const getNotifications = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const notifications = await notificationService.getUserNotifications(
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
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const { id } = req.params;
    const notification = await notificationService.markNotificationAsRead(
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

export const deleteNotification = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const { id } = req.params;
    const result = await notificationService.deleteNotification(
      req.user.id,
      id
    );
    res.json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

export const registerPushToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const token = typeof req.body?.token === 'string' ? req.body.token : '';
    if (!token) {
      return res.status(400).json({ success: false, message: 'Token is required' });
    }
    await notificationService.registerPushToken(req.user.id, token);
    res.json({ success: true, message: 'Push token registered' });
  } catch (error) {
    next(error);
  }
};

export const unregisterPushToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const token = (req.body as { token?: string }).token as string;
    if (token) await notificationService.unregisterPushToken(req.user.id, token);
    res.json({ success: true, message: 'Push token unregistered' });
  } catch (error) {
    next(error);
  }
};
