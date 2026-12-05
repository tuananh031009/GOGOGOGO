import {
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  where,
  deleteField
} from 'firebase/firestore';
import type { DriverOrder, DriverProfile, ServiceCategory } from '../types';
import { getFirebaseServices } from './firebaseClient';

const BROADCAST_CHANNEL = 'gonow_driver_channel';
const ORDER_STORAGE_KEYS = ['gonow_orders', 'gn_orders', 'orders', 'gn_driver_requests'];
const MAX_OPEN_AGE_MS = 6 * 3600 * 1000;

interface RawGoNowOrder {
  id?: string | number;
  type?: string;
  detail?: string[];
  items?: { id?: string | number; name: string; qty: number; price: number; note?: string }[] | null;
  total?: number;
  subtotal?: number;
  pay?: string;
  payment?: string;
  status?: number;
  cancelled?: boolean;
  ts?: number;
  upd?: number;
  customer?: string;
  phone?: string;
  address?: string;
  storeName?: string;
  from?: string;
  to?: string;
  pickup?: { name?: string; address?: string; lat?: number; lng?: number };
  dropoff?: { name?: string; address?: string; lat?: number; lng?: number };
  fromLoc?: { lat?: number; lng?: number };
  toLoc?: { lat?: number; lng?: number };
  service?: string;
  serviceName?: string;
  driverUid?: string;
  driver?: { id?: string; name?: string; phone?: string; plate?: string };
  acceptedBy?: string;
  packageNote?: string;
  notes?: string;
}

function hashCoords(seedStr: string, offset: number): { x: number; y: number } {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 10000;
  }
  const x = 18 + ((hash + offset * 37) % 64);
  const y = 20 + (((hash >> 2) + offset * 53) % 58);
  return { x, y };
}

function coordsToHcmcLatLng(coords: { x: number; y: number }): { lat: number; lng: number } {
  const lat = 10.815 - (coords.y / 100) * 0.08;
  const lng = 106.645 + (coords.x / 100) * 0.095;
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}

function validLatLng(pt?: { lat?: number; lng?: number } | null): { lat: number; lng: number } | null {
  if (!pt || typeof pt.lat !== 'number' || typeof pt.lng !== 'number') return null;
  if (!Number.isFinite(pt.lat) || !Number.isFinite(pt.lng)) return null;
  return { lat: pt.lat, lng: pt.lng };
}

function inferCategory(raw: RawGoNowOrder): ServiceCategory {
  if (raw.type === 'food') return 'food';
  if (raw.type === 'express' || String(raw.serviceName || raw.service || '').toLowerCase().includes('express')) {
    return 'express';
  }
  return 'ride';
}

function parsePayment(payRaw?: string): { method: 'cash' | 'wallet' | 'card'; label: string } {
  const low = String(payRaw || '').toLowerCase();
  if (low.includes('ví') || low.includes('moca') || low.includes('gopay') || low.includes('momo')) {
    return { method: 'wallet', label: 'Ví GoPay / Moca' };
  }
  if (low.includes('thẻ') || low.includes('card') || low.includes('bank') || low.includes('chuyển')) {
    return { method: 'card', label: 'Thẻ / Chuyển khoản' };
  }
  return { method: 'cash', label: 'Tiền mặt' };
}

