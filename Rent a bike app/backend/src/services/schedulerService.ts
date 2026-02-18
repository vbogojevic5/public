import prisma from '../config/database';
import { ReservationStatus, BikeStatus } from '@prisma/client';
import logger from '../utils/logger';
import * as notificationService from './notificationService';


let reservationExpiryInterval: NodeJS.Timeout | null = null;
let reservationWarningInterval: NodeJS.Timeout | null = null;
let locationHistoryCleanupInterval: NodeJS.Timeout | null = null;




export const checkExpiredReservations = async () => {
  try {
    const now = new Date();

    
    const expiredReservations = await prisma.reservation.findMany({
      where: {
        status: ReservationStatus.ACTIVE,
        expiryTime: {
          lt: now,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
          },
        },
        bike: {
          select: {
            bikeCode: true,
          },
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

      
      await notificationService.createNotification(
        reservation.userId,
        'RESERVATION_EXPIRED',
        'Reservation Expired',
        `Your reservation for bike ${reservation.bike.bikeCode} has expired. The bike is now available to others.`
      );

      logger.info(
        { reservationId: reservation.id, userId: reservation.userId },
        'Reservation expired'
      );
    }

    if (expiredReservations.length > 0) {
      logger.info(
        { count: expiredReservations.length },
        'Processed expired reservations'
      );
    }

    return expiredReservations.length;
  } catch (error) {
    logger.error({ error }, 'Error checking expired reservations');
    throw error;
  }
};




export const checkExpiringReservations = async () => {
  try {
    const now = new Date();
    const warningTime = new Date(now.getTime() + 5 * 60 * 1000); 

    
    const expiringReservations = await prisma.reservation.findMany({
      where: {
        status: ReservationStatus.ACTIVE,
        expiryTime: {
          gt: now,
          lte: warningTime,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
          },
        },
        bike: {
          select: {
            bikeCode: true,
          },
        },
      },
    });

    for (const reservation of expiringReservations) {
      const minutesLeft = Math.ceil(
        (reservation.expiryTime.getTime() - now.getTime()) / (60 * 1000)
      );

      
      const recentNotification = await prisma.notification.findFirst({
        where: {
          userId: reservation.userId,
          type: 'RESERVATION_EXPIRED', 
          title: 'Reservation Expiring Soon',
          createdAt: {
            gt: new Date(now.getTime() - 5 * 60 * 1000), 
          },
        },
      });

      if (!recentNotification) {
        await notificationService.createNotification(
          reservation.userId,
          'RESERVATION_EXPIRED', 
          'Reservation Expiring Soon',
          `Your reservation for bike ${reservation.bike.bikeCode} will expire in ${minutesLeft} minute(s). Please start your rental soon!`
        );

        logger.info(
          { reservationId: reservation.id, minutesLeft },
          'Sent reservation expiry warning'
        );
      }
    }

    return expiringReservations.length;
  } catch (error) {
    logger.error({ error }, 'Error checking expiring reservations');
    throw error;
  }
};




export const cleanupOldLocationHistory = async (retentionDays: number = 90) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    const result = await prisma.bikeLocationHistory.deleteMany({
      where: {
        recordedAt: {
          lt: cutoffDate,
        },
      },
    });

    if (result.count > 0) {
      logger.info(
        { deletedCount: result.count, retentionDays },
        'Cleaned up old location history'
      );
    }

    return result.count;
  } catch (error) {
    logger.error({ error }, 'Error cleaning up location history');
    throw error;
  }
};




export const getSchedulerStatus = () => {
  return {
    reservationExpiryCheck: reservationExpiryInterval !== null,
    reservationWarningCheck: reservationWarningInterval !== null,
    locationHistoryCleanup: locationHistoryCleanupInterval !== null,
  };
};




export const startScheduler = () => {
  logger.info('Starting background job scheduler...');

  
  reservationExpiryInterval = setInterval(async () => {
    await checkExpiredReservations();
  }, 60 * 1000); 

  
  reservationWarningInterval = setInterval(async () => {
    await checkExpiringReservations();
  }, 60 * 1000); 

  
  cleanupOldLocationHistory(90); 
  locationHistoryCleanupInterval = setInterval(async () => {
    await cleanupOldLocationHistory(90);
  }, 24 * 60 * 60 * 1000); 

  logger.info('Background job scheduler started');
  logger.info('- Reservation expiry check: every 1 minute');
  logger.info('- Reservation warning check: every 1 minute');
  logger.info('- Location history cleanup: every 24 hours');
};




export const stopScheduler = () => {
  logger.info('Stopping background job scheduler...');

  if (reservationExpiryInterval) {
    clearInterval(reservationExpiryInterval);
    reservationExpiryInterval = null;
  }

  if (reservationWarningInterval) {
    clearInterval(reservationWarningInterval);
    reservationWarningInterval = null;
  }

  if (locationHistoryCleanupInterval) {
    clearInterval(locationHistoryCleanupInterval);
    locationHistoryCleanupInterval = null;
  }

  logger.info('Background job scheduler stopped');
};




export const runJobManually = async (
  jobName: 'expireReservations' | 'warnExpiringReservations' | 'cleanupLocationHistory'
) => {
  switch (jobName) {
    case 'expireReservations':
      return await checkExpiredReservations();
    case 'warnExpiringReservations':
      return await checkExpiringReservations();
    case 'cleanupLocationHistory':
      return await cleanupOldLocationHistory();
    default:
      throw new Error(`Unknown job: ${jobName}`);
  }
};
