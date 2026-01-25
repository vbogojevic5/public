// @ts-ignore - decimal.js types not available
import Decimal from 'decimal.js';
import * as parkingZoneService from './parkingZoneService';

export const validateGPS = (latitude: number, longitude: number): boolean => {
  // Validate latitude range: -90 to 90
  if (latitude < -90 || latitude > 90) {
    return false;
  }

  // Validate longitude range: -180 to 180
  if (longitude < -180 || longitude > 180) {
    return false;
  }

  return true;
};

export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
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
};

export const isLocationInParkingZone = async (
  latitude: number,
  longitude: number
): Promise<boolean> => {
  const result = await parkingZoneService.validateLocationInZone(
    latitude,
    longitude
  );
  return result.isValid;
};

export const formatDistance = (distanceInMeters: number): string => {
  if (distanceInMeters < 1000) {
    return `${Math.round(distanceInMeters)}m`;
  }
  return `${(distanceInMeters / 1000).toFixed(2)}km`;
};
