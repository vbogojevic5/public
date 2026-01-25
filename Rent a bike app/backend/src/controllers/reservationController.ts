import { Request, Response, NextFunction } from 'express';
import * as reservationService from '../services/reservationService';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';

export const createReservation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const reservation = await reservationService.createReservation(
      req.user.id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: 'Reservation created successfully',
      data: reservation,
    });
  } catch (error) {
    next(error);
  }
};

export const getActiveReservation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const reservation = await reservationService.getActiveReservation(
      req.user.id
    );

    if (!reservation) {
      return res.json({
        success: true,
        data: null,
        message: 'No active reservation',
      });
    }

    res.json({
      success: true,
      data: reservation,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelReservation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const { id } = req.params;
    const result = await reservationService.cancelReservation(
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

export const convertToRental = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const { id } = req.params;
    const { latitude, longitude } = req.body;

    if (latitude === undefined || longitude === undefined) {
      throw new AppError('Latitude and longitude are required', 400);
    }

    const rental = await reservationService.convertReservationToRental(
      req.user.id,
      id,
      parseFloat(latitude),
      parseFloat(longitude)
    );
    res.json({
      success: true,
      message: 'Reservation converted to rental successfully',
      data: rental,
    });
  } catch (error) {
    next(error);
  }
};
