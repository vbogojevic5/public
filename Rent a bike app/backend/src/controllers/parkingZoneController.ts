import { Request, Response, NextFunction } from 'express';
import * as parkingZoneService from '../services/parkingZoneService';
import { AppError } from '../utils/errors';

export const getAllParkingZones = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const zones = await parkingZoneService.getAllParkingZones();
    res.json({
      success: true,
      data: zones,
    });
  } catch (error) {
    next(error);
  }
};

export const getParkingZoneById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const zone = await parkingZoneService.getParkingZoneById(id);
    res.json({
      success: true,
      data: zone,
    });
  } catch (error) {
    next(error);
  }
};

export const createParkingZone = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const zone = await parkingZoneService.createParkingZone(req.body);
    res.status(201).json({
      success: true,
      message: 'Parking zone created successfully',
      data: zone,
    });
  } catch (error) {
    next(error);
  }
};

export const updateParkingZone = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const zone = await parkingZoneService.updateParkingZone(id, req.body);
    res.json({
      success: true,
      message: 'Parking zone updated successfully',
      data: zone,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteParkingZone = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const result = await parkingZoneService.deleteParkingZone(id);
    res.json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

export const validateLocation = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { latitude, longitude } = req.body;

    if (latitude === undefined || longitude === undefined) {
      throw new AppError('Latitude and longitude are required', 400);
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lng)) {
      throw new AppError('Invalid latitude or longitude', 400);
    }

    const result = await parkingZoneService.validateLocationInZone(lat, lng);
    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getNearestZones = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { latitude, longitude, limit } = req.query;

    if (!latitude || !longitude) {
      throw new AppError('Latitude and longitude are required', 400);
    }

    const lat = parseFloat(latitude as string);
    const lng = parseFloat(longitude as string);
    const lim = limit ? parseInt(limit as string) : 5;

    if (isNaN(lat) || isNaN(lng)) {
      throw new AppError('Invalid latitude or longitude', 400);
    }

    const zones = await parkingZoneService.getNearestParkingZones(lat, lng, lim);
    res.json({
      success: true,
      data: zones,
    });
  } catch (error) {
    next(error);
  }
};
