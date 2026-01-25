import { Request, Response, NextFunction } from 'express';
import * as problemReportService from '../services/problemReportService';
import { AppError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';
import { ProblemReportStatus } from '@prisma/client';

export const createProblemReport = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const report = await problemReportService.createProblemReport(
      req.user.id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: 'Problem report created successfully',
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

export const getUserProblemReports = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const reports = await problemReportService.getUserProblemReports(
      req.user.id
    );
    res.json({
      success: true,
      data: reports,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllProblemReports = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { status } = req.query;
    const filters: any = {};
    if (status) {
      filters.status = status as ProblemReportStatus;
    }

    const reports = await problemReportService.getAllProblemReports(filters);
    res.json({
      success: true,
      data: reports,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProblemReportStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const report = await problemReportService.updateProblemReportStatus(
      id,
      req.body
    );
    res.json({
      success: true,
      message: 'Problem report status updated successfully',
      data: report,
    });
  } catch (error) {
    next(error);
  }
};
