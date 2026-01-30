import { Request, Response, NextFunction } from 'express';
import * as bikeService from '../services/bikeService';
import { AppError } from '../utils/errors';
import { BikeType, BikeStatus } from '@prisma/client';
import path from 'path';
import fs from 'fs/promises';

export const getAllBikes = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { type, status, latitude, longitude, radius } = req.query;

    const filters: any = {};
    if (type) filters.type = type as BikeType;
    
    // Regular users can only see AVAILABLE bikes
    // Admins can see all bikes (unless they specify a status filter)
    const user = (req as any).user;
    if (user && user.role === 'ADMIN') {
      // Admin can see all bikes or filter by status
      if (status) {
        filters.status = status as BikeStatus;
      }
      // If no status filter, don't filter by status (show all)
    } else {
      // Regular users or unauthenticated requests only see available bikes
      filters.status = BikeStatus.AVAILABLE;
    }
    
    if (latitude) filters.latitude = parseFloat(latitude as string);
    if (longitude) filters.longitude = parseFloat(longitude as string);
    if (radius) filters.radius = parseFloat(radius as string);

    // Pass userId to filter out bikes reserved by other users
    if (user) {
      filters.userId = user.id;
    }

    const bikes = await bikeService.getAllBikes(filters);
    res.json({
      success: true,
      data: bikes,
    });
  } catch (error) {
    next(error);
  }
};

export const getBikeById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const bike = await bikeService.getBikeById(id);
    res.json({
      success: true,
      data: bike,
    });
  } catch (error) {
    next(error);
  }
};

export const createBike = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const bike = await bikeService.createBike(req.body);
    res.status(201).json({
      success: true,
      message: 'Bike created successfully',
      data: bike,
    });
  } catch (error) {
    next(error);
  }
};

export const updateBike = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const bike = await bikeService.updateBike(id, req.body);
    res.json({
      success: true,
      message: 'Bike updated successfully',
      data: bike,
    });
  } catch (error) {
    next(error);
  }
};

export const updateBikeStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !Object.values(BikeStatus).includes(status)) {
      throw new AppError('Valid status is required', 400);
    }

    const bike = await bikeService.updateBikeStatus(id, status as BikeStatus);
    res.json({
      success: true,
      message: 'Bike status updated successfully',
      data: bike,
    });
  } catch (error) {
    next(error);
  }
};

export const getBikeQRCode = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const bike = await bikeService.getBikeById(id);
    
    if (!bike.qrCodeUrl) {
      return res.status(404).json({
        success: false,
        message: 'QR code not found for this bike',
      });
    }

    // Extract filename from URL (e.g., /qrcodes/qr-BIKE001-xxx.png)
    const fileName = bike.qrCodeUrl.split('/').pop();
    const filePath = path.join(__dirname, '../../qrcodes', fileName || '');

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: 'QR code file not found',
      });
    }

    // Serve the file
    res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
};

export const deleteBike = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const result = await bikeService.deleteBike(id);
    res.json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

export const getNearbyBikes = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { latitude, longitude, radius } = req.query;

    if (!latitude || !longitude) {
      throw new AppError('Latitude and longitude are required', 400);
    }

    const lat = parseFloat(latitude as string);
    const lng = parseFloat(longitude as string);
    const rad = radius ? parseFloat(radius as string) : 5000;

    if (isNaN(lat) || isNaN(lng)) {
      throw new AppError('Invalid latitude or longitude', 400);
    }

    // Get userId if user is authenticated
    const user = (req as any).user;
    const userId = user?.id;

    const bikes = await bikeService.getNearbyBikes(lat, lng, rad, userId);
    res.json({
      success: true,
      data: bikes,
    });
  } catch (error) {
    next(error);
  }
};
