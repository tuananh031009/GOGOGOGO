// [AI] Luồng đặt xe 4 bước kiểu Grab: trang chủ → tìm điểm → ghim bản đồ → báo giá, đặt xe và nhập thông tin chuyến.
// Tách từ app.js (dòng 1898–2501). Nạp theo đúng thứ tự trong index.html.
// ---- LUỒNG ĐẶT XE 4 BƯỚC (KIỂU GRAB) ----
// step: "home" | "search" | "pin" | "quote"
const rFlow = { step: "home", tab: "suggest", pinFor: "from", recent: load("gonow_ride_recent", []) };

function saveRecentPlace(pt) {
  if (!pt || !pt.address) return;
  rFlow.recent = [pt, ...rFlow.recent.filter(x => x.address !== pt.address)].slice(0, 8);
  save("gonow_ride_recent", rFlow.recent);
}

function ridePromoCode() {
  return Object.keys(VOUCHERS || {}).find(k => (VOUCHERS[k] || {}).type === "ride") || "";
}

function rideEstimatedFare(v, km) {
  const raw = fareOf(v, km);
  const pCode = ridePromoCode();
  const pv = pCode ? VOUCHERS[pCode] : null;
  if (pv && pv.pct) {
    const disc = Math.round(raw * pv.pct / 100);
    return { raw, final: Math.max(0, raw - disc), code: pCode, pct: pv.pct };
  }
  return { raw, final: raw, code: "", pct: 0 };
}

function syncRideMapSize() {
  if (gm.st !== "ready" || !gm.map) return;
  if (useGoogle && window.google && google.maps) google.maps.event.trigger(gm.map, "resize");
  else if (gm.map.invalidateSize) setTimeout(() => gm.map.invalidateSize(), 60);
}

function setRideStep(step, opts = {}) {
  rFlow.step = step;
  if (opts.tab) rFlow.tab = opts.tab;
  if (opts.pinFor) rFlow.pinFor = opts.pinFor;
  renderRideFlow();
  if (step === "pin" || step === "quote") {
    initRideMap().then(() => {
      syncRideMapSize();
      updateMarkers();
      if (step === "quote" && trip.fromLoc && trip.toLoc && !trip.path && !trip.busy) computeRoute();
    });
  }
}

function popularPlacesList() {
  const base = [
    { name: "Phố Đi Bộ Bùi Viện", address: "Đề Thám, P. Bến Thành, Quận 1, TP.HCM", lat: 10.7676, lng: 106.6957 },
    { name: "Bến Xe Miền Tây", address: "395 Kinh Dương Vương, An Lạc, Bình Tân, TP.HCM", lat: 10.7405, lng: 106.6197 },
    { name: "Bến Xe An Sương", address: "Quốc Lộ 22, Bà Điểm, Hóc Môn, TP.HCM", lat: 10.8435, lng: 106.6119 },
    { name: "Sân Bay Tân Sơn Nhất (T1/T2)", address: "Trường Sơn, Tân Bình, TP.HCM", lat: 10.8185, lng: 106.6588 }
  ];
  const origin = trip.fromLoc || { lat: 10.8548, lng: 106.6266 }; // quanh Lê Văn Khương / Quận 12 mặc định
  return base.map(p => ({
    ...p,
    km: Math.round(haversineKm(origin, p) * 1.3 * 10) / 10
  }));
}

function renderRideFlow() {
  const box = $('rideFlowBox');
  if (!box) return;
  const step = rideFlow.step;
  const isMapStep = step === 'pin' || step === 'quote';
  box.classList.toggle('isMap', isMapStep);
  if (isMapStep && typeof gm !== 'undefined' && gm.map) {
    setTimeout(() => { try { gm.map.invalidateSize(); } catch {} }, 80);
  }
  if (step === 'home') return renderRideHome(box);
  if (step === 'search') return renderRideSearch(box);
  if (step === 'pin') return renderRidePin(box);
  if (step === 'quote') return renderRideQuote(box);
}

