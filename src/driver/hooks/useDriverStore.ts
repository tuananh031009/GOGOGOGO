import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChatMessage,
  DriverOrder,
  DriverProfile,
  DriverStats,
  DriverTab,
  ServiceCategory,
  TripStep,
  VehicleType
} from '../types';
import { createSimulatedOrder, INITIAL_DRIVER_STATS, VEHICLE_LABELS } from '../data/mockHcmc';
import {
  ensureDriverAuthSession,
  fetchDriverProfileFromFirestore,
  signInDriverEmail,
  signOutDriverAuth,
  subscribeAuth,
  syncDriverProfileToFirestore
} from '../services/firebaseClient';
import {
  claimOrderAtomic,
  releaseClaimedOrder,
  subscribeRealtimeOrders,
  syncTripProgress
} from '../services/realtimeDispatch';
import {
  ensureRealtimeChatRoom,
  sendRealtimeChatMessage,
  subscribeRealtimeRoomMessages
} from '../../shared/realtimeChat';

const DRIVERS_STORAGE_KEY = 'gonow_drivers';
const ACTIVE_ACCOUNT_KEY = 'gonow_active_account_key';
const CURRENT_DRIVER_ID_KEY = 'gonow_current_driver_id';

function resolveAccountKey(fbUid: string | null, fbEmail: string | null): string {
  if (fbUid) return fbUid;
  if (fbEmail) return fbEmail;
  const savedKey = localStorage.getItem(ACTIVE_ACCOUNT_KEY);
  if (savedKey) return savedKey;
  for (const key of ['gonow_user', 'currentUser', 'gonow_current_user']) {
    try {
      const u = JSON.parse(localStorage.getItem(key) || 'null');
      if (u && (u.uid || u.id || u.email)) {
        return String(u.uid || u.id || u.email);
      }
    } catch {
      // ignore
    }
  }
  return 'local-primary-account';
}

