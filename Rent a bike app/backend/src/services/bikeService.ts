import { z } from 'zod';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
import { BikeType, BikeStatus } from '@prisma/client';
import * as qrService from './qrService';

const createBikeSchema = z.object({
  bikeCode: z.string().min(1, 'Bike code is required'),
  type: z.nativeEnum(BikeType),
  pricePerHour: z.number().positive('Price must be positive'),
  startingPrice: z.number().min(0, 'Starting price must be non-negative').optional().default(0),
  status: z.nativeEnum(BikeStatus).default(BikeStatus.AVAILABLE),
  currentLatitude: z.number().optional(),
  currentLongitude: z.number().optional(),
});

const updateBikeSchema = z.object({
  type: z.nativeEnum(BikeType).optional(),
  pricePerHour: z.number().positive().optional(),
  startingPrice: z.number().min(0, 'Starting price must be non-negative').optional(),
  status: z.nativeEnum(BikeStatus).optional(),
  currentLatitude: z.number().optional(),
  currentLongitude: z.number().optional(),
});

export const getAllBikes = async (filters: {
  type?: BikeType;
  status?: BikeStatus;
  latitude?: number;
  longitude?: number;
  radius?: number; // in meters
}) => {
  const where: any = {};

  if (filters.type) {
    where.type = filters.type;
  }

  if (filters.status) {
    where.status = filters.status;
  }

  // If location filters are provided, filter by proximity
  if (filters.latitude && filters.longitude && filters.radius) {
    // This is a simplified approach. For production, use PostGIS for proper geospatial queries
    where.currentLatitude = {
      gte: filters.latitude - (filters.radius / 111000), // rough conversion
      lte: filters.latitude + (filters.radius / 111000),
    };
    where.currentLongitude = {
      gte: filters.longitude - (filters.radius / 111000),
      lte: filters.longitude + (filters.radius / 111000),
    };
  }

  const bikes = await prisma.bike.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  });

  return bikes;
};

export const getBikeById = async (id: string) => {
  const bike = await prisma.bike.findUnique({
    where: { id },
  });

  if (!bike) {
    throw new AppError('Bike not found', 404);
  }

  return bike;
};

export const createBike = async (data: z.infer<typeof createBikeSchema>) => {
  const validatedData = createBikeSchema.parse(data);

  // Check if bike code already exists
  const existingBike = await prisma.bike.findUnique({
    where: { bikeCode: validatedData.bikeCode },
  });

  if (existingBike) {
    throw new AppError('Bike code already exists', 400);
  }

  const bike = await prisma.bike.create({
    data: validatedData,
  });

  // Auto-generate QR code for the new bike
  try {
    await qrService.generateQRCode(bike.id);
  } catch (error) {
    // Log error but don't fail bike creation if QR generation fails
    console.error(`Failed to generate QR code for bike ${bike.id}:`, error);
  }

  // Fetch bike with QR code URL
  const bikeWithQR = await prisma.bike.findUnique({
    where: { id: bike.id },
  });

  return bikeWithQR || bike;
};

export const updateBike = async (
  id: string,
  data: z.infer<typeof updateBikeSchema>
) => {
  // Check if bike exists
  const existingBike = await prisma.bike.findUnique({
    where: { id },
  });

  if (!existingBike) {
    throw new AppError('Bike not found', 404);
  }

  const validatedData = updateBikeSchema.parse(data);

  const bike = await prisma.bike.update({
    where: { id },
    data: validatedData,
  });

  return bike;
};

export const updateBikeStatus = async (
  id: string,
  status: BikeStatus
) => {
  const bike = await prisma.bike.findUnique({
    where: { id },
  });

  if (!bike) {
    throw new AppError('Bike not found', 404);
  }

  const updatedBike = await prisma.bike.update({
    where: { id },
    data: { status },
  });

  return updatedBike;
};

export const getNearbyBikes = async (
  latitude: number,
  longitude: number,
  radius: number = 5000 // default 5km
) => {
  // Simplified proximity search
  // For production, use PostGIS with proper geospatial queries
  const latRange = radius / 111000; // rough conversion to degrees
  const lngRange = radius / (111000 * Math.cos(latitude * Math.PI / 180));

  const bikes = await prisma.bike.findMany({
    where: {
      status: BikeStatus.AVAILABLE,
      currentLatitude: {
        gte: latitude - latRange,
        lte: latitude + latRange,
      },
      currentLongitude: {
        gte: longitude - lngRange,
        lte: longitude + lngRange,
      },
    },
  });

  // Calculate distances and sort
  const bikesWithDistance = bikes.map((bike) => {
    if (!bike.currentLatitude || !bike.currentLongitude) {
      return { ...bike, distance: null };
    }

    const distance = calculateDistance(
      latitude,
      longitude,
      Number(bike.currentLatitude),
      Number(bike.currentLongitude)
    );

    return { ...bike, distance };
  });

  return bikesWithDistance.sort((a, b) => {
    if (a.distance === null) return 1;
    if (b.distance === null) return -1;
    return a.distance - b.distance;
  });
};

// Haversine formula to calculate distance between two coordinates
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth's radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in meters
}
