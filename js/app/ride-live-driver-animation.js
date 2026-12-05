// [AI] Theo dõi chuyến xe trực tiếp trên bản đồ OpenStreetMap (Leaflet + OSRM):
// Thay thế bản đồ lưới mô phỏng bằng OpenStreetMap thật, không nháy màn hình khi cập nhật vị trí tài xế.
(function installLiveDriverAnimation() {
  const _esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const CENTER = [10.7769, 106.7009];
  const driverOrigins = {}; // Vị trí xuất phát cố định theo mã chuyến
  const liveMapState = {};  // Lưu instance bản đồ OpenStreetMap theo ride.id để tránh vẽ lại mỗi 1.2s
  const osrmCache = {};     // Lưu tuyến đường OSRM đã tải theo ride.id

  function _ptOf(obj, fallback) {
    const lat = Number(obj && obj.lat);
    const lng = Number(obj && obj.lng);
    return (Number.isFinite(lat) && Number.isFinite(lng)) ? { lat, lng } : fallback;
  }

  function getDriverOrigin(rideId, pickupPt) {
    if (!driverOrigins[rideId]) {
      const dLat = (Math.random() > 0.5 ? 1 : -1) * (0.004 + Math.random() * 0.005);
      const dLng = (Math.random() > 0.5 ? 1 : -1) * (0.004 + Math.random() * 0.005);
      driverOrigins[rideId] = { lat: pickupPt.lat + dLat, lng: pickupPt.lng + dLng };
    }
    return driverOrigins[rideId];
  }

  // Nội suy tọa độ mượt theo mảng điểm (hoặc tuyến thẳng 2 điểm)
  function _interpPath(coords, t) {
    if (!Array.isArray(coords) || coords.length < 2) return CENTER;
    const clamped = Math.max(0, Math.min(1, t));
    const exactIdx = clamped * (coords.length - 1);
    const i0 = Math.floor(exactIdx);
    const i1 = Math.min(coords.length - 1, i0 + 1);
    const frac = exactIdx - i0;
    return [
      coords[i0][0] + (coords[i1][0] - coords[i0][0]) * frac,
      coords[i0][1] + (coords[i1][1] - coords[i0][1]) * frac
    ];
  }

  function _computeDriverState(r, pickupPt, dropoffPt, drvStart) {
    const st = Number(r.status || 0);
    const isCancel = !!r.cancelled;
    const pulse = (Math.sin(Date.now() / 900) + 1) / 2;
    const mainPath = osrmCache[r.id] || [[pickupPt.lat, pickupPt.lng], [dropoffPt.lat, dropoffPt.lng]];
    const approachPath = [[drvStart.lat, drvStart.lng], [pickupPt.lat, pickupPt.lng]];

    if (isCancel) {
      return { latLng: [drvStart.lat, drvStart.lng], caption: '✕ Chuyến đi đã hủy' };
    }
    if (st === 0) {
      return { latLng: [drvStart.lat, drvStart.lng], caption: '⏳ Chờ Admin duyệt điều phối tài xế...' };
    }
    if (st === 1) {
      return { latLng: _interpPath(approachPath, 0.35 + pulse * 0.2), caption: '🛵 Tài xế đã nhận chuyến, đang hướng về điểm đón...' };
    }
    if (st === 2) {
      return { latLng: _interpPath(approachPath, 0.75 + pulse * 0.21), caption: '📍 Tài xế sắp đến điểm đón của bạn (~1 phút)' };
    }
    if (st === 3) {
      return { latLng: _interpPath(mainPath, 0.25 + pulse * 0.55), caption: '🚀 Đang đưa bạn tới điểm đến trên OpenStreetMap...' };
    }
    return { latLng: [dropoffPt.lat, dropoffPt.lng], caption: '🎉 Đã đến điểm trả khách an toàn!' };
  }

  function _ensureCardMap(r, pickupPt, dropoffPt, drvStart, isBike) {
    const host = document.getElementById(`gnLiveOsm_${r.id}`);
    if (!host || typeof L === 'undefined') return;
    const existing = liveMapState[r.id];
    if (existing && existing.host === host && existing.map) return;

    if (existing && existing.map) {
      try { existing.map.remove(); } catch {}
    }

    const map = L.map(host, {
      zoomControl: false,
      attributionControl: false,
      dragging: true,
      scrollWheelZoom: false
    }).setView([pickupPt.lat, pickupPt.lng], 15);

    if (typeof window.gnAttachMapTiles === 'function') {
      window.gnAttachMapTiles(map, { maxZoom: 19, attribution: '© OpenStreetMap contributors' });
    } else {
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        subdomains: 'abc',
        maxZoom: 19,
        attribution: '© OpenStreetMap contributors'
      }).addTo(map);
    }

    const mkPk = L.circleMarker([pickupPt.lat, pickupPt.lng], {
      radius: 7, color: '#ffffff', weight: 2.5, fillColor: '#0052cc', fillOpacity: 1
    }).addTo(map).bindPopup(`<b>🔵 Điểm đón</b><br>${_esc(r.from || r.pickup?.name || 'Điểm đón')}`);

    const mkDf = L.circleMarker([dropoffPt.lat, dropoffPt.lng], {
      radius: 7, color: '#ffffff', weight: 2.5, fillColor: '#dc2626', fillOpacity: 1
    }).addTo(map).bindPopup(`<b>🔴 Điểm đến</b><br>${_esc(r.to || r.dropoff?.name || 'Điểm đến')}`);

    const approachLine = L.polyline([[drvStart.lat, drvStart.lng], [pickupPt.lat, pickupPt.lng]], {
      color: '#3b82f6', weight: 3, dashArray: '5 6', opacity: 0.85
    }).addTo(map);

    const routeCoords = osrmCache[r.id] || [[pickupPt.lat, pickupPt.lng], [dropoffPt.lat, dropoffPt.lng]];
    const mainLine = L.polyline(routeCoords, {
      color: '#0052cc', weight: 4.5, opacity: 0.92
    }).addTo(map);

    const drvState = _computeDriverState(r, pickupPt, dropoffPt, drvStart);
    const drvMarker = L.marker(drvState.latLng, {
      icon: L.divIcon({
        className: '',
        html: `<div class="gnDriverMarker" style="position:static;transform:none;">${isBike ? '🛵' : '🚕'}</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17]
      }),
      zIndexOffset: 900
    }).addTo(map);

    try {
      const b = L.latLngBounds([[pickupPt.lat, pickupPt.lng], [dropoffPt.lat, dropoffPt.lng], [drvStart.lat, drvStart.lng]]);
      map.fitBounds(b, { padding: [26, 26] });
    } catch {}

    setTimeout(() => { try { map.invalidateSize(); } catch {} }, 80);
    liveMapState[r.id] = { host, map, drvMarker, mainLine, approachLine, mkPk, mkDf };

    // Tải tuyến đường OSRM thật một lần nếu chưa cache
    if (!osrmCache[r.id]) {
      fetch(`https://router.project-osrm.org/route/v1/driving/${pickupPt.lng},${pickupPt.lat};${dropoffPt.lng},${dropoffPt.lat}?overview=full&geometries=geojson`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          const coords = data?.routes?.[0]?.geometry?.coordinates;
          if (!Array.isArray(coords) || coords.length < 2) return;
          const latLngs = coords.map(([lng, lat]) => [lat, lng]);
          osrmCache[r.id] = latLngs;
          const cur = liveMapState[r.id];
          if (cur && cur.mainLine && cur.map === map) {
            cur.mainLine.setLatLngs(latLngs);
          }
        })
        .catch(() => {});
    }
  }

  let lastSignature = '';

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
      Object.keys(liveMapState).forEach(id => {
        try { liveMapState[id]?.map?.remove(); } catch {}
        delete liveMapState[id];
      });
      lastSignature = '';
      wrap.innerHTML = '';
      return;
    }

    const sig = rides.map(r => `${r.id}:${r.status}:${!!r.cancelled}`).join('|');
    const defaultSteps = ['Chờ Admin duyệt', 'Đã tìm thấy tài xế', 'Tài xế đang đến đón', 'Đang trên chuyến đi', 'Hoàn thành'];
    const stepsArr = (typeof RIDE_STEPS !== 'undefined' && Array.isArray(RIDE_STEPS)) ? RIDE_STEPS : defaultSteps;

    // Chỉ render lại khung HTML khi danh sách/trạng thái thay đổi (tránh làm chớp bản đồ OpenStreetMap)
    if (sig !== lastSignature || !wrap.querySelector('.gnLiveMapCard')) {
      lastSignature = sig;
      Object.keys(liveMapState).forEach(id => {
        try { liveMapState[id]?.map?.remove(); } catch {}
        delete liveMapState[id];
      });

      wrap.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <h3 style="margin:0;font-size:17px;font-weight:800;color:#0f172a;">🚖 Theo dõi chuyến xe OpenStreetMap (${rides.length})</h3>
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

          const pickupPt = _ptOf(r.pickup, { lat: CENTER[0], lng: CENTER[1] });
          const dropoffPt = _ptOf(r.dropoff, { lat: CENTER[0] + 0.008, lng: CENTER[1] + 0.01 });
          const drvStart = getDriverOrigin(r.id, pickupPt);
          const drvState = _computeDriverState(r, pickupPt, dropoffPt, drvStart);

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

              <!-- BẢN ĐỒ OPENSTREETMAP THẬT HIỂN THỊ TÀI XẾ DI CHUYỂN -->
              <div class="gnLiveMapCard" style="height:178px;">
                <div id="gnLiveOsm_${_esc(r.id)}" style="width:100%;height:100%;z-index:1;"></div>
                <div class="gnLiveMapBadge" id="gnLiveBadge_${_esc(r.id)}">${_esc(drvState.caption)}</div>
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
    }

    // Gắn map hoặc chỉ cập nhật vị trí marker tài xế mượt mà
    rides.forEach((r) => {
      const svcLine = Array.isArray(r.detail) && r.detail[1] ? r.detail[1] : (r.service || '');
      const isBike = /bike|xe máy/i.test(svcLine);
      const pickupPt = _ptOf(r.pickup, { lat: CENTER[0], lng: CENTER[1] });
      const dropoffPt = _ptOf(r.dropoff, { lat: CENTER[0] + 0.008, lng: CENTER[1] + 0.01 });
      const drvStart = getDriverOrigin(r.id, pickupPt);

      _ensureCardMap(r, pickupPt, dropoffPt, drvStart, isBike);

      const drvState = _computeDriverState(r, pickupPt, dropoffPt, drvStart);
      const ctx = liveMapState[r.id];
      if (ctx && ctx.drvMarker) {
        ctx.drvMarker.setLatLng(drvState.latLng);
      }
      const badge = document.getElementById(`gnLiveBadge_${r.id}`);
      if (badge) badge.textContent = drvState.caption;
    });
  };

  setInterval(() => {
    const ordersSec = document.getElementById('orders');
    if (ordersSec && !ordersSec.hidden && ordersSec.offsetParent !== null) {
      window.renderRideActivityTracker();
    }
  }, 1200);
})();
