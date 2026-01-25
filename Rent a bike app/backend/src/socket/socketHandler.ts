import { Server as SocketServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import env from '../config/env';
import prisma from '../config/database';
import logger from '../utils/logger';

interface SocketUser {
  userId: string;
  email: string;
  role: string;
}

export const initializeSocket = (httpServer: HttpServer) => {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: [env.CORS_ORIGIN_MOBILE, env.CORS_ORIGIN_WEB],
      credentials: true,
    },
  });

  // Authentication middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = jwt.verify(token, env.JWT_SECRET) as {
        userId: string;
        email: string;
        role: string;
      };

      // Verify user exists and is active
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true, role: true, isActive: true },
      });

      if (!user || !user.isActive) {
        return next(new Error('Authentication error: User not found or inactive'));
      }

      socket.data.user = {
        userId: user.id,
        email: user.email,
        role: user.role,
      };

      next();
    } catch (error) {
      logger.error({ error }, 'Socket authentication error');
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as SocketUser;
    logger.info({ userId: user.userId }, 'User connected via socket');

    // Join user-specific room
    socket.join(`user:${user.userId}`);

    // Join admin room if user is admin
    if (user.role === 'ADMIN') {
      socket.join('admin');
    }

    // Handle bike location updates (admin only)
    socket.on('bike:location-update', async (data) => {
      if (user.role !== 'ADMIN') {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      try {
        const { bikeId, latitude, longitude } = data;

        await prisma.bike.update({
          where: { id: bikeId },
          data: {
            currentLatitude: latitude,
            currentLongitude: longitude,
          },
        });

        // Broadcast to all clients
        io.emit('bike:location-updated', {
          bikeId,
          latitude,
          longitude,
        });
      } catch (error) {
        logger.error({ error }, 'Error updating bike location');
        socket.emit('error', { message: 'Failed to update bike location' });
      }
    });

    // Handle bike status changes (admin only)
    socket.on('bike:status-change', async (data) => {
      if (user.role !== 'ADMIN') {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      try {
        const { bikeId, status } = data;

        await prisma.bike.update({
          where: { id: bikeId },
          data: { status },
        });

        // Broadcast to all clients
        io.emit('bike:status-changed', {
          bikeId,
          status,
        });
      } catch (error) {
        logger.error({ error }, 'Error updating bike status');
        socket.emit('error', { message: 'Failed to update bike status' });
      }
    });

    socket.on('disconnect', () => {
      logger.info({ userId: user.userId }, 'User disconnected from socket');
    });
  });

  return io;
};

// Helper functions to emit events from services
export const emitRentalStarted = (io: SocketServer, userId: string, rental: any) => {
  io.to(`user:${userId}`).emit('rental:started', rental);
  io.to('admin').emit('rental:started', rental);
};

export const emitRentalEnded = (io: SocketServer, userId: string, rental: any) => {
  io.to(`user:${userId}`).emit('rental:ended', rental);
  io.to('admin').emit('rental:ended', rental);
};

export const emitNotification = (io: SocketServer, userId: string, notification: any) => {
  io.to(`user:${userId}`).emit('notification:new', notification);
};

export const emitNewMessage = (io: SocketServer, userId: string, message: any) => {
  io.to(`user:${userId}`).emit('message:new', message);
  io.to('admin').emit('message:new', message);
};

export const emitReservationExpiring = (io: SocketServer, userId: string, reservation: any) => {
  io.to(`user:${userId}`).emit('reservation:expiring', reservation);
};