export function normalizeGoNowOrder(raw: RawGoNowOrder, source: 'firestore' | 'local'): DriverOrder | null {
  if (!raw || raw.id == null) return null;
  const id = String(raw.id);
  const category = inferCategory(raw);
  const payment = parsePayment(raw.pay || raw.payment);

  let pickupAddress = 'Điểm đón TP.HCM';
  let dropoffAddress = 'Điểm trả TP.HCM';

  if (category === 'food') {
    pickupAddress = raw.storeName || 'Cửa hàng đối tác GoNow';
    dropoffAddress = raw.address || 'Địa chỉ giao hàng';
  } else if (raw.from || raw.to) {
    pickupAddress = raw.from || raw.pickup?.name || pickupAddress;
    dropoffAddress = raw.to || raw.dropoff?.name || dropoffAddress;
  } else if (Array.isArray(raw.detail) && raw.detail[0]) {
    const parts = String(raw.detail[0]).split('→');
    pickupAddress = (parts[0] || raw.pickup?.name || pickupAddress).trim();
    dropoffAddress = (parts[1] || raw.dropoff?.name || dropoffAddress).trim();
  } else if (raw.pickup?.name || raw.dropoff?.name) {
    pickupAddress = raw.pickup?.name || pickupAddress;
    dropoffAddress = raw.dropoff?.name || dropoffAddress;
  }

  let serviceLabel = raw.serviceName || raw.service || '';
  if (!serviceLabel) {
    serviceLabel = category === 'food' ? 'GoFood' : category === 'express' ? 'GoExpress' : 'GoBike';
  } else {
    serviceLabel = serviceLabel.replace(/^Grab/i, 'Go');
  }

  const rawKmMatch = Array.isArray(raw.detail) && raw.detail[1] ? String(raw.detail[1]).match(/([\d.]+)\s*km/i) : null;
  const totalDistanceKm = rawKmMatch ? Number(rawKmMatch[1]) : 3.8;
  const pickupDistanceKm = Number((0.4 + ((id.charCodeAt(id.length - 1) || 5) % 8) * 0.1).toFixed(1));

  const pickupCoords = hashCoords(id, 1);
  const dropoffCoords = hashCoords(id, 2);
  const pickupLatLng = validLatLng(raw.fromLoc) || validLatLng(raw.pickup) || coordsToHcmcLatLng(pickupCoords);
  const dropoffLatLng = validLatLng(raw.toLoc) || validLatLng(raw.dropoff) || coordsToHcmcLatLng(dropoffCoords);

  return {
    id,
    source,
    category,
    serviceLabel,
    fare: Math.max(15000, Math.round(Number(raw.total || raw.subtotal || 35000))),
    paymentMethod: payment.method,
    paymentLabel: payment.label,
    pickupDistanceKm,
    totalDistanceKm,
    pickupAddress,
    dropoffAddress,
    customerName: String(raw.customer || 'Khách GoNow').split('•')[0].trim(),
    customerPhone: raw.phone || (String(raw.customer || '').includes('•') ? String(raw.customer).split('•')[1].trim() : '0909 000 111'),
    items: Array.isArray(raw.items) ? raw.items : undefined,
    packageNote: raw.packageNote || raw.notes,
    status: Number(raw.status || 0),
    driverUid: raw.driverUid,
    cancelled: Boolean(raw.cancelled),
    ts: Number(raw.ts || Date.now()),
    pickupCoords,
    dropoffCoords,
    pickupLatLng,
    dropoffLatLng
  };
}

export function isOrderOpenForDriver(o: DriverOrder): boolean {
  if (o.cancelled || o.driverUid) return false;
  if (Date.now() - o.ts > MAX_OPEN_AGE_MS) return false;
  if (o.category === 'food') {
    return o.status === 0 || o.status === 1;
  }
  return o.status === 0;
}

export function readLocalOpenOrders(): DriverOrder[] {
  const seen = new Map<string, DriverOrder>();
  for (const key of ORDER_STORAGE_KEYS) {
    try {
      const raw = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(raw)) continue;
      for (const item of raw) {
        const norm = normalizeGoNowOrder(item, 'local');
        if (norm && isOrderOpenForDriver(norm) && !seen.has(norm.id)) {
          seen.set(norm.id, norm);
        }
      }
    } catch {
      // ignore invalid JSON
    }
  }
  return Array.from(seen.values()).sort((a, b) => b.ts - a.ts);
}

