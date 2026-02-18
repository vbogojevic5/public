import { z } from 'zod';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
import { ReservationStatus, BikeStatus } from '@prisma/client';
import * as rentalService from './rentalService';

const createReservationSchema = z.object({
  bikeId: z.string(),
  startTime: z.string().datetime().optional(), 
  maxDurationMinutes: z.number().default(30), 
});

export const createReservation = async (
  userId: string,
  data: z.infer<typeof createReservationSchema>
) => {
  const validatedData = createReservationSchema.parse(data);

  
  const activeReservation = await prisma.reservation.findFirst({
    where: {
      userId,
      status: ReservationStatus.ACTIVE,
    },
  });

  if (activeReservation) {
    throw new AppError('User already has an active reservation', 400);
  }

  
  const bike = await prisma.bike.findUnique({
    where: { id: validatedData.bikeId },
  });

  if (!bike) {
    throw new AppError('Bike not found', 404);
  }

  if (bike.status !== BikeStatus.AVAILABLE) {
    throw new AppError('Bike is not available', 400);
  }

  
  const existingReservation = await prisma.reservation.findFirst({
    where: {
      bikeId: validatedData.bikeId,
      status: ReservationStatus.ACTIVE,
    },
  });

  if (existingReservation) {
    throw new AppError('Bike is already reserved', 400);
  }

  
  const startTime = validatedData.startTime
    ? new Date(validatedData.startTime)
    : new Date();
  const expiryTime = new Date(
    startTime.getTime() + validatedData.maxDurationMinutes * 60 * 1000
  );

  const reservation = await prisma.reservation.create({
    data: {
      userId,
      bikeId: validatedData.bikeId,
      startTime,
      expiryTime,
      status: ReservationStatus.ACTIVE,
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

  return reservation;
};

export const getActiveReservation = async (userId: string) => {
  const reservation = await prisma.reservation.findFirst({
    where: {
      userId,
      status: ReservationStatus.ACTIVE,
    },
    include: {
      bike: true,
    },
  });

  
  if (reservation && new Date() > reservation.expiryTime) {
    
    await prisma.reservation.update({
      where: { id: reservation.id },
      data: { status: ReservationStatus.EXPIRED },
    });

    
    await prisma.bike.update({
      where: { id: reservation.bikeId },
      data: { status: BikeStatus.AVAILABLE },
    });

    return null;
  }

  return reservation;
};

export const cancelReservation = async (
  userId: string,
  reservationId: string
) => {
  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
  });

  if (!reservation) {
    throw new AppError('Reservation not found', 404);
  }

  if (reservation.userId !== userId) {
    throw new AppError('Unauthorized', 403);
  }

  if (reservation.status !== ReservationStatus.ACTIVE) {
    throw new AppError('Reservation is not active', 400);
  }

  
  await prisma.reservation.update({
    where: { id: reservationId },
    data: { status: ReservationStatus.EXPIRED },
  });

  
  await prisma.bike.update({
    where: { id: reservation.bikeId },
    data: { status: BikeStatus.AVAILABLE },
  });

  return { message: 'Reservation cancelled successfully' };
};

export const convertReservationToRental = async (
  userId: string,
  reservationId: string,
  latitude: number,
  longitude: number
) => {
  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: { bike: true },
  });

  if (!reservation) {
    throw new AppError('Reservation not found', 404);
  }

  if (reservation.userId !== userId) {
    throw new AppError('Unauthorized', 403);
  }

  if (reservation.status !== ReservationStatus.ACTIVE) {
    throw new AppError('Reservation is not active', 400);
  }

  
  if (new Date() > reservation.expiryTime) {
    await prisma.reservation.update({
      where: { id: reservationId },
      data: { status: ReservationStatus.EXPIRED },
    });
    throw new AppError('Reservation has expired', 400);
  }

  
  const qrData = JSON.stringify({
    bikeId: reservation.bikeId,
    bikeCode: reservation.bike.bikeCode,
  });

  const rental = await rentalService.startRental(userId, {
    qrData,
    latitude,
    longitude,
  });

  
  await prisma.reservation.update({
    where: { id: reservationId },
    data: { status: ReservationStatus.CONVERTED },
  });

  return rental;
};


export const expireReservations = async () => {
  const expiredReservations = await prisma.reservation.findMany({
    where: {
      status: ReservationStatus.ACTIVE,
      expiryTime: {
        lt: new Date(),
      },
    },
  });

  for (const reservation of expiredReservations) {
    await prisma.reservation.update({
      where: { id: reservation.id },
      data: { status: ReservationStatus.EXPIRED },
    });

    await prisma.bike.update({
      where: { id: reservation.bikeId },
      data: { status: BikeStatus.AVAILABLE },
    });
  }

  return expiredReservations.length;
};
