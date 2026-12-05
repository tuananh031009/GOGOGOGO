import type { DriverOrder, DriverStats, HeatmapZone, ServiceCategory, VehicleType } from '../types';

export const HEATMAP_ZONES: HeatmapZone[] = [
  {
    id: 'hm-q1',
    label: 'x1.5',
    area: 'Chợ Bến Thành, Q.1',
    multiplier: 1.5,
    x: 48,
    y: 46,
    radius: 54,
    latLng: { lat: 10.7725, lng: 106.698 }
  },
  {
    id: 'hm-bt',
    label: 'x1.8',
    area: 'Vinhomes Central Park, Bình Thạnh',
    multiplier: 1.8,
    x: 74,
    y: 28,
    radius: 48,
    latLng: { lat: 10.7949, lng: 106.7218 }
  },
  {
    id: 'hm-q3',
    label: 'x1.3',
    area: 'Hồ Con Rùa, Q.3',
    multiplier: 1.3,
    x: 27,
    y: 35,
    radius: 44,
    latLng: { lat: 10.7826, lng: 106.6959 }
  }
];

export const QUICK_CHAT_PRESETS: string[] = [
  'Tôi đang trên đường đến điểm đón ạ',
  'Tôi đã đến điểm đón rồi nhé',
  'Bạn vui lòng đợi tôi khoảng 2 phút',
  'Đơn hàng đã lấy xong, tôi đang giao tới'
];

export const VEHICLE_LABELS: Record<VehicleType, { name: string; short: string; defaultPlate: string; defaultModel: string }> = {
  bike: {
    name: 'Xe máy (GoBike)',
    short: 'Xe máy',
    defaultPlate: '59-X1 678.90',
    defaultModel: 'Honda Winner X'
  },
  car4: {
    name: 'Ô tô 4 chỗ (GoCar)',
    short: 'Ô tô 4 chỗ',
    defaultPlate: '51K-345.67',
    defaultModel: 'Toyota Vios'
  },
  car7: {
    name: 'Ô tô 7 chỗ (GoCar XL)',
    short: 'Ô tô 7 chỗ',
    defaultPlate: '51H-889.12',
    defaultModel: 'Mitsubishi Xpander'
  }
};

export const INITIAL_DRIVER_STATS: DriverStats = {
  todayEarnings: 450000,
  todayTrips: 12,
  acceptedCount: 49,
  offeredCount: 50,
  cashWallet: 320000,
  creditWallet: 860000,
  gemsCount: 12,
  gemsTarget: 20,
  history: [
    {
      id: 'GN882104',
      serviceLabel: 'GoBike',
      category: 'ride',
      route: 'Chợ Bến Thành, Q.1 → Landmark 81, Bình Thạnh',
      fare: 42000,
      paymentMethod: 'cash',
      completedAt: '19:45',
      rating: 5,
      ts: Date.now() - 3600000
    },
    {
      id: 'GN882019',
      serviceLabel: 'GoFood',
      category: 'food',
      route: 'Phúc Long Ngô Đức Kế → 182 Lê Đại Hành, Q.11',
      fare: 36000,
      paymentMethod: 'wallet',
      completedAt: '18:20',
      rating: 5,
      ts: Date.now() - 7200000
    },
    {
      id: 'GN881945',
      serviceLabel: 'GoBike',
      category: 'ride',
      route: 'Ga Quốc Tế Tân Sơn Nhất → 245 Nguyễn Thị Minh Khai, Q.3',
      fare: 58000,
      paymentMethod: 'cash',
      completedAt: '16:50',
      rating: 5,
      ts: Date.now() - 12000000
    }
  ]
};

interface MockScenario {
  category: ServiceCategory;
  serviceLabelBike: string;
  serviceLabelCar: string;
  fare: number;
  paymentMethod: 'cash' | 'wallet' | 'card';
  pickupDistanceKm: number;
  totalDistanceKm: number;
  pickupAddress: string;
  dropoffAddress: string;
  customerName: string;
  customerPhone: string;
  surgeMultiplier?: number;
  pickupCoords: { x: number; y: number };
  dropoffCoords: { x: number; y: number };
  pickupLatLng: { lat: number; lng: number };
  dropoffLatLng: { lat: number; lng: number };
  items?: { name: string; qty: number; price: number; note?: string }[];
  packageNote?: string;
}

