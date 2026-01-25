import { Request, Response, NextFunction } from 'express';
import { upload } from '../services/imageService';
import { getImageUrl } from '../services/imageService';
import { AppError } from '../utils/errors';

export const uploadImage = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.file) {
      throw new AppError('No file uploaded', 400);
    }

    const imageUrl = getImageUrl(req.file.filename);

    res.json({
      success: true,
      message: 'Image uploaded successfully',
      data: {
        url: imageUrl,
        filename: req.file.filename,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Middleware for single file upload
export const uploadSingle = upload.single('image');