export function subscribeRealtimeOrders(
  authUid: string | null,
  onOrdersUpdate: (openOrders: DriverOrder[], myActiveOrder: DriverOrder | null) => void,
  onConnectionNote?: (note: string) => void
): () => void {
  const { db } = getFirebaseServices();
  const firestoreMap = new Map<string, DriverOrder>();
  const localMap = new Map<string, DriverOrder>();

  const emit = () => {
    const merged = new Map<string, DriverOrder>();
    for (const o of localMap.values()) merged.set(o.id, o);
    for (const o of firestoreMap.values()) merged.set(o.id, o);

    const open: DriverOrder[] = [];
    let mine: DriverOrder | null = null;

    for (const o of merged.values()) {
      if (authUid && o.driverUid === authUid && !o.cancelled && o.status >= 1 && o.status < 4) {
        if (!mine || o.ts > mine.ts) mine = o;
      } else if (isOrderOpenForDriver(o)) {
        open.push(o);
      }
    }
    open.sort((a, b) => b.ts - a.ts);
    onOrdersUpdate(open, mine);
  };

  const refreshLocal = () => {
    localMap.clear();
    for (const o of readLocalOpenOrders()) {
      localMap.set(o.id, o);
    }
    emit();
  };

  refreshLocal();

  // 1. Cross-tab BroadcastChannel listener
  let bc: BroadcastChannel | null = null;
  try {
    bc = new BroadcastChannel(BROADCAST_CHANNEL);
    bc.onmessage = (e) => {
      if (e.data?.order) {
        const norm = normalizeGoNowOrder(e.data.order, 'local');
        if (norm) {
          localMap.set(norm.id, norm);
          emit();
        }
      } else if (e.data?.type === 'ORDERS_UPDATED') {
        refreshLocal();
      }
    };
  } catch {
    // BroadcastChannel unsupported
  }

  // 2. LocalStorage cross-tab listener
  const onStorage = (e: StorageEvent) => {
    if (!e.key || ORDER_STORAGE_KEYS.includes(e.key)) {
      refreshLocal();
    }
  };
  window.addEventListener('storage', onStorage);

  // 3. Firestore real-time listeners (orders from ANY account across devices)
  const unsubs: (() => void)[] = [];
  if (db) {
    const ordersCol = collection(db, 'orders');
    const qOpen = query(ordersCol, where('status', 'in', [0, 1]));
    unsubs.push(
      onSnapshot(
        qOpen,
        (snap) => {
          for (const [id, existing] of firestoreMap.entries()) {
            if (!existing.driverUid && !snap.docs.some((d) => d.id === id)) {
              firestoreMap.delete(id);
            }
          }
          for (const d of snap.docs) {
            const norm = normalizeGoNowOrder(d.data() as RawGoNowOrder, 'firestore');
            if (norm) firestoreMap.set(norm.id, norm);
          }
          emit();
        },
        (err) => {
          console.warn('Firestore open orders listener:', err.code || err.message);
          if (onConnectionNote && err.code === 'permission-denied') {
            onConnectionNote('Đang chạy chế độ đồng bộ đa tab cục bộ (Firestore từ chối đọc)');
          }
        }
      )
    );

    if (authUid) {
      const qMine = query(ordersCol, where('driverUid', '==', authUid));
      unsubs.push(
        onSnapshot(
          qMine,
          (snap) => {
            for (const d of snap.docs) {
              const norm = normalizeGoNowOrder(d.data() as RawGoNowOrder, 'firestore');
              if (norm) firestoreMap.set(norm.id, norm);
            }
            emit();
          },
          (err) => console.warn('Firestore driver active orders:', err.code || err.message)
        )
      );
    }
  }

  return () => {
    unsubs.forEach((u) => u());
    window.removeEventListener('storage', onStorage);
    if (bc) bc.close();
  };
}

