import { z } from 'zod';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
import { BikeType, BikeStatus, ReservationStatus } from '@prisma/client';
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
  userId?: string; // Optional: filter out bikes reserved by other users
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
    include: {
      reservations: {
        where: {
          status: ReservationStatus.ACTIVE,
          expiryTime: {
            gt: new Date(), // Not expired
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Filter out bikes that are reserved by other users
  const filteredBikes = filters.userId
    ? bikes.filter((bike) => {
        // If bike has active reservations
        if (bike.reservations && bike.reservations.length > 0) {
          // Only show if reserved by current user
          return bike.reservations.some((res) => res.userId === filters.userId);
        }
        // No reservations, show the bike
        return true;
      })
    : bikes.filter((bike) => {
        // If no userId provided, exclude all bikes with active reservations
        return !bike.reservations || bike.reservations.length === 0;
      });

  // Remove reservations from the result
  return filteredBikes.map(({ reservations, ...bike }) => bike);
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

export const deleteBike = async (id: string) => {
  const bike = await prisma.bike.findUnique({
    where: { id },
    include: {
      rentals: { take: 1 },
      reservations: { where: { status: ReservationStatus.ACTIVE }, take: 1 },
    },
  });

  if (!bike) {
    throw new AppError('Bike not found', 404);
  }

  if (bike.rentals.length > 0) {
    throw new AppError('Cannot delete bike with rental history', 400);
  }

  if (bike.reservations.length > 0) {
    throw new AppError('Cannot delete bike with active reservation', 400);
  }

  await prisma.problemReport.updateMany({
    where: { bikeId: id },
    data: { bikeId: null },
  });
  await prisma.bikeLocationHistory.deleteMany({
    where: { bikeId: id },
  });
  await prisma.reservation.deleteMany({
    where: { bikeId: id },
  });
  await prisma.bike.delete({
    where: { id },
  });

  return { message: 'Bike deleted successfully' };
};

export const getNearbyBikes = async (
  latitude: number,
  longitude: number,
  radius: number = 5000, // default 5km
  userId?: string // Optional: filter out bikes reserved by other users
) => {
  // Simplified proximity search
  // For production, use PostGIS for proper geospatial queries
  const latRange = radius / 111000; // rough conversion to degrees
  const lngRange = radius / (111000 * Math.cos(latitude * Math.PI / 180));

  // Get all bikes in the area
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
    include: {
      reservations: {
        where: {
          status: ReservationStatus.ACTIVE,
          expiryTime: {
            gt: new Date(), // Not expired
          },
        },
      },
    },
  });

  // Filter out bikes that are reserved by other users
  // If userId is provided, only exclude bikes reserved by someone else
  // Bikes reserved by the current user should still be visible
  const filteredBikes = userId
    ? bikes.filter((bike) => {
        // If bike has active reservations
        if (bike.reservations && bike.reservations.length > 0) {
          // Only show if reserved by current user
          return bike.reservations.some((res) => res.userId === userId);
        }
        // No reservations, show the bike
        return true;
      })
    : bikes.filter((bike) => {
        // If no userId provided, exclude all bikes with active reservations
        return !bike.reservations || bike.reservations.length === 0;
      });

  // Calculate distances and sort
  // Remove reservations from the result (they were only used for filtering)
  const bikesWithDistance = filteredBikes.map((bike) => {
    const { reservations, ...bikeWithoutReservations } = bike;
    
    if (!bike.currentLatitude || !bike.currentLongitude) {
      return { ...bikeWithoutReservations, distance: null };
    }

    const distance = calculateDistance(
      latitude,
      longitude,
      Number(bike.currentLatitude),
      Number(bike.currentLongitude)
    );

    return { ...bikeWithoutReservations, distance };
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