/* BƯỚC 1: MÀN HÌNH CHÍNH ĐẶT XE */
function renderRideHome(box) {
  const saved = Array.isArray(rideFlow.saved) ? rideFlow.saved : [];
  const recents = Array.isArray(rideFlow.recents) ? rideFlow.recents : [];
  const list = saved.length ? saved : recents.slice(0, 4);

  box.innerHTML = `
    <div class="gfHomeWrap">
      <div class="gfHomeHero">
        <button class="gfHomeBack" type="button" onclick="nav('home')">←</button>
        <div class="gfHomeBanner">
          <div class="gfHomeTitle">Di chuyển</div>
          <div class="gfHomeSub">Đặt xe nhanh chóng, an toàn và đúng giờ mọi lúc</div>
        </div>
        <div class="gfHomeSearchBar" onclick="openRideSearch()">
          <span class="gfDotDest"></span>
          <span class="gfHomePlaceholder">${rideFlow.dropoff ? escapeHtml(rideFlow.dropoff.name || rideFlow.dropoff.address) : 'Bạn muốn đi đâu?'}</span>
          <button class="gfNowChip" type="button" onclick="event.stopPropagation(); openRideSearch(true)">
            <span>🕒</span> ${rideFlow.when === 'later' && rideFlow.schedTime ? escapeHtml(rideFlow.schedTime) : 'Bây giờ'} ▾
          </button>
        </div>
      </div>

      <div class="gfHomeBody">
        <div class="gfQuickRow">
          <div class="gfQuickCard" onclick="openRideSearch()">
            <div class="gfQuickIco" style="background:#ebf3ff;color:#0052cc;border:1px solid #dbeafe"><img src="images/quick/6.png?v=2" alt="Chọn điểm đến" referrerpolicy="no-referrer"></div>
            <div>
              <div class="gfQuickTitle">Chọn điểm đến</div>
              <div class="gfQuickSub">Nhập địa chỉ hoặc ghim bản đồ</div>
            </div>
          </div>
          <div class="gfQuickCard" onclick="openRideSearch(true)">
            <div class="gfQuickIco" style="background:#ebf3ff;color:#0052cc;border:1px solid #dbeafe"><img src="images/icons/schedule.png" alt="Đặt lịch trước" referrerpolicy="no-referrer"></div>
            <div>
              <div class="gfQuickTitle">Đặt lịch trước</div>
              <div class="gfQuickSub">Chủ động thời gian đón</div>
            </div>
          </div>
        </div>

        ${list.length ? `
          <div class="gfSecHead">Điểm đến gợi ý & đã lưu</div>
          <div class="gfHomeList">
            ${list.map((p, i) => `
              <div class="gfHomeItem" onclick="pickHomeSuggestion(${i}, ${saved.length ? 'true' : 'false'})">
                <div class="gfPinDark"><img src="images/quick/6.png?v=2" alt="Địa điểm" referrerpolicy="no-referrer"></div>
                <div class="gfSugTxt">
                  <div class="gfSugName">${escapeHtml(p.name || 'Địa điểm')}</div>
                  <div class="gfSugAddr">${escapeHtml(p.address || '')}</div>
                </div>
                <div class="gfSugDist">›</div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function openRideSearch(openSchedule) {
  rideFlow.step = 'search';
  rideFlow.focus = 'dropoff';
  if (openSchedule) rideFlow.when = 'later';
  renderRideFlow();
}

function pickHomeSuggestion(idx, isSaved) {
  const arr = isSaved ? rideFlow.saved : rideFlow.recents;
  const p = arr[idx];
  if (!p) return;
  rideFlow.dropoff = { ...p };
  if (!rideFlow.pickup) {
    rideFlow.pickup = {
      name: 'Vị trí hiện tại của bạn',
      address: 'TP. Hồ Chí Minh',
      lat: DEFAULT_CENTER[0],
      lng: DEFAULT_CENTER[1]
    };
  }
  rideFlow.step = 'quote';
  renderRideFlow();
}

function setRideWhen(mode) {
  rideFlow.when = mode;
  if (mode === 'later' && !rideFlow.schedTime) {
    const d = new Date(Date.now() + 30 * 60000);
    rideFlow.schedTime = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} Hôm nay`;
  }
  renderRideSearch($('rideFlowBox'));
}

/* BƯỚC 2: TÌM KIẾM ĐIỂM ĐÓN / ĐIỂM ĐẾN */
function mountRideSearchShell(box) {
  const pkVal = rideFlow.pickup ? (rideFlow.pickup.name || rideFlow.pickup.address || '') : '';
  const dfVal = rideFlow.dropoff ? (rideFlow.dropoff.name || rideFlow.dropoff.address || '') : '';
  const schedPickerHtml = rideFlow.when === 'later' ? `
    <div class="gfSchedBar">
      <span>🕒 Thời gian đón dự kiến:</span>
      <input type="text" class="gfSchedIn" value="${escapeHtml(rideFlow.schedTime || '')}" placeholder="VD: 14:30 Hôm nay" onchange="rideFlow.schedTime=this.value">
    </div>
  ` : '';

  box.innerHTML = `
    <div class="gfSrchTop">
      <div class="gfSrchRow1">
        <button class="gfBack" type="button" onclick="rideBack()">←</button>
        <div class="gfModeSeg">
          <button type="button" class="gfSegBtn ${rideFlow.when === 'now' ? 'active' : ''}" onclick="setRideWhen('now')">Bây giờ</button>
          <button type="button" class="gfSegBtn ${rideFlow.when === 'later' ? 'active' : ''}" onclick="setRideWhen('later')">Đặt trước</button>
        </div>
      </div>
      ${schedPickerHtml}
      <div class="gfInputsWrap">
        <div class="gfLineConn">
          <span class="gfDotOrig"></span>
          <span class="gfVLine"></span>
          <span class="gfDotDest"></span>
        </div>
        <div class="gfInputCol">
          <div class="gfInRow ${rideFlow.focus === 'pickup' ? 'isFocus' : ''}">
            <input id="gfInPickup" class="gfIn" type="text" value="${escapeHtml(pkVal)}" placeholder="Điểm đón của bạn ở đâu?" onfocus="onRideInputFocus('pickup')" oninput="onRideInputType('pickup', this.value)">
            ${pkVal ? `<button type="button" class="gfClrBtn" onclick="clearRideInput('pickup')">✕</button>` : ''}
          </div>
          <div class="gfInDivider"></div>
          <div class="gfInRow ${rideFlow.focus === 'dropoff' ? 'isFocus' : ''}">
            <input id="gfInDropoff" class="gfIn" type="text" value="${escapeHtml(dfVal)}" placeholder="Bạn muốn đến đâu?" onfocus="onRideInputFocus('dropoff')" oninput="onRideInputType('dropoff', this.value)">
            ${dfVal ? `<button type="button" class="gfClrBtn" onclick="clearRideInput('dropoff')">✕</button>` : ''}
          </div>
        </div>
        <button type="button" class="gfSwapBtn" title="Đổi chiều" onclick="swapRidePoints()">⇅</button>
      </div>
      <div class="gfSubTabs">
        <button type="button" class="gfSubTab ${rideFlow.subTab === 'recent' ? 'active' : ''}" onclick="setRideSubTab('recent')">Gần đây</button>
        <button type="button" class="gfSubTab ${rideFlow.subTab === 'suggested' ? 'active' : ''}" onclick="setRideSubTab('suggested')">Đề xuất</button>
        <button type="button" class="gfSubTab ${rideFlow.subTab === 'saved' ? 'active' : ''}" onclick="setRideSubTab('saved')">Đã lưu</button>
      </div>
    </div>
    <div id="gfSugList" class="gfSugList"></div>
    <div class="gfFloatMapWrap">
      <button type="button" class="gfFloatMapBtn" onclick="openRidePinOnMap()"><img src="images/quick/6.png?v=2" alt="" referrerpolicy="no-referrer" style="width:18px;height:18px;object-fit:contain;vertical-align:-3px;margin-right:5px">Chọn trên bản đồ</button>
    </div>
  `;
}

function clearRideInput(which) {
  rideFlow[which] = null;
  rideFlow.focus = which;
  rideFlow.query = '';
  renderRideSearch($('rideFlowBox'));
}

function swapRidePoints() {
  const tmp = rideFlow.pickup;
  rideFlow.pickup = rideFlow.dropoff;
  rideFlow.dropoff = tmp;
  renderRideSearch($('rideFlowBox'));
}

function openRidePinOnMap() {
  rideFlow.pinTarget = rideFlow.focus || 'dropoff';
  const base = rideFlow[rideFlow.pinTarget] || rideFlow.pickup || { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1], name: 'Vị trí đã ghim', address: 'TP. Hồ Chí Minh' };
  rideFlow.pinPoint = { ...base };
  rideFlow.step = 'pin';
  renderRideFlow();
}

