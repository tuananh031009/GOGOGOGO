// GoNow Grab-Style Super-App Hub: Soft 3D SVG Icons, 2-Row Swipeable Quick Grid,
// All-Services Bottom Sheet (without Insurance), Grab-Style Interior Service Views,
// 4 Fixed Bottom Tabs (Mobile & PC), and Real-Time Firestore Messaging.
(function initGoNowGrabSuperApp() {
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';

  // ---------- 1. Persistent Super-App State ----------
  const STATE_KEY = 'gonow_superapp_state_v1';

  function defaultState() {
    return {
      goxu: 250,
      lastCheckin: '',
      goxuLogs: [
        { title: 'Thưởng chào mừng thành viên GoNow', delta: 150, time: 'Hôm nay' },
        { title: 'Hoàn xu đơn GoFood', delta: 100, time: 'Hôm qua' }
      ],
      walletBalance: 500000,
      cards: [],
      transactions: [
        { title: 'Nạp ví GoPay khởi tạo', amount: 500000, type: 'in', time: 'Hôm nay' }
      ],
      notifyEnabled: false,
      notifyDismissed: false,
      claimedChallenges: [],
      dineBookings: [],
      hotelBookings: [],
      gifts: [],
      redeemedVouchers: [],
      readRooms: {}
    };
  }

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
      const def = defaultState();
      if (!raw || typeof raw !== 'object') return def;
      const merged = { ...def, ...raw };
      delete merged.policies;
      delete merged.threads;
      return merged;
    } catch {
      return defaultState();
    }
  }

  let appState = loadState();
  function saveState() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(appState));
    } catch {
      // ignore quota errors
    }
    syncHeaderAndBadges();
  }

  function appendOrderRecord(orderObj) {
    try {
      const list = JSON.parse(localStorage.getItem('gonow_orders') || '[]');
      const next = Array.isArray(list) ? list : [];
      next.unshift(orderObj);
      localStorage.setItem('gonow_orders', JSON.stringify(next));
      if (typeof orders !== 'undefined' && Array.isArray(orders)) {
        orders.unshift(orderObj);
      }
      if (window.GoNowRealtimeChat) {
        window.GoNowRealtimeChat.ensureRoom({
          roomId: `order_${orderObj.id}`,
          type: 'chat',
          orderId: String(orderObj.id),
          title: `Đơn #${orderObj.id} · ${orderObj.storeName || 'GoNow'}`,
          subtitle: 'Trò chuyện trực tiếp với tài xế & quán',
          partnerName: orderObj.storeName || '',
          customerName: orderObj.customer || 'Bạn',
          updatedAt: Date.now()
        });
      }
    } catch {
      // ignore
    }
  }

  function addGoxu(delta, title) {
    appState.goxu = Math.max(0, Number(appState.goxu || 0) + Number(delta || 0));
    appState.goxuLogs.unshift({
      title,
      delta,
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    });
    appState.goxuLogs = appState.goxuLogs.slice(0, 24);
    saveState();
  }

  // ---------- 2. Soft 3D Layered SVG Icons (GoNow Blue Palette, No Insurance) ----------
  const ICONS = {
    food: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_food_bowl" x1="8" y1="20" x2="32" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#60A5FA"/><stop offset="55%" stop-color="#0052CC"/><stop offset="100%" stop-color="#072A5E"/></linearGradient>
        <radialGradient id="gn3d_food_rice" cx="45%" cy="35%" r="65%"><stop offset="0%" stop-color="#FEF9C3"/><stop offset="100%" stop-color="#FDE047"/></radialGradient>
        <radialGradient id="gn3d_food_yolk" cx="40%" cy="35%" r="60%"><stop offset="0%" stop-color="#FDE047"/><stop offset="100%" stop-color="#EA580C"/></radialGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="11.5" ry="2.6" fill="#072A5E" opacity=".14"/>
      <ellipse cx="20" cy="19.5" rx="11.5" ry="5.5" fill="url(#gn3d_food_rice)"/>
      <circle cx="14" cy="19" r="3" fill="#22C55E"/>
      <circle cx="26.5" cy="19.5" r="2.6" fill="#EF4444"/>
      <ellipse cx="20" cy="15.2" rx="6.2" ry="4.4" fill="#FFFFFF" stroke="#E2E8F0" stroke-width=".9"/>
      <circle cx="20.4" cy="14.7" r="2.7" fill="url(#gn3d_food_yolk)"/>
      <circle cx="19.5" cy="13.7" r=".9" fill="#FFFBEB" opacity=".85"/>
      <path d="M8.5 20.5h23c-.3 6.8-5.1 11.5-11.5 11.5S8.8 27.3 8.5 20.5z" fill="url(#gn3d_food_bowl)"/>
      <path d="M10.5 22.5c2.2 1.1 5.6 1.6 9.5 1.6s7.3-.5 9.5-1.6" stroke="#BFDBFE" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>
    </svg>`,

    bike: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_bk_cowl" x1="8" y1="12" x2="32" y2="28" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#60A5FA"/><stop offset="52%" stop-color="#0052CC"/><stop offset="100%" stop-color="#072A5E"/></linearGradient>
        <linearGradient id="gn3d_bk_shield" x1="23" y1="11" x2="33" y2="26" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#93C5FD"/><stop offset="55%" stop-color="#2563EB"/><stop offset="100%" stop-color="#072A5E"/></linearGradient>
        <linearGradient id="gn3d_bk_tire" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0F172A"/></linearGradient>
        <linearGradient id="gn3d_bk_seat" x1="10" y1="14" x2="20" y2="19" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0F172A"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.4" rx="13.5" ry="2.5" fill="#072A5E" opacity=".15"/>
      <!-- Rear wheel -->
      <circle cx="10.8" cy="27" r="4.8" fill="url(#gn3d_bk_tire)"/>
      <circle cx="10.8" cy="27" r="2.2" fill="#E2E8F0"/>
      <circle cx="10.8" cy="27" r="1" fill="#64748B"/>
      <!-- Front wheel -->
      <circle cx="29.4" cy="27" r="4.8" fill="url(#gn3d_bk_tire)"/>
      <circle cx="29.4" cy="27" r="2.2" fill="#E2E8F0"/>
      <circle cx="29.4" cy="27" r="1" fill="#64748B"/>
      <!-- Front fork & mudguard -->
      <path d="M25.5 22.8c1.4-2.2 4.9-2.2 6.6.4l1.1 1.6h-7.8l.1-2z" fill="#1D4ED8"/>
      <!-- Exhaust / underbody -->
      <rect x="9.5" y="25.2" width="13.5" height="2.4" rx="1.2" fill="#475569"/>
      <!-- Scooter rear body + step-through -->
      <path d="M7 22.5c0-3 2.5-4.8 6.8-4.8h4.5c1.5 0 2.3 1.4 2.5 3.6h4.2l1.8-9.5h3.5l-1.4 10.6c-.4 2.8-2.3 4.4-5.2 4.4H14.5c-2.8 0-4.2-.9-7.5-4.3z" fill="url(#gn3d_bk_cowl)"/>
      <!-- Front leg shield sculpt -->
      <path d="M25.5 13.5c2.2 0 4.2 1.8 4.8 5.2l.8 4.4h-4.6l-1-9.6z" fill="url(#gn3d_bk_shield)"/>
      <!-- Ergonomic leather saddle -->
      <path d="M9.8 16.4c.4-1.3 1.8-2.1 3.7-2.1h5.6c1.1 0 1.9.8 1.9 1.9v1.1H9.8v-.9z" fill="url(#gn3d_bk_seat)"/>
      <!-- Rear grab handle -->
      <path d="M7.2 16.5h2.8" stroke="#94A3B8" stroke-width="1.8" stroke-linecap="round"/>
      <!-- Handlebar, mirror & windscreen -->
      <path d="M25 8.8c1.6-.6 3.5.3 4.2 2l.7 1.8h-4.6L25 8.8z" fill="#DBEAFE" opacity=".92"/>
      <rect x="23" y="10.2" width="6.2" height="2.6" rx="1.3" fill="#0F172A"/>
      <path d="M23.8 10.3l-2-2.8" stroke="#334155" stroke-width="1.4" stroke-linecap="round"/>
      <ellipse cx="21.4" cy="7.2" rx="1.7" ry="1.1" fill="#0F172A"/>
      <!-- Warm 3D headlight -->
      <ellipse cx="30.6" cy="14.2" rx="1.9" ry="2.2" fill="#FEF08A" stroke="#F59E0B" stroke-width=".9"/>
      <circle cx="30.8" cy="13.7" r=".8" fill="#FFFFFF"/>
      <!-- Side accent stripe -->
      <path d="M12.5 21.4h6.5" stroke="#BAE6FD" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>
    </svg>`,

    car: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_car_body" x1="7" y1="12" x2="33" y2="29" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="50%" stop-color="#0052CC"/><stop offset="100%" stop-color="#072A5E"/></linearGradient>
        <linearGradient id="gn3d_car_glass" x1="12" y1="13" x2="28" y2="20" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#BFDBFE"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.2" rx="13.5" ry="2.6" fill="#072A5E" opacity=".16"/>
      <path d="M6.5 21.5l3.6-7.6A3.6 3.6 0 0113.4 11.8h13.2a3.6 3.6 0 013.3 2.1l3.6 7.6v6.2a2.2 2.2 0 01-2.2 2.2H8.7a2.2 2.2 0 01-2.2-2.2v-6.2z" fill="url(#gn3d_car_body)"/>
      <rect x="8.5" y="28.5" width="4.4" height="3.8" rx="1.6" fill="#0F172A"/>
      <rect x="27.1" y="28.5" width="4.4" height="3.8" rx="1.6" fill="#0F172A"/>
      <path d="M11.6 19.6l2.3-5.2h12.2l2.3 5.2H11.6z" fill="url(#gn3d_car_glass)"/>
      <path d="M10.5 22.8h19" stroke="#93C5FD" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>
      <rect x="8.5" y="23.4" width="4.2" height="2.4" rx="1.2" fill="#FEF08A"/>
      <rect x="27.3" y="23.4" width="4.2" height="2.4" rx="1.2" fill="#FEF08A"/>
      <rect x="15.5" y="24.2" width="9" height="2.2" rx="1.1" fill="#072A5E"/>
    </svg>`,

    express: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_box_front" x1="8" y1="12" x2="32" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FCD34D"/><stop offset="55%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#D97706"/></linearGradient>
        <linearGradient id="gn3d_box_top" x1="8" y1="9" x2="32" y2="17" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FEF3C7"/><stop offset="100%" stop-color="#FBBF24"/></linearGradient>
        <linearGradient id="gn3d_box_tape" x1="17" y1="9" x2="23" y2="23" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#0052CC"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="11.5" ry="2.5" fill="#072A5E" opacity=".14"/>
      <rect x="8" y="13.5" width="24" height="18.5" rx="3.5" fill="url(#gn3d_box_front)"/>
      <path d="M8 14.5a3.5 3.5 0 013.5-3.5h17A3.5 3.5 0 0132 14.5v2.2H8v-2.2z" fill="url(#gn3d_box_top)"/>
      <rect x="17" y="11" width="6" height="10.5" rx="1.2" fill="url(#gn3d_box_tape)"/>
      <rect x="11.2" y="24" width="7.2" height="4.2" rx="1" fill="#FFFBEB" opacity=".88"/>
      <path d="M12.5 26h4.5" stroke="#B45309" stroke-width="1.3" stroke-linecap="round"/>
    </svg>`,

    mart: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_mart_bsk" x1="8" y1="17" x2="32" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="60%" stop-color="#0052CC"/><stop offset="100%" stop-color="#072A5E"/></linearGradient>
        <linearGradient id="gn3d_mart_pine" x1="20" y1="9" x2="28" y2="20" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FDE047"/><stop offset="100%" stop-color="#EA580C"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="11.5" ry="2.5" fill="#072A5E" opacity=".15"/>
      <rect x="11" y="9" width="6.2" height="11" rx="2.2" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="1"/>
      <rect x="12.2" y="7.5" width="3.8" height="2" rx=".8" fill="#EF4444"/>
      <path d="M22 10.5c1.8-2.5 4.6-2.5 5.6 0l-2.8 2.2-2.8-2.2z" fill="#16A34A"/>
      <ellipse cx="24.8" cy="15.5" rx="4.2" ry="5" fill="url(#gn3d_mart_pine)"/>
      <circle cx="17.8" cy="15.5" r="3.2" fill="#22C55E"/>
      <path d="M7.5 17.5h25l-2.3 13a2.6 2.6 0 01-2.6 2.1H12.4a2.6 2.6 0 01-2.6-2.1l-2.3-13z" fill="url(#gn3d_mart_bsk)"/>
      <rect x="6.5" y="16" width="27" height="3.2" rx="1.6" fill="#60A5FA"/>
      <path d="M14 22.5v6M20 22.5v6M26 22.5v6" stroke="#DBEAFE" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
    </svg>`,

    dineout: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_dine_dome" x1="11" y1="9" x2="29" y2="23" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FDBA74"/><stop offset="50%" stop-color="#F97316"/><stop offset="100%" stop-color="#C2410C"/></linearGradient>
        <linearGradient id="gn3d_dine_plate" x1="8" y1="26" x2="32" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#E0F2FE"/><stop offset="100%" stop-color="#0052CC"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="11.5" ry="2.4" fill="#072A5E" opacity=".14"/>
      <ellipse cx="20" cy="28.5" rx="12.5" ry="3.8" fill="url(#gn3d_dine_plate)"/>
      <ellipse cx="20" cy="27.8" rx="9" ry="2.2" fill="#FFFFFF" opacity=".85"/>
      <circle cx="20" cy="9.5" r="2.4" fill="#EA580C"/>
      <path d="M9.5 22.2a10.5 10.5 0 0121 0H9.5z" fill="url(#gn3d_dine_dome)"/>
      <path d="M13 18.5a7.2 7.2 0 016.5-4.4" stroke="#FFF7ED" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>
      <rect x="8.5" y="21.5" width="23" height="2.4" rx="1.2" fill="#FB923C"/>
    </svg>`,

    schedule: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_sch_cal" x1="13" y1="8" x2="32" y2="24" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#E2E8F0"/></linearGradient>
        <linearGradient id="gn3d_sch_car" x1="7" y1="18" x2="29" y2="31" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#072A5E"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="12" ry="2.4" fill="#072A5E" opacity=".15"/>
      <rect x="13" y="9" width="19" height="16.5" rx="3.2" fill="url(#gn3d_sch_cal)" stroke="#CBD5E1" stroke-width="1"/>
      <path d="M13 12.2A3.2 3.2 0 0116.2 9h12.6A3.2 3.2 0 0132 12.2v2.3H13v-2.3z" fill="#EF4444"/>
      <rect x="17" y="7" width="2.2" height="4" rx="1.1" fill="#072A5E"/>
      <rect x="26" y="7" width="2.2" height="4" rx="1.1" fill="#072A5E"/>
      <path d="M7.5 23.8l2.8-5.6a2.8 2.8 0 012.5-1.6h10.4a2.8 2.8 0 012.5 1.6l2.8 5.6v4.6a1.8 1.8 0 01-1.8 1.8H9.3a1.8 1.8 0 01-1.8-1.8v-4.6z" fill="url(#gn3d_sch_car)"/>
      <path d="M11.6 22.3l1.8-3.6h9.2l1.8 3.6H11.6z" fill="#DBEAFE"/>
      <rect x="9.5" y="25.2" width="3" height="1.8" rx=".9" fill="#FEF08A"/>
      <rect x="23.5" y="25.2" width="3" height="1.8" rx=".9" fill="#FEF08A"/>
    </svg>`,

    map: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_map_bg" x1="7" y1="14" x2="33" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#DBEAFE"/><stop offset="100%" stop-color="#93C5FD"/></linearGradient>
        <linearGradient id="gn3d_map_pin" x1="15" y1="6" x2="25" y2="23" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FB7185"/><stop offset="100%" stop-color="#E11D48"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="12" ry="2.4" fill="#072A5E" opacity=".15"/>
      <path d="M6.5 17l9-3 9 3 9-3v15l-9 3-9-3-9 3V17z" fill="url(#gn3d_map_bg)" stroke="#0052CC" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M15.5 14v15M24.5 17v15" stroke="#FFFFFF" stroke-width="1.6" opacity=".75"/>
      <path d="M11 25c4-3 9-2 15-5" stroke="#0052CC" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="2.5 2.5"/>
      <ellipse cx="20" cy="24.2" rx="3.5" ry="1.1" fill="#072A5E" opacity=".2"/>
      <path d="M20 7a6 6 0 00-6 6c0 4.5 6 10.8 6 10.8s6-6.3 6-10.8a6 6 0 00-6-6z" fill="url(#gn3d_map_pin)"/>
      <circle cx="20" cy="13" r="2.3" fill="#FFFFFF"/>
    </svg>`,

    mall: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_mall_bag" x1="9" y1="14" x2="31" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#DBEAFE"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="11" ry="2.4" fill="#072A5E" opacity=".14"/>
      <rect x="13" y="8" width="4.8" height="10" rx="1.6" fill="#F97316"/>
      <rect x="19" y="7" width="5.2" height="11" rx="1.8" fill="#0052CC"/>
      <circle cx="25.5" cy="12" r="3.4" fill="#FACC15"/>
      <path d="M9.5 15h21l-1.8 15.2a2.5 2.5 0 01-2.5 2.2H13.8a2.5 2.5 0 01-2.5-2.2L9.5 15z" fill="url(#gn3d_mall_bag)" stroke="#0052CC" stroke-width="1.5"/>
      <path d="M15.2 15.2v2.4a4.8 4.8 0 009.6 0v-2.4" stroke="#072A5E" stroke-width="2" stroke-linecap="round"/>
      <path d="M13 21.5h14" stroke="#93C5FD" stroke-width="1.3" stroke-linecap="round"/>
    </svg>`,

    goxu: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="gn3d_xu_rim" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#FEF08A"/><stop offset="55%" stop-color="#FACC15"/><stop offset="100%" stop-color="#D97706"/></radialGradient>
        <linearGradient id="gn3d_xu_in" x1="12" y1="11" x2="28" y2="29" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FDE047"/><stop offset="100%" stop-color="#F59E0B"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="10.5" ry="2.4" fill="#78350F" opacity=".16"/>
      <circle cx="20" cy="19.5" r="12.2" fill="url(#gn3d_xu_rim)"/>
      <circle cx="20" cy="19.5" r="9.3" fill="url(#gn3d_xu_in)" stroke="#FEF9C3" stroke-width="1.2"/>
      <text x="20" y="24.5" text-anchor="middle" font-size="14.5" font-weight="900" fill="#78350F" font-family="Plus Jakarta Sans,Inter,sans-serif">G</text>
      <path d="M13 12.5a9 9 0 017-2.8" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>
    </svg>`,

    gift: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_gift_box" x1="8" y1="14" x2="32" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="55%" stop-color="#0052CC"/><stop offset="100%" stop-color="#072A5E"/></linearGradient>
        <linearGradient id="gn3d_gift_rib" x1="14" y1="9" x2="26" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FEF08A"/><stop offset="100%" stop-color="#F59E0B"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="11" ry="2.4" fill="#072A5E" opacity=".15"/>
      <rect x="8.5" y="16" width="23" height="16" rx="3.2" fill="url(#gn3d_gift_box)"/>
      <rect x="7.5" y="13.5" width="25" height="5" rx="2" fill="#2563EB"/>
      <rect x="17.8" y="13.5" width="4.4" height="18.5" fill="url(#gn3d_gift_rib)"/>
      <rect x="8.5" y="22.2" width="23" height="3.8" fill="url(#gn3d_gift_rib)"/>
      <path d="M20 13.5c-3-4-6.5-3.3-6.5-.8s3.8 2.8 6.5.8zm0 0c3-4 6.5-3.3 6.5-.8s-3.8 2.8-6.5.8z" fill="#FACC15" stroke="#D97706" stroke-width=".8"/>
    </svg>`,

    member: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="gn3d_mem_coin" cx="35%" cy="30%" r="65%"><stop offset="0%" stop-color="#FEF08A"/><stop offset="100%" stop-color="#F59E0B"/></radialGradient>
        <linearGradient id="gn3d_mem_arc" x1="8" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#072A5E"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="11" ry="2.4" fill="#072A5E" opacity=".15"/>
      <path d="M8.5 16.5A12 12 0 0128.5 11" stroke="url(#gn3d_mem_arc)" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M28.5 8.5l.6 3.5-3.5.3" stroke="#0052CC" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M31.5 22.5A12 12 0 0111.5 28" stroke="url(#gn3d_mem_arc)" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M11.5 30.5l-.6-3.5 3.5-.3" stroke="#072A5E" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="20" cy="19.5" r="7.2" fill="url(#gn3d_mem_coin)" stroke="#D97706" stroke-width="1.2"/>
      <path d="M20 15l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z" fill="#FFFBEB"/>
    </svg>`,

    hotel: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_htl_bldg" x1="9" y1="7" x2="29" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#DBEAFE"/></linearGradient>
        <linearGradient id="gn3d_htl_side" x1="25" y1="8" x2="32" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#072A5E"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="11.5" ry="2.4" fill="#072A5E" opacity=".15"/>
      <rect x="9" y="8" width="18" height="24" rx="2.5" fill="url(#gn3d_htl_bldg)" stroke="#072A5E" stroke-width="1.4"/>
      <path d="M27 11l4.5 1.8V32h-4.5V11z" fill="url(#gn3d_htl_side)"/>
      <rect x="12.5" y="12" width="3.5" height="3.5" rx=".8" fill="#0052CC"/>
      <rect x="19" y="12" width="3.5" height="3.5" rx=".8" fill="#3B82F6"/>
      <rect x="12.5" y="17.8" width="3.5" height="3.5" rx=".8" fill="#3B82F6"/>
      <rect x="19" y="17.8" width="3.5" height="3.5" rx=".8" fill="#0052CC"/>
      <rect x="15.5" y="25" width="5" height="7" rx="1" fill="#072A5E"/>
      <circle cx="29.3" cy="16" r="1.4" fill="#FACC15"/>
      <circle cx="29.3" cy="20.5" r="1.4" fill="#FACC15"/>
      <circle cx="29.3" cy="25" r="1.4" fill="#FACC15"/>
    </svg>`,

    all: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_all_a" x1="8" y1="8" x2="18" y2="18" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#60A5FA"/><stop offset="100%" stop-color="#0052CC"/></linearGradient>
        <linearGradient id="gn3d_all_b" x1="21" y1="8" x2="31" y2="18" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#072A5E"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="10.5" ry="2.3" fill="#072A5E" opacity=".14"/>
      <rect x="8.5" y="8.5" width="10" height="10" rx="3" fill="url(#gn3d_all_a)"/>
      <rect x="21.5" y="8.5" width="10" height="10" rx="3" fill="url(#gn3d_all_b)"/>
      <rect x="8.5" y="21.5" width="10" height="10" rx="3" fill="url(#gn3d_all_b)"/>
      <rect x="21.5" y="21.5" width="10" height="10" rx="3" fill="url(#gn3d_all_a)"/>
      <path d="M11 11.2h5M24 11.2h5" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity=".6"/>
    </svg>`,

    challenges: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gn3d_ch_cup" x1="12" y1="8" x2="28" y2="25" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FEF08A"/><stop offset="55%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#B45309"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="10" ry="2.3" fill="#072A5E" opacity=".15"/>
      <path d="M12.5 10.5H8.5a3.5 3.5 0 003.5 4.8h.8M27.5 10.5h4a3.5 3.5 0 01-3.5 4.8h-.8" stroke="#D97706" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M12.5 8.5h15v8.2a7.5 7.5 0 01-15 0V8.5z" fill="url(#gn3d_ch_cup)"/>
      <rect x="18" y="23.5" width="4" height="5" fill="#B45309"/>
      <rect x="13" y="28.2" width="14" height="3.8" rx="1.6" fill="#0052CC"/>
      <path d="M16 12v4" stroke="#FFFBEB" stroke-width="1.7" stroke-linecap="round" opacity=".8"/>
    </svg>`
  };

  // Column-major order matching the Grab 2-row swipeable layout (without Insurance)
  const QUICK_SERVICES = [
    { id: 'food', label: 'Đồ ăn' },
    { id: 'bike', label: 'Xe máy' },
    { id: 'car', label: 'Ô tô' },
    { id: 'express', label: 'Giao hàng' },
    { id: 'mart', label: 'Đi chợ' },
    { id: 'dineout', label: 'Đi Ăn Nhà Hàng' },
    { id: 'schedule', label: 'Đặt xe trước' },
    { id: 'map', label: 'Bản đồ' },
    { id: 'mall', label: 'Mall' },
    { id: 'goxu', label: 'GoXu' },
    { id: 'gift', label: 'Quà tặng' },
    { id: 'member', label: 'Gói Hội Viên' },
    { id: 'hotel', label: 'Khách sạn' },
    { id: 'all', label: 'Tất cả' }
  ];

  // Insurance removed cleanly from All-Services bottom sheet
  const SHEET_SUGGESTED = [
    { id: 'challenges', label: 'Thử thách' },
    { id: 'goxu', label: 'GoXu' }
  ];

  const SHEET_OTHERS = QUICK_SERVICES.filter((s) => s.id !== 'all');

  // ---------- 3. Render Quick Grid & Smooth Dots ----------
  function renderGrabQuick() {
    const quickEl = document.getElementById('quick');
    if (!quickEl) return;
    quickEl.dataset.gnGrabQuick = '1';
    quickEl.classList.add('gnQuickTrack');
    quickEl.innerHTML = QUICK_SERVICES.map(
      (s) => `
      <button type="button" class="qk" data-service="${esc(s.id)}" ${s.id === 'express' ? 'data-act="express" data-gx-express="1"' : ''} aria-label="${esc(s.label)}">
        <span class="qIcon">${ICONS[s.id] || ''}</span>
        <span class="qLbl">${esc(s.label)}</span>
      </button>`
    ).join('');
    updateQuickDots();
  }

  let dotRaf = 0;
  function updateQuickDots() {
    if (dotRaf) return;
    dotRaf = requestAnimationFrame(() => {
      dotRaf = 0;
      const track = document.getElementById('quick');
      const dots = document.querySelectorAll('#gnQuickDots .gnQuickDot');
      if (!track || !dots.length) return;
      const maxScroll = Math.max(1, track.scrollWidth - track.clientWidth);
      const ratio = track.scrollLeft / maxScroll;
      const activeIdx = ratio > 0.38 ? 1 : 0;
      dots.forEach((d, idx) => d.classList.toggle('active', idx === activeIdx));
    });
  }

  function bindQuickCarousel() {
    const track = document.getElementById('quick');
    if (!track || track.dataset.gnSwipeBound === '1') return;
    track.dataset.gnSwipeBound = '1';

    track.addEventListener('scroll', updateQuickDots, { passive: true });
    window.addEventListener('resize', updateQuickDots);

    document.querySelectorAll('#gnQuickDots .gnQuickDot').forEach((dot) => {
      dot.addEventListener('click', () => {
        const page = Number(dot.dataset.qpage || 0);
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        track.scrollTo({ left: page === 0 ? 0 : maxScroll, behavior: 'smooth' });
      });
    });

    const prevBtn = document.getElementById('gnQuickPrev');
    const nextBtn = document.getElementById('gnQuickNext');
    if (prevBtn) prevBtn.addEventListener('click', () => track.scrollTo({ left: 0, behavior: 'smooth' }));
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        track.scrollTo({ left: maxScroll, behavior: 'smooth' });
      });
    }
  }

  function openAllServicesSheet() {
    const wrap = document.getElementById('gnAllSheetWrap');
    const body = document.getElementById('gnAllSheetBody');
    if (!wrap || !body) return;

    const itemHtml = (s) => `
      <button type="button" class="gnSheetItem" data-service="${esc(s.id)}">
        <span class="qIcon">${ICONS[s.id] || ''}</span>
        <span>${esc(s.label)}</span>
      </button>`;

    body.innerHTML = `
      <h3 class="gnSheetGroupTitle">Gợi ý cho bạn</h3>
      <div class="gnSheetGrid">${SHEET_SUGGESTED.map(itemHtml).join('')}</div>
      <h3 class="gnSheetGroupTitle" style="margin-top:22px;">Dịch vụ khác</h3>
      <div class="gnSheetGrid">${SHEET_OTHERS.map(itemHtml).join('')}</div>
      <div style="margin-top:22px;padding-top:14px;border-top:1px solid #e2e8f0;display:flex;gap:10px;flex-wrap:wrap;">
        <a href="driver.html" class="gnBtnSoft" style="flex:1;min-width:140px;text-decoration:none;">Trở thành Tài xế</a>
        <a href="partner.html" class="gnBtnSoft" style="flex:1;min-width:140px;text-decoration:none;">Mở quán đối tác</a>
      </div>
    `;
    wrap.hidden = false;
    requestAnimationFrame(() => wrap.classList.add('on'));
  }

  function closeAllServicesSheet() {
    const wrap = document.getElementById('gnAllSheetWrap');
    if (!wrap || wrap.hidden) return;
    wrap.classList.remove('on');
    setTimeout(() => {
      if (!wrap.classList.contains('on')) wrap.hidden = true;
    }, 200);
  }

  // ---------- 4. Sync Header, Payment Card, Notify Strip & Cart/Message Badges ----------
  function getChatRooms() {
    return window.GoNowRealtimeChat ? window.GoNowRealtimeChat.listRooms() : [];
  }

  function countUnreadRooms() {
    const rooms = getChatRooms();
    return rooms.reduce((sum, r) => {
      const seenAt = Number((appState.readRooms && appState.readRooms[r.roomId]) || 0);
      const isUnread =
        r.lastSenderRole &&
        r.lastSenderRole !== 'customer' &&
        Number(r.updatedAt || 0) > seenAt;
      return sum + (isUnread ? 1 : 0);
    }, 0);
  }

  function syncHeaderAndBadges() {
    const xuEl = document.getElementById('gnXuTopVal');
    if (xuEl) xuEl.textContent = String(appState.goxu || 0);

    const payLabel = document.getElementById('gnPayQuickLabel');
    if (payLabel) {
      const defCard = appState.cards.find((c) => c.isDefault) || appState.cards[0];
      payLabel.textContent = defCard
        ? `${defCard.brand} •••• ${defCard.last4}`
        : `Add a card · Ví ${money(appState.walletBalance)}`;
    }

    const notifyStrip = document.getElementById('gnNotifyStrip');
    if (notifyStrip) {
      notifyStrip.hidden = Boolean(appState.notifyEnabled || appState.notifyDismissed);
    }

    const unreadTotal = countUnreadRooms();
    const badgeEl = document.getElementById('gnMsgBadge');
    if (badgeEl) badgeEl.textContent = unreadTotal > 0 ? String(unreadTotal) : '';

    const locMain = document.getElementById('locText');
    const locSub = document.getElementById('locTextSub');
    if (locMain && locSub) locSub.textContent = locMain.textContent;

    const cartCount = document.getElementById('badge')?.textContent || '0';
    const mobC = document.getElementById('gnMobileCartCount');
    const svcC = document.getElementById('gnSvcCartCount');
    if (mobC) mobC.textContent = cartCount;
    if (svcC) svcC.textContent = cartCount;
  }

  // ---------- 5. Interactive Tabs: Thanh toán (#payment) & Real-Time Tin nhắn (#messages) ----------
  function renderPaymentTab() {
    const el = document.getElementById('payment');
    if (!el) return;

    const cardsHtml = appState.cards.length
      ? appState.cards
          .map(
            (c) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px;border:1px solid ${c.isDefault ? '#0052cc' : '#e2e8f0'};border-radius:14px;background:${c.isDefault ? '#ebf3ff' : '#fff'};margin-bottom:8px;">
            <div>
              <div style="font-size:14px;font-weight:800;color:#0f172a">${esc(c.brand)} •••• ${esc(c.last4)}</div>
              <div style="font-size:12px;color:#64748b">${esc(c.holder)} · Hết hạn ${esc(c.exp)}${c.isDefault ? ' · Mặc định' : ''}</div>
            </div>
            <div style="display:flex;gap:6px;">
              ${!c.isDefault ? `<button type="button" class="gnBtnSoft" style="min-height:36px;padding:0 10px;font-size:12px" data-pay-act="defaultCard" data-id="${esc(c.id)}">Chọn mặc định</button>` : ''}
              <button type="button" class="gnBtnSoft" style="min-height:36px;padding:0 10px;font-size:12px;color:#dc2626" data-pay-act="delCard" data-id="${esc(c.id)}">Xóa</button>
            </div>
          </div>`
          )
          .join('')
      : `<div style="padding:14px;border:1px dashed #cbd5e1;border-radius:14px;text-align:center;color:#64748b;font-size:13px;margin-bottom:10px;">Chưa liên kết thẻ ngân hàng. Thêm thẻ ngay để thanh toán 1 chạm.</div>`;

    const txHtml = appState.transactions
      .slice(0, 10)
      .map(
        (t) => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f1f5f9;">
        <div>
          <div style="font-size:13.5px;font-weight:700;color:#0f172a">${esc(t.title)}</div>
          <div style="font-size:11.5px;color:#64748b">${esc(t.time)}</div>
        </div>
        <b style="font-size:13.5px;font-variant-numeric:tabular-nums;color:${t.type === 'in' ? '#0052cc' : '#0f172a'}">${t.type === 'in' ? '+' : '−'}${money(t.amount)}</b>
      </div>`
      )
      .join('');

    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
        <h2 style="margin:0;font-size:22px;font-weight:800;color:#0f172a;">Thanh toán GoPay</h2>
        <button type="button" class="gnBtnSoft" style="min-height:38px;" data-pay-act="openGoxu">${appState.goxu} GoXu ›</button>
      </div>

      <div class="gnPayHero">
        <div style="font-size:12.5px;color:#bfdbfe;font-weight:600;">Số dư ví GoPay</div>
        <div class="gnPayBal">${money(appState.walletBalance)}</div>
        <div class="gnBtnRow">
          <button type="button" class="gnBtnSoft" style="border:0;color:#0052cc;" data-pay-act="topup">+ Nạp tiền VietQR</button>
          <button type="button" class="gnBtnSoft" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.28);color:#fff;" data-pay-act="scan">Quét QR thanh toán</button>
          <button type="button" class="gnBtnSoft" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.28);color:#fff;" data-pay-act="showAddCard">+ Thêm thẻ mới</button>
        </div>
      </div>

      <div class="gnSecCard">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <h3 style="margin:0;font-size:16px;font-weight:800;">Thẻ đã liên kết</h3>
          <button type="button" class="gnBtnSoft" style="min-height:36px;padding:0 12px;font-size:12.5px" data-pay-act="showAddCard">+ Add a card</button>
        </div>
        ${cardsHtml}
      </div>

      <div class="gnSecCard">
        <h3 style="margin:0 0 8px;font-size:16px;font-weight:800;">Lịch sử giao dịch gần đây</h3>
        ${txHtml || '<p style="color:#64748b;font-size:13px;">Chưa có giao dịch.</p>'}
      </div>
    `;
  }

  let msgFilter = 'all';
  let activeRoomId = null;

  function roleBadgeLabel(role) {
    if (role === 'driver') return 'Tài xế';
    if (role === 'partner') return 'Quán ăn';
    if (role === 'system') return 'GoNow';
    return 'Khách hàng';
  }

  function getCustomerDisplayName() {
    try {
      const u = JSON.parse(localStorage.getItem('gonow_user') || 'null');
      if (u && (u.name || u.email)) return String(u.name || u.email.split('@')[0]);
    } catch {
      // ignore
    }
    return 'Bạn (Khách hàng)';
  }

  function markRoomRead(roomId) {
    if (!roomId) return;
    if (!appState.readRooms) appState.readRooms = {};
    appState.readRooms[roomId] = Date.now();
    saveState();
  }

  function renderMessagesTab() {
    const el = document.getElementById('messages');
    if (!el) return;

    const chatApi = window.GoNowRealtimeChat;
    const rooms = getChatRooms();

    if (activeRoomId) {
      const room = rooms.find((r) => r.roomId === activeRoomId);
      if (room && chatApi) {
        chatApi.watchRoom(room.roomId);
        markRoomRead(room.roomId);
        const msgs = chatApi.getMessages(room.roomId);
        const quickReplies = [
          'Tôi đang ra ngay',
          'Bác tài chờ em 2 phút nhé',
          'Giao tại sảnh giúp mình',
          'Nhờ quán bỏ riêng nước chấm ạ'
        ];

        el.innerHTML = `
          <div class="gnSecCard" style="padding:0;overflow:hidden;">
            <div style="padding:12px 14px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;gap:10px;background:#f8fafc;">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                <button type="button" class="gnBtnSoft" style="min-height:36px;padding:0 12px;flex:none;" data-msg-back="1">← Quay lại</button>
                <div style="min-width:0;">
                  <div style="font-size:14.5px;font-weight:800;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(room.title)}</div>
                  <div style="font-size:11.5px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(room.subtitle || 'Kết nối trực tiếp qua GoNow Chat')}</div>
                </div>
              </div>
              <button type="button" class="gnBtnSoft" id="gnShareLocChatBtn" style="min-height:36px;padding:0 10px;font-size:12px;color:#0052cc;flex:none;" title="Gửi vị trí hiện tại">📍 Vị trí</button>
            </div>
            <div id="gnChatScroll" style="padding:14px;min-height:280px;max-height:50vh;overflow-y:auto;display:flex;flex-direction:column;gap:10px;background:#f8fafc;">
              ${
                msgs.length
                  ? msgs
                      .map((m) => {
                        const isMe = m.senderRole === 'customer';
                        const senderTag = !isMe ? `<div style="font-size:10.5px;font-weight:800;color:${m.senderRole === 'driver' ? '#0052cc' : m.senderRole === 'partner' ? '#d97706' : '#475569'};margin-bottom:3px;">${esc(roleBadgeLabel(m.senderRole))} · ${esc(m.senderName || '')}</div>` : '';
                        return `
                          <div style="align-self:${isMe ? 'flex-end' : 'flex-start'};max-width:84%;padding:10px 13px;border-radius:16px;background:${isMe ? '#0052cc' : '#ffffff'};color:${isMe ? '#fff' : '#0f172a'};border:${isMe ? '0' : '1px solid #e2e8f0'};font-size:13.5px;line-height:1.45;box-shadow:0 2px 6px rgba(15,23,42,.04);">
                            ${senderTag}
                            <div>${esc(m.text)}</div>
                            <div style="font-size:10.5px;opacity:0.75;margin-top:4px;text-align:right">${esc(m.time || '')}</div>
                          </div>`;
                      })
                      .join('')
                  : `<div style="margin:auto;text-align:center;color:#64748b;font-size:13px;padding:24px;">Chưa có tin nhắn nào. Hãy nhắn cho tài xế hoặc quán để trao đổi trực tiếp!</div>`
              }
            </div>
            <div class="gnQuickReplyBar">
              ${quickReplies
                .map((txt) => `<button type="button" class="gnQuickReplyBtn" data-quick-reply="${esc(txt)}">${esc(txt)}</button>`)
                .join('')}
            </div>
            <form id="gnMsgForm" style="display:flex;gap:8px;padding:10px 12px;border-top:1px solid #e2e8f0;background:#fff;">
              <input id="gnMsgInput" type="text" placeholder="Nhập tin nhắn gửi tài xế / quán..." style="flex:1;min-height:42px;padding:0 12px;border:1px solid #cbd5e1;border-radius:12px;font:inherit;" autocomplete="off">
              <button type="submit" class="gnBtnPrimary" style="min-height:42px;">Gửi</button>
            </form>
          </div>`;

        const scrollEl = document.getElementById('gnChatScroll');
        if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;

        const sendTxt = (text) => {
          chatApi.sendMessage(room.roomId, {
            senderRole: 'customer',
            senderName: getCustomerDisplayName(),
            text,
            roomTitle: room.title,
            roomSubtitle: room.subtitle
          });
        };

        document.getElementById('gnMsgForm')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const inp = document.getElementById('gnMsgInput');
          const txt = inp?.value.trim();
          if (!txt) return;
          inp.value = '';
          sendTxt(txt);
        });

        document.querySelectorAll('[data-quick-reply]').forEach((btn) => {
          btn.addEventListener('click', () => sendTxt(btn.dataset.quickReply));
        });

        document.getElementById('gnShareLocChatBtn')?.addEventListener('click', () => {
          const fallbackLoc = document.getElementById('locText')?.textContent || 'Quận 1, TP.HCM';
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                const lat = pos.coords.latitude.toFixed(5);
                const lng = pos.coords.longitude.toFixed(5);
                chatApi.sendMessage(room.roomId, {
                  senderRole: 'customer',
                  senderName: getCustomerDisplayName(),
                  text: `📍 Vị trí hiện tại của mình (${fallbackLoc}): https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`,
                  roomTitle: room.title,
                  roomSubtitle: room.subtitle
                });
              },
              () => {
                sendTxt(`📍 Mình đang ở khu vực: ${fallbackLoc}`);
              },
              { timeout: 3500 }
            );
          } else {
            sendTxt(`📍 Mình đang ở khu vực: ${fallbackLoc}`);
          }
        });
        return;
      }
      activeRoomId = null;
    }

    const visible = rooms.filter((r) => msgFilter === 'all' || r.type === msgFilter);
    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;">
        <div>
          <h2 style="margin:0;font-size:22px;font-weight:800;color:#0f172a;">Tin nhắn trực tiếp</h2>
          <p style="margin:2px 0 0;font-size:12.5px;color:#64748b;">Kết nối thời gian thực giữa Khách hàng, Tài xế và Quán ăn</p>
        </div>
        <button type="button" class="gnBtnSoft" style="min-height:36px;padding:0 12px;font-size:12px;" data-msg-readall="1">Đọc tất cả</button>
      </div>
      <div class="gnChipRow">
        <button type="button" class="gnChipBtn ${msgFilter === 'all' ? 'active' : ''}" data-msg-filter="all">Tất cả (${rooms.length})</button>
        <button type="button" class="gnChipBtn ${msgFilter === 'chat' ? 'active' : ''}" data-msg-filter="chat">Tài xế & Quán</button>
        <button type="button" class="gnChipBtn ${msgFilter === 'promo' ? 'active' : ''}" data-msg-filter="promo">Ưu đãi</button>
      </div>
      <div class="gnMsgThreadList">
        ${
          visible.length
            ? visible
                .map((r) => {
                  const seenAt = Number((appState.readRooms && appState.readRooms[r.roomId]) || 0);
                  const unread =
                    r.lastSenderRole &&
                    r.lastSenderRole !== 'customer' &&
                    Number(r.updatedAt || 0) > seenAt;
                  const tStr = r.updatedAt
                    ? new Date(r.updatedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                    : '';
                  return `
                  <button type="button" class="gnMsgThreadBtn" data-msg-open="${esc(r.roomId)}">
                    <span style="width:44px;height:44px;border-radius:999px;background:${r.type === 'promo' ? '#fef3c7' : '#ebf3ff'};color:${r.type === 'promo' ? '#d97706' : '#0052cc'};display:grid;place-items:center;font-weight:800;flex:none;">${esc((r.title || 'G').charAt(0))}</span>
                    <span style="flex:1;min-width:0;">
                      <span style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
                        <strong style="font-size:14.5px;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(r.title)}</strong>
                        <small style="font-size:11.5px;color:#64748b;flex:none;">${esc(tStr)}</small>
                      </span>
                      <span style="display:block;font-size:11.5px;color:#0052cc;font-weight:600;margin-top:1px;">${esc(r.subtitle || '')}</span>
                      <span style="display:block;font-size:12.5px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">${esc(r.lastMessage || '')}</span>
                    </span>
                    ${unread ? `<span style="width:10px;height:10px;border-radius:999px;background:#e11d48;flex:none;"></span>` : ''}
                  </button>`;
                })
                .join('')
            : `<div class="gnSecCard" style="text-align:center;color:#64748b;font-size:13.5px;">Chưa có cuộc trò chuyện nào trong mục này. Đặt món hoặc đặt xe để nhắn tin với tài xế & quán ngay!</div>`
        }
      </div>`;
  }

  // ---------- 6. Grab-Style Interior Service Views (GoNow Blue) ----------
  const svcOverlay = () => document.getElementById('gnSvcOverlay');
  const svcTitle = () => document.getElementById('gnSvcTitle');
  const svcBody = () => document.getElementById('gnSvcBody');

  function openServiceOverlay(title, html) {
    const ov = svcOverlay();
    if (!ov) return;
    ov.classList.remove('gnSvcOverlay--hub');
    svcTitle().textContent = title;
    svcBody().innerHTML = html;
    ov.hidden = false;
    syncHeaderAndBadges();
  }

  function closeServiceOverlay() {
    const ov = svcOverlay();
    if (!ov) return;
    ov.hidden = true;
    ov.classList.remove('gnSvcOverlay--hub');
    svcBody().innerHTML = '';
  }

  // ---- Service Data ----
  const MART_ITEMS = [
    { id: 'm1', cat: 'Rau củ & Trái cây', name: 'Táo Envy New Zealand (1kg)', price: 98000, oldPrice: 118000, badge: '-17%', unit: 'Túi 1kg · Tươi mát', tone: '#fef3c7', sym: '🍎' },
    { id: 'm2', cat: 'Rau củ & Trái cây', name: 'Cải ngọt Đà Lạt VietGAP (500g)', price: 22000, oldPrice: 28000, badge: 'VietGAP', unit: 'Gói 500g · Thu hoạch sáng nay', tone: '#dcfce7', sym: '🥬' },
    { id: 'm3', cat: 'Thịt cá tươi', name: 'Ba rọi heo sạch MeatDeli (400g)', price: 79000, oldPrice: 92000, badge: '-14%', unit: 'Khay 400g · Chuẩn mát 0-4°C', tone: '#ffe4e6', sym: '🥩' },
    { id: 'm4', cat: 'Thịt cá tươi', name: 'Phi lê cá hồi Na Uy (250g)', price: 145000, oldPrice: 170000, badge: 'Bán chạy', unit: 'Khay 250g · Sashimi grade', tone: '#ffedd5', sym: '🐟' },
    { id: 'm5', cat: 'Sữa & Đồ uống', name: 'Sữa tươi Vinamilk 100% Lốc 4 hộp', price: 32000, oldPrice: 36000, badge: 'Tiết kiệm', unit: 'Lốc 4x180ml', tone: '#dbeafe', sym: '🥛' },
    { id: 'm6', cat: 'Gia vị & Đồ khô', name: 'Gạo ST25 Ông Cua Chính Hãng (5kg)', price: 185000, oldPrice: 210000, badge: '-12%', unit: 'Bao 5kg · Hạt dài thơm dẻo', tone: '#f1f5f9', sym: '🌾' }
  ];

  const MALL_ITEMS = [
    { id: 'ml1', cat: 'Công nghệ', name: 'Tai nghe Bluetooth SoundBuds Pro', price: 490000, oldPrice: 650000, badge: 'Chính hãng', shop: 'GoMall Official Audio', sym: '🎧', tone: '#dbeafe' },
    { id: 'ml2', cat: 'Làm đẹp', name: 'Kem chống nắng La Roche-Posay 50ml', price: 395000, oldPrice: 485000, badge: '-18%', shop: 'Beauty Mall Flagship', sym: '🧴', tone: '#fef3c7' },
    { id: 'ml3', cat: 'Gia dụng', name: 'Bình giữ nhiệt LocknLock 600ml', price: 289000, oldPrice: 380000, badge: 'Mall Deal', shop: 'LocknLock Official', sym: '🥤', tone: '#e0f2fe' },
    { id: 'ml4', cat: 'Thời trang', name: 'Balo Laptop Chống Nước 15.6"', price: 340000, oldPrice: 420000, badge: '-19%', shop: 'Urban Carry Mall', sym: '🎒', tone: '#f1f5f9' }
  ];

  const DINEOUT_PLACES = [
    { id: 'd1', name: 'Haidilao Hot Pot · Bitexco Q.1', cuisine: 'Lẩu Tứ Xuyên', area: 'Quận 1', rating: '4.9', reviews: '2.4k', discount: 'Giảm 20% hóa đơn', addr: 'Tầng 2, Bitexco Tower, Quận 1' },
    { id: 'd2', name: 'Pizza 4P’s · Hai Bà Trưng', cuisine: 'Ý · Nhật', area: 'Quận 3', rating: '4.9', reviews: '3.1k', discount: 'Tặng tráng miệng', addr: '151B Hai Bà Trưng, Quận 3' },
    { id: 'd3', name: 'Gogi House · Phan Xích Long', cuisine: 'Nướng Hàn Quốc', area: 'Phú Nhuận', rating: '4.7', reviews: '1.8k', discount: 'Giảm 15% nhóm 4+', addr: '189 Phan Xích Long, Phú Nhuận' },
    { id: 'd4', name: 'Cơm Niêu Sài Gòn · Hồ Xuân Hương', cuisine: 'Ẩm thực Việt', area: 'Quận 3', rating: '4.8', reviews: '1.5k', discount: 'Ưu đãi bàn VIP -10%', addr: '59 Hồ Xuân Hương, Quận 3' }
  ];

  const HOTELS = [
    { id: 'h1', name: 'Fusion Suites Saigon', cityName: 'TP.HCM', city: 'TP.HCM · Quận 1', price: 1450000, oldPrice: 1850000, rating: '4.8', tags: ['Wi-Fi miễn phí', 'Ăn sáng', 'Hủy miễn phí'] },
    { id: 'h2', name: 'Terracotta Hotel & Resort', cityName: 'Đà Lạt', city: 'Đà Lạt · Hồ Tuyền Lâm', price: 1290000, oldPrice: 1620000, rating: '4.7', tags: ['View rừng thông', 'Ăn sáng', 'Hồ bơi ấm'] },
    { id: 'h3', name: 'Salinda Resort Phú Quốc', cityName: 'Phú Quốc', city: 'Phú Quốc · Bãi Dài', price: 2350000, oldPrice: 2900000, rating: '4.9', tags: ['Bãi biển riêng', 'Đưa đón sân bay', 'Spa'] },
    { id: 'h4', name: 'À La Carte Đà Nẵng Beach', cityName: 'Đà Nẵng', city: 'Đà Nẵng · Mỹ Khê', price: 1580000, oldPrice: 1950000, rating: '4.8', tags: ['Hồ bơi vô cực', 'Gần biển', 'Ăn sáng'] }
  ];

  const MAP_POIS = [
    { name: 'Chợ Bến Thành (Bến xe buýt trung tâm)', cat: 'Trạm xe', lat: 10.7725, lng: 106.6980, addr: 'Lê Lợi, P. Bến Thành, Quận 1' },
    { name: 'Ga Metro Bến Thành', cat: 'Trạm xe', lat: 10.7712, lng: 106.6985, addr: 'Công trường Quách Thị Trang, Q.1' },
    { name: 'Phố đi bộ Nguyễn Huệ', cat: 'Nổi bật', lat: 10.7740, lng: 106.7037, addr: 'Nguyễn Huệ, P. Bến Nghé, Quận 1' },
    { name: 'Landmark 81 Vinhomes', cat: 'Nổi bật', lat: 10.7949, lng: 106.7218, addr: '720A Điện Biên Phủ, Bình Thạnh' },
    { name: 'Phúc Long Flagship Ngô Đức Kế', cat: 'Quán ăn', lat: 10.7748, lng: 106.7042, addr: '42 Ngô Đức Kế, Quận 1' },
    { name: 'Hồ Con Rùa Quận 3', cat: 'Nổi bật', lat: 10.7826, lng: 106.6959, addr: 'Công trường Quốc Tế, Quận 3' }
  ];

  // ---- 6A. GoMart & GoMall (Grab-Style Search, Banner, Category Chips, Product Cards) ----
  let martBag = {};
  let martCat = 'Tất cả';
  let martQuery = '';
  let mallBag = {};
  let mallCat = 'Tất cả';
  let mallQuery = '';

  function buildCatalogCardsHtml(kind) {
    const isMart = kind === 'mart';
    const items = isMart ? MART_ITEMS : MALL_ITEMS;
    const bag = isMart ? martBag : mallBag;
    const activeCat = isMart ? martCat : mallCat;
    const q = (isMart ? martQuery : mallQuery).trim().toLowerCase();

    const filtered = items.filter((x) => {
      const hitCat = activeCat === 'Tất cả' || x.cat === activeCat;
      const hitQ = !q || x.name.toLowerCase().includes(q) || x.cat.toLowerCase().includes(q);
      return hitCat && hitQ;
    });

    if (!filtered.length) {
      return `<div class="gnSecCard" style="grid-column:1/-1;text-align:center;color:#64748b;">Không tìm thấy sản phẩm phù hợp với “${esc(q)}”.</div>`;
    }

    return filtered
      .map((it) => {
        const qty = bag[it.id] || 0;
        return `
        <div class="gnSecCard" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
          <div style="display:flex;gap:12px;align-items:flex-start;">
            <div class="gnProdThumb" style="background:${it.tone || '#ebf3ff'};">
              <span style="font-size:26px;" aria-hidden="true">${it.sym || '🛒'}</span>
            </div>
            <div style="flex:1;min-width:0;">
              ${it.badge ? `<span class="gnProdDiscountTag">${esc(it.badge)}</span>` : ''}
              <div style="font-size:14px;font-weight:800;color:#0f172a;margin-top:4px;line-height:1.3;">${esc(it.name)}</div>
              <div style="font-size:12px;color:#64748b;margin-top:2px;">${esc(it.unit || it.shop || '')}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:6px;border-top:1px solid #f1f5f9;">
            <div>
              <b style="font-size:15px;font-variant-numeric:tabular-nums;color:#0052cc;">${money(it.price)}</b>
              ${it.oldPrice ? `<s style="font-size:12px;color:#94a3b8;margin-left:5px;">${money(it.oldPrice)}</s>` : ''}
            </div>
            ${
              qty > 0
                ? `<div style="display:flex;align-items:center;gap:6px;">
                    <button type="button" class="gnBtnSoft" style="min-height:34px;padding:0 10px;" data-bag-kind="${kind}" data-bag-op="-1" data-id="${esc(it.id)}">−</button>
                    <b style="min-width:18px;text-align:center;">${qty}</b>
                    <button type="button" class="gnBtnPrimary" style="min-height:34px;padding:0 10px;" data-bag-kind="${kind}" data-bag-op="1" data-id="${esc(it.id)}">+</button>
                  </div>`
                : `<button type="button" class="gnBtnPrimary" style="min-height:36px;padding:0 12px;font-size:12.5px;" data-bag-kind="${kind}" data-bag-op="1" data-id="${esc(it.id)}">+ Thêm</button>`
            }
          </div>
        </div>`;
      })
      .join('');
  }

  function buildCatalogFooterHtml(kind) {
    const isMart = kind === 'mart';
    const items = isMart ? MART_ITEMS : MALL_ITEMS;
    const bag = isMart ? martBag : mallBag;
    const bagEntries = Object.entries(bag).filter(([, qty]) => qty > 0);
    const bagTotal = bagEntries.reduce((s, [id, q]) => {
      const it = items.find((x) => x.id === id);
      return s + (it ? it.price * q : 0);
    }, 0);
    if (bagTotal <= 0) return '';
    return `
      <div class="gnSecCard" style="position:sticky;bottom:0;margin-top:14px;background:#072a5e;color:#fff;border:0;display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <div>
          <div style="font-size:12px;color:#bfdbfe;">${bagEntries.reduce((s, [, q]) => s + q, 0)} sản phẩm · Giao nhanh 30p</div>
          <div style="font-size:17px;font-weight:800;font-variant-numeric:tabular-nums;">${money(bagTotal)}</div>
        </div>
        <button type="button" class="gnBtnSoft" style="border:0;color:#0052cc;" data-bag-checkout="${kind}">Đặt đơn ngay (+15 GoXu)</button>
      </div>`;
  }

  function refreshCatalogContent(kind) {
    const grid = document.getElementById('gnCatalogGrid');
    const foot = document.getElementById('gnCatalogFooter');
    if (grid) grid.innerHTML = buildCatalogCardsHtml(kind);
    if (foot) foot.innerHTML = buildCatalogFooterHtml(kind);
  }

  function openCatalogView(kind) {
    const isMart = kind === 'mart';
    const items = isMart ? MART_ITEMS : MALL_ITEMS;
    const activeCat = isMart ? martCat : mallCat;
    const qVal = isMart ? martQuery : mallQuery;
    const cats = ['Tất cả', ...new Set(items.map((x) => x.cat))];

    openServiceOverlay(
      isMart ? 'GoMart — Đi chợ siêu tốc' : 'GoNow Mall — Hàng chính hãng',
      `
      <div class="gnGrabBanner">
        <div>
          <small>${isMart ? 'SIÊU THỊ GOMART 24H' : 'MALL CHÍNH HÃNG'}</small>
          <h3>${isMart ? 'Rau thịt tươi giao tận bếp trong 30 phút' : 'Cam kết chính hãng 100% · Freeship toàn thành'}</h3>
        </div>
        <span style="font-size:28px;" aria-hidden="true">${isMart ? '🧺' : '🛍️'}</span>
      </div>

      <div class="gnSvcSearchBar">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
        <input id="gnCatalogSearchIn" type="search" value="${esc(qVal)}" placeholder="${isMart ? 'Tìm rau củ, thịt cá, sữa, gạo...' : 'Tìm tai nghe, mỹ phẩm, gia dụng...'}" autocomplete="off">
      </div>

      <div class="gnChipRow">
        ${cats
          .map(
            (c) => `<button type="button" class="gnChipBtn ${c === activeCat ? 'active' : ''}" data-cat-kind="${kind}" data-cat-val="${esc(c)}">${esc(c)}</button>`
          )
          .join('')}
      </div>

      <div class="gnSvcGrid" id="gnCatalogGrid">${buildCatalogCardsHtml(kind)}</div>
      <div id="gnCatalogFooter">${buildCatalogFooterHtml(kind)}</div>`
    );

    document.getElementById('gnCatalogSearchIn')?.addEventListener('input', (ev) => {
      if (isMart) martQuery = ev.target.value;
      else mallQuery = ev.target.value;
      refreshCatalogContent(kind);
    });
  }

  // ---- 6B. Đi Ăn Nhà Hàng (Grab DineOut Style: Search, Area Chips, Slot Picker, Saved Bookings) ----
  let dineArea = 'Tất cả';
  let dineQuery = '';

  function buildDineGridHtml() {
    const q = dineQuery.trim().toLowerCase();
    const list = DINEOUT_PLACES.filter((p) => {
      const hitArea = dineArea === 'Tất cả' || p.area === dineArea;
      const hitQ = !q || p.name.toLowerCase().includes(q) || p.cuisine.toLowerCase().includes(q) || p.area.toLowerCase().includes(q);
      return hitArea && hitQ;
    });
    if (!list.length) {
      return `<div class="gnSecCard" style="grid-column:1/-1;text-align:center;color:#64748b;">Không tìm thấy nhà hàng phù hợp.</div>`;
    }
    return list
      .map(
        (p) => `
        <div class="gnSecCard" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span class="gnProdDiscountTag">${esc(p.discount)}</span>
              <span style="font-size:12px;font-weight:800;color:#0f172a;">★ ${esc(p.rating)} <small style="color:#64748b;font-weight:500;">(${esc(p.reviews)})</small></span>
            </div>
            <div style="font-size:15px;font-weight:800;color:#0f172a;margin-top:6px;">${esc(p.name)}</div>
            <div style="font-size:12px;color:#0052cc;font-weight:700;margin-top:2px;">${esc(p.cuisine)} · ${esc(p.area)}</div>
            <div style="font-size:12px;color:#64748b;margin-top:2px;">${esc(p.addr)}</div>
          </div>
          <button type="button" class="gnBtnPrimary" data-book-dine="${esc(p.id)}">Đặt bàn & Nhận ưu đãi</button>
        </div>`
      )
      .join('');
  }

  function openDineOutView() {
    const areas = ['Tất cả', ...new Set(DINEOUT_PLACES.map((p) => p.area))];
    const savedHtml = appState.dineBookings?.length
      ? `<div class="gnSecCard" style="margin-top:14px;">
          <h3 style="margin:0 0 8px;font-size:15px;font-weight:800;">Bàn đã giữ của bạn</h3>
          ${appState.dineBookings
            .slice(0, 5)
            .map(
              (b) => `<div style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px;">
                <div><b>${esc(b.name)}</b><div style="color:#64748b;font-size:12px;">${esc(b.time)} · ${b.guests} khách</div></div>
                <b style="color:#0052cc;">${esc(b.code)}</b>
              </div>`
            )
            .join('')}
        </div>`
      : '';

    openServiceOverlay(
      'Đi Ăn Nhà Hàng — Đặt bàn Grab DineOut',
      `
      <div class="gnGrabBanner">
        <div>
          <small>DINEOUT · ƯU ĐÃI ĐẶT BÀN</small>
          <h3>Đặt bàn trước giảm tới 20% tại các nhà hàng nổi bật</h3>
        </div>
        <span style="font-size:28px;" aria-hidden="true">🍽️</span>
      </div>

      <div class="gnSvcSearchBar">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
        <input id="gnDineSearchIn" type="search" value="${esc(dineQuery)}" placeholder="Tìm nhà hàng, lẩu, nướng, pizza..." autocomplete="off">
      </div>

      <div class="gnChipRow">
        ${areas
          .map((a) => `<button type="button" class="gnChipBtn ${a === dineArea ? 'active' : ''}" data-dine-area="${esc(a)}">${esc(a)}</button>`)
          .join('')}
      </div>

      <div class="gnSvcGrid" id="gnDineGrid">${buildDineGridHtml()}</div>
      <div id="gnDineFormSlot" style="margin-top:14px;"></div>
      ${savedHtml}`
    );

    document.getElementById('gnDineSearchIn')?.addEventListener('input', (ev) => {
      dineQuery = ev.target.value;
      const g = document.getElementById('gnDineGrid');
      if (g) g.innerHTML = buildDineGridHtml();
    });
  }

  // ---- 6C. Khách sạn GoStay (Search, City Filter, Nights Stepper, Amenities) ----
  let hotelCity = 'Tất cả';
  let hotelQuery = '';
  let hotelNights = 2;

  function buildHotelGridHtml() {
    const q = hotelQuery.trim().toLowerCase();
    const list = HOTELS.filter((h) => {
      const hitCity = hotelCity === 'Tất cả' || h.cityName === hotelCity;
      const hitQ = !q || h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q);
      return hitCity && hitQ;
    });
    if (!list.length) {
      return `<div class="gnSecCard" style="grid-column:1/-1;text-align:center;color:#64748b;">Không có khách sạn phù hợp tìm kiếm.</div>`;
    }
    return list
      .map(
        (h) => `
        <div class="gnSecCard" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span style="font-size:12px;color:#0052cc;font-weight:800;">★ ${esc(h.rating)} · ${esc(h.city)}</span>
              <span class="gnProdDiscountTag">Giá tốt</span>
            </div>
            <div style="font-size:15.5px;font-weight:800;color:#0f172a;margin-top:4px;">${esc(h.name)}</div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:7px;">
              ${h.tags.map((t) => `<span style="font-size:11px;font-weight:600;color:#475569;background:#f1f5f9;padding:3px 7px;border-radius:6px;">${esc(t)}</span>`).join('')}
            </div>
            <div style="margin-top:9px;font-variant-numeric:tabular-nums;">
              <b style="font-size:16px;color:#0052cc;">${money(h.price)}</b>
              <small style="color:#64748b;"> / đêm</small>
              ${h.oldPrice ? `<s style="font-size:12px;color:#94a3b8;margin-left:6px;">${money(h.oldPrice)}</s>` : ''}
              <div style="font-size:12px;color:#475569;margin-top:2px;">Tổng ${hotelNights} đêm: <b>${money(h.price * hotelNights)}</b></div>
            </div>
          </div>
          <button type="button" class="gnBtnPrimary" data-book-hotel="${esc(h.id)}">Đặt phòng ngay (+30 GoXu)</button>
        </div>`
      )
      .join('');
  }

  function openHotelView() {
    const cities = ['Tất cả', ...new Set(HOTELS.map((h) => h.cityName))];
    openServiceOverlay(
      'Khách sạn GoStay — Đặt phòng & Nghỉ dưỡng',
      `
      <div class="gnGrabBanner">
        <div>
          <small>GOSTAY HOTELS</small>
          <h3>Đặt phòng giá thành viên · Tích +30 GoXu mỗi lượt đặt</h3>
        </div>
        <span style="font-size:28px;" aria-hidden="true">🏨</span>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center;">
        <div class="gnSvcSearchBar" style="flex:1;min-width:200px;margin-bottom:0;">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
          <input id="gnHotelSearchIn" type="search" value="${esc(hotelQuery)}" placeholder="Tìm tên khách sạn, thành phố..." autocomplete="off">
        </div>
        <div style="display:flex;align-items:center;gap:6px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:6px 10px;">
          <span style="font-size:12.5px;color:#475569;font-weight:700;">Số đêm:</span>
          <button type="button" class="gnBtnSoft" style="min-height:30px;padding:0 8px;" data-hotel-nights="-1">−</button>
          <b id="gnHotelNightsLbl" style="min-width:18px;text-align:center;">${hotelNights}</b>
          <button type="button" class="gnBtnSoft" style="min-height:30px;padding:0 8px;" data-hotel-nights="1">+</button>
        </div>
      </div>

      <div class="gnChipRow">
        ${cities
          .map((c) => `<button type="button" class="gnChipBtn ${c === hotelCity ? 'active' : ''}" data-hotel-city="${esc(c)}">${esc(c)}</button>`)
          .join('')}
      </div>

      <div class="gnSvcGrid" id="gnHotelGrid">${buildHotelGridHtml()}</div>
      <div id="gnHotelFormSlot" style="margin-top:14px;"></div>`
    );

    document.getElementById('gnHotelSearchIn')?.addEventListener('input', (ev) => {
      hotelQuery = ev.target.value;
      const g = document.getElementById('gnHotelGrid');
      if (g) g.innerHTML = buildHotelGridHtml();
    });
  }

  // ---- 6D. GoXu Rewards (Tier Progress, Multi-Voucher Catalog, Copy Code, Logs) ----
  let goxuSubTab = 'catalog';

  function openGoxuView() {
    const today = new Date().toISOString().slice(0, 10);
    const checkedToday = appState.lastCheckin === today;
    const xu = Number(appState.goxu || 0);
    const tierName = xu >= 500 ? 'Hội viên Bạch Kim' : xu >= 250 ? 'Hội viên Vàng' : 'Hội viên Bạc';
    const nextGoal = xu >= 500 ? 1000 : 500;
    const pct = Math.min(100, Math.round((xu / nextGoal) * 100));

    const CATALOG = [
      { id: 'v1', cost: 60, codePre: 'FREESHIP', title: 'Freeship đơn GoFood & GoMart', desc: 'Miễn phí giao hàng tới 20.000đ' },
      { id: 'v2', cost: 100, codePre: 'XU20K', title: 'Voucher giảm 20.000đ mọi dịch vụ', desc: 'Áp dụng GoFood, GoBike, GoCar' },
      { id: 'v3', cost: 150, codePre: 'CAR35K', title: 'Giảm 35.000đ chuyến GoCar / Đặt trước', desc: 'Áp dụng chuyến xe từ 80.000đ' }
    ];

    let tabBody = '';
    if (goxuSubTab === 'catalog') {
      tabBody = `
        <div class="gnSvcGrid">
          ${CATALOG.map(
            (v) => `
            <div class="gnSecCard" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
              <div>
                <span class="gnProdDiscountTag">${v.cost} GoXu</span>
                <div style="font-size:15px;font-weight:800;color:#0f172a;margin-top:6px;">${esc(v.title)}</div>
                <div style="font-size:12.5px;color:#64748b;margin-top:2px;">${esc(v.desc)}</div>
              </div>
              <button type="button" class="gnBtnPrimary" data-redeem-xu="${v.cost}" data-redeem-pre="${esc(v.codePre)}" data-redeem-desc="${esc(v.title)}">Đổi ngay ${v.cost} GoXu</button>
            </div>`
          ).join('')}
        </div>`;
    } else if (goxuSubTab === 'my') {
      tabBody = appState.redeemedVouchers.length
        ? `<div class="gnSecCard">
            ${appState.redeemedVouchers
              .map(
                (v) => `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #f1f5f9;">
                  <div>
                    <b style="font-size:14.5px;color:#0052cc;">${esc(v.code)}</b>
                    <div style="font-size:12.5px;color:#475569;">${esc(v.desc)}</div>
                  </div>
                  <button type="button" class="gnBtnSoft" style="min-height:34px;padding:0 10px;font-size:12px;" data-copy-txt="${esc(v.code)}">Sao chép</button>
                </div>`
              )
              .join('')}
          </div>`
        : `<div class="gnSecCard" style="text-align:center;color:#64748b;font-size:13.5px;">Bạn chưa đổi mã ưu đãi nào. Chọn tab “Đổi ưu đãi” để dùng GoXu ngay!</div>`;
    } else {
      tabBody = `<div class="gnSecCard">
        ${appState.goxuLogs
          .map(
            (l) => `<div style="display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid #f1f5f9;font-size:13px;"><span>${esc(l.title)} · <small style="color:#64748b">${esc(l.time)}</small></span><b style="color:${l.delta >= 0 ? '#0052cc' : '#dc2626'}">${l.delta >= 0 ? '+' : ''}${l.delta} GoXu</b></div>`
          )
          .join('')}
      </div>`;
    }

    openServiceOverlay(
      'GoXu Rewards — Điểm thưởng thành viên',
      `
      <div class="gnPayHero" style="background:linear-gradient(135deg,#072a5e,#0052cc);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-size:12.5px;color:#bfdbfe;font-weight:700;">${esc(tierName)}</span>
          <span style="font-size:11.5px;background:rgba(255,255,255,0.16);padding:3px 9px;border-radius:999px;font-weight:700;">Mục tiêu: ${nextGoal} GoXu</span>
        </div>
        <div class="gnPayBal">${xu} GoXu</div>
        <div class="gnProgressTrack" style="background:rgba(255,255,255,0.2);"><div class="gnProgressFill" style="width:${pct}%;background:#facc15;"></div></div>
        <div class="gnBtnRow">
          <button type="button" class="gnBtnSoft" style="border:0;color:#0052cc;" id="gnGoxuCheckin" ${checkedToday ? 'disabled' : ''}>
            ${checkedToday ? 'Đã điểm danh hôm nay ✓' : '+50 GoXu Điểm danh hôm nay'}
          </button>
        </div>
      </div>

      <div class="gnChipRow">
        <button type="button" class="gnChipBtn ${goxuSubTab === 'catalog' ? 'active' : ''}" data-xu-tab="catalog">Đổi ưu đãi</button>
        <button type="button" class="gnChipBtn ${goxuSubTab === 'my' ? 'active' : ''}" data-xu-tab="my">Mã của tôi (${appState.redeemedVouchers.length})</button>
        <button type="button" class="gnChipBtn ${goxuSubTab === 'logs' ? 'active' : ''}" data-xu-tab="logs">Lịch sử Xu</button>
      </div>
      ${tabBody}`
    );

    document.getElementById('gnGoxuCheckin')?.addEventListener('click', () => {
      appState.lastCheckin = today;
      addGoxu(50, 'Điểm danh hằng ngày');
      if (typeof toast === 'function') toast('Đã nhận +50 GoXu!');
      openGoxuView();
    });
  }

  // ---- 6E. Quà tặng GoNow E-Gift (Occasion Chips + Live Preview Card + Copy Code) ----
  let giftOccasion = 'Sinh nhật';
  let giftAmount = 100000;

  function openGiftView() {
    const occasions = ['Sinh nhật', 'Cảm ơn', 'Mời cà phê', 'Chúc mừng'];
    openServiceOverlay(
      'Quà tặng GoNow (E-Gift)',
      `
      <div class="gnEGiftCardPreview">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:11.5px;font-weight:800;letter-spacing:.04em;color:#bfdbfe;" id="gnGiftPrevOcc">${esc(giftOccasion.toUpperCase())} · GONOW E-GIFT</span>
          <span style="font-size:20px;font-weight:900;font-variant-numeric:tabular-nums;" id="gnGiftPrevAmt">${money(giftAmount)}</span>
        </div>
        <div style="margin-top:14px;">
          <div style="font-size:12px;color:#dbeafe;">Gửi tặng: <strong id="gnGiftPrevTo" style="color:#fff;">Bạn thân</strong></div>
          <div style="font-size:14.5px;font-weight:700;margin-top:6px;line-height:1.4;" id="gnGiftPrevMsg">“Chúc bạn một ngày thật vui cùng GoNow!”</div>
        </div>
      </div>

      <div class="gnChipRow">
        ${occasions
          .map((oc) => `<button type="button" class="gnChipBtn ${oc === giftOccasion ? 'active' : ''}" data-gift-occ="${esc(oc)}">${esc(oc)}</button>`)
          .join('')}
      </div>

      <div class="gnSecCard">
        <form id="gnGiftForm">
          <label class="gnField">Tên người nhận<input id="gnGiftTo" required placeholder="VD: Minh Anh"></label>
          <div style="margin-bottom:12px;">
            <span style="display:block;font-size:12.5px;font-weight:700;color:#334155;margin-bottom:6px;">Chọn mệnh giá nhanh</span>
            <div class="gnChipRow" style="margin-bottom:0;">
              ${[50000, 100000, 200000, 500000]
                .map((amt) => `<button type="button" class="gnChipBtn ${amt === giftAmount ? 'active' : ''}" data-gift-amt="${amt}">${money(amt)}</button>`)
                .join('')}
            </div>
          </div>
          <label class="gnField">Lời chúc<input id="gnGiftMsg" value="Chúc bạn một ngày thật vui cùng GoNow!"></label>
          <button type="submit" class="gnBtnPrimary" style="width:100%;">Tạo & Gửi thẻ E-Gift (${money(giftAmount)})</button>
        </form>
      </div>
      ${
        appState.gifts.length
          ? `<div class="gnSecCard">
              <h3 style="margin:0 0 8px;font-size:15px;font-weight:800;">Thẻ quà tặng đã gửi</h3>
              ${appState.gifts
                .map(
                  (g) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #f1f5f9;font-size:13px;">
                    <div>
                      <b>[${esc(g.occasion || 'Quà tặng')}] Gửi ${esc(g.to)} · ${money(g.amount)}</b>
                      <div style="color:#0052cc;font-weight:700;">Mã: ${esc(g.code)}</div>
                      <div style="color:#64748b;font-size:12px;">“${esc(g.msg)}”</div>
                    </div>
                    <button type="button" class="gnBtnSoft" style="min-height:34px;padding:0 10px;font-size:12px;flex:none;" data-copy-txt="${esc(g.code)}">Sao chép</button>
                  </div>`
                )
                .join('')}
            </div>`
          : ''
      }`
    );

    const toIn = document.getElementById('gnGiftTo');
    const msgIn = document.getElementById('gnGiftMsg');
    toIn?.addEventListener('input', () => {
      const p = document.getElementById('gnGiftPrevTo');
      if (p) p.textContent = toIn.value.trim() || 'Bạn thân';
    });
    msgIn?.addEventListener('input', () => {
      const p = document.getElementById('gnGiftPrevMsg');
      if (p) p.textContent = `“${msgIn.value.trim() || 'Chúc bạn một ngày thật vui cùng GoNow!'}”`;
    });

    document.getElementById('gnGiftForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const to = toIn?.value.trim();
      const msg = msgIn?.value.trim() || '';
      if (!to) return;
      const code = 'GIFT' + Math.floor(1000 + Math.random() * 9000);
      appState.gifts.unshift({ occasion: giftOccasion, to, amount: giftAmount, msg, code, time: new Date().toLocaleString('vi-VN') });
      appState.transactions.unshift({ title: `Mua E-Gift (${giftOccasion}) tặng ${to}`, amount: giftAmount, type: 'out', time: 'Vừa xong' });
      saveState();
      if (typeof toast === 'function') toast(`Đã tạo quà tặng ${code} gửi ${to}!`);
      openGiftView();
    });
  }

  // ---- 6F. Thử thách GoNow ----
  function openChallengesView() {
    let realOrders = [];
    try {
      realOrders = JSON.parse(localStorage.getItem('gonow_orders') || '[]');
    } catch {
      realOrders = [];
    }
    const foodDone = realOrders.filter((o) => o && o.type === 'food').length;
    const rideDone = realOrders.filter((o) => o && o.type === 'ride').length;
    const totalDone = realOrders.length;

    const missions = [
      { id: 'c1', title: 'Đặt 2 đơn Đồ ăn hoặc Đi chợ', cur: Math.min(2, foodDone), target: 2, reward: 80 },
      { id: 'c2', title: 'Hoàn thành 1 chuyến GoBike / GoCar', cur: Math.min(1, rideDone), target: 1, reward: 60 },
      { id: 'c3', title: 'Hoàn tất 3 giao dịch trên GoNow', cur: Math.min(3, totalDone), target: 3, reward: 120 }
    ];

    openServiceOverlay(
      'Thử thách nhận GoXu',
      missions
        .map((m) => {
          const pct = Math.min(100, Math.round((m.cur / m.target) * 100));
          const claimed = appState.claimedChallenges.includes(m.id);
          const ready = m.cur >= m.target && !claimed;
          return `
          <div class="gnSecCard">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <strong style="font-size:14.5px;color:#0f172a;">${esc(m.title)}</strong>
              <b style="color:#d97706;font-size:13px;">+${m.reward} GoXu</b>
            </div>
            <div class="gnProgressTrack"><div class="gnProgressFill" style="width:${pct}%"></div></div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:#64748b;">
              <span>Tiến độ: ${m.cur}/${m.target}</span>
              ${
                claimed
                  ? '<span style="color:#0052cc;font-weight:700;">Đã nhận thưởng ✓</span>'
                  : ready
                    ? `<button type="button" class="gnBtnPrimary" style="min-height:36px;padding:0 12px;" data-claim-ch="${m.id}" data-reward="${m.reward}">Nhận +${m.reward} GoXu</button>`
                    : '<span>Đặt đơn để mở khóa</span>'
              }
            </div>
          </div>`;
        })
        .join('')
    );
  }

  // ---- 6G. Bản đồ OpenStreetMap (Grab Maps Style: Floating Search, Category Filter Chips, Synced Markers) ----
  let exploreMap = null;
  let mapCategory = 'Tất cả';
  let mapPoiMarkers = [];

  function openExploreMapView() {
    const cats = ['Tất cả', ...new Set(MAP_POIS.map((p) => p.cat))];
    const filteredPois = MAP_POIS.map((p, idx) => ({ ...p, idx })).filter(
      (p) => mapCategory === 'Tất cả' || p.cat === mapCategory
    );

    openServiceOverlay(
      'Bản đồ OpenStreetMap & Điểm đón TP.HCM',
      `
      <div style="display:flex;gap:8px;margin-bottom:10px;">
        <div class="gnSvcSearchBar" style="flex:1;margin-bottom:0;">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
          <input id="gnOsmSearchIn" type="text" placeholder="Tìm đường, ga Metro, quán ăn..." autocomplete="off">
        </div>
        <button type="button" class="gnBtnPrimary" id="gnOsmSearchBtn">Tìm</button>
        <button type="button" class="gnBtnSoft" id="gnOsmLocateBtn" title="Vị trí của tôi">GPS</button>
      </div>

      <div class="gnChipRow">
        ${cats
          .map((c) => `<button type="button" class="gnChipBtn ${c === mapCategory ? 'active' : ''}" data-map-cat="${esc(c)}">${esc(c)}</button>`)
          .join('')}
      </div>

      <div id="gnOsmExploreMap"></div>
      <div class="gnSvcGrid" style="margin-top:12px;">
        ${filteredPois
          .map(
            (p) => `
          <div class="gnSecCard" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
            <div>
              <div style="font-size:11.5px;font-weight:700;color:#0052cc;">${esc(p.cat)}</div>
              <div style="font-size:14px;font-weight:800;color:#0f172a;">${esc(p.name)}</div>
              <div style="font-size:12px;color:#64748b;">${esc(p.addr)}</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="gnBtnSoft" style="min-height:36px;flex:1;font-size:12px;" data-map-fly="${p.idx}">Xem ghim</button>
              <button type="button" class="gnBtnPrimary" style="min-height:36px;flex:1;font-size:12px;" data-map-ride="${p.idx}">Đặt xe đến đây</button>
            </div>
          </div>`
          )
          .join('')}
      </div>`
    );

    if (typeof L !== 'undefined' && L.map) {
      setTimeout(() => {
        const container = document.getElementById('gnOsmExploreMap');
        if (!container) return;
        if (exploreMap) {
          try { exploreMap.remove(); } catch {}
          exploreMap = null;
        }
        exploreMap = L.map(container).setView([10.7769, 106.7009], 14);
        if (typeof window.gnAttachMapTiles === 'function') {
          window.gnAttachMapTiles(exploreMap, { maxZoom: 19, attribution: '© OpenStreetMap' });
        } else {
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(exploreMap);
        }

        mapPoiMarkers = {};
        filteredPois.forEach((p) => {
          mapPoiMarkers[p.idx] = L.marker([p.lat, p.lng])
            .addTo(exploreMap)
            .bindPopup(`<b>${esc(p.name)}</b><br><small>${esc(p.addr)}</small>`);
        });

        document.querySelectorAll('[data-map-fly]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.mapFly);
            const pt = MAP_POIS[idx];
            if (pt && exploreMap) {
              exploreMap.flyTo([pt.lat, pt.lng], 16);
              mapPoiMarkers[idx]?.openPopup();
            }
          });
        });

        document.getElementById('gnOsmLocateBtn')?.addEventListener('click', () => {
          if (!navigator.geolocation) return;
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const pt = [pos.coords.latitude, pos.coords.longitude];
              exploreMap?.flyTo(pt, 15);
              L.marker(pt).addTo(exploreMap).bindPopup('<b>Vị trí của bạn</b>').openPopup();
            },
            () => {
              if (typeof toast === 'function') toast('Không lấy được GPS hiện tại.');
            }
          );
        });

        document.getElementById('gnOsmSearchBtn')?.addEventListener('click', async () => {
          const q = document.getElementById('gnOsmSearchIn')?.value.trim();
          if (!q || !exploreMap) return;
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&q=${encodeURIComponent(q + ' Hồ Chí Minh')}`);
            const arr = await res.json();
            if (arr && arr[0]) {
              const lat = Number(arr[0].lat);
              const lng = Number(arr[0].lon);
              exploreMap.flyTo([lat, lng], 16);
              L.marker([lat, lng]).addTo(exploreMap).bindPopup(`<b>${esc(q)}</b><br><small>${esc(arr[0].display_name || '')}</small>`).openPopup();
            } else if (typeof toast === 'function') {
              toast('Không tìm thấy địa điểm này trên OpenStreetMap.');
            }
          } catch {
            if (typeof toast === 'function') toast('Lỗi kết nối Nominatim.');
          }
        });
      }, 60);
    }
  }

  function openQrScannerModal() {
    openServiceOverlay(
      'Quét mã QR GoPay',
      `
      <div class="gnSecCard" style="text-align:center;">
        <div style="width:180px;height:180px;margin:8px auto 14px;border-radius:22px;border:3px dashed #0052cc;background:linear-gradient(145deg,#ebf3ff,#dbeafe);display:grid;place-items:center;color:#0052cc;font-weight:800;font-size:13px;">
          Đưa mã QR vào khung
        </div>
        <p style="font-size:13px;color:#475569;margin-bottom:14px;">Chọn nhanh một mã QR mẫu để trải nghiệm thanh toán hoặc nhận GoXu tức thì:</p>
        <div class="gnBtnRow" style="justify-content:center;">
          <button type="button" class="gnBtnPrimary" data-qr-sim="pay">QR Thanh toán 45.000đ</button>
          <button type="button" class="gnBtnSoft" data-qr-sim="goxu">QR Nhận +30 GoXu</button>
        </div>
      </div>`
    );
  }

  function openAddCardModal() {
    openServiceOverlay(
      'Liên kết thẻ ngân hàng',
      `
      <div class="gnSecCard">
        <form id="gnAddCardForm">
          <label class="gnField">Số thẻ (Visa / Mastercard / Napas)<input id="gnCardNum" required maxlength="19" placeholder="4242 4242 4242 4242"></label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <label class="gnField">Hết hạn (MM/YY)<input id="gnCardExp" required maxlength="5" placeholder="12/28"></label>
            <label class="gnField">CVV<input id="gnCardCvv" required maxlength="4" type="password" placeholder="123"></label>
          </div>
          <label class="gnField">Tên chủ thẻ (in trên thẻ)<input id="gnCardHolder" required placeholder="NGUYEN VAN A"></label>
          <button type="submit" class="gnBtnPrimary" style="width:100%;margin-top:6px;">Lưu thẻ & Kích hoạt thanh toán</button>
        </form>
      </div>`
    );

    document.getElementById('gnAddCardForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const digits = (document.getElementById('gnCardNum')?.value || '').replace(/\D/g, '');
      if (digits.length < 12) {
        if (typeof toast === 'function') toast('Vui lòng nhập đủ số thẻ hợp lệ.');
        return;
      }
      const brand = digits.startsWith('5') ? 'Mastercard' : digits.startsWith('9704') ? 'Napas' : 'Visa';
      const holder = (document.getElementById('gnCardHolder')?.value || 'CHU THE').trim().toUpperCase();
      const exp = (document.getElementById('gnCardExp')?.value || '12/28').trim();
      appState.cards.forEach((c) => (c.isDefault = false));
      appState.cards.unshift({
        id: 'card_' + Date.now(),
        brand,
        last4: digits.slice(-4),
        holder,
        exp,
        isDefault: true
      });
      saveState();
      if (typeof toast === 'function') toast(`Đã liên kết ${brand} •••• ${digits.slice(-4)}`);
      closeServiceOverlay();
      if (!document.getElementById('payment')?.hidden) renderPaymentTab();
    });
  }

  function openTopupQrModal() {
    let selectedAmt = 200000;
    const bankInfo = typeof BANK !== 'undefined' && BANK ? BANK : { id: 'VCB', name: 'Vietcombank', acc: '1029384756', owner: 'GONOW PAY' };
    const code = 'NAP' + Date.now().toString().slice(-5);
    const renderTopup = () => {
      const qrSrc = `https://img.vietqr.io/image/${encodeURIComponent(bankInfo.id || 'VCB')}-${encodeURIComponent(bankInfo.acc || '1029384756')}-compact2.png?amount=${selectedAmt}&addInfo=${encodeURIComponent(code)}`;
      openServiceOverlay(
        'Nạp tiền ví GoPay (VietQR)',
        `
        <div class="gnSecCard" style="text-align:center;">
          <div style="font-size:13px;color:#475569;margin-bottom:8px;">Chọn số tiền nạp vào ví GoPay:</div>
          <div class="gnChipRow" style="justify-content:center;">
            ${[100000, 200000, 500000]
              .map(
                (v) => `<button type="button" class="gnChipBtn ${v === selectedAmt ? 'active' : ''}" data-topup-amt="${v}">${money(v)}</button>`
              )
              .join('')}
          </div>
          <div style="margin:10px auto;max-width:220px;padding:10px;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <img src="${qrSrc}" alt="Mã VietQR GoPay" style="width:100%;height:auto;border-radius:10px;display:block;" onerror="this.style.display='none'">
            <div style="font-size:12px;color:#334155;margin-top:6px;">
              <b>${esc(bankInfo.name || 'Vietcombank')}</b> · ${esc(bankInfo.acc || '1029384756')}<br>
              Nội dung: <b style="color:#0052cc;">${esc(code)}</b>
            </div>
          </div>
          <button type="button" class="gnBtnPrimary" style="width:100%;" id="gnConfirmTopupBtn">Xác nhận đã chuyển khoản ${money(selectedAmt)} (+5 GoXu)</button>
        </div>`
      );
      document.querySelectorAll('[data-topup-amt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedAmt = Number(btn.dataset.topupAmt || 200000);
          renderTopup();
        });
      });
      document.getElementById('gnConfirmTopupBtn')?.addEventListener('click', () => {
        appState.walletBalance += selectedAmt;
        appState.transactions.unshift({
          title: `Nạp ví GoPay VietQR (${code})`,
          amount: selectedAmt,
          type: 'in',
          time: 'Vừa xong'
        });
        addGoxu(5, `Nạp ví GoPay ${money(selectedAmt)}`);
        if (typeof toast === 'function') toast(`Đã nạp ${money(selectedAmt)} vào ví GoPay (+5 GoXu)!`);
        closeServiceOverlay();
        if (!document.getElementById('payment')?.hidden) renderPaymentTab();
      });
    };
    renderTopup();
  }

  // ---------- 7. Unified Service Router (No Insurance) ----------
  function routeService(serviceId) {
    closeAllServicesSheet();
    switch (serviceId) {
      case 'food':
        if (typeof window.openGoFoodHub === 'function') window.openGoFoodHub();
        else if (typeof actions !== 'undefined' && actions.toStores) actions.toStores();
        break;
      case 'bike':
        if (typeof actions !== 'undefined' && actions.ride) actions.ride('bike');
        break;
      case 'car':
        if (typeof actions !== 'undefined' && actions.ride) actions.ride('car4');
        break;
      case 'express':
        if (typeof window.openGoNowExpress === 'function') window.openGoNowExpress();
        else if (typeof window.openGoExpress === 'function') window.openGoExpress();
        break;
      case 'schedule': {
        const rfl = window.rideFlow || (window.rideFlow = {});
        rfl.svcId = 'car4';
        rfl.when = 'later';
        if (!rfl.schedTime) {
          const d = new Date(Date.now() + 30 * 60000);
          rfl.schedTime = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} Hôm nay`;
        }
        rfl.step = 'search';
        rfl.focus = 'dropoff';
        if (typeof showTab === 'function') showTab('ride');
        if (typeof renderRide === 'function') renderRide();
        break;
      }
      case 'member':
        if (typeof window.openTierSelectorModal === 'function') window.openTierSelectorModal();
        break;
      case 'all':
        openAllServicesSheet();
        break;
      case 'mart':
      case 'mall':
      case 'dineout':
      case 'hotel':
      case 'gift':
        if (window.GoNowHubs) {
          window.GoNowHubs.setBridge({
            getState: () => appState,
            saveState,
            addGoxu,
            appendOrder: appendOrderRecord,
            getAddress: () => document.getElementById('locText')?.textContent || 'Quận 1, TP.HCM',
            getCustomerName: getCustomerDisplayName,
            getContact: () => {
              try {
                const ct = JSON.parse(localStorage.getItem('gonow_contact') || 'null') || {};
                const u = JSON.parse(localStorage.getItem('gonow_user') || 'null') || {};
                return {
                  name: getCustomerDisplayName(),
                  phone: ct.phone || u.phone || '0909123456',
                  addr: ct.addr || document.getElementById('locText')?.textContent || 'Quận 1, TP.HCM'
                };
              } catch {
                return { name: getCustomerDisplayName(), phone: '0909123456', addr: 'Quận 1, TP.HCM' };
              }
            },
            closeOverlay: closeServiceOverlay,
            openCartOrOrders: (tab) => {
              if (typeof showTab === 'function') showTab(tab || 'orders');
            },
            toast: (msg) => {
              if (typeof toast === 'function') toast(msg);
            }
          });
          window.GoNowHubs.openHub(serviceId);
        } else {
          if (serviceId === 'mart' || serviceId === 'mall') openCatalogView(serviceId);
          else if (serviceId === 'dineout') openDineOutView();
          else if (serviceId === 'hotel') openHotelView();
          else if (serviceId === 'gift') openGiftView();
        }
        break;
      case 'goxu':
        openGoxuView();
        break;
      case 'challenges':
        openChallengesView();
        break;
      case 'map':
        openExploreMapView();
        break;
      default:
        break;
    }
  }

  // ---------- 8. Extend showTab cleanly for Payment & Messages ----------
  function installTabRouter() {
    if (typeof window.showTab !== 'function' && typeof showTab !== 'function') return;
    const prevShowTab = showTab;
    window.showTab = showTab = function (tab) {
      if (tab === 'payment' || tab === 'messages') {
        document.body.classList.toggle('ride-on', false);
        ['food', 'ride', 'orders', 'account', 'payment', 'messages'].forEach((name) => {
          const sec = document.getElementById(name);
          if (sec) sec.hidden = name !== tab;
          document.querySelectorAll(`[data-tab="${name}"]`).forEach((b) => b.classList.toggle('active', name === tab));
        });
        if (tab === 'payment') renderPaymentTab();
        if (tab === 'messages') renderMessagesTab();
        window.scrollTo({ top: 0 });
        return;
      }
      ['payment', 'messages'].forEach((extra) => {
        const sec = document.getElementById(extra);
        if (sec) sec.hidden = true;
      });
      prevShowTab(tab);
      document.querySelectorAll('.gTab [data-tab]').forEach((b) => {
        b.classList.toggle('active', b.dataset.tab === tab);
      });
    };
    window.openGoNowChatRoom = function (roomId, fallbackTitle) {
      if (roomId && window.GoNowRealtimeChat) {
        window.GoNowRealtimeChat.ensureRoom({
          roomId: String(roomId),
          type: 'chat',
          orderId: String(roomId).replace(/^order_/, ''),
          title: fallbackTitle || `Đơn #${String(roomId).replace(/^order_/, '')}`,
          subtitle: 'Trò chuyện trực tiếp với tài xế & đối tác',
          customerName: getCustomerDisplayName(),
          updatedAt: Date.now()
        });
        activeRoomId = String(roomId);
      }
      if (typeof window.showTab === 'function') window.showTab('messages');
    };
  }

  // ---------- 9. Global Event Wiring ----------
  function bindEvents() {
    document.addEventListener('click', (e) => {
      const svcBtn = e.target.closest('[data-service]');
      if (svcBtn) {
        e.preventDefault();
        e.stopPropagation();
        routeService(svcBtn.dataset.service);
        return;
      }

      const tabBtn = e.target.closest('.gTab button[data-tab]');
      if (tabBtn && (tabBtn.dataset.tab === 'payment' || tabBtn.dataset.tab === 'messages')) {
        e.preventDefault();
        showTab(tabBtn.dataset.tab);
        return;
      }

      const payAct = e.target.closest('[data-pay-act]');
      if (payAct) {
        const act = payAct.dataset.payAct;
        if (act === 'showAddCard') openAddCardModal();
        else if (act === 'scan') openQrScannerModal();
        else if (act === 'openGoxu') openGoxuView();
        else if (act === 'topup') openTopupQrModal();
        else if (act === 'defaultCard') {
          appState.cards.forEach((c) => (c.isDefault = c.id === payAct.dataset.id));
          saveState();
          renderPaymentTab();
        } else if (act === 'delCard') {
          appState.cards = appState.cards.filter((c) => c.id !== payAct.dataset.id);
          saveState();
          renderPaymentTab();
        }
        return;
      }

      const msgFilterBtn = e.target.closest('[data-msg-filter]');
      if (msgFilterBtn) {
        msgFilter = msgFilterBtn.dataset.msgFilter;
        renderMessagesTab();
        return;
      }
      if (e.target.closest('[data-msg-readall]')) {
        const now = Date.now();
        if (!appState.readRooms) appState.readRooms = {};
        getChatRooms().forEach((r) => {
          appState.readRooms[r.roomId] = now;
        });
        saveState();
        renderMessagesTab();
        return;
      }
      const msgOpen = e.target.closest('[data-msg-open]');
      if (msgOpen) {
        activeRoomId = msgOpen.dataset.msgOpen;
        renderMessagesTab();
        return;
      }
      if (e.target.closest('[data-msg-back]')) {
        activeRoomId = null;
        renderMessagesTab();
        return;
      }

      const catChip = e.target.closest('[data-cat-kind]');
      if (catChip) {
        if (catChip.dataset.catKind === 'mart') martCat = catChip.dataset.catVal;
        else mallCat = catChip.dataset.catVal;
        openCatalogView(catChip.dataset.catKind);
        return;
      }

      const bagOp = e.target.closest('[data-bag-kind]');
      if (bagOp) {
        const kind = bagOp.dataset.bagKind;
        const bag = kind === 'mart' ? martBag : mallBag;
        const id = bagOp.dataset.id;
        bag[id] = Math.max(0, (bag[id] || 0) + Number(bagOp.dataset.bagOp));
        refreshCatalogContent(kind);
        return;
      }

      const checkoutBtn = e.target.closest('[data-bag-checkout]');
      if (checkoutBtn) {
        const kind = checkoutBtn.dataset.bagCheckout;
        const items = kind === 'mart' ? MART_ITEMS : MALL_ITEMS;
        const bag = kind === 'mart' ? martBag : mallBag;
        const picked = Object.entries(bag)
          .filter(([, q]) => q > 0)
          .map(([id, qty]) => {
            const it = items.find((x) => x.id === id);
            return it ? { id: it.id, name: it.name, qty, price: it.price } : null;
          })
          .filter(Boolean);
        if (!picked.length) return;
        const subtotal = picked.reduce((s, x) => s + x.price * x.qty, 0);
        const orderId = 'GN' + Date.now().toString().slice(-6);
        appendOrderRecord({
          id: orderId,
          type: 'food',
          storeName: kind === 'mart' ? 'GoMart Siêu Thị 24h' : 'GoNow Mall Official',
          detail: picked.map((x) => `${x.name} × ${x.qty}`),
          items: picked,
          subtotal,
          ship: 0,
          discount: 0,
          total: subtotal,
          pay: 'Ví GoPay / Tiền mặt',
          status: 0,
          cancelled: false,
          createdAt: new Date().toLocaleString('vi-VN'),
          ts: Date.now(),
          address: document.getElementById('locText')?.textContent || 'Quận 1, TP.HCM'
        });
        if (kind === 'mart') martBag = {};
        else mallBag = {};
        addGoxu(15, `Đặt đơn ${kind === 'mart' ? 'Đi chợ' : 'Mall'} #${orderId}`);
        closeServiceOverlay();
        if (typeof showTab === 'function') showTab('orders');
        if (typeof toast === 'function') toast(`Đặt đơn #${orderId} thành công (+15 GoXu)!`);
        return;
      }

      const dineAreaBtn = e.target.closest('[data-dine-area]');
      if (dineAreaBtn) {
        dineArea = dineAreaBtn.dataset.dineArea;
        openDineOutView();
        return;
      }

      const dineBtn = e.target.closest('[data-book-dine]');
      if (dineBtn) {
        const place = DINEOUT_PLACES.find((p) => p.id === dineBtn.dataset.bookDine);
        const slot = document.getElementById('gnDineFormSlot');
        if (place && slot) {
          let chosenTime = '19:00';
          let chosenGuests = 4;
          slot.innerHTML = `
            <div class="gnSecCard" style="border-color:#0052cc;">
              <h3 style="margin:0 0 8px;font-size:15.5px;font-weight:800;">Đặt bàn: ${esc(place.name)}</h3>
              <form id="gnDineConfirmForm">
                <div style="margin-bottom:10px;">
                  <span style="display:block;font-size:12.5px;font-weight:700;color:#334155;margin-bottom:6px;">Chọn khung giờ</span>
                  <div class="gnChipRow" style="margin-bottom:0;">
                    ${['18:00', '19:00', '20:00', '20:30']
                      .map((tm) => `<button type="button" class="gnChipBtn ${tm === chosenTime ? 'active' : ''}" data-dine-slot="${tm}">${tm}</button>`)
                      .join('')}
                  </div>
                </div>
                <div style="margin-bottom:12px;">
                  <span style="display:block;font-size:12.5px;font-weight:700;color:#334155;margin-bottom:6px;">Số lượng khách</span>
                  <div class="gnChipRow" style="margin-bottom:0;">
                    ${[2, 4, 6, 8]
                      .map((g) => `<button type="button" class="gnChipBtn ${g === chosenGuests ? 'active' : ''}" data-dine-guests="${g}">${g} người</button>`)
                      .join('')}
                  </div>
                </div>
                <button type="submit" class="gnBtnPrimary" style="width:100%;">Xác nhận giữ bàn (${esc(place.discount)})</button>
              </form>
            </div>`;
          slot.querySelectorAll('[data-dine-slot]').forEach((b) => {
            b.addEventListener('click', () => {
              chosenTime = b.dataset.dineSlot;
              slot.querySelectorAll('[data-dine-slot]').forEach((x) => x.classList.toggle('active', x === b));
            });
          });
          slot.querySelectorAll('[data-dine-guests]').forEach((b) => {
            b.addEventListener('click', () => {
              chosenGuests = Number(b.dataset.dineGuests || 4);
              slot.querySelectorAll('[data-dine-guests]').forEach((x) => x.classList.toggle('active', x === b));
            });
          });
          slot.scrollIntoView({ behavior: 'smooth' });
          document.getElementById('gnDineConfirmForm')?.addEventListener('submit', (ev) => {
            ev.preventDefault();
            const code = 'DINE' + Math.floor(100 + Math.random() * 900);
            if (!Array.isArray(appState.dineBookings)) appState.dineBookings = [];
            appState.dineBookings.unshift({
              name: place.name,
              time: `${chosenTime} Hôm nay`,
              guests: chosenGuests,
              code
            });
            addGoxu(10, `Giữ bàn ${place.name}`);
            if (typeof toast === 'function') toast(`Đã giữ bàn ${chosenTime} cho ${chosenGuests} khách · Mã ${code} (+10 GoXu)`);
            openDineOutView();
          });
        }
        return;
      }

      const hCityBtn = e.target.closest('[data-hotel-city]');
      if (hCityBtn) {
        hotelCity = hCityBtn.dataset.hotelCity;
        openHotelView();
        return;
      }

      const hNightBtn = e.target.closest('[data-hotel-nights]');
      if (hNightBtn) {
        hotelNights = Math.max(1, Math.min(14, hotelNights + Number(hNightBtn.dataset.hotelNights)));
        const lbl = document.getElementById('gnHotelNightsLbl');
        const g = document.getElementById('gnHotelGrid');
        if (lbl) lbl.textContent = String(hotelNights);
        if (g) g.innerHTML = buildHotelGridHtml();
        return;
      }

      const hotelBtn = e.target.closest('[data-book-hotel]');
      if (hotelBtn) {
        const hotel = HOTELS.find((h) => h.id === hotelBtn.dataset.bookHotel);
        const slot = document.getElementById('gnHotelFormSlot');
        if (hotel && slot) {
          slot.innerHTML = `
            <div class="gnSecCard" style="border-color:#0052cc;">
              <h3 style="margin:0 0 8px;font-size:15.5px;font-weight:800;">Xác nhận đặt phòng: ${esc(hotel.name)}</h3>
              <form id="gnHotelConfirmForm">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                  <label class="gnField">Số đêm nghỉ<input id="gnHotelNights" type="number" min="1" max="14" value="${hotelNights}" required></label>
                  <label class="gnField">Tên khách nhận phòng<input id="gnHotelGuest" value="${esc(getCustomerDisplayName())}" required></label>
                </div>
                <button type="submit" class="gnBtnPrimary" style="width:100%;">Hoàn tất đặt phòng (${money(hotel.price * hotelNights)})</button>
              </form>
            </div>`;
          slot.scrollIntoView({ behavior: 'smooth' });
          document.getElementById('gnHotelConfirmForm')?.addEventListener('submit', (ev) => {
            ev.preventDefault();
            const nights = Math.max(1, Number(document.getElementById('gnHotelNights')?.value || 1));
            const total = hotel.price * nights;
            const id = 'HT' + Date.now().toString().slice(-5);
            appendOrderRecord({
              id,
              type: 'food',
              storeName: `${hotel.name} (${nights} đêm)`,
              detail: [`Đặt phòng ${nights} đêm · ${hotel.city}`],
              subtotal: total,
              ship: 0,
              discount: 0,
              total,
              pay: 'Thanh toán tại khách sạn',
              status: 0,
              cancelled: false,
              createdAt: new Date().toLocaleString('vi-VN'),
              ts: Date.now()
            });
            addGoxu(30, `Đặt phòng ${hotel.name}`);
            closeServiceOverlay();
            if (typeof showTab === 'function') showTab('orders');
            if (typeof toast === 'function') toast(`Đặt phòng ${id} thành công (+30 GoXu)!`);
          });
        }
        return;
      }

      const xuTabBtn = e.target.closest('[data-xu-tab]');
      if (xuTabBtn) {
        goxuSubTab = xuTabBtn.dataset.xuTab;
        openGoxuView();
        return;
      }

      const redeemXuBtn = e.target.closest('[data-redeem-xu]');
      if (redeemXuBtn) {
        const cost = Number(redeemXuBtn.dataset.redeemXu || 100);
        if (appState.goxu < cost) {
          if (typeof toast === 'function') toast(`Bạn cần ${cost} GoXu để đổi ưu đãi này.`);
          return;
        }
        const code = `${redeemXuBtn.dataset.redeemPre || 'XU'}-${Math.floor(100 + Math.random() * 900)}`;
        appState.redeemedVouchers.unshift({ code, desc: redeemXuBtn.dataset.redeemDesc || 'Ưu đãi GoNow' });
        addGoxu(-cost, `Đổi mã ${code}`);
        goxuSubTab = 'my';
        if (typeof toast === 'function') toast(`Đã đổi thành công mã ${code}!`);
        openGoxuView();
        return;
      }

      const giftOccBtn = e.target.closest('[data-gift-occ]');
      if (giftOccBtn) {
        giftOccasion = giftOccBtn.dataset.giftOcc;
        openGiftView();
        return;
      }

      const giftAmtBtn = e.target.closest('[data-gift-amt]');
      if (giftAmtBtn) {
        giftAmount = Number(giftAmtBtn.dataset.giftAmt || 100000);
        openGiftView();
        return;
      }

      const copyBtn = e.target.closest('[data-copy-txt]');
      if (copyBtn) {
        const txt = copyBtn.dataset.copyTxt;
        if (txt && navigator.clipboard) {
          navigator.clipboard.writeText(txt).catch(() => {});
        }
        if (typeof toast === 'function') toast(`Đã sao chép mã ${txt}!`);
        return;
      }

      const claimBtn = e.target.closest('[data-claim-ch]');
      if (claimBtn) {
        const chId = claimBtn.dataset.claimCh;
        const reward = Number(claimBtn.dataset.reward || 50);
        if (!appState.claimedChallenges.includes(chId)) {
          appState.claimedChallenges.push(chId);
          addGoxu(reward, 'Hoàn thành thử thách GoNow');
          if (typeof toast === 'function') toast(`Nhận thưởng +${reward} GoXu thành công!`);
          openChallengesView();
        }
        return;
      }

      const mapCatBtn = e.target.closest('[data-map-cat]');
      if (mapCatBtn) {
        mapCategory = mapCatBtn.dataset.mapCat;
        openExploreMapView();
        return;
      }

      const mapRideBtn = e.target.closest('[data-map-ride]');
      if (mapRideBtn) {
        const pt = MAP_POIS[Number(mapRideBtn.dataset.mapRide)];
        if (pt) {
          closeServiceOverlay();
          const rfl = window.rideFlow || (window.rideFlow = {});
          rfl.svcId = 'bike';
          rfl.dropoff = { name: pt.name, address: pt.addr, lat: pt.lat, lng: pt.lng };
          rfl.step = 'search';
          if (typeof showTab === 'function') showTab('ride');
          if (typeof renderRide === 'function') renderRide();
          if (typeof toast === 'function') toast(`Đã chọn điểm đến: ${pt.name}`);
        }
        return;
      }

      const qrSim = e.target.closest('[data-qr-sim]');
      if (qrSim) {
        if (qrSim.dataset.qrSim === 'pay') {
          if (appState.walletBalance >= 45000) {
            appState.walletBalance -= 45000;
            appState.transactions.unshift({ title: 'Quét QR thanh toán tại quầy', amount: 45000, type: 'out', time: 'Vừa xong' });
            addGoxu(10, 'Hoàn xu quét QR GoPay');
            if (typeof toast === 'function') toast('Thanh toán QR 45.000đ thành công (+10 GoXu)!');
          } else if (typeof toast === 'function') {
            toast('Số dư GoPay không đủ.');
          }
        } else {
          addGoxu(30, 'Quét mã QR nhận thưởng');
          if (typeof toast === 'function') toast('Đã nhận +30 GoXu từ mã QR!');
        }
        closeServiceOverlay();
      }
    });

    document.getElementById('gnScanBtn')?.addEventListener('click', openQrScannerModal);
    document.getElementById('gnXuTopBtn')?.addEventListener('click', openGoxuView);
    document.getElementById('gnPayQuickCard')?.addEventListener('click', () => {
      if (!appState.cards.length) openAddCardModal();
      else showTab('payment');
    });
    document.getElementById('gnTransitFab')?.addEventListener('click', openExploreMapView);
    document.getElementById('gnCloseAllSheet')?.addEventListener('click', closeAllServicesSheet);
    document.getElementById('gnAllSheetWrap')?.addEventListener('click', (e) => {
      if (e.target.id === 'gnAllSheetWrap') closeAllServicesSheet();
    });
    document.getElementById('gnSvcClose')?.addEventListener('click', closeServiceOverlay);
    document.getElementById('gnSvcOverlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'gnSvcOverlay') closeServiceOverlay();
    });
    document.getElementById('gnEnableNotifyBtn')?.addEventListener('click', () => {
      appState.notifyEnabled = true;
      saveState();
      if (typeof toast === 'function') toast('Đã bật thông báo ưu đãi GoNow!');
    });
    document.getElementById('gnDismissNotifyBtn')?.addEventListener('click', () => {
      appState.notifyDismissed = true;
      saveState();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const lb = document.querySelector('.gnLightboxWrap');
        if (lb) {
          lb.remove();
          return;
        }
        const ov = svcOverlay();
        if (ov && !ov.hidden && ov.classList.contains('gnSvcOverlay--hub') && window.GoNowHubs) {
          window.GoNowHubs.popScreen();
          return;
        }
        closeAllServicesSheet();
        closeServiceOverlay();
      }
    });

    if (window.GoNowRealtimeChat) {
      window.GoNowRealtimeChat.subscribe((changedRoomId) => {
        syncHeaderAndBadges();
        const msgSec = document.getElementById('messages');
        if (msgSec && !msgSec.hidden) {
          if (!changedRoomId || !activeRoomId || changedRoomId === activeRoomId) {
            renderMessagesTab();
          }
        }
      });
    }
  }

  // ---------- 10. Boot ----------
  function boot() {
    if (typeof window.renderHome === 'function') {
      const origRenderHome = window.renderHome;
      window.renderHome = function () {
        origRenderHome();
        renderGrabQuick();
      };
    }
    installTabRouter();
    renderGrabQuick();
    bindQuickCarousel();
    bindEvents();
    syncHeaderAndBadges();

    // Sync counters when orders or cart update
    const locObs = new MutationObserver(syncHeaderAndBadges);
    const badgeEl = document.getElementById('badge');
    const locEl = document.getElementById('locText');
    if (badgeEl) locObs.observe(badgeEl, { childList: true, characterData: true, subtree: true });
    if (locEl) locObs.observe(locEl, { childList: true, characterData: true, subtree: true });
    window.addEventListener('gn-remote', syncHeaderAndBadges);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 60));
  } else {
    setTimeout(boot, 60);
  }
})();
