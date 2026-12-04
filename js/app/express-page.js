// [AI] GoExpress phần 2: trang đặt giao hàng Express (window.openExpressPage) – bản đồ tương tác, GPS, bắt buộc ảnh hàng hóa, báo tài xế.
// Tách từ app.js (dòng 5771–6517). Nạp theo đúng thứ tự trong index.html.
(function installGoExpressPage() {
  const { _esc, _money, ensureLeaflet, reverseGeocode, calcDistanceKm, PRESET_PLACES, SERVICES, ADDONS, getActiveUser } = window.__gnExpress;
  const _ico = (src, alt = '', sz = 20) => `<img src="${src}" alt="${_esc(alt)}" referrerpolicy="no-referrer" style="width:${sz}px;height:${sz}px;object-fit:contain;display:inline-block;vertical-align:middle;flex-shrink:0;">`;

  window.openExpressPage = function () {
    const curUser = getActiveUser();
    const state = {
      pickup: {
        addr: PRESET_PLACES[0].name,
        full: PRESET_PLACES[0].full,
        lat: PRESET_PLACES[0].lat,
        lng: PRESET_PLACES[0].lng,
        name: (curUser && (curUser.name || curUser.displayName)) || 'Khách hàng GoNow',
        phone: (curUser && curUser.phone) || '0343758848',
        note: ''
      },
      dropoff: null,
      pinMode: 'dropoff', // 'pickup' hoặc 'dropoff' khi bấm trực tiếp lên bản đồ
      serviceId: 'priority',
      pkg: {
        category: 'Thực phẩm / Đồ ăn',
        weight: 1.5,
        note: '',
        photo: ''
      },
      addons: new Set(),
      promoDiscount: 5000
    };

    let mapInstance = null;
    let pickMarker = null;
    let dropMarker = null;
    let routeLine = null;

    let root = document.getElementById('gnExpressApp');
    if (!root) {
      root = document.createElement('div');
      root.id = 'gnExpressApp';
      document.body.appendChild(root);
    }
    root.hidden = false;

    function getMetrics() {
      const svc = SERVICES.find(s => s.id === state.serviceId) || SERVICES[0];
      if (!state.dropoff || !state.dropoff.lat) return { km: 0, mins: 0 };
      const km = calcDistanceKm(state.pickup.lat, state.pickup.lng, state.dropoff.lat, state.dropoff.lng);
      const mins = Math.max(10, Math.round(km * 3.1 + svc.speedMin * 0.3));
      return { km, mins };
    }

    function calcTotal() {
      const svc = SERVICES.find(s => s.id === state.serviceId) || SERVICES[0];
      const { km } = getMetrics();
      const distFee = km > 3 ? Math.round((km - 3) * 4500) : 0;
      const extraKg = Math.max(0, (Number(state.pkg.weight) || 1) - 3);
      const kgFee = Math.round(extraKg * 2500);
      let addonSum = 0;
      state.addons.forEach(id => {
        const a = ADDONS.find(x => x.id === id);
        if (a) addonSum += a.price;
      });
      const raw = svc.base + distFee + kgFee + addonSum;
      return { raw, distFee, kgFee, addonSum, final: Math.max(0, raw - state.promoDiscount) };
    }

    function syncMapMarkers() {
      if (!window.L || !mapInstance) return;

      const blueIcon = L.divIcon({
        className: '',
        html: `<div style="width:28px;height:28px;border-radius:50%;background:#0052cc;color:#fff;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.35);display:grid;place-items:center;font-size:13px;font-weight:800;">📦</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      const redIcon = L.divIcon({
        className: '',
        html: `<div style="width:28px;height:28px;border-radius:50%;background:#dc2626;color:#fff;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.35);display:grid;place-items:center;font-size:13px;font-weight:800;">🏁</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      if (!pickMarker) {
        pickMarker = L.marker([state.pickup.lat, state.pickup.lng], { icon: blueIcon, draggable: true }).addTo(mapInstance);
        pickMarker.bindTooltip('Điểm lấy hàng (Kéo để đổi)', { direction: 'top' });
        pickMarker.on('dragend', async () => {
          const pos = pickMarker.getLatLng();
          const geo = await reverseGeocode(pos.lat, pos.lng);
          state.pickup.lat = pos.lat;
          state.pickup.lng = pos.lng;
          state.pickup.addr = geo.addr;
          state.pickup.full = geo.full;
          render();
        });
      } else {
        pickMarker.setLatLng([state.pickup.lat, state.pickup.lng]);
      }

      if (state.dropoff && state.dropoff.lat) {
        if (!dropMarker) {
          dropMarker = L.marker([state.dropoff.lat, state.dropoff.lng], { icon: redIcon, draggable: true }).addTo(mapInstance);
          dropMarker.bindTooltip('Điểm giao hàng (Kéo để đổi)', { direction: 'top' });
          dropMarker.on('dragend', async () => {
            const pos = dropMarker.getLatLng();
            const geo = await reverseGeocode(pos.lat, pos.lng);
            state.dropoff.lat = pos.lat;
            state.dropoff.lng = pos.lng;
            state.dropoff.addr = geo.addr;
            state.dropoff.full = geo.full;
            render();
          });
        } else {
          dropMarker.setLatLng([state.dropoff.lat, state.dropoff.lng]);
        }

        const latlngs = [
          [state.pickup.lat, state.pickup.lng],
          [state.dropoff.lat, state.dropoff.lng]
        ];
        if (!routeLine) {
          routeLine = L.polyline(latlngs, { color: '#0052cc', weight: 5, dashArray: '8, 8' }).addTo(mapInstance);
        } else {
          routeLine.setLatLngs(latlngs);
        }
        mapInstance.fitBounds(L.latLngBounds(latlngs), { padding: [45, 45], maxZoom: 15 });
      } else {
        if (dropMarker) { mapInstance.removeLayer(dropMarker); dropMarker = null; }
        if (routeLine) { mapInstance.removeLayer(routeLine); routeLine = null; }
        mapInstance.setView([state.pickup.lat, state.pickup.lng], 15);
      }
    }

    function initInteractiveMap() {
      ensureLeaflet(() => {
        const container = document.getElementById('gexLeafletMap');
        if (!container) return;

        // Nếu container vừa được tạo lại bởi render(), gắn lại map
        if (mapInstance) {
          try { mapInstance.remove(); } catch {}
          mapInstance = null;
          pickMarker = null;
          dropMarker = null;
          routeLine = null;
        }

        mapInstance = L.map(container, { zoomControl: true }).setView([state.pickup.lat, state.pickup.lng], 15);
        if (typeof window.gnAttachMapTiles === 'function') window.gnAttachMapTiles(mapInstance, { maxZoom: 19, attribution: '© OpenStreetMap © CARTO' });
        else L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 19, attribution: '© OpenStreetMap © CARTO' }).addTo(mapInstance);

        // BẤM TRỰC TIẾP LÊN BẢN ĐỒ ĐỂ GHIM ĐIỂM LẤY HOẶC ĐIỂM GIAO
        mapInstance.on('click', async (e) => {
          const { lat, lng } = e.latlng;
          if (typeof toast === 'function') toast('Đang lấy tên đường tại điểm vừa chạm...');
          const geo = await reverseGeocode(lat, lng);

          if (state.pinMode === 'pickup') {
            state.pickup.lat = lat;
            state.pickup.lng = lng;
            state.pickup.addr = geo.addr;
            state.pickup.full = geo.full;
          } else {
            state.dropoff = {
              addr: geo.addr,
              full: geo.full,
              lat,
              lng,
              name: (state.dropoff && state.dropoff.name) || 'Người nhận hàng',
              phone: (state.dropoff && state.dropoff.phone) || '',
              note: (state.dropoff && state.dropoff.note) || ''
            };
          }
          render();
        });

        syncMapMarkers();
        setTimeout(() => mapInstance && mapInstance.invalidateSize(), 120);
      });
    }

    // Định vị GPS hiện tại của người dùng
    function locateMyCurrentPosition() {
      if (!navigator.geolocation) {
        if (typeof toast === 'function') toast('Trình duyệt của bạn không hỗ trợ định vị GPS!');
        return;
      }
      if (typeof toast === 'function') toast('📍 Đang xác định vị trí GPS hiện tại của bạn...');
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const geo = await reverseGeocode(lat, lng);

          if (state.pinMode === 'dropoff' && state.dropoff) {
            state.dropoff.lat = lat;
            state.dropoff.lng = lng;
            state.dropoff.addr = geo.addr;
            state.dropoff.full = geo.full;
          } else {
            state.pickup.lat = lat;
            state.pickup.lng = lng;
            state.pickup.addr = geo.addr;
            state.pickup.full = geo.full;
          }
          if (typeof toast === 'function') toast(`✅ Đã định vị: ${geo.addr}`);
          render();
        },
        (err) => {
          const msg = err.code === 1
            ? 'Bạn chưa cấp quyền Vị trí (Location) cho trình duyệt. Hãy bật cho phép định vị trên thanh địa chỉ!'
            : 'Không lấy được tín hiệu GPS, vui lòng thử lại hoặc bấm trực tiếp lên bản đồ.';
          if (typeof toast === 'function') toast(msg);
          else alert(msg);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }

    function dispatchExpressOrder(svc, finalPrice) {
      const u = getActiveUser();
      const uid = (typeof myUid === 'function' && myUid()) || (u && (u.uid || u.email)) || '';
      const orderId = 'EXP-' + Math.floor(100000 + Math.random() * 900000);
      const now = Date.now();
      const pickupText = `${state.pickup.addr} (${state.pickup.name} - ${state.pickup.phone})`;
      const dropoffText = `${state.dropoff.addr} (${state.dropoff.name} - ${state.dropoff.phone})`;

      const newOrder = {
        id: orderId,
        uid: uid,
        type: 'ride',
        subType: 'express',
        service: `GoNow Express • ${svc.name}`,
        serviceName: `GoNow Express • ${svc.name}`,
        title: `Giao hàng ${svc.name}: ${state.pickup.addr} → ${state.dropoff.addr}`,
        from: pickupText,
        to: dropoffText,
        detail: [
          `${state.pickup.addr} → ${state.dropoff.addr}`,
          `📦 ${svc.name} • ${state.pkg.category} (${state.pkg.weight}kg)${state.pkg.note ? ' • ' + state.pkg.note : ''}`
        ],
        customer: `Gửi: ${state.pickup.name} (${state.pickup.phone}) → Nhận: ${state.dropoff.name} (${state.dropoff.phone})`,
        pickupInfo: state.pickup,
        dropoffInfo: state.dropoff,
        packageInfo: { ...state.pkg },
        packagePhoto: state.pkg.photo,
        total: finalPrice,
        price: finalPrice,
        pay: state.addons.has('cod') ? `Thu hộ COD + Cước ${_money(finalPrice)}` : `Tiền mặt (${_money(finalPrice)})`,
        status: 0,
        statusText: 'Đang tìm tài xế nhận đơn',
        cancelled: false,
        createdAt: new Date(now).toLocaleString('vi-VN'),
        ts: now,
        upd: now
      };

      ['gonow_orders', 'gn_orders', 'orders'].forEach(key => {
        try {
          const arr = JSON.parse(localStorage.getItem(key) || '[]');
          if (Array.isArray(arr)) {
            arr.unshift(newOrder);
            localStorage.setItem(key, JSON.stringify(arr));
          }
        } catch {}
      });

      if (typeof orders !== 'undefined' && Array.isArray(orders)) {
        orders.unshift(newOrder);
      }

      try {
        const driverQueue = JSON.parse(localStorage.getItem('gn_driver_requests') || '[]');
        driverQueue.unshift({
          ...newOrder,
          broadcastMessage: `📦 CUỐC GIAO HÀNG MỚI (${_money(finalPrice)}) | Nhận tại: ${state.pickup.addr} → Giao đến: ${state.dropoff.addr}`,
          pickupAddress: state.pickup.addr,
          dropoffAddress: state.dropoff.addr,
          acceptedBy: null
        });
        localStorage.setItem('gn_driver_requests', JSON.stringify(driverQueue));
      } catch {}

      try {
        const bc = new BroadcastChannel('gonow_driver_channel');
        bc.postMessage({
          type: 'NEW_EXPRESS_ORDER',
          order: newOrder,
          alertText: `Có đơn giao hàng mới!\n• Điểm nhận hàng: ${state.pickup.addr}\n• Điểm giao hàng: ${state.dropoff.addr}\n• Cước phí: ${_money(finalPrice)}`
        });
      } catch {}

      if (typeof window.renderOrders === 'function') { try { window.renderOrders(); } catch {} }
      if (typeof window.renderAccount === 'function') { try { window.renderAccount(); } catch {} }

      return newOrder;
    }

    function showSuccessPopup(order, svc) {
      const overlay = document.createElement('div');
      overlay.className = 'gexSuccessOverlay';
      overlay.innerHTML = `
        <div class="gexSuccessCard" role="dialog" aria-modal="true">
          <div class="gexCheckWrap">
            <div class="gexRadarRing"></div>
            <div class="gexCheckCircle">
              <svg class="gexCheckSvg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 13l4 4L19 7"/>
              </svg>
            </div>
          </div>

          <div style="font-size:12px;font-weight:800;color:#0052cc;letter-spacing:.5px;margin-bottom:4px;">MÃ ĐƠN #${_esc(order.id)}</div>
          <h3 style="margin:0 0 6px;font-size:21px;font-weight:800;color:#0f172a;">Đặt giao hàng thành công!</h3>
          <p style="margin:0;font-size:13.5px;color:#475569;">Gói dịch vụ <b>${_esc(svc.name)}</b> • Tổng cước <b>${_money(order.total)}</b></p>

          <div class="gexDriverPingBadge">
            <span class="gexPingDot"></span>
            <span>Đã phát thông báo mời nhận cuốc tới tất cả tài xế</span>
          </div>

          <div style="background:#f8fafc;border-radius:14px;padding:12px 14px;text-align:left;font-size:13px;margin-bottom:18px;border:1px solid #e2e8f0;line-height:1.5;">
            <div style="margin-bottom:6px;"><b style="color:#0052cc;">● Điểm nhận hàng:</b> ${_esc(order.from)}</div>
            <div><b style="color:#dc2626;">● Điểm giao hàng:</b> ${_esc(order.to)}</div>
          </div>

          <div style="display:flex;gap:10px;">
            <button type="button" id="gexDoneClose" style="flex:1;height:44px;border-radius:12px;border:1.5px solid #cbd5e1;background:#fff;font-weight:700;cursor:pointer;">Về trang chủ</button>
            <button type="button" id="gexGoActivity" style="flex:1.3;height:44px;border-radius:12px;border:none;background:#0052cc;color:#fff;font-weight:800;cursor:pointer;">Xem Hoạt động</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      overlay.querySelector('#gexDoneClose').onclick = () => {
        overlay.remove();
        root.hidden = true;
      };
      overlay.querySelector('#gexGoActivity').onclick = () => {
        overlay.remove();
        root.hidden = true;
        const ordTab = document.querySelector('[data-tab="orders"]');
        if (ordTab) ordTab.click();
      };
    }

    function render() {
      const svc = SERVICES.find(s => s.id === state.serviceId) || SERVICES[0];
      const { raw, distFee, kgFee, final } = calcTotal();
      const { km, mins } = getMetrics();
      const hasDropoff = Boolean(state.dropoff && state.dropoff.addr && state.dropoff.name && state.dropoff.phone);
      const hasPhoto = Boolean(state.pkg.photo);

      root.innerHTML = `
        <div class="gexShell">
          <div class="gexTopHeader">
            <div style="display:flex;align-items:center;gap:12px;">
              <button type="button" class="gexIconBtn" id="gexCloseBtn" title="Đóng">←</button>
              <div>
                <div style="font-size:17px;font-weight:800;display:flex;align-items:center;gap:8px;">${_ico('images/quick/express.png?v=2', 'GoNow Express', 24)}<span>GoNow Express — Giao hàng siêu tốc</span></div>
                <div style="font-size:12.5px;opacity:.9;">Chạm bản đồ để ghim điểm • Định vị GPS • Chụp ảnh đối chiếu</div>
              </div>
            </div>
            <button type="button" id="gexViewActBtn" style="background:rgba(255,255,255,.2);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:7px 14px;font-size:12.5px;font-weight:700;cursor:pointer;">
              📋 Hoạt động giao hàng
            </button>
          </div>

          <div class="gexBodyGrid">
            <!-- CỘT TRÁI: BẢN ĐỒ TƯƠNG TÁC + ĐIỂM NHẬN/GIAO + CHI TIẾT ĐƠN & CHỤP ẢNH -->
            <div style="display:flex;flex-direction:column;gap:16px;">
              <div class="gexCard">
                <h3 class="gexSecTitle">
                  <span style="display:inline-flex;align-items:center;gap:7px;">${_ico('images/quick/6.png?v=2', 'Bản đồ', 22)}<span>Bản đồ lộ trình tương tác</span></span>
                  <span style="font-size:12px;color:#0052cc;font-weight:700;">Bấm lên bản đồ để ghim</span>
                </h3>

                <!-- KHUNG BẢN ĐỒ TƯƠNG TÁC THẬT + NÚT VỊ TRÍ CỦA TÔI -->
                <div class="gexMapWrap">
                  <div id="gexLeafletMap"></div>

                  <div class="gexMapControlsTop">
                    <div class="gexPinSwitch">
                      <button type="button" class="gexPinModeBtn ${state.pinMode === 'pickup' ? 'activePick' : ''}" id="gexModePick">Chạm ghim Lấy hàng</button>
                      <button type="button" class="gexPinModeBtn ${state.pinMode === 'dropoff' ? 'activeDrop' : ''}" id="gexModeDrop">Chạm ghim Giao hàng</button>
                    </div>
                    <button type="button" class="gexGpsBtn" id="gexLocateMeBtn" title="Lấy tọa độ GPS hiện tại của tôi">
                      ${_ico('images/icons/gps.png', 'GPS', 16)} Vị trí của tôi
                    </button>
                  </div>

                  <div class="gexMapBottomInfo">
                    <span class="gexMapPill">
                      ${km > 0 ? `📏 Khoảng cách: ~${km} km • ⏱️ Dự kiến ${mins} phút` : '💡 Kéo thả ghim Xanh/Đỏ hoặc chạm bản đồ để chọn điểm'}
                    </span>
                  </div>
                </div>

                <div class="gexRouteBox">
                  <div class="gexDots">
                    <span class="gexDotBlue"></span>
                    <span class="gexDotLine"></span>
                    <span class="gexDotRed"></span>
                  </div>
                  <div style="flex:1;display:flex;flex-direction:column;gap:10px;">
                    <div class="gexAddrSlot" id="gexPickSlot">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span style="font-size:11.5px;font-weight:700;color:#0052cc;">ĐIỂM NHẬN HÀNG (NGƯỜI GỬI)</span>
                        <span id="gexQuickGpsPick" style="font-size:11.5px;font-weight:800;color:#0052cc;text-decoration:underline;display:inline-flex;align-items:center;gap:4px;">${_ico('images/icons/gps.png', 'GPS', 14)} Dùng vị trí hiện tại</span>
                      </div>
                      <div style="font-weight:800;font-size:14px;color:#0f172a;margin:2px 0;">${_esc(state.pickup.addr)}</div>
                      <div style="font-size:12.5px;color:#475569;">${_esc(state.pickup.name)} • ${_esc(state.pickup.phone)}</div>
                    </div>

                    <div class="gexAddrSlot" id="gexDropSlot" style="${!hasDropoff ? 'border-color:#d97706;background:#fef3c7;' : ''}">
                      <div style="font-size:11.5px;font-weight:700;color:#dc2626;">ĐIỂM GIAO HÀNG (NGƯỜI NHẬN) *</div>
                      ${state.dropoff && state.dropoff.addr
                        ? `<div style="font-weight:800;font-size:14px;color:#0f172a;margin:2px 0;">${_esc(state.dropoff.addr)}</div>
                           <div style="font-size:12.5px;color:${hasDropoff ? '#475569' : '#b45309'};font-weight:${hasDropoff ? '400' : '700'};">
                             ${hasDropoff ? `${_esc(state.dropoff.name)} • ${_esc(state.dropoff.phone)}` : '⚠️ Bấm vào đây để bổ sung SĐT người nhận'}
                           </div>`
                        : `<div style="font-weight:700;font-size:13.5px;color:#b45309;margin-top:2px;">+ Chạm bản đồ hoặc bấm vào đây để nhập địa chỉ & SĐT người nhận</div>`}
                    </div>
                  </div>
                  <button type="button" class="gexSwapBtn" id="gexSwapBtn" title="Đổi chiều nhận/giao">⇅</button>
                </div>

                <div class="gexChipRow">
                  <span style="font-size:12px;color:#64748b;align-self:center;">Giao nhanh đến:</span>
                  ${PRESET_PLACES.slice(1).map((p, idx) => `
                    <button type="button" class="gexChip" data-preset="${idx + 1}">${_esc(p.name)}</button>
                  `).join('')}
                </div>
              </div>

              <!-- CHI TIẾT ĐƠN HÀNG & BẮT BUỘC CHỤP ẢNH -->
              <div class="gexCard">
                <h3 class="gexSecTitle">
                  <span style="display:inline-flex;align-items:center;gap:7px;">${_ico('images/quick/express.png?v=2', 'Đơn hàng', 22)}<span>Chi tiết đơn hàng giao</span></span>
                  <span style="font-size:12px;color:${hasPhoto ? '#0052cc' : '#dc2626'};font-weight:700;">
                    ${hasPhoto ? '✓ Đã có ảnh kiện hàng' : '* Bắt buộc chọn ảnh'}
                  </span>
                </h3>

                <input type="file" id="gexPhotoInput" accept="image/*" capture="environment" hidden>
                <div class="gexPhotoDrop ${hasPhoto ? 'hasImg' : ''}" id="gexPhotoDrop">
                  ${hasPhoto
                    ? `<img src="${state.pkg.photo}" class="gexPhotoPreview" alt="Ảnh đơn hàng cần giao">
                       <div style="font-size:13px;font-weight:800;color:#0052cc;display:inline-flex;align-items:center;gap:6px;">${_ico('images/icons/camera.png', 'Ảnh', 18)} Đã đính kèm ảnh đơn hàng (Bấm để đổi ảnh khác)</div>`
                    : `<div style="margin-bottom:6px;">${_ico('images/icons/camera.png', 'Chụp ảnh kiện hàng', 48)}</div>
                       <div style="font-size:14px;font-weight:800;color:#0f172a;">Chụp ảnh hoặc tải ảnh đơn hàng cần giao *</div>
                       <div style="font-size:12.5px;color:#64748b;margin-top:3px;">Bắt buộc có ảnh để tài xế đối chiếu khi nhận & giao hàng</div>`}
                </div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px;">
                  <div>
                    <label style="display:block;font-size:12px;font-weight:700;color:#475569;margin-bottom:4px;">Loại hàng hóa</label>
                    <select class="gexSelect" id="gexPkgCat">
                      ${['Thực phẩm / Đồ ăn', 'Quần áo / Thời trang', 'Tài liệu / Hồ sơ', 'Đồ điện tử', 'Hàng dễ vỡ'].map(c =>
                        `<option value="${c}" ${state.pkg.category === c ? 'selected' : ''}>${c}</option>`
                      ).join('')}
                    </select>
                  </div>
                  <div>
                    <label style="display:block;font-size:12px;font-weight:700;color:#475569;margin-bottom:4px;">Khối lượng ước tính (kg)</label>
                    <input type="number" class="gexInput" id="gexPkgWeight" min="0.5" max="500" step="0.5" value="${state.pkg.weight}">
                  </div>
                </div>

                <div style="margin-top:12px;">
                  <label style="display:block;font-size:12px;font-weight:700;color:#475569;margin-bottom:4px;">Ghi chú cho tài xế</label>
                  <input type="text" class="gexInput" id="gexPkgNote" value="${_esc(state.pkg.note)}" placeholder="VD: Gọi trước khi đến, hàng dễ vỡ xin nhẹ tay...">
                </div>
              </div>
            </div>

            <!-- CỘT PHẢI: CHỌN GÓI GIAO + DỊCH VỤ BỔ SUNG + TỔNG TIỀN -->
            <div style="display:flex;flex-direction:column;gap:16px;">
              <div class="gexCard">
                <h3 class="gexSecTitle"><span style="display:inline-flex;align-items:center;gap:7px;">${_ico('images/icons/truck.png', 'Gói giao hàng', 22)}<span>Chọn gói giao hàng</span></span></h3>
                <div class="gexSvcGrid">
                  ${SERVICES.map(s => `
                    <div class="gexSvcItem ${state.serviceId === s.id ? 'active' : ''}" data-svc="${s.id}">
                      <div class="gexSvcIco">${_ico(s.icon, s.name, 30)}</div>
                      <div style="flex:1;">
                        <div style="display:flex;justify-content:space-between;font-weight:800;font-size:14px;color:#0f172a;">
                          <span>${_esc(s.name)}</span>
                          <span style="color:#0052cc;">${_money(s.base)}</span>
                        </div>
                        <div style="font-size:12px;color:#64748b;margin-top:2px;">${_esc(s.desc)}</div>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>

              <div class="gexCard">
                <h3 class="gexSecTitle">✨ Dịch vụ bổ sung</h3>
                <div style="display:flex;flex-direction:column;gap:10px;">
                  ${ADDONS.map(a => `
                    <label style="display:flex;align-items:center;gap:10px;font-size:13.5px;cursor:pointer;">
                      <input type="checkbox" data-addon="${a.id}" ${state.addons.has(a.id) ? 'checked' : ''} style="width:17px;height:17px;accent-color:#0052cc;">
                      <span style="flex:1;color:#1e293b;font-weight:600;">${_esc(a.name)}</span>
                      <b style="color:#475569;">+${_money(a.price)}</b>
                    </label>
                  `).join('')}
                </div>
              </div>

              <div class="gexCard" style="background:#ebf3ff;border-color:#bfdbfe;">
                <div style="display:flex;justify-content:space-between;font-size:13px;color:#334155;margin-bottom:6px;">
                  <span>Cước mở cửa (${_esc(svc.name)})</span>
                  <b>${_money(svc.base)}</b>
                </div>
                ${distFee > 0 ? `
                  <div style="display:flex;justify-content:space-between;font-size:13px;color:#334155;margin-bottom:6px;">
                    <span>Phụ phí quãng đường (${km} km)</span>
                    <b>+${_money(distFee)}</b>
                  </div>
                ` : ''}
                ${kgFee > 0 ? `
                  <div style="display:flex;justify-content:space-between;font-size:13px;color:#334155;margin-bottom:6px;">
                    <span>Phụ phí khối lượng (${state.pkg.weight}kg)</span>
                    <b>+${_money(kgFee)}</b>
                  </div>
                ` : ''}
                <div style="display:flex;justify-content:space-between;font-size:13px;color:#0052cc;margin-bottom:10px;">
                  <span>Ưu đãi GoNow Express</span>
                  <b>-${_money(state.promoDiscount)}</b>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px dashed #93c5fd;margin-bottom:14px;">
                  <span style="font-weight:800;font-size:15px;color:#0f172a;">Tổng thanh toán</span>
                  <div>
                    <del style="font-size:12.5px;color:#64748b;margin-right:6px;">${_money(raw)}</del>
                    <strong style="font-size:21px;color:#0052cc;">${_money(final)}</strong>
                  </div>
                </div>

                <button type="button" class="gexPrimaryBtn" id="gexSubmitOrder">
                  Đặt giao hàng ngay • ${_money(final)}
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

      const shell = root.querySelector('.gexShell');

      shell.querySelector('#gexCloseBtn').onclick = () => (root.hidden = true);
      shell.querySelector('#gexViewActBtn').onclick = () => {
        root.hidden = true;
        const ordTab = document.querySelector('[data-tab="orders"]');
        if (ordTab) ordTab.click();
      };

      // Chuyển đổi chế độ chạm bản đồ & nút định vị GPS
      shell.querySelector('#gexModePick').onclick = () => { state.pinMode = 'pickup'; render(); };
      shell.querySelector('#gexModeDrop').onclick = () => { state.pinMode = 'dropoff'; render(); };
      shell.querySelector('#gexLocateMeBtn').onclick = () => locateMyCurrentPosition();
      shell.querySelector('#gexQuickGpsPick').onclick = (e) => {
        e.stopPropagation();
        state.pinMode = 'pickup';
        locateMyCurrentPosition();
      };

      shell.querySelector('#gexPickSlot').onclick = () => openAddressModal('pickup');
      shell.querySelector('#gexDropSlot').onclick = () => openAddressModal('dropoff');
      shell.querySelector('#gexSwapBtn').onclick = () => {
        if (!state.dropoff) return openAddressModal('dropoff');
        [state.pickup, state.dropoff] = [state.dropoff, state.pickup];
        render();
      };

      shell.querySelectorAll('[data-preset]').forEach(btn => {
        btn.onclick = () => {
          const p = PRESET_PLACES[Number(btn.dataset.preset)];
          state.dropoff = {
            addr: p.name,
            full: p.full,
            lat: p.lat,
            lng: p.lng,
            name: (state.dropoff && state.dropoff.name) || 'Người nhận hàng',
            phone: (state.dropoff && state.dropoff.phone) || '',
            note: ''
          };
          openAddressModal('dropoff');
        };
      });

      const photoInput = shell.querySelector('#gexPhotoInput');
      const photoDrop = shell.querySelector('#gexPhotoDrop');
      photoDrop.onclick = () => photoInput.click();
      photoInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const maxW = 640;
            const scale = Math.min(1, maxW / img.width);
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            state.pkg.photo = canvas.toDataURL('image/jpeg', 0.78);
            render();
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      };

      shell.querySelector('#gexPkgCat').onchange = (e) => { state.pkg.category = e.target.value; };
      shell.querySelector('#gexPkgWeight').oninput = (e) => {
        state.pkg.weight = Math.max(0.5, parseFloat(e.target.value) || 1);
        render();
      };
      shell.querySelector('#gexPkgNote').oninput = (e) => { state.pkg.note = e.target.value; };

      shell.querySelectorAll('[data-svc]').forEach(el => {
        el.onclick = () => { state.serviceId = el.dataset.svc; render(); };
      });
      shell.querySelectorAll('[data-addon]').forEach(cb => {
        cb.onchange = () => {
          if (cb.checked) state.addons.add(cb.dataset.addon);
          else state.addons.delete(cb.dataset.addon);
          render();
        };
      });

      shell.querySelector('#gexSubmitOrder').onclick = () => {
        if (!hasDropoff) {
          if (typeof toast === 'function') toast('Vui lòng nhập đầy đủ địa chỉ và SĐT người nhận!');
          openAddressModal('dropoff');
          return;
        }
        if (!state.pkg.photo) {
          photoDrop.classList.add('missingErr');
          photoDrop.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (typeof toast === 'function') toast('Bắt buộc chụp hoặc chọn ảnh đơn hàng cần giao!');
          setTimeout(() => photoDrop.classList.remove('missingErr'), 700);
          return;
        }

        const order = dispatchExpressOrder(svc, final);
        showSuccessPopup(order, svc);
      };

      // Khởi tạo bản đồ tương tác thật sau khi render DOM
      initInteractiveMap();
    }

    function openAddressModal(which) {
      const shell = root.querySelector('.gexShell');
      const isPick = which === 'pickup';
      const cur = isPick
        ? state.pickup
        : (state.dropoff || { addr: '', full: '', lat: 10.7725, lng: 106.6980, name: '', phone: '', note: '' });

      const modal = document.createElement('div');
      modal.className = 'gexSubModal';
      modal.innerHTML = `
        <div style="padding:16px 22px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e2e8f0;">
          <button type="button" class="gexIconBtn dark" id="mClose">←</button>
          <b style="font-size:16.5px;">Thông tin điểm ${isPick ? 'nhận hàng (Người gửi)' : 'giao hàng (Người nhận)'}</b>
          <span style="width:38px;"></span>
        </div>

        <div style="padding:20px 24px;flex:1;max-width:600px;width:100%;margin:0 auto;box-sizing:border-box;">
          <div style="margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
              <label style="font-size:13px;font-weight:700;">Địa chỉ chi tiết *</label>
              <button type="button" id="mGpsFill" style="border:none;background:#ebf3ff;color:#0052cc;font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;">${_ico('images/icons/gps.png', 'GPS', 14)} Lấy vị trí GPS của tôi</button>
            </div>
            <input class="gexInput" id="mAddr" value="${_esc(cur.addr)}" placeholder="Nhập số nhà, tên đường, phường, quận...">
            <div class="gexChipRow">
              ${PRESET_PLACES.map((p, idx) => `<button type="button" class="gexChip" data-fill-idx="${idx}">${_esc(p.name)}</button>`).join('')}
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">
            <div>
              <label style="display:block;font-size:13px;font-weight:700;margin-bottom:5px;">Tên người liên hệ *</label>
              <input class="gexInput" id="mName" value="${_esc(cur.name)}" placeholder="VD: Nguyễn Văn A">
            </div>
            <div>
              <label style="display:block;font-size:13px;font-weight:700;margin-bottom:5px;">Số điện thoại *</label>
              <input class="gexInput" id="mPhone" type="tel" value="${_esc(cur.phone)}" placeholder="VD: 0909123456">
            </div>
          </div>

          <div style="margin-bottom:16px;">
            <label style="display:block;font-size:13px;font-weight:700;margin-bottom:5px;">Ghi chú địa chỉ (Số tầng, cổng, tòa nhà...)</label>
            <input class="gexInput" id="mNote" value="${_esc(cur.note || '')}" placeholder="Không bắt buộc">
          </div>

          <button type="button" class="gexPrimaryBtn" id="mSave">Xác nhận địa chỉ</button>
        </div>
      `;
      shell.appendChild(modal);

      let selectedCoords = { lat: cur.lat || 10.7725, lng: cur.lng || 106.6980 };

      modal.querySelector('#mClose').onclick = () => modal.remove();
      modal.querySelectorAll('[data-fill-idx]').forEach(b => {
        b.onclick = () => {
          const p = PRESET_PLACES[Number(b.dataset.fillIdx)];
          modal.querySelector('#mAddr').value = p.name;
          selectedCoords = { lat: p.lat, lng: p.lng };
        };
      });

      modal.querySelector('#mGpsFill').onclick = () => {
        if (!navigator.geolocation) return;
        if (typeof toast === 'function') toast('📍 Đang định vị GPS...');
        navigator.geolocation.getCurrentPosition(async (pos) => {
          selectedCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          const geo = await reverseGeocode(selectedCoords.lat, selectedCoords.lng);
          modal.querySelector('#mAddr').value = geo.addr;
        });
      };

      modal.querySelector('#mSave').onclick = () => {
        const addr = modal.querySelector('#mAddr').value.trim();
        const name = modal.querySelector('#mName').value.trim();
        const phone = modal.querySelector('#mPhone').value.trim();
        if (!addr || !name || !phone) {
          if (typeof toast === 'function') toast('Vui lòng nhập đầy đủ Địa chỉ, Tên và Số điện thoại!');
          return;
        }
        const info = {
          addr,
          full: addr,
          lat: selectedCoords.lat,
          lng: selectedCoords.lng,
          name,
          phone,
          note: modal.querySelector('#mNote').value.trim()
        };
        if (isPick) state.pickup = info;
        else state.dropoff = info;
        modal.remove();
        render();
      };
    }

    render();
  };
})();
