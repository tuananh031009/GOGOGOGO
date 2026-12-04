export type MerchantTab = 'overview' | 'orders' | 'menu' | 'profile';

export type OnboardingStep = 1 | 2 | 3;

export interface PartnerStore {
  id: string;
  ownerUid: string;
  storeId: number;
  storeName: string;
  owner: string;
  phone: string;
  email?: string;
  district: string;
  address?: string;
  mainCat: string;
  openTime?: string;
  closeTime?: string;
  prepMinutes?: number;
  coverImg?: string;
  promoBadge?: string;
  isOpen?: boolean;
  businessType?: 'restaurant' | 'chain' | 'home_kitchen';
  bankName?: string;
  bankAccount?: string;
  createdAt?: string;
}

export interface PartnerFoodItem {
  id: number;
  name: string;
  cat: string;
  price: number;
  oldPrice?: number;
  desc: string;
  img: string;
  rating: number;
  partnerId: string;
  storeId: number;
  shop: string;
  isAvailable?: boolean;
  menuGroup?: string;
}

export interface OrderItemLine {
  id?: number | string;
  name: string;
  qty: number;
  price: number;
  note?: string;
  opt?: string[];
}

export interface FoodOrder {
  id: string;
  type: string;
  status: number;
  cancelled?: boolean;
  storeId?: number | string;
  storeName?: string;
  customer?: string;
  phone?: string;
  address?: string;
  total: number;
  createdAt?: string;
  upd?: number;
  items?: OrderItemLine[];
  detail?: string[];
  note?: string;
}

export interface StoreDraft {
  storeName: string;
  owner: string;
  phone: string;
  email: string;
  district: string;
  address: string;
  mainCat: string;
  businessType: 'restaurant' | 'chain' | 'home_kitchen';
  openTime: string;
  closeTime: string;
  prepMinutes: number;
  coverImg: string;
  promoBadge: string;
  bankName: string;
  bankAccount: string;
  docFileName: string;
  seedStarterMenu: boolean;
}
