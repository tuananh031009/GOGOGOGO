// Grab-Style Multi-Screen Hubs for GoNow:
// 1. Đi Ăn Nhà Hàng (Hub + Collection Sub-Views + Dookki-Style 7-Tab Venue Detail + Lightbox)
// 2. GoMall & Đi chợ (Campaign Header + Brand Circles + Promo Showcase + Photo SKUs)
// 3. Quà tặng (E-Gift Hub + Live Card Composer)
// 4. Khách sạn (GoStay Hub + Nights Stepper & Booking Sheet)
(function initGoNowHubs() {
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';

  let bridge = {
    getState: () => ({ dineBookings: [], gifts: [], favVenues: [], favMall: [], favGifts: [], favHotels: [], checkins: [] }),
    saveState: () => {},
    addGoxu: () => {},
    appendOrder: () => {},
    getAddress: () => document.getElementById('locText')?.textContent || 'Quận 1, TP.HCM',
    getCustomerName: () => 'Bạn thân',
    closeOverlay: () => {
      const ov = document.getElementById('gnSvcOverlay');
      if (ov) {
        ov.hidden = true;
        ov.classList.remove('gnSvcOverlay--hub');
      }
    },
    openCartOrOrders: (tab) => {
      if (typeof showTab === 'function') showTab(tab || 'orders');
    },
    toast: (msg) => {
      if (typeof window.toast === 'function') window.toast(msg);
    }
  };

  // ---------- 0. Grab-Style Soft 3D & Crisp UI SVG Icon Library (GoNow Palette) ----------
  const HUB_SVGS = {
    voucherNear: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gnh_tile" x1="6" y1="22" x2="34" y2="35" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#DBEAFE"/></linearGradient>
        <linearGradient id="gnh_pin3d" x1="14" y1="5" x2="26" y2="27" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FB7185"/><stop offset="55%" stop-color="#E11D48"/><stop offset="100%" stop-color="#9F1239"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="35.5" rx="13" ry="2.6" fill="#072A5E" opacity=".15"/>
      <path d="M7 26.5l13-5.2 13 5.2v3.6L20 35.3 7 30.1v-3.6z" fill="#93C5FD"/>
      <path d="M20 20.4l13 5.2-13 5.2-13-5.2 13-5.2z" fill="url(#gnh_tile)" stroke="#BFDBFE" stroke-width="1"/>
      <ellipse cx="20" cy="25.6" rx="4.2" ry="1.6" fill="#072A5E" opacity=".18"/>
      <path d="M20 5.5a7.2 7.2 0 00-7.2 7.2c0 5.4 7.2 12.6 7.2 12.6s7.2-7.2 7.2-12.6A7.2 7.2 0 0020 5.5z" fill="url(#gnh_pin3d)"/>
      <circle cx="20" cy="12.5" r="2.8" fill="#FFFFFF"/>
      <path d="M15.4 9.5a5 5 0 014.4-2.4" stroke="#FFE4E6" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
    </svg>`,

    bookTable: `<svg viewBox="0 0 40 40" width="44" height="44" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gnh_tbl_top" x1="8" y1="16" x2="32" y2="25" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FDE68A"/><stop offset="100%" stop-color="#F59E0B"/></linearGradient>
        <linearGradient id="gnh_tbl_leg" x1="18" y1="22" x2="22" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#EA580C"/><stop offset="100%" stop-color="#9A3412"/></linearGradient>
        <linearGradient id="gnh_res_card" x1="14" y1="7" x2="26" y2="18" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FB923C"/><stop offset="100%" stop-color="#0052CC"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.8" rx="11" ry="2.4" fill="#7C2D12" opacity=".18"/>
      <ellipse cx="20" cy="31.5" rx="7.5" ry="2.5" fill="url(#gnh_tbl_leg)"/>
      <rect x="18.2" y="21.5" width="3.6" height="10" rx="1.4" fill="url(#gnh_tbl_leg)"/>
      <ellipse cx="20" cy="20.2" rx="13" ry="4.8" fill="#D97706"/>
      <ellipse cx="20" cy="19" rx="13" ry="4.6" fill="url(#gnh_tbl_top)"/>
      <path d="M13.5 18.2l2.5-8.5h8l2.5 8.5H13.5z" fill="#FFF7ED" stroke="#FDBA74" stroke-width=".9"/>
      <path d="M14.5 17.5l2.2-7.8h6.6l2.2 7.8H14.5z" fill="url(#gnh_res_card)"/>
      <path d="M18 13.8l1.6 1.6 3.1-3.2" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    colAll: `<svg viewBox="0 0 40 40" width="38" height="38" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gnh_tag3d" x1="11" y1="7" x2="28" y2="25" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FB923C"/><stop offset="100%" stop-color="#EA580C"/></linearGradient>
        <linearGradient id="gnh_base_b" x1="8" y1="24" x2="32" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#60A5FA"/><stop offset="100%" stop-color="#0052CC"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34" rx="12" ry="2.4" fill="#072A5E" opacity=".15"/>
      <ellipse cx="20" cy="28" rx="12.5" ry="4" fill="url(#gnh_base_b)"/>
      <ellipse cx="20" cy="27.2" rx="9.5" ry="2.4" fill="#EFF6FF"/>
      <path d="M13.5 9.5a2.5 2.5 0 012.5-2.5h7.2l5 5.2v9.5a2.5 2.5 0 01-2.5 2.5H16a2.5 2.5 0 01-2.5-2.5V9.5z" fill="url(#gnh_tag3d)"/>
      <circle cx="24" cy="11.5" r="1.4" fill="#FFF7ED"/>
      <circle cx="17.8" cy="14.5" r="1.5" fill="#FFFFFF"/>
      <circle cx="23.2" cy="19.5" r="1.5" fill="#FFFFFF"/>
      <path d="M23.2 14.3l-5.4 5.4" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`,

    colBig: `<svg viewBox="0 0 40 40" width="38" height="38" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gnh_dome_g" x1="10" y1="7" x2="28" y2="20" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#60A5FA"/><stop offset="100%" stop-color="#0052CC"/></linearGradient>
        <linearGradient id="gnh_roast" x1="13" y1="18" x2="27" y2="28" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FBBF24"/><stop offset="100%" stop-color="#D97706"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34" rx="12.5" ry="2.4" fill="#072A5E" opacity=".15"/>
      <ellipse cx="20" cy="28.2" rx="13" ry="4.2" fill="#1E40AF"/>
      <ellipse cx="20" cy="27.3" rx="10.2" ry="2.7" fill="#FFFFFF"/>
      <circle cx="14.2" cy="26" r="2.6" fill="#22C55E"/>
      <circle cx="25.8" cy="26" r="2.6" fill="#EF4444"/>
      <ellipse cx="20" cy="24.2" rx="6.8" ry="3.8" fill="url(#gnh_roast)"/>
      <g transform="rotate(-14 14 18)">
        <circle cx="20" cy="8.5" r="2" fill="#072A5E"/>
        <path d="M10 18.5a10 10 0 0120 0H10z" fill="url(#gnh_dome_g)"/>
        <rect x="9" y="17.8" width="22" height="2.2" rx="1.1" fill="#93C5FD"/>
      </g>
    </svg>`,

    colNight: `<svg viewBox="0 0 40 40" width="38" height="38" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gnh_party" x1="9" y1="14" x2="18" y2="30" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#072A5E"/></linearGradient>
        <linearGradient id="gnh_drink" x1="20" y1="10" x2="31" y2="25" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FB923C"/><stop offset="100%" stop-color="#E11D48"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.2" rx="11.5" ry="2.3" fill="#072A5E" opacity=".15"/>
      <path d="M9 28.5l4-13.5 8 7-12 6.5z" fill="url(#gnh_party)"/>
      <path d="M13 15l8 7" stroke="#FACC15" stroke-width="2" stroke-linecap="round"/>
      <circle cx="15" cy="9.5" r="1.5" fill="#FACC15"/>
      <circle cx="20.5" cy="8" r="1.3" fill="#3B82F6"/>
      <circle cx="29" cy="11.5" r="2.6" fill="#FDBA74"/>
      <path d="M18.5 13h13l-4.5 9.2a2.4 2.4 0 01-4 0L18.5 13z" fill="url(#gnh_drink)"/>
      <path d="M25 22.8v7.4M21.5 30.2h7" stroke="#0052CC" stroke-width="2" stroke-linecap="round"/>
      <path d="M20.8 15h8.4" stroke="#FFF7ED" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>
    </svg>`,

    martBasket: `<svg viewBox="0 0 40 40" width="38" height="38" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gnh_m_bsk" x1="8" y1="17" x2="32" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="60%" stop-color="#0052CC"/><stop offset="100%" stop-color="#072A5E"/></linearGradient>
        <linearGradient id="gnh_m_pine" x1="20" y1="9" x2="28" y2="20" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FDE047"/><stop offset="100%" stop-color="#EA580C"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="11.5" ry="2.5" fill="#072A5E" opacity=".15"/>
      <rect x="11" y="9" width="6.2" height="11" rx="2.2" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="1"/>
      <rect x="12.2" y="7.5" width="3.8" height="2" rx=".8" fill="#EF4444"/>
      <path d="M22 10.5c1.8-2.5 4.6-2.5 5.6 0l-2.8 2.2-2.8-2.2z" fill="#16A34A"/>
      <ellipse cx="24.8" cy="15.5" rx="4.2" ry="5" fill="url(#gnh_m_pine)"/>
      <circle cx="17.8" cy="15.5" r="3.2" fill="#22C55E"/>
      <path d="M7.5 17.5h25l-2.3 13a2.6 2.6 0 01-2.6 2.1H12.4a2.6 2.6 0 01-2.6-2.1l-2.3-13z" fill="url(#gnh_m_bsk)"/>
      <rect x="6.5" y="16" width="27" height="3.2" rx="1.6" fill="#60A5FA"/>
      <path d="M14 22.5v6M20 22.5v6M26 22.5v6" stroke="#DBEAFE" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
    </svg>`,

    mallBag: `<svg viewBox="0 0 40 40" width="38" height="38" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gnh_mall_b" x1="9" y1="14" x2="31" y2="33" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#DBEAFE"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="11" ry="2.4" fill="#072A5E" opacity=".14"/>
      <rect x="13" y="8" width="4.8" height="10" rx="1.6" fill="#F97316"/>
      <rect x="19" y="7" width="5.2" height="11" rx="1.8" fill="#0052CC"/>
      <circle cx="25.5" cy="12" r="3.4" fill="#FACC15"/>
      <path d="M9.5 15h21l-1.8 15.2a2.5 2.5 0 01-2.5 2.2H13.8a2.5 2.5 0 01-2.5-2.2L9.5 15z" fill="url(#gnh_mall_b)" stroke="#0052CC" stroke-width="1.5"/>
      <path d="M15.2 15.2v2.4a4.8 4.8 0 009.6 0v-2.4" stroke="#072A5E" stroke-width="2" stroke-linecap="round"/>
      <path d="M13 21.5h14" stroke="#93C5FD" stroke-width="1.3" stroke-linecap="round"/>
    </svg>`,

    supermarket: `<svg viewBox="0 0 40 40" width="38" height="38" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gnh_sup_body" x1="8" y1="17" x2="32" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#E2E8F0"/></linearGradient>
        <linearGradient id="gnh_sup_roof" x1="7" y1="8" x2="33" y2="17" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FB7185"/><stop offset="100%" stop-color="#DC2626"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="12" ry="2.4" fill="#072A5E" opacity=".15"/>
      <rect x="9" y="15" width="22" height="17" rx="2.8" fill="url(#gnh_sup_body)" stroke="#CBD5E1" stroke-width="1"/>
      <path d="M6.5 14.5l2.5-6h22l2.5 6a2.8 2.8 0 01-5.5.8 2.8 2.8 0 01-5.3 0 2.8 2.8 0 01-5.4 0 2.8 2.8 0 01-5.3 0 2.8 2.8 0 01-5.5-.8z" fill="url(#gnh_sup_roof)"/>
      <rect x="13" y="21" width="14" height="11" rx="2" fill="#DBEAFE" stroke="#0052CC" stroke-width="1.2"/>
      <circle cx="28" cy="11" r="4" fill="#0052CC"/>
      <text x="28" y="13" text-anchor="middle" font-size="6.2" font-weight="900" fill="#FFFFFF" font-family="Plus Jakarta Sans,sans-serif">%</text>
    </svg>`,

    convenience: `<svg viewBox="0 0 40 40" width="38" height="38" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gnh_conv_btl" x1="19" y1="7" x2="29" y2="26" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#60A5FA"/><stop offset="100%" stop-color="#0052CC"/></linearGradient>
        <linearGradient id="gnh_conv_sw" x1="8" y1="18" x2="22" y2="30" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FEF08A"/><stop offset="100%" stop-color="#F59E0B"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="12" ry="2.4" fill="#072A5E" opacity=".15"/>
      <rect x="21" y="11" width="9" height="18" rx="3" fill="url(#gnh_conv_btl)"/>
      <rect x="23" y="7.5" width="5" height="3.5" rx="1.2" fill="#072A5E"/>
      <rect x="21.5" y="16" width="8" height="7" fill="#EFF6FF"/>
      <path d="M8 29l9-12 7 12H8z" fill="url(#gnh_conv_sw)" stroke="#B45309" stroke-width="1" stroke-linejoin="round"/>
      <path d="M10.5 26h11" stroke="#22C55E" stroke-width="2" stroke-linecap="round"/>
      <path d="M10.5 23.8h9" stroke="#EF4444" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="12" cy="11" r="4" fill="#FACC15"/>
      <path d="M12.4 8.5l-1.8 2.6h1.5l-.6 2.4 2-2.7h-1.5l.4-2.3z" fill="#78350F"/>
    </svg>`,

    promoBeauty: `<svg viewBox="0 0 40 40" width="42" height="42" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gnh_pb_lip" x1="11" y1="8" x2="18" y2="22" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FB7185"/><stop offset="100%" stop-color="#E11D48"/></linearGradient>
        <linearGradient id="gnh_pb_case" x1="17" y1="18" x2="32" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FDE68A"/><stop offset="100%" stop-color="#F97316"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="12" ry="2.4" fill="#072A5E" opacity=".14"/>
      <path d="M11.5 12l4.5-3.2v9.2h-4.5V12z" fill="url(#gnh_pb_lip)"/>
      <rect x="10.2" y="17.5" width="7" height="12.5" rx="1.8" fill="#072A5E"/>
      <rect x="10.2" y="17.5" width="7" height="3.2" rx="1" fill="#FACC15"/>
      <circle cx="24.5" cy="24.5" r="7.5" fill="url(#gnh_pb_case)" stroke="#FFFFFF" stroke-width="1.2"/>
      <circle cx="24.5" cy="24.5" r="4.6" fill="#FDA4AF"/>
    </svg>`,

    promoTech: `<svg viewBox="0 0 40 40" width="42" height="42" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gnh_pt_arc" x1="8" y1="7" x2="32" y2="26" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#60A5FA"/><stop offset="100%" stop-color="#0052CC"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="11.5" ry="2.4" fill="#072A5E" opacity=".15"/>
      <path d="M10 22v-2a10 10 0 0120 0v2" stroke="url(#gnh_pt_arc)" stroke-width="3.6" stroke-linecap="round"/>
      <rect x="7" y="19.5" width="6.2" height="11" rx="3.1" fill="#072A5E"/>
      <rect x="26.8" y="19.5" width="6.2" height="11" rx="3.1" fill="#072A5E"/>
      <rect x="9" y="21.5" width="3.2" height="7" rx="1.6" fill="#93C5FD"/>
      <rect x="27.8" y="21.5" width="3.2" height="7" rx="1.6" fill="#93C5FD"/>
      <circle cx="30" cy="11" r="4.2" fill="#F97316"/>
      <path d="M28.2 11l1.2 1.2 2.4-2.4" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

    promoDrinks: `<svg viewBox="0 0 40 40" width="42" height="42" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gnh_pd_cup" x1="12" y1="13" x2="28" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FDE047"/><stop offset="55%" stop-color="#FB923C"/><stop offset="100%" stop-color="#EA580C"/></linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="9.5" ry="2.4" fill="#072A5E" opacity=".14"/>
      <path d="M22 6l4-1.5-2.5 10" stroke="#0052CC" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M12.5 15h15l-2.1 15.5a2.2 2.2 0 01-2.2 1.9h-6.4a2.2 2.2 0 01-2.2-1.9L12.5 15z" fill="url(#gnh_pd_cup)"/>
      <ellipse cx="20" cy="15" rx="8.2" ry="2.6" fill="#DBEAFE" stroke="#3B82F6" stroke-width="1.2"/>
      <circle cx="17" cy="24" r="1.4" fill="#7C2D12" opacity=".7"/>
      <circle cx="21" cy="27" r="1.4" fill="#7C2D12" opacity=".7"/>
      <circle cx="23" cy="22" r="1.4" fill="#7C2D12" opacity=".7"/>
    </svg>`,

    promoFresh: `<svg viewBox="0 0 40 40" width="42" height="42" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="gnh_pf_app" cx="38%" cy="32%" r="65%"><stop offset="0%" stop-color="#FDA4AF"/><stop offset="55%" stop-color="#E11D48"/><stop offset="100%" stop-color="#9F1239"/></radialGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="10.5" ry="2.4" fill="#072A5E" opacity=".14"/>
      <path d="M20 12.5c0-3 1.5-5 3.5-6" stroke="#78350F" stroke-width="2" stroke-linecap="round"/>
      <path d="M21.5 10.5c2.2-3 6-2.5 7 0-2 2.2-5 2-7 0z" fill="#22C55E"/>
      <path d="M20 13.5c-4.5-2.2-10 1.2-10 7.6 0 6.2 4.3 11.4 8 11.4 1.1 0 1.6-.5 2-.5s.9.5 2 .5c3.7 0 8-5.2 8-11.4 0-6.4-5.5-9.8-10-7.6z" fill="url(#gnh_pf_app)"/>
      <path d="M14 17.5c-1.2 1.6-1.4 4-.9 5.5" stroke="#FFE4E6" stroke-width="1.7" stroke-linecap="round" opacity=".75"/>
    </svg>`,

    dineFallback: `<svg viewBox="0 0 40 40" width="38" height="38" fill="none" aria-hidden="true">
      <defs><linearGradient id="gnh_df" x1="9" y1="9" x2="31" y2="30" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#60A5FA"/><stop offset="100%" stop-color="#0052CC"/></linearGradient></defs>
      <ellipse cx="20" cy="28" rx="12.5" ry="3.8" fill="#072A5E" opacity=".2"/>
      <path d="M9.5 22a10.5 10.5 0 0121 0h-21z" fill="url(#gnh_df)"/>
      <circle cx="20" cy="9.5" r="2.2" fill="#F97316"/>
      <rect x="8.5" y="21.5" width="23" height="2.4" rx="1.2" fill="#93C5FD"/>
    </svg>`,

    giftFallback: `<svg viewBox="0 0 40 40" width="38" height="38" fill="none" aria-hidden="true">
      <defs><linearGradient id="gnh_gf" x1="8" y1="14" x2="32" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#072A5E"/></linearGradient></defs>
      <rect x="8.5" y="15.5" width="23" height="16.5" rx="3" fill="url(#gnh_gf)"/>
      <rect x="7.5" y="13" width="25" height="4.8" rx="1.8" fill="#2563EB"/>
      <rect x="17.8" y="13" width="4.4" height="19" fill="#FACC15"/>
      <rect x="8.5" y="22" width="23" height="3.6" fill="#FACC15"/>
    </svg>`,

    hotelFallback: `<svg viewBox="0 0 40 40" width="38" height="38" fill="none" aria-hidden="true">
      <defs><linearGradient id="gnh_hf" x1="10" y1="8" x2="30" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#0052CC"/></linearGradient></defs>
      <rect x="10" y="9" width="20" height="23" rx="3" fill="url(#gnh_hf)"/>
      <rect x="13.5" y="13" width="4" height="3.5" rx=".8" fill="#EFF6FF"/>
      <rect x="22.5" y="13" width="4" height="3.5" rx=".8" fill="#EFF6FF"/>
      <rect x="13.5" y="19" width="4" height="3.5" rx=".8" fill="#EFF6FF"/>
      <rect x="22.5" y="19" width="4" height="3.5" rx=".8" fill="#EFF6FF"/>
      <rect x="17" y="26" width="6" height="6" rx="1" fill="#FACC15"/>
    </svg>`,

    photoFallback: `<svg viewBox="0 0 40 40" width="38" height="38" fill="none" aria-hidden="true">
      <rect x="6" y="11" width="28" height="20" rx="4" fill="#0052CC"/>
      <path d="M14 11l2-3h8l2 3" fill="#072A5E"/>
      <circle cx="20" cy="21" r="6" fill="#DBEAFE" stroke="#FFFFFF" stroke-width="1.6"/>
      <circle cx="20" cy="21" r="2.6" fill="#072A5E"/>
    </svg>`,

    // Bespoke circular restaurant brand emblem badges (Grab Dine Out style)
    brand_dookki: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#FFF1F2" stroke="#E11D48" stroke-width="2"/>
      <circle cx="26" cy="26" r="21.5" fill="#E11D48"/>
      <path d="M16 21c0-3 4.5-5 10-5s10 2 10 5H16z" fill="#FEF08A"/>
      <text x="26" y="31.5" text-anchor="middle" font-size="9" font-weight="900" fill="#FFFFFF" font-family="Plus Jakarta Sans,sans-serif" letter-spacing="0.4">DOOKKI</text>
      <path d="M18 35h16" stroke="#FDA4AF" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`,

    brand_kichi: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#FEF2F2" stroke="#DC2626" stroke-width="2"/>
      <circle cx="26" cy="26" r="21" fill="#DC2626"/>
      <circle cx="26" cy="26" r="16.5" stroke="#FDE047" stroke-width="1.4" stroke-dasharray="4 3"/>
      <text x="26" y="25" text-anchor="middle" font-size="9.5" font-weight="900" fill="#FEF08A" font-family="Plus Jakarta Sans,sans-serif">KICHI</text>
      <text x="26" y="34" text-anchor="middle" font-size="6.8" font-weight="800" fill="#FFFFFF" font-family="Plus Jakarta Sans,sans-serif">HOTPOT</text>
    </svg>`,

    brand_quanbui: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#FFFFFF" stroke="#15803D" stroke-width="2.2"/>
      <path d="M14 25h24a12 12 0 01-24 0z" fill="#15803D"/>
      <path d="M18 14l5 10M34 14l-5 10" stroke="#78350F" stroke-width="1.8" stroke-linecap="round"/>
      <text x="26" y="21.5" text-anchor="middle" font-size="7.5" font-weight="900" fill="#14532D" font-family="Plus Jakarta Sans,sans-serif">QUÁN BỤI</text>
      <text x="26" y="32" text-anchor="middle" font-size="5.5" font-weight="700" fill="#ECFDF5" font-family="Plus Jakarta Sans,sans-serif">VIETNAMESE</text>
    </svg>`,

    brand_baoz: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#FACC15" stroke="#15803D" stroke-width="2.2"/>
      <text x="26" y="24" text-anchor="middle" font-size="10.5" font-weight="900" fill="#9A3412" font-family="Plus Jakarta Sans,sans-serif">BAOZ</text>
      <text x="26" y="33" text-anchor="middle" font-size="7.2" font-weight="800" fill="#78350F" font-family="Plus Jakarta Sans,sans-serif">DIMSUM</text>
    </svg>`,

    brand_longwang: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#FFFFFF" stroke="#0052CC" stroke-width="2.2"/>
      <circle cx="26" cy="20.5" r="8.5" stroke="#072A5E" stroke-width="3.2"/>
      <path d="M23 11l3 3.5 3-3.5" stroke="#0052CC" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="26" y="36" text-anchor="middle" font-size="6.4" font-weight="900" fill="#072A5E" font-family="Plus Jakarta Sans,sans-serif">LONG WANG</text>
    </svg>`,

    // GoMall crisp brand emblem marks
    mall_pharmacity: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#0052CC"/>
      <path d="M23 15h6v6h6v6h-6v6h-6v-6h-6v-6h6v-6z" fill="#22C55E" stroke="#FFFFFF" stroke-width="1.2"/>
      <text x="26" y="42.5" text-anchor="middle" font-size="5.6" font-weight="800" fill="#FFFFFF" font-family="Plus Jakarta Sans,sans-serif">PHARMA</text>
    </svg>`,

    mall_lotte: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#E11D48"/>
      <rect x="13" y="18" width="26" height="16" rx="4" fill="#FFFFFF"/>
      <text x="26" y="29" text-anchor="middle" font-size="8.2" font-weight="900" fill="#E11D48" font-family="Plus Jakarta Sans,sans-serif">LOTTE</text>
    </svg>`,

    mall_longchau: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#1D4ED8"/>
      <circle cx="26" cy="26" r="19" stroke="#93C5FD" stroke-width="1.5"/>
      <text x="26" y="24.5" text-anchor="middle" font-size="8" font-weight="900" fill="#FFFFFF" font-family="Plus Jakarta Sans,sans-serif">LONG</text>
      <text x="26" y="34" text-anchor="middle" font-size="7.5" font-weight="800" fill="#FDE047" font-family="Plus Jakarta Sans,sans-serif">CHÂU</text>
    </svg>`,

    mall_guardian: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#F97316"/>
      <circle cx="26" cy="22" r="8" fill="#FFFFFF"/>
      <path d="M23 22h6M26 19v6" stroke="#F97316" stroke-width="2.4" stroke-linecap="round"/>
      <text x="26" y="40" text-anchor="middle" font-size="6.4" font-weight="900" fill="#FFFFFF" font-family="Plus Jakarta Sans,sans-serif">guardian</text>
    </svg>`,

    mall_go: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#DC2626"/>
      <text x="26" y="32" text-anchor="middle" font-size="16" font-weight="900" fill="#FFFFFF" font-family="Plus Jakarta Sans,sans-serif">GO!</text>
    </svg>`,

    mall_kingfood: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#EA580C"/>
      <path d="M18 19l4-4 4 4 4-4 4 4v4H18v-4z" fill="#FEF08A"/>
      <text x="26" y="33.5" text-anchor="middle" font-size="7.6" font-weight="900" fill="#FFFFFF" font-family="Plus Jakarta Sans,sans-serif">Kingfood</text>
    </svg>`,

    mall_family: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#FFFFFF" stroke="#0284C7" stroke-width="2"/>
      <rect x="8" y="13" width="36" height="6" rx="3" fill="#22C55E"/>
      <rect x="8" y="33" width="36" height="6" rx="3" fill="#0284C7"/>
      <text x="26" y="29" text-anchor="middle" font-size="8.2" font-weight="900" fill="#072A5E" font-family="Plus Jakarta Sans,sans-serif">FamilyMart</text>
    </svg>`,

    mall_ankhang: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#16A34A"/>
      <circle cx="26" cy="20" r="6.5" fill="#FEF08A"/>
      <text x="26" y="37" text-anchor="middle" font-size="6.8" font-weight="900" fill="#FFFFFF" font-family="Plus Jakarta Sans,sans-serif">AN KHANG</text>
    </svg>`,

    mall_711: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
      <rect x="11" y="13" width="30" height="5" rx="2.5" fill="#F97316"/>
      <text x="26" y="31" text-anchor="middle" font-size="13.5" font-weight="900" fill="#15803D" font-family="Plus Jakarta Sans,sans-serif">7-11</text>
      <rect x="11" y="35" width="30" height="4.5" rx="2.2" fill="#DC2626"/>
    </svg>`,

    mall_avakids: `<svg viewBox="0 0 52 52" width="52" height="52" fill="none" aria-hidden="true">
      <circle cx="26" cy="26" r="25" fill="#0F766E"/>
      <circle cx="26" cy="21" r="7.5" fill="#FDE047"/>
      <text x="26" y="38" text-anchor="middle" font-size="7.2" font-weight="900" fill="#FFFFFF" font-family="Plus Jakarta Sans,sans-serif">AVAKids</text>
    </svg>`
  };

  // Crisp inline vector UI mini-icons (14px–16px)
  const UI_SVGS = {
    sliders: `<span class="gnUiSvg"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg></span>`,
    pin: `<span class="gnUiSvg"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-11.5a7 7 0 10-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></span>`,
    pot: `<span class="gnUiSvg"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h16v4a5 5 0 01-5 5H9a5 5 0 01-5-5v-4z"/><path d="M2 11h20M9 4v3M12 3v4M15 4v3"/></svg></span>`,
    wine: `<span class="gnUiSvg"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8l1 6a5 5 0 01-10 0l1-6zM12 14v7M8 21h8"/></svg></span>`,
    bolt: `<span class="gnUiSvg"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg></span>`,
    utensils: `<span class="gnUiSvg"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v7a3 3 0 006 0V3M9 3v18M18 3v18M18 3a4 4 0 00-4 4v5h4"/></svg></span>`,
    scooter: `<span class="gnUiSvg"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0052cc" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/><path d="M6.5 15l3.5-5h4l2 5M14 10l-1-4h3"/></svg></span>`,
    spark: `<span class="gnUiSvg" style="color:#0052cc;"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.2 6.2L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.8L12 2z"/></svg></span>`,
    user: `<span class="gnUiSvg"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0114 0"/></svg></span>`,
    verified: `<span class="gnUiSvg" style="color:#0052cc;"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.3 2.3 4.7-4.8" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`,
    eye: `<span class="gnUiSvg"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.6"/></svg></span>`,
    clock: `<span class="gnUiSvg" style="color:#0052cc;"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg></span>`,
    instagram: `<span class="gnUiSvg" style="color:#e11d48;"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor"/></svg></span>`,
    facebook: `<span class="gnUiSvg" style="color:#0052cc;"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.4V21h3.1z"/></svg></span>`,
    checkPin: `<span class="gnUiSvg" style="color:#0052cc;"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.3 2.3 4.7-4.8"/></svg></span>`
  };

  function imgBox(url, alt, extraCls = '', fallbackKey = 'dineFallback', innerHtml = '') {
    const fallbackIcon = HUB_SVGS[fallbackKey] || HUB_SVGS.dineFallback;
    return `
      <div class="gnImgFrame ${extraCls}">
        <img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer"
             onerror="this.style.display='none';this.parentElement.classList.add('is-fallback');">
        <div class="gnImgFallback" aria-hidden="true">
          ${fallbackIcon}
          <span>${esc(alt)}</span>
        </div>
        ${innerHtml}
      </div>`;
  }

  const SVG_BACK = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
  const SVG_HEART = (filled) =>
    `<svg width="19" height="19" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 000-7.8z"/></svg>`;
  const SVG_ORDERS = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>`;
  const SVG_SEARCH = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.3" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>`;
  const SVG_SHARE = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>`;

  // ---------- 1. Curated Datasets with Unsplash Photography ----------
  const DINE_CIRCLES = [
    { id: 'col_all', label: 'Mọi Ưu Đãi & Đặt Bàn', kind: 'cat', color: '#ffedd5', svgKey: 'colAll' },
    { id: 'col_big', label: 'Nhà Hàng Đãi Lớn', kind: 'cat', color: '#ebf3ff', svgKey: 'colBig' },
    { id: 'col_night', label: 'Đi Đu Đưa Đêm', kind: 'cat', color: '#fef3c7', svgKey: 'colNight' },
    { id: 'v_dookki', label: 'Dookki', kind: 'brand', bg: '#fff1f2', svgKey: 'brand_dookki' },
    { id: 'v_kichi', label: 'Kichi Kichi', kind: 'brand', bg: '#fef2f2', svgKey: 'brand_kichi' },
    { id: 'v_quanbui', label: 'Quán Bụi', kind: 'brand', bg: '#ecfdf5', svgKey: 'brand_quanbui' },
    { id: 'v_baoz', label: 'Baoz Dimsum', kind: 'brand', bg: '#fefce8', svgKey: 'brand_baoz' },
    { id: 'v_longwang', label: 'Long Wang', kind: 'brand', bg: '#eff6ff', svgKey: 'brand_longwang' }
  ];

  const DINE_FLASH_DEALS = [
    {
      venueId: 'v_novotel',
      off: '-50%',
      brand: 'Novotel Saigon Centre - Food Exchange',
      title: 'Tiệc Buffet Hải Sản Tối Cuối Tuần',
      price: 897447,
      oldPrice: 1794894,
      img: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=720&q=80'
    },
    {
      venueId: 'v_dookki',
      off: '-35%',
      brand: 'Dookki Buffet Topokki',
      title: 'Combo Buffet Lẩu Topokki 2 Người',
      price: 219000,
      oldPrice: 338000,
      img: 'https://images.unsplash.com/photo-1547928576-a4a33237cbc3?auto=format&fit=crop&w=720&q=80'
    },
    {
      venueId: 'v_kichi',
      off: '-25%',
      brand: 'Kichi Kichi Băng Chuyền',
      title: 'Buffet Lẩu Bò Mỹ Không Giới Hạn',
      price: 249000,
      oldPrice: 329000,
      img: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=720&q=80'
    }
  ];

  const VENUES = [
    {
      id: 'v_dookki',
      name: 'Dookki',
      branchTitle: 'Dookki Quận 12',
      branches: [
        { label: 'Quận 12', addr: '114-116 Nguyễn Ảnh Thủ, Hiệp Thành, Quận 12', dist: 1.7, lat: 10.8712, lng: 106.6258 },
        { label: 'Vạn Hạnh Mall Q.10', addr: '11 Sư Vạn Hạnh, Phường 12, Quận 10', dist: 6.4, lat: 10.7707, lng: 106.6699 },
        { label: 'Estella Place Q.2', addr: '88 Song Hành, An Phú, TP. Thủ Đức', dist: 9.8, lat: 10.8022, lng: 106.7478 }
      ],
      rating: 4.7,
      reviewsCount: 365,
      dist: 1.7,
      priceTier: '$$',
      cuisine: 'Món Hàn',
      hours: '10:30 AM - 10:00 PM',
      closingNote: 'Đang mở cửa · Đóng cửa lúc 22:00',
      acceptBooking: false,
      collections: ['col_all', 'col_big'],
      area: 'Quận 12',
      cover: 'https://images.unsplash.com/photo-1547928576-a4a33237cbc3?auto=format&fit=crop&w=1000&q=80',
      promoBar: 'Giảm 10% trên tổng hóa đơn',
      rightPromo: null,
      socialIg: '@dookki_vietnam',
      socialFb: 'fb.com/dookkiquan12',
      vouchers: [
        { id: 'dv1', title: 'Giảm 10% hoá đơn', sub: 'Giảm tối đa 150.000đ cho bàn từ 2 khách · Cả tuần', terms: 'Áp dụng thanh toán trực tiếp tại quầy qua GoNow Dine Out trước 21:30.' },
        { id: 'dv2', title: 'Tặng Vòng Phô Mai miễn phí', sub: 'Áp dụng nhóm 4 người lớn dùng vé Buffet 139K', terms: 'Xuất trình mã đặt chỗ GoNow cho nhân viên trước khi gọi nồi lẩu.' }
      ],
      menus: [
        { title: 'Bảng giá Buffet Topokki 139K', img: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=900&q=80' },
        { title: 'Quầy Sốt & Topping Hàn Quốc', img: 'https://images.unsplash.com/photo-1580651315530-69c8e0026377?auto=format&fit=crop&w=900&q=80' },
        { title: 'Món chiên & Chả cá Odeng', img: 'https://images.unsplash.com/photo-1626804475297-41608ea09aeb?auto=format&fit=crop&w=900&q=80' }
      ],
      reviews: [
        { user: 'Kiều Anh', time: '2 tuần trước', stars: 5, text: 'Mua hàng được nhân viên quán hỗ trợ tận răng luôn, quầy line châm đồ liên tục, vòng phô mai béo ngậy.' },
        { user: 'Minh Khang', time: '5 ngày trước', stars: 5, text: 'Quán rộng thoáng, pha sốt công thức Dookki siêu cuốn, áp mã GoNow giảm 10% cực hời.' },
        { user: 'Thảo Vy', time: '1 tháng trước', stars: 4, text: 'Buổi tối cuối tuần hơi đông nhưng nhân viên sắp bàn rất nhanh, gà rán giòn rụm.' }
      ],
      photos: [
        'https://images.unsplash.com/photo-1547928576-a4a33237cbc3?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1580651315530-69c8e0026377?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1626804475297-41608ea09aeb?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80'
      ],
      extraPhotosCount: 7,
      moment: {
        title: 'Nay thứ 3 mà quán siuuu đông lun ý nhưng quầy line full đồ...',
        excerpt: 'Mấy bạn nhớ quét mã GoNow trước khi thanh toán để được trừ thẳng 10% tổng bill nha, quá đã luôn!',
        author: 'Duyên Nguyễn',
        views: 155,
        img: 'https://images.unsplash.com/photo-1580651315530-69c8e0026377?auto=format&fit=crop&w=500&q=80'
      },
      similarIds: ['v_kichi', 'v_orifood']
    },
    {
      id: 'v_kichi',
      name: 'Kichi Kichi',
      branchTitle: 'Kichi Kichi - Nguyễn Ảnh Thủ Hiệp Thành',
      branches: [
        { label: 'Nguyễn Ảnh Thủ Q.12', addr: '214 Nguyễn Ảnh Thủ, Hiệp Thành, Quận 12', dist: 1.7, lat: 10.8732, lng: 106.6285 },
        { label: 'Vincom Quang Trung', addr: '190 Quang Trung, Gò Vấp', dist: 4.9, lat: 10.8292, lng: 106.6743 }
      ],
      rating: 4.5,
      reviewsCount: 240,
      dist: 1.7,
      priceTier: '$$$',
      cuisine: 'Lẩu Băng Chuyền',
      hours: '10:00 AM - 10:00 PM',
      closingNote: 'Đang mở cửa · Đóng cửa lúc 22:00',
      acceptBooking: true,
      collections: ['col_all', 'col_big'],
      area: 'Quận 12',
      cover: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1000&q=80',
      promoBar: 'Giảm 8% trên tổng hóa đơn',
      rightPromo: { top: 'Thưởng GoXu:', big: '5%', sub: 'Tổng hoá đơn · Áp dụng tích điểm' },
      socialIg: '@kichikichi.official',
      socialFb: 'fb.com/KichiKichiHotPotBar',
      vouchers: [
        { id: 'kv1', title: 'Giảm 8% trên tổng hóa đơn', sub: 'Áp dụng menu Buffet Bò Mỹ + Hải sản', terms: 'Không áp dụng ngày lễ Tết; cộng dồn GoXu 5%.' }
      ],
      menus: [
        { title: 'Menu Băng Chuyền 60+ Món Nhúng', img: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80' },
        { title: 'Nước Lẩu Tomyum & Nấm Collagen', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80' }
      ],
      reviews: [
        { user: 'Hoàng Nam', time: '4 ngày trước', stars: 5, text: 'Bò ba chỉ Mỹ lên băng chuyền đều, nước lẩu Tomyum đậm đà đúng vị.' },
        { user: 'Bảo Trâm', time: '1 tuần trước', stars: 4, text: 'Đặt bàn trước qua GoNow có chỗ ngồi góc yên tĩnh ngay.' }
      ],
      photos: [
        'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80'
      ],
      extraPhotosCount: 5,
      moment: {
        title: 'Đi ăn lẩu băng chuyền cuối tuần vừa nhanh vừa no căng bụng',
        excerpt: 'Hải sản tươi, rau nấm sạch sẽ, cộng thêm hoàn 5% GoXu về ví rất tiện.',
        author: 'Tuấn Kiệt',
        views: 98,
        img: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=500&q=80'
      },
      similarIds: ['v_dookki', 'v_orifood']
    },
    {
      id: 'v_tocotoco',
      name: 'ToCoToCo',
      branchTitle: 'ToCoToCo - 519A Lê Văn Khương',
      branches: [{ label: 'Lê Văn Khương Q.12', addr: '519A Lê Văn Khương, Hiệp Thành, Quận 12', dist: 0.5, lat: 10.8758, lng: 106.6311 }],
      rating: 4.5,
      reviewsCount: 749,
      dist: 0.5,
      priceTier: '$',
      cuisine: 'Trà Sữa',
      hours: '08:30 AM - 10:30 PM',
      closingNote: 'Đang mở cửa · Đóng cửa lúc 22:30',
      acceptBooking: false,
      collections: ['col_all', 'col_big'],
      area: 'Quận 12',
      cover: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=1000&q=80',
      promoBar: 'Giảm 20% trên tổng hóa đơn',
      rightPromo: null,
      socialIg: '@tocotoco_bubbletea',
      socialFb: 'fb.com/tocotocobubbletea',
      vouchers: [{ id: 'tv1', title: 'Giảm 20% toàn bộ trà trái cây & trà sữa', sub: 'Áp dụng cỡ L · Không giới hạn ly', terms: 'Dùng tại quán trong ngày.' }],
      menus: [{ title: 'Trà Xanh Nhài Mơ Mận & Trân Châu', img: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=900&q=80' }],
      reviews: [{ user: 'Ngọc Hân', time: '3 ngày trước', stars: 5, text: 'Xanh nhài mơ mận uống mát lịm, quán ngay gần nhà đi bộ 5 phút.' }],
      photos: [
        'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80'
      ],
      extraPhotosCount: 4,
      moment: {
        title: 'Mê mơ mận mát lạnh chiều hè giảm ngay 20% khi thanh toán Dine Out',
        excerpt: 'Đồ uống pha nhanh, không gian có máy lạnh học bài rất êm.',
        author: 'Lan Phương',
        views: 210,
        img: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=500&q=80'
      },
      similarIds: ['v_dookki', 'v_baoz']
    },
    {
      id: 'v_orifood',
      name: 'Orifood',
      branchTitle: 'Orifood - Aeon Mall Bình Dương Canary',
      branches: [{ label: 'Aeon Mall Canary', addr: '01 Đại lộ Bình Dương, Thuận An', dist: 8.8, lat: 10.9277, lng: 106.7105 }],
      rating: 4.6,
      reviewsCount: 192,
      dist: 8.8,
      priceTier: '$$',
      cuisine: 'Lẩu Nướng Hàn Quốc',
      hours: '10:00 AM - 10:00 PM',
      closingNote: 'Đang mở cửa · Đóng cửa lúc 22:00',
      acceptBooking: true,
      collections: ['col_all', 'col_big'],
      area: 'Bình Dương',
      cover: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1000&q=80',
      promoBar: 'Ưu đãi đến 15%',
      rightPromo: null,
      socialIg: '@orifood.bbq',
      socialFb: 'fb.com/orifoodbbq',
      vouchers: [{ id: 'ov1', title: 'Ưu đãi đến 15% Buffet Lẩu Nướng', sub: 'Buffet từ 149K - 289K đa dạng thịt nướng', terms: 'Áp dụng khi đặt bàn trước ít nhất 30 phút.' }],
      menus: [{ title: 'Combo Buffet Nướng 199K - 289K', img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80' }],
      reviews: [{ user: 'Quốc Bảo', time: '6 ngày trước', stars: 5, text: 'Thịt ướp đậm vị, có cả lẩu kim chi đi kèm rất đáng tiền.' }],
      photos: [
        'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80'
      ],
      extraPhotosCount: 3,
      moment: {
        title: 'Bàn nướng full topping ba chỉ bò & bạch tuộc sốt cay',
        excerpt: 'Đặt bàn trước trên GoNow không phải xếp hàng cuối tuần.',
        author: 'Hải Yến',
        views: 112,
        img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=500&q=80'
      },
      similarIds: ['v_dookki', 'v_kichi']
    },
    {
      id: 'v_sanfulou',
      name: 'San Fu Lou',
      branchTitle: 'San Fu Lou - Nhà Hàng Quảng Đông - Trương Định',
      branches: [{ label: 'Trương Định Q.3', addr: '195-197 Phan Xích Long / Trương Định, Q.3', dist: 9.5, lat: 10.7796, lng: 106.6894 }],
      rating: 4.4,
      reviewsCount: 174,
      dist: 9.5,
      priceTier: '$$$$',
      cuisine: 'Dim Sum',
      hours: '07:00 AM - 11:00 PM',
      closingNote: 'Đang mở cửa · Đóng cửa lúc 23:00',
      acceptBooking: true,
      collections: ['col_all', 'col_big'],
      area: 'Quận 3',
      cover: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1000&q=80',
      promoBar: 'Giảm 17% cho hóa đơn + 2 ưu đãi',
      rightPromo: null,
      socialIg: '@sanfulou.official',
      socialFb: 'fb.com/sanfulou',
      vouchers: [{ id: 'sv1', title: 'Giảm 17% hóa đơn Dim Sum & Vịt quay', sub: 'Tặng kèm trà Hoa Cúc ấm cho bàn từ 3 khách', terms: 'Áp dụng mọi khung giờ trừ lễ.' }],
      menus: [{ title: 'Thực đơn Dim Sum Quảng Đông', img: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=80' }],
      reviews: [{ user: 'Thanh Hà', time: '1 tuần trước', stars: 5, text: 'Há cảo tôm tươi vỏ mỏng, vịt quay Bắc Kinh da giòn chuẩn vị.' }],
      photos: [
        'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80'
      ],
      extraPhotosCount: 8,
      moment: {
        title: 'Không gian đèn lồng Quảng Đông ấm cúng rất hợp đi ăn gia đình',
        excerpt: 'Xửng dimsum hấp nóng tại bàn, phục vụ cực kỳ chu đáo.',
        author: 'Minh Thư',
        views: 184,
        img: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=500&q=80'
      },
      similarIds: ['v_baoz', 'v_longwang']
    },
    {
      id: 'v_quanbui',
      name: 'Quán Bụi Heritage',
      branchTitle: 'Quán Bụi Heritage - Trần Cao Vân - Traditional Vietnamese',
      branches: [{ label: 'Trần Cao Vân Q.1', addr: '19 Ngô Văn Năm / Trần Cao Vân, Quận 1', dist: 13.2, lat: 10.7834, lng: 106.6975 }],
      rating: 4.7,
      reviewsCount: 158,
      dist: 13.2,
      priceTier: '$$$$',
      cuisine: 'Món Việt',
      hours: '07:00 AM - 11:00 PM',
      closingNote: 'Đang mở cửa · Đóng cửa lúc 23:00',
      acceptBooking: true,
      collections: ['col_all', 'col_big'],
      area: 'Quận 1',
      cover: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80',
      promoBar: 'Ưu đãi đến 12%',
      rightPromo: null,
      socialIg: '@quanbui_restaurant',
      socialFb: 'fb.com/quanbuirestaurant',
      vouchers: [{ id: 'qb1', title: 'Ưu đãi đến 12% Mâm Cơm Nhà Truyền Thống', sub: 'Áp dụng dùng bữa trưa & tối', terms: 'Đặt bàn trước giữ chỗ đẹp.' }],
      menus: [{ title: 'Cơm Nhà Ba Miền & Đặc Sản Việt', img: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80' }],
      reviews: [{ user: 'Đức Huy', time: '2 tuần trước', stars: 5, text: 'Kiến trúc gỗ Đông Dương sang trọng, cá kho tộ & canh chua rất ngon.' }],
      photos: [
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80'
      ],
      extraPhotosCount: 6,
      moment: {
        title: 'Tiếp khách nước ngoài ở Quán Bụi vừa sang vừa chuẩn vị cơm Việt',
        excerpt: 'Không gian cổ điển yên tĩnh ngay trung tâm Quận 1.',
        author: 'Hoàng Long',
        views: 132,
        img: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=500&q=80'
      },
      similarIds: ['v_sanfulou', 'v_novotel']
    },
    {
      id: 'v_pasteur',
      name: 'Pasteur Street Craft Beer',
      branchTitle: 'Pasteur Street Craft Beer - Hoàng Sa Taproom',
      branches: [{ label: 'Hoàng Sa Q.1', addr: '144 Pasteur / Hoàng Sa, Quận 1', dist: 11.7, lat: 10.7885, lng: 106.6962 }],
      rating: 5.0,
      reviewsCount: 89,
      dist: 11.7,
      priceTier: '$$$$',
      cuisine: 'Craft Beer & Món Âu',
      hours: '04:00 PM - 01:00 AM',
      closingNote: 'Đang mở cửa · Đóng cửa lúc 01:00',
      acceptBooking: true,
      collections: ['col_all', 'col_night'],
      area: 'Quận 1',
      cover: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1000&q=80',
      promoBar: 'Giảm 10% cho hóa đơn từ 500.000đ',
      rightPromo: null,
      socialIg: '@pasteurstreetbrewing',
      socialFb: 'fb.com/PasteurStreetBrewing',
      vouchers: [{ id: 'pv1', title: 'Giảm 10% hóa đơn trên 500K + Tặng khoai chiên', sub: 'Áp dụng khung giờ Happy Hour & tối', terms: 'Không uống rượu bia khi tự lái xe — hãy đặt GoCar về nhà!' }],
      menus: [{ title: 'Flight 6 Vị Bia Thủ Công & Burger', img: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=80' }],
      reviews: [{ user: 'Anh Khoa', time: '3 ngày trước', stars: 5, text: 'Jasmine IPA thơm nức, cánh gà sốt BBQ và burger bò siêu ngon.' }],
      photos: [
        'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&w=800&q=80'
      ],
      extraPhotosCount: 4,
      moment: {
        title: 'Đi đu đưa đêm chill nhẹ cùng hội bạn cuối tuần bên bờ kênh Nhiêu Lộc',
        excerpt: 'Menu đồ nhắm đa dạng, đặt GoCar 2 chiều ngay trong GoNow.',
        author: 'Gia Huy',
        views: 176,
        img: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=500&q=80'
      },
      similarIds: ['v_novotel', 'v_quanbui']
    },
    {
      id: 'v_baoz',
      name: 'Baoz Dimsum',
      branchTitle: 'Baoz Dimsum - Nguyễn Tri Phương Q.5',
      branches: [{ label: 'Nguyễn Tri Phương Q.5', addr: '88 Nguyễn Tri Phương, Quận 5', dist: 7.4, lat: 10.7574, lng: 106.6709 }],
      rating: 4.8,
      reviewsCount: 512,
      dist: 7.4,
      priceTier: '$$$',
      cuisine: 'Dim Sum & Món Hoa',
      hours: '06:30 AM - 10:30 PM',
      closingNote: 'Đang mở cửa · Đóng cửa lúc 22:30',
      acceptBooking: true,
      collections: ['col_all', 'col_big'],
      area: 'Quận 5',
      cover: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1000&q=80',
      promoBar: 'Giảm 15% Combo Gia Đình',
      rightPromo: null,
      socialIg: '@baozdimsum',
      socialFb: 'fb.com/baozdimsum',
      vouchers: [{ id: 'bv1', title: 'Giảm 15% tổng hóa đơn từ 600K', sub: 'Tặng bánh bao kim sa chảy', terms: 'Áp dụng dùng tại chỗ.' }],
      menus: [{ title: 'Dimsum Thượng Hạng & Mì Vịt Tiềm', img: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80' }],
      reviews: [{ user: 'Tuyết Nhi', time: '5 ngày trước', stars: 5, text: 'Bánh bao kim sa tan chảy, chân gà hấp tàu xì mềm rục cực ngon.' }],
      photos: [
        'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'
      ],
      extraPhotosCount: 9,
      moment: {
        title: 'Ăn sáng Dim Sum nóng hổi tại Baoz lúc 8h sáng không cần chờ',
        excerpt: 'Đặt bàn trước trên GoNow giữ tầng lửng máy lạnh rất thoải mái.',
        author: 'Châu Anh',
        views: 204,
        img: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=500&q=80'
      },
      similarIds: ['v_sanfulou', 'v_longwang']
    },
    {
      id: 'v_longwang',
      name: 'Long Wang',
      branchTitle: 'Long Wang - Lẩu Hấp Thủy Nhiệt Hồng Kông',
      branches: [{ label: 'Sư Vạn Hạnh Q.10', addr: '539 Sư Vạn Hạnh, Quận 10', dist: 6.2, lat: 10.7728, lng: 106.6684 }],
      rating: 4.8,
      reviewsCount: 318,
      dist: 6.2,
      priceTier: '$$$',
      cuisine: 'Lẩu Hấp Thủy Nhiệt',
      hours: '10:30 AM - 10:30 PM',
      closingNote: 'Đang mở cửa · Đóng cửa lúc 22:30',
      acceptBooking: true,
      collections: ['col_all', 'col_big'],
      area: 'Quận 10',
      cover: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1000&q=80',
      promoBar: 'Giảm 15% Hải sản Tươi Sống',
      rightPromo: null,
      socialIg: '@longwang.vn',
      socialFb: 'fb.com/longwangsaigon',
      vouchers: [{ id: 'lw1', title: 'Giảm 15% Set Hải Sản Tôm Hùm & Cháo Bổ Dưỡng', sub: 'Không dầu mỡ · Giữ trọn vị ngọt', terms: 'Áp dụng tất cả các ngày.' }],
      menus: [{ title: 'Combo Lẩu Hấp Thủy Nhiệt & Cháo Hải Sản', img: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80' }],
      reviews: [{ user: 'Thanh Sơn', time: '1 tuần trước', stars: 5, text: 'Nước cháo dưới nồi hấp ngọt lịm, hải sản tươi sống bắt tại bể.' }],
      photos: [
        'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80'
      ],
      extraPhotosCount: 5,
      moment: {
        title: 'Ăn lẩu không lo dầu mỡ với nồi hấp 2 tầng Long Wang',
        excerpt: 'Rất hợp đưa ba mẹ đi ăn cuối tuần!',
        author: 'Ngọc Bích',
        views: 141,
        img: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=500&q=80'
      },
      similarIds: ['v_baoz', 'v_sanfulou']
    },
    {
      id: 'v_novotel',
      name: 'Novotel Food Exchange',
      branchTitle: 'Novotel Saigon Centre - Nhà Hàng Food Exchange',
      branches: [{ label: 'Hai Bà Trưng Q.3', addr: '167 Hai Bà Trưng, Phường Võ Thị Sáu, Quận 3', dist: 8.1, lat: 10.7851, lng: 106.6951 }],
      rating: 4.9,
      reviewsCount: 410,
      dist: 8.1,
      priceTier: '$$$$',
      cuisine: 'Fine Dining Buffet',
      hours: '06:00 PM - 10:30 PM',
      closingNote: 'Mở cửa Buffet Tối · 18:00 - 22:30',
      acceptBooking: true,
      collections: ['col_all', 'col_big', 'col_night'],
      area: 'Quận 3',
      cover: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=80',
      promoBar: 'Flash Sale -50% Buffet Hải Sản Tối',
      rightPromo: null,
      socialIg: '@novotelsaigon',
      socialFb: 'fb.com/NovotelSaigonCentre',
      vouchers: [{ id: 'nv1', title: 'Giảm 50% Tiệc Buffet Hải Sản Tối', sub: '897.447đ / người (Giá gốc 1.794.894đ)', terms: 'Đặt bàn trước giữ vé Flash Sale trên GoNow.' }],
      menus: [{ title: 'Tôm Hùm, Cua Cà Mau & Hàu Pháp', img: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80' }],
      reviews: [{ user: 'Hữu Phước', time: '2 ngày trước', stars: 5, text: 'Cua gạch và tôm hùm nướng bơ tỏi chất lượng 5 sao, săn deal -50% quá hời.' }],
      photos: [
        'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=800&q=80'
      ],
      extraPhotosCount: 11,
      moment: {
        title: 'Kỷ niệm ngày đặc biệt tại Buffet 5 sao Novotel nửa giá nhờ GoNow',
        excerpt: 'Không gian sang trọng, tráng miệng phong phú, phục vụ đẳng cấp.',
        author: 'Khánh Linh',
        views: 319,
        img: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=500&q=80'
      },
      similarIds: ['v_quanbui', 'v_pasteur']
    }
  ];

  // ---------- 2. GoMall & Mart Dataset ----------
  const MALL_TOP_CIRCLES = [
    { id: 'mart', label: 'Đi chợ', badge: '', bg: '#ebf3ff', svgKey: 'martBasket' },
    { id: 'mall', label: 'Mall', badge: 'Mới', bg: '#ffedd5', svgKey: 'mallBag' },
    { id: 'super', label: 'Siêu thị sales lớn', badge: '', bg: '#fee2e2', svgKey: 'supermarket' },
    { id: 'conv', label: 'Cửa hàng Tiện lợi', badge: '', bg: '#dbeafe', svgKey: 'convenience' }
  ];

  const MALL_BRAND_CIRCLES = [
    { id: 'pharmacity', label: 'Pharmacity', svgKey: 'mall_pharmacity' },
    { id: 'lotte', label: 'Lotte Mart', svgKey: 'mall_lotte' },
    { id: 'longchau', label: 'Nhà thuốc Long Châu', svgKey: 'mall_longchau' },
    { id: 'guardian', label: 'Guardian', svgKey: 'mall_guardian' },
    { id: 'go', label: 'Siêu thị GO!', svgKey: 'mall_go' },
    { id: 'kingfood', label: 'Kingfoodmart', svgKey: 'mall_kingfood' },
    { id: 'family', label: 'FamilyMart', svgKey: 'mall_family' },
    { id: 'ankhang', label: 'Nhà thuốc An Khang', svgKey: 'mall_ankhang' },
    { id: '711', label: '7-Eleven', svgKey: 'mall_711' },
    { id: 'avakids', label: 'AVAKids', svgKey: 'mall_avakids' }
  ];

  const MALL_SKUS = [
    {
      id: 'ms1', mode: 'mall', brand: 'lotte', shop: 'Lotte Mart Chính Hãng', name: 'Sữa bột Ensure Gold HMB Hương Vani 850g',
      price: 789000, oldPrice: 920000, eta: '35 phút', dist: '2.1 km', ship: 'Bao ship đến 16K', kicker: 'KHUYẾN MẠI · MALL',
      img: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'ms2', mode: 'mart', brand: 'kingfood', shop: 'Tạp Hóa & Mart Chuẩn GoNow', name: 'Táo Envy New Zealand Size Lớn (Túi 1kg)',
      price: 98000, oldPrice: 125000, eta: '30 phút', dist: '1.8 km', ship: 'Bao ship đến 16K', kicker: 'KHUYẾN MẠI · TƯƠI',
      img: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'ms3', mode: 'mall', brand: 'guardian', shop: 'Guardian Official Beauty', name: 'Combo Chống Nắng & Tẩy Trang La Roche-Posay',
      price: 485000, oldPrice: 640000, eta: '40 phút', dist: '3.2 km', ship: 'Freeship Mall 0đ', kicker: 'MỸ PHẨM -40%',
      img: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'ms4', mode: 'mart', brand: 'go', shop: 'Siêu Thị GO! Thực Phẩm', name: 'Thùng 24 Lon Nước Ngọt & Đồ Uống Gia Đình',
      price: 215000, oldPrice: 260000, eta: '35 phút', dist: '2.8 km', ship: 'Bao ship đến 16K', kicker: 'GIẢM 16.000Đ',
      img: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'ms5', mode: 'mart', brand: 'kingfood', shop: 'Kingfoodmart Thịt Cá Mát', name: 'Phi Lê Cá Hồi Na Uy Sashimi Fresh (250g)',
      price: 145000, oldPrice: 179000, eta: '25 phút', dist: '1.4 km', ship: 'Giao lạnh 0-4°C', kicker: 'ĐI CHỢ SIÊU TỐC',
      img: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'ms6', mode: 'conv', brand: '711', shop: '7-Eleven & Miniso Chính Hãng', name: 'Tai Nghe Bluetooth Urban Pro Chống Ồn ANC',
      price: 490000, oldPrice: 690000, eta: '30 phút', dist: '1.9 km', ship: 'Freeship Mall', kicker: 'MALL CHÍNH HÃNG',
      img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80'
    }
  ];

  // ---------- 3. Quà tặng (E-Gift) & Khách sạn (GoStay) Datasets ----------
  const GIFT_ITEMS = [
    {
      id: 'gf1', cat: 'Sinh nhật', brand: 'Starbucks & Highlands E-Gift', name: 'Thẻ Quà Tặng Cà Phê & Bánh Ngọt Cao Cấp',
      amount: 100000, oldPrice: 120000, rating: '4.9', sold: '2.1k đã gửi', badge: 'Giảm 17%',
      img: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=720&q=80'
    },
    {
      id: 'gf2', cat: 'Cảm ơn', brand: 'GoFood & Dine Out Voucher', name: 'Thẻ Ẩm Thực Toàn Hệ Thống Nhà Hàng GoNow',
      amount: 200000, oldPrice: 230000, rating: '4.9', sold: '1.6k đã gửi', badge: 'Tặng +20 GoXu',
      img: 'https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=720&q=80'
    },
    {
      id: 'gf3', cat: 'Mời cà phê', brand: 'Phúc Long Heritage Gift', name: 'Set Trà Sữa Ô Long & Trà Vải Dành Cho 2 Người',
      amount: 120000, oldPrice: 145000, rating: '4.8', sold: '3.4k đã gửi', badge: 'Hot nhất tuần',
      img: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=720&q=80'
    },
    {
      id: 'gf4', cat: 'Trải nghiệm', brand: 'Spa & GoCar VIP Box', name: 'Gói Nghỉ Dưỡng Thư Giãn + Xe Đưa Đón 2 Chiều',
      amount: 500000, oldPrice: 600000, rating: '5.0', sold: '640 đã gửi', badge: 'VIP Gift',
      img: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=720&q=80'
    }
  ];

  const HOTEL_ITEMS = [
    {
      id: 'ht1', city: 'TP.HCM', area: 'Quận 1 · Trung tâm', name: 'Fusion Suites Saigon Boutique Hotel',
      price: 1450000, oldPrice: 1890000, rating: '4.8', reviews: 420, badge: 'Giảm 23%',
      tags: ['Ăn sáng miễn phí', 'Spa & Sauna', 'Hủy miễn phí'],
      img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'ht2', city: 'Đà Lạt', area: 'Hồ Tuyền Lâm · Rừng thông', name: 'Terracotta Hotel & Resort Dalat',
      price: 1290000, oldPrice: 1650000, rating: '4.7', reviews: 680, badge: 'Deal Cuối Tuần',
      tags: ['View hồ & rừng thông', 'Hồ bơi nước ấm', 'Buffet sáng'],
      img: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'ht3', city: 'Phú Quốc', area: 'Bãi Dài · Mặt biển', name: 'Salinda Resort Phu Quoc Island',
      price: 2350000, oldPrice: 2950000, rating: '4.9', reviews: 890, badge: '-20% +30 GoXu',
      tags: ['Bãi biển riêng', 'Đón sân bay GoCar', 'Hồ bơi muối'],
      img: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'ht4', city: 'Đà Nẵng', area: 'Biển Mỹ Khê', name: 'À La Carte Da Nang Beach Hotel',
      price: 1580000, oldPrice: 1980000, rating: '4.8', reviews: 540, badge: 'Hồ bơi vô cực',
      tags: ['Tầng thượng nhìn biển', 'Gần cầu Rồng', 'Buffet sáng'],
      img: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80'
    }
  ];

  // ---------- 4. Internal Navigation Stack & View States ----------
  let viewStack = [];
  let flashTickInterval = null;
  let flashSeconds = 3 * 3600 + 58 * 60 + 53;

  let dineState = { query: '', chip: 'all', collection: '', onlyFav: false };
  let mallState = { query: '', topCat: 'all', brand: '', onlyFav: false, bag: {} };
  let giftState = { query: '', cat: 'Tất cả', onlyFav: false, selectedId: null, amount: 100000, to: '', msg: 'Chúc bạn một ngày thật tuyệt vời cùng GoNow!' };
  let hotelState = { query: '', city: 'Tất cả', nights: 2, onlyFav: false, bookingId: null };
  let detailState = { venueId: 'v_dookki', branchIdx: 0, selectedVoucherIdx: 0, activeTab: 'voucher', showTerms: false, showReserveDrawer: false, showAllReviews: false };
  let detailMapInstance = null;

  function setBridge(nextBridge) {
    bridge = { ...bridge, ...nextBridge };
  }

  function pushScreen(screenObj) {
    viewStack.push(screenObj);
    renderCurrent();
  }

  function popScreen() {
    if (viewStack.length > 1) {
      viewStack.pop();
      renderCurrent();
    } else {
      clearInterval(flashTickInterval);
      flashTickInterval = null;
      bridge.closeOverlay();
    }
  }

  function openHub(serviceId) {
    const ov = document.getElementById('gnSvcOverlay');
    if (ov) {
      ov.hidden = false;
      ov.classList.add('gnSvcOverlay--hub');
    }
    if (serviceId === 'dineout') {
      viewStack = [{ type: 'dine_hub' }];
      dineState.onlyFav = false;
    } else if (serviceId === 'mart' || serviceId === 'mall') {
      viewStack = [{ type: 'mall_hub' }];
      mallState.topCat = serviceId === 'mart' ? 'mart' : 'all';
      mallState.brand = '';
      mallState.onlyFav = false;
    } else if (serviceId === 'gift') {
      viewStack = [{ type: 'gift_hub' }];
      giftState.onlyFav = false;
      giftState.selectedId = null;
    } else if (serviceId === 'hotel') {
      viewStack = [{ type: 'hotel_hub' }];
      hotelState.onlyFav = false;
      hotelState.bookingId = null;
    }
    renderCurrent();
  }

  function ensureFlashTimer() {
    clearInterval(flashTickInterval);
    flashTickInterval = setInterval(() => {
      flashSeconds = flashSeconds > 0 ? flashSeconds - 1 : 3 * 3600 + 58 * 60 + 53;
      const h = String(Math.floor(flashSeconds / 3600)).padStart(2, '0');
      const m = String(Math.floor((flashSeconds % 3600) / 60)).padStart(2, '0');
      const s = String(flashSeconds % 60).padStart(2, '0');
      const hh = document.getElementById('gnFlashH');
      const mm = document.getElementById('gnFlashM');
      const ss = document.getElementById('gnFlashS');
      if (hh) hh.textContent = h;
      if (mm) mm.textContent = m;
      if (ss) ss.textContent = s;
    }, 1000);
  }

  // ---------- 5. Render Router ----------
  function renderCurrent() {
    const body = document.getElementById('gnSvcBody');
    if (!body || !viewStack.length) return;
    if (detailMapInstance) {
      try { detailMapInstance.remove(); } catch {}
      detailMapInstance = null;
    }
    const top = viewStack[viewStack.length - 1];
    if (top.type === 'dine_hub') {
      renderDineHub(body);
      ensureFlashTimer();
    } else if (top.type === 'dine_col') {
      clearInterval(flashTickInterval);
      renderDineCollection(body, top.colId, top.title);
    } else if (top.type === 'venue_detail') {
      clearInterval(flashTickInterval);
      renderVenueDetail(body, top.venueId);
    } else if (top.type === 'mall_hub') {
      clearInterval(flashTickInterval);
      renderMallHub(body);
    } else if (top.type === 'gift_hub') {
      clearInterval(flashTickInterval);
      renderGiftHub(body);
    } else if (top.type === 'hotel_hub') {
      clearInterval(flashTickInterval);
      renderHotelHub(body);
    }
  }

  function renderVenueCard(v, showBookingBadge) {
    const st = bridge.getState();
    const isFav = Array.isArray(st.favVenues) && st.favVenues.includes(v.id);
    const overlays = `
      ${showBookingBadge && v.acceptBooking ? `<span class="gnVenueBookingBadge">${UI_SVGS.wine} Nhận đặt bàn</span>` : ''}
      <button type="button" class="gnVenueHeartBtn ${isFav ? 'is-fav' : ''}" data-hub-fav-venue="${esc(v.id)}" aria-label="Lưu nhà hàng yêu thích">
        ${SVG_HEART(isFav)}
      </button>
      ${v.rightPromo ? `<div class="gnVenueRightPromo"><small>${esc(v.rightPromo.top)}</small><b>${esc(v.rightPromo.big)}</b><span>${esc(v.rightPromo.sub)}</span></div>` : ''}
      <div class="gnVenueOrangeBar">${esc(v.promoBar)} <span>⌄</span></div>`;
    return `
      <article class="gnVenueCard">
        <div class="gnVenueMedia" data-open-venue="${esc(v.id)}">
          ${imgBox(v.cover, v.branchTitle, 'h-100', 'dineFallback', overlays)}
        </div>
        <div class="gnVenueInfo" data-open-venue="${esc(v.id)}">
          <h3 class="gnVenueTitle">${esc(v.branchTitle)}</h3>
          <div class="gnVenueMeta">
            <span class="gnStar">★</span>
            <b>${v.rating.toFixed(1)}</b>
            <span>(${v.reviewsCount})</span>
            <span>·</span>
            <span>${v.dist} km</span>
            <span>·</span>
            <span>${esc(v.priceTier)}</span>
            <span>·</span>
            <span>${esc(v.cuisine)}</span>
          </div>
        </div>
      </article>`;
  }

  function filteredVenues(colId) {
    const st = bridge.getState();
    const favs = Array.isArray(st.favVenues) ? st.favVenues : [];
    const q = dineState.query.trim().toLowerCase();
    return VENUES.filter((v) => {
      if (colId && !v.collections.includes(colId)) return false;
      if (dineState.onlyFav && !favs.includes(v.id)) return false;
      if (dineState.chip === 'near' && v.dist > 2.5) return false;
      if (dineState.chip === 'top' && v.rating < 4.7) return false;
      if (dineState.chip === 'book' && !v.acceptBooking) return false;
      if (dineState.chip === 'hotpot' && !/lẩu|hàn|nướng/i.test(v.cuisine)) return false;
      if (q) {
        const hay = `${v.name} ${v.branchTitle} ${v.cuisine} ${v.area}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  // ---------- 6. Screen 1: Đi Ăn Nhà Hàng (Dine Out Hub) ----------
  function renderDineHub(container) {
    const st = bridge.getState();
    const favCount = (st.favVenues || []).length;
    const h = String(Math.floor(flashSeconds / 3600)).padStart(2, '0');
    const m = String(Math.floor((flashSeconds % 3600) / 60)).padStart(2, '0');
    const s = String(flashSeconds % 60).padStart(2, '0');
    const list = filteredVenues('');

    container.innerHTML = `
      <div class="gnHubScreen">
        <div class="gnHubScroll" id="gnHubScroll">
          <div class="gnHubTop gnHubTop--dine">
            <div class="gnHubNavRow">
              <button type="button" class="gnHubCircleBtn" data-hub-back="1" aria-label="Quay lại">${SVG_BACK}</button>
              <button type="button" class="gnHubLocWrap" data-act="location">
                <span class="gnHubLocKicker">ĂN NHÀ HÀNG GẦN</span>
                <span class="gnHubLocMain">${esc(bridge.getAddress())} <span>⌄</span></span>
              </button>
              <button type="button" class="gnHubCircleBtn ${dineState.onlyFav ? 'is-active' : ''}" id="gnDineFavBtn" aria-label="Yêu thích">
                ${SVG_HEART(dineState.onlyFav)}
                ${favCount ? `<span class="gnMiniBadge">${favCount}</span>` : ''}
              </button>
              <button type="button" class="gnHubCircleBtn" id="gnDineHistBtn" aria-label="Bàn đã giữ">${SVG_ORDERS}</button>
            </div>
            <div class="gnHubSearchPill">
              ${SVG_SEARCH}
              <input id="gnDineSearchInput" type="search" value="${esc(dineState.query)}" placeholder="Bữa nay ghé nhà hàng gọi gì?" autocomplete="off">
              ${dineState.query ? `<button type="button" class="gnHubClearBtn" id="gnDineSearchClear">✕</button>` : ''}
            </div>
          </div>

          <div class="gnHubSheetBody">
            <div class="gnDineSplitQuick">
              <button type="button" class="gnDineQuickCard gnDineQuickCard--rose" data-open-col="col_all" data-col-title="Voucher gần tôi">
                ${HUB_SVGS.voucherNear}
                <strong>Voucher gần tôi</strong>
                <span>10+ voucher gần bạn</span>
              </button>
              <button type="button" class="gnDineQuickCard gnDineQuickCard--amber" data-open-col="col_big" data-col-title="Đặt bàn">
                ${HUB_SVGS.bookTable}
                <strong>Đặt bàn</strong>
                <span>200+ nhà hàng</span>
              </button>
            </div>

            <div class="gnDividerHead"><span>In your city</span></div>
            <div class="gnCircleGrid">
              ${DINE_CIRCLES.map((c) => `
                <button type="button" class="gnCircleItem" ${c.kind === 'cat' ? `data-open-col="${c.id}" data-col-title="${esc(c.label)}"` : `data-open-venue="${c.id}"`}>
                  <div class="gnCircleThumb ${c.kind === 'brand' ? 'gnCircleThumb--brand' : ''}" style="background:${c.bg || c.color};">
                    ${HUB_SVGS[c.svgKey] || ''}
                  </div>
                  <span class="gnCircleLabel">${esc(c.label)}</span>
                </button>`).join('')}
            </div>

            <div class="gnFlashBand">
              <div class="gnFlashTimerCol">
                <div>
                  <span class="gnFlashSticker">FLASH SALE</span>
                  <div style="font-size:12px;font-weight:700;opacity:.92;margin-top:4px;">Kết thúc sau</div>
                </div>
                <div class="gnFlashDigits">
                  <span id="gnFlashH">${h}</span> : <span id="gnFlashM">${m}</span> : <span id="gnFlashS">${s}</span>
                </div>
              </div>
              ${DINE_FLASH_DEALS.map((fd) => `
                <button type="button" class="gnFlashCard" data-open-venue="${esc(fd.venueId)}">
                  <div class="gnFlashImg">
                    ${imgBox(fd.img, fd.title, 'h-100', 'dineFallback', `<span class="gnFlashOffTag">${UI_SVGS.bolt} ${esc(fd.off)}</span>`)}
                  </div>
                  <div class="gnFlashCardBody">
                    <small style="font-size:11px;font-weight:700;color:#64748b;">${esc(fd.brand)}</small>
                    <b>${esc(fd.title)}</b>
                    <div class="gnFlashPriceRow">
                      <strong>${money(fd.price)}</strong>
                      <s>${money(fd.oldPrice)}</s>
                    </div>
                  </div>
                </button>`).join('')}
            </div>

            <div class="gnFilterBar">
              <button type="button" class="gnFilterChip ${dineState.chip === 'all' ? 'active' : ''}" data-dine-chip="all">${UI_SVGS.sliders} Tất cả</button>
              <button type="button" class="gnFilterChip ${dineState.chip === 'near' ? 'active' : ''}" data-dine-chip="near">${UI_SVGS.pin} Địa điểm <span class="gnFilterNewTag">Mới</span></button>
              <button type="button" class="gnFilterChip ${dineState.chip === 'near' ? 'active' : ''}" data-dine-chip="near">${UI_SVGS.pin} 2 km</button>
              <button type="button" class="gnFilterChip ${dineState.chip === 'hotpot' ? 'active' : ''}" data-dine-chip="hotpot">${UI_SVGS.pot} Lẩu & Nướng</button>
              <button type="button" class="gnFilterChip ${dineState.chip === 'top' ? 'active' : ''}" data-dine-chip="top">★ 4.7+</button>
              <button type="button" class="gnFilterChip ${dineState.chip === 'book' ? 'active' : ''}" data-dine-chip="book">${UI_SVGS.wine} Nhận đặt bàn</button>
            </div>

            <div class="gnFineBanner">
              <div>
                <h3>Khám phá nhà hàng “Fine Dining” đình đám</h3>
                <button type="button" class="gnFineBannerBtn" data-open-venue="v_novotel">Đặt bàn ngay!</button>
              </div>
              ${imgBox('https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=400&q=80', 'Fine Dining', 'gnFineBannerThumb', 'colNight')}
            </div>

            <div class="gnDividerHead"><span>Khám phá các nhà hàng</span></div>
            <div class="gnVenueFeed" id="gnDineVenueFeed">
              ${list.length ? list.map((v) => renderVenueCard(v, false)).join('') : `<div class="gnSecCard" style="grid-column:1/-1;text-align:center;color:#64748b;">Không có nhà hàng phù hợp bộ lọc hiện tại.</div>`}
            </div>
          </div>
        </div>
      </div>`;

    document.getElementById('gnDineSearchInput')?.addEventListener('input', (e) => {
      dineState.query = e.target.value;
      const feed = document.getElementById('gnDineVenueFeed');
      const next = filteredVenues('');
      if (feed) {
        feed.innerHTML = next.length ? next.map((v) => renderVenueCard(v, false)).join('') : `<div class="gnSecCard" style="grid-column:1/-1;text-align:center;color:#64748b;">Không tìm thấy nhà hàng nào.</div>`;
      }
    });
    document.getElementById('gnDineSearchClear')?.addEventListener('click', () => {
      dineState.query = '';
      renderCurrent();
    });
    document.getElementById('gnDineFavBtn')?.addEventListener('click', () => {
      dineState.onlyFav = !dineState.onlyFav;
      renderCurrent();
    });
    document.getElementById('gnDineHistBtn')?.addEventListener('click', openBookingsHistoryDrawer);
  }

  // ---------- 7. Screen 2: Dine Out Collection Sub-View (Mọi Ưu Đãi, Đãi Lớn, Đu Đưa Đêm) ----------
  function renderDineCollection(container, colId, title) {
    const list = filteredVenues(colId);
    container.innerHTML = `
      <div class="gnHubScreen">
        <div class="gnSubTopBar">
          <button type="button" class="gnSubBackBtn" data-hub-back="1" aria-label="Quay lại">${SVG_BACK}</button>
          <h2>${esc(title)}</h2>
          <button type="button" class="gnSubBackBtn" id="gnColSearchToggle" aria-label="Tìm kiếm">${SVG_SEARCH}</button>
        </div>
        <div class="gnHubScroll" style="padding:12px 16px 28px;">
          <div id="gnColSearchRow" class="gnSvcSearchBar" ${dineState.query ? '' : 'hidden'} style="margin-bottom:10px;">
            ${SVG_SEARCH}
            <input id="gnColSearchIn" type="search" value="${esc(dineState.query)}" placeholder="Tìm tên nhà hàng, món ăn..." autocomplete="off">
          </div>
          <div class="gnFilterBar">
            <button type="button" class="gnFilterChip ${dineState.chip === 'all' ? 'active' : ''}" data-dine-chip="all">${UI_SVGS.sliders} Tất cả</button>
            <button type="button" class="gnFilterChip ${dineState.chip === 'near' ? 'active' : ''}" data-dine-chip="near">${UI_SVGS.pin} Địa điểm <span class="gnFilterNewTag">Mới</span></button>
            <button type="button" class="gnFilterChip ${dineState.chip === 'top' ? 'active' : ''}" data-dine-chip="top">★ Đánh giá cao</button>
            <button type="button" class="gnFilterChip ${dineState.chip === 'hotpot' ? 'active' : ''}" data-dine-chip="hotpot">${UI_SVGS.pot} Ẩm thực</button>
            <button type="button" class="gnFilterChip ${dineState.chip === 'book' ? 'active' : ''}" data-dine-chip="book">${UI_SVGS.wine} Nhận đặt bàn</button>
          </div>
          <div class="gnVenueFeed" id="gnColVenueFeed">
            ${list.map((v) => renderVenueCard(v, true)).join('')}
          </div>
          <div style="margin:14px 2px 0;font-size:13.5px;font-weight:700;color:#64748b;">Xem tất cả ${list.length} quán</div>
        </div>
      </div>`;

    document.getElementById('gnColSearchToggle')?.addEventListener('click', () => {
      const row = document.getElementById('gnColSearchRow');
      if (row) {
        row.hidden = !row.hidden;
        if (!row.hidden) document.getElementById('gnColSearchIn')?.focus();
      }
    });
    document.getElementById('gnColSearchIn')?.addEventListener('input', (e) => {
      dineState.query = e.target.value;
      const next = filteredVenues(colId);
      const feed = document.getElementById('gnColVenueFeed');
      if (feed) feed.innerHTML = next.map((v) => renderVenueCard(v, true)).join('');
    });
  }

  // ---------- 8. Screen 3: 7-Tab Venue Detail (Modeled on Dookki Screenshots) ----------
  function renderVenueDetail(container, venueId) {
    const v = VENUES.find((x) => x.id === venueId) || VENUES[0];
    const br = v.branches[detailState.branchIdx] || v.branches[0];
    const st = bridge.getState();
    const isFav = Array.isArray(st.favVenues) && st.favVenues.includes(v.id);
    const isCheckedIn = Array.isArray(st.checkins) && st.checkins.includes(v.id);
    const chosenV = v.vouchers[detailState.selectedVoucherIdx] || v.vouchers[0];
    const similarList = (v.similarIds || []).map((id) => VENUES.find((x) => x.id === id)).filter(Boolean);

    const tabs = [
      { id: 'voucher', label: 'Voucher Nhà Hàng' },
      { id: 'menu', label: 'Thực đơn' },
      { id: 'reviews', label: 'Nhận xét' },
      { id: 'photos', label: 'Hình ảnh' },
      { id: 'moments', label: 'Khoảnh khắc' },
      { id: 'about', label: 'About' },
      { id: 'similar', label: 'Nhà hàng tương tự' }
    ];

    container.innerHTML = `
      <div class="gnHubScreen">
        <div class="gnHubScroll" id="gnVdScroll">
          <div class="gnVdHero">
            ${imgBox(v.cover, v.name, 'h-100', 'dineFallback')}
            <div class="gnVdHeroTopBtns">
              <button type="button" class="gnHubCircleBtn" data-hub-back="1" aria-label="Quay lại">${SVG_BACK}</button>
              <div style="display:flex;align-items:center;gap:8px;">
                <button type="button" class="gnHubCircleBtn ${isFav ? 'is-active' : ''}" data-hub-fav-venue="${esc(v.id)}" aria-label="Yêu thích">${SVG_HEART(isFav)}</button>
                <button type="button" class="gnVdHeroPillBtn" id="gnVdSwitchMode">${UI_SVGS.utensils} Dine Out ⌄</button>
              </div>
            </div>
            <button type="button" class="gnVdGalleryTrigger" data-open-lightbox="photos" data-lb-idx="0">Xem bộ sưu tập</button>
          </div>

          <div class="gnVdSummaryCard">
            <div class="gnVdHeadRow">
              <h1>${esc(v.name)}</h1>
              <button type="button" class="gnVdShareBtn" id="gnVdShareBtn" aria-label="Chia sẻ">${SVG_SHARE}</button>
            </div>
            <select id="gnVdBranchSel" class="gnVdBranchSelect" aria-label="Chọn chi nhánh">
              ${v.branches.map((b, i) => `<option value="${i}" ${i === detailState.branchIdx ? 'selected' : ''}>${esc(b.label)} ⌄</option>`).join('')}
            </select>
            <div style="font-size:13px;color:#475569;margin-top:2px;">${esc(br.addr)}</div>
            <div class="gnVdMetaGrid">
              <div>
                <div style="font-size:13px;font-weight:700;color:#15803d;">${esc(v.closingNote)}</div>
                <button type="button" data-vd-jump="reviews" style="border:0;background:none;padding:4px 0 0;font:inherit;font-size:13.5px;font-weight:800;color:#0f172a;cursor:pointer;">
                  <span style="color:#eab308;">★</span> ${v.rating.toFixed(1)} · <span style="text-decoration:underline;">${v.reviewsCount} đánh giá</span>
                </button>
              </div>
              <button type="button" class="gnVdMapChip" data-vd-jump="about">
                <span>${UI_SVGS.pin} ${br.dist} km</span>
              </button>
            </div>
          </div>

          <nav class="gnVdTabs" aria-label="Chi tiết nhà hàng">
            ${tabs.map((t) => `<button type="button" class="gnVdTabBtn ${detailState.activeTab === t.id ? 'active' : ''}" data-vd-tab="${t.id}">${esc(t.label)}</button>`).join('')}
          </nav>

          <!-- Tab 1: Voucher Nhà Hàng -->
          <section class="gnVdSection" id="gnVdSec_voucher">
            <div class="gnVdSecHead">
              <h2>Voucher Giảm Ngay - Đến Quán</h2>
            </div>
            ${v.vouchers.map((vc, idx) => `
              <button type="button" class="gnVdVoucherCard ${idx === detailState.selectedVoucherIdx ? 'selected' : ''}" data-pick-voucher="${idx}">
                <span style="width:38px;height:38px;border-radius:12px;background:${idx === detailState.selectedVoucherIdx ? '#0052cc' : '#f97316'};color:#fff;display:grid;place-items:center;font-weight:900;flex:none;">%</span>
                <div style="flex:1;min-width:0;">
                  <div style="font-size:14.5px;font-weight:800;color:#0f172a;">${esc(vc.title)}</div>
                  <div style="font-size:12.5px;color:#475569;margin-top:2px;">${esc(vc.sub)}</div>
                  ${detailState.showTerms && idx === detailState.selectedVoucherIdx ? `<div style="font-size:12px;color:#0052cc;margin-top:6px;font-weight:600;">${esc(vc.terms)}</div>` : ''}
                </div>
                <span style="font-weight:900;color:${idx === detailState.selectedVoucherIdx ? '#0052cc' : '#94a3b8'};">${idx === detailState.selectedVoucherIdx ? '✓' : '›'}</span>
              </button>`).join('')}
            <button type="button" id="gnVdTermsToggle" style="border:0;background:none;padding:4px 0;font:inherit;font-size:12.5px;font-weight:700;color:#0052cc;cursor:pointer;">
              ${detailState.showTerms ? 'Ẩn điều kiện áp dụng ▲' : 'Xem Điều kiện & điều khoản ⌄'}
            </button>
          </section>

          <!-- Tab 2: Thực đơn -->
          <section class="gnVdSection" id="gnVdSec_menu">
            <div class="gnVdSecHead">
              <div>
                <h2>Thực đơn</h2>
                <div style="font-size:12px;color:#64748b;margin-top:2px;">Cập nhật gần đây · Nhấn để xem từng trang</div>
              </div>
              <button type="button" class="gnVdArrowBtn" data-open-lightbox="menus" data-lb-idx="0" aria-label="Xem thực đơn">→</button>
            </div>
            <div style="display:flex;gap:12px;overflow-x:auto;">
              ${v.menus.map((mn, i) => `
                <button type="button" class="gnVdMenuThumbCard" data-open-lightbox="menus" data-lb-idx="${i}">
                  <div class="gnVdMenuThumbBox">
                    ${imgBox(mn.img, mn.title, 'h-100', 'dineFallback', i === 0 ? `<span class="gnVdMenuPagesTag">${v.menus.length} trang</span>` : '')}
                  </div>
                  <div style="font-size:12.5px;font-weight:800;color:#0f172a;margin-top:6px;">${esc(mn.title)}</div>
                </button>`).join('')}
            </div>
          </section>

          <!-- Tab 3: Nhận xét -->
          <section class="gnVdSection" id="gnVdSec_reviews">
            <div style="text-align:center;margin-bottom:14px;">
              <div style="font-size:24px;font-weight:900;color:#0f172a;"><span style="color:#eab308;">★</span> ${v.rating.toFixed(1)}</div>
              <button type="button" id="gnVdToggleAllRev" style="border:0;background:none;padding:4px;font:inherit;font-size:13.5px;font-weight:700;color:#475569;cursor:pointer;">
                Xem ${v.reviewsCount} nhận xét ›
              </button>
            </div>
            <div class="gnVdRevRail">
              ${v.reviews.map((rv) => `
                <div class="gnVdRevCard">
                  <div style="color:#eab308;font-size:13px;margin-bottom:6px;">${'★'.repeat(rv.stars)}</div>
                  <div style="font-size:13px;line-height:1.45;color:#1e293b;margin-bottom:10px;">${esc(rv.text)}</div>
                  <div style="font-size:12px;color:#64748b;font-weight:700;display:flex;align-items:center;gap:5px;">${UI_SVGS.user} <span>${esc(rv.user)} · ${esc(rv.time)}</span></div>
                </div>`).join('')}
            </div>
            <form id="gnVdAddRevForm" style="margin-top:12px;display:flex;gap:8px;">
              <input id="gnVdRevIn" type="text" placeholder="Chia sẻ cảm nhận của bạn về quán..." style="flex:1;min-height:40px;padding:0 12px;border-radius:12px;border:1px solid #cbd5e1;font:inherit;font-size:13px;">
              <button type="submit" class="gnBtnPrimary" style="min-height:40px;padding:0 14px;">Gửi</button>
            </form>
          </section>

          <!-- Tab 4: Hình ảnh -->
          <section class="gnVdSection" id="gnVdSec_photos">
            <div class="gnVdSecHead">
              <h2>Hình ảnh</h2>
              <button type="button" class="gnVdArrowBtn" data-open-lightbox="photos" data-lb-idx="0">→</button>
            </div>
            <div class="gnVdPhotoMosaic">
              <div class="gnVdMosaicTop">
                ${v.photos.slice(0, 2).map((ph, idx) => `<div data-open-lightbox="photos" data-lb-idx="${idx}">${imgBox(ph, v.name, 'h-100', 'photoFallback')}</div>`).join('')}
              </div>
              <div class="gnVdMosaicBot">
                ${v.photos.slice(2, 5).map((ph, idx) => `<div data-open-lightbox="photos" data-lb-idx="${idx + 2}">${imgBox(ph, v.name, 'h-100', 'photoFallback', idx === 2 ? `<div class="gnVdPhotoMoreOverlay">+${v.extraPhotosCount}</div>` : '')}</div>`).join('')}
              </div>
            </div>
          </section>

          <!-- Tab 5: Khoảnh khắc -->
          <section class="gnVdSection" id="gnVdSec_moments">
            <div class="gnVdSecHead">
              <h2>Góc Đi đâu ăn gì</h2>
            </div>
            <div class="gnVdMomentRow">
              ${imgBox(v.moment.img, v.moment.title, 'gnVdMomentThumb', 'photoFallback')}
              <div style="flex:1;min-width:0;">
                <div style="font-size:14.5px;font-weight:800;color:#0f172a;line-height:1.3;">${esc(v.moment.title)}</div>
                <div style="font-size:12.5px;color:#475569;margin-top:4px;line-height:1.4;">${esc(v.moment.excerpt)}</div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px;color:#64748b;font-weight:700;">
                  <span style="display:inline-flex;align-items:center;gap:5px;">${UI_SVGS.verified} ${esc(v.moment.author)}</span>
                  <span style="display:inline-flex;align-items:center;gap:4px;">${UI_SVGS.eye} ${v.moment.views}</span>
                </div>
              </div>
            </div>
          </section>

          <!-- Tab 6: About & Bản đồ -->
          <section class="gnVdSection" id="gnVdSec_about">
            <div class="gnDividerHead" style="margin-top:0;"><span>${esc(v.name)}</span></div>
            <div style="text-align:center;font-size:13px;color:#64748b;font-weight:700;margin:-8px 0 12px;">${esc(v.cuisine)}</div>
            <div id="gnVdAboutMapBox" class="gnVdAboutMap"></div>
            <div class="gnVdInfoRow">
              ${UI_SVGS.pin}
              <span style="flex:1;">${br.dist} km · ${esc(br.addr)}</span>
              <button type="button" class="gnBtnSoft" style="min-height:34px;padding:0 10px;font-size:12px;" data-copy-addr="${esc(br.addr)}">Sao chép</button>
            </div>
            <div class="gnVdInfoRow">
              ${UI_SVGS.clock}
              <span><b>Đang mở cửa</b> · ${esc(v.hours)}</span>
            </div>
            <div class="gnVdInfoRow">
              ${UI_SVGS.instagram}
              <span>${esc(v.socialIg)}</span>
            </div>
            <div class="gnVdInfoRow">
              ${UI_SVGS.facebook}
              <span>${esc(v.socialFb)}</span>
            </div>
            <div class="gnVdInfoRow" style="border-bottom:0;">
              ${UI_SVGS.checkPin}
              <span style="flex:1;">Ở vị trí này?</span>
              <button type="button" class="gnBtnSoft" id="gnVdCheckInBtn" style="min-height:34px;padding:0 14px;background:${isCheckedIn ? '#0052cc' : '#ebf3ff'};color:${isCheckedIn ? '#fff' : '#0052cc'};border:0;">
                ${isCheckedIn ? 'Đã Check in ✓' : 'Check in (+5 GoXu)'}
              </button>
            </div>
          </section>

          <!-- Tab 7: Nhà hàng tương tự -->
          <section class="gnVdSection" id="gnVdSec_similar" style="border-bottom:0;">
            <div class="gnVdSecHead"><h2>Nhà hàng tương tự</h2></div>
            <div class="gnVenueFeed">
              ${similarList.map((sv) => renderVenueCard(sv, false)).join('')}
            </div>
          </section>
        </div>

        <div class="gnVdStickyFoot">
          <div style="min-width:0;">
            <div style="font-size:11px;font-weight:700;color:#64748b;">Ưu đãi đang chọn</div>
            <div style="font-size:13px;font-weight:800;color:#0052cc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px;">${esc(chosenV ? chosenV.title : v.promoBar)}</div>
          </div>
          <button type="button" class="gnVdApplyBtn" id="gnVdOpenApplyDrawer">Áp dụng & Đặt bàn</button>
        </div>
      </div>`;

    // Initialize Leaflet Mini Map in About
    if (typeof L !== 'undefined' && L.map) {
      setTimeout(() => {
        const box = document.getElementById('gnVdAboutMapBox');
        if (!box) return;
        detailMapInstance = L.map(box, { zoomControl: false, attributionControl: false }).setView([br.lat, br.lng], 15);
        if (typeof window.gnAttachMapTiles === 'function') {
          window.gnAttachMapTiles(detailMapInstance, { maxZoom: 18 });
        } else {
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(detailMapInstance);
        }
        L.marker([br.lat, br.lng]).addTo(detailMapInstance).bindPopup(`<b>${esc(v.name)}</b><br><small>${esc(br.addr)}</small>`).openPopup();
      }, 60);
    }

    // Wire Branch Change
    document.getElementById('gnVdBranchSel')?.addEventListener('change', (e) => {
      detailState.branchIdx = Number(e.target.value || 0);
      renderCurrent();
    });
    document.getElementById('gnVdSwitchMode')?.addEventListener('click', () => {
      popScreen();
    });
    document.getElementById('gnVdShareBtn')?.addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(`${v.branchTitle} - ${br.addr}`).catch(() => {});
      bridge.toast(`Đã sao chép thông tin ${v.branchTitle}!`);
    });
    document.getElementById('gnVdTermsToggle')?.addEventListener('click', () => {
      detailState.showTerms = !detailState.showTerms;
      renderCurrent();
    });
    document.getElementById('gnVdCheckInBtn')?.addEventListener('click', () => {
      const s2 = bridge.getState();
      if (!Array.isArray(s2.checkins)) s2.checkins = [];
      if (!s2.checkins.includes(v.id)) {
        s2.checkins.push(v.id);
        bridge.addGoxu(5, `Check in tại ${v.branchTitle}`);
        bridge.toast(`Check in thành công tại ${v.name} (+5 GoXu)!`);
        renderCurrent();
      } else {
        bridge.toast(`Bạn đã check in tại ${v.name} hôm nay rồi.`);
      }
    });
    document.getElementById('gnVdAddRevForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('gnVdRevIn');
      const txt = inp?.value.trim();
      if (!txt) return;
      v.reviews.unshift({ user: bridge.getCustomerName(), time: 'Vừa xong', stars: 5, text: txt });
      v.reviewsCount += 1;
      bridge.addGoxu(5, `Đánh giá nhà hàng ${v.name}`);
      bridge.toast('Đã đăng đánh giá của bạn (+5 GoXu)!');
      renderCurrent();
    });
    document.getElementById('gnVdOpenApplyDrawer')?.addEventListener('click', () => {
      openBookingSheet(v, br, chosenV);
    });
    document.getElementById('gnVdToggleAllRev')?.addEventListener('click', () => {
      openLightbox(v.reviews.map((r) => ({ img: v.cover, caption: `★ ${r.stars}/5 · ${r.user}: “${r.text}”` })), 0);
    });

    // Scroll-Spy for 7 Tabs
    const scroller = document.getElementById('gnVdScroll');
    const secMap = ['voucher', 'menu', 'reviews', 'photos', 'moments', 'about', 'similar'];
    scroller?.addEventListener('scroll', () => {
      const topY = scroller.scrollTop + 120;
      let hit = 'voucher';
      secMap.forEach((id) => {
        const el = document.getElementById(`gnVdSec_${id}`);
        if (el && el.offsetTop <= topY) hit = id;
      });
      if (hit !== detailState.activeTab) {
        detailState.activeTab = hit;
        document.querySelectorAll('.gnVdTabBtn').forEach((b) => b.classList.toggle('active', b.dataset.vdTab === hit));
      }
    });
  }

  function openBookingSheet(v, br, chosenV) {
    let slotTime = '19:00';
    let guests = 4;
    const sheet = document.createElement('div');
    sheet.className = 'gnSvcOverlay';
    sheet.style.zIndex = '10055';
    sheet.innerHTML = `
      <div class="gnSvcShell" style="max-width:480px;height:auto;max-height:88vh;border-radius:22px;padding:18px;background:#fff;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h3 style="margin:0;font-size:17px;font-weight:800;">Đặt bàn & Áp dụng ưu đãi</h3>
          <button type="button" class="gnHubClearBtn" id="gnCloseBookSheet">✕</button>
        </div>
        <div style="font-size:13.5px;font-weight:800;color:#0f172a;">${esc(v.name)} (${esc(br.label)})</div>
        <div style="font-size:12.5px;color:#0052cc;font-weight:700;margin:2px 0 12px;">Voucher: ${esc(chosenV ? chosenV.title : v.promoBar)}</div>
        <div style="font-size:12.5px;font-weight:700;color:#334155;margin-bottom:6px;">Chọn khung giờ</div>
        <div class="gnChipRow" id="gnBkTimeRow">
          ${['17:30', '18:30', '19:00', '20:00', '20:30'].map((t) => `<button type="button" class="gnChipBtn ${t === slotTime ? 'active' : ''}" data-tm="${t}">${t}</button>`).join('')}
        </div>
        <div style="font-size:12.5px;font-weight:700;color:#334155;margin-bottom:6px;">Số người lớn</div>
        <div class="gnChipRow" id="gnBkGuestRow">
          ${[2, 4, 6, 8].map((g) => `<button type="button" class="gnChipBtn ${g === guests ? 'active' : ''}" data-gs="${g}">${g} khách</button>`).join('')}
        </div>
        <button type="button" class="gnBtnPrimary" style="width:100%;margin-top:8px;" id="gnBkConfirmBtn">Xác nhận đặt bàn & Lưu voucher (+10 GoXu)</button>
      </div>`;
    document.body.appendChild(sheet);

    sheet.querySelectorAll('[data-tm]').forEach((b) => {
      b.addEventListener('click', () => {
        slotTime = b.dataset.tm;
        sheet.querySelectorAll('[data-tm]').forEach((x) => x.classList.toggle('active', x === b));
      });
    });
    sheet.querySelectorAll('[data-gs]').forEach((b) => {
      b.addEventListener('click', () => {
        guests = Number(b.dataset.gs || 4);
        sheet.querySelectorAll('[data-gs]').forEach((x) => x.classList.toggle('active', x === b));
      });
    });
    sheet.querySelector('#gnCloseBookSheet')?.addEventListener('click', () => sheet.remove());
    sheet.querySelector('#gnBkConfirmBtn')?.addEventListener('click', () => {
      const code = 'DINE' + Math.floor(1000 + Math.random() * 9000);
      const st = bridge.getState();
      if (!Array.isArray(st.dineBookings)) st.dineBookings = [];
      st.dineBookings.unshift({
        name: `${v.name} · ${br.label}`,
        time: `${slotTime} Hôm nay`,
        guests,
        voucher: chosenV ? chosenV.title : v.promoBar,
        code
      });
      bridge.addGoxu(10, `Đặt bàn ${v.name}`);
      bridge.toast(`Đặt bàn thành công lúc ${slotTime} · Mã ${code} (+10 GoXu)!`);
      sheet.remove();
    });
  }

  function openBookingsHistoryDrawer() {
    const st = bridge.getState();
    const list = st.dineBookings || [];
    const modal = document.createElement('div');
    modal.className = 'gnSvcOverlay';
    modal.style.zIndex = '10055';
    modal.innerHTML = `
      <div class="gnSvcShell" style="max-width:480px;height:auto;max-height:82vh;border-radius:22px;padding:18px;background:#fff;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h3 style="margin:0;font-size:17px;font-weight:800;">Bàn & Voucher đã lưu</h3>
          <button type="button" class="gnHubClearBtn" id="gnCloseHistModal">✕</button>
        </div>
        <div style="overflow-y:auto;">
          ${list.length ? list.map((b) => `
            <div style="padding:10px 0;border-bottom:1px solid #f1f5f9;display:flex;justify-content:space-between;gap:8px;">
              <div>
                <b style="font-size:14px;">${esc(b.name)}</b>
                <div style="font-size:12px;color:#64748b;">${esc(b.time)} · ${b.guests} khách</div>
                ${b.voucher ? `<div style="font-size:12px;color:#ea580c;font-weight:700;">${esc(b.voucher)}</div>` : ''}
              </div>
              <b style="color:#0052cc;font-size:13px;">${esc(b.code)}</b>
            </div>`).join('') : '<div style="text-align:center;color:#64748b;padding:24px 0;">Bạn chưa giữ bàn nào. Chọn nhà hàng để đặt ngay!</div>'}
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector('#gnCloseHistModal')?.addEventListener('click', () => modal.remove());
  }

  // ---------- 9. Screen 4: GoMall & Đi Chợ (GrabMart / Mall Storefront) ----------
  function filteredMallSkus() {
    const q = mallState.query.trim().toLowerCase();
    return MALL_SKUS.filter((it) => {
      if (mallState.topCat !== 'all' && mallState.topCat !== 'super' && it.mode !== mallState.topCat) return false;
      if (mallState.brand && it.brand !== mallState.brand) return false;
      if (q && !`${it.name} ${it.shop} ${it.kicker}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function renderMallBagFooter() {
    const entries = Object.entries(mallState.bag).filter(([, q]) => q > 0);
    if (!entries.length) return '';
    const count = entries.reduce((s, [, q]) => s + q, 0);
    const total = entries.reduce((s, [id, q]) => {
      const it = MALL_SKUS.find((x) => x.id === id);
      return s + (it ? it.price * q : 0);
    }, 0);
    return `
      <div class="gnVdStickyFoot" style="background:#072a5e;color:#fff;border-top:0;">
        <div style="flex:1;">
          <div style="font-size:11.5px;color:#bfdbfe;">${count} sản phẩm · Giao nhanh 30p</div>
          <div style="font-size:17px;font-weight:900;font-variant-numeric:tabular-nums;">${money(total)}</div>
        </div>
        <button type="button" class="gnBtnSoft" style="border:0;color:#0052cc;" id="gnMallCheckoutBtn">Đặt đơn ngay (+15 GoXu)</button>
      </div>`;
  }

  function renderMallGridHtml() {
    const list = filteredMallSkus();
    if (!list.length) {
      return `<div class="gnSecCard" style="grid-column:1/-1;text-align:center;color:#64748b;">Không có sản phẩm phù hợp bộ lọc.</div>`;
    }
    return list.map((it) => {
      const qty = mallState.bag[it.id] || 0;
      return `
        <article class="gnMallSkuCard">
          <div>
            <div class="gnMallSkuPhoto">
              ${imgBox(it.img, it.name, 'h-100', 'mallBag', `<span class="gnMallShipBadge">${esc(it.ship)}</span>`)}
            </div>
            <div style="padding:10px 10px 4px;">
              <div class="gnMallKicker">${esc(it.kicker)}</div>
              <div style="font-size:13.5px;font-weight:800;color:#0f172a;margin-top:2px;line-height:1.3;">${esc(it.name)}</div>
              <div style="font-size:11.5px;color:#64748b;margin-top:3px;display:flex;align-items:center;gap:4px;">${UI_SVGS.scooter} <span>${esc(it.eta)} · ${esc(it.dist)} · ${esc(it.shop)}</span></div>
            </div>
          </div>
          <div style="padding:8px 10px 10px;display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <div style="font-variant-numeric:tabular-nums;">
              <b style="font-size:14.5px;color:#0052cc;">${money(it.price)}</b>
              <s style="display:block;font-size:11px;color:#94a3b8;">${money(it.oldPrice)}</s>
            </div>
            ${qty > 0 ? `
              <div style="display:flex;align-items:center;gap:5px;">
                <button type="button" class="gnBtnSoft" style="min-height:32px;padding:0 9px;" data-mall-bag="-1" data-id="${it.id}">−</button>
                <b>${qty}</b>
                <button type="button" class="gnBtnPrimary" style="min-height:32px;padding:0 9px;" data-mall-bag="1" data-id="${it.id}">+</button>
              </div>` : `<button type="button" class="gnBtnPrimary" style="min-height:34px;padding:0 11px;font-size:12px;" data-mall-bag="1" data-id="${it.id}">+ Thêm</button>`}
          </div>
        </article>`;
    }).join('');
  }

  function renderMallHub(container) {
    container.innerHTML = `
      <div class="gnHubScreen">
        <div class="gnHubScroll">
          <div class="gnHubTop gnHubTop--mall">
            <div class="gnHubNavRow">
              <button type="button" class="gnHubCircleBtn" data-hub-back="1" aria-label="Quay lại">${SVG_BACK}</button>
              <button type="button" class="gnHubLocWrap" data-act="location">
                <span class="gnHubLocKicker">GIAO NGAY</span>
                <span class="gnHubLocMain">${esc(bridge.getAddress())} <span>⌄</span></span>
              </button>
              <button type="button" class="gnHubCircleBtn" id="gnMallHistBtn" aria-label="Đơn hàng">${SVG_ORDERS}</button>
            </div>
            <div class="gnHubSearchPill">
              ${SVG_SEARCH}
              <input id="gnMallSearchIn" type="search" value="${esc(mallState.query)}" placeholder="Co.op, Lotte Mart, sữa, mỹ phẩm..." autocomplete="off">
              ${mallState.query ? `<button type="button" class="gnHubClearBtn" id="gnMallSearchClear">✕</button>` : ''}
            </div>
            <div class="gnHubCampaignHero">
              <div class="gnHubCampaignCopy">
                <h3>THỨ 7 NỔ DEAL</h3>
                <p>Flash deal 50% | Mã 40% | Trợ ship 50K <button type="button" class="gnHubCampaignGo" data-mall-cat="mall">→</button></p>
              </div>
              <div class="gnHubCampaignSticker">
                <small>Thứ bảy</small>
                <b>NỔ DEAL</b>
              </div>
            </div>
          </div>

          <div class="gnHubSheetBody">
            <div class="gnCircleGrid" style="grid-template-columns:repeat(4,minmax(0,1fr));">
              ${MALL_TOP_CIRCLES.map((tc) => `
                <button type="button" class="gnCircleItem ${mallState.topCat === tc.id ? 'is-active' : ''}" data-mall-cat="${tc.id}">
                  <div class="gnCircleThumb" style="background:${tc.bg};">
                    ${HUB_SVGS[tc.svgKey] || ''}
                    ${tc.badge ? `<span class="gnCircleThumbBadge">${esc(tc.badge)}</span>` : ''}
                  </div>
                  <span class="gnCircleLabel">${esc(tc.label)}</span>
                </button>`).join('')}
            </div>

            <div class="gnDividerHead"><span>Nổi bật nhất</span></div>
            <div class="gnCircleGrid gnCircleGrid--5">
              ${MALL_BRAND_CIRCLES.map((br) => `
                <button type="button" class="gnCircleItem ${mallState.brand === br.id ? 'is-active' : ''}" data-mall-brand="${br.id}">
                  <div class="gnCircleThumb gnCircleThumb--brand" style="width:52px;height:52px;padding:0;">
                    ${HUB_SVGS[br.svgKey] || ''}
                  </div>
                  <span class="gnCircleLabel">${esc(br.label)}</span>
                </button>`).join('')}
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;margin:18px 0 10px;">
              <h3 style="margin:0;font-size:17px;font-weight:800;">Ensure & Mall Chính Hãng</h3>
              <button type="button" class="gnVdArrowBtn" data-mall-cat="all">›</button>
            </div>
            <div class="gnMallCardsRail">
              <button type="button" class="gnMallPromoTile" data-mall-brand="guardian">
                ${HUB_SVGS.promoBeauty}
                <strong>Làm đẹp chính hãng</strong>
                <span>Mỹ phẩm -40%</span>
              </button>
              <button type="button" class="gnMallPromoTile" data-mall-brand="711">
                ${HUB_SVGS.promoTech}
                <strong>Miniso & Tech Mall</strong>
                <span>Deal -40% & Freeship</span>
              </button>
              <button type="button" class="gnMallPromoTile" data-mall-brand="go">
                ${HUB_SVGS.promoDrinks}
                <strong>Chiều chuộng vị giác</strong>
                <span>Đồ uống -30%</span>
              </button>
              <button type="button" class="gnMallPromoTile" data-mall-brand="kingfood">
                ${HUB_SVGS.promoFresh}
                <strong>Rau thịt tươi mát</strong>
                <span>Giao 30 phút</span>
              </button>
            </div>

            <div style="margin:18px 0 10px;">
              <h3 style="margin:0;font-size:17px;font-weight:800;display:flex;align-items:center;gap:6px;">Tạp hóa & Mall chuẩn GoNow ${UI_SVGS.spark}</h3>
              <div style="font-size:12.5px;color:#64748b;margin-top:2px;">Gần nhà, giá tốt, giao nhanh, freeship 16K</div>
            </div>
            <div class="gnMallProdGrid" id="gnMallProdGrid">
              ${renderMallGridHtml()}
            </div>
          </div>
        </div>
        <div id="gnMallFooterSlot">${renderMallBagFooter()}</div>
      </div>`;

    document.getElementById('gnMallSearchIn')?.addEventListener('input', (e) => {
      mallState.query = e.target.value;
      const g = document.getElementById('gnMallProdGrid');
      if (g) g.innerHTML = renderMallGridHtml();
    });
    document.getElementById('gnMallSearchClear')?.addEventListener('click', () => {
      mallState.query = '';
      renderCurrent();
    });
    document.getElementById('gnMallHistBtn')?.addEventListener('click', () => {
      bridge.closeOverlay();
      bridge.openCartOrOrders('orders');
    });
    wireMallCheckoutBtn();
  }

  function wireMallCheckoutBtn() {
    document.getElementById('gnMallCheckoutBtn')?.addEventListener('click', () => {
      const entries = Object.entries(mallState.bag).filter(([, q]) => q > 0);
      if (!entries.length) return;
      const items = entries.map(([id, qty]) => {
        const it = MALL_SKUS.find((x) => x.id === id);
        return it ? { id: it.id, name: it.name, qty, price: it.price } : null;
      }).filter(Boolean);
      const subtotal = items.reduce((s, x) => s + x.price * x.qty, 0);
      const orderId = 'GM' + Date.now().toString().slice(-5);
      bridge.appendOrder({
        id: orderId,
        type: 'food',
        storeName: 'GoMart & Mall Official',
        detail: items.map((x) => `${x.name} × ${x.qty}`),
        items,
        subtotal,
        ship: 0,
        discount: 0,
        total: subtotal,
        pay: 'Ví GoPay / Tiền mặt',
        status: 0,
        cancelled: false,
        createdAt: new Date().toLocaleString('vi-VN'),
        ts: Date.now(),
        address: bridge.getAddress()
      });
      mallState.bag = {};
      bridge.addGoxu(15, `Đặt đơn GoMall #${orderId}`);
      bridge.toast(`Đặt đơn #${orderId} thành công (+15 GoXu)!`);
      bridge.closeOverlay();
      bridge.openCartOrOrders('orders');
    });
  }

  // ---------- 10. Screen 5: Quà tặng (Grab-Style E-Gift Hub) ----------
  function renderGiftCardsHtml() {
    const st = bridge.getState();
    const favs = st.favGifts || [];
    const q = giftState.query.trim().toLowerCase();
    const filtered = GIFT_ITEMS.filter((g) => {
      if (giftState.onlyFav && !favs.includes(g.id)) return false;
      if (giftState.cat !== 'Tất cả' && g.cat !== giftState.cat) return false;
      if (q && !`${g.name} ${g.brand} ${g.cat}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (!filtered.length) {
      return `<div class="gnSecCard" style="grid-column:1/-1;text-align:center;color:#64748b;">Không tìm thấy thẻ quà tặng phù hợp.</div>`;
    }
    return filtered.map((g) => {
      const isFav = favs.includes(g.id);
      return `
        <article class="gnVenueCard">
          <div class="gnVenueMedia" data-pick-gift="${esc(g.id)}">
            ${imgBox(g.img, g.name, 'h-100', 'giftFallback', `
              <span class="gnVenueBookingBadge">${esc(g.badge)}</span>
              <button type="button" class="gnVenueHeartBtn ${isFav ? 'is-fav' : ''}" data-fav-gift="${esc(g.id)}" aria-label="Lưu quà tặng">${SVG_HEART(isFav)}</button>
              <div class="gnVenueOrangeBar">${money(g.amount)} · Tặng ngay</div>`)}
          </div>
          <div class="gnVenueInfo" data-pick-gift="${esc(g.id)}">
            <div style="font-size:11.5px;font-weight:700;color:#0052cc;">${esc(g.brand)} · ${esc(g.cat)}</div>
            <h3 class="gnVenueTitle">${esc(g.name)}</h3>
            <div class="gnVenueMeta"><span class="gnStar">★</span><b>${g.rating}</b> · <span>${esc(g.sold)}</span> · <s>${money(g.oldPrice)}</s></div>
          </div>
        </article>`;
    }).join('');
  }

  function renderGiftHub(container) {
    const cats = ['Tất cả', 'Sinh nhật', 'Cảm ơn', 'Mời cà phê', 'Trải nghiệm'];
    const activeGift = GIFT_ITEMS.find((g) => g.id === giftState.selectedId) || GIFT_ITEMS[0];

    container.innerHTML = `
      <div class="gnHubScreen">
        <div class="gnHubScroll">
          <div class="gnHubTop gnHubTop--gift">
            <div class="gnHubNavRow">
              <button type="button" class="gnHubCircleBtn" data-hub-back="1" aria-label="Quay lại">${SVG_BACK}</button>
              <button type="button" class="gnHubLocWrap" data-act="location">
                <span class="gnHubLocKicker">QUÀ TẶNG E-GIFT TẠI</span>
                <span class="gnHubLocMain">${esc(bridge.getAddress())} <span>⌄</span></span>
              </button>
              <button type="button" class="gnHubCircleBtn ${giftState.onlyFav ? 'is-active' : ''}" id="gnGiftFavToggle" aria-label="Yêu thích">${SVG_HEART(giftState.onlyFav)}</button>
            </div>
            <div class="gnHubSearchPill">
              ${SVG_SEARCH}
              <input id="gnGiftSearchIn" type="search" value="${esc(giftState.query)}" placeholder="Tìm thẻ quà cà phê, ẩm thực, spa..." autocomplete="off">
            </div>
            <div class="gnHubCampaignHero">
              <div class="gnHubCampaignCopy">
                <h3>TRAO QUÀ TỨC THÌ</h3>
                <p>Tặng bạn bè mã E-Gift & Hoàn ngay 10% GoXu</p>
              </div>
              <div class="gnHubCampaignSticker" style="width:108px;height:74px;flex-direction:row;gap:6px;padding:6px 8px;">
                ${HUB_SVGS.giftFallback}
                <div style="text-align:left;"><small>E-GIFT</small><b style="display:block;">-17%</b></div>
              </div>
            </div>
          </div>

          <div class="gnHubSheetBody">
            <div class="gnFilterBar">
              ${cats.map((c) => {
                const ic = c === 'Tất cả' ? UI_SVGS.sliders : c === 'Mời cà phê' ? UI_SVGS.utensils : c === 'Trải nghiệm' ? UI_SVGS.spark : '';
                return `<button type="button" class="gnFilterChip ${giftState.cat === c ? 'active' : ''}" data-gift-cat="${esc(c)}">${ic}${esc(c)}</button>`;
              }).join('')}
            </div>

            <div class="gnDividerHead"><span>Bộ sưu tập Quà tặng</span></div>
            <div class="gnVenueFeed" id="gnGiftFeed">
              ${renderGiftCardsHtml()}
            </div>

            <div class="gnDividerHead"><span>Gửi thẻ E-Gift: ${esc(activeGift.brand)}</span></div>
            <div class="gnSecCard" id="gnGiftComposerCard">
              <form id="gnGiftSubmitForm">
                <label class="gnField">Tên người nhận<input id="gnGiftToIn" required placeholder="VD: Minh Anh" value="${esc(giftState.to)}"></label>
                <div style="font-size:12.5px;font-weight:700;color:#334155;margin-bottom:6px;">Chọn mệnh giá thẻ</div>
                <div class="gnChipRow">
                  ${[50000, 100000, 200000, 500000].map((amt) => `<button type="button" class="gnChipBtn ${giftState.amount === amt ? 'active' : ''}" data-gift-amt-pick="${amt}">${money(amt)}</button>`).join('')}
                </div>
                <label class="gnField">Lời chúc gửi kèm<input id="gnGiftMsgIn" value="${esc(giftState.msg)}"></label>
                <button type="submit" class="gnBtnPrimary" style="width:100%;">Gửi E-Gift ngay (${money(giftState.amount)})</button>
              </form>
            </div>
          </div>
        </div>
      </div>`;

    document.getElementById('gnGiftSearchIn')?.addEventListener('input', (e) => {
      giftState.query = e.target.value;
      const feed = document.getElementById('gnGiftFeed');
      if (feed) feed.innerHTML = renderGiftCardsHtml();
    });
    document.getElementById('gnGiftFavToggle')?.addEventListener('click', () => {
      giftState.onlyFav = !giftState.onlyFav;
      renderCurrent();
    });
    document.getElementById('gnGiftSubmitForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const to = document.getElementById('gnGiftToIn')?.value.trim();
      const msg = document.getElementById('gnGiftMsgIn')?.value.trim() || '';
      if (!to) return;
      const code = 'GIFT' + Math.floor(1000 + Math.random() * 9000);
      const s2 = bridge.getState();
      if (!Array.isArray(s2.gifts)) s2.gifts = [];
      s2.gifts.unshift({ occasion: activeGift.cat, to, amount: giftState.amount, msg, code, time: new Date().toLocaleString('vi-VN') });
      bridge.addGoxu(10, `Gửi E-Gift ${code} tới ${to}`);
      bridge.toast(`Đã gửi thẻ ${code} tới ${to} (+10 GoXu)!`);
      giftState.to = '';
      renderCurrent();
    });
  }

  // ---------- 11. Screen 6: Khách sạn (Grab-Style GoStay Hub) ----------
  function renderHotelCardsHtml() {
    const st = bridge.getState();
    const favs = st.favHotels || [];
    const q = hotelState.query.trim().toLowerCase();
    const filtered = HOTEL_ITEMS.filter((h) => {
      if (hotelState.onlyFav && !favs.includes(h.id)) return false;
      if (hotelState.city !== 'Tất cả' && h.city !== hotelState.city) return false;
      if (q && !`${h.name} ${h.city} ${h.area}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (!filtered.length) {
      return `<div class="gnSecCard" style="grid-column:1/-1;text-align:center;color:#64748b;">Không có khách sạn phù hợp tìm kiếm.</div>`;
    }
    return filtered.map((h) => {
      const isFav = favs.includes(h.id);
      return `
        <article class="gnVenueCard">
          <div class="gnVenueMedia" data-pick-hotel="${esc(h.id)}">
            ${imgBox(h.img, h.name, 'h-100', 'hotelFallback', `
              <span class="gnVenueBookingBadge">${esc(h.badge)}</span>
              <button type="button" class="gnVenueHeartBtn ${isFav ? 'is-fav' : ''}" data-fav-hotel="${esc(h.id)}" aria-label="Lưu khách sạn">${SVG_HEART(isFav)}</button>
              <div class="gnVenueOrangeBar">${money(h.price)} / đêm · Tổng ${hotelState.nights} đêm: ${money(h.price * hotelState.nights)}</div>`)}
          </div>
          <div class="gnVenueInfo" data-pick-hotel="${esc(h.id)}">
            <div style="font-size:11.5px;font-weight:700;color:#0284c7;">${esc(h.city)} · ${esc(h.area)}</div>
            <h3 class="gnVenueTitle">${esc(h.name)}</h3>
            <div class="gnVenueMeta"><span class="gnStar">★</span><b>${h.rating}</b> (${h.reviews}) · ${esc(h.tags.join(' · '))}</div>
          </div>
        </article>`;
    }).join('');
  }

  function renderHotelHub(container) {
    const cities = ['Tất cả', 'TP.HCM', 'Đà Lạt', 'Phú Quốc', 'Đà Nẵng'];
    const bookingHotel = HOTEL_ITEMS.find((h) => h.id === hotelState.bookingId);

    container.innerHTML = `
      <div class="gnHubScreen">
        <div class="gnHubScroll">
          <div class="gnHubTop gnHubTop--hotel">
            <div class="gnHubNavRow">
              <button type="button" class="gnHubCircleBtn" data-hub-back="1" aria-label="Quay lại">${SVG_BACK}</button>
              <button type="button" class="gnHubLocWrap">
                <span class="gnHubLocKicker">KHÁCH SẠN GOSTAY</span>
                <span class="gnHubLocMain">${esc(hotelState.city === 'Tất cả' ? 'Toàn quốc · Giá thành viên' : hotelState.city)}</span>
              </button>
              <button type="button" class="gnHubCircleBtn ${hotelState.onlyFav ? 'is-active' : ''}" id="gnHotelFavToggle" aria-label="Yêu thích">${SVG_HEART(hotelState.onlyFav)}</button>
            </div>
            <div class="gnHubSearchPill">
              ${SVG_SEARCH}
              <input id="gnHotelSearchIn" type="search" value="${esc(hotelState.query)}" placeholder="Tìm resort, khách sạn, Đà Lạt, Phú Quốc..." autocomplete="off">
            </div>
            <div class="gnHubCampaignHero">
              <div class="gnHubCampaignCopy">
                <h3>NGHỈ DƯỠNG GIÁ TỐT</h3>
                <p>Hủy phòng miễn phí · Tích ngay +30 GoXu mỗi lượt đặt</p>
              </div>
              <div class="gnHubCampaignSticker" style="width:108px;height:74px;flex-direction:row;gap:6px;padding:6px 8px;">
                ${HUB_SVGS.hotelFallback}
                <div style="text-align:left;"><small>GOSTAY</small><b style="display:block;">-23%</b></div>
              </div>
            </div>
          </div>

          <div class="gnHubSheetBody">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
              <div class="gnFilterBar" style="padding:0;">
                ${cities.map((c) => `<button type="button" class="gnFilterChip ${hotelState.city === c ? 'active' : ''}" data-hotel-city-pick="${esc(c)}">${c === 'Tất cả' ? UI_SVGS.sliders : UI_SVGS.pin}${esc(c)}</button>`).join('')}
              </div>
              <div style="display:flex;align-items:center;gap:6px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:999px;padding:4px 10px;">
                <span style="font-size:12px;font-weight:700;color:#475569;">Số đêm:</span>
                <button type="button" class="gnBtnSoft" style="min-height:28px;padding:0 8px;border-radius:999px;" data-hotel-n-step="-1">−</button>
                <b style="min-width:16px;text-align:center;">${hotelState.nights}</b>
                <button type="button" class="gnBtnSoft" style="min-height:28px;padding:0 8px;border-radius:999px;" data-hotel-n-step="1">+</button>
              </div>
            </div>

            <div class="gnDividerHead"><span>Điểm dừng chân nổi bật</span></div>
            <div class="gnVenueFeed" id="gnHotelFeed">
              ${renderHotelCardsHtml()}
            </div>

            ${bookingHotel ? `
              <div class="gnSecCard" style="margin-top:16px;border-color:#0052cc;">
                <h3 style="margin:0 0 8px;font-size:15.5px;font-weight:800;">Xác nhận đặt phòng: ${esc(bookingHotel.name)}</h3>
                <form id="gnHotelBookForm">
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                    <label class="gnField">Khách nhận phòng<input id="gnHotelGuestIn" required value="${esc(bridge.getCustomerName())}"></label>
                    <label class="gnField">Tổng ${hotelState.nights} đêm<input disabled value="${money(bookingHotel.price * hotelState.nights)}"></label>
                  </div>
                  <button type="submit" class="gnBtnPrimary" style="width:100%;">Hoàn tất đặt phòng (+30 GoXu)</button>
                </form>
              </div>` : ''}
          </div>
        </div>
      </div>`;

    document.getElementById('gnHotelSearchIn')?.addEventListener('input', (e) => {
      hotelState.query = e.target.value;
      const feed = document.getElementById('gnHotelFeed');
      if (feed) feed.innerHTML = renderHotelCardsHtml();
    });
    document.getElementById('gnHotelFavToggle')?.addEventListener('click', () => {
      hotelState.onlyFav = !hotelState.onlyFav;
      renderCurrent();
    });
    document.getElementById('gnHotelBookForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!bookingHotel) return;
      const guest = document.getElementById('gnHotelGuestIn')?.value.trim() || bridge.getCustomerName();
      const total = bookingHotel.price * hotelState.nights;
      const id = 'HT' + Date.now().toString().slice(-5);
      bridge.appendOrder({
        id,
        type: 'food',
        storeName: `${bookingHotel.name} (${hotelState.nights} đêm)`,
        detail: [`Khách: ${guest} · ${bookingHotel.city}`],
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
      bridge.addGoxu(30, `Đặt phòng ${bookingHotel.name}`);
      bridge.toast(`Đặt phòng ${id} thành công (+30 GoXu)!`);
      bridge.closeOverlay();
      bridge.openCartOrOrders('orders');
    });
  }

  // ---------- 12. Lightbox Viewer (Menu Pages / Venue Gallery) ----------
  function openLightbox(items, startIdx) {
    if (!items || !items.length) return;
    let cur = Math.max(0, Math.min(items.length - 1, Number(startIdx) || 0));
    const wrap = document.createElement('div');
    wrap.className = 'gnLightboxWrap';
    const paint = () => {
      const it = items[cur];
      wrap.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <b style="font-size:14px;">${cur + 1} / ${items.length}</b>
          <button type="button" class="gnHubCircleBtn" id="gnLbClose" aria-label="Đóng">✕</button>
        </div>
        <div class="gnLightboxStage">
          ${items.length > 1 ? `<button type="button" class="gnLightboxNav prev" id="gnLbPrev">‹</button>` : ''}
          <img src="${esc(it.img)}" alt="${esc(it.caption || '')}" referrerpolicy="no-referrer">
          ${items.length > 1 ? `<button type="button" class="gnLightboxNav next" id="gnLbNext">›</button>` : ''}
        </div>
        <div style="text-align:center;font-size:13.5px;color:#e2e8f0;padding-bottom:8px;">${esc(it.caption || '')}</div>`;
      wrap.querySelector('#gnLbClose')?.addEventListener('click', () => wrap.remove());
      wrap.querySelector('#gnLbPrev')?.addEventListener('click', () => { cur = (cur - 1 + items.length) % items.length; paint(); });
      wrap.querySelector('#gnLbNext')?.addEventListener('click', () => { cur = (cur + 1) % items.length; paint(); });
    };
    paint();
    document.body.appendChild(wrap);
  }

  // ---------- 13. Delegated Hub Events ----------
  document.addEventListener('click', (e) => {
    const ov = document.getElementById('gnSvcOverlay');
    if (!ov || ov.hidden || !ov.classList.contains('gnSvcOverlay--hub')) return;

    if (e.target.closest('[data-hub-back]')) {
      popScreen();
      return;
    }

    const colBtn = e.target.closest('[data-open-col]');
    if (colBtn) {
      dineState.chip = 'all';
      pushScreen({ type: 'dine_col', colId: colBtn.dataset.openCol, title: colBtn.dataset.colTitle || 'Nhà hàng' });
      return;
    }

    const favVenueBtn = e.target.closest('[data-hub-fav-venue]');
    if (favVenueBtn) {
      e.stopPropagation();
      const id = favVenueBtn.dataset.hubFavVenue;
      const st = bridge.getState();
      if (!Array.isArray(st.favVenues)) st.favVenues = [];
      const idx = st.favVenues.indexOf(id);
      if (idx >= 0) st.favVenues.splice(idx, 1);
      else st.favVenues.push(id);
      bridge.saveState();
      renderCurrent();
      return;
    }

    const openVenueBtn = e.target.closest('[data-open-venue]');
    if (openVenueBtn) {
      detailState = { venueId: openVenueBtn.dataset.openVenue, branchIdx: 0, selectedVoucherIdx: 0, activeTab: 'voucher', showTerms: false };
      pushScreen({ type: 'venue_detail', venueId: openVenueBtn.dataset.openVenue });
      return;
    }

    const dineChip = e.target.closest('[data-dine-chip]');
    if (dineChip) {
      dineState.chip = dineChip.dataset.dineChip;
      renderCurrent();
      return;
    }

    const vdTab = e.target.closest('[data-vd-tab], [data-vd-jump]');
    if (vdTab) {
      const id = vdTab.dataset.vdTab || vdTab.dataset.vdJump;
      detailState.activeTab = id;
      document.querySelectorAll('.gnVdTabBtn').forEach((b) => b.classList.toggle('active', b.dataset.vdTab === id));
      const sec = document.getElementById(`gnVdSec_${id}`);
      const scroller = document.getElementById('gnVdScroll');
      if (sec && scroller) {
        scroller.scrollTo({ top: Math.max(0, sec.offsetTop - 52), behavior: 'smooth' });
      }
      return;
    }

    const pickVoucher = e.target.closest('[data-pick-voucher]');
    if (pickVoucher) {
      detailState.selectedVoucherIdx = Number(pickVoucher.dataset.pickVoucher || 0);
      renderCurrent();
      return;
    }

    const lbTrigger = e.target.closest('[data-open-lightbox]');
    if (lbTrigger) {
      const v = VENUES.find((x) => x.id === detailState.venueId) || VENUES[0];
      const idx = Number(lbTrigger.dataset.lbIdx || 0);
      if (lbTrigger.dataset.openLightbox === 'menus') {
        openLightbox(v.menus.map((m) => ({ img: m.img, caption: `${v.name} · ${m.title}` })), idx);
      } else {
        openLightbox(v.photos.map((p, k) => ({ img: p, caption: `${v.name} · Ảnh ${k + 1}` })), idx);
      }
      return;
    }

    const copyAddr = e.target.closest('[data-copy-addr]');
    if (copyAddr) {
      const a = copyAddr.dataset.copyAddr;
      if (navigator.clipboard) navigator.clipboard.writeText(a).catch(() => {});
      bridge.toast('Đã sao chép địa chỉ nhà hàng!');
      return;
    }

    const mallCatBtn = e.target.closest('[data-mall-cat]');
    if (mallCatBtn) {
      mallState.topCat = mallCatBtn.dataset.mallCat;
      renderCurrent();
      return;
    }

    const mallBrandBtn = e.target.closest('[data-mall-brand]');
    if (mallBrandBtn) {
      const bId = mallBrandBtn.dataset.mallBrand;
      mallState.brand = mallState.brand === bId ? '' : bId;
      renderCurrent();
      return;
    }

    const mallBagBtn = e.target.closest('[data-mall-bag]');
    if (mallBagBtn) {
      const id = mallBagBtn.dataset.id;
      mallState.bag[id] = Math.max(0, (mallState.bag[id] || 0) + Number(mallBagBtn.dataset.mallBag || 0));
      const g = document.getElementById('gnMallProdGrid');
      const f = document.getElementById('gnMallFooterSlot');
      if (g) g.innerHTML = renderMallGridHtml();
      if (f) {
        f.innerHTML = renderMallBagFooter();
        wireMallCheckoutBtn();
      }
      return;
    }

    const giftCatBtn = e.target.closest('[data-gift-cat]');
    if (giftCatBtn) {
      giftState.cat = giftCatBtn.dataset.giftCat;
      renderCurrent();
      return;
    }

    const favGiftBtn = e.target.closest('[data-fav-gift]');
    if (favGiftBtn) {
      e.stopPropagation();
      const id = favGiftBtn.dataset.favGift;
      const st = bridge.getState();
      if (!Array.isArray(st.favGifts)) st.favGifts = [];
      const i = st.favGifts.indexOf(id);
      if (i >= 0) st.favGifts.splice(i, 1);
      else st.favGifts.push(id);
      bridge.saveState();
      renderCurrent();
      return;
    }

    const pickGiftBtn = e.target.closest('[data-pick-gift]');
    if (pickGiftBtn) {
      giftState.selectedId = pickGiftBtn.dataset.pickGift;
      const g = GIFT_ITEMS.find((x) => x.id === giftState.selectedId);
      if (g) giftState.amount = g.amount;
      renderCurrent();
      document.getElementById('gnGiftComposerCard')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const giftAmtBtn = e.target.closest('[data-gift-amt-pick]');
    if (giftAmtBtn) {
      giftState.amount = Number(giftAmtBtn.dataset.giftAmtPick || 100000);
      renderCurrent();
      return;
    }

    const hotelCityBtn = e.target.closest('[data-hotel-city-pick]');
    if (hotelCityBtn) {
      hotelState.city = hotelCityBtn.dataset.hotelCityPick;
      renderCurrent();
      return;
    }

    const hotelNightBtn = e.target.closest('[data-hotel-n-step]');
    if (hotelNightBtn) {
      hotelState.nights = Math.max(1, Math.min(14, hotelState.nights + Number(hotelNightBtn.dataset.hotelNStep)));
      renderCurrent();
      return;
    }

    const favHotelBtn = e.target.closest('[data-fav-hotel]');
    if (favHotelBtn) {
      e.stopPropagation();
      const id = favHotelBtn.dataset.favHotel;
      const st = bridge.getState();
      if (!Array.isArray(st.favHotels)) st.favHotels = [];
      const i = st.favHotels.indexOf(id);
      if (i >= 0) st.favHotels.splice(i, 1);
      else st.favHotels.push(id);
      bridge.saveState();
      renderCurrent();
      return;
    }

    const pickHotelBtn = e.target.closest('[data-pick-hotel]');
    if (pickHotelBtn) {
      hotelState.bookingId = pickHotelBtn.dataset.pickHotel;
      renderCurrent();
    }
  });

  window.GoNowHubs = { setBridge, openHub, popScreen };
})();
