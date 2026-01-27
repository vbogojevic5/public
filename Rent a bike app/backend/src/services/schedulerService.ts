import prisma from '../config/database';
import { ReservationStatus, BikeStatus } from '@prisma/client';
import logger from '../utils/logger';
import * as notificationService from './notificationService';

// Store interval IDs for cleanup
let reservationExpiryInterval: NodeJS.Timeout | null = null;
let reservationWarningInterval: NodeJS.Timeout | null = null;
let locationHistoryCleanupInterval: NodeJS.Timeout | null = null;

/**
 * Check and expire overdue reservations
 */
export const checkExpiredReservations = async () => {
  try {
    const now = new Date();

    // Find expired reservations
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
      // Update reservation status
      await prisma.reservation.update({
        where: { id: reservation.id },
        data: { status: ReservationStatus.EXPIRED },
      });

      // Update bike status back to available
      await prisma.bike.update({
        where: { id: reservation.bikeId },
        data: { status: BikeStatus.AVAILABLE },
      });

      // Send notification to user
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

/**
 * Send warnings for reservations about to expire (5 minutes before)
 */
export const checkExpiringReservations = async () => {
  try {
    const now = new Date();
    const warningTime = new Date(now.getTime() + 5 * 60 * 1000); // 5 minutes from now

    // Find reservations expiring soon that haven't been warned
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

      // Check if we already sent a warning notification recently
      const recentNotification = await prisma.notification.findFirst({
        where: {
          userId: reservation.userId,
          type: 'RESERVATION_EXPIRED', // Using same type for warning
          title: 'Reservation Expiring Soon',
          createdAt: {
            gt: new Date(now.getTime() - 5 * 60 * 1000), // Within last 5 minutes
          },
        },
      });

      if (!recentNotification) {
        await notificationService.createNotification(
          reservation.userId,
          'RESERVATION_EXPIRED', // Using same type since we don't have a specific warning type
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

/**
 * Clean up old location history (runs daily)
 */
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

/**
 * Get scheduler status
 */
export const getSchedulerStatus = () => {
  return {
    reservationExpiryCheck: reservationExpiryInterval !== null,
    reservationWarningCheck: reservationWarningInterval !== null,
    locationHistoryCleanup: locationHistoryCleanupInterval !== null,
  };
};

/**
 * Start all scheduled jobs
 */
export const startScheduler = () => {
  logger.info('Starting background job scheduler...');

  // Check for expired reservations every minute
  reservationExpiryInterval = setInterval(async () => {
    await checkExpiredReservations();
  }, 60 * 1000); // Every 1 minute

  // Check for expiring reservations every minute
  reservationWarningInterval = setInterval(async () => {
    await checkExpiringReservations();
  }, 60 * 1000); // Every 1 minute

  // Clean up old location history daily (at startup and every 24 hours)
  cleanupOldLocationHistory(90); // Run immediately
  locationHistoryCleanupInterval = setInterval(async () => {
    await cleanupOldLocationHistory(90);
  }, 24 * 60 * 60 * 1000); // Every 24 hours

  logger.info('Background job scheduler started');
  logger.info('- Reservation expiry check: every 1 minute');
  logger.info('- Reservation warning check: every 1 minute');
  logger.info('- Location history cleanup: every 24 hours');
};

/**
 * Stop all scheduled jobs
 */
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

/**
 * Run a specific job manually (for testing/admin purposes)
 */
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
