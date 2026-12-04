import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FoodOrder,
  PartnerFoodItem,
  PartnerStore,
  StoreDraft
} from '../types';
import { getCategoryStarterDishes } from '../data/merchantPresets';

const PARTNERS_KEY = 'gonow_partners';
const PARTNER_FOODS_KEY = 'gonow_partner_foods';
const ORDERS_KEY = 'gonow_orders';
const CURRENT_PARTNER_KEY = 'gonow_current_partner_id';
const ACTIVE_ACCOUNT_KEY = 'gonow_active_account_key';

function safeParseArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getActiveAccountKey(): string {
  try {
    return localStorage.getItem(ACTIVE_ACCOUNT_KEY) || '';
  } catch {
    return '';
  }
}

function broadcastChange() {
  try {
    const ch = new BroadcastChannel('gonow_driver_channel');
    ch.postMessage({ type: 'gonow_merchant_sync', ts: Date.now() });
    ch.close();
  } catch {
    // BroadcastChannel unavailable
  }
}

export function useMerchantStore() {
  const [partners, setPartners] = useState<PartnerStore[]>(() => safeParseArray<PartnerStore>(PARTNERS_KEY));
  const [foods, setFoods] = useState<PartnerFoodItem[]>(() => safeParseArray<PartnerFoodItem>(PARTNER_FOODS_KEY));
  const [orders, setOrders] = useState<FoodOrder[]>(() => safeParseArray<FoodOrder>(ORDERS_KEY));
  const [currentPartnerId, setCurrentPartnerId] = useState<string>(() => {
    try {
      return localStorage.getItem(CURRENT_PARTNER_KEY) || '';
    } catch {
      return '';
    }
  });
  const [toastMsg, setToastMsg] = useState<string>('');

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(''), 3400);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const reloadAll = useCallback(() => {
    setPartners(safeParseArray<PartnerStore>(PARTNERS_KEY));
    setFoods(safeParseArray<PartnerFoodItem>(PARTNER_FOODS_KEY));
    setOrders(safeParseArray<FoodOrder>(ORDERS_KEY));
    try {
      const savedId = localStorage.getItem(CURRENT_PARTNER_KEY) || '';
      setCurrentPartnerId(savedId);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!e.key || [PARTNERS_KEY, PARTNER_FOODS_KEY, ORDERS_KEY, CURRENT_PARTNER_KEY].includes(e.key)) {
        reloadAll();
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', reloadAll);
    const interval = window.setInterval(() => {
      setOrders(safeParseArray<FoodOrder>(ORDERS_KEY));
    }, 3500);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', reloadAll);
      window.clearInterval(interval);
    };
  }, [reloadAll]);

  const currentShop = useMemo<PartnerStore | null>(() => {
    const uKey = getActiveAccountKey();
    if (currentPartnerId) {
      const byId = partners.find((p) => p.id === currentPartnerId);
      if (byId) return byId;
    }
    if (uKey) {
      const owned = partners.find((p) => String(p.ownerUid) === uKey);
      if (owned) return owned;
    }
    return null;
  }, [partners, currentPartnerId]);

  const myFoods = useMemo<PartnerFoodItem[]>(() => {
    if (!currentShop) return [];
    return foods.filter(
      (f) => f.partnerId === currentShop.id || String(f.storeId) === String(currentShop.storeId)
    );
  }, [foods, currentShop]);

  const myOrders = useMemo<FoodOrder[]>(() => {
    if (!currentShop) return [];
    const myFoodIds = new Set(myFoods.map((f) => String(f.id)));
    return orders
      .filter((o) => o && o.type === 'food')
      .filter(
        (o) =>
          String(o.storeId) === String(currentShop.storeId) ||
          (o.storeName && o.storeName === currentShop.storeName) ||
          (Array.isArray(o.items) && o.items.some((it) => myFoodIds.has(String(it.id))))
      )
      .sort((a, b) => Number(b.upd || 0) - Number(a.upd || 0));
  }, [orders, currentShop, myFoods]);

  const selectPartner = useCallback((partnerId: string) => {
    localStorage.setItem(CURRENT_PARTNER_KEY, partnerId);
    setCurrentPartnerId(partnerId);
  }, []);

  const switchOutOfShop = useCallback(() => {
    localStorage.removeItem(CURRENT_PARTNER_KEY);
    setCurrentPartnerId('');
  }, []);

  const createStore = useCallback(
    (draft: StoreDraft) => {
      const uKey = getActiveAccountKey();
      const storeId = Math.floor(100 + Math.random() * 899);
      const id = 'SHOP-' + Date.now().toString().slice(-6);
      const newShop: PartnerStore = {
        id,
        ownerUid: uKey,
        storeId,
        storeName: draft.storeName.trim(),
        owner: draft.owner.trim(),
        phone: draft.phone.trim(),
        email: draft.email.trim(),
        district: draft.district,
        address: draft.address.trim(),
        mainCat: draft.mainCat,
        businessType: draft.businessType,
        openTime: draft.openTime,
        closeTime: draft.closeTime,
        prepMinutes: draft.prepMinutes,
        coverImg: draft.coverImg || '/images/hero/1.jpg',
        promoBadge: draft.promoBadge.trim() || 'Ưu đãi đối tác mới',
        bankName: draft.bankName,
        bankAccount: draft.bankAccount.trim(),
        isOpen: true,
        createdAt: new Date().toLocaleDateString('vi-VN')
      };

      const nextPartners = [newShop, ...partners];
      localStorage.setItem(PARTNERS_KEY, JSON.stringify(nextPartners));
      localStorage.setItem(CURRENT_PARTNER_KEY, newShop.id);
      setPartners(nextPartners);
      setCurrentPartnerId(newShop.id);

      if (draft.seedStarterMenu) {
        const starterDishes = getCategoryStarterDishes(
          newShop.mainCat,
          newShop.id,
          newShop.storeId,
          newShop.storeName
        );
        const nextFoods = [...starterDishes, ...foods];
        localStorage.setItem(PARTNER_FOODS_KEY, JSON.stringify(nextFoods));
        setFoods(nextFoods);
      }

      broadcastChange();
      showToast(`Đã kích hoạt cửa hàng "${newShop.storeName}" trên GoNow!`);
      return newShop;
    },
    [partners, foods, showToast]
  );

  const updateStoreProfile = useCallback(
    (patch: Partial<PartnerStore>) => {
      if (!currentShop) return;
      const nextPartners = partners.map((p) =>
        p.id === currentShop.id ? { ...p, ...patch } : p
      );
      localStorage.setItem(PARTNERS_KEY, JSON.stringify(nextPartners));
      setPartners(nextPartners);

      if (patch.storeName && patch.storeName !== currentShop.storeName) {
        const nextFoods = foods.map((f) =>
          f.partnerId === currentShop.id ? { ...f, shop: patch.storeName! } : f
        );
        localStorage.setItem(PARTNER_FOODS_KEY, JSON.stringify(nextFoods));
        setFoods(nextFoods);
      }

      broadcastChange();
      showToast('Đã lưu cập nhật hồ sơ cửa hàng.');
    },
    [currentShop, partners, foods, showToast]
  );

  const toggleStoreOpen = useCallback(() => {
    if (!currentShop) return;
    const nextState = currentShop.isOpen === false;
    updateStoreProfile({ isOpen: nextState });
    showToast(nextState ? 'Quán đã mở cửa nhận đơn trở lại.' : 'Quán đang tạm ngưng nhận đơn.');
  }, [currentShop, updateStoreProfile, showToast]);

  const addDish = useCallback(
    (input: {
      name: string;
      cat: string;
      price: number;
      oldPrice?: number;
      desc: string;
      img: string;
      menuGroup?: string;
    }) => {
      if (!currentShop) return;
      const newItem: PartnerFoodItem = {
        id: Number(String(Date.now()).slice(-7)),
        name: input.name.trim(),
        cat: input.cat,
        price: Math.max(1000, Number(input.price)),
        oldPrice: input.oldPrice && input.oldPrice > input.price ? Number(input.oldPrice) : undefined,
        desc: input.desc.trim() || `Món đặc trưng tại ${currentShop.storeName}, chế biến tươi nóng mỗi ngày.`,
        img: input.img.trim() || '/images/cat/1.jpg',
        rating: 5.0,
        partnerId: currentShop.id,
        storeId: currentShop.storeId,
        shop: currentShop.storeName,
        isAvailable: true,
        menuGroup: input.menuGroup || 'Thực đơn quán'
      };
      const nextFoods = [newItem, ...foods];
      localStorage.setItem(PARTNER_FOODS_KEY, JSON.stringify(nextFoods));
      setFoods(nextFoods);
      broadcastChange();
      showToast(`Đã đăng "${newItem.name}" lên trang khách hàng GoNow.`);
    },
    [currentShop, foods, showToast]
  );

  const updateDish = useCallback(
    (foodId: number, patch: Partial<PartnerFoodItem>) => {
      const nextFoods = foods.map((f) => (Number(f.id) === Number(foodId) ? { ...f, ...patch } : f));
      localStorage.setItem(PARTNER_FOODS_KEY, JSON.stringify(nextFoods));
      setFoods(nextFoods);
      broadcastChange();
      showToast('Đã cập nhật món ăn.');
    },
    [foods, showToast]
  );

  const toggleDishAvailable = useCallback(
    (foodId: number) => {
      const target = foods.find((f) => Number(f.id) === Number(foodId));
      if (!target) return;
      const nextAvail = target.isAvailable === false;
      updateDish(foodId, { isAvailable: nextAvail });
    },
    [foods, updateDish]
  );

  const deleteDish = useCallback(
    (foodId: number) => {
      const nextFoods = foods.filter((f) => Number(f.id) !== Number(foodId));
      localStorage.setItem(PARTNER_FOODS_KEY, JSON.stringify(nextFoods));
      setFoods(nextFoods);
      broadcastChange();
      showToast('Đã xóa món khỏi thực đơn.');
    },
    [foods, showToast]
  );

  const advanceOrder = useCallback(
    (orderId: string) => {
      const nextOrders = orders.map((o) =>
        String(o.id) === String(orderId)
          ? { ...o, status: Math.min(4, Number(o.status || 0) + 1), upd: Date.now() }
          : o
      );
      localStorage.setItem(ORDERS_KEY, JSON.stringify(nextOrders));
      setOrders(nextOrders);
      broadcastChange();
      showToast('Đã cập nhật trạng thái đơn hàng.');
    },
    [orders, showToast]
  );

  const cancelOrder = useCallback(
    (orderId: string) => {
      const nextOrders = orders.map((o) =>
        String(o.id) === String(orderId) ? { ...o, cancelled: true, upd: Date.now() } : o
      );
      localStorage.setItem(ORDERS_KEY, JSON.stringify(nextOrders));
      setOrders(nextOrders);
      broadcastChange();
      showToast('Đã từ chối đơn hàng.');
    },
    [orders, showToast]
  );

  return {
    partners,
    currentShop,
    myFoods,
    myOrders,
    toastMsg,
    showToast,
    reloadAll,
    selectPartner,
    switchOutOfShop,
    createStore,
    updateStoreProfile,
    toggleStoreOpen,
    addDish,
    updateDish,
    toggleDishAvailable,
    deleteDish,
    advanceOrder,
    cancelOrder
  };
}
