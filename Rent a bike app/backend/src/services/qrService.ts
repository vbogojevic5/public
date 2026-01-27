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

  // Use dedicated qrcodes directory at project root
  const qrcodesDir = path.resolve(__dirname, '../../qrcodes');
  await fs.mkdir(qrcodesDir, { recursive: true });

  // Generate QR code file path
  const qrFileName = `qr-${bike.bikeCode}-${bike.id}.png`;
  const qrFilePath = path.join(qrcodesDir, qrFileName);

  // Generate QR code
  await QRCode.toFile(qrFilePath, qrData, {
    errorCorrectionLevel: 'H',
    type: 'png',
    width: 300,
    margin: 1,
  });

  // Store relative URL in database
  const qrCodeUrl = `/qrcodes/${qrFileName}`;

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
