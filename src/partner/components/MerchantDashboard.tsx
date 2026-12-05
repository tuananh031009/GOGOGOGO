import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  ChefHat,
  Clock,
  ExternalLink,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShoppingBag,
  Store,
  Trash2,
  UtensilsCrossed,
  X
} from 'lucide-react';
import { FoodOrder, MerchantTab, PartnerFoodItem, PartnerStore } from '../types';
import {
  COVER_PRESETS,
  CUISINE_CATEGORIES,
  DISH_IMAGE_PRESETS,
  FOOD_ORDER_STEPS,
  formatVnd,
  HCMC_DISTRICTS
} from '../data/merchantPresets';
import { SafeImage, StorefrontPreview } from './StorefrontPreview';
import {
  ensureRealtimeChatRoom,
  sendRealtimeChatMessage,
  subscribeRealtimeRoomMessages,
  type RealtimeChatMessage
} from '../../shared/realtimeChat';

interface MerchantDashboardProps {
  shop: PartnerStore;
  foods: PartnerFoodItem[];
  orders: FoodOrder[];
  onRefresh: () => void;
  onSwitchStore: () => void;
  onToggleStoreOpen: () => void;
  onUpdateProfile: (patch: Partial<PartnerStore>) => void;
  onAddDish: (input: {
    name: string;
    cat: string;
    price: number;
    oldPrice?: number;
    desc: string;
    img: string;
    menuGroup?: string;
  }) => void;
  onUpdateDish: (id: number, patch: Partial<PartnerFoodItem>) => void;
  onToggleDishAvailable: (id: number) => void;
  onDeleteDish: (id: number) => void;
  onAdvanceOrder: (id: string) => void;
  onCancelOrder: (id: string) => void;
}

type OrderFilter = 'all' | 'pending' | 'active' | 'done' | 'cancelled';

