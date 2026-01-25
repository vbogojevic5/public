import { Request, Response, NextFunction } from 'express';
import * as rentalService from '../services/rentalService';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';

export const startRental = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const rental = await rentalService.startRental(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Rental started successfully',
      data: rental,
    });
  } catch (error) {
    next(error);
  }
};

export const getActiveRental = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const rental = await rentalService.getActiveRental(req.user.id);

    if (!rental) {
      return res.json({
        success: true,
        data: null,
        message: 'No active rental',
      });
    }

    // Calculate current price (accounting for pauses)
    const currentPrice = rentalService.calculateRentalPrice({
      startTime: rental.startTime,
      endTime: rental.endTime,
      pausedAt: rental.pausedAt,
      totalPausedSeconds: rental.totalPausedSeconds,
      bike: rental.bike,
    });

    res.json({
      success: true,
      data: {
        ...rental,
        currentPrice: currentPrice.toString(),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const endRental = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const rental = await rentalService.endRental(req.user.id, req.body);
    res.json({
      success: true,
      message: 'Rental ended successfully',
      data: rental,
    });
  } catch (error) {
    next(error);
  }
};

export const getRentalHistory = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const rentals = await rentalService.getRentalHistory(req.user.id);
    res.json({
      success: true,
      data: rentals,
    });
  } catch (error) {
    next(error);
  }
};

export const pauseRental = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const { rentalId } = req.params;
    const { latitude, longitude } = req.body;

    if (latitude === undefined || longitude === undefined) {
      throw new AppError('Latitude and longitude are required', 400);
    }

    const rental = await rentalService.pauseRental(
      req.user.id,
      rentalId,
      parseFloat(latitude),
      parseFloat(longitude)
    );
    res.json({
      success: true,
      message: 'Rental paused successfully',
      data: rental,
    });
  } catch (error) {
    next(error);
  }
};

export const resumeRental = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const { rentalId } = req.params;
    const rental = await rentalService.resumeRental(req.user.id, rentalId);
    res.json({
      success: true,
      message: 'Rental resumed successfully',
      data: rental,
    });
  } catch (error) {
    next(error);
  }
};
