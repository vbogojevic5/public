import { Request, Response, NextFunction } from 'express';
import * as paymentService from '../services/paymentService';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';
// @ts-ignore - decimal.js types not available
import Decimal from 'decimal.js';

export const addPaymentMethod = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const method = await paymentService.addPaymentMethod(
      req.user.id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: 'Payment method added successfully',
      data: method,
    });
  } catch (error) {
    next(error);
  }
};

export const getPaymentMethods = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const methods = await paymentService.getUserPaymentMethods(req.user.id);
    res.json({
      success: true,
      data: methods,
    });
  } catch (error) {
    next(error);
  }
};

export const processPayment = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const { rentalId, amount } = req.body;

    if (!rentalId || !amount) {
      throw new AppError('Rental ID and amount are required', 400);
    }

    const result = await paymentService.processPayment(
      req.user.id,
      rentalId,
      new Decimal(amount)
    );
    res.json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const depositCredits = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const { amount } = req.body;

    if (!amount || amount <= 0) {
      throw new AppError('Valid amount is required', 400);
    }

    const result = await paymentService.depositCredits(
      req.user.id,
      parseFloat(amount)
    );
    res.json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getCreditBalance = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const balance = await paymentService.getCreditBalance(req.user.id);
    res.json({
      success: true,
      data: balance,
    });
  } catch (error) {
    next(error);
  }
};

export const deletePaymentMethod = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }
    const { id } = req.params;
    const result = await paymentService.deletePaymentMethod(req.user.id, id);
    res.json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};
