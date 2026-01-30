import { z } from 'zod';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
import { ProblemReportStatus } from '@prisma/client';
import * as adminNotificationService from './adminNotificationService';
import { AdminNotificationType } from '@prisma/client';

const createProblemReportSchema = z.object({
  bikeId: z.string().optional(),
  rentalId: z.string().optional(),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  photoUrl: z.string().optional(),
});

const updateProblemReportStatusSchema = z.object({
  status: z.nativeEnum(ProblemReportStatus),
});

export const createProblemReport = async (
  userId: string,
  data: z.infer<typeof createProblemReportSchema>
) => {
  const validatedData = createProblemReportSchema.parse(data);

  // If bikeId is provided, verify it exists
  if (validatedData.bikeId) {
    const bike = await prisma.bike.findUnique({
      where: { id: validatedData.bikeId },
    });

    if (!bike) {
      throw new AppError('Bike not found', 404);
    }
  }

  // If rentalId is provided, verify it exists and belongs to user
  if (validatedData.rentalId) {
    const rental = await prisma.rental.findUnique({
      where: { id: validatedData.rentalId },
    });

    if (!rental) {
      throw new AppError('Rental not found', 404);
    }

    if (rental.userId !== userId) {
      throw new AppError('Unauthorized', 403);
    }
  }

  const report = await prisma.problemReport.create({
    data: {
      userId,
      bikeId: validatedData.bikeId,
      rentalId: validatedData.rentalId,
      description: validatedData.description,
      photoUrl: validatedData.photoUrl,
      status: ProblemReportStatus.PENDING,
    },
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

  // Notify admins of new problem report
  const messagePreview =
    validatedData.description.length > 80
      ? validatedData.description.slice(0, 80) + '...'
      : validatedData.description;
  await adminNotificationService
    .createAdminNotification(
      AdminNotificationType.NEW_PROBLEM_REPORT,
      'New problem report',
      messagePreview,
      'problem_report',
      report.id
    )
    .catch((err) => console.error('Failed to create admin notification:', err));

  return report;
};

export const getUserProblemReports = async (userId: string) => {
  const reports = await prisma.problemReport.findMany({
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

  return reports;
};

export const getAllProblemReports = async (filters?: {
  status?: ProblemReportStatus;
}) => {
  const where: any = {};
  if (filters?.status) {
    where.status = filters.status;
  }

  const reports = await prisma.problemReport.findMany({
    where,
    orderBy: { createdAt: 'desc' },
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

  return reports;
};

export const updateProblemReportStatus = async (
  reportId: string,
  data: z.infer<typeof updateProblemReportStatusSchema>
) => {
  const report = await prisma.problemReport.findUnique({
    where: { id: reportId },
  });

  if (!report) {
    throw new AppError('Problem report not found', 404);
  }

  const validatedData = updateProblemReportStatusSchema.parse(data);

  const updatedReport = await prisma.problemReport.update({
    where: { id: reportId },
    data: { status: validatedData.status },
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
        },
      },
    },
  });

  return updatedReport;
};
