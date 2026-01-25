import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';

export const getStatistics = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    // Get various statistics
    const [
      totalUsers,
      totalBikes,
      totalRentals,
      activeRentals,
      totalRevenue,
      problemReports,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.bike.count(),
      prisma.rental.count(),
      prisma.rental.count({ where: { status: 'ACTIVE' } }),
      prisma.rental.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { totalPrice: true },
      }),
      prisma.problemReport.count({ where: { status: 'PENDING' } }),
    ]);

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
        },
        bikes: {
          total: totalBikes,
        },
        rentals: {
          total: totalRentals,
          active: activeRentals,
          completed: totalRentals - activeRentals,
        },
        revenue: {
          total: totalRevenue._sum.totalPrice?.toString() || '0',
        },
        problems: {
          pending: problemReports,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllUsers = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      throw new AppError('isActive must be a boolean', 400);
    }

    const user = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        isActive: true,
      },
    });

    res.json({
      success: true,
      message: 'User status updated successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllBikeLocations = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const bikes = await prisma.bike.findMany({
      select: {
        id: true,
        bikeCode: true,
        type: true,
        status: true,
        currentLatitude: true,
        currentLongitude: true,
      },
    });

    res.json({
      success: true,
      data: bikes,
    });
  } catch (error) {
    next(error);
  }
};
