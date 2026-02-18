import { Request, Response, NextFunction } from 'express';
import * as rentalService from '../services/rentalService';
import * as locationHistoryService from '../services/locationHistoryService';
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

    
    const elapsedSeconds = rentalService.getActiveRentalElapsedSeconds({
      startTime: rental.startTime,
      pausedAt: rental.pausedAt,
      totalPausedSeconds: rental.totalPausedSeconds,
    });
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
        elapsedSeconds,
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




export const updateLocation = async (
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

    
    const rental = await rentalService.getActiveRental(req.user.id);

    if (!rental || rental.id !== rentalId) {
      throw new AppError('Active rental not found or unauthorized', 404);
    }

    
    const location = await locationHistoryService.recordLocation(
      rental.bikeId,
      parseFloat(latitude),
      parseFloat(longitude),
      rentalId
    );

    res.json({
      success: true,
      message: 'Location updated',
      data: location,
    });
  } catch (error) {
    next(error);
  }
};




export const getRentalLocationHistory = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const { rentalId } = req.params;

    
    const result = await locationHistoryService.getRentalLocationHistory(rentalId);

    if (result.rental.userId !== req.user.id) {
      throw new AppError('Unauthorized', 403);
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};




export const hideRental = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const { rentalId } = req.params;
    await rentalService.hideRentalForUser(req.user.id, rentalId);

    res.json({
      success: true,
      message: 'Rental removed from your history',
    });
  } catch (error) {
    next(error);
  }
};




export const getUserLocationHistory = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const { startDate, endDate, limit } = req.query;

    const options: any = {};
    if (startDate) options.startDate = new Date(startDate as string);
    if (endDate) options.endDate = new Date(endDate as string);
    if (limit) options.limit = parseInt(limit as string);

    const history = await locationHistoryService.getUserLocationHistory(
      req.user.id,
      options
    );

    res.json({
      success: true,
      data: history,
    });
  } catch (error) {
    next(error);
  }
};