function patchLocalOrder(
  orderId: string,
  updater: (o: RawGoNowOrder) => RawGoNowOrder | null
): void {
  for (const key of ORDER_STORAGE_KEYS) {
    try {
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(list)) continue;
      let changed = false;
      const next = list.map((item: RawGoNowOrder) => {
        if (item && String(item.id) === String(orderId)) {
          const updated = updater({ ...item });
          if (updated) {
            changed = true;
            return updated;
          }
        }
        return item;
      });
      if (changed) {
        localStorage.setItem(key, JSON.stringify(next));
      }
    } catch {
      // ignore
    }
  }
  try {
    const bc = new BroadcastChannel(BROADCAST_CHANNEL);
    bc.postMessage({ type: 'ORDERS_UPDATED', orderId });
    bc.close();
  } catch {
    // ignore
  }
}

export async function claimOrderAtomic(
  order: DriverOrder,
  driver: DriverProfile,
  authUid: string | null
): Promise<{ ok: boolean; reason?: string }> {
  const activeSpec = driver.vehicles[driver.activeVehicle];
  const driverSnapshot = {
    id: driver.id,
    name: driver.name,
    phone: driver.phone,
    plate: activeSpec.plate,
    model: activeSpec.model,
    rating: driver.rating,
    trips: 120,
    years: 2
  };
  const nextFirestoreStatus = order.category === 'food' ? 2 : 1;

  if (order.source === 'firestore') {
    const { db } = getFirebaseServices();
    if (db && authUid) {
      const ref = doc(db, 'orders', order.id);
      try {
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(ref);
          if (!snap.exists()) throw new Error('taken');
          const data = snap.data() as RawGoNowOrder;
          if (data.cancelled || data.driverUid) throw new Error('taken');
          tx.update(ref, {
            status: nextFirestoreStatus,
            driver: driverSnapshot,
            driverUid: authUid,
            upd: Date.now()
          });
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        return {
          ok: false,
          reason: msg === 'taken' ? 'Chuyến này đã có tài xế khác nhận hoặc bị hủy!' : 'Không thể kết nối máy chủ để nhận chuyến.'
        };
      }
    }
  }

  patchLocalOrder(order.id, (o) => ({
    ...o,
    status: nextFirestoreStatus,
    driver: driverSnapshot,
    driverUid: authUid || driver.id,
    acceptedBy: driver.name,
    upd: Date.now()
  }));

  return { ok: true };
}

export async function syncTripProgress(
  order: DriverOrder,
  goNowStatus: number,
  authUid: string | null,
  customerRating?: number
): Promise<void> {
  if (order.source === 'firestore') {
    const { db } = getFirebaseServices();
    if (db && authUid) {
      try {
        const ref = doc(db, 'orders', order.id);
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(ref);
          if (!snap.exists()) return;
          const patch: Record<string, unknown> = { status: goNowStatus, upd: Date.now() };
          if (customerRating) patch.driverRatedCustomer = customerRating;
          tx.update(ref, patch);
        });
      } catch (err) {
        console.warn('Firestore progress sync warning:', err);
      }
    }
  }

  patchLocalOrder(order.id, (o) => ({
    ...o,
    status: goNowStatus,
    upd: Date.now(),
    ...(customerRating ? { driverRatedCustomer: customerRating } : {})
  }));
}

export async function releaseClaimedOrder(order: DriverOrder, authUid: string | null): Promise<void> {
  const reopenStatus = order.category === 'food' ? 1 : 0;
  if (order.source === 'firestore') {
    const { db } = getFirebaseServices();
    if (db && authUid) {
      try {
        await runTransaction(db, async (tx) => {
          const ref = doc(db, 'orders', order.id);
          tx.update(ref, {
            status: reopenStatus,
            driver: deleteField(),
            driverUid: deleteField(),
            upd: Date.now()
          });
        });
      } catch (err) {
        console.warn('Firestore release warning:', err);
      }
    }
  }
  patchLocalOrder(order.id, (o) => {
    const next = { ...o, status: reopenStatus, upd: Date.now() };
    delete next.driver;
    delete next.driverUid;
    delete next.acceptedBy;
    return next;
  });
}
