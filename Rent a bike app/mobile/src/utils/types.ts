



export enum BikeType {
  CITY = 'CITY',
  ELECTRIC = 'ELECTRIC',
  MOUNTAIN = 'MOUNTAIN',
}

export enum BikeStatus {
  AVAILABLE = 'AVAILABLE',
  RENTED = 'RENTED',
  MAINTENANCE = 'MAINTENANCE',
  OUT_OF_SERVICE = 'OUT_OF_SERVICE',
}

export enum RentalStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum ReservationStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  CONVERTED = 'CONVERTED',
}

export enum ProblemReportStatus {
  PENDING = 'PENDING',
  RESOLVED = 'RESOLVED',
  DISMISSED = 'DISMISSED',
}

export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

export enum PaymentType {
  CARD = 'CARD',
  DIGITAL_WALLET = 'DIGITAL_WALLET',
}

export enum NotificationType {
  RENTAL_START = 'RENTAL_START',
  RENTAL_END = 'RENTAL_END',
  RESERVATION_EXPIRED = 'RESERVATION_EXPIRED',
  ADMIN_REPLY = 'ADMIN_REPLY',
  PROBLEM_REPORTED = 'PROBLEM_REPORTED',
  PROBLEM_RESOLVED = 'PROBLEM_RESOLVED',
  PAYMENT_SUCCESS = 'PAYMENT_SUCCESS',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
}




export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
}




export interface Bike {
  id: string;
  bikeCode: string;
  type: BikeType;
  pricePerHour: string;
  status: BikeStatus;
  currentLatitude: number | null;
  currentLongitude: number | null;
  qrCodeUrl?: string;
}




export interface Rental {
  id: string;
  userId: string;
  bikeId: string;
  startTime: string;
  endTime: string | null;
  pausedAt: string | null;
  totalPausedSeconds: number | null;
  totalPrice: string | null;
  status: RentalStatus;
  bike: Bike;
  user?: User;
}




export interface Reservation {
  id: string;
  userId: string;
  bikeId: string;
  startTime: string;
  expiryTime: string;
  status: ReservationStatus;
  bike: Bike;
  user?: User;
}




export interface ParkingZone {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  description?: string;
}




export interface ProblemReport {
  id: string;
  userId: string;
  bikeId?: string;
  rentalId?: string;
  description: string;
  photoUrl?: string;
  status: ProblemReportStatus;
  createdAt: string;
  bike?: Bike;
  user?: User;
}




export interface Message {
  id: string;
  userId: string;
  adminId?: string;
  content: string;
  photoUrl?: string;
  isFromAdmin: boolean;
  createdAt: string;
}




export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}




export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}




export interface ApiError {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}