/* BƯỚC 3: GHIM VỊ TRÍ TRÊN BẢN ĐỒ */
function renderRidePin(box) {
  const isPickup = rideFlow.pinTarget === 'pickup';
  const pt = rideFlow.pinPoint || { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1], name: 'Vị trí trên bản đồ', address: 'Kéo bản đồ hoặc chạm để chọn điểm' };

  box.innerHTML = `
    <div class="gfPinTopBar">
      <button type="button" class="gfBackCircle" onclick="rideBack()">←</button>
      <div class="gfPinBadge">${isPickup ? 'Chọn điểm đón' : 'Chọn điểm đến'}</div>
    </div>

    <div class="gfMapViewport" id="gfPinMapHost"></div>

    <div class="gfPinSheet">
      <div class="gfSheetHandle"></div>
      <div class="gfPinTitle">${isPickup ? 'Xác nhận điểm đón' : 'Xác nhận điểm đến'}</div>
      <div class="gfPinCard">
        <div class="${isPickup ? 'gfDotOrig' : 'gfDotDest'}"></div>
        <div class="gfSugTxt">
          <div class="gfSugName">${escapeHtml(pt.name || 'Vị trí đã chọn')}</div>
          <div class="gfSugAddr">${escapeHtml(pt.address || `${Number(pt.lat).toFixed(5)}, ${Number(pt.lng).toFixed(5)}`)}</div>
        </div>
      </div>
      <button type="button" class="gfPrimaryBtn" onclick="confirmRidePin()">
        ${isPickup ? 'Xác nhận điểm đón' : 'Xác nhận điểm đến'}
      </button>
    </div>
  `;

  mountSharedLeafletMap('gfPinMapHost', pt, (lat, lng) => {
    rideFlow.pinPoint = {
      name: 'Vị trí đã ghim trên bản đồ',
      address: `Tọa độ: ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      lat,
      lng
    };
    const nameEl = box.querySelector('.gfPinCard .gfSugName');
    const addrEl = box.querySelector('.gfPinCard .gfSugAddr');
    if (nameEl) nameEl.textContent = rideFlow.pinPoint.name;
    if (addrEl) addrEl.textContent = rideFlow.pinPoint.address;
  });
}

function confirmRidePin() {
  const target = rideFlow.pinTarget || 'dropoff';
  if (rideFlow.pinPoint) {
    rideFlow[target] = { ...rideFlow.pinPoint };
  }
  if (!rideFlow.pickup) {
    rideFlow.pickup = {
      name: 'Vị trí hiện tại của bạn',
      address: 'TP. Hồ Chí Minh',
      lat: DEFAULT_CENTER[0],
      lng: DEFAULT_CENTER[1]
    };
  }
  if (!rideFlow.dropoff) {
    rideFlow.step = 'search';
    rideFlow.focus = 'dropoff';
  } else {
    rideFlow.step = 'quote';
  }
  renderRideFlow();
}

/* BƯỚC 4: CHỌN LOẠI XE & ĐẶT CHUYẾN */
function renderRideQuote(box) {
  if (!rideFlow.pickup) {
    rideFlow.pickup = { name: 'Điểm đón hiện tại', address: 'TP. Hồ Chí Minh', lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1] };
  }
  if (!rideFlow.dropoff) {
    rideFlow.step = 'search';
    return renderRideFlow();
  }

  const distKm = calcRideDistKm(rideFlow.pickup, rideFlow.dropoff);
  const services = (typeof SVC !== 'undefined' && Array.isArray(SVC) && SVC.length) ? SVC : [
    { id: 'bike', name: 'Xe máy', desc: 'Nhanh gọn, linh hoạt', base: 12000, perKm: 4300, eta: '3 phút' },
    { id: 'car4', name: 'Ô tô 4 chỗ', desc: 'Thoải mái, máy lạnh', base: 25000, perKm: 9500, eta: '5 phút' },
    { id: 'car7', name: 'Ô tô 7 chỗ', desc: 'Rộng rãi cho nhóm & hành lý', base: 32000, perKm: 11500, eta: '6 phút' }
  ];
  if (!rideFlow.svcId) rideFlow.svcId = services[0].id;

  const selectedSvc = services.find(s => s.id === rideFlow.svcId) || services[0];
  const calcFare = (s) => Math.round(((s.base || 15000) + distKm * (s.perKm || 5000)) / 1000) * 1000;

  box.innerHTML = `
    <div class="gfPinTopBar">
      <button type="button" class="gfBackCircle" onclick="rideBack()">←</button>
      <div class="gfRoutePill" onclick="rideFlow.step='search'; renderRideFlow()">
        <span class="gfDotOrig"></span>
        <span class="gfRouteTxt">${escapeHtml(rideFlow.pickup.name || 'Điểm đón')}</span>
        <span>→</span>
        <span class="gfDotDest"></span>
        <span class="gfRouteTxt">${escapeHtml(rideFlow.dropoff.name || 'Điểm đến')}</span>
      </div>
    </div>

    <div class="gfMapViewport gfMapQuote" id="gfQuoteMapHost"></div>

    <div class="gfQuoteSheet">
      <div class="gfSheetHandle"></div>
      <div class="gfQuoteMeta">
        <span>Quãng đường ước tính: <b>${distKm.toFixed(1)} km</b></span>
        <span>${rideFlow.when === 'later' && rideFlow.schedTime ? '🕒 ' + escapeHtml(rideFlow.schedTime) : '⚡ Đón ngay'}</span>
      </div>

      <div class="gfSvcList">
        ${services.map(s => {
          const fare = calcFare(s);
          const active = s.id === selectedSvc.id;
          return `
            <div class="gfSvcRow ${active ? 'active' : ''}" onclick="rideFlow.svcId='${s.id}'; renderRideFlow()">
              <div class="gfSvcIco"><img src="${s.id.includes('bike') ? 'images/quick/2.png?v=2' : (s.id.includes('7') ? 'images/quick/4.png?v=2' : 'images/quick/3.png?v=2')}" alt="${escapeHtml(s.name)}" referrerpolicy="no-referrer"></div>
              <div class="gfSvcInfo">
                <div class="gfSvcName">${escapeHtml(s.name)} <span class="gfSvcEta">• ${escapeHtml(s.eta || '4 phút')}</span></div>
                <div class="gfSvcDesc">${escapeHtml(s.desc || 'Tài xế gần bạn')}</div>
              </div>
              <div class="gfSvcPrice">${fare.toLocaleString('vi-VN')}đ</div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="gfPayRow">
        <select class="gfPaySel" onchange="rideFlow.pay=this.value">
          <option value="cash" ${rideFlow.pay === 'cash' ? 'selected' : ''}>💵 Tiền mặt</option>
          <option value="wallet" ${rideFlow.pay === 'wallet' ? 'selected' : ''}>💳 Ví điện tử</option>
          <option value="card" ${rideFlow.pay === 'card' ? 'selected' : ''}>🏦 Thẻ ngân hàng</option>
        </select>
        <input class="gfPromoIn" type="text" value="${escapeHtml(rideFlow.promo || '')}" placeholder="Mã ưu đãi..." onchange="rideFlow.promo=this.value">
      </div>

      <button type="button" class="gfPrimaryBtn" onclick="submitRideBooking(${calcFare(selectedSvc)}, '${escapeHtml(selectedSvc.name)}')">
        Đặt ${escapeHtml(selectedSvc.name)} • ${calcFare(selectedSvc).toLocaleString('vi-VN')}đ
      </button>
    </div>
  `;

  mountSharedLeafletMap('gfQuoteMapHost', rideFlow.dropoff, null, rideFlow.pickup);
}

function calcRideDistKm(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return 3.2;
  const R = 6371;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  const d = 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  return Math.max(0.8, d * 1.25);
}

function mountSharedLeafletMap(hostId, focusPt, onPickCb, originPt) {
  const host = $(hostId);
  if (!host || typeof L === 'undefined') return;
  const lat = Number(focusPt?.lat) || DEFAULT_CENTER[0];
  const lng = Number(focusPt?.lng) || DEFAULT_CENTER[1];

  host.innerHTML = '';
  const mapEl = document.createElement('div');
  mapEl.style.cssText = 'width:100%;height:100%;';
  host.appendChild(mapEl);

  const m = L.map(mapEl, { zoomControl: false }).setView([lat, lng], 15);
  if (typeof window.gnAttachMapTiles === 'function') window.gnAttachMapTiles(m, { maxZoom: 19, attribution: '&copy; OpenStreetMap &copy; CARTO' });
  else L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 19, attribution: '&copy; OpenStreetMap &copy; CARTO' }).addTo(m);

  const destMarker = L.marker([lat, lng]).addTo(m);
  if (originPt && originPt.lat != null) {
    const oLat = Number(originPt.lat), oLng = Number(originPt.lng);
    L.circleMarker([oLat, oLng], { radius: 7, color: '#0052cc', fillColor: '#0052cc', fillOpacity: 1 }).addTo(m);
    L.polyline([[oLat, oLng], [lat, lng]], { color: '#0052cc', weight: 4, dashArray: '6, 6' }).addTo(m);
    m.fitBounds([[oLat, oLng], [lat, lng]], { padding: [45, 45] });
  }

  if (typeof onPickCb === 'function') {
    m.on('click', (e) => {
      destMarker.setLatLng(e.latlng);
      onPickCb(e.latlng.lat, e.latlng.lng);
    });
  }
  setTimeout(() => { try { m.invalidateSize(); } catch {} }, 100);
}

function submitRideBooking(totalFare, svcName) {
  if (typeof saveRideRecent === 'function' && rideFlow.dropoff) {
    saveRideRecent(rideFlow.dropoff);
  }
  if (typeof toast === 'function') {
    toast(`Đã đặt ${svcName} (${totalFare.toLocaleString('vi-VN')}đ). Đang tìm tài xế gần bạn...`);
  } else {
    alert(`Đã đặt ${svcName} (${totalFare.toLocaleString('vi-VN')}đ). Đang tìm tài xế!`);
  }
  rideFlow.step = 'home';
  renderRideFlow();
}
function mountRideSearchShell() {
  const box = $("#rideFlow");
  if (!box || rFlow.step !== "search") return;
  box.innerHTML = `
    <div class="gfSrchTop">
      <div class="gfSrchRow1">
        <button type="button" class="gfBack" data-act="rStep" data-id="home">←</button>
        <div class="gfModeSeg">
          <button type="button" class="${!trip.sched ? "on" : ""}" data-act="whenNow">⚡ Đặt ngay</button>
          <button type="button" class="${trip.sched ? "on" : ""}" data-act="whenLater">📅 Đặt trước</button>
        </div>
      </div>
      <div class="gfInputsWrap">
        <div class="gfLineConn"><i></i><b></b><i></i></div>
        <div class="gfInputCol">
          <input class="gfIn" id="gfFromIn" value="${esc((trip.fromLoc && trip.fromLoc.address) || trip.from || "")}" placeholder="Nhập điểm đón">
          <input class="gfIn ${rFlow.pinFor === "to" ? "focus" : ""}" id="gfToIn" value="${esc((trip.toLoc && trip.toLoc.address) || trip.to || "")}" placeholder="Bạn muốn đến đâu?">
        </div>
      </div>
      <div class="gfSubTabs">
        <button type="button" class="${rFlow.tab === "recent" ? "on" : ""}" data-act="rTab" data-id="recent">Dùng gần đây</button>
        <button type="button" class="${rFlow.tab === "suggest" ? "on" : ""}" data-act="rTab" data-id="suggest">Đề xuất</button>
        <button type="button" class="${rFlow.tab === "saved" ? "on" : ""}" data-act="rTab" data-id="saved">Đã lưu</button>
      </div>
    </div>
    <ul class="gfSugList" id="gfSugList"></ul>
    <button type="button" class="gfFloatMapBtn" data-act="rStep" data-id="pin:${rFlow.pinFor}"><img src="images/quick/6.png?v=2" alt="" referrerpolicy="no-referrer" style="width:18px;height:18px;object-fit:contain;vertical-align:-3px;margin-right:5px">Chọn trên bản đồ</button>`;
  fillRideSugList();
}

function fillRideSugList(customItems = null) {
  const ul = $("#gfSugList");
  if (!ul) return;
  let items = customItems;
  if (!items) {
    if (rFlow.tab === "recent") items = rFlow.recent;
    else if (rFlow.tab === "saved") items = Object.values(places || {});
    else items = popularPlacesList();
  }
  rFlow._curList = items;
  ul.innerHTML = items.length ? items.map((it, idx) => {
    const title = it.name || (it.mainText && it.mainText.text) || (it.text && it.text.text) || it.address || "";
    const sub = it.address || (it.secondaryText && it.secondaryText.text) || "";
    const dist = it.km != null ? `${it.km} km • ` : "";
    return `<li><button type="button" class="gfSugRow" data-act="rPickItem" data-id="${idx}">
      <span class="gfPinDark"><img src="images/quick/6.png?v=2" alt="" referrerpolicy="no-referrer"></span>
      <span><b>${esc(title)}</b><small>${dist}${esc(sub)}</small></span>
    </button></li>`;
  }).join("") : `<li class="gfEmptySug">Chưa có địa điểm nào. Nhập địa chỉ phía trên hoặc chạm bản đồ.</li>`;
}

Object.assign(actions, {
  rStep: v => {
    const [st, arg] = String(v).split(":");
    if (st === "search" && arg === "later") {
      if (!trip.sched) trip.sched = roundMin(Date.now() + 30 * 60000);
    }
    setRideStep(st, { pinFor: arg === "from" || arg === "to" ? arg : rFlow.pinFor });
    if (st === "search") {
      mountRideSearchShell();
      setTimeout(() => $(arg === "from" ? "#gfFromIn" : "#gfToIn")?.focus(), 40);
    }
  },
  rTab: t => { rFlow.tab = t; mountRideSearchShell(); },
  rPickVeh: k => {
    trip.vehicle = k;
    renderRide();
    if (trip.fromLoc && trip.toLoc) setRideStep("quote");
    else renderRideFlow();
  },
  rQuickTo: idx => {
    const p = popularPlacesList()[+idx];
    if (!p) return;
    if (!trip.fromLoc) {
      trip.fromLoc = { lat: 10.8548, lng: 106.6266, address: loc + ", TP.HCM" };
    }
    trip.toLoc = { lat: p.lat, lng: p.lng, address: p.address };
    saveRecentPlace(trip.toLoc);
    setRideStep("quote");
    computeRoute();
  },
  rPickNear: idx => {
    const p = popularPlacesList()[+idx];
    if (!p) return;
    const pt = { lat: p.lat, lng: p.lng, address: p.address };
    trip[rFlow.pinFor + "Loc"] = pt;
    saveRecentPlace(pt);
    updateMarkers();
    focusMap(pt);
    renderRideFlow();
  },
  rConfirmPin: () => {
    const pt = trip[rFlow.pinFor + "Loc"] || { lat: 10.7769, lng: 106.7009, address: loc + ", TP.HCM" };
    trip[rFlow.pinFor + "Loc"] = pt;
    saveRecentPlace(pt);
    if (rFlow.pinFor === "from" && !trip.toLoc) {
      rFlow.pinFor = "to";
      setRideStep("search");
      mountRideSearchShell();
      setTimeout(() => $("#gfToIn")?.focus(), 40);
      return;
    }
    if (trip.fromLoc && trip.toLoc) {
      setRideStep("quote");
      computeRoute();
    } else {
      setRideStep("home");
    }
  },
  rPickItem: async idx => {
    const it = (rFlow._curList || [])[+idx];
    if (!it) return;
    const which = rFlow.pinFor || "to";
    let pt = null;
    if (it.lat != null && it.lng != null) {
      pt = { lat: +it.lat, lng: +it.lng, address: it.address || it.name || "" };
    } else if (useGoogle && typeof it.toPlace === "function") {
      const place = it.toPlace();
      await place.fetchFields({ fields: ["location", "formattedAddress"] });
      gm.token = null;
      pt = { ...ll(place.location), address: (it.text && it.text.text) || place.formattedAddress || "" };
    }
    if (!pt) return;
    trip[which + "Loc"] = pt;
    saveRecentPlace(pt);
    if (trip.fromLoc && trip.toLoc) {
      setRideStep("quote");
      computeRoute();
    } else {
      rFlow.pinFor = which === "from" ? "to" : "from";
      mountRideSearchShell();
      setTimeout(() => $(rFlow.pinFor === "to" ? "#gfToIn" : "#gfFromIn")?.focus(), 40);
    }
  }
});

// Lắng nghe gõ tìm kiếm trong màn hình search
let _gfSearchTimer = 0;
document.addEventListener("input", e => {
  if (e.target.id !== "gfFromIn" && e.target.id !== "gfToIn") return;
  const which = e.target.id === "gfFromIn" ? "from" : "to";
  rFlow.pinFor = which;
  trip[which + "Loc"] = null;
  const q = e.target.value.trim();
  clearTimeout(_gfSearchTimer);
  _gfSearchTimer = setTimeout(async () => {
    if (q.length < 2) return fillRideSugList();
    try {
      if (useGoogle && gm.st === "ready") {
        const P = gm.lib.places;
        gm.token = gm.token || new P.AutocompleteSessionToken();
        const { suggestions } = await P.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: q, sessionToken: gm.token, includedRegionCodes: ["vn"], locationBias: VN_BOUNDS
        });
        fillRideSugList(suggestions.map(s => s.placePrediction).filter(Boolean));
      } else if (gm.st === "ready") {
        const res = await osmSearch(q);
        fillRideSugList(res.map(r => ({ name: r.main || r.label, address: r.sub || r.label, lat: r.lat, lng: r.lng })));
      }
    } catch (_) {}
  }, useGoogle ? 250 : 500);
});

/* ================= KHÓA CỨNG BẢNG CHỌN XE Ở ĐÁY + BẬT/TẮT XEM BẢN ĐỒ (CHUẨN MỌI ID) ================= */
(function fixRideSheetRealContainer() {
  if (!document.getElementById('gfQuoteLayoutFixV2')) {
    const st = document.createElement('style');
    st.id = 'gfQuoteLayoutFixV2';
    st.textContent = `
      /* Khóa thanh cuộn trang chính khi đang ở màn hình Bản đồ / Chọn xe */
      html.gfMapLock, body.gfMapLock {
        overflow: hidden !important;
        height: 100% !important;
      }

      /* Khung bao màn hình bản đồ phủ kín từ mép trên tới sát thanh menu đáy (64px) */
      .gfRealMapStage {
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        right: 0 !important;
        bottom: 64px !important;
        width: 100% !important;
        height: calc(100dvh - 64px) !important;
        overflow: hidden !important;
        background: #e2e8f0 !important;
        z-index: 45 !important;
      }

      /* Bản đồ phủ kín 100% khung */
      .gfRealMapStage .gfMapViewport,
      .gfRealMapStage .gfMapQuote,
      .gfRealMapStage #map,
      .gfRealMapStage [id*="MapHost"] {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        z-index: 1 !important;
      }

      /* Thanh lộ trình Điểm đón -> Điểm đến đứng yên ở trên cùng */
      .gfRealMapStage .gfPinTopBar {
        position: absolute !important;
        top: 14px !important;
        left: 12px !important;
        right: 12px !important;
        transform: none !important;
        z-index: 15 !important;
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
      }

      /* Bảng chọn xe (.gfQuoteSheet) & ghim điểm (.gfPinSheet) ĐỨNG YÊN SÁT ĐÁY, KHÔNG TRÔI LÊN */
      .gfRealMapStage .gfQuoteSheet,
      .gfRealMapStage .gfPinSheet {
        position: absolute !important;
        left: 0 !important;
        right: 0 !important;
        bottom: 0 !important;
        top: auto !important;
        margin: 0 !important;
        max-height: calc(100% - 74px) !important;
        overflow-y: auto !important;
        overscroll-behavior: contain !important;
        border-radius: 22px 22px 0 0 !important;
        background: #ffffff !important;
        box-shadow: 0 -8px 28px rgba(15, 23, 42, 0.16) !important;
        padding: 8px 16px 14px !important;
        z-index: 20 !important;
        transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1) !important;
        transform: translateY(0) !important;
      }

      /* Thu gọn toàn bộ bảng xuống sát đáy (chỉ chừa thanh tiêu đề 52px) để nhìn rõ bản đồ */
      .gfRealMapStage .gfQuoteSheet.isCollapsed,
      .gfRealMapStage .gfPinSheet.isCollapsed {
        transform: translateY(calc(100% - 52px)) !important;
        overflow: hidden !important;
      }

      /* Thu gọn khoảng cách giữa các thẻ xe để nhìn thấy trọn vẹn nút Đặt xe mà không cần cuộn */
      .gfRealMapStage .gfSvcList {
        gap: 8px !important;
        margin: 8px 0 !important;
      }
      .gfRealMapStage .gfSvcRow {
        padding: 10px 12px !important;
      }
      .gfRealMapStage .gfPayRow {
        margin-top: 8px !important;
        margin-bottom: 10px !important;
      }
      .gfRealMapStage .gfPrimaryBtn {
        margin: 0 !important;
        width: 100% !important;
      }

      /* Thanh điều khiển Bật / Tắt bảng chọn xe */
      .gfSheetToggleBar {
        position: sticky !important;
        top: 0 !important;
        z-index: 5 !important;
        background: #ffffff !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        padding: 2px 0 8px !important;
        cursor: pointer !important;
        user-select: none !important;
      }
      .gfSheetTogglePill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: #f1f5f9;
        color: #0f172a;
        border: 1px solid #cbd5e1;
        border-radius: 999px;
        padding: 4px 12px;
        font-size: 12px;
        font-weight: 700;
      }
    `;
    document.head.appendChild(st);
  }

  let isSheetCollapsed = false;

  function applyToggleState(sheet) {
    if (!sheet) return;
    // Chỉ làm khi trạng thái thật sự đổi (trước đây chạy mỗi 350ms + mỗi lần DOM đổi → invalidateSize lặp vô tận → treo trang)
    if (sheet.dataset.gfApplied === String(isSheetCollapsed)) return;
    sheet.dataset.gfApplied = String(isSheetCollapsed);
    sheet.classList.toggle('isCollapsed', isSheetCollapsed);
    const btn = sheet.querySelector('.gfSheetTogglePill');
    if (btn) {
      btn.innerHTML = isSheetCollapsed ? '▲ Mở bảng chọn xe' : '▼ Thu gọn xem bản đồ';
    }
    if (typeof gm !== 'undefined' && gm.map && gm.map.invalidateSize) {
      setTimeout(() => { try { gm.map.invalidateSize(); } catch {} }, 320);
    }
  }

  function syncRealMapStage() {
    const sheet = document.querySelector('.gfQuoteSheet, .gfPinSheet');
    const stage = sheet
      ? (sheet.closest('#rideFlow, #rideFlowBox') || sheet.parentElement)
      : null;

    // Xóa class cũ trên các stage không còn sheet
    document.querySelectorAll('.gfRealMapStage').forEach(el => {
      if (el !== stage) el.classList.remove('gfRealMapStage');
    });

    if (!sheet || !stage) {
      document.documentElement.classList.remove('gfMapLock');
      document.body.classList.remove('gfMapLock');
      return;
    }

    // Khóa cuộn trang chính & ghim stage phủ kín phía trên Bottom Nav
    document.documentElement.classList.add('gfMapLock');
    document.body.classList.add('gfMapLock');
    stage.classList.add('gfRealMapStage');

    if (!sheet.dataset.toggleReady) {
      sheet.dataset.toggleReady = '1';
      const oldHandle = sheet.querySelector('.gfSheetHandle');
      if (oldHandle) oldHandle.remove();

      const bar = document.createElement('div');
      bar.className = 'gfSheetToggleBar';
      bar.innerHTML = `
        <span style="width:42px;height:4px;border-radius:99px;background:#cbd5e1;display:inline-block;"></span>
        <button type="button" class="gfSheetTogglePill">▼ Thu gọn xem bản đồ</button>
      `;
      bar.onclick = (e) => {
        e.stopPropagation();
        isSheetCollapsed = !isSheetCollapsed;
        applyToggleState(sheet);
      };
      sheet.prepend(bar);
    }

    applyToggleState(sheet);
  }

  let _gfRaf = 0;   // gom nhiều thay đổi DOM thành 1 lần chạy / khung hình
  const scheduleSync = () => { if (_gfRaf) return; _gfRaf = requestAnimationFrame(() => { _gfRaf = 0; syncRealMapStage(); }); };
  new MutationObserver(scheduleSync).observe(document.getElementById('ride') || document.body, { childList: true, subtree: true });
  syncRealMapStage();
})();
/* ================= FIX NHẸ BẢNG CHỌN XE (KHÔNG DÙNG OBSERVER / INTERVAL GÂY ĐƠ) ================= */
(function initLightweightRideSheetFix() {
  if (document.getElementById('gnLightRideSheetCss')) return;

  const st = document.createElement('style');
  st.id = 'gnLightRideSheetCss';
  st.textContent = `
    /* 1. Trên Mobile: ghim khung chọn xe sát đáy ngay trên thanh menu dưới cùng (64px) */
    @media (max-width: 768px) {
      .gfQuoteSheet, .gfPinSheet, .grbQuoteSheet, .grbPinSheet, [class*="QuoteSheet"], [class*="PinSheet"] {
        position: fixed !important;
        left: 0 !important;
        right: 0 !important;
        bottom: 64px !important;
        top: auto !important;
        margin: 0 !important;
        max-height: calc(100dvh - 135px) !important;
        overflow-y: auto !important;
        border-radius: 20px 20px 0 0 !important;
        background: #ffffff !important;
        box-shadow: 0 -8px 24px rgba(15, 23, 42, 0.15) !important;
        padding: 10px 16px 14px !important;
        z-index: 45 !important;
        transition: transform 0.28s ease !important;
      }

      /* Trạng thái thu gọn: trượt xuống đáy chừa lại 52px để nhìn rõ bản đồ */
      .gfQuoteSheet.isCollapsed, .gfPinSheet.isCollapsed,
      .grbQuoteSheet.isCollapsed, .grbPinSheet.isCollapsed,
      [class*="QuoteSheet"].isCollapsed, [class*="PinSheet"].isCollapsed {
        transform: translateY(calc(100% - 52px)) !important;
        overflow: hidden !important;
      }
    }

    /* 2. Trên Desktop: giữ nguyên trong khung giữa màn hình, không bao giờ đè lên Header xanh GoNow */
    @media (min-width: 769px) {
      #rideFlow, #rideFlowBox, [id*="rideFlow"] {
        position: relative !important;
        z-index: 5 !important;
      }
      .gfQuoteSheet.isCollapsed > *:not(.gnSheetToggleBar):not(:nth-child(2)),
      .grbQuoteSheet.isCollapsed > *:not(.gnSheetToggleBar):not(:nth-child(2)),
      [class*="QuoteSheet"].isCollapsed > *:not(.gnSheetToggleBar):not(:nth-child(2)) {
        display: none !important;
      }
    }

    /* Nút bật/tắt thu gọn */
    .gnSheetToggleBar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 2px 0 8px;
      cursor: pointer;
      user-select: none;
    }
    .gnSheetTogglePill {
      background: #f1f5f9;
      color: #0f172a;
      border: 1px solid #cbd5e1;
      border-radius: 999px;
      padding: 4px 12px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
  `;
  document.head.appendChild(st);

  // Chỉ chạy đúng 1 lần duy nhất khi người dùng bấm vào màn hình đặt xe (không chạy ngầm liên tục)
  document.addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('.gnSheetToggleBar');
    if (toggleBtn) {
      const sheet = toggleBtn.parentElement;
      if (!sheet) return;
      const collapsed = sheet.classList.toggle('isCollapsed');
      const pill = toggleBtn.querySelector('.gnSheetTogglePill');
      if (pill) pill.textContent = collapsed ? '▲ Mở bảng chọn xe' : '▼ Thu gọn xem bản đồ';
      if (typeof gm !== 'undefined' && gm.map && gm.map.invalidateSize) {
        setTimeout(() => { try { gm.map.invalidateSize(); } catch {} }, 300);
      }
      return;
    }

    // Sau mỗi cú click chọn điểm/xe, đợi 120ms rồi gắn thanh bật/tắt nếu bảng chọn xe vừa hiện ra
    setTimeout(() => {
      const sheet = document.querySelector('.gfQuoteSheet, .gfPinSheet, .grbQuoteSheet, .grbPinSheet, [class*="QuoteSheet"], [class*="PinSheet"]');
      if (!sheet || sheet.dataset.gnToggleReady) return;
      sheet.dataset.gnToggleReady = '1';

      const bar = document.createElement('div');
      bar.className = 'gnSheetToggleBar';
      bar.innerHTML = `
        <span style="width:42px;height:4px;border-radius:99px;background:#cbd5e1;display:inline-block;"></span>
        <button type="button" class="gnSheetTogglePill">▼ Thu gọn xem bản đồ</button>
      `;
      sheet.prepend(bar);
    }, 120);
  });
})();
/* ================= CHỐNG TREO KHI BẤM GỢI Ý & GẮN NÚT THU GỌN BẢNG CHỌN XE ================= */
(function safeRideQuoteEnhance() {
  if (document.getElementById('gnSafeQuoteCss')) return;

  const st = document.createElement('style');
  st.id = 'gnSafeQuoteCss';
  st.textContent = `
    /* Mobile: cố định bảng chọn xe sát ngay trên thanh menu dưới cùng (64px) */
    @media (max-width: 768px) {
      .gfQuoteSheet, .gfPinSheet, .grbQuoteSheet, [class*="QuoteSheet"] {
        position: fixed !important;
        left: 0 !important;
        right: 0 !important;
        bottom: 64px !important;
        top: auto !important;
        margin: 0 !important;
        max-height: calc(100dvh - 135px) !important;
        overflow-y: auto !important;
        border-radius: 20px 20px 0 0 !important;
        background: #ffffff !important;
        box-shadow: 0 -8px 24px rgba(15, 23, 42, 0.15) !important;
        padding: 10px 16px 14px !important;
        z-index: 45 !important;
        transition: transform 0.28s ease !important;
      }
      .gfQuoteSheet.isCollapsed, .gfPinSheet.isCollapsed,
      .grbQuoteSheet.isCollapsed, [class*="QuoteSheet"].isCollapsed {
        transform: translateY(calc(100% - 52px)) !important;
        overflow: hidden !important;
      }
    }

    /* Desktop: giữ nguyên trong khung dưới Header xanh GoNow, không đè Header */
    @media (min-width: 769px) {
      .gfQuoteSheet.isCollapsed > *:not(.gnSheetToggleBar):not(:nth-child(2)),
      .grbQuoteSheet.isCollapsed > *:not(.gnSheetToggleBar):not(:nth-child(2)),
      [class*="QuoteSheet"].isCollapsed > *:not(.gnSheetToggleBar):not(:nth-child(2)) {
        display: none !important;
      }
    }

    .gnSheetToggleBar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 2px 0 8px;
      cursor: pointer;
      user-select: none;
    }
    .gnSheetTogglePill {
      background: #f1f5f9;
      color: #0f172a;
      border: 1px solid #cbd5e1;
      border-radius: 999px;
      padding: 4px 12px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
  `;
  document.head.appendChild(st);

  // Chỉ xử lý đúng 1 lần sau thao tác click của người dùng (không chạy ngầm)
  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('.gnSheetToggleBar');
    if (toggle) {
      const sheet = toggle.parentElement;
      if (!sheet) return;
      const collapsed = sheet.classList.toggle('isCollapsed');
      const pill = toggle.querySelector('.gnSheetTogglePill');
      if (pill) pill.textContent = collapsed ? '▲ Mở bảng chọn xe' : '▼ Thu gọn xem bản đồ';
      return;
    }

    setTimeout(() => {
      const sheet = document.querySelector('.gfQuoteSheet, .gfPinSheet, .grbQuoteSheet, [class*="QuoteSheet"]');
      if (!sheet || sheet.dataset.gnBarDone) return;
      sheet.dataset.gnBarDone = '1';

      const bar = document.createElement('div');
      bar.className = 'gnSheetToggleBar';
      bar.innerHTML = `
        <span style="width:42px;height:4px;border-radius:99px;background:#cbd5e1;display:inline-block;"></span>
        <button type="button" class="gnSheetTogglePill">▼ Thu gọn xem bản đồ</button>
      `;
      sheet.prepend(bar);
    }, 150);
  });
})();