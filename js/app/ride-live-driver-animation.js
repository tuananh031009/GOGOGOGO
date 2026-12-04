// [AI] Animation tài xế di chuyển từ vị trí ngẫu nhiên đến đón rồi chở khách tới điểm trả.
// Tách từ app.js (dòng 4041–4242). Nạp theo đúng thứ tự trong index.html.
/* ================== 1. ANIMATION TÀI XẾ DI CHUYỂN TỪ VỊ TRÍ NGẪU NHIÊN ĐẾN ĐÓN & TRẢ KHÁCH ================== */
(function installLiveDriverAnimation() {
  const _esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const driverOrigins = {}; // Lưu vị trí xuất phát ngẫu nhiên cố định theo từng mã chuyến

  function getRandomOrigin(rideId) {
    if (!driverOrigins[rideId]) {
      // Tạo tọa độ xuất phát ngẫu nhiên ở góc trái/trên/dưới bản đồ (x: 8..26%, y: 18..82%)
      driverOrigins[rideId] = {
        x: Math.round(8 + Math.random() * 18),
        y: Math.round(18 + Math.random() * 64)
      };
    }
    return driverOrigins[rideId];
  }

  // Nội suy tọa độ mượt trên đường cong Bezier bậc 2
  function quadPoint(p0, p1, p2, t) {
    const u = 1 - t;
    return {
      x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
      y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y
    };
  }

  window.renderRideActivityTracker = function () {
    const ordersSec = document.getElementById('orders');
    if (!ordersSec) return;

    let wrap = document.getElementById('gnRideActivityList');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'gnRideActivityList';
      wrap.style.cssText = 'display:flex;flex-direction:column;gap:14px;margin:12px 0 22px;';
      const anchor = ordersSec.querySelector('h2, .sub, .secHead');
      if (anchor && anchor.nextSibling) ordersSec.insertBefore(wrap, anchor.nextSibling);
      else ordersSec.prepend(wrap);
    }

    let list = [];
    try {
      list = (typeof load === 'function')
        ? load('gonow_orders', [])
        : JSON.parse(localStorage.getItem('gonow_orders') || '[]');
    } catch {}
    if (!Array.isArray(list)) list = [];

    const rides = list.filter(o => o && o.type === 'ride');
    if (!rides.length) {
      wrap.innerHTML = '';
      return;
    }

    const defaultSteps = ['Chờ Admin duyệt', 'Đã tìm thấy tài xế', 'Tài xế đang đến đón', 'Đang trên chuyến đi', 'Hoàn thành'];
    const stepsArr = (typeof RIDE_STEPS !== 'undefined' && Array.isArray(RIDE_STEPS)) ? RIDE_STEPS : defaultSteps;

    wrap.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <h3 style="margin:0;font-size:17px;font-weight:800;color:#0f172a;">🚖 Theo dõi chuyến xe trực tiếp (${rides.length})</h3>
        <button type="button" onclick="renderRideActivityTracker()" style="background:#ebf3ff;color:#0052cc;border:1px solid #bfdbfe;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer;">↻ Làm mới</button>
      </div>
      ${rides.map((r) => {
        const st = Number(r.status || 0);
        const isCancel = !!r.cancelled;
        const isDone = !isCancel && st >= 4;
        const isApproved = !isCancel && st >= 1 && st < 4;

        const stepLabel = isCancel ? 'Đã hủy chuyến' : (stepsArr[st] || defaultSteps[st] || 'Đang xử lý');
        const badgeBg = isCancel ? '#fee2e2' : (isDone ? '#dcfce7' : (isApproved ? '#e0f2fe' : '#fef3c7'));
        const badgeColor = isCancel ? '#b91c1c' : (isDone ? '#15803d' : (isApproved ? '#0369a1' : '#b45309'));
        const pct = isCancel ? 0 : Math.min(100, Math.round(((st + 1) / 5) * 100));

        const routeLine = Array.isArray(r.detail) && r.detail[0] ? r.detail[0] : `${r.from || 'Điểm đón'} → ${r.to || 'Điểm đến'}`;
        const svcLine = Array.isArray(r.detail) && r.detail[1] ? r.detail[1] : (r.service || 'Chuyến xe GoNow');
        const isBike = /bike|xe máy/i.test(svcLine);

        // Tọa độ các điểm trên bản đồ mini (%):
        // Tài xế xuất phát ngẫu nhiên -> Điểm đón bạn (44%, 64%) -> Điểm đến (86%, 32%)
        const drvStart = getRandomOrigin(r.id);
        const pickupPt = { x: 44, y: 64 };
        const dropoffPt = { x: 86, y: 32 };
        const ctrl1 = { x: (drvStart.x + pickupPt.x) / 2, y: Math.min(drvStart.y, pickupPt.y) - 16 };
        const ctrl2 = { x: 64, y: 26 };

        // Tính vị trí hiện tại của tài xế theo trạng thái đơn (0..4) + dao động nhẹ theo thời gian thực
        const pulse = (Math.sin(Date.now() / 900) + 1) / 2; // 0..1
        let drvPos = drvStart;
        let mapCaption = '📡 Đang dò tìm tài xế quanh khu vực của bạn...';
        let tripProgress = 0;

        if (isCancel) {
          drvPos = drvStart;
          mapCaption = '✕ Chuyến đi đã hủy';
        } else if (st === 0) {
          drvPos = drvStart;
          mapCaption = '⏳ Chờ Admin duyệt điều phối tài xế...';
        } else if (st === 1) {
          // Tài xế bắt đầu rời điểm ngẫu nhiên tiến về phía bạn (35% -> 55% đoạn đường đón)
          drvPos = quadPoint(drvStart, ctrl1, pickupPt, 0.35 + pulse * 0.2);
          mapCaption = '🛵 Tài xế đã nhận chuyến, đang hướng về điểm đón...';
        } else if (st === 2) {
          // Tài xế sắp tới ngay điểm đón bạn (75% -> 96% đoạn đường đón)
          drvPos = quadPoint(drvStart, ctrl1, pickupPt, 0.75 + pulse * 0.21);
          mapCaption = '📍 Tài xế sắp đến điểm đón của bạn (~1 phút)';
        } else if (st === 3) {
          // Đã đón bạn và đang chở bạn đến điểm cần tới (25% -> 82% tuyến chính)
          const tMain = 0.25 + pulse * 0.55;
          drvPos = quadPoint(pickupPt, ctrl2, dropoffPt, tMain);
          tripProgress = tMain;
          mapCaption = '🚀 Đang đưa bạn tới điểm đến...';
        } else if (st >= 4) {
          drvPos = dropoffPt;
          tripProgress = 1;
          mapCaption = '🎉 Đã đến điểm trả khách an toàn!';
        }

        const dashLen = 120;
        const dashOffset = Math.round(dashLen * (1 - tripProgress));

        return `
          <div style="background:#ffffff;border:1.5px solid ${isApproved ? '#0052cc' : (isDone ? '#16a34a' : '#e2e8f0')};border-radius:18px;padding:16px 18px;box-shadow:0 6px 20px rgba(0,0,0,0.05);">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
              <div>
                <span style="font-weight:800;font-size:15px;color:#0f172a;">${isBike ? '🛵' : '🚗'} ${_esc(svcLine)}</span>
                <span style="font-size:12.5px;color:#64748b;margin-left:6px;">• #${_esc(r.id)}</span>
              </div>
              <span style="background:${badgeBg};color:${badgeColor};font-size:12px;font-weight:800;padding:5px 12px;border-radius:999px;">
                ${_esc(stepLabel)}
              </span>
            </div>

            <!-- BẢN ĐỒ ANIMATION TÀI XẾ DI CHUYỂN ĐÓN & TRẢ KHÁCH -->
            <div class="gnLiveMapCard">
              <div class="gnLiveMapGrid"></div>
              <div class="gnLiveMapBadge">${mapCaption}</div>
              <svg class="gnLiveMapSvg" viewBox="0 0 100 100" preserveAspectRatio="none">
                <!-- Tuyến tài xế từ chỗ ngẫu nhiên đến đón bạn -->
                <path class="gnRouteApproach" d="M ${drvStart.x} ${drvStart.y} Q ${ctrl1.x} ${ctrl1.y} ${pickupPt.x} ${pickupPt.y}"></path>
                <!-- Tuyến chính từ điểm đón đến điểm trả khách -->
                <path class="gnRouteMainBg" d="M ${pickupPt.x} ${pickupPt.y} Q ${ctrl2.x} ${ctrl2.y} ${dropoffPt.x} ${dropoffPt.y}"></path>
                <path class="gnRouteMainActive" stroke-dasharray="${dashLen}" stroke-dashoffset="${dashOffset}" d="M ${pickupPt.x} ${pickupPt.y} Q ${ctrl2.x} ${ctrl2.y} ${dropoffPt.x} ${dropoffPt.y}"></path>
              </svg>

              <!-- Điểm xuất phát ngẫu nhiên của tài xế -->
              <div class="gnMapPin" style="left:${drvStart.x}%;top:${drvStart.y}%;">
                <div class="gnMapPinDot" style="background:#94a3b8;"></div>
                <span class="gnMapPinTag" style="background:rgba(71,85,105,0.85);">Vị trí tài xế</span>
              </div>

              <!-- Điểm đón bạn -->
              <div class="gnMapPin" style="left:${pickupPt.x}%;top:${pickupPt.y}%;">
                <div class="gnMapPinDot" style="background:#0052cc;"></div>
                <span class="gnMapPinTag">🔵 Điểm đón bạn</span>
              </div>

              <!-- Điểm đến -->
              <div class="gnMapPin" style="left:${dropoffPt.x}%;top:${dropoffPt.y}%;">
                <div class="gnMapPinDot" style="background:#dc2626;"></div>
                <span class="gnMapPinTag">🔴 Điểm đến</span>
              </div>

              <!-- Icon xe tài xế di chuyển -->
              <div class="gnDriverMarker" style="left:${drvPos.x}%;top:${drvPos.y}%;">
                ${isBike ? '🛵' : '🚕'}
              </div>
            </div>

            <div style="background:#f8fafc;border-radius:12px;padding:10px 12px;font-size:13.5px;font-weight:600;color:#0f172a;margin-bottom:12px;">
              📍 ${_esc(routeLine)}
            </div>

            <div style="margin-bottom:10px;">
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

            <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#475569;padding-top:8px;border-top:1px dashed #e2e8f0;">
              <span>${isApproved || isDone ? '👨‍✈️ Tài xế: <b>Nguyễn Văn A</b> • Biển số: <b>59-X1 889.24</b>' : '🕒 Đặt lúc: ' + _esc(r.createdAt || '')}</span>
              <strong style="font-size:16px;font-weight:800;color:#0052cc;">${Number(r.total || 0).toLocaleString('vi-VN')}đ</strong>
            </div>
          </div>
        `;
      }).join('')}
    `;
  };

  // Tự động cập nhật chuyển động tài xế mỗi 1.2 giây khi người dùng đang mở tab Hoạt động
  setInterval(() => {
    const ordersSec = document.getElementById('orders');
    if (ordersSec && !ordersSec.hidden && ordersSec.offsetParent !== null) {
      window.renderRideActivityTracker();
    }
  }, 1200);
})();
