export type VehicleType = 'bike' | 'car4' | 'car7';

export type ServiceCategory = 'ride' | 'food' | 'express';

export type DriverTab = 'home' | 'earnings' | 'rewards' | 'account';

export type TripStep = 1 | 2 | 3 | 4;

export interface LatLng {
  lat: number;
  lng: number;
}

export interface VehicleSpec {
  plate: string;
  model: string;
}

export interface DriverProfile {
  id: string;
  ownerUid: string;
  name: string;
  phone: string;
  activeVehicle: VehicleType;
  vehicles: Record<VehicleType, VehicleSpec>;
  autoAccept: boolean;
  enabledServices: Record<ServiceCategory, boolean>;
  online: boolean;
  rating: number;
  updatedAt: number;
}

export interface FoodOrderItem {
  id?: string | number;
  name: string;
  qty: number;
  price: number;
  note?: string;
}

export interface DriverOrder {
  id: string;
  source: 'firestore' | 'local' | 'sim';
  category: ServiceCategory;
  serviceLabel: string;
  fare: number;
  paymentMethod: 'cash' | 'wallet' | 'card';
  paymentLabel: string;
  pickupDistanceKm: number;
  totalDistanceKm: number;
  pickupAddress: string;
  dropoffAddress: string;
  customerName: string;
  customerPhone: string;
  items?: FoodOrderItem[];
  packageNote?: string;
  status: number;
  driverUid?: string;
  cancelled?: boolean;
  ts: number;
  surgeMultiplier?: number;
  pickupCoords: { x: number; y: number };
  dropoffCoords: { x: number; y: number };
  pickupLatLng?: LatLng;
  dropoffLatLng?: LatLng;
}

export interface TripHistoryEntry {
  id: string;
  serviceLabel: string;
  category: ServiceCategory;
  route: string;
  fare: number;
  paymentMethod: 'cash' | 'wallet' | 'card';
  completedAt: string;
  rating: number;
  ts: number;
}

export interface DriverStats {
  todayEarnings: number;
  todayTrips: number;
  acceptedCount: number;
  offeredCount: number;
  cashWallet: number;
  creditWallet: number;
  gemsCount: number;
  gemsTarget: number;
  history: TripHistoryEntry[];
}

export interface ChatMessage {
  id: string;
  sender: 'driver' | 'customer';
  text: string;
  time: string;
}

export interface HeatmapZone {
  id: string;
  label: string;
  area: string;
  multiplier: number;
  x: number;
  y: number;
  radius: number;
  latLng?: LatLng;
}
