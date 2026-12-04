// [AI] GoExpress phần 1: tải Leaflet, địa chỉ ngược, tính km, dữ liệu dịch vụ/địa điểm mẫu, CSS responsive và nút lối tắt Express ở trang chủ. Xuất window.__gnExpress.
// Tách từ app.js (dòng 5370, 5372–5770). Nạp theo đúng thứ tự trong index.html.
(function installGoExpressCore() {
  const _esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const _money = n => Number(n || 0).toLocaleString('vi-VN') + 'đ';

  // Nạp thư viện bản đồ tương tác Leaflet (OpenStreetMap)
  function ensureLeaflet(cb) {
    if (window.L) return cb();
    if (!document.getElementById('gnLeafletCSS')) {
      const link = document.createElement('link');
      link.id = 'gnLeafletCSS';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    if (!document.getElementById('gnLeafletJS')) {
      const sc = document.createElement('script');
      sc.id = 'gnLeafletJS';
      sc.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      sc.onload = cb;
      document.head.appendChild(sc);
    } else {
      const wait = setInterval(() => {
        if (window.L) { clearInterval(wait); cb(); }
      }, 100);
    }
  }

  // Dịch ngược tọa độ (lat, lng) sang tên đường/quận thật qua Nominatim (miễn phí)
  async function reverseGeocode(lat, lng) {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=vi`);
      const data = await res.json();
      if (data && data.address) {
        const a = data.address;
        const street = [a.house_number, a.road].filter(Boolean).join(' ');
        const ward = a.suburb || a.quarter || a.neighbourhood || '';
        const dist = a.city_district || a.district || a.county || '';
        const shortName = [street || a.amenity || a.building || 'Vị trí đã ghim', dist || ward].filter(Boolean).join(', ');
        return {
          addr: shortName,
          full: data.display_name || shortName
        };
      }
    } catch {}
    const fallback = `Tọa độ (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
    return { addr: fallback, full: fallback };
  }

  // Tính khoảng cách đường chim bay nhân hệ số đường phố (km)
  function calcDistanceKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) ** 2;
    const straight = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.max(0.8, Number((straight * 1.28).toFixed(1)));
  }

  if (!document.getElementById('gnExpressResponsiveCSS')) {
    const st = document.createElement('style');
    st.id = 'gnExpressResponsiveCSS';
    st.textContent = `
      #gnExpressApp {
        position: fixed; inset: 0; z-index: 9990;
        background: rgba(15, 23, 42, 0.58);
        backdrop-filter: blur(4px);
        display: flex; align-items: center; justify-content: center;
        padding: 16px;
        font-family: inherit;
      }
      #gnExpressApp[hidden] { display: none !important; }
      .gexShell {
        width: 100%; max-width: 1140px; height: 92vh; max-height: 840px;
        background: #f8fafc; border-radius: 24px;
        box-shadow: 0 25px 60px rgba(0, 0, 0, 0.28);
        display: flex; flex-direction: column; overflow: hidden;
        position: relative;
      }
      .gexTopHeader {
        background: linear-gradient(135deg, #0052cc 0%, #0041a8 100%);
        color: #fff; padding: 14px 24px;
        display: flex; align-items: center; justify-content: space-between;
        flex-shrink: 0;
      }
      .gexIconBtn {
        width: 38px; height: 38px; border-radius: 50%; border: none;
        background: rgba(255,255,255,0.2); color: #fff;
        font-size: 18px; font-weight: 800; cursor: pointer;
        display: grid; place-items: center; transition: .15s;
      }
      .gexIconBtn:hover { background: rgba(255,255,255,0.32); }
      .gexIconBtn.dark { background: #f1f5f9; color: #0f172a; }
      .gexIconBtn.dark:hover { background: #e2e8f0; }

      .gexBodyGrid {
        flex: 1; overflow-y: auto; padding: 18px 24px;
        display: grid; grid-template-columns: 1.18fr 0.82fr; gap: 20px;
        align-items: start;
      }
      @media (max-width: 860px) {
        #gnExpressApp { padding: 0; }
        .gexShell { max-width: 100%; height: 100vh; max-height: 100vh; border-radius: 0; }
        .gexBodyGrid { grid-template-columns: 1fr; padding: 14px 16px 90px; gap: 14px; }
      }

      .gexCard {
        background: #fff; border-radius: 18px; padding: 16px 18px;
        border: 1px solid #e2e8f0;
        box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
      }
      .gexSecTitle {
        margin: 0 0 12px; font-size: 15px; font-weight: 800; color: #0f172a;
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
      }

      /* Khung Bản đồ tương tác thật */
      .gexMapWrap {
        position: relative; width: 100%; height: 260px; border-radius: 16px;
        overflow: hidden; border: 1.5px solid #cbd5e1; margin-bottom: 14px;
        background: #e2e8f0;
      }
      #gexLeafletMap {
        width: 100%; height: 100%; z-index: 1; cursor: crosshair;
      }
      .gexMapControlsTop {
        position: absolute; top: 10px; left: 10px; right: 10px; z-index: 500;
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        pointer-events: none; flex-wrap: wrap;
      }
      .gexPinSwitch {
        pointer-events: auto; display: inline-flex; background: rgba(255,255,255,0.96);
        padding: 3px; border-radius: 999px; box-shadow: 0 4px 14px rgba(0,0,0,0.14);
        border: 1px solid #cbd5e1;
      }
      .gexPinModeBtn {
        border: none; background: transparent; padding: 5px 11px; border-radius: 999px;
        font-size: 11.5px; font-weight: 800; cursor: pointer; color: #475569; transition: .15s;
      }
      .gexPinModeBtn.activePick { background: #0052cc; color: #fff; }
      .gexPinModeBtn.activeDrop { background: #dc2626; color: #fff; }

      .gexGpsBtn {
        pointer-events: auto; display: inline-flex; align-items: center; gap: 5px;
        background: #fff; color: #0f172a; border: 1px solid #cbd5e1;
        padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 800;
        cursor: pointer; box-shadow: 0 4px 14px rgba(0,0,0,0.14); transition: .15s;
      }
      .gexGpsBtn:hover { background: #ebf3ff; border-color: #0052cc; color: #0052cc; }

      .gexMapBottomInfo {
        position: absolute; bottom: 10px; left: 10px; right: 10px; z-index: 500;
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        pointer-events: none;
      }
      .gexMapPill {
        background: rgba(15, 23, 42, 0.86); color: #fff;
        padding: 5px 12px; border-radius: 999px; font-size: 11.5px; font-weight: 700;
        backdrop-filter: blur(4px);
      }

      /* Lộ trình nhận - giao */
      .gexRouteBox { display: flex; gap: 12px; align-items: stretch; }
      .gexDots { display: flex; flex-direction: column; align-items: center; padding: 12px 0; }
      .gexDotBlue { width: 12px; height: 12px; border-radius: 50%; background: #0052cc; box-shadow: 0 0 0 4px #ebf3ff; }
      .gexDotLine { flex: 1; width: 2px; background: repeating-linear-gradient(to bottom, #cbd5e1 0 4px, transparent 4px 8px); margin: 4px 0; }
      .gexDotRed { width: 12px; height: 12px; border-radius: 50%; background: #dc2626; box-shadow: 0 0 0 4px #fee2e2; }
      .gexAddrSlot {
        flex: 1; padding: 10px 14px; border-radius: 14px; background: #f8fafc;
        border: 1.5px solid #e2e8f0; cursor: pointer; transition: .15s;
      }
      .gexAddrSlot:hover { border-color: #0052cc; background: #ebf3ff; }
      .gexSwapBtn {
        align-self: center; width: 38px; height: 38px; border-radius: 12px;
        border: 1px solid #e2e8f0; background: #fff; font-size: 16px;
        cursor: pointer; flex-shrink: 0;
      }
      .gexSwapBtn:hover { background: #f1f5f9; }

      .gexChipRow { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
      .gexChip {
        padding: 6px 12px; border-radius: 999px; border: 1px solid #cbd5e1;
        background: #fff; font-size: 12.5px; font-weight: 600; color: #334155;
        cursor: pointer; transition: .15s;
      }
      .gexChip:hover { border-color: #0052cc; color: #0052cc; background: #ebf3ff; }

      .gexSvcGrid { display: grid; grid-template-columns: 1fr; gap: 10px; }
      .gexSvcItem {
        display: flex; align-items: center; gap: 12px; padding: 11px 14px;
        border-radius: 14px; border: 1.5px solid #e2e8f0; cursor: pointer;
        transition: .15s; background: #fff;
      }
      .gexSvcItem:hover { border-color: #93c5fd; }
      .gexSvcItem.active { border-color: #0052cc; background: #ebf3ff; }
      .gexSvcIco {
        width: 42px; height: 42px; border-radius: 12px; background: #ebf3ff;
        display: grid; place-items: center; font-size: 22px; flex-shrink: 0;
      }

      /* Khung chụp/tải ảnh bắt buộc */
      .gexPhotoDrop {
        border: 2px dashed #94a3b8; border-radius: 16px; padding: 14px;
        text-align: center; background: #f8fafc; cursor: pointer;
        transition: .15s; position: relative;
      }
      .gexPhotoDrop:hover { border-color: #0052cc; background: #ebf3ff; }
      .gexPhotoDrop.hasImg { border-style: solid; border-color: #0052cc; background: #ebf3ff; }
      .gexPhotoDrop.missingErr { border-color: #dc2626; background: #fee2e2; animation: gexShake .35s ease; }
      .gexPhotoPreview {
        width: 100%; max-height: 155px; object-fit: cover;
        border-radius: 12px; display: block; margin: 0 auto 8px;
      }

      .gexInput, .gexSelect {
        width: 100%; padding: 10px 12px; border-radius: 11px;
        border: 1.5px solid #cbd5e1; font-size: 13.5px; outline: none;
        box-sizing: border-box; background: #fff;
      }
      .gexInput:focus, .gexSelect:focus { border-color: #0052cc; }
      .gexPrimaryBtn {
        width: 100%; padding: 14px 20px; border-radius: 14px; border: none;
        background: linear-gradient(135deg, #0052cc, #0041a8); color: #fff;
        font-size: 15px; font-weight: 800; cursor: pointer;
        box-shadow: 0 8px 20px rgba(0, 82, 204, 0.28); transition: .15s;
      }
      .gexPrimaryBtn:hover { filter: brightness(1.04); transform: translateY(-1px); }

      .gexSubModal {
        position: absolute; inset: 0; z-index: 600; background: #fff;
        display: flex; flex-direction: column; overflow-y: auto;
      }

      .gexSuccessOverlay {
        position: fixed; inset: 0; z-index: 10050;
        background: rgba(15, 23, 42, 0.65); backdrop-filter: blur(4px);
        display: grid; place-items: center; padding: 16px;
        animation: gexFadeIn .22s ease;
      }
      .gexSuccessCard {
        background: #fff; width: 100%; max-width: 430px; border-radius: 26px;
        padding: 28px 24px 22px; text-align: center;
        box-shadow: 0 25px 60px rgba(0,0,0,.3);
        animation: gexPopScale .32s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .gexCheckWrap {
        width: 84px; height: 84px; margin: 0 auto 14px; position: relative;
        display: grid; place-items: center;
      }
      .gexRadarRing {
        position: absolute; inset: 0; border-radius: 50%;
        border: 3px solid #0052cc;
        animation: gexRadar 1.5s infinite ease-out;
      }
      .gexCheckCircle {
        width: 66px; height: 66px; border-radius: 50%;
        background: linear-gradient(135deg, #0284c7, #0052cc); color: #fff;
        display: grid; place-items: center;
        box-shadow: 0 10px 24px rgba(0, 82, 204, 0.4);
      }
      .gexCheckSvg path {
        stroke-dasharray: 30; stroke-dashoffset: 30;
        animation: gexDrawTick .45s .15s forwards ease-out;
      }
      .gexDriverPingBadge {
        display: inline-flex; align-items: center; gap: 8px;
        background: #ebf3ff; color: #00419e; border: 1px solid #bfdbfe;
        padding: 7px 14px; border-radius: 999px; font-size: 12.5px; font-weight: 700;
        margin: 12px 0 14px;
      }
      .gexPingDot {
        width: 9px; height: 9px; border-radius: 50%; background: #0052cc;
        box-shadow: 0 0 0 0 rgba(0,82,204,0.7);
        animation: gexPulse 1.3s infinite;
      }

      @keyframes gexFadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes gexPopScale { from { opacity: 0; transform: scale(.82); } to { opacity: 1; transform: scale(1); } }
      @keyframes gexRadar { 0% { transform: scale(.8); opacity: .9; } 100% { transform: scale(1.45); opacity: 0; } }
      @keyframes gexDrawTick { to { stroke-dashoffset: 0; } }
      @keyframes gexPulse { 0% { box-shadow: 0 0 0 0 rgba(0,82,204,.7); } 70% { box-shadow: 0 0 0 8px rgba(0,82,204,0); } 100% { box-shadow: 0 0 0 0 rgba(0,82,204,0); } }
      @keyframes gexShake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
    `;
    document.head.appendChild(st);
  }

  const PRESET_PLACES = [
    { name: "86 Đường số 27, Quận 7", full: "86 Đường số 27, P. Tân Phong, Quận 7, TP.HCM", lat: 10.7385, lng: 106.7118 },
    { name: "Sân Bay Tân Sơn Nhất (T2)", full: "Ga Quốc Tế - Nhà Ga 2, Trường Sơn, Tân Bình, TP.HCM", lat: 10.8185, lng: 106.6588 },
    { name: "Vinhomes Central Park", full: "208 Nguyễn Hữu Cảnh, Bình Thạnh, TP.HCM", lat: 10.7949, lng: 106.7218 },
    { name: "Chợ Bến Thành, Quận 1", full: "Lê Lợi, P. Bến Thành, Quận 1, TP.HCM", lat: 10.7725, lng: 106.6980 },
    { name: "AEON Mall Tân Phú", full: "30 Bờ Bao Tân Thắng, Sơn Kỳ, Tân Phú, TP.HCM", lat: 10.8016, lng: 106.6177 }
  ];

  const SERVICES = [
    { id: "priority", name: "Siêu Tốc (Ưu Tiên)", desc: "Tài xế lấy hàng ngay, giao thẳng 1 điểm", base: 38000, icon: "⚡", speedMin: 22 },
    { id: "fast",     name: "Giao Nhanh 1H",      desc: "Lấy hàng trong 15 phút, giao nội thành", base: 25000, icon: "📦", speedMin: 35 },
    { id: "saver",    name: "Tiết Kiệm",          desc: "Ghép tuyến tối ưu chi phí, giao trong ngày", base: 18000, icon: "🏷️", speedMin: 55 },
    { id: "van",      name: "Xe Tải Van 500kg",   desc: "Hàng cồng kềnh, máy móc, chuyển đồ", base: 115000, icon: "🚐", speedMin: 40 }
  ];

  const ADDONS = [
    { id: "cod",    name: "Thu tiền hộ (COD)", price: 5000 },
    { id: "door",   name: "Giao tận tay lên lầu/chung cư", price: 10000 },
    { id: "fragile",name: "Bảo hiểm hàng dễ vỡ / giá trị cao", price: 8000 }
  ];

  function getActiveUser() {
    for (const k of ['gonow_user', 'gn_user', 'currentUser']) {
      try {
        const u = JSON.parse(localStorage.getItem(k) || 'null');
        if (u && (u.name || u.email || u.uid)) return u;
      } catch {}
    }
    return null;
  }

  function injectExpressShortcut() {
    const quickGrid = document.getElementById('quick') || document.querySelector('.quick');
    if (!quickGrid || document.getElementById('gonowExpressQuickBtn')) return;

    // Tự dựng nút (KHÔNG clone nút "Đồ ăn" nữa) để nhãn + hành động luôn đúng là "Giao hàng"
    const expressBtn = document.createElement('button');
    expressBtn.type = 'button';
    expressBtn.className = 'qk';
    expressBtn.id = 'gonowExpressQuickBtn';
    expressBtn.dataset.act = 'express';
    expressBtn.dataset.gxExpress = '1';   // food-hub.js nhận biết đây là nút Giao hàng, không mở trang Đồ ăn
    expressBtn.innerHTML = `<span class="qIcon"><svg viewBox="0 0 64 64" width="38" height="38" style="display:block;margin:auto;">
        <defs>
          <linearGradient id="pkgTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f6c27a"/><stop offset="100%" stop-color="#e09c44"/></linearGradient>
          <linearGradient id="pkgLeft" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#d98a2b"/><stop offset="100%" stop-color="#b86c14"/></linearGradient>
          <linearGradient id="pkgRight" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c4781d"/><stop offset="100%" stop-color="#9e590b"/></linearGradient>
        </defs>
        <polygon points="32,10 54,21 32,32 10,21" fill="url(#pkgTop)"/>
        <polygon points="10,21 32,32 32,54 10,43" fill="url(#pkgLeft)"/>
        <polygon points="54,21 32,32 32,54 54,43" fill="url(#pkgRight)"/>
        <polygon points="21,15.5 43,26.5 39,28.5 17,17.5" fill="#fff3e0" opacity="0.85"/>
      </svg></span><span>Giao hàng</span>`;

    expressBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (typeof openExpressModal === 'function') openExpressModal();
      else if (typeof window.openGoExpress === 'function') window.openGoExpress();
    });

    // Chèn ngay sau "Xe máy" (vị trí thứ 3), hoặc cuối hàng nếu chưa đủ nút
    const items = quickGrid.querySelectorAll('.qk');
    if (items.length >= 2) items[1].after(expressBtn);
    else quickGrid.appendChild(expressBtn);
  }

  // Chạy ngay khi DOM sẵn sàng
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectExpressShortcut);
  } else {
    injectExpressShortcut();
  }

  // Tự động khôi phục ngay lập tức nếu .quick bị render lại hoặc mạng tải chậm
  const quickObserver = new MutationObserver(() => {
    if (document.querySelector('.quick') && !document.getElementById('gonowExpressQuickBtn')) {
      injectExpressShortcut();
    }
  });
  quickObserver.observe(document.body, { childList: true, subtree: true });

  // Chia sẻ cho express-page.js và express-member-badge-sync.js
  window.__gnExpress = { _esc, _money, ensureLeaflet, reverseGeocode, calcDistanceKm, PRESET_PLACES, SERVICES, ADDONS, getActiveUser, injectExpressShortcut };
})();