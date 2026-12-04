// [AI] Bản vá giao diện luồng đặt xe Grab: trang chủ/tìm kiếm/ghim/báo giá, xin quyền GPS, ghi chuyến vào đơn hàng hệ thống, popup thành công, các hàm window.rf*.
// Tách từ app.js (dòng 2679–3395). Nạp theo đúng thứ tự trong index.html.
(function fixRideFlowUI() {
  const _$ = (id) => document.getElementById(id);
  const _esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const _fmt = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';
  const _ico = (src, alt = '', cls = '') => `<img src="${src}" alt="${_esc(alt)}"${cls ? ` class="${cls}"` : ''} referrerpolicy="no-referrer">`;

  /* --------------------------------------------------------------------------
     3. ĐẶT XE CHUẨN GRAB: GPS VỊ TRÍ HIỆN TẠI + POP-UP THÔNG BÁO ĐẸP
     -------------------------------------------------------------------------- */
  window.rideFlow = window.rideFlow || {};
  const rf = window.rideFlow;
  rf.step = rf.step || 'home';
  rf.when = rf.when || 'now';
  rf.focus = rf.focus || 'dropoff';
  rf.subTab = rf.subTab || 'recent';
  rf.pay = rf.pay || 'cash';
  rf.query = rf.query || '';
  rf.gpsLoading = false;

  rf.saved = Array.isArray(rf.saved) ? rf.saved : [
    { name: 'Nhà riêng', address: '124 Nguyễn Thị Thập, Quận 7, TP.HCM', lat: 10.7385, lng: 106.7124 },
    { name: 'Công ty / Trường học', address: '227 Nguyễn Văn Cừ, Quận 5, TP.HCM', lat: 10.7629, lng: 106.6822 }
  ];
  rf.recents = Array.isArray(rf.recents) ? rf.recents : [
    { name: 'Crescent Mall', address: '101 Tôn Dật Tiên, Tân Phú, Quận 7', lat: 10.7289, lng: 106.7191 },
    { name: 'Chợ Bến Thành', address: 'Lê Lợi, Phường Bến Thành, Quận 1', lat: 10.7725, lng: 106.6980 },
    { name: 'Sân bay Tân Sơn Nhất', address: 'Trường Sơn, Phường 2, Tân Bình', lat: 10.8185, lng: 106.6588 },
    { name: 'Landmark 81', address: '720A Điện Biên Phủ, Bình Thạnh', lat: 10.7950, lng: 106.7218 }
  ];

  const CENTER = (typeof DEFAULT_CENTER !== 'undefined' && Array.isArray(DEFAULT_CENTER)) ? DEFAULT_CENTER : [10.7769, 106.7009];

  window.renderRideFlow = function () {
    const rideSec = _$('ride');
    if (rideSec) rideSec.hidden = false;
    const box = _$('rideFlowBox');
    if (!box) return;

    const step = rf.step || 'home';
    box.classList.toggle('isMap', step === 'pin' || step === 'quote');

    if (step === 'home') return _renderHome(box);
    if (step === 'search') return _renderSearch(box);
    if (step === 'pin') return _renderPin(box);
    if (step === 'quote') return _renderQuote(box);
  };

  /* BƯỚC 1: MÀN HÌNH CHÍNH DI CHUYỂN CHUẨN GRAB */
  function _renderHome(box) {
    const list = rf.saved.concat(rf.recents).slice(0, 5);
    const curPkName = rf.pickup ? rf.pickup.name : 'Chưa xác định vị trí đón';
    const homeGuard = (window.gnRideGuard && typeof window.gnRideGuard.getBannerCheck === 'function')
      ? window.gnRideGuard.getBannerCheck('home', rf)
      : null;
    const homeBannerHtml = (homeGuard && !homeGuard.ok && window.gnRideGuard.renderBannerHtml)
      ? window.gnRideGuard.renderBannerHtml(homeGuard)
      : '';

    box.innerHTML = `
      <div class="grbWrap">
        <div class="grbHero">
          <div class="grbHeroTop">
            <button class="grbIconBtn" type="button" onclick="goFoodTab()" title="Quay lại">←</button>
            <div class="grbGpsPill" onclick="rfRequestCurrentGPS(true)">
              ${_ico('images/icons/gps.png', 'GPS', 'grbGpsPillIco' + (rf.gpsLoading ? ' is-spin' : ''))}
              <span class="grbGpsText">${rf.gpsLoading ? 'Đang định vị GPS...' : _esc(curPkName)}</span>
              <span class="grbGpsAction">${rf.gpsLoading ? 'Đang dò' : 'Định vị'}</span>
            </div>
          </div>

          <div class="grbHeroText">
            <h1 class="grbHeroTitle">Di chuyển cùng GoNow</h1>
            <p class="grbHeroSub">Đón tận nơi • Giá cước minh bạch • Tài xế 5 sao</p>
          </div>

          <!-- Thanh tìm kiếm nổi chuẩn Grab -->
          <div class="grbSearchCard">
            <div class="grbSearchMain" onclick="rfOpenSearch(false)">
              <span class="grbPinRed"></span>
              <span class="grbSearchPlaceholder">${rf.dropoff ? _esc(rf.dropoff.name) : 'Bạn muốn đến đâu hôm nay?'}</span>
              <button class="grbTimeChip" type="button" onclick="event.stopPropagation(); rfOpenSearch(true)">
                🕒 ${rf.when === 'later' && rf.schedTime ? _esc(rf.schedTime) : 'Bây giờ'} ▾
              </button>
            </div>
            <div class="grbSavedChips">
              ${rf.saved.map((s, idx) => `
                <button type="button" class="grbChipItem" onclick="rfPickQuick(${idx})">
                  ${_ico(idx === 0 ? 'images/icons/home_pin.png' : 'images/icons/work_pin.png', s.name, 'grbChipIcon')} ${_esc(s.name)}
                </button>
              `).join('')}
              <button type="button" class="grbChipItem grbChipGps" onclick="rfRequestCurrentGPS(true)">
                ${_ico('images/icons/gps.png', 'GPS', 'grbChipIcon')} Vị trí của tôi
              </button>
            </div>
          </div>
        </div>

        <div class="grbBody">
          ${homeBannerHtml}
          <!-- Thẻ dịch vụ nổi bật -->
          <div class="grbServiceGrid">
            <div class="grbSvcCard" onclick="rfOpenSearch(false)">
              <div class="grbSvcIconBox" style="background:#ebf3ff;color:#0052cc;border:1px solid #dbeafe;">${_ico('images/quick/2.png?v=2', 'GoBike')}</div>
              <div class="grbSvcMeta">
                <div class="grbSvcCardTitle">GoBike</div>
                <div class="grbSvcCardSub">Nhanh & Tiết kiệm</div>
              </div>
            </div>
            <div class="grbSvcCard" onclick="rfOpenSearch(false)">
              <div class="grbSvcIconBox" style="background:#ebf3ff;color:#0052cc;border:1px solid #dbeafe;">${_ico('images/quick/3.png?v=2', 'GoCar 4-7 chỗ')}</div>
              <div class="grbSvcMeta">
                <div class="grbSvcCardTitle">GoCar 4-7 chỗ</div>
                <div class="grbSvcCardSub">Thoải mái, mát lạnh</div>
              </div>
            </div>
            <div class="grbSvcCard" onclick="rfOpenSearch(true)">
              <div class="grbSvcIconBox" style="background:#ebf3ff;color:#0052cc;border:1px solid #dbeafe;">${_ico('images/icons/schedule.png', 'Đặt lịch trước')}</div>
              <div class="grbSvcMeta">
                <div class="grbSvcCardTitle">Đặt lịch trước</div>
                <div class="grbSvcCardSub">Chủ động giờ đón</div>
              </div>
            </div>
          </div>

          <div class="grbSecTitle">Điểm đến phổ biến & gần đây</div>
          <div class="grbPlaceList">
            ${list.map((p, i) => `
              <div class="grbPlaceRow" onclick="rfPickQuick(${i})">
                <div class="grbPlaceIcon">${_ico('images/quick/6.png?v=2', 'Địa điểm')}</div>
                <div class="grbPlaceInfo">
                  <div class="grbPlaceName">${_esc(p.name)}</div>
                  <div class="grbPlaceAddr">${_esc(p.address)}</div>
                </div>
                <span class="grbArrow">›</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
    if (window.gnRideGuard && typeof window.gnRideGuard.bindLiveTimers === 'function') {
      window.gnRideGuard.bindLiveTimers();
    }
  }

  /* BƯỚC 2: NHẬP ĐIỂM ĐÓN / ĐIỂM ĐẾN + NÚT XÁC ĐỊNH VỊ TRÍ HIỆN TẠI */
  function _renderSearch(box) {
    const pkVal = rf.pickup ? (rf.pickup.name || '') : '';
    const dfVal = rf.dropoff ? (rf.dropoff.name || '') : '';
    const gpsSubText = rf.gpsLoading
      ? 'Đang lấy tọa độ và địa chỉ chính xác từ thiết bị...'
      : (rf.pickup && rf.pickup.isGps && rf.pickup.address
          ? `Đã định vị: ${rf.pickup.address}`
          : 'Tự động định vị GPS làm điểm đón chính xác');

    box.innerHTML = `
      <div class="grbSearchShell">
        <div class="grbSrchHeader">
          <div class="grbSrchTopRow">
            <button class="grbBackBtn" type="button" onclick="rfStepBack()" title="Quay lại">←</button>
            <span class="grbSrchHeading">Chọn lộ trình</span>
            <div class="grbModeSeg">
              <button type="button" class="grbSegBtn ${rf.when === 'now' ? 'active' : ''}" onclick="rfSetWhen('now')">Bây giờ</button>
              <button type="button" class="grbSegBtn ${rf.when === 'later' ? 'active' : ''}" onclick="rfSetWhen('later')">Đặt trước</button>
            </div>
          </div>

          ${rf.when === 'later' ? `
            <div class="grbSchedCard">
              <div class="grbSchedBar">
                <span>🕒 Giờ đón dự kiến:</span>
                <input id="gfSchedInput" type="text" class="grbSchedIn" value="${_esc(rf.schedTime || '15:30 Hôm nay')}" onchange="rideFlow.schedTime=this.value">
              </div>
              <div class="grbSchedPresets">
                <button type="button" class="grbSchedPresetBtn" onclick="rfSetSchedPreset('30m')">+30 phút</button>
                <button type="button" class="grbSchedPresetBtn" onclick="rfSetSchedPreset('60m')">+1 giờ</button>
                <button type="button" class="grbSchedPresetBtn" onclick="rfSetSchedPreset('tmr8')">08:00 Ngày mai</button>
              </div>
            </div>
          ` : ''}

          <div class="grbRouteBox">
            <div class="grbRouteLine">
              <span class="grbDotBlue"></span>
              <span class="grbLineDash"></span>
              <span class="grbDotRed"></span>
            </div>
            <div class="grbRouteInputs">
              <div id="gfRowPickup" class="grbInputWrap ${rf.focus === 'pickup' ? 'isFocus' : ''}">
                <input id="gfInputPickup" class="grbInput" type="text" autocomplete="off" value="${_esc(pkVal)}" placeholder="Nhập điểm đón của bạn..." onfocus="rfFocusInput('pickup')" oninput="rfOnType('pickup', this.value)">
                <button type="button" class="grbGpsIconBtn" title="Dùng vị trí hiện tại (GPS)" onclick="rfRequestCurrentGPS(false)">
                  ${_ico('images/icons/gps.png', 'GPS')}
                </button>
                <button id="gfClrPickup" type="button" class="grbClrBtn" style="display:${pkVal ? 'inline-grid' : 'none'}" onclick="rfClearPt('pickup')" title="Xóa điểm đón">✕</button>
              </div>
              <div class="grbInputSep"></div>
              <div id="gfRowDropoff" class="grbInputWrap ${rf.focus === 'dropoff' ? 'isFocus' : ''}">
                <input id="gfInputDropoff" class="grbInput" type="text" autocomplete="off" value="${_esc(dfVal)}" placeholder="Bạn muốn đến đâu?" onfocus="rfFocusInput('dropoff')" oninput="rfOnType('dropoff', this.value)">
                <button id="gfClrDropoff" type="button" class="grbClrBtn" style="display:${dfVal ? 'inline-grid' : 'none'}" onclick="rfClearPt('dropoff')" title="Xóa điểm đến">✕</button>
              </div>
            </div>
            <button type="button" class="grbSwapBtn" title="Đổi điểm đón & điểm đến" onclick="rfSwapPts()">⇅</button>
          </div>

          <div class="grbCurrentLocBanner" onclick="rfRequestCurrentGPS(false)">
            <div class="grbLocRadar ${rf.gpsLoading ? 'is-loading' : ''}">${_ico('images/icons/gps.png', 'Định vị GPS')}</div>
            <div class="grbLocText">
              <div class="grbLocTitle">${rf.gpsLoading ? 'Đang dò tín hiệu GPS...' : 'Sử dụng vị trí hiện tại'}</div>
              <div class="grbLocSub">${_esc(gpsSubText)}</div>
            </div>
            <span class="grbLocAction">${rf.gpsLoading ? 'Đang dò...' : 'Định vị ›'}</span>
          </div>

          <div class="grbTabs">
            <button type="button" class="grbTab ${rf.subTab === 'recent' ? 'active' : ''}" onclick="rideFlow.subTab='recent'; renderRideFlow()">Gần đây</button>
            <button type="button" class="grbTab ${rf.subTab === 'saved' ? 'active' : ''}" onclick="rideFlow.subTab='saved'; renderRideFlow()">Đã lưu</button>
          </div>
        </div>

        <div class="grbSugScroll">
          <div id="gfSugListContainer" class="grbSugList"></div>
        </div>

        <div class="grbFloatBar">
          <button type="button" class="grbMapBtn" onclick="rfOpenPin()">${_ico('images/quick/6.png?v=2', 'Bản đồ')} Chọn điểm trên bản đồ</button>
        </div>
      </div>
    `;

    _updateSuggestionList();

    setTimeout(() => {
      const targetInp = rf.focus === 'pickup' ? _$('gfInputPickup') : _$('gfInputDropoff');
      if (targetInp) {
        targetInp.focus();
        const len = targetInp.value.length;
        try { targetInp.setSelectionRange(len, len); } catch {}
      }
    }, 10);
  }

  function _updateSuggestionList() {
    const container = _$('gfSugListContainer');
    if (!container) return;

    const pool = rf.subTab === 'saved' ? rf.saved : rf.recents;
    const q = (rf.query || '').trim().toLowerCase();
    const filtered = q ? pool.filter(x => (x.name + ' ' + x.address).toLowerCase().includes(q)) : pool;
    const origin = rf.pickup && rf.pickup.lat != null ? rf.pickup : { lat: CENTER[0], lng: CENTER[1] };

    let customHtml = '';
    if (q.length >= 2) {
      customHtml = `
        <div class="grbPlaceRow" style="background:#ebf3ff;" onclick="rfUseTypedAddress()">
          <div class="grbPlaceIcon" style="background:#0052cc;border-color:#0052cc;color:#fff;">✓</div>
          <div class="grbPlaceInfo">
            <div class="grbPlaceName">Chọn địa chỉ: "${_esc(rf.query.trim())}"</div>
            <div class="grbPlaceAddr">Sử dụng địa chỉ bạn vừa nhập</div>
          </div>
          <span class="grbArrow">›</span>
        </div>
      `;
    }

    container.innerHTML = customHtml + (filtered.length ? filtered.map((p) => {
      const realIdx = pool.indexOf(p);
      const km = p.lat != null ? _calcKm(origin, p) : null;
      return `
        <div class="grbPlaceRow" onclick="rfSelectSug(${realIdx})">
          <div class="grbPlaceIcon">${_ico('images/quick/6.png?v=2', 'Địa điểm')}</div>
          <div class="grbPlaceInfo">
            <div class="grbPlaceName">${_esc(p.name)}</div>
            <div class="grbPlaceAddr">${_esc(p.address)}</div>
          </div>
          ${km !== null ? `<span class="grbPlaceDist">${km.toFixed(1)} km</span>` : '<span class="grbArrow">›</span>'}
        </div>
      `;
    }).join('') : (!customHtml ? `<div class="grbEmpty">Nhập tên đường, địa điểm hoặc bấm "Chọn điểm trên bản đồ" bên dưới.</div>` : ''));
  }

  let _pinMapCtx = null;
  let _pinGeoSeq = 0;

  async function _reverseGeocode(lat, lng) {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=vi`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.display_name) {
          const parts = data.display_name.split(',').map(s => s.trim()).filter(Boolean);
          return {
            name: parts.slice(0, 2).join(', ') || 'Vị trí đã ghim',
            address: parts.slice(0, 4).join(', ')
          };
        }
      }
    } catch {}
    return {
      name: 'Vị trí đã ghim trên bản đồ',
      address: `Tọa độ: ${lat.toFixed(5)}, ${lng.toFixed(5)}`
    };
  }

  /* BƯỚC 3: GHIM BẢN ĐỒ */
  function _renderPin(box) {
    const isPk = rf.pinTarget === 'pickup';
    const pt = rf.pinPoint || { lat: CENTER[0], lng: CENTER[1], name: 'Vị trí đã ghim', address: 'Chạm hoặc kéo ghim trên bản đồ' };
    box.innerHTML = `
      <div class="grbMapTopBar">
        <button type="button" class="grbCircleBtn" title="Quay lại" onclick="rfStepBack()">←</button>
        <div class="grbMapPill" onclick="rideFlow.step='search'; renderRideFlow()">
          <span class="${isPk ? 'grbDotBlue' : 'grbDotRed'}"></span>
          <span class="grbEllipsis">${isPk ? 'Ghim điểm đón' : 'Ghim điểm đến'}</span>
        </div>
        <button type="button" class="grbCircleBtn" title="Tìm kiếm địa chỉ" onclick="rideFlow.step='search'; renderRideFlow()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
        </button>
      </div>

      <div class="grbMapHintPill">Chạm bản đồ hoặc kéo ghim để chọn vị trí</div>
      <button type="button" id="gfPinGpsFab" class="grbMapGpsFab ${rf.gpsLoading ? 'is-loading' : ''}" title="Định vị vị trí hiện tại" onclick="rfRequestCurrentGPS(false)">
        ${_ico('images/icons/gps.png', 'GPS')}
      </button>

      <div class="grbMapArea" id="gfPinMapHost"></div>

      <div class="grbBottomSheet">
        <div class="grbHandle"></div>
        <div class="grbSheetTitle">${isPk ? 'Xác nhận điểm đón' : 'Xác nhận điểm đến'}</div>
        <div class="grbPinSummary">
          <span class="${isPk ? 'grbDotBlue' : 'grbDotRed'}"></span>
          <div class="grbPlaceInfo">
            <div class="grbPlaceName" id="gfPinName">${_esc(pt.name)}</div>
            <div class="grbPlaceAddr" id="gfPinAddr">${_esc(pt.address)}</div>
          </div>
          <button type="button" class="grbPinEditBtn" onclick="rideFlow.step='search'; renderRideFlow()">Tìm lại</button>
        </div>
        <button type="button" class="grbPrimaryBtn" onclick="rfConfirmPin()">${isPk ? 'Xác nhận điểm đón này' : 'Xác nhận điểm đến này'}</button>
      </div>
    `;
    _mountMap('gfPinMapHost', pt, async (lat, lng) => {
      const seq = ++_pinGeoSeq;
      rf.pinPoint = { name: 'Đang xác định địa chỉ...', address: `Tọa độ: ${lat.toFixed(5)}, ${lng.toFixed(5)}`, lat, lng };
      if (_$('gfPinName')) _$('gfPinName').textContent = rf.pinPoint.name;
      if (_$('gfPinAddr')) _$('gfPinAddr').textContent = rf.pinPoint.address;

      const resolved = await _reverseGeocode(lat, lng);
      if (seq !== _pinGeoSeq || rf.step !== 'pin') return;
      rf.pinPoint = { name: resolved.name, address: resolved.address, lat, lng };
      if (_$('gfPinName')) _$('gfPinName').textContent = resolved.name;
      if (_$('gfPinAddr')) _$('gfPinAddr').textContent = resolved.address;
    });
  }

  /* BƯỚC 4: CHỌN LOẠI XE & ĐẶT CHUYẾN */
  function _renderQuote(box) {
    if (!rf.pickup) rf.pickup = { name: 'Vị trí hiện tại của bạn', address: 'TP. Hồ Chí Minh', lat: CENTER[0], lng: CENTER[1] };
    if (!rf.dropoff) { rf.step = 'search'; return renderRideFlow(); }

    const km = _calcKm(rf.pickup, rf.dropoff);
    const svcs = (typeof SVC !== 'undefined' && Array.isArray(SVC) && SVC.length) ? SVC : [
      { id: 'bike', name: 'GoBike', desc: 'Xe máy nhanh gọn, len lỏi tốt', base: 12000, perKm: 4500, eta: '3 phút' },
      { id: 'car4', name: 'GoCar 4 chỗ', desc: 'Ô tô máy lạnh êm ái', base: 25000, perKm: 9500, eta: '5 phút' },
      { id: 'car7', name: 'GoCar 7 chỗ', desc: 'Rộng rãi cho nhóm & hành lý', base: 32000, perKm: 11500, eta: '6 phút' }
    ];
    if (!rf.svcId) rf.svcId = svcs[0].id;
    const cur = svcs.find(s => s.id === rf.svcId) || svcs[0];
    const fareOf = (s) => Math.round(((s.base || 15000) + km * (s.perKm || 5000)) / 1000) * 1000;
    const guardCheckRes = (window.gnRideGuard && typeof window.gnRideGuard.getBannerCheck === 'function')
      ? window.gnRideGuard.getBannerCheck('quote', rf)
      : { ok: !window.rfRideCheck(rf.pickup, rf.dropoff), code: 'INVALID_ROUTE', message: window.rfRideCheck(rf.pickup, rf.dropoff), actionType: 'reselect' };
    const guardBannerHtml = (!guardCheckRes.ok && window.gnRideGuard && window.gnRideGuard.renderBannerHtml)
      ? window.gnRideGuard.renderBannerHtml(guardCheckRes)
      : (!guardCheckRes.ok ? `<div class="gnGuardBanner is-danger">⚠️ ${_esc(guardCheckRes.message)}</div>` : '');

    let primaryCtaHtml = `
      <button type="button" class="grbPrimaryBtn" onclick="rfBookNow(${fareOf(cur)}, '${_esc(cur.name)}')">
        Đặt ${cur.name} • ${fareOf(cur).toLocaleString('vi-VN')}đ
      </button>`;
    if (!guardCheckRes.ok) {
      if (guardCheckRes.actionType === 'orders') {
        primaryCtaHtml = `<button type="button" class="grbPrimaryBtn" onclick="gnRideGuard.openActiveOrders()">Xem / Hủy chuyến hiện tại</button>`;
      } else if (guardCheckRes.actionType === 'reselect') {
        primaryCtaHtml = `<button type="button" class="grbPrimaryBtn" onclick="rideFlow.step='search'; rideFlow.focus='dropoff'; renderRideFlow()">Chọn lại lộ trình</button>`;
      } else {
        primaryCtaHtml = `<button type="button" class="grbPrimaryBtn is-disabled" disabled>${guardCheckRes.code === 'LOCKED' ? 'Tạm khóa đặt xe chống spam' : 'Vui lòng đợi hết thời gian chờ'}</button>`;
      }
    }

    box.innerHTML = `
      <div class="grbMapTopBar">
        <button type="button" class="grbCircleBtn" onclick="rfStepBack()">←</button>
        <div class="grbRouteSummaryPill" onclick="rideFlow.step='search'; renderRideFlow()">
          <span class="grbDotBlue"></span>
          <span class="grbEllipsis">${_esc(rf.pickup.name)}</span>
          <span style="color:#9ca3af;">→</span>
          <span class="grbDotRed"></span>
          <span class="grbEllipsis">${_esc(rf.dropoff.name)}</span>
        </div>
      </div>

      <div class="grbMapArea grbMapQuote" id="gfQuoteMapHost"></div>

      <div class="grbBottomSheet">
        <div class="grbHandle"></div>
        <div class="grbQuoteTopInfo">
          <span>Lộ trình dự kiến: <b>${km.toFixed(1)} km</b> (~${Math.max(4, Math.round(km * 3))} phút)</span>
          <span class="grbTimeBadge">${rf.when === 'later' ? '🕒 ' + _esc(rf.schedTime || 'Đặt trước') : '⚡ Đón ngay'}</span>
        </div>

        ${guardBannerHtml}

        <div class="grbVehicleList">
          ${svcs.map(s => {
            const active = s.id === cur.id;
            const fare = fareOf(s);
            const vehImg = String(s.id).includes('bike') ? 'images/quick/2.png?v=2' : (String(s.id).includes('7') ? 'images/quick/4.png?v=2' : 'images/quick/3.png?v=2');
            return `
              <div class="grbVehCard ${active ? 'active' : ''}" onclick="rideFlow.svcId='${s.id}'; renderRideFlow()">
                <div class="grbVehIcon">${_ico(vehImg, s.name)}</div>
                <div class="grbVehBody">
                  <div class="grbVehName">${_esc(s.name)} <span class="grbVehEta">• ${s.eta || '4 phút'}</span></div>
                  <div class="grbVehDesc">${_esc(s.desc || '')}</div>
                </div>
                <div class="grbVehPrice">${fare.toLocaleString('vi-VN')}đ</div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="grbPayStrip">
          <select class="grbSelect" onchange="rideFlow.pay=this.value">
            <option value="cash" ${rf.pay === 'cash' ? 'selected' : ''}>💵 Tiền mặt</option>
            <option value="wallet" ${rf.pay === 'wallet' ? 'selected' : ''}>💳 Ví GoPay</option>
            <option value="card" ${rf.pay === 'card' ? 'selected' : ''}>🏦 Thẻ ngân hàng</option>
          </select>
          <input class="grbPromoInput" type="text" value="${_esc(rf.promo || '')}" placeholder="Mã khuyến mãi (RIDE15)..." onchange="rideFlow.promo=this.value">
        </div>

        ${primaryCtaHtml}
      </div>
    `;
    _mountMap('gfQuoteMapHost', rf.dropoff, null, rf.pickup);
    if (window.gnRideGuard && typeof window.gnRideGuard.bindLiveTimers === 'function') {
      window.gnRideGuard.bindLiveTimers();
    }
  }

  /* --------------------------------------------------------------------------
     HÀM XÁC ĐỊNH VỊ TRÍ HIỆN TẠI (GPS) + HỘP THOẠI YÊU CẦU BẬT ĐỊNH VỊ
     -------------------------------------------------------------------------- */
  window.rfRequestCurrentGPS = function (stayOnHome) {
    if (rf.gpsLoading) return;
    if (!('geolocation' in navigator)) {
      _showGpsPermissionModal('Thiết bị hoặc trình duyệt của bạn không hỗ trợ định vị GPS.');
      return;
    }

    rf.gpsLoading = true;
    const fab = _$('gfPinGpsFab');
    if (rf.step === 'pin' && fab) {
      fab.classList.add('is-loading');
    } else {
      renderRideFlow();
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const geo = await _reverseGeocode(lat, lng);
        const placeName = geo.name || 'Vị trí hiện tại của bạn';
        const placeAddr = geo.address || `Tọa độ GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        const loc = { name: placeName, address: placeAddr, lat, lng, isGps: true };

        rf.gpsLoading = false;
        const curFab = _$('gfPinGpsFab');
        if (curFab) curFab.classList.remove('is-loading');

        if (rf.step === 'pin') {
          ++_pinGeoSeq;
          rf.pinPoint = { ...loc };
          if (rf.pinTarget === 'pickup' || !rf.pickup) {
            rf.pickup = { ...loc };
          }
          if (_pinMapCtx && _pinMapCtx.map && _pinMapCtx.marker) {
            try {
              _pinMapCtx.marker.setLatLng([lat, lng]);
              _pinMapCtx.map.flyTo([lat, lng], 17, { duration: 0.55 });
            } catch {}
            if (_$('gfPinName')) _$('gfPinName').textContent = placeName;
            if (_$('gfPinAddr')) _$('gfPinAddr').textContent = placeAddr;
          } else {
            renderRideFlow();
          }
          _showMiniToast(`📍 Đã định vị: ${placeName}`);
          return;
        }

        rf.pickup = { ...loc };
        rf.pinPoint = { ...loc };

        if (!stayOnHome && rf.step === 'search' && !rf.dropoff) {
          rf.focus = 'dropoff';
        }
        renderRideFlow();
        _showMiniToast(`📍 Đã xác định vị trí: ${placeName}`);
      },
      (err) => {
        rf.gpsLoading = false;
        const curFab = _$('gfPinGpsFab');
        if (rf.step === 'pin' && curFab) {
          curFab.classList.remove('is-loading');
        } else {
          renderRideFlow();
        }
        let reason = 'Vui lòng bật Dịch vụ vị trí (GPS) trên điện thoại/trình duyệt và chọn "Cho phép" để ứng dụng xác định điểm đón của bạn.';
        if (err && err.code === 1) {
          reason = 'Bạn đang tắt quyền truy cập vị trí. Hãy mở Cài đặt vị trí trên điện thoại hoặc biểu tượng ổ khóa trên thanh địa chỉ trình duyệt và bật Vị trí (Location).';
        }
        _showGpsPermissionModal(reason);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  function _showGpsPermissionModal(message) {
    let modal = _$('grbGpsModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'grbGpsModal';
      document.body.appendChild(modal);
    }
    modal.className = 'grbModalOverlay';
    modal.innerHTML = `
      <div class="grbModalCard">
        <div class="grbModalIconWarn">${_ico('images/icons/gps.png', 'GPS')}</div>
        <h3 class="grbModalTitle">Bật định vị vị trí (GPS)</h3>
        <p class="grbModalDesc">${_esc(message)}</p>
        <div class="grbModalBtns">
          <button type="button" class="grbModalBtnSec" onclick="document.getElementById('grbGpsModal').remove()">Để sau</button>
          <button type="button" class="grbModalBtnPri" onclick="document.getElementById('grbGpsModal').remove(); rfRequestCurrentGPS(false)">Thử định vị lại</button>
        </div>
      </div>
    `;
  }

  /* --------------------------------------------------------------------------
     POP-UP THÔNG BÁO ĐẶT XE THÀNH CÔNG ĐẸP (THAY THẾ ALERT TRÌNH DUYỆT)
     -------------------------------------------------------------------------- */
  // Hàm đẩy chuyến xe vào kho dữ liệu chung (cho cả Admin và Trang Hoạt động)
  function pushRideToSystemOrders(rideOrder) {
    // 1. Lưu vào mảng đơn hàng toàn cục của web (nếu có)
    if (typeof orders !== 'undefined' && Array.isArray(orders)) {
      orders.unshift(rideOrder);
    } else if (Array.isArray(window.orders)) {
      window.orders.unshift(rideOrder);
    }

    // 2. Đồng bộ vào localStorage để trang Admin & trang Hoạt động đọc được ngay
    const possibleKeys = ['gonow_orders', 'orders', 'ORDERS', 'gn_orders'];
    let savedToExisting = false;
    possibleKeys.forEach((k) => {
      try {
        const raw = localStorage.getItem(k);
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) {
            arr.unshift(rideOrder);
            localStorage.setItem(k, JSON.stringify(arr));
            savedToExisting = true;
          }
        }
      } catch {}
    });

    if (!savedToExisting) {
      try {
        const fallback = JSON.parse(localStorage.getItem('gonow_orders') || '[]');
        fallback.unshift(rideOrder);
        localStorage.setItem('gonow_orders', JSON.stringify(fallback));
      } catch {}
    }

    // 3. Gọi các hàm render lại danh sách đơn hàng / hoạt động có sẵn của dự án
    if (typeof saveOrders === 'function') { try { saveOrders(); } catch {} }
    if (typeof renderOrders === 'function') { try { renderOrders(); } catch {} }
    if (typeof renderAdmin === 'function') { try { renderAdmin(); } catch {} }
  }

  // Ghi đè hàm đặt xe: Vừa hiện Pop-up đẹp, vừa gửi đơn qua Admin & Trang Hoạt động
  window.rfBookNow = function (fare, svcName) {
    // Tự động hiển thị thẻ theo dõi chuyến xe trong tab Đơn hàng / Hoạt động
  function injectRideTrackerInOrders() {
    const ordersSec = document.getElementById('orders');
    if (!ordersSec) return;

    let trackerWrap = document.getElementById('gnRideActivityList');
    if (!trackerWrap) {
      trackerWrap = document.createElement('div');
      trackerWrap.id = 'gnRideActivityList';
      trackerWrap.style.cssText = 'display:flex;flex-direction:column;gap:12px;margin-bottom:18px;';
      ordersSec.insertBefore(trackerWrap, ordersSec.firstChild.nextSibling || ordersSec.firstChild);
    }

    let allOrders = [];
    ['gonow_orders', 'orders', 'ORDERS', 'gn_orders'].forEach((k) => {
      try {
        const arr = JSON.parse(localStorage.getItem(k) || '[]');
        if (Array.isArray(arr)) allOrders = allOrders.concat(arr);
      } catch {}
    });

    // Lọc các chuyến xe (loại bỏ trùng lặp theo id)
    const seen = new Set();
    const rides = allOrders.filter(o => {
      if (!o || o.type !== 'ride' || seen.has(o.id)) return false;
      seen.add(o.id);
      return true;
    });

    if (!rides.length) {
      trackerWrap.innerHTML = '';
      return;
    }

    trackerWrap.innerHTML = `
      <div style="font-size:16px;font-weight:800;color:#0f172a;margin-top:6px;display:flex;align-items:center;gap:8px;">
        <img src="images/quick/3.png?v=2" alt="Chuyến xe" referrerpolicy="no-referrer" style="width:24px;height:24px;object-fit:contain;">
        <span>Chuyến xe của bạn</span>
      </div>
      ${rides.map(r => {
        const isApproved = r.status === 'approved' || r.status === 'delivering' || r.status === 'accepted';
        const isDone = r.status === 'done' || r.status === 'completed';
        const badgeBg = isDone ? '#dcfce7' : (isApproved ? '#e0f2fe' : '#fef3c7');
        const badgeColor = isDone ? '#15803d' : (isApproved ? '#0369a1' : '#b45309');
        const statusLabel = isDone ? 'Hoàn thành chuyến đi' : (isApproved ? 'Tài xế đang di chuyển tới điểm đón' : '⏳ Chờ Admin duyệt chuyến');
        const pct = isDone ? 100 : (isApproved ? 65 : 20);
        const svcTxt = String(r.service || '').toLowerCase();
        const rIco = svcTxt.includes('7') ? 'images/quick/4.png?v=2' : (svcTxt.includes('car') || svcTxt.includes('ô tô') ? 'images/quick/3.png?v=2' : (svcTxt.includes('express') || svcTxt.includes('giao') ? 'images/quick/express.png?v=2' : 'images/quick/2.png?v=2'));

        return `
          <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:16px;box-shadow:0 4px 14px rgba(0,0,0,0.04);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">
              <span style="font-weight:800;font-size:14.5px;color:#0f172a;display:inline-flex;align-items:center;gap:7px;">
                <img src="${rIco}" alt="" referrerpolicy="no-referrer" style="width:22px;height:22px;object-fit:contain;">
                <span>${_esc(r.service || 'Chuyến xe')} • #${_esc(r.id)}</span>
              </span>
              <span style="background:${badgeBg};color:${badgeColor};font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;">${statusLabel}</span>
            </div>
            <div style="font-size:13px;color:#475569;display:flex;flex-direction:column;gap:5px;margin-bottom:12px;">
              <div>🔵 <b>Đón:</b> ${_esc(r.from)}</div>
              <div>🔴 <b>Đến:</b> ${_esc(r.to)}</div>
            </div>
            <!-- Thanh tiến trình theo dõi tài xế -->
            <div style="background:#f1f5f9;height:8px;border-radius:999px;overflow:hidden;margin-bottom:8px;">
              <div style="width:${pct}%;height:100%;background:#0052cc;transition:width 0.4s ease;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:#64748b;">
              <span>${isApproved ? '👨‍✈️ Tài xế: Nguyễn Văn A (59-X1 889.24)' : 'Đang chờ Admin xác nhận điều phối'}</span>
              <strong style="color:#0052cc;font-size:14.5px;">${Number(r.total || 0).toLocaleString('vi-VN')}đ</strong>
            </div>
          </div>
        `;
      }).join('')}
    `;
  }

  // Cập nhật danh sách theo dõi mỗi khi bấm vào tab Đơn hàng / Hoạt động
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-tab="orders"]')) {
      setTimeout(injectRideTrackerInOrders, 40);
    }
  });
    const rf = window.rideFlow || {};
    const pk = rf.pickup || { name: 'Vị trí hiện tại của bạn', address: 'TP. Hồ Chí Minh', lat: 10.7769, lng: 106.7009 };
    const df = rf.dropoff || { name: 'Điểm đến đã chọn', address: 'TP. Hồ Chí Minh', lat: 10.7820, lng: 106.7050 };
    const code = 'GN-' + Math.floor(100000 + Math.random() * 900000);
    const amount = Number(fare || 0);

    // Tạo object đơn hàng chuẩn cấu trúc để Admin & trang Hoạt động nhận diện
    const newRideOrder = {
      id: code,
      type: 'ride',
      service: svcName,
      title: `${svcName}: ${pk.name} → ${df.name}`,
      from: pk.name,
      to: df.name,
      pickup: pk,
      dropoff: df,
      total: amount,
      price: amount,
      pay: rf.pay || 'cash',
      status: 'pending', // Trạng thái chờ Admin duyệt
      statusText: 'Chờ Admin duyệt & tìm tài xế',
      driver: {
        name: 'Đang điều phối tài xế...',
        plate: '59-X1 889.24',
        phone: '0909 123 456',
        progress: 10
      },
      createdAt: new Date().toLocaleString('vi-VN'),
      timestamp: Date.now()
    };

    pushRideToSystemOrders(newRideOrder);

    window.showRideSuccessModal({
      svcName: svcName,
      fareText: amount.toLocaleString('vi-VN') + 'đ',
      pickup: pk.name,
      dropoff: df.name,
      code: code
    });
  };

  window.rfCloseSuccessModal = function () {
    const modal = _$('grbSuccessModal');
    if (modal) modal.remove();
    rf.step = 'home';
    renderRideFlow();
  };

  function _showMiniToast(text) {
    let t = _$('grbMiniToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'grbMiniToast';
      document.body.appendChild(t);
    }
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 3200);
  }

  function _calcKm(a, b) {
    if (!a || !b || a.lat == null || b.lat == null) return 3.5;
    const R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLng = (b.lng - a.lng) * Math.PI / 180;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)) * 1.25;
  }
  // Điểm đón và điểm đến trùng nhau (cùng tên/địa chỉ hoặc cách nhau dưới ~50 m)
  window.GN_MIN_RIDE_KM = window.GN_MIN_RIDE_KM || 1;   // quãng đường tối thiểu để được đặt xe (km), chỉnh ở đây
  function _sameSpot(a, b) {
    if (!a || !b) return false;
    const n = x => String(x || '').trim().toLowerCase();
    if (n(a.name) && n(a.name) === n(b.name) && n(a.address) === n(b.address)) return true;
    if (a.lat == null || b.lat == null) return false;
    return Math.abs(a.lat - b.lat) < 0.0005 && Math.abs(a.lng - b.lng) < 0.0005;
  }
  window.rfRideCheck = function (pk, df) {   // trả về lời nhắc lỗi hoặc '' nếu hợp lệ (dùng chung khi bấm Đặt)
    if (window.gnRideGuard && typeof window.gnRideGuard.checkRoute === 'function') {
      return window.gnRideGuard.checkRoute(pk, df);
    }
    if (_sameSpot(pk, df)) return 'Điểm đón và điểm đến đang trùng nhau. Hãy chọn điểm đến khác.';
    const km = _calcKm(pk, df);
    if (km < window.GN_MIN_RIDE_KM) return `Quãng đường tối thiểu để đặt xe là ${window.GN_MIN_RIDE_KM} km (hiện chỉ ~${km.toFixed(1)} km). Hãy chọn điểm đến xa hơn.`;
    if (km > 100) return `Quãng đường ~${km.toFixed(1)} km vượt quá phạm vi phục vụ tối đa (100 km).`;
    return '';
  };

  function _makePinIcon(isPickup) {
    return L.divIcon({
      className: '',
      html: `<div class="grbCustomPin ${isPickup ? 'is-pickup' : 'is-dropoff'}"></div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34]
    });
  }

  function _mountMap(hostId, pt, onPick, orig) {
    const host = _$(hostId);
    if (!host) return;
    if (typeof L === 'undefined') {
      _pinMapCtx = null;
      host.innerHTML = `<div style="height:100%;display:grid;place-items:center;color:#4b5563;font-size:13px;padding:16px;text-align:center;">Bản đồ đang tải. Bạn vẫn có thể bấm xác nhận bên dưới.</div>`;
      return;
    }
    const lat = Number(pt?.lat) || CENTER[0], lng = Number(pt?.lng) || CENTER[1];
    host.innerHTML = '<div style="width:100%;height:100%"></div>';
    const m = L.map(host.firstChild, { zoomControl: false }).setView([lat, lng], 16);
    if (typeof window.gnAttachMapTiles === 'function') window.gnAttachMapTiles(m, { maxZoom: 19 });
    else L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 19 }).addTo(m);

    const isPinMode = typeof onPick === 'function';
    const isPkPin = isPinMode ? rf.pinTarget === 'pickup' : false;
    const mk = L.marker([lat, lng], {
      icon: _makePinIcon(isPkPin),
      draggable: isPinMode
    }).addTo(m);

    if (isPinMode) {
      _pinMapCtx = { map: m, marker: mk, isPk: isPkPin };
      m.on('click', (e) => {
        mk.setLatLng(e.latlng);
        m.panTo(e.latlng, { animate: true });
        onPick(e.latlng.lat, e.latlng.lng);
      });
      mk.on('dragend', () => {
        const pos = mk.getLatLng();
        m.panTo(pos, { animate: true });
        onPick(pos.lat, pos.lng);
      });
    } else {
      _pinMapCtx = null;
    }

    if (orig && orig.lat != null) {
      L.marker([orig.lat, orig.lng], { icon: _makePinIcon(true) }).addTo(m);
      L.polyline([[orig.lat, orig.lng], [lat, lng]], { color: '#0052cc', weight: 4, dashArray: '6,6' }).addTo(m);
      if (Math.abs(orig.lat - lat) < 1e-6 && Math.abs(orig.lng - lng) < 1e-6) m.setView([lat, lng], 16);
      else { try { m.fitBounds([[orig.lat, orig.lng], [lat, lng]], { padding: [55, 55] }); } catch (e) { m.setView([lat, lng], 15); } }
    }
    setTimeout(() => { try { m.invalidateSize(); } catch {} }, 100);
  }

  window.goFoodTab = () => { const btn = document.querySelector('[data-tab="food"]'); if (btn) btn.click(); };
  window.rfOpenSearch = (later) => { rf.step = 'search'; rf.focus = 'dropoff'; rf.query = ''; if (later) rf.when = 'later'; renderRideFlow(); };
  window.rfPickQuick = (i) => {
    const p = rf.saved.concat(rf.recents)[i];
    if (!p) return;
    rf.dropoff = { ...p };
    if (!rf.pickup) rf.pickup = { name: 'Vị trí hiện tại của bạn', address: 'TP. Hồ Chí Minh', lat: CENTER[0], lng: CENTER[1] };
    rf.step = 'quote';
    renderRideFlow();
  };
  window.rfStepBack = () => {
    if (rf.step === 'quote') rf.step = 'search';
    else if (rf.step === 'pin') rf.step = 'search';
    else if (rf.step === 'search') rf.step = 'home';
    else window.goFoodTab();
    renderRideFlow();
  };
  window.rfSetWhen = (w) => { rf.when = w; renderRideFlow(); };
  window.rfSetSchedPreset = (preset) => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    let label = '15:30 Hôm nay';
    if (preset === '30m') {
      const t = new Date(d.getTime() + 30 * 60000);
      label = `${pad(t.getHours())}:${pad(t.getMinutes())} ${t.getDate() === d.getDate() ? 'Hôm nay' : 'Ngày mai'}`;
    } else if (preset === '60m') {
      const t = new Date(d.getTime() + 60 * 60000);
      label = `${pad(t.getHours())}:${pad(t.getMinutes())} ${t.getDate() === d.getDate() ? 'Hôm nay' : 'Ngày mai'}`;
    } else if (preset === 'tmr8') {
      label = '08:00 Ngày mai';
    }
    rf.schedTime = label;
    const inp = _$('gfSchedInput');
    if (inp) inp.value = label;
  };
  window.rfFocusInput = (which) => {
    rf.focus = which;
    const rPk = _$('gfRowPickup'), rDf = _$('gfRowDropoff');
    if (rPk) rPk.classList.toggle('isFocus', which === 'pickup');
    if (rDf) rDf.classList.toggle('isFocus', which === 'dropoff');
  };
  window.rfOnType = (which, val) => {
    rf.focus = which;
    rf.query = val;
    const clrBtn = which === 'pickup' ? _$('gfClrPickup') : _$('gfClrDropoff');
    if (clrBtn) clrBtn.style.display = val ? 'inline-grid' : 'none';
    _updateSuggestionList();
  };
  const _hash = t => { let h = 7; for (const ch of String(t).toLowerCase().trim()) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
  window.rfUseTypedAddress = () => {
    const text = (rf.query || '').trim();
    if (!text) return;
    const target = rf.focus || 'dropoff';
    rf[target] = {
      name: text,
      address: text + ', TP. Hồ Chí Minh',
      lat: CENTER[0] + (((_hash(text) % 1000) / 1000) - 0.5) * 0.12,
      lng: CENTER[1] + ((((_hash(text) >> 10) % 1000) / 1000) - 0.5) * 0.12
    };
    rf.query = '';
    if (!rf.pickup) rf.pickup = { name: 'Vị trí hiện tại của bạn', address: 'TP. Hồ Chí Minh', lat: CENTER[0], lng: CENTER[1] };
    rf.step = rf.dropoff ? 'quote' : 'search';
    renderRideFlow();
  };
  window.rfClearPt = (which) => {
    rf[which] = null;
    rf.focus = which;
    rf.query = '';
    const inp = which === 'pickup' ? _$('gfInputPickup') : _$('gfInputDropoff');
    const clr = which === 'pickup' ? _$('gfClrPickup') : _$('gfClrDropoff');
    if (inp) { inp.value = ''; inp.focus(); }
    if (clr) clr.style.display = 'none';
    _updateSuggestionList();
  };
  window.rfSwapPts = () => { [rf.pickup, rf.dropoff] = [rf.dropoff, rf.pickup]; renderRideFlow(); };
  window.rfSelectSug = (i) => {
    const pool = rf.subTab === 'saved' ? rf.saved : rf.recents;
    const p = pool[i];
    if (!p) return;
    rf[rf.focus || 'dropoff'] = { ...p };
    rf.query = '';
    if (!rf.pickup) rf.pickup = { name: 'Vị trí hiện tại của bạn', address: 'TP. Hồ Chí Minh', lat: CENTER[0], lng: CENTER[1] };
    rf.step = rf.dropoff ? 'quote' : 'search';
    renderRideFlow();
  };
  window.rfOpenPin = () => {
    rf.pinTarget = rf.focus || 'dropoff';
    rf.pinPoint = { ...(rf[rf.pinTarget] || { lat: CENTER[0], lng: CENTER[1], name: 'Vị trí đã ghim', address: 'Chạm bản đồ để chọn' }) };
    rf.step = 'pin';
    renderRideFlow();
  };
  window.rfConfirmPin = () => {
    if (rf.pinPoint) rf[rf.pinTarget || 'dropoff'] = { ...rf.pinPoint };
    if (!rf.pickup) rf.pickup = { name: 'Vị trí hiện tại của bạn', address: 'TP. Hồ Chí Minh', lat: CENTER[0], lng: CENTER[1] };
    rf.step = rf.dropoff ? 'quote' : 'search';
    renderRideFlow();
  };
  window.rfBookNow = (fare, name) => {
    alert(`Đặt ${name} thành công! Giá cước: ${Number(fare).toLocaleString('vi-VN')}đ. Đang tìm tài xế gần bạn...`);
    rf.step = 'home';
    renderRideFlow();
  };
})();