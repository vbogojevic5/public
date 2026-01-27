import { Response } from 'express';
import logger from './logger';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const handleError = (err: Error | AppError, res: Response) => {
  if (err instanceof AppError) {
    // Don't log 401 errors (authentication failures) as errors - they're expected
    // Also don't log 400 errors for invalid credentials - they're user input issues
    if (err.statusCode === 401 || (err.statusCode === 400 && err.message.includes('password'))) {
      // Log as info instead of error for authentication/validation failures
      logger.info({ 
        message: err.message, 
        statusCode: err.statusCode 
      }, 'Authentication/validation failure');
    } else {
      logger.error({ err }, 'Application error');
    }
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  logger.error({ err }, 'Unexpected error');
  return res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message,
  });
};
