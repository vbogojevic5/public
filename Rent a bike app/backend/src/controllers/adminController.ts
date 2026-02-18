import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';
import { RentalStatus, BikeStatus, BikeType } from '@prisma/client';
import * as locationHistoryService from '../services/locationHistoryService';
import * as schedulerService from '../services/schedulerService';



export const getStatistics = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    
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




export const getDetailedStatistics = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const { startDate, endDate, groupBy } = req.query;

    
    const start = startDate ? new Date(startDate as string) : new Date(new Date().setDate(new Date().getDate() - 30));
    const end = endDate ? new Date(endDate as string) : new Date();

    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new AppError('Invalid date format', 400);
    }

    
    const [
      rentalsInRange,
      completedRentalsInRange,
      revenueInRange,
      newUsersInRange,
      problemsInRange,
      activeReservations,
    ] = await Promise.all([
      prisma.rental.count({
        where: {
          startTime: { gte: start, lte: end },
        },
      }),
      prisma.rental.count({
        where: {
          status: 'COMPLETED',
          endTime: { gte: start, lte: end },
        },
      }),
      prisma.rental.aggregate({
        where: {
          status: 'COMPLETED',
          endTime: { gte: start, lte: end },
        },
        _sum: { totalPrice: true },
        _avg: { totalPrice: true },
      }),
      prisma.user.count({
        where: {
          createdAt: { gte: start, lte: end },
        },
      }),
      prisma.problemReport.count({
        where: {
          createdAt: { gte: start, lte: end },
        },
      }),
      prisma.reservation.count({
        where: { status: 'ACTIVE' },
      }),
    ]);

    
    const bikeStats = await prisma.bike.groupBy({
      by: ['status'],
      _count: { id: true },
    });

    const bikeTypeStats = await prisma.bike.groupBy({
      by: ['type'],
      _count: { id: true },
    });

    
    const rentalsPerDay = await prisma.$queryRaw`
      SELECT 
        DATE(start_time) as date,
        COUNT(*) as count,
        SUM(CASE WHEN status = 'COMPLETED' THEN CAST(total_price AS DECIMAL(10,2)) ELSE 0 END) as revenue
      FROM rentals
      WHERE start_time >= ${start} AND start_time <= ${end}
      GROUP BY DATE(start_time)
      ORDER BY date ASC
    ` as Array<{ date: Date; count: bigint; revenue: number }>;

    // Top bikes by rentals
    const topBikes = await prisma.rental.groupBy({
      by: ['bikeId'],
      where: {
        startTime: { gte: start, lte: end },
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10,
    });

    // Get bike details for top bikes
    const topBikeIds = topBikes.map((b) => b.bikeId);
    const topBikeDetails = await prisma.bike.findMany({
      where: { id: { in: topBikeIds } },
      select: { id: true, bikeCode: true, type: true },
    });

    const topBikesWithDetails = topBikes.map((b) => ({
      ...b,
      bike: topBikeDetails.find((bd) => bd.id === b.bikeId),
    }));

    // Top users by rentals
    const topUsers = await prisma.rental.groupBy({
      by: ['userId'],
      where: {
        startTime: { gte: start, lte: end },
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10,
    });

    const topUserIds = topUsers.map((u) => u.userId);
    const topUserDetails = await prisma.user.findMany({
      where: { id: { in: topUserIds } },
      select: { id: true, email: true, firstName: true, lastName: true },
    });

    const topUsersWithDetails = topUsers.map((u) => ({
      ...u,
      user: topUserDetails.find((ud) => ud.id === u.userId),
    }));

    res.json({
      success: true,
      data: {
        dateRange: { start, end },
        summary: {
          totalRentals: rentalsInRange,
          completedRentals: completedRentalsInRange,
          totalRevenue: revenueInRange._sum.totalPrice?.toString() || '0',
          averageRentalValue: revenueInRange._avg.totalPrice?.toString() || '0',
          newUsers: newUsersInRange,
          problemReports: problemsInRange,
          activeReservations,
        },
        bikes: {
          byStatus: bikeStats.map((s) => ({ status: s.status, count: s._count.id })),
          byType: bikeTypeStats.map((s) => ({ type: s.type, count: s._count.id })),
        },
        charts: {
          rentalsPerDay: rentalsPerDay.map((r) => ({
            date: r.date,
            count: Number(r.count),
            revenue: Number(r.revenue) || 0,
          })),
        },
        rankings: {
          topBikes: topBikesWithDetails,
          topUsers: topUsersWithDetails,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==================== USERS ====================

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

// ==================== BIKES ====================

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

// ==================== RENTALS ====================

/**
 * Get all rentals with filters
 */
export const getAllRentals = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const {
      status,
      userId,
      bikeId,
      startDate,
      endDate,
      page = '1',
      limit = '20',
      sortBy = 'startTime',
      sortOrder = 'desc',
    } = req.query;

    // Build where clause
    const where: any = {};

    if (status) {
      where.status = status as RentalStatus;
    }

    if (userId) {
      where.userId = userId as string;
    }

    if (bikeId) {
      where.bikeId = bikeId as string;
    }

    if (startDate || endDate) {
      where.startTime = {};
      if (startDate) {
        where.startTime.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.startTime.lte = new Date(endDate as string);
      }
    }

    // Pagination
    const pageNum = parseInt(page as string) || 1;
    const limitNum = Math.min(parseInt(limit as string) || 20, 100);
    const skip = (pageNum - 1) * limitNum;

    // Build orderBy
    const orderBy: any = {};
    const validSortFields = ['startTime', 'endTime', 'totalPrice', 'createdAt'];
    if (validSortFields.includes(sortBy as string)) {
      orderBy[sortBy as string] = sortOrder === 'asc' ? 'asc' : 'desc';
    } else {
      orderBy.startTime = 'desc';
    }

    const [rentals, total] = await Promise.all([
      prisma.rental.findMany({
        where,
        orderBy,
        skip,
        take: limitNum,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          bike: {
            select: {
              id: true,
              bikeCode: true,
              type: true,
              pricePerHour: true,
            },
          },
        },
      }),
      prisma.rental.count({ where }),
    ]);

    res.json({
      success: true,
      data: rentals,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get a single rental by ID
 */
export const getRentalById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const { id } = req.params;

    const rental = await prisma.rental.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        bike: true,
        problemReports: true,
        creditTransactions: true,
        locationHistory: {
          orderBy: { recordedAt: 'asc' },
        },
      },
    });

    if (!rental) {
      throw new AppError('Rental not found', 404);
    }

    res.json({
      success: true,
      data: rental,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get location history for a rental (admin - for route display)
 */
export const getRentalLocationHistory = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const { rentalId } = req.params;
    const result = await locationHistoryService.getRentalLocationHistory(rentalId);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// ==================== LOCATION HISTORY ====================

/**
 * Get bike location history (admin)
 */
export const getBikeLocationHistory = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const { bikeId } = req.params;
    const { startDate, endDate, limit } = req.query;

    const options: any = {};
    if (startDate) options.startDate = new Date(startDate as string);
    if (endDate) options.endDate = new Date(endDate as string);
    if (limit) options.limit = parseInt(limit as string);

    const history = await locationHistoryService.getBikeLocationHistory(bikeId, options);

    res.json({
      success: true,
      data: history,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all location history with filters (admin)
 */
export const getAllLocationHistory = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const { bikeId, userId, startDate, endDate, limit, offset } = req.query;

    const options: any = {};
    if (bikeId) options.bikeId = bikeId as string;
    if (userId) options.userId = userId as string;
    if (startDate) options.startDate = new Date(startDate as string);
    if (endDate) options.endDate = new Date(endDate as string);
    if (limit) options.limit = parseInt(limit as string);
    if (offset) options.offset = parseInt(offset as string);

    const result = await locationHistoryService.getAllLocationHistory(options);

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

// ==================== EXPORT ====================

/**
 * Export rentals as CSV
 */
export const exportRentalsCSV = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const { status, startDate, endDate } = req.query;

    const where: any = {};

    if (status) {
      where.status = status as RentalStatus;
    }

    if (startDate || endDate) {
      where.startTime = {};
      if (startDate) {
        where.startTime.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.startTime.lte = new Date(endDate as string);
      }
    }

    const rentals = await prisma.rental.findMany({
      where,
      orderBy: { startTime: 'desc' },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        bike: {
          select: {
            bikeCode: true,
            type: true,
          },
        },
      },
    });

    // Build CSV
    const headers = [
      'ID',
      'User Email',
      'User Name',
      'Bike Code',
      'Bike Type',
      'Start Time',
      'End Time',
      'Duration (hours)',
      'Total Price',
      'Status',
      'Start Location',
      'End Location',
    ];

    const rows = rentals.map((rental) => {
      const duration = rental.endTime
        ? ((rental.endTime.getTime() - rental.startTime.getTime()) / (1000 * 60 * 60)).toFixed(2)
        : 'N/A';

      return [
        rental.id,
        rental.user.email,
        `${rental.user.firstName} ${rental.user.lastName}`,
        rental.bike.bikeCode,
        rental.bike.type,
        rental.startTime.toISOString(),
        rental.endTime?.toISOString() || 'N/A',
        duration,
        rental.totalPrice?.toString() || 'N/A',
        rental.status,
        `${rental.startLocationLat},${rental.startLocationLng}`,
        rental.endLocationLat && rental.endLocationLng
          ? `${rental.endLocationLat},${rental.endLocationLng}`
          : 'N/A',
      ];
    });

    const csv = [headers.join(','), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=rentals-export-${Date.now()}.csv`);
    res.send(csv);
  } catch (error) {
    next(error);
  }
};




export const exportRentalsJSON = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const { status, startDate, endDate } = req.query;

    const where: any = {};

    if (status) {
      where.status = status as RentalStatus;
    }

    if (startDate || endDate) {
      where.startTime = {};
      if (startDate) {
        where.startTime.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.startTime.lte = new Date(endDate as string);
      }
    }

    const rentals = await prisma.rental.findMany({
      where,
      orderBy: { startTime: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        bike: {
          select: {
            id: true,
            bikeCode: true,
            type: true,
            pricePerHour: true,
          },
        },
      },
    });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=rentals-export-${Date.now()}.json`);
    res.json({
      exportedAt: new Date().toISOString(),
      filters: { status, startDate, endDate },
      count: rentals.length,
      data: rentals,
    });
  } catch (error) {
    next(error);
  }
};




export const exportUsersCSV = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { rentals: true },
        },
        credits: {
          select: { balance: true },
        },
      },
    });

    const headers = [
      'ID',
      'Email',
      'First Name',
      'Last Name',
      'Phone',
      'Role',
      'Is Active',
      'Email Verified',
      'Total Rentals',
      'Credit Balance',
      'Created At',
    ];

    const rows = users.map((user) => [
      user.id,
      user.email,
      user.firstName,
      user.lastName,
      user.phone || 'N/A',
      user.role,
      user.isActive ? 'Yes' : 'No',
      user.emailVerified ? 'Yes' : 'No',
      user._count.rentals,
      user.credits?.balance?.toString() || '0',
      user.createdAt.toISOString(),
    ]);

    const csv = [headers.join(','), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=users-export-${Date.now()}.csv`);
    res.send(csv);
  } catch (error) {
    next(error);
  }
};




export const exportUsersJSON = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { rentals: true },
        },
        credits: {
          select: { balance: true },
        },
      },
    });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=users-export-${Date.now()}.json`);
    res.json({
      exportedAt: new Date().toISOString(),
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};




export const exportBikesCSV = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const bikes = await prisma.bike.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { rentals: true, problemReports: true },
        },
      },
    });

    const headers = [
      'ID',
      'Bike Code',
      'Type',
      'Price Per Hour',
      'Status',
      'Current Location',
      'Total Rentals',
      'Problem Reports',
      'Created At',
    ];

    const rows = bikes.map((bike) => [
      bike.id,
      bike.bikeCode,
      bike.type,
      bike.pricePerHour.toString(),
      bike.status,
      bike.currentLatitude && bike.currentLongitude
        ? `${bike.currentLatitude},${bike.currentLongitude}`
        : 'N/A',
      bike._count.rentals,
      bike._count.problemReports,
      bike.createdAt.toISOString(),
    ]);

    const csv = [headers.join(','), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=bikes-export-${Date.now()}.csv`);
    res.send(csv);
  } catch (error) {
    next(error);
  }
};






export const getSchedulerStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const status = schedulerService.getSchedulerStatus();

    res.json({
      success: true,
      data: status,
    });
  } catch (error) {
    next(error);
  }
};




export const runSchedulerJob = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new AppError('Admin access required', 403);
    }

    const { jobName } = req.params;
    const validJobs = ['expireReservations', 'warnExpiringReservations', 'cleanupLocationHistory'];

    if (!validJobs.includes(jobName)) {
      throw new AppError(`Invalid job name. Valid jobs: ${validJobs.join(', ')}`, 400);
    }

    const result = await schedulerService.runJobManually(
      jobName as 'expireReservations' | 'warnExpiringReservations' | 'cleanupLocationHistory'
    );

    res.json({
      success: true,
      message: `Job ${jobName} executed successfully`,
      data: { processedCount: result },
    });
  } catch (error) {
    next(error);
  }
};
