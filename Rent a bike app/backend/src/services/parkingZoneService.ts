import { z } from 'zod';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
// @ts-ignore - decimal.js types not available
import Decimal from 'decimal.js';

const createParkingZoneSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  latitude: z.number(),
  longitude: z.number(),
  radius: z.number().positive('Radius must be positive'),
  description: z.string().optional(),
});

const updateParkingZoneSchema = z.object({
  name: z.string().min(1).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  radius: z.number().positive().optional(),
  description: z.string().optional(),
});

export const getAllParkingZones = async () => {
  const zones = await prisma.parkingZone.findMany({
    orderBy: { createdAt: 'desc' },
  });

  return zones;
};

export const getParkingZoneById = async (id: string) => {
  const zone = await prisma.parkingZone.findUnique({
    where: { id },
  });

  if (!zone) {
    throw new AppError('Parking zone not found', 404);
  }

  return zone;
};

export const createParkingZone = async (
  data: z.infer<typeof createParkingZoneSchema>
) => {
  const validatedData = createParkingZoneSchema.parse(data);

  const zone = await prisma.parkingZone.create({
    data: {
      name: validatedData.name,
      latitude: new Decimal(validatedData.latitude),
      longitude: new Decimal(validatedData.longitude),
      radius: validatedData.radius,
      description: validatedData.description,
    },
  });

  return zone;
};

export const updateParkingZone = async (
  id: string,
  data: z.infer<typeof updateParkingZoneSchema>
) => {
  const existingZone = await prisma.parkingZone.findUnique({
    where: { id },
  });

  if (!existingZone) {
    throw new AppError('Parking zone not found', 404);
  }

  const validatedData = updateParkingZoneSchema.parse(data);

  const updateData: any = {};
  if (validatedData.name) updateData.name = validatedData.name;
  if (validatedData.latitude !== undefined)
    updateData.latitude = new Decimal(validatedData.latitude);
  if (validatedData.longitude !== undefined)
    updateData.longitude = new Decimal(validatedData.longitude);
  if (validatedData.radius) updateData.radius = validatedData.radius;
  if (validatedData.description !== undefined)
    updateData.description = validatedData.description;

  const zone = await prisma.parkingZone.update({
    where: { id },
    data: updateData,
  });

  return zone;
};

export const deleteParkingZone = async (id: string) => {
  const zone = await prisma.parkingZone.findUnique({
    where: { id },
  });

  if (!zone) {
    throw new AppError('Parking zone not found', 404);
  }

  await prisma.parkingZone.delete({
    where: { id },
  });

  return { message: 'Parking zone deleted successfully' };
};

export const validateLocationInZone = async (
  latitude: number,
  longitude: number
) => {
  const zones = await prisma.parkingZone.findMany();

  for (const zone of zones) {
    const distance = calculateDistance(
      latitude,
      longitude,
      Number(zone.latitude),
      Number(zone.longitude)
    );

    if (distance <= zone.radius) {
      return {
        isValid: true,
        zone: {
          id: zone.id,
          name: zone.name,
          distance,
        },
      };
    }
  }

  return {
    isValid: false,
    zone: null,
  };
};

export const getNearestParkingZones = async (
  latitude: number,
  longitude: number,
  limit: number = 5
) => {
  const zones = await prisma.parkingZone.findMany();

  const zonesWithDistance = zones.map((zone) => {
    const distance = calculateDistance(
      latitude,
      longitude,
      Number(zone.latitude),
      Number(zone.longitude)
    );

    return {
      ...zone,
      distance,
    };
  });

  return zonesWithDistance
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);
};

// Haversine formula to calculate distance between two coordinates
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth's radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in meters
}
