import QRCode from 'qrcode';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
import path from 'path';
import fs from 'fs/promises';
import env from '../config/env';

export const generateQRCode = async (bikeId: string) => {
  const bike = await prisma.bike.findUnique({
    where: { id: bikeId },
  });

  if (!bike) {
    throw new AppError('Bike not found', 404);
  }

  // Create QR code data (bike code for scanning)
  const qrData = JSON.stringify({
    bikeId: bike.id,
    bikeCode: bike.bikeCode,
  });

  // Ensure uploads directory exists
  const uploadsDir = path.resolve(env.UPLOAD_DIR);
  await fs.mkdir(uploadsDir, { recursive: true });

  // Generate QR code file path
  const qrFileName = `qr-${bike.bikeCode}-${Date.now()}.png`;
  const qrFilePath = path.join(uploadsDir, 'qrcodes', qrFileName);
  
  // Ensure qrcodes subdirectory exists
  await fs.mkdir(path.dirname(qrFilePath), { recursive: true });

  // Generate QR code
  await QRCode.toFile(qrFilePath, qrData, {
    errorCorrectionLevel: 'H',
    type: 'png',
    width: 300,
    margin: 1,
  });

  // Store relative URL in database
  const qrCodeUrl = `/uploads/qrcodes/${qrFileName}`;

  await prisma.bike.update({
    where: { id: bikeId },
    data: { qrCodeUrl },
  });

  return {
    qrCodeUrl,
    qrData,
  };
};

export const verifyQRCode = async (qrData: string) => {
  try {
    const parsed = JSON.parse(qrData);
    const { bikeId, bikeCode } = parsed;

    if (!bikeId || !bikeCode) {
      throw new AppError('Invalid QR code format', 400);
    }

    const bike = await prisma.bike.findUnique({
      where: { id: bikeId },
    });

    if (!bike) {
      throw new AppError('Bike not found', 404);
    }

    if (bike.bikeCode !== bikeCode) {
      throw new AppError('QR code does not match bike', 400);
    }

    return bike;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Invalid QR code', 400);
  }
};