const SCENARIOS: MockScenario[] = [
  {
    category: 'ride',
    serviceLabelBike: 'GoBike',
    serviceLabelCar: 'GoCar 4 chỗ',
    fare: 42000,
    paymentMethod: 'cash',
    pickupDistanceKm: 0.8,
    totalDistanceKm: 4.5,
    pickupAddress: '128 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP.HCM',
    dropoffAddress: '208 Nguyễn Hữu Cảnh (Vinhomes), Bình Thạnh, TP.HCM',
    customerName: 'Nguyễn Minh Anh',
    customerPhone: '0908 412 889',
    surgeMultiplier: 1.5,
    pickupCoords: { x: 48, y: 52 },
    dropoffCoords: { x: 75, y: 27 },
    pickupLatLng: { lat: 10.774, lng: 106.7037 },
    dropoffLatLng: { lat: 10.7947, lng: 106.7215 }
  },
  {
    category: 'food',
    serviceLabelBike: 'GoFood',
    serviceLabelCar: 'GoFood',
    fare: 38000,
    paymentMethod: 'wallet',
    pickupDistanceKm: 0.6,
    totalDistanceKm: 3.9,
    pickupAddress: 'Cơm Tấm Ba Ghiền – 84 Đặng Văn Ngữ, Phú Nhuận, TP.HCM',
    dropoffAddress: '45A Phan Xích Long, P.2, Phú Nhuận, TP.HCM',
    customerName: 'Trần Hoàng Phúc',
    customerPhone: '0932 711 504',
    surgeMultiplier: 1.3,
    pickupCoords: { x: 32, y: 24 },
    dropoffCoords: { x: 56, y: 31 },
    pickupLatLng: { lat: 10.7943, lng: 106.6741 },
    dropoffLatLng: { lat: 10.7995, lng: 106.6873 },
    items: [
      { name: 'Cơm tấm sườn bì chả đặc biệt', qty: 2, price: 68000, note: 'Thêm mỡ hành, ít cay' },
      { name: 'Canh khổ qua nhồi thịt', qty: 1, price: 25000 },
      { name: 'Trà tắc khổng lồ', qty: 2, price: 18000 }
    ]
  },
  {
    category: 'ride',
    serviceLabelBike: 'GoBike',
    serviceLabelCar: 'GoCar 4 chỗ',
    fare: 54000,
    paymentMethod: 'cash',
    pickupDistanceKm: 0.9,
    totalDistanceKm: 5.8,
    pickupAddress: 'Chợ Bến Thành (Cửa Nam), Lê Lợi, Quận 1, TP.HCM',
    dropoffAddress: 'Lotte Mart Quận 7, 469 Nguyễn Hữu Thọ, TP.HCM',
    customerName: 'Lê Thảo Vy',
    customerPhone: '0918 654 210',
    surgeMultiplier: 1.5,
    pickupCoords: { x: 46, y: 48 },
    dropoffCoords: { x: 52, y: 80 },
    pickupLatLng: { lat: 10.772, lng: 106.6981 },
    dropoffLatLng: { lat: 10.7408, lng: 106.7021 }
  },
  {
    category: 'food',
    serviceLabelBike: 'GoFood',
    serviceLabelCar: 'GoFood',
    fare: 34000,
    paymentMethod: 'cash',
    pickupDistanceKm: 0.5,
    totalDistanceKm: 3.2,
    pickupAddress: 'Phúc Long Coffee & Tea – 42 Ngô Đức Kế, Quận 1, TP.HCM',
    dropoffAddress: '92 Cao Thắng, P.4, Quận 3, TP.HCM',
    customerName: 'Phạm Quốc Bảo',
    customerPhone: '0979 305 118',
    pickupCoords: { x: 54, y: 49 },
    dropoffCoords: { x: 24, y: 44 },
    pickupLatLng: { lat: 10.7748, lng: 106.7042 },
    dropoffLatLng: { lat: 10.7711, lng: 106.6812 },
    items: [
      { name: 'Trà đào cam sả (Size L)', qty: 2, price: 55000, note: 'Ít đá' },
      { name: 'Trà sữa Oolong (Size M)', qty: 1, price: 48000, note: '70% đường' }
    ]
  },
  {
    category: 'express',
    serviceLabelBike: 'GoExpress Siêu Tốc',
    serviceLabelCar: 'GoExpress Xe Tải',
    fare: 48000,
    paymentMethod: 'card',
    pickupDistanceKm: 0.7,
    totalDistanceKm: 5.1,
    pickupAddress: '19B Cộng Hòa, P.12, Tân Bình, TP.HCM',
    dropoffAddress: '33 Lê Duẩn (Tòa nhà Deutsches Haus), Quận 1, TP.HCM',
    customerName: 'Võ Thanh Tùng',
    customerPhone: '0903 884 721',
    packageNote: 'Hồ sơ hợp đồng niêm phong • Giao tận tay lễ tân tầng 5',
    pickupCoords: { x: 20, y: 26 },
    dropoffCoords: { x: 52, y: 40 },
    pickupLatLng: { lat: 10.8012, lng: 106.6524 },
    dropoffLatLng: { lat: 10.7812, lng: 106.7016 }
  }
];

let simCounter = 0;

export function createSimulatedOrder(
  vehicle: VehicleType,
  enabledServices: Record<ServiceCategory, boolean>
): DriverOrder {
  const allowed = SCENARIOS.filter((s) => enabledServices[s.category]);
  const pool = allowed.length ? allowed : SCENARIOS;
  const pick = pool[simCounter % pool.length];
  simCounter += 1;

  const isCar = vehicle !== 'bike';
  const serviceLabel = isCar
    ? vehicle === 'car7' && pick.category === 'ride'
      ? 'GoCar 7 chỗ'
      : pick.serviceLabelCar
    : pick.serviceLabelBike;

  const fareAdjust = isCar && pick.category === 'ride' ? Math.round(pick.fare * 1.6 / 1000) * 1000 : pick.fare;
  const paymentLabel =
    pick.paymentMethod === 'cash'
      ? 'Tiền mặt'
      : pick.paymentMethod === 'wallet'
        ? 'Ví GoPay / Moca'
        : 'Thẻ ngân hàng';

  return {
    id: `SIM${Date.now().toString().slice(-6)}`,
    source: 'sim',
    category: pick.category,
    serviceLabel,
    fare: fareAdjust,
    paymentMethod: pick.paymentMethod,
    paymentLabel,
    pickupDistanceKm: pick.pickupDistanceKm,
    totalDistanceKm: pick.totalDistanceKm,
    pickupAddress: pick.pickupAddress,
    dropoffAddress: pick.dropoffAddress,
    customerName: pick.customerName,
    customerPhone: pick.customerPhone,
    items: pick.items,
    packageNote: pick.packageNote,
    status: 0,
    ts: Date.now(),
    surgeMultiplier: pick.surgeMultiplier,
    pickupCoords: pick.pickupCoords,
    dropoffCoords: pick.dropoffCoords,
    pickupLatLng: pick.pickupLatLng,
    dropoffLatLng: pick.dropoffLatLng
  };
}
