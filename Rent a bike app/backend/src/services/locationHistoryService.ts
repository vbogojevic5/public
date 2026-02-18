import prisma from '../config/database';
import { AppError } from '../utils/errors';

import Decimal from 'decimal.js';




export const recordLocation = async (
  bikeId: string,
  latitude: number,
  longitude: number,
  rentalId?: string
) => {
  const location = await prisma.bikeLocationHistory.create({
    data: {
      bikeId,
      latitude: new Decimal(latitude),
      longitude: new Decimal(longitude),
      rentalId,
    },
  });

  return location;
};




export const getBikeLocationHistory = async (
  bikeId: string,
  options?: {
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }
) => {
  const where: any = { bikeId };

  if (options?.startDate || options?.endDate) {
    where.recordedAt = {};
    if (options.startDate) {
      where.recordedAt.gte = options.startDate;
    }
    if (options.endDate) {
      where.recordedAt.lte = options.endDate;
    }
  }

  const history = await prisma.bikeLocationHistory.findMany({
    where,
    orderBy: { recordedAt: 'desc' },
    take: options?.limit || 100,
    include: {
      rental: {
        select: {
          id: true,
          userId: true,
          startTime: true,
          endTime: true,
        },
      },
    },
  });

  return history;
};




function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; 
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}




export const computeRentalRouteDistanceMeters = async (
  rentalId: string
): Promise<number> => {
  const history = await prisma.bikeLocationHistory.findMany({
    where: { rentalId },
    orderBy: { recordedAt: 'asc' },
  });

  if (history.length < 2) return 0;

  let totalMeters = 0;
  for (let i = 1; i < history.length; i++) {
    const prev = history[i - 1];
    const curr = history[i];
    totalMeters += haversineDistanceMeters(
      Number(prev.latitude),
      Number(prev.longitude),
      Number(curr.latitude),
      Number(curr.longitude)
    );
  }
  return Math.round(totalMeters);
};




export const getRentalLocationHistory = async (rentalId: string) => {
  const rental = await prisma.rental.findUnique({
    where: { id: rentalId },
    select: { id: true, userId: true },
  });

  if (!rental) {
    throw new AppError('Rental not found', 404);
  }

  const history = await prisma.bikeLocationHistory.findMany({
    where: { rentalId },
    orderBy: { recordedAt: 'asc' },
  });

  return {
    rental,
    locations: history,
  };
};




export const getUserLocationHistory = async (
  userId: string,
  options?: {
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }
) => {
  
  const rentals = await prisma.rental.findMany({
    where: { userId },
    select: { id: true },
  });

  const rentalIds = rentals.map((r) => r.id);

  const where: any = {
    rentalId: { in: rentalIds },
  };

  if (options?.startDate || options?.endDate) {
    where.recordedAt = {};
    if (options.startDate) {
      where.recordedAt.gte = options.startDate;
    }
    if (options.endDate) {
      where.recordedAt.lte = options.endDate;
    }
  }

  const history = await prisma.bikeLocationHistory.findMany({
    where,
    orderBy: { recordedAt: 'desc' },
    take: options?.limit || 100,
    include: {
      bike: {
        select: {
          id: true,
          bikeCode: true,
          type: true,
        },
      },
      rental: {
        select: {
          id: true,
          startTime: true,
          endTime: true,
        },
      },
    },
  });

  return history;
};




export const getAllLocationHistory = async (options?: {
  bikeId?: string;
  userId?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}) => {
  const where: any = {};

  if (options?.bikeId) {
    where.bikeId = options.bikeId;
  }

  if (options?.userId) {
    
    const rentals = await prisma.rental.findMany({
      where: { userId: options.userId },
      select: { id: true },
    });
    where.rentalId = { in: rentals.map((r) => r.id) };
  }

  if (options?.startDate || options?.endDate) {
    where.recordedAt = {};
    if (options.startDate) {
      where.recordedAt.gte = options.startDate;
    }
    if (options.endDate) {
      where.recordedAt.lte = options.endDate;
    }
  }

  const [history, total] = await Promise.all([
    prisma.bikeLocationHistory.findMany({
      where,
      orderBy: { recordedAt: 'desc' },
      take: options?.limit || 100,
      skip: options?.offset || 0,
      include: {
        bike: {
          select: {
            id: true,
            bikeCode: true,
            type: true,
          },
        },
        rental: {
          select: {
            id: true,
            userId: true,
            startTime: true,
            endTime: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    }),
    prisma.bikeLocationHistory.count({ where }),
  ]);

  return {
    data: history,
    total,
    limit: options?.limit || 100,
    offset: options?.offset || 0,
  };
};




export const cleanupOldHistory = async (olderThanDays: number = 90) => {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

  const result = await prisma.bikeLocationHistory.deleteMany({
    where: {
      recordedAt: {
        lt: cutoffDate,
      },
    },
  });

  return result.count;
};
