export type UserRole = 'USER' | 'OWNER' | 'ADMIN';

export type ReachabilitySafetyLevel = 
  | 'SAFE_TO_REACH' 
  | 'REACHABLE_WITH_LOW_RESERVE' 
  | 'HIGH_RISK' 
  | 'NOT_RECOMMENDED';

export type BookingStatus = 
  | 'PENDING_PAYMENT' 
  | 'CONFIRMED' 
  | 'UPCOMING' 
  | 'CHECKED_IN' 
  | 'CHARGING' 
  | 'COMPLETED' 
  | 'CANCELLED' 
  | 'EXPIRED' 
  | 'PAYMENT_FAILED' 
  | 'NO_SHOW';

export type SessionStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export type StationVerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export type ChargerStatus = 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'OFFLINE';

export type ConnectorType = 'CCS2' | 'Type 2' | 'CHAdeMO' | 'GB/T' | 'Tesla Supercharger';

export interface IUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  languagePreference: 'en' | 'hi';
  favorites: string[];
  createdAt: string;
  updatedAt: string;
}

export interface IVehicle {
  _id: string;
  userId: string;
  make: string;
  model: string;
  year: number;
  batteryCapacityKwh: number;
  currentBatteryPercent: number;
  vehicleEfficiencyKmPerKwh: number;
  maxChargingPowerKw: number;
  connectorTypes: ConnectorType[];
  isDefault: boolean;
}

export interface IStation {
  _id: string;
  name: string;
  address: string;
  city: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
  };
  operator: string;
  verificationStatus: StationVerificationStatus;
  ownerId?: string;
  isPublic: boolean;
  operatingHours: string;
  amenities: string[];
  rating: number;
  reviewCount: number;
  source: 'INTERNAL' | 'OPENCHARGEMAP';
  externalId?: string;
  contactPhone?: string;
  rejectionReason?: string;
  directDistanceKm?: number;
  chargers?: ICharger[];
}

export interface ICharger {
  _id: string;
  stationId: string;
  name: string;
  connectorType: ConnectorType;
  powerKw: number;
  pricingPerKwh: number;
  pricingPerMin: number;
  fixedFee: number;
  status: ChargerStatus;
  currentQueueLength: number;
}

export interface IBooking {
  _id: string;
  bookingId: string;
  userId: string;
  stationId: string | IStation;
  chargerId: string | ICharger;
  vehicleId?: string | IVehicle;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  estimatedCost: number;
  finalCost: number;
  paymentId?: string;
  qrCodeData?: string;
  createdAt: string;
}

export interface ISession {
  _id: string;
  bookingId: string;
  userId: string;
  stationId: string | IStation;
  chargerId: string | ICharger;
  vehicleId?: string;
  startTime: string;
  endTime?: string;
  initialBatteryPercent: number;
  targetBatteryPercent: number;
  currentBatteryPercent?: number;
  energyConsumedKwh: number;
  currentCost: number;
  status: SessionStatus;
}

export interface IReachabilityResult {
  currentEnergyKwh: number;
  estimatedEnergyRequiredKwh: number;
  remainingEnergyKwh: number;
  arrivalBatteryPercent: number;
  safetyLevel: ReachabilitySafetyLevel;
  distanceKm: number;
  etaMinutes: number;
  safetyMessage: string;
  /** ROUTED = real road route; ESTIMATED = straight-line x 1.25 (routing service unavailable) */
  distanceSource?: 'ROUTED' | 'ESTIMATED';
  /** Assumptions used, shown to the user (spec 7.6) */
  assumptions?: string[];
  warning?: string;
}

export interface IRecommendationScore {
  stationId: string;
  chargerId: string;
  totalScore: number; // 0 - 100
  breakdown: {
    reachability: number; // max 25
    queueWait: number; // max 20
    chargingSpeed: number; // max 18
    reliability: number; // max 15
    detourDistance: number; // max 13
    connectorMatch: number; // max 9
  };
  reasons: string[];
  reachability: IReachabilityResult;
  predictedWaitMinutes: number;
  estimatedChargingMinutes: number;
  estimatedCostInr: number;
  reliabilityScorePercent: number | null; // null = insufficient data (never invented)
  compatible?: boolean; // connector matches the vehicle
  eligible?: boolean; // compatible AND reachable (deterministic backend check)
}

export interface INotification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: 'BOOKING' | 'PAYMENT' | 'QUEUE' | 'CHARGER' | 'SYSTEM';
  read: boolean;
  createdAt: string;
}

export interface IReview {
  _id: string;
  stationId: string;
  userId: string;
  userName?: string;
  rating: number;
  comment: string;
  createdAt: string;
}