export const MerchantDashboard: React.FC<MerchantDashboardProps> = ({
  shop,
  foods,
  orders,
  onRefresh,
  onSwitchStore,
  onToggleStoreOpen,
  onUpdateProfile,
  onAddDish,
  onUpdateDish,
  onToggleDishAvailable,
  onDeleteDish,
  onAdvanceOrder,
  onCancelOrder
}) => {
  const [activeTab, setActiveTab] = useState<MerchantTab>('overview');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');
  const [orderQuery, setOrderQuery] = useState('');
  const [menuQuery, setMenuQuery] = useState('');
  const [menuCatFilter, setMenuCatFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingDish, setEditingDish] = useState<PartnerFoodItem | null>(null);
  const [chatOrder, setChatOrder] = useState<FoodOrder | null>(null);
  const [chatMsgs, setChatMsgs] = useState<RealtimeChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');

  useEffect(() => {
    if (!chatOrder) {
      setChatMsgs([]);
      return;
    }
    const roomId = `order_${chatOrder.id}`;
    void ensureRealtimeChatRoom({
      roomId,
      type: 'chat',
      orderId: String(chatOrder.id),
      title: `Đơn #${chatOrder.id} · ${shop.storeName}`,
      subtitle: `Quán ${shop.storeName} · Khách ${chatOrder.customer || 'GoNow'}`,
      partnerName: shop.storeName,
      customerName: chatOrder.customer || 'Khách hàng'
    });
    const unsub = subscribeRealtimeRoomMessages(roomId, setChatMsgs);
    return unsub;
  }, [chatOrder, shop.storeName]);

  const handleSendMerchantChat = (text: string) => {
    const clean = text.trim();
    if (!clean || !chatOrder) return;
    void sendRealtimeChatMessage(`order_${chatOrder.id}`, {
      senderRole: 'partner',
      senderName: shop.storeName,
      text: clean,
      roomTitle: `Đơn #${chatOrder.id} · ${shop.storeName}`,
      roomSubtitle: `Quán ${shop.storeName} · Khách ${chatOrder.customer || 'GoNow'}`
    });
  };

  // Add/Edit Dish form states
  const [dishName, setDishName] = useState('');
  const [dishCat, setDishCat] = useState(shop.mainCat || 'Cơm');
  const [dishPrice, setDishPrice] = useState('45000');
  const [dishOldPrice, setDishOldPrice] = useState('');
  const [dishGroup, setDishGroup] = useState('Thực đơn quán');
  const [dishImg, setDishImg] = useState('images/cat/1.jpg');
  const [dishDesc, setDishDesc] = useState('');

  // Profile form state synced to shop
  const [profileForm, setProfileForm] = useState({
    storeName: shop.storeName,
    owner: shop.owner,
    phone: shop.phone,
    email: shop.email || '',
    district: shop.district,
    address: shop.address || '',
    mainCat: shop.mainCat,
    openTime: shop.openTime || '07:00',
    closeTime: shop.closeTime || '22:00',
    prepMinutes: shop.prepMinutes || 15,
    promoBadge: shop.promoBadge || '',
    coverImg: shop.coverImg || 'images/hero/1.jpg'
  });

  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => !o.cancelled);
    const revenue = validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const pendingCount = validOrders.filter((o) => Number(o.status || 0) === 0).length;
    const inProgressCount = validOrders.filter((o) => {
      const st = Number(o.status || 0);
      return st >= 1 && st < 4;
    }).length;
    const availableCount = foods.filter((f) => f.isAvailable !== false).length;
    return {
      revenue,
      totalOrders: orders.length,
      pendingCount,
      inProgressCount,
      availableCount
    };
  }, [orders, foods]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const st = Number(o.status || 0);
      const isCancelled = !!o.cancelled;
      const isDone = !isCancelled && st >= 4;

      if (orderFilter === 'pending' && (isCancelled || st !== 0)) return false;
      if (orderFilter === 'active' && (isCancelled || st < 1 || st >= 4)) return false;
      if (orderFilter === 'done' && !isDone) return false;
      if (orderFilter === 'cancelled' && !isCancelled) return false;

      if (orderQuery.trim()) {
        const kw = orderQuery.trim().toLowerCase();
        const hit =
          String(o.id).toLowerCase().includes(kw) ||
          (o.customer || '').toLowerCase().includes(kw) ||
          (o.phone || '').toLowerCase().includes(kw);
        if (!hit) return false;
      }
      return true;
    });
  }, [orders, orderFilter, orderQuery]);

  const filteredFoods = useMemo(() => {
    return foods.filter((f) => {
      if (menuCatFilter !== 'all' && f.cat !== menuCatFilter) return false;
      if (menuQuery.trim()) {
        const kw = menuQuery.trim().toLowerCase();
        if (
          !f.name.toLowerCase().includes(kw) &&
          !(f.desc || '').toLowerCase().includes(kw)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [foods, menuCatFilter, menuQuery]);

  const openCreateDishModal = () => {
    setEditingDish(null);
    setDishName('');
    setDishCat(shop.mainCat || 'Cơm');
    setDishPrice('45000');
    setDishOldPrice('');
    setDishGroup('Thực đơn quán');
    setDishImg('images/cat/1.jpg');
    setDishDesc('');
    setShowAddModal(true);
  };

  const openEditDishModal = (item: PartnerFoodItem) => {
    setEditingDish(item);
    setDishName(item.name);
    setDishCat(item.cat || shop.mainCat || 'Cơm');
    setDishPrice(String(item.price));
    setDishOldPrice(item.oldPrice ? String(item.oldPrice) : '');
    setDishGroup(item.menuGroup || 'Thực đơn quán');
    setDishImg(item.img || 'images/cat/1.jpg');
    setDishDesc(item.desc || '');
    setShowAddModal(true);
  };

  const handleSaveDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName.trim()) return;
    const priceNum = Math.max(1000, Number(dishPrice || 0));
    const oldNum = Number(dishOldPrice || 0);

    if (editingDish) {
      onUpdateDish(editingDish.id, {
        name: dishName.trim(),
        cat: dishCat,
        price: priceNum,
        oldPrice: oldNum > priceNum ? oldNum : undefined,
        menuGroup: dishGroup,
        img: dishImg.trim() || 'images/cat/1.jpg',
        desc: dishDesc.trim()
      });
    } else {
      onAddDish({
        name: dishName.trim(),
        cat: dishCat,
        price: priceNum,
        oldPrice: oldNum > priceNum ? oldNum : undefined,
        menuGroup: dishGroup,
        img: dishImg.trim() || 'images/cat/1.jpg',
        desc: dishDesc.trim()
      });
    }
    setShowAddModal(false);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.storeName.trim()) return;
    onUpdateProfile({
      ...profileForm,
      storeName: profileForm.storeName.trim(),
      owner: profileForm.owner.trim(),
      phone: profileForm.phone.trim(),
      email: profileForm.email.trim(),
      address: profileForm.address.trim()
    });
  };

  const navItems: Array<{ id: MerchantTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'Tổng quan', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'orders',
      label: 'Đơn hàng',
      icon: <ShoppingBag className="h-4 w-4" />,
      badge: stats.pendingCount > 0 ? stats.pendingCount : undefined
    },
    {
      id: 'menu',
      label: 'Thực đơn',
      icon: <UtensilsCrossed className="h-4 w-4" />,
      badge: foods.length > 0 ? foods.length : undefined
    },
    { id: 'profile', label: 'Hồ sơ quán', icon: <Settings className="h-4 w-4" /> }
  ];

  const isStoreOpen = shop.isOpen !== false;

  const renderOrderCard = (o: FoodOrder) => {
    const st = Number(o.status || 0);
    const isCancel = !!o.cancelled;
    const isDone = !isCancel && st >= 4;
    const nextLabel =
      st === 0
        ? 'Nhận đơn & Chuẩn bị'
        : st === 1
        ? 'Bàn giao tài xế'
        : st === 2
        ? 'Đang giao đến khách'
        : 'Hoàn tất đơn';

    const statusBadgeClass = isCancel
      ? 'bg-[#FEE2E2] text-[#B91C1C]'
      : isDone
      ? 'bg-[#DCFCE7] text-[#15803D]'
      : st === 0
      ? 'bg-[#FEF3C7] text-[#B45309]'
      : 'bg-[#E0F2FE] text-[#0369A1]';

    return (
      <div
        key={o.id}
        className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="text-[15px] font-extrabold text-[#0F172A] tabular-nums">
              #{o.id}
            </span>
            <span className="text-[12.5px] text-[#64748B]">
              {o.createdAt || 'Vừa đặt'}
            </span>
          </div>
          <span className={`rounded-md px-2.5 py-1 text-[12px] font-bold ${statusBadgeClass}`}>
            {isCancel ? 'Đã từ chối' : FOOD_ORDER_STEPS[st] || 'Đang xử lý'}
          </span>
        </div>

        <div className="mt-3 space-y-1.5 rounded-xl bg-[#F8FAFC] p-3.5 text-[13.5px]">
          {Array.isArray(o.items) && o.items.length > 0 ? (
            o.items.map((item, idx) => (
              <div key={`${o.id}-${idx}`} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-bold text-[#0F172A]">
                    {item.qty}× {item.name}
                  </span>
                  {item.note ? (
                    <div className="text-[12px] text-[#64748B]">Ghi chú: {item.note}</div>
                  ) : null}
                </div>
                <span className="shrink-0 font-bold text-[#0F172A] tabular-nums">
                  {formatVnd(Number(item.price) * Number(item.qty || 1))}
                </span>
              </div>
            ))
          ) : Array.isArray(o.detail) ? (
            o.detail.map((line, idx) => (
              <div key={`${o.id}-d-${idx}`} className="text-[#334155]">
                {line}
              </div>
            ))
          ) : null}

          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 border-t border-dashed border-[#CBD5E1] pt-2.5 text-[12.5px] text-[#475569]">
            <span>Khách: <strong className="text-[#0F172A]">{o.customer || 'Khách hàng'}</strong></span>
            {o.phone ? <span>SĐT: <strong className="tabular-nums text-[#0F172A]">{o.phone}</strong></span> : null}
            {o.address ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#94A3B8]" />
                {o.address}
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[12px] text-[#64748B]">Tổng thanh toán</span>
            <div className="text-[17px] font-extrabold text-[#0052CC] tabular-nums">
              {formatVnd(o.total)}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setChatOrder(o)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#BFDBFE] bg-[#EBF3FF] px-3 py-2 text-[13px] font-bold text-[#0052CC] transition hover:bg-[#DBEAFE]"
            >
              <MessageSquare className="h-4 w-4" />
              Nhắn khách
            </button>

            {!isCancel && !isDone && (
              <>
                {st <= 1 && (
                  <button
                    type="button"
                    onClick={() => onCancelOrder(o.id)}
                    className="rounded-xl border border-[#FECACA] bg-[#FFF1F2] px-3.5 py-2 text-[13px] font-bold text-[#BE123C] transition hover:bg-[#FFE4E6]"
                  >
                    Từ chối
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onAdvanceOrder(o.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0052CC] px-4 py-2 text-[13px] font-bold text-white transition hover:bg-[#0041A8]"
                >
                  <Check className="h-4 w-4" />
                  {nextLabel}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E2E8F0] bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#F1F5F9] px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0052CC] text-white">
            <Store className="h-4 w-4" />
          </div>
          <span className="text-[15.5px] font-extrabold tracking-tight">GoNow Merchant</span>
        </div>

        {/* Store status control */}
        <div className="border-b border-[#F1F5F9] p-4">
          <div className="truncate text-[14px] font-extrabold text-[#0F172A]">
            {shop.storeName}
          </div>
          <div className="mt-0.5 truncate text-[12px] text-[#64748B]">
            {shop.district} · {shop.mainCat}
          </div>

          <button
            type="button"
            onClick={onToggleStoreOpen}
            className={`mt-3 flex w-full items-center justify-between rounded-xl border px-3 py-2 text-[12.5px] font-bold transition ${
              isStoreOpen
                ? 'border-[#BFDBFE] bg-[#EBF3FF] text-[#00419E]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
            }`}
          >
            <span>{isStoreOpen ? 'Đang mở cửa nhận đơn' : 'Tạm ngưng nhận đơn'}</span>
            <span
              className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition ${
                isStoreOpen ? 'bg-[#0052CC]' : 'bg-[#CBD5E1]'
              }`}
            >
              <span
                className={`h-4 w-4 rounded-full bg-white transition ${
                  isStoreOpen ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[13.5px] font-bold transition ${
                  active
                    ? 'bg-[#EBF3FF] text-[#0052CC]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                      active ? 'bg-[#0052CC] text-white' : 'bg-[#F1F5F9] text-[#475569]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-[#F1F5F9] p-4">
          <a
            href="index.html"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-[12.5px] font-bold text-[#334155] transition hover:bg-[#F8FAFC]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Xem trang khách hàng
          </a>
          <button
            type="button"
            onClick={onSwitchStore}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1F5F9] px-3 py-2 text-[12.5px] font-bold text-[#334155] transition hover:bg-[#E2E8F0]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Đổi / Tạo cửa hàng mới
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0052CC] text-white lg:hidden">
                <Store className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-[16px] font-extrabold text-[#0F172A]">
                  {navItems.find((n) => n.id === activeTab)?.label} · {shop.storeName}
                </h1>
                <p className="hidden text-[12px] text-[#64748B] sm:block">
                  Mã quán #{shop.storeId} · Chủ quán: {shop.owner} · SĐT: {shop.phone}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-[12.5px] font-bold text-[#334155] transition hover:bg-[#F8FAFC]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Đồng bộ</span>
              </button>
              <button
                type="button"
                onClick={openCreateDishModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0052CC] px-3.5 py-2 text-[13px] font-bold text-white transition hover:bg-[#0041A8]"
              >
                <Plus className="h-4 w-4" />
                <span>Thêm món</span>
              </button>
              <button
                type="button"
                onClick={onSwitchStore}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-[12.5px] font-bold text-[#334155] lg:hidden"
                aria-label="Đổi cửa hàng"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Mobile Tab Bar */}
          <div className="flex gap-1 overflow-x-auto border-t border-[#F1F5F9] px-3 py-2 lg:hidden">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-bold transition ${
                    active ? 'bg-[#0052CC] text-white' : 'text-[#475569] hover:bg-[#F1F5F9]'
                  }`}
                >
                  {item.icon}
                  {item.label}
                  {item.badge !== undefined ? ` (${item.badge})` : ''}
                </button>
              );
            })}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="animate-fade-in space-y-6">
              {/* KPI Grid */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <div className="text-[12px] font-semibold text-[#64748B]">Doanh thu đơn hàng</div>
                  <div className="mt-1.5 text-[22px] font-extrabold text-[#0F172A] tabular-nums">
                    {formatVnd(stats.revenue)}
                  </div>
                  <div className="mt-1 text-[11.5px] font-semibold text-[#0052CC]">
                    Từ {orders.filter((o) => !o.cancelled).length} đơn hợp lệ
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <div className="text-[12px] font-semibold text-[#64748B]">Đơn cần xử lý</div>
                  <div className="mt-1.5 text-[22px] font-extrabold text-[#0F172A] tabular-nums">
                    {stats.pendingCount + stats.inProgressCount}
                  </div>
                  <div className="mt-1 text-[11.5px] font-semibold text-[#B45309]">
                    {stats.pendingCount} chờ quán xác nhận
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <div className="text-[12px] font-semibold text-[#64748B]">Món đang mở bán</div>
                  <div className="mt-1.5 text-[22px] font-extrabold text-[#0F172A] tabular-nums">
                    {stats.availableCount} / {foods.length}
                  </div>
                  <div className="mt-1 text-[11.5px] text-[#64748B]">
                    Hiển thị trên GoNow Food
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <div className="text-[12px] font-semibold text-[#64748B]">Chuẩn bị trung bình</div>
                  <div className="mt-1.5 text-[22px] font-extrabold text-[#0F172A] tabular-nums">
                    {shop.prepMinutes || 15} phút
                  </div>
                  <div className="mt-1 text-[11.5px] text-[#64748B]">
                    {shop.openTime || '07:00'} – {shop.closeTime || '22:00'}
                  </div>
                </div>
              </div>

              {stats.pendingCount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D97706] text-white">
                      <ChefHat className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-[14px] font-extrabold text-[#92400E]">
                        Có {stats.pendingCount} đơn hàng mới đang chờ quán xác nhận
                      </div>
                      <div className="text-[12.5px] text-[#B45309]">
                        Xác nhận sớm để tài xế GoNow đến lấy món đúng giờ.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderFilter('pending');
                      setActiveTab('orders');
                    }}
                    className="rounded-xl bg-[#D97706] px-4 py-2 text-[13px] font-bold text-white transition hover:bg-[#B45309]"
                  >
                    Xử lý ngay
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[16px] font-extrabold text-[#0F172A]">
                      Đơn hàng gần đây
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-[13px] font-bold text-[#0052CC] hover:underline"
                    >
                      Xem tất cả ({orders.length})
                    </button>
                  </div>

                  {orders.length > 0 ? (
                    <div className="space-y-3">
                      {orders.slice(0, 3).map(renderOrderCard)}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
                      <ShoppingBag className="mx-auto h-9 w-9 text-[#94A3B8]" />
                      <div className="mt-2.5 text-[15px] font-bold text-[#0F172A]">
                        Chưa có đơn đặt món nào
                      </div>
                      <p className="mt-1 text-[13px] text-[#64748B]">
                        Đảm bảo thực đơn đã có món đang bán và mở cửa hàng để khách đặt món từ trang chủ.
                      </p>
                      <div className="mt-4 flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          onClick={openCreateDishModal}
                          className="rounded-xl bg-[#0052CC] px-4 py-2 text-[13px] font-bold text-white"
                        >
                          + Thêm món mới
                        </button>
                        <a
                          href="index.html"
                          className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-[13px] font-bold text-[#334155]"
                        >
                          Mở trang khách hàng
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4 lg:col-span-5">
                  <h2 className="text-[16px] font-extrabold text-[#0F172A]">
                    Hiển thị trên GoNow Food
                  </h2>
                  <StorefrontPreview
                    storeName={shop.storeName}
                    district={shop.district}
                    address={shop.address}
                    mainCat={shop.mainCat}
                    prepMinutes={shop.prepMinutes}
                    openTime={shop.openTime}
                    closeTime={shop.closeTime}
                    coverImg={shop.coverImg || 'images/hero/1.jpg'}
                    promoBadge={shop.promoBadge}
                    isOpen={isStoreOpen}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="animate-fade-in space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: `Tất cả (${orders.length})` },
                      { id: 'pending', label: `Chờ xác nhận (${stats.pendingCount})` },
                      { id: 'active', label: `Đang xử lý (${stats.inProgressCount})` },
                      { id: 'done', label: 'Hoàn tất' },
                      { id: 'cancelled', label: 'Đã hủy' }
                    ] as Array<{ id: OrderFilter; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setOrderFilter(f.id)}
                      className={`rounded-lg px-3 py-1.5 text-[12.5px] font-bold transition ${
                        orderFilter === f.id
                          ? 'bg-[#0052CC] text-white'
                          : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                  <input
                    type="search"
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    placeholder="Tìm mã đơn, tên khách..."
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-[13px] outline-none focus:border-[#0052CC] focus:bg-white"
                  />
                </div>
              </div>

              {filteredOrders.length > 0 ? (
                <div className="space-y-3">{filteredOrders.map(renderOrderCard)}</div>
              ) : (
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center">
                  <ShoppingBag className="mx-auto h-10 w-10 text-[#94A3B8]" />
                  <div className="mt-2 text-[15px] font-bold text-[#0F172A]">
                    Không có đơn hàng nào trong mục này
                  </div>
                  <p className="mt-1 text-[13px] text-[#64748B]">
                    Các đơn mới từ khách hàng đặt trên GoNow Food sẽ tự động cập nhật tại đây.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* MENU TAB */}
          {activeTab === 'menu' && (
            <div className="animate-fade-in space-y-5">
              <div className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={menuCatFilter}
                    onChange={(e) => setMenuCatFilter(e.target.value)}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[13px] font-semibold outline-none focus:border-[#0052CC]"
                  >
                    <option value="all">Tất cả danh mục ({foods.length})</option>
                    {CUISINE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                    <input
                      type="search"
                      value={menuQuery}
                      onChange={(e) => setMenuQuery(e.target.value)}
                      placeholder="Tìm tên món ăn..."
                      className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-[13px] outline-none focus:border-[#0052CC] focus:bg-white"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openCreateDishModal}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0052CC] px-4 py-2.5 text-[13.5px] font-bold text-white transition hover:bg-[#0041A8]"
                >
                  <Plus className="h-4 w-4" />
                  Đăng món mới
                </button>
              </div>

              {filteredFoods.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredFoods.map((item) => {
                    const available = item.isAvailable !== false;
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col overflow-hidden rounded-2xl border bg-white transition ${
                          available ? 'border-[#E2E8F0]' : 'border-[#E2E8F0] opacity-75'
                        }`}
                      >
                        <div className="relative h-40 w-full bg-[#F1F5F9]">
                          <SafeImage
                            src={item.img}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute right-2.5 top-2.5">
                            <button
                              type="button"
                              onClick={() => onToggleDishAvailable(item.id)}
                              className={`rounded-lg px-2.5 py-1 text-[11.5px] font-bold shadow-sm transition ${
                                available
                                  ? 'bg-[#0052CC] text-white'
                                  : 'bg-[#0F172A] text-white'
                              }`}
                            >
                              {available ? 'Đang bán' : 'Tạm hết'}
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <div className="text-[11.5px] font-semibold text-[#64748B]">
                              {item.cat} · {item.menuGroup || 'Thực đơn quán'}
                            </div>
                            <h3 className="mt-1 line-clamp-1 text-[15px] font-extrabold text-[#0F172A]">
                              {item.name}
                            </h3>
                            <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[#64748B]">
                              {item.desc}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-[#F1F5F9] pt-3">
                            <div className="tabular-nums">
                              <span className="text-[16px] font-extrabold text-[#0052CC]">
                                {formatVnd(item.price)}
                              </span>
                              {item.oldPrice && item.oldPrice > item.price ? (
                                <s className="ml-1.5 text-[12px] text-[#94A3B8]">
                                  {formatVnd(item.oldPrice)}
                                </s>
                              ) : null}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditDishModal(item)}
                                className="rounded-lg border border-[#E2E8F0] p-2 text-[#475569] transition hover:bg-[#F8FAFC]"
                                aria-label="Sửa món"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteDish(item.id)}
                                className="rounded-lg border border-[#FECACA] bg-[#FFF1F2] p-2 text-[#BE123C] transition hover:bg-[#FFE4E6]"
                                aria-label="Xóa món"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center">
                  <UtensilsCrossed className="mx-auto h-10 w-10 text-[#94A3B8]" />
                  <div className="mt-2.5 text-[15px] font-bold text-[#0F172A]">
                    Thực đơn chưa có món nào
                  </div>
                  <p className="mt-1 text-[13px] text-[#64748B]">
                    Thêm món ăn đầu tiên để gian hàng hiển thị trên trang chủ GoNow Food.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateDishModal}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0052CC] px-4 py-2.5 text-[13.5px] font-bold text-white"
                  >
                    <Plus className="h-4 w-4" />
                    Thêm món đầu tiên
                  </button>
                </div>
              )}
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="animate-fade-in grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleSaveProfile}
                className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 lg:col-span-7"
              >
                <div className="border-b border-[#F1F5F9] pb-4">
                  <h2 className="text-[17px] font-extrabold text-[#0F172A]">
                    Cài đặt hồ sơ cửa hàng
                  </h2>
                  <p className="text-[13px] text-[#64748B]">
                    Thông tin cập nhật sẽ đồng bộ ngay sang thẻ cửa hàng trên GoNow Food.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                      Tên cửa hàng *
                    </label>
                    <input
                      type="text"
                      required
                      value={profileForm.storeName}
                      onChange={(e) => setProfileForm((p) => ({ ...p, storeName: e.target.value }))}
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#0052CC]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                      Chủ cửa hàng *
                    </label>
                    <input
                      type="text"
                      required
                      value={profileForm.owner}
                      onChange={(e) => setProfileForm((p) => ({ ...p, owner: e.target.value }))}
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#0052CC]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-[12.5px] font-bold text-[#334155]">
                      <Phone className="h-3.5 w-3.5 text-[#0052CC]" />
                      Số điện thoại *
                    </label>
                    <input
                      type="tel"
                      required
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] tabular-nums outline-none focus:border-[#0052CC]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                      Khu vực
                    </label>
                    <select
                      value={profileForm.district}
                      onChange={(e) => setProfileForm((p) => ({ ...p, district: e.target.value }))}
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#0052CC]"
                    >
                      {HCMC_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                      Danh mục chính
                    </label>
                    <select
                      value={profileForm.mainCat}
                      onChange={(e) => setProfileForm((p) => ({ ...p, mainCat: e.target.value }))}
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#0052CC]"
                    >
                      {CUISINE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                      Địa chỉ chi tiết
                    </label>
                    <input
                      type="text"
                      value={profileForm.address}
                      onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#0052CC]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-[12.5px] font-bold text-[#334155]">
                      <Clock className="h-3.5 w-3.5 text-[#0052CC]" />
                      Giờ mở cửa
                    </label>
                    <input
                      type="time"
                      value={profileForm.openTime}
                      onChange={(e) => setProfileForm((p) => ({ ...p, openTime: e.target.value }))}
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] tabular-nums outline-none focus:border-[#0052CC]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                      Giờ đóng cửa
                    </label>
                    <input
                      type="time"
                      value={profileForm.closeTime}
                      onChange={(e) => setProfileForm((p) => ({ ...p, closeTime: e.target.value }))}
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] tabular-nums outline-none focus:border-[#0052CC]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                      Thời gian chuẩn bị (phút)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={60}
                      value={profileForm.prepMinutes}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, prepMinutes: Number(e.target.value || 15) }))
                      }
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] tabular-nums outline-none focus:border-[#0052CC]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                      Nhãn ưu đãi
                    </label>
                    <input
                      type="text"
                      value={profileForm.promoBadge}
                      onChange={(e) => setProfileForm((p) => ({ ...p, promoBadge: e.target.value }))}
                      className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#0052CC]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-[12.5px] font-bold text-[#334155]">
                      Ảnh bìa gian hàng
                    </label>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {COVER_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setProfileForm((p) => ({ ...p, coverImg: preset.url }))}
                          className={`overflow-hidden rounded-lg border-2 ${
                            profileForm.coverImg === preset.url
                              ? 'border-[#0052CC]'
                              : 'border-transparent'
                          }`}
                        >
                          <img src={preset.url} alt={preset.label} className="h-12 w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0052CC] px-5 py-2.5 text-[14px] font-bold text-white transition hover:bg-[#0041A8]"
                  >
                    Lưu thay đổi hồ sơ
                  </button>
                </div>
              </form>

              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                  <h3 className="mb-3 text-[14.5px] font-extrabold text-[#0F172A]">
                    Xem trước thẻ cửa hàng
                  </h3>
                  <StorefrontPreview
                    storeName={profileForm.storeName}
                    district={profileForm.district}
                    address={profileForm.address}
                    mainCat={profileForm.mainCat}
                    prepMinutes={profileForm.prepMinutes}
                    openTime={profileForm.openTime}
                    closeTime={profileForm.closeTime}
                    coverImg={profileForm.coverImg}
                    promoBadge={profileForm.promoBadge}
                    isOpen={isStoreOpen}
                  />
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Add / Edit Dish Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3.5">
              <h3 className="text-[17px] font-extrabold text-[#0F172A]">
                {editingDish ? 'Chỉnh sửa món ăn' : 'Thêm món mới lên GoNow'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9]"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDish} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                  Tên món ăn / đồ uống *
                </label>
                <input
                  type="text"
                  required
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  placeholder="VD: Cơm Tấm Sườn Bì Chả Đặc Biệt"
                  className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#0052CC]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                    Danh mục *
                  </label>
                  <select
                    value={dishCat}
                    onChange={(e) => setDishCat(e.target.value)}
                    className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2.5 text-[14px] outline-none focus:border-[#0052CC]"
                  >
                    {CUISINE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                    Nhóm thực đơn
                  </label>
                  <select
                    value={dishGroup}
                    onChange={(e) => setDishGroup(e.target.value)}
                    className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2.5 text-[14px] outline-none focus:border-[#0052CC]"
                  >
                    <option value="Ưu đãi hôm nay">Ưu đãi hôm nay</option>
                    <option value="Thực đơn quán">Thực đơn quán</option>
                    <option value="Món bán chạy">Món bán chạy</option>
                    <option value="Đồ uống kèm">Đồ uống kèm</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                    Giá bán (VNĐ) *
                  </label>
                  <input
                    type="number"
                    min={5000}
                    step={1000}
                    required
                    value={dishPrice}
                    onChange={(e) => setDishPrice(e.target.value)}
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] tabular-nums outline-none focus:border-[#0052CC]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                    Giá gốc (nếu có giảm)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={dishOldPrice}
                    onChange={(e) => setDishOldPrice(e.target.value)}
                    placeholder="VD: 55000"
                    className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] tabular-nums outline-none focus:border-[#0052CC]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[12.5px] font-bold text-[#334155]">
                  Hình ảnh món ăn
                </label>
                <div className="grid grid-cols-7 gap-1.5">
                  {DISH_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setDishImg(preset.url)}
                      title={preset.label}
                      className={`overflow-hidden rounded-lg border-2 ${
                        dishImg === preset.url ? 'border-[#0052CC]' : 'border-transparent'
                      }`}
                    >
                      <img src={preset.url} alt={preset.label} className="h-10 w-full object-cover" />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={dishImg}
                  onChange={(e) => setDishImg(e.target.value)}
                  placeholder="Hoặc dán đường dẫn ảnh..."
                  className="mt-2 w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-[13px] outline-none focus:border-[#0052CC]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12.5px] font-bold text-[#334155]">
                  Mô tả món ăn
                </label>
                <textarea
                  rows={2}
                  value={dishDesc}
                  onChange={(e) => setDishDesc(e.target.value)}
                  placeholder="Thành phần, hương vị, khẩu phần..."
                  className="w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2 text-[13.5px] outline-none focus:border-[#0052CC]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-[13.5px] font-bold text-[#475569]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0052CC] px-5 py-2.5 text-[13.5px] font-bold text-white transition hover:bg-[#0041A8]"
                >
                  {editingDish ? 'Lưu cập nhật' : 'Đăng lên thực đơn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Real-Time Order Chat Modal */}
      {chatOrder && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
          <div className="flex h-[78vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:h-[580px] sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-[#F1F5F9] px-4 py-3.5">
              <div className="min-w-0">
                <h3 className="truncate text-[15.5px] font-extrabold text-[#0F172A]">
                  Nhắn tin đơn #{chatOrder.id}
                </h3>
                <p className="truncate text-[12px] text-[#64748B]">
                  Khách: {chatOrder.customer || 'Khách hàng'} · Đồng bộ thời gian thực
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChatOrder(null)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9]"
                aria-label="Đóng chat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#F8FAFC] p-4">
              {chatMsgs.length === 0 ? (
                <div className="py-12 text-center text-[13px] text-[#64748B]">
                  Chưa có tin nhắn nào. Hãy nhắn báo tiến độ món cho khách hoặc tài xế tại đây!
                </div>
              ) : (
                chatMsgs.map((m) => {
                  const isPartner = m.senderRole === 'partner';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isPartner ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed ${
                          isPartner
                            ? 'rounded-br-sm bg-[#0052CC] text-white'
                            : 'rounded-bl-sm border border-[#E2E8F0] bg-white text-[#0F172A]'
                        }`}
                      >
                        {!isPartner && (
                          <div className="mb-0.5 text-[11px] font-bold text-[#0052CC]">
                            {m.senderRole === 'driver' ? 'Tài xế' : 'Khách hàng'} · {m.senderName}
                          </div>
                        )}
                        <div>{m.text}</div>
                      </div>
                      <span className="mt-0.5 text-[10.5px] text-[#94A3B8] tabular-nums">
                        {m.time}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <div className="border-t border-[#E2E8F0] bg-white p-3">
              <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
                {[
                  'Quán đang chuẩn bị món cho bạn ạ!',
                  'Đơn đã xong, đang chờ tài xế nhận lấy',
                  'Quán đã gói riêng nước chấm giúp bạn nhé'
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSendMerchantChat(preset)}
                    className="shrink-0 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11.5px] font-semibold text-[#334155] hover:border-[#0052CC] hover:bg-[#EBF3FF]"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!chatInput.trim()) return;
                  handleSendMerchantChat(chatInput);
                  setChatInput('');
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Nhập tin nhắn gửi khách / tài xế..."
                  className="min-h-[42px] flex-1 rounded-xl border border-[#CBD5E1] px-3.5 text-[13.5px] outline-none focus:border-[#0052CC]"
                />
                <button
                  type="submit"
                  className="inline-flex h-[42px] items-center gap-1.5 rounded-xl bg-[#0052CC] px-4 text-[13px] font-bold text-white hover:bg-[#0041A8]"
                >
                  <Send className="h-4 w-4" />
                  Gửi
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
