// [AI] Giao diện Hoạt động/Đơn hàng kiểu Grab (lọc Tất cả/Chuyến xe/Đồ ăn) và popup tiến độ tài xế.
// Tách từ app.js (dòng 4483–4849). Nạp theo đúng thứ tự trong index.html.
/* ================== GIAO DIỆN HOẠT ĐỘNG / ĐƠN HÀNG CHUẨN GRAB + MODAL TIẾN ĐỘ TÀI XẾ ================== */
(function installGrabActivityHub() {
  const _esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const state = {
    view: 'active',   // 'active' = Đang diễn ra (màn hình chính) | 'history' = Lịch sử
    cat: 'all',       // 'all' | 'ride' | 'food'
    trackingId: null, // ID chuyến xe đang mở modal xem tiến độ
    origins: {}       // Vị trí xuất phát ngẫu nhiên của tài xế theo từng chuyến
  };

  function getDriverOrigin(id) {
    if (!state.origins[id]) {
      state.origins[id] = {
        x: Math.round(10 + Math.random() * 18),
        y: Math.round(20 + Math.random() * 60)
      };
    }
    return state.origins[id];
  }

  function quadPoint(p0, p1, p2, t) {
    const u = 1 - t;
    return {
      x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
      y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y
    };
  }

  function getMyOrders() {
    let list = [];
    try {
      list = (typeof load === 'function')
        ? load('gonow_orders', [])
        : JSON.parse(localStorage.getItem('gonow_orders') || '[]');
    } catch {}
    if (!Array.isArray(list)) list = [];
    const uid = (typeof myUid === 'function') ? myUid() : '';
    return list.filter(o => o && (!o.uid || !uid || o.uid === uid));
  }

  // Ghi đè giao diện trang Hoạt động / Đơn hàng (#orders)
  window.renderOrders = function () {
    const ordersSec = document.getElementById('orders');
    if (!ordersSec) return;

    // Ẩn khung cũ nếu có
    const oldTracker = document.getElementById('gnRideActivityList');
    if (oldTracker) oldTracker.remove();

    const allMine = getMyOrders();
    const isHistoryOrder = (o) => !!o.cancelled || Number(o.status || 0) >= 4;

    const activeOrders = allMine.filter(o => !isHistoryOrder(o));
    const historyOrders = allMine.filter(o => isHistoryOrder(o));

    const pool = state.view === 'history' ? historyOrders : activeOrders;
    const ridePool = pool.filter(o => o.type === 'ride');
    const foodPool = pool.filter(o => o.type !== 'ride');

    const shown = state.cat === 'ride' ? ridePool : (state.cat === 'food' ? foodPool : pool);

    const rideSteps = (typeof RIDE_STEPS !== 'undefined' && Array.isArray(RIDE_STEPS))
      ? RIDE_STEPS : ['Chờ Admin duyệt', 'Đã tìm thấy tài xế', 'Tài xế đang đến đón', 'Đang trên chuyến đi', 'Hoàn thành'];
    const foodSteps = (typeof FOOD_STEPS !== 'undefined' && Array.isArray(FOOD_STEPS))
      ? FOOD_STEPS : ['Chờ quán xác nhận', 'Quán đang chuẩn bị', 'Tài xế đang lấy món', 'Đang giao đến bạn', 'Hoàn thành'];

    ordersSec.innerHTML = `
      <div class="gnActShell">
        <!-- Thanh tiêu đề + Nút Lịch sử góc trên bên phải -->
        <div class="gnActTopBar">
          <div>
            <h2 class="gnActTitle">${state.view === 'history' ? 'Lịch sử hoạt động' : 'Hoạt động đang diễn ra'}</h2>
            <p class="gnActSub">
              ${state.view === 'history'
                ? 'Danh sách các chuyến xe & đơn đồ ăn đã hoàn thành hoặc đã hủy'
                : 'Theo dõi trực tiếp các chuyến xe và đơn đồ ăn hiện tại của bạn'}
            </p>
          </div>
          <button type="button" id="gnToggleHistoryBtn" class="gnHistToggleBtn ${state.view === 'history' ? 'is-active' : ''}">
            <span>${state.view === 'history' ? '← Đang diễn ra' : '🕒 Lịch sử'}</span>
            <span class="gnHistCnt">${state.view === 'history' ? activeOrders.length : historyOrders.length}</span>
          </button>
        </div>

        <!-- Tab phân loại rõ ràng: Tất cả / Chuyến xe / Đồ ăn -->
        <div class="gnCatTabs">
          <button type="button" class="gnCatPill ${state.cat === 'all' ? 'active' : ''}" data-gn-cat="all">
            📋 Tất cả (${pool.length})
          </button>
          <button type="button" class="gnCatPill ${state.cat === 'ride' ? 'active' : ''}" data-gn-cat="ride">
            🚖 Chuyến xe (${ridePool.length})
          </button>
          <button type="button" class="gnCatPill ${state.cat === 'food' ? 'active' : ''}" data-gn-cat="food">
            🍜 Đơn đồ ăn (${foodPool.length})
          </button>
        </div>

        <!-- Danh sách thẻ đơn hàng / chuyến xe -->
        ${shown.length ? shown.map(o => {
          const isRide = o.type === 'ride';
          const st = Number(o.status || 0);
          const isCancel = !!o.cancelled;
          const isDone = !isCancel && st >= 4;
          const isLive = !isCancel && st < 4;

          const steps = isRide ? rideSteps : foodSteps;
          const statusLabel = isCancel ? 'Đã hủy' : (steps[st] || 'Đang xử lý');
          const badgeBg = isCancel ? '#fee2e2' : (isDone ? '#dcfce7' : (st >= 1 ? '#e0f2fe' : '#fef3c7'));
          const badgeColor = isCancel ? '#b91c1c' : (isDone ? '#15803d' : (st >= 1 ? '#0369a1' : '#b45309'));

          // Nội dung chi tiết
          let mainTitle = isRide ? 'Chuyến xe GoNow' : (o.storeName || 'Đơn đồ ăn GoNow');
          let bodyHtml = '';
          if (isRide) {
            const routeTxt = Array.isArray(o.detail) && o.detail[0] ? o.detail[0] : `${o.from || 'Điểm đón'} → ${o.to || 'Điểm đến'}`;
            const svcTxt = Array.isArray(o.detail) && o.detail[1] ? o.detail[1] : (o.service || 'GoCar / GoBike');
            mainTitle = svcTxt;
            bodyHtml = `<div class="gnOrdRouteBox">📍 <b>Lộ trình:</b> ${_esc(routeTxt)}</div>`;
          } else {
            const itemLines = Array.isArray(o.items) && o.items.length
              ? o.items.map(i => `${_esc(i.name)} × ${i.qty}`).join(' • ')
              : (Array.isArray(o.detail) ? o.detail.map(_esc).join(' • ') : '');
            bodyHtml = `
              <div class="gnOrdRouteBox">
                <div>🍽️ ${itemLines || 'Món ăn đã đặt'}</div>
                ${o.address ? `<div style="margin-top:4px;font-size:12.5px;color:#475569;">🏠 Giao đến: ${_esc(o.address)}</div>` : ''}
              </div>
            `;
          }

          return `
            <article class="gnOrdItemCard ${isLive ? 'is-live' : ''}">
              <div class="gnOrdHead">
                <div class="gnOrdTypeBadge">
                  <div class="gnOrdCircleIco ${isRide ? 'ride' : 'food'}">${isRide ? '🚖' : '🍜'}</div>
                  <div>
                    <div style="font-weight:800;font-size:15px;color:#0f172a;">${_esc(mainTitle)}</div>
                    <div style="font-size:12px;color:#64748b;margin-top:2px;">Mã #${_esc(o.id)} • ${_esc(o.createdAt || '')}</div>
                  </div>
                </div>
                <span class="gnOrdStatusPill" style="background:${badgeBg};color:${badgeColor};">${_esc(statusLabel)}</span>
              </div>

              ${bodyHtml}

              <div class="gnOrdFoot">
                <div>
                  <span style="font-size:12.5px;color:#64748b;">Tổng thanh toán: </span>
                  <strong style="font-size:16px;font-weight:800;color:#0052cc;">${Number(o.total || 0).toLocaleString('vi-VN')}đ</strong>
                </div>

                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  ${isRide && isLive ? `
                    <button type="button" class="gnTrackDriverBtn" data-gn-track-ride="${_esc(o.id)}">
                      📍 Xem tiến độ của tài xế đang đến
                    </button>
                  ` : ''}
                  ${isLive && st <= 1 ? `
                    <button type="button" data-act="cancel" data-id="${_esc(o.id)}" style="background:#fff;color:#dc2626;border:1px solid #fecaca;border-radius:10px;padding:8px 12px;font-size:12.5px;font-weight:700;cursor:pointer;">
                      Hủy đơn
                    </button>
                  ` : ''}
                  ${!isRide && !isLive && o.items ? `
                    <button type="button" data-act="reorder" data-id="${_esc(o.id)}" style="background:#ebf3ff;color:#0052cc;border:1px solid #bfdbfe;border-radius:10px;padding:8px 12px;font-size:12.5px;font-weight:700;cursor:pointer;">
                      ↻ Đặt lại
                    </button>
                  ` : ''}
                </div>
              </div>
            </article>
          `;
        }).join('') : `
          <div style="background:#ffffff;border:1.5px dashed #cbd5e1;border-radius:20px;padding:42px 20px;text-align:center;">
            <div style="font-size:40px;margin-bottom:10px;">${state.view === 'history' ? '🗂️' : (state.cat === 'ride' ? '🚖' : '🛍️')}</div>
            <h3 style="margin:0 0 6px;font-size:16px;font-weight:800;color:#0f172a;">
              ${state.view === 'history' ? 'Chưa có lịch sử hoạt động' : 'Không có hoạt động nào đang diễn ra'}
            </h3>
            <p style="margin:0 0 16px;font-size:13.5px;color:#64748b;">
              ${state.view === 'history'
                ? 'Các chuyến xe và đơn hàng sau khi hoàn tất sẽ được lưu gọn tại đây.'
                : 'Bạn có thể đặt xe hoặc đặt món ngon ngay bây giờ!'}
            </p>
            ${state.view === 'active' ? `
              <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
                <button type="button" data-tab="ride" style="background:#0052cc;color:#fff;border:none;border-radius:12px;padding:10px 18px;font-size:13.5px;font-weight:700;cursor:pointer;">🚖 Đặt xe ngay</button>
                <button type="button" data-tab="food" style="background:#f1f5f9;color:#0f172a;border:none;border-radius:12px;padding:10px 18px;font-size:13.5px;font-weight:700;cursor:pointer;">🍜 Đặt đồ ăn</button>
              </div>
            ` : ''}
          </div>
        `}
      </div>
    `;
  };

  window.renderRideActivityTracker = window.renderOrders;

  // Mở Modal Pop-up xem animation tài xế di chuyển từ vị trí ngẫu nhiên tới đón & trả khách
  function renderDriverProgressModal() {
    if (!state.trackingId) return;
    const r = getMyOrders().find(o => String(o.id) === String(state.trackingId));
    if (!r) {
      closeDriverProgressModal();
      return;
    }

    let overlay = document.getElementById('gnDriverTrackModal');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'gnDriverTrackModal';
      overlay.className = 'gnTrackModalOverlay';
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeDriverProgressModal();
      });
      document.body.appendChild(overlay);
    }

    const st = Number(r.status || 0);
    const isCancel = !!r.cancelled;
    const svcLine = Array.isArray(r.detail) && r.detail[1] ? r.detail[1] : (r.service || 'Chuyến xe GoNow');
    const routeLine = Array.isArray(r.detail) && r.detail[0] ? r.detail[0] : `${r.from || 'Điểm đón'} → ${r.to || 'Điểm đến'}`;
    const isBike = /bike|xe máy/i.test(svcLine);

    const drvStart = getDriverOrigin(r.id);
    const pickupPt = { x: 45, y: 64 };
    const dropoffPt = { x: 86, y: 30 };
    const ctrl1 = { x: (drvStart.x + pickupPt.x) / 2, y: Math.min(drvStart.y, pickupPt.y) - 16 };
    const ctrl2 = { x: 65, y: 24 };

    const pulse = (Math.sin(Date.now() / 850) + 1) / 2;
    let drvPos = drvStart;
    let caption = '⏳ Đang chờ Admin duyệt điều phối tài xế...';
    let tripProgress = 0;

    if (isCancel) {
      caption = '✕ Chuyến xe đã bị hủy';
    } else if (st === 1) {
      drvPos = quadPoint(drvStart, ctrl1, pickupPt, 0.35 + pulse * 0.25);
      caption = '🛵 Tài xế đã nhận chuyến, đang xuất phát tới điểm đón...';
    } else if (st === 2) {
      drvPos = quadPoint(drvStart, ctrl1, pickupPt, 0.72 + pulse * 0.25);
      caption = '📍 Tài xế đang đến rất gần điểm đón của bạn (~1 phút)';
    } else if (st === 3) {
      const tMain = 0.25 + pulse * 0.55;
      drvPos = quadPoint(pickupPt, ctrl2, dropoffPt, tMain);
      tripProgress = tMain;
      caption = '🚀 Đã đón bạn! Đang di chuyển tới điểm đến...';
    } else if (st >= 4) {
      drvPos = dropoffPt;
      tripProgress = 1;
      caption = '🎉 Đã đến điểm trả khách an toàn!';
    }

    const dashLen = 120;
    const dashOffset = Math.round(dashLen * (1 - tripProgress));
    const pct = isCancel ? 0 : Math.min(100, Math.round(((st + 1) / 5) * 100));

    overlay.innerHTML = `
      <div class="gnTrackModalCard">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <div>
            <h3 style="margin:0;font-size:17px;font-weight:800;color:#0f172a;">${isBike ? '🛵' : '🚖'} Tiến độ tài xế</h3>
            <div style="font-size:12px;color:#64748b;">Mã chuyến #${_esc(r.id)} • ${_esc(svcLine)}</div>
          </div>
          <button type="button" id="gnCloseTrackModal" style="width:32px;height:32px;border-radius:50%;border:none;background:#f1f5f9;font-size:16px;font-weight:700;cursor:pointer;">✕</button>
        </div>

        <!-- Bản đồ trực quan tài xế từ vị trí ngẫu nhiên -> điểm đón -> điểm đến -->
        <div class="gnLiveMapCard" style="height:190px;">
          <div class="gnLiveMapGrid"></div>
          <div class="gnLiveMapBadge">${caption}</div>
          <svg class="gnLiveMapSvg" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path class="gnRouteApproach" d="M ${drvStart.x} ${drvStart.y} Q ${ctrl1.x} ${ctrl1.y} ${pickupPt.x} ${pickupPt.y}"></path>
            <path class="gnRouteMainBg" d="M ${pickupPt.x} ${pickupPt.y} Q ${ctrl2.x} ${ctrl2.y} ${dropoffPt.x} ${dropoffPt.y}"></path>
            <path class="gnRouteMainActive" stroke-dasharray="${dashLen}" stroke-dashoffset="${dashOffset}" d="M ${pickupPt.x} ${pickupPt.y} Q ${ctrl2.x} ${ctrl2.y} ${dropoffPt.x} ${dropoffPt.y}"></path>
          </svg>

          <div class="gnMapPin" style="left:${drvStart.x}%;top:${drvStart.y}%;">
            <div class="gnMapPinDot" style="background:#64748b;"></div>
            <span class="gnMapPinTag" style="background:rgba(51,65,85,0.88);">Vị trí tài xế</span>
          </div>
          <div class="gnMapPin" style="left:${pickupPt.x}%;top:${pickupPt.y}%;">
            <div class="gnMapPinDot" style="background:#0052cc;"></div>
            <span class="gnMapPinTag">🔵 Điểm đón bạn</span>
          </div>
          <div class="gnMapPin" style="left:${dropoffPt.x}%;top:${dropoffPt.y}%;">
            <div class="gnMapPinDot" style="background:#dc2626;"></div>
            <span class="gnMapPinTag">🔴 Điểm đến</span>
          </div>

          <div class="gnDriverMarker" style="left:${drvPos.x}%;top:${drvPos.y}%;">
            ${isBike ? '🛵' : '🚕'}
          </div>
        </div>

        <div style="background:#f8fafc;border-radius:12px;padding:10px 12px;font-size:13px;font-weight:600;color:#0f172a;margin-bottom:12px;">
          📍 ${_esc(routeLine)}
        </div>

        <div style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#64748b;margin-bottom:5px;">
            <span style="color:${st >= 0 && !isCancel ? '#0052cc' : ''}">1. Chờ duyệt</span>
            <span style="color:${st >= 1 && !isCancel ? '#0052cc' : ''}">2. Nhận chuyến</span>
            <span style="color:${st >= 2 && !isCancel ? '#0052cc' : ''}">3. Đang đón</span>
            <span style="color:${st >= 3 && !isCancel ? '#0052cc' : ''}">4. Đang đi</span>
            <span style="color:${st >= 4 && !isCancel ? '#0052cc' : ''}">5. Hoàn thành</span>
          </div>
          <div style="background:#e2e8f0;height:8px;border-radius:999px;overflow:hidden;">
            <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#0052cc,#0284c7);border-radius:999px;transition:width 0.4s ease;"></div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:#ebf3ff;border:1px solid #bfdbfe;border-radius:12px;font-size:13px;">
          <span>👨‍✈️ <b>Nguyễn Văn A</b> • Biển số: <b>59-X1 889.24</b></span>
          <strong style="color:#0052cc;">${Number(r.total || 0).toLocaleString('vi-VN')}đ</strong>
        </div>
      </div>
    `;

    document.getElementById('gnCloseTrackModal').onclick = closeDriverProgressModal;
  }

  function closeDriverProgressModal() {
    state.trackingId = null;
    const overlay = document.getElementById('gnDriverTrackModal');
    if (overlay) overlay.remove();
  }

  // Bắt sự kiện chuyển tab Lịch sử, chuyển loại Chuyến xe / Đồ ăn, và mở Modal tiến độ tài xế
  document.addEventListener('click', (e) => {
    if (e.target.closest('#gnToggleHistoryBtn')) {
      state.view = state.view === 'history' ? 'active' : 'history';
      window.renderOrders();
      return;
    }
    const catBtn = e.target.closest('[data-gn-cat]');
    if (catBtn) {
      state.cat = catBtn.dataset.gnCat;
      window.renderOrders();
      return;
    }
    const trackBtn = e.target.closest('[data-gn-track-ride]');
    if (trackBtn) {
      state.trackingId = trackBtn.dataset.gnTrackRide;
      renderDriverProgressModal();
      return;
    }
  });

  // Cập nhật animation xe chạy mượt khi Modal tiến độ tài xế đang mở
  setInterval(() => {
    if (state.trackingId) renderDriverProgressModal();
  }, 1100);

  // Tự động render lại khi dữ liệu thay đổi từ Admin
  window.addEventListener('storage', (e) => {
    if (e.key === 'gonow_orders') {
      window.renderOrders();
      if (state.trackingId) renderDriverProgressModal();
    }
  });
  window.addEventListener('gn-remote', (e) => {
    if (!e.detail || e.detail.key === 'gonow_orders') {
      window.renderOrders();
      if (state.trackingId) renderDriverProgressModal();
    }
  });
})();
