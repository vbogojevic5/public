import { z } from 'zod';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
import { RentalStatus, BikeStatus } from '@prisma/client';
import * as qrService from './qrService';
import * as locationHistoryService from './locationHistoryService';
import * as parkingZoneService from './parkingZoneService';
import * as paymentService from './paymentService';
import * as notificationService from './notificationService';
import logger from '../utils/logger';
// @ts-ignore - decimal.js types not available
import Decimal from 'decimal.js';

const startRentalSchema = z.object({
  qrData: z.string(),
  latitude: z.number(),
  longitude: z.number(),
});

const endRentalSchema = z.object({
  rentalId: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  photoUrl: z.string().optional(),
});

export const startRental = async (
  userId: string,
  data: z.infer<typeof startRentalSchema>
) => {
  const validatedData = startRentalSchema.parse(data);

  // Check if user has an active rental
  const activeRental = await prisma.rental.findFirst({
    where: {
      userId,
      status: RentalStatus.ACTIVE,
    },
  });

  if (activeRental) {
    throw new AppError('User already has an active rental', 400);
  }

  // Verify QR code and get bike
  const bike = await qrService.verifyQRCode(validatedData.qrData);

  // Check if bike is available
  if (bike.status !== BikeStatus.AVAILABLE) {
    throw new AppError('Bike is not available', 400);
  }

  // Check if bike is already rented
  const existingRental = await prisma.rental.findFirst({
    where: {
      bikeId: bike.id,
      status: RentalStatus.ACTIVE,
    },
  });

  if (existingRental) {
    throw new AppError('Bike is already rented', 400);
  }

  // Create rental
  const rental = await prisma.rental.create({
    data: {
      userId,
      bikeId: bike.id,
      startTime: new Date(),
      startLocationLat: new Decimal(validatedData.latitude),
      startLocationLng: new Decimal(validatedData.longitude),
      status: RentalStatus.ACTIVE,
    },
    include: {
      bike: true,
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  // Update bike status
  await prisma.bike.update({
    where: { id: bike.id },
    data: {
      status: BikeStatus.RENTED,
      currentLatitude: new Decimal(validatedData.latitude),
      currentLongitude: new Decimal(validatedData.longitude),
    },
  });

  // Record start location in history
  await locationHistoryService.recordLocation(
    bike.id,
    validatedData.latitude,
    validatedData.longitude,
    rental.id
  );

  return rental;
};

export const getActiveRental = async (userId: string) => {
  const rental = await prisma.rental.findFirst({
    where: {
      userId,
      status: RentalStatus.ACTIVE,
    },
    include: {
      bike: true,
    },
    // Include pause fields
  });

  return rental;
};

export const endRental = async (
  userId: string,
  data: z.infer<typeof endRentalSchema>
) => {
  const validatedData = endRentalSchema.parse(data);

  // Find rental (include pause fields)
  const rental = await prisma.rental.findUnique({
    where: { id: validatedData.rentalId },
    include: { bike: true },
  });

  if (!rental) {
    throw new AppError('Rental not found', 404);
  }

  if (rental.userId !== userId) {
    throw new AppError('Unauthorized', 403);
  }

  if (rental.status !== RentalStatus.ACTIVE) {
    throw new AppError('Rental is not active', 400);
  }

  // Optional: log when bike is not in a parking zone (parking zone requirement may be enforced later)
  const locationValidation = await parkingZoneService.validateLocationInZone(
    validatedData.latitude,
    validatedData.longitude
  );
  if (!locationValidation.isValid) {
    logger.warn(
      { rentalId: validatedData.rentalId, lat: validatedData.latitude, lng: validatedData.longitude },
      'Rental ended outside a parking zone (validation not enforced for now)'
    );
  }

  // Calculate price (accounting for paused time)
  const endTime = new Date();
  let totalDurationMs = endTime.getTime() - rental.startTime.getTime();
  
  // Subtract paused time
  if (rental.pausedAt) {
    const currentPauseMs = endTime.getTime() - rental.pausedAt.getTime();
    totalDurationMs -= currentPauseMs;
  }
  
  if (rental.totalPausedSeconds) {
    totalDurationMs -= rental.totalPausedSeconds * 1000;
  }
  
  const durationHours = totalDurationMs / (1000 * 60 * 60);
  const pricePerHour = Number(rental.bike.pricePerHour);
  const startingPrice = Number(rental.bike.startingPrice ?? 0);
  const ridePrice = durationHours * pricePerHour;
  const totalPrice = new Decimal(startingPrice + ridePrice);

  // Update rental
  const updatedRental = await prisma.rental.update({
    where: { id: validatedData.rentalId },
    data: {
      endTime,
      endLocationLat: new Decimal(validatedData.latitude),
      endLocationLng: new Decimal(validatedData.longitude),
      totalPrice,
      status: RentalStatus.COMPLETED,
      returnPhotoUrl: validatedData.photoUrl,
    },
    include: {
      bike: true,
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  // Update bike status and location
  await prisma.bike.update({
    where: { id: rental.bikeId },
    data: {
      status: BikeStatus.AVAILABLE,
      currentLatitude: new Decimal(validatedData.latitude),
      currentLongitude: new Decimal(validatedData.longitude),
    },
  });

  // Record end location in history
  await locationHistoryService.recordLocation(
    rental.bikeId,
    validatedData.latitude,
    validatedData.longitude,
    rental.id
  );

  // Deduct credits from user's account
  try {
    await paymentService.useCreditsForRental(
      userId,
      updatedRental.id,
      totalPrice
    );
  } catch (error: any) {
    // If credit deduction fails, log but don't fail the rental end
    // The rental is already completed, so we'll handle payment issues separately
    console.error('Failed to deduct credits for rental:', error);
    // In production, you might want to handle this differently (e.g., mark rental as payment pending)
  }

  // Notify user that rental ended
  const durationMins = Math.round(totalDurationMs / (1000 * 60));
  const priceStr = totalPrice.toFixed(2);
  await notificationService
    .createNotification(
      userId,
      'RENTAL_END',
      'Rental ended',
      `Bike ${updatedRental.bike.bikeCode}: ${durationMins} min, total $${priceStr}. Thank you for riding!`
    )
    .catch((err) => console.error('Failed to create rental-end notification:', err));

  return updatedRental;
};

export const getRentalHistory = async (userId: string) => {
  const rentals = await prisma.rental.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      bike: {
        select: {
          id: true,
          bikeCode: true,
          type: true,
        },
      },
    },
  });

  return rentals;
};

export const pauseRental = async (
  userId: string,
  rentalId: string,
  latitude: number,
  longitude: number
) => {
  const rental = await prisma.rental.findUnique({
    where: { id: rentalId },
    include: { bike: true },
  });

  if (!rental) {
    throw new AppError('Rental not found', 404);
  }

  if (rental.userId !== userId) {
    throw new AppError('Unauthorized', 403);
  }

  if (rental.status !== RentalStatus.ACTIVE) {
    throw new AppError('Rental is not active', 400);
  }

  if (rental.pausedAt) {
    throw new AppError('Rental is already paused', 400);
  }

  // Check if location is in a parking zone (required for pausing)
  const { isLocationInParkingZone } = await import('./locationService');
  const isInZone = await isLocationInParkingZone(latitude, longitude);

  if (!isInZone) {
    throw new AppError('Rental can only be paused in designated parking zones', 400);
  }

  const updatedRental = await prisma.rental.update({
    where: { id: rentalId },
    data: {
      pausedAt: new Date(),
    },
    include: {
      bike: true,
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  return updatedRental;
};

export const resumeRental = async (
  userId: string,
  rentalId: string
) => {
  const rental = await prisma.rental.findUnique({
    where: { id: rentalId },
    include: { bike: true },
  });

  if (!rental) {
    throw new AppError('Rental not found', 404);
  }

  if (rental.userId !== userId) {
    throw new AppError('Unauthorized', 403);
  }

  if (rental.status !== RentalStatus.ACTIVE) {
    throw new AppError('Rental is not active', 400);
  }

  if (!rental.pausedAt) {
    throw new AppError('Rental is not paused', 400);
  }

  // Calculate paused duration and add to total
  const now = new Date();
  const pausedSeconds = Math.floor((now.getTime() - rental.pausedAt.getTime()) / 1000);
  const newTotalPausedSeconds = (rental.totalPausedSeconds || 0) + pausedSeconds;

  const updatedRental = await prisma.rental.update({
    where: { id: rentalId },
    data: {
      pausedAt: null,
      totalPausedSeconds: newTotalPausedSeconds,
    },
    include: {
      bike: true,
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  return updatedRental;
};

/** Elapsed seconds for active rental (server time) - avoids client/server clock skew */
export const getActiveRentalElapsedSeconds = (rental: {
  startTime: Date;
  pausedAt: Date | null;
  totalPausedSeconds: number | null;
}): number => {
  const now = new Date();
  let totalMs = now.getTime() - rental.startTime.getTime();
  if (rental.pausedAt) {
    totalMs -= now.getTime() - rental.pausedAt.getTime();
  }
  if (rental.totalPausedSeconds) {
    totalMs -= rental.totalPausedSeconds * 1000;
  }
  return Math.max(0, Math.floor(totalMs / 1000));
};

export const calculateRentalPrice = (rental: {
  startTime: Date;
  endTime: Date | null;
  pausedAt: Date | null;
  totalPausedSeconds: number | null;
  bike: { pricePerHour: Decimal; startingPrice?: Decimal | null };
}) => {
  const now = new Date();
  const endTime = rental.endTime || now;

  let totalDurationMs = endTime.getTime() - rental.startTime.getTime();

  if (rental.pausedAt) {
    const currentPauseMs = now.getTime() - rental.pausedAt.getTime();
    totalDurationMs -= currentPauseMs;
  }

  if (rental.totalPausedSeconds) {
    totalDurationMs -= rental.totalPausedSeconds * 1000;
  }

  const durationHours = totalDurationMs / (1000 * 60 * 60);
  const startingPrice = Number(rental.bike.startingPrice ?? 0);
  const ridePrice = durationHours * Number(rental.bike.pricePerHour);
  return new Decimal(startingPrice + ridePrice);
};