function loadDriversList(): DriverProfile[] {
  try {
    const raw = JSON.parse(localStorage.getItem(DRIVERS_STORAGE_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.map((d) => normalizeStoredProfile(d)).filter(Boolean) as DriverProfile[];
  } catch {
    return [];
  }
}

function normalizeStoredProfile(raw: Record<string, unknown>): DriverProfile | null {
  if (!raw || !raw.id) return null;
  const activeVehicle = ((raw.activeVehicle || raw.vehicleType || 'bike') as VehicleType);
  const existingVehicles = (raw.vehicles || {}) as Partial<Record<VehicleType, { plate: string; model: string }>>;
  const fallbackPlate = String(raw.plate || VEHICLE_LABELS[activeVehicle].defaultPlate);
  const fallbackModel = String(raw.model || VEHICLE_LABELS[activeVehicle].defaultModel);

  return {
    id: String(raw.id),
    ownerUid: String(raw.ownerUid || 'local-primary-account'),
    name: String(raw.name || 'Tài xế GoNow'),
    phone: String(raw.phone || ''),
    activeVehicle,
    vehicles: {
      bike: existingVehicles.bike || (activeVehicle === 'bike' ? { plate: fallbackPlate, model: fallbackModel } : { plate: VEHICLE_LABELS.bike.defaultPlate, model: VEHICLE_LABELS.bike.defaultModel }),
      car4: existingVehicles.car4 || (activeVehicle === 'car4' ? { plate: fallbackPlate, model: fallbackModel } : { plate: VEHICLE_LABELS.car4.defaultPlate, model: VEHICLE_LABELS.car4.defaultModel }),
      car7: existingVehicles.car7 || (activeVehicle === 'car7' ? { plate: fallbackPlate, model: fallbackModel } : { plate: VEHICLE_LABELS.car7.defaultPlate, model: VEHICLE_LABELS.car7.defaultModel })
    },
    autoAccept: Boolean(raw.autoAccept),
    enabledServices: (raw.enabledServices as Record<ServiceCategory, boolean>) || {
      ride: true,
      food: true,
      express: true
    },
    online: raw.online !== false,
    rating: Number(raw.rating || 4.95),
    updatedAt: Number(raw.updatedAt || Date.now())
  };
}

function saveDriversList(list: DriverProfile[]): void {
  localStorage.setItem(DRIVERS_STORAGE_KEY, JSON.stringify(list));
}

function dedupeHistory(history: DriverStats['history']): DriverStats['history'] {
  const seen = new Set<string>();
  return history.filter((item) => {
    if (!item || !item.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function loadStats(driverId: string): DriverStats {
  try {
    const raw = localStorage.getItem(`gonow_driver_stats_${driverId}`);
    if (!raw) return INITIAL_DRIVER_STATS;
    const parsed = JSON.parse(raw);
    const merged = { ...INITIAL_DRIVER_STATS, ...parsed };
    return {
      ...merged,
      history: dedupeHistory(Array.isArray(merged.history) ? merged.history : INITIAL_DRIVER_STATS.history)
    };
  } catch {
    return INITIAL_DRIVER_STATS;
  }
}

function saveStats(driverId: string, stats: DriverStats): void {
  localStorage.setItem(`gonow_driver_stats_${driverId}`, JSON.stringify(stats));
}

export function useDriverStore() {
  const [fbUid, setFbUid] = useState<string | null>(null);
  const [fbEmail, setFbEmail] = useState<string | null>(null);
  const [isAnonymousUser, setIsAnonymousUser] = useState<boolean>(true);
  const [authReady, setAuthReady] = useState<boolean>(false);

  const accountKey = useMemo(() => resolveAccountKey(fbUid, fbEmail), [fbUid, fbEmail]);

  const [profile, setProfile] = useState<DriverProfile | null>(() => {
    const all = loadDriversList();
    const initialKey = resolveAccountKey(null, null);
    const owned = all.find((d) => d.ownerUid === initialKey);
    if (owned) return owned;
    const currentId = localStorage.getItem(CURRENT_DRIVER_ID_KEY);
    return all.find((d) => d.id === currentId) || null;
  });

  const [stats, setStats] = useState<DriverStats>(() =>
    profile ? loadStats(profile.id) : INITIAL_DRIVER_STATS
  );

  const [activeTab, setActiveTab] = useState<DriverTab>('home');
  const [openOrders, setOpenOrders] = useState<DriverOrder[]>([]);
  const [ignoredOrderIds, setIgnoredOrderIds] = useState<string[]>([]);
  const [incomingOrder, setIncomingOrder] = useState<DriverOrder | null>(null);
  const [countdownMs, setCountdownMs] = useState<number>(15000);

  const [activeTrip, setActiveTrip] = useState<DriverOrder | null>(null);
  const [tripStep, setTripStep] = useState<TripStep>(1);
  const [waitTimerSec, setWaitTimerSec] = useState<number>(180);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [toast, setToast] = useState<string>('');
  const [syncNote, setSyncNote] = useState<string>('');

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3200);
  }, []);

  // Auth subscription + automatic single-profile lookup for active account
  useEffect(() => {
    const unsub = subscribeAuth(async (user) => {
      if (!user) {
        const anon = await ensureDriverAuthSession();
        if (anon) {
          setFbUid(anon.uid);
          setFbEmail(anon.email);
          setIsAnonymousUser(anon.isAnonymous);
        }
        setAuthReady(true);
        return;
      }
      setFbUid(user.uid);
      setFbEmail(user.email);
      setIsAnonymousUser(user.isAnonymous);
      setAuthReady(true);

      const all = loadDriversList();
      const key = resolveAccountKey(user.uid, user.email);
      let matched: DriverProfile | null = all.find((d) => d.ownerUid === key) || null;
      if (!matched) {
        const remote = await fetchDriverProfileFromFirestore(user.uid);
        if (remote && remote.name) {
          matched = normalizeStoredProfile({ ...remote, ownerUid: key });
          if (matched) {
            saveDriversList([matched, ...all]);
          }
        }
      }
      if (matched) {
        localStorage.setItem(CURRENT_DRIVER_ID_KEY, matched.id);
        setProfile(matched);
        setStats(loadStats(matched.id));
      }
    });
    return unsub;
  }, []);

  // Persist stats whenever updated
  useEffect(() => {
    if (profile) {
      saveStats(profile.id, stats);
    }
  }, [profile, stats]);

  // Helper to update and persist the 1 primary profile for this account
  const persistProfile = useCallback(
    (next: DriverProfile) => {
      setProfile(next);
      localStorage.setItem(CURRENT_DRIVER_ID_KEY, next.id);
      const others = loadDriversList().filter((d) => d.ownerUid !== next.ownerUid && d.id !== next.id);
      saveDriversList([next, ...others]);
      if (fbUid) {
        void syncDriverProfileToFirestore(fbUid, next);
      }
    },
    [fbUid]
  );

  const registerPrimaryProfile = useCallback(
    (input: { name: string; phone: string; vehicle: VehicleType; plate: string; model: string }) => {
      const spec = VEHICLE_LABELS[input.vehicle];
      const newProfile: DriverProfile = {
        id: `DRV-${Date.now().toString().slice(-6)}`,
        ownerUid: accountKey,
        name: input.name.trim(),
        phone: input.phone.trim(),
        activeVehicle: input.vehicle,
        vehicles: {
          bike: input.vehicle === 'bike' ? { plate: input.plate.trim(), model: input.model.trim() || spec.defaultModel } : { plate: VEHICLE_LABELS.bike.defaultPlate, model: VEHICLE_LABELS.bike.defaultModel },
          car4: input.vehicle === 'car4' ? { plate: input.plate.trim(), model: input.model.trim() || spec.defaultModel } : { plate: VEHICLE_LABELS.car4.defaultPlate, model: VEHICLE_LABELS.car4.defaultModel },
          car7: input.vehicle === 'car7' ? { plate: input.plate.trim(), model: input.model.trim() || spec.defaultModel } : { plate: VEHICLE_LABELS.car7.defaultPlate, model: VEHICLE_LABELS.car7.defaultModel }
        },
        autoAccept: false,
        enabledServices: { ride: true, food: true, express: true },
        online: true,
        rating: 4.95,
        updatedAt: Date.now()
      };
      persistProfile(newProfile);
      setStats(loadStats(newProfile.id));
      showToast('Đã lưu hồ sơ tài xế chính vào tài khoản của bạn.');
    },
    [accountKey, persistProfile, showToast]
  );

  const toggleOnline = useCallback(() => {
    if (!profile) return;
    const nextOnline = !profile.online;
    persistProfile({ ...profile, online: nextOnline, updatedAt: Date.now() });
    if (!nextOnline) {
      setIncomingOrder(null);
    }
    showToast(nextOnline ? 'Bạn đã trực tuyến và sẵn sàng nhận chuyến.' : 'Bạn đã chuyển sang Ngoại tuyến.');
  }, [profile, persistProfile, showToast]);

  const switchVehicle = useCallback(
    (vehicle: VehicleType, customSpec?: { plate: string; model: string }) => {
      if (!profile) return;
      const nextVehicles = customSpec
        ? { ...profile.vehicles, [vehicle]: customSpec }
        : profile.vehicles;
      persistProfile({
        ...profile,
        activeVehicle: vehicle,
        vehicles: nextVehicles,
        updatedAt: Date.now()
      });
      showToast(`Đã đổi phương tiện sang ${VEHICLE_LABELS[vehicle].name}.`);
    },
    [profile, persistProfile, showToast]
  );

  const updateActiveVehicleDetails = useCallback(
    (plate: string, model: string) => {
      if (!profile) return;
      const nextVehicles = {
        ...profile.vehicles,
        [profile.activeVehicle]: { plate: plate.trim(), model: model.trim() }
      };
      persistProfile({ ...profile, vehicles: nextVehicles, updatedAt: Date.now() });
      showToast('Đã cập nhật biển số & dòng xe.');
    },
    [profile, persistProfile, showToast]
  );

  const toggleAutoAccept = useCallback(() => {
    if (!profile) return;
    const next = !profile.autoAccept;
    persistProfile({ ...profile, autoAccept: next, updatedAt: Date.now() });
    showToast(next ? 'Đã bật Tự động nhận chuyến.' : 'Đã tắt Tự động nhận chuyến.');
  }, [profile, persistProfile, showToast]);

  const toggleService = useCallback(
    (category: ServiceCategory) => {
      if (!profile) return;
      const current = profile.enabledServices;
      const activeCount = Object.values(current).filter(Boolean).length;
      if (current[category] && activeCount <= 1) {
        showToast('Cần giữ ít nhất 1 loại dịch vụ đang bật.');
        return;
      }
      persistProfile({
        ...profile,
        enabledServices: { ...current, [category]: !current[category] },
        updatedAt: Date.now()
      });
    },
    [profile, persistProfile, showToast]
  );

  const activeTripRef = useRef<DriverOrder | null>(null);
  activeTripRef.current = activeTrip;
  const completedIdsRef = useRef<Set<string>>(new Set(stats.history.map((h) => h.id)));
  const completingRef = useRef<boolean>(false);

  useEffect(() => {
    stats.history.forEach((h) => completedIdsRef.current.add(h.id));
  }, [stats.history]);

  // Realtime subscription to Firestore + multi-tab orders
  useEffect(() => {
    if (!authReady) return;
    const unsub = subscribeRealtimeOrders(
      fbUid,
      (open, myActive) => {
        setOpenOrders(open.filter((o) => !completedIdsRef.current.has(o.id)));
        if (myActive && !completedIdsRef.current.has(myActive.id) && !activeTripRef.current) {
          setActiveTrip(myActive);
          setTripStep(myActive.status >= 3 ? 3 : myActive.status === 2 ? 2 : 1);
        }
      },
      (note) => setSyncNote(note)
    );
    return unsub;
  }, [authReady, fbUid]);

  // Surface next eligible incoming order when Online and idle
  useEffect(() => {
    if (!profile || !profile.online || activeTrip || incomingOrder) return;
    const eligible = openOrders.find(
      (o) =>
        !ignoredOrderIds.includes(o.id) &&
        !completedIdsRef.current.has(o.id) &&
        profile.enabledServices[o.category]
    );
    if (eligible) {
      setIncomingOrder(eligible);
      setCountdownMs(15000);
    }
  }, [profile, activeTrip, incomingOrder, openOrders, ignoredOrderIds]);

  const acceptIncomingOrder = useCallback(
    async (orderToAccept?: DriverOrder) => {
      const target = orderToAccept || incomingOrder;
      if (!target || !profile) return;
      const res = await claimOrderAtomic(target, profile, fbUid);
      if (!res.ok) {
        setIgnoredOrderIds((prev) => [...prev, target.id]);
        setIncomingOrder(null);
        showToast(res.reason || 'Không thể nhận đơn.');
        return;
      }
      setIncomingOrder(null);
      setActiveTrip({ ...target, status: 1, driverUid: fbUid || profile.id });
      setTripStep(1);
      setWaitTimerSec(180);
      void ensureRealtimeChatRoom({
        roomId: `order_${target.id}`,
        type: 'chat',
        orderId: target.id,
        title: `Đơn #${target.id} · ${target.serviceLabel}`,
        subtitle: `Tài xế ${profile.name} · ${target.pickupAddress}`,
        driverName: profile.name,
        customerName: target.customerName
      });
      setStats((s) => ({
        ...s,
        acceptedCount: s.acceptedCount + 1,
        offeredCount: s.offeredCount + 1
      }));
      showToast('Đã nhận chuyến! Đang điều hướng tới điểm đón.');
    },
    [incomingOrder, profile, fbUid, showToast]
  );

  const declineIncomingOrder = useCallback(
    (missed = false) => {
      if (!incomingOrder) return;
      setIgnoredOrderIds((prev) => [...prev, incomingOrder.id]);
      setIncomingOrder(null);
      setStats((s) => ({
        ...s,
        offeredCount: s.offeredCount + 1
      }));
      showToast(missed ? 'Hết thời gian 15 giây — đơn đã chuyển tài xế khác.' : 'Đã bỏ qua đơn hàng.');
    },
    [incomingOrder, showToast]
  );

  // 15-second incoming order countdown
  useEffect(() => {
    if (!incomingOrder) return;
    if (profile?.autoAccept) {
      const autoT = window.setTimeout(() => {
        void acceptIncomingOrder(incomingOrder);
      }, 1400);
      return () => window.clearTimeout(autoT);
    }
    const interval = window.setInterval(() => {
      setCountdownMs((prev) => {
        if (prev <= 100) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 100;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [incomingOrder, profile?.autoAccept, acceptIncomingOrder]);

  useEffect(() => {
    if (incomingOrder && countdownMs === 0 && !profile?.autoAccept) {
      declineIncomingOrder(true);
    }
  }, [incomingOrder, countdownMs, profile?.autoAccept, declineIncomingOrder]);

  // Step 1 free waiting timer (03:00 -> 00:00)
  useEffect(() => {
    if (!activeTrip || tripStep !== 1) return;
    const t = window.setInterval(() => {
      setWaitTimerSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeTrip, tripStep]);

  const simulateNewOrder = useCallback(() => {
    if (!profile || !profile.online) {
      showToast('Vui lòng bật Trực tuyến trước khi giả lập đơn.');
      return;
    }
    if (activeTrip) {
      showToast('Bạn đang thực hiện một chuyến đi.');
      return;
    }
    const sim = createSimulatedOrder(profile.activeVehicle, profile.enabledServices);
    setIncomingOrder(sim);
    setCountdownMs(15000);
  }, [profile, activeTrip, showToast]);

  const advanceTripStep = useCallback(async () => {
    if (!activeTrip) return;
    if (tripStep === 1) {
      await syncTripProgress(activeTrip, 2, fbUid);
      setTripStep(2);
      showToast('Đã xác nhận tới điểm đón.');
    } else if (tripStep === 2) {
      await syncTripProgress(activeTrip, 3, fbUid);
      setTripStep(3);
      showToast(
        activeTrip.category === 'ride'
          ? 'Đã đón khách — Đang di chuyển tới điểm trả.'
          : 'Đã lấy hàng — Đang giao tới khách.'
      );
    } else if (tripStep === 3) {
      setTripStep(4);
    }
  }, [activeTrip, tripStep, fbUid, showToast]);

  const completeTripSummary = useCallback(
    async (customerRating: number) => {
      const trip = activeTrip;
      if (!trip || completingRef.current) return;
      completingRef.current = true;
      completedIdsRef.current.add(trip.id);

      setActiveTrip(null);
      setTripStep(1);
      setActiveTab('home');

      try {
        await syncTripProgress(trip, 4, fbUid, customerRating);

        const completed = {
          id: trip.id,
          serviceLabel: trip.serviceLabel,
          category: trip.category,
          route: `${trip.pickupAddress} → ${trip.dropoffAddress}`,
          fare: trip.fare,
          paymentMethod: trip.paymentMethod,
          completedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          rating: customerRating,
          ts: Date.now()
        };

        setStats((s) => {
          if (s.history.some((h) => h.id === trip.id)) return s;
          return {
            ...s,
            todayEarnings: s.todayEarnings + trip.fare,
            todayTrips: s.todayTrips + 1,
            cashWallet:
              trip.paymentMethod === 'cash' ? s.cashWallet + trip.fare : s.cashWallet,
            creditWallet:
              trip.paymentMethod !== 'cash'
                ? s.creditWallet + Math.round(trip.fare * 0.85)
                : Math.max(0, s.creditWallet - Math.round(trip.fare * 0.15)),
            gemsCount: s.gemsCount + 1,
            history: [completed, ...s.history]
          };
        });

        showToast(`Hoàn thành chuyến! +${trip.fare.toLocaleString('vi-VN')}đ vào doanh thu.`);
      } finally {
        completingRef.current = false;
      }
    },
    [activeTrip, fbUid, showToast]
  );

  const cancelActiveTrip = useCallback(async () => {
    if (!activeTrip) return;
    await releaseClaimedOrder(activeTrip, fbUid);
    setActiveTrip(null);
    setTripStep(1);
    showToast('Đã trả chuyến về hàng chờ.');
  }, [activeTrip, fbUid, showToast]);

  // Realtime room chat subscription (Driver <-> Customer <-> Partner)
  useEffect(() => {
    if (!activeTrip) {
      setChatMessages([]);
      return;
    }
    const roomId = `order_${activeTrip.id}`;
    void ensureRealtimeChatRoom({
      roomId,
      type: 'chat',
      orderId: activeTrip.id,
      title: `Đơn #${activeTrip.id} · ${activeTrip.serviceLabel}`,
      subtitle: `Tài xế ${profile?.name || 'GoNow'} · ${activeTrip.pickupAddress}`,
      driverName: profile?.name || 'Tài xế GoNow',
      customerName: activeTrip.customerName
    });
    const unsub = subscribeRealtimeRoomMessages(roomId, (msgs) => {
      setChatMessages(
        msgs.map((m) => ({
          id: m.id,
          sender: m.senderRole === 'driver' ? 'driver' : 'customer',
          text: m.senderRole === 'partner' ? `[Quán: ${m.senderName}] ${m.text}` : m.text,
          time: m.time
        }))
      );
    });
    return unsub;
  }, [activeTrip, profile?.name]);

  const sendChatMessage = useCallback(
    (text: string) => {
      const clean = text.trim();
      const trip = activeTripRef.current;
      if (!clean || !trip) return;
      void sendRealtimeChatMessage(`order_${trip.id}`, {
        senderRole: 'driver',
        senderName: profile?.name || 'Tài xế GoNow',
        text: clean,
        roomTitle: `Đơn #${trip.id} · ${trip.serviceLabel}`,
        roomSubtitle: `Tài xế ${profile?.name || 'GoNow'}`
      });
    },
    [profile?.name]
  );

  const topUpCreditWallet = useCallback(
    (amount: number) => {
      setStats((s) => ({ ...s, creditWallet: s.creditWallet + amount }));
      showToast(`Đã nạp +${amount.toLocaleString('vi-VN')}đ vào Ví tín dụng (mô phỏng).`);
    },
    [showToast]
  );

  const withdrawCashWallet = useCallback(() => {
    if (stats.cashWallet <= 0) {
      showToast('Ví tiền mặt hiện chưa có số dư để đối soát.');
      return;
    }
    const amt = stats.cashWallet;
    setStats((s) => ({ ...s, cashWallet: 0 }));
    showToast(`Đã đối soát rút ${amt.toLocaleString('vi-VN')}đ về tài khoản ngân hàng.`);
  }, [stats.cashWallet, showToast]);

  const signInAccount = useCallback(
    async (email: string, password: string) => {
      await signInDriverEmail(email, password);
      showToast('Đã đăng nhập tài khoản GoNow.');
    },
    [showToast]
  );

  const signOutAccount = useCallback(async () => {
    await signOutDriverAuth();
    localStorage.removeItem(CURRENT_DRIVER_ID_KEY);
    setProfile(null);
    setActiveTrip(null);
    setIncomingOrder(null);
    showToast('Đã đăng xuất tài khoản.');
  }, [showToast]);

  const acceptanceRate = useMemo(() => {
    if (!stats.offeredCount) return 100;
    return Math.min(100, Math.round((stats.acceptedCount / stats.offeredCount) * 100));
  }, [stats.acceptedCount, stats.offeredCount]);

  return {
    authReady,
    fbUid,
    fbEmail,
    isAnonymousUser,
    profile,
    stats,
    acceptanceRate,
    activeTab,
    setActiveTab,
    openOrders,
    incomingOrder,
    countdownMs,
    activeTrip,
    tripStep,
    waitTimerSec,
    chatMessages,
    toast,
    syncNote,
    registerPrimaryProfile,
    toggleOnline,
    switchVehicle,
    updateActiveVehicleDetails,
    toggleAutoAccept,
    toggleService,
    simulateNewOrder,
    acceptIncomingOrder,
    declineIncomingOrder,
    advanceTripStep,
    completeTripSummary,
    cancelActiveTrip,
    sendChatMessage,
    topUpCreditWallet,
    withdrawCashWallet,
    signInAccount,
    signOutAccount,
    showToast
  };
}
