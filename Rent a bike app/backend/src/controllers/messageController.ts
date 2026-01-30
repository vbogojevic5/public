import { Request, Response, NextFunction } from 'express';
import * as messageService from '../services/messageService';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';

export const sendMessage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const message = await messageService.sendUserMessage(
      req.user.id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const messages = await messageService.getMessages(req.user.id);
    res.json({
      success: true,
      data: messages,
    });
  } catch (error) {
    next(error);
  }
};

export const getUnreadCount = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const count = await messageService.getUnreadCount(req.user.id);
    res.json({
      success: true,
      data: { unreadCount: count },
    });
  } catch (error) {
    next(error);
  }
};

export const sendAdminMessage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const { userId } = req.params;
    const message = await messageService.sendAdminMessage(
      userId,
      req.user.id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllUserMessages = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const users = await messageService.getAllUserMessages();
    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

/** Admin: get all messages for a specific user (support conversation) */
export const getMessagesForUser = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const { userId } = req.params;
    const messages = await messageService.getMessagesForUserAsAdmin(userId);
    res.json({
      success: true,
      data: messages,
    });
  } catch (error) {
    next(error);
  }
};
