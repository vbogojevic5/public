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
    
    
    if (err.statusCode === 401 || (err.statusCode === 400 && err.message.includes('password'))) {
      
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
