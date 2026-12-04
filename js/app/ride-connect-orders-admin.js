// [AI] Kết nối đặt xe vào hệ thống GoNow: ghi đơn chuyến xe, đồng bộ Admin + Firestore, mục Hoạt động.
// Tách từ app.js (dòng 3721–4018). Nạp theo đúng thứ tự trong index.html.
/* ================== KẾT NỐI ĐẶT XE CHUẨN CẤU TRÚC GONOW (ADMIN + FIRESTORE + HOẠT ĐỘNG) ================== */
(function connectRideToGoNowSystem() {
  const _esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // 1. Pop-up đặt xe thành công có vòng tròn xanh lá quay + nút "Theo dõi chuyến xe"
  window.showRideSuccessModal = function (opts) {
    const info = opts || {};
    const svcName = info.svcName || 'GoCar / GoBike';
    const fareText = info.fareText || '';
    const pkName = info.pickup || 'Điểm đón hiện tại của bạn';
    const dfName = info.dropoff || 'Điểm đến đã chọn';
    const code = info.code || ('GN' + Math.floor(10000000 + Math.random() * 89999999));

    const old = document.getElementById('grbRideSuccessOverlay');
    if (old) old.remove();

    const overlay = document.createElement('div');
    overlay.id = 'grbRideSuccessOverlay';
    overlay.className = 'grbPopOverlay';
    overlay.innerHTML = `
      <div class="grbPopBox" role="dialog" aria-modal="true">
        <div class="grbSpinStage">
          <svg class="grbSpinSvg" viewBox="0 0 80 80">
            <circle class="grbSpinTrack" cx="40" cy="40" r="34"></circle>
            <circle class="grbSpinArc" cx="40" cy="40" r="34"></circle>
          </svg>
          <div class="grbCheckBadge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
        </div>

        <span class="grbPopCode">MÃ CHUYẾN #${_esc(code)}</span>
        <h2 class="grbPopTitle">Đặt xe thành công!</h2>
        <p class="grbPopDesc">
          Chuyến <b>${_esc(svcName)}</b> đã được gửi sang hệ thống Admin để duyệt & điều phối tài xế.
        </p>

        <div class="grbPopSummary">
          <div class="grbPopRow">
            <span class="grbPopDotBlue"></span>
            <span class="grbPopAddr">${_esc(pkName)}</span>
          </div>
          <div class="grbPopRow">
            <span class="grbPopDotRed"></span>
            <span class="grbPopAddr">${_esc(dfName)}</span>
          </div>
          <div class="grbPopDivider"></div>
          <div class="grbPopFareRow">
            <span>Tổng cước phí</span>
            <strong>${_esc(fareText)}</strong>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;">
          <button type="button" class="grbPopBackBtn" id="grbPopTrackBtn">
            📍 Theo dõi chuyến xe của bạn
          </button>
          <button type="button" id="grbPopBackBtn" style="width:100%;background:#f1f5f9;color:#475569;border:none;border-radius:14px;padding:12px 16px;font-size:14px;font-weight:700;cursor:pointer;">
            ← Quay trở lại
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const resetRideHome = () => {
      overlay.remove();
      if (window.rideFlow) {
        window.rideFlow.step = 'home';
        if (typeof window.renderRideFlow === 'function') window.renderRideFlow();
      }
    };

    // Bấm "Theo dõi chuyến xe của bạn" -> Mở tab Hoạt động / Đơn hàng (#orders)
    document.getElementById('grbPopTrackBtn').onclick = () => {
      resetRideHome();
      const ordersTabBtn = document.querySelector('[data-tab="orders"]');
      if (ordersTabBtn) ordersTabBtn.click();
      if (typeof renderOrders === 'function') { try { renderOrders(); } catch {} }
      setTimeout(window.renderRideActivityTracker, 50);
    };

    document.getElementById('grbPopBackBtn').onclick = resetRideHome;
  };

  // 2. Hàm đặt xe tạo đúng chuẩn Object của GoNow (tương thích 100% admin_2.js & storage_2.js)
  window.rfBookNow = function (fare, svcName) {
    const rf = window.rideFlow || {};
    const pk = rf.pickup || { name: 'Vị trí hiện tại của bạn', address: 'TP. Hồ Chí Minh', lat: 10.7769, lng: 106.7009 };
    const df = rf.dropoff || { name: 'Điểm đến đã chọn', address: 'TP. Hồ Chí Minh', lat: 10.7820, lng: 106.7050 };

    const rg = window.gnRideGuard;
    if (rg) {
      if (!rg.acquireSubmitLock()) {
        if (typeof toast === 'function') toast('Đang xử lý yêu cầu đặt xe, vui lòng không bấm liên tục.');
        return;
      }
      const res = rg.checkBooking({
        pickup: pk,
        dropoff: df,
        when: rf.when || 'now',
        schedTime: rf.schedTime || '',
        skipSubmitLock: true
      });
      if (!res.ok) {
        rg.releaseSubmitLock();
        if (typeof toast === 'function') toast(res.message);
        if (window.rideFlow && window.rideFlow.step !== 'quote') window.rideFlow.step = 'quote';
        if (typeof window.renderRideFlow === 'function') window.renderRideFlow();
        return;
      }
    } else {
      // Chặn đặt khi điểm đón/đến trùng nhau hoặc quãng đường dưới mức tối thiểu
      const rideErr = typeof window.rfRideCheck === 'function' ? window.rfRideCheck(pk, df) : '';
      if (rideErr) {
        if (typeof toast === 'function') toast(rideErr);
        if (window.rideFlow) { window.rideFlow.step = 'quote'; if (typeof window.renderRideFlow === 'function') window.renderRideFlow(); }
        return;
      }
    }

    const now = Date.now();
    const code = 'GN' + Math.floor(10000000 + Math.random() * 89999999);
    const amount = Math.round(Number(fare || 0));

    // Tính khoảng cách ước tính
    let km = 3.2;
    if (pk.lat != null && df.lat != null) {
      const R = 6371, dLat = (df.lat - pk.lat) * Math.PI / 180, dLng = (df.lng - pk.lng) * Math.PI / 180;
      const s = Math.sin(dLat / 2) ** 2 + Math.cos(pk.lat * Math.PI / 180) * Math.cos(df.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
      km = Math.max(0.8, Math.round(2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)) * 1.25 * 10) / 10);
    }

    // Lấy thông tin khách hàng + uid (nếu đăng nhập)
    let customerLabel = 'Khách vãng lai';
    let uid = (typeof myUid === 'function' && myUid()) || '';
    try {
      const u = (typeof currentUser !== 'undefined' && currentUser)
        || JSON.parse(localStorage.getItem('gonow_user') || localStorage.getItem('currentUser') || 'null');
      if (u) {
        const nm = u.name || u.fullName || u.displayName || u.email || 'Khách hàng';
        customerLabel = u.phone ? `${nm} • ${u.phone}` : nm;
        if (!uid && u.uid) uid = u.uid;
      }
    } catch {}

    const deviceId = rg ? rg.getDeviceId() : ((typeof guardDeviceId === 'function' && guardDeviceId()) || '');
    const payLabels = {
      cash: 'Trả tiền mặt cho tài xế',
      wallet: 'Ví điện tử GoPay',
      card: 'Thẻ ngân hàng'
    };

    // Object đơn hàng khớp 100% schema của admin_2.js & storage_2.js
    const rideOrder = {
      id: code,
      type: 'ride',
      detail: [
        `${pk.name} → ${df.name}`,
        `${svcName}, ~${km} km`
      ],
      items: null,
      subtotal: amount,
      discount: 0,
      ship: 0,
      total: amount,
      code: (rf.promo || '').trim().toUpperCase(),
      pay: payLabels[rf.pay] || 'Trả tiền mặt cho tài xế',
      status: 0,            // 0 = bước đầu tiên trong RIDE_STEPS (Admin duyệt tăng 1 -> 2 -> 3 -> 4)
      cancelled: false,
      createdAt: new Date(now).toLocaleString('vi-VN'),
      ts: now,
      upd: now,
      customer: customerLabel,
      uid: uid,
      deviceId: deviceId,
      when: rf.when || 'now',
      ...(rf.when === 'later' && rf.schedTime ? { schedTime: rf.schedTime } : {}),
      pickup: pk,
      dropoff: df,
      service: svcName
    };

    // Đọc danh sách gonow_orders hiện có, thêm chuyến mới lên đầu, và lưu qua hàm save() của storage.js
    let list = [];
    try {
      list = (typeof load === 'function')
        ? load('gonow_orders', [])
        : JSON.parse(localStorage.getItem('gonow_orders') || '[]');
    } catch {}
    if (!Array.isArray(list)) list = [];

    list.unshift(rideOrder);

    // Đồng bộ biến orders toàn cục nếu đang tồn tại ở cửa hàng
    if (typeof orders !== 'undefined' && Array.isArray(orders) && orders !== list) {
      orders.length = 0;
      orders.push(...list);
    }

    // Lưu vào localStorage + tự động đẩy lên Firestore qua dbMirror trong storage.js!
    if (typeof save === 'function') {
      save('gonow_orders', list);
    } else {
      localStorage.setItem('gonow_orders', JSON.stringify(list));
    }

    if (rg) rg.onRideBooked(rideOrder);

    // Cập nhật lại giao diện Đơn hàng / Hoạt động của khách ngay lập tức
    if (typeof renderOrders === 'function') { try { renderOrders(); } catch {} }
    window.renderRideActivityTracker();

    // Hiển thị Pop-up xanh lá thành công
    window.showRideSuccessModal({
      svcName: svcName,
      fareText: amount.toLocaleString('vi-VN') + 'đ',
      pickup: pk.name,
      dropoff: df.name,
      code: code
    });
  };

  // 3. Khung theo dõi tiến trình tài xế trong tab Hoạt động / Đơn hàng (#orders)
  // Đồng bộ trực tiếp với status (0..4) và cancelled mà Admin bấm duyệt bên admin.html!
  window.renderRideActivityTracker = function () {
    const ordersSec = document.getElementById('orders');
    if (!ordersSec) return;

    let wrap = document.getElementById('gnRideActivityList');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'gnRideActivityList';
      wrap.style.cssText = 'display:flex;flex-direction:column;gap:14px;margin:12px 0 22px;';
      const anchor = ordersSec.querySelector('h2, .sub, .secHead');
      if (anchor && anchor.nextSibling) {
        ordersSec.insertBefore(wrap, anchor.nextSibling);
      } else {
        ordersSec.prepend(wrap);
      }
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
        <h3 style="margin:0;font-size:17px;font-weight:800;color:#0f172a;">🚖 Theo dõi chuyến xe của bạn (${rides.length})</h3>
        <button type="button" onclick="renderRideActivityTracker()" style="background:#ebf3ff;color:#0052cc;border:1px solid #bfdbfe;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer;">↻ Cập nhật</button>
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

        return `
          <div style="background:#ffffff;border:1.5px solid ${isApproved ? '#0052cc' : (isDone ? '#16a34a' : '#e2e8f0')};border-radius:18px;padding:16px 18px;box-shadow:0 6px 20px rgba(0,0,0,0.05);">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
              <div>
                <span style="font-weight:800;font-size:15px;color:#0f172a;">🛵 ${_esc(svcLine)}</span>
                <span style="font-size:12.5px;color:#64748b;margin-left:6px;">• #${_esc(r.id)}</span>
              </div>
              <span style="background:${badgeBg};color:${badgeColor};font-size:12px;font-weight:800;padding:5px 12px;border-radius:999px;">
                ${_esc(stepLabel)}
              </span>
            </div>

            <div style="background:#f8fafc;border-radius:12px;padding:10px 12px;font-size:13.5px;font-weight:600;color:#0f172a;margin-bottom:12px;">
              📍 ${_esc(routeLine)}
            </div>

            <!-- Thanh tiến trình 5 bước đồng bộ với Admin -->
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

  // Tự động cập nhật theo dõi khi mở tab Hoạt động hoặc khi Admin ở tab khác vừa bấm duyệt!
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-tab="orders"]')) {
      setTimeout(window.renderRideActivityTracker, 40);
    }
  });
  window.addEventListener('storage', (e) => {
    if (e.key === 'gonow_orders') window.renderRideActivityTracker();
  });
  window.addEventListener('gn-remote', (e) => {
    if (!e.detail || e.detail.key === 'gonow_orders') window.renderRideActivityTracker();
  });
})();