/* [AI] GoNow Express — Tách chuẩn 5 trang độc lập & Chặn hoàn toàn trang Express cũ */
(() => {
  const $ = (s, r = document) => r.querySelector(s);

  const SERVICES = [
    { id: 'priority', name: 'Ưu Tiên', desc: 'Lấy hàng ngay, giao hỏa tốc', eta: 'Lấy hàng trong vòng 15 phút', base: 18000, icon: 'images/icons/priority.png', color: '#7c3aed' },
    { id: 'fast', name: 'Nhanh', desc: 'Lấy hàng 15 phút, giao nhanh 1 giờ', eta: 'Lấy hàng trong 15–20 phút', base: 14000, icon: 'images/icons/rocket.png', color: '#0284c7' },
    { id: 'saver', name: 'Tiết Kiệm', desc: 'Giá siêu rẻ, giao trong ngày', eta: 'Giao trước 18:00 hôm nay', base: 11000, icon: 'images/quick/5.png?v=2', color: '#0052cc' },
    { id: 'van_priority', name: 'Tải Van Ưu Tiên', desc: 'Lấy hàng ngay, giao hỏa tốc', eta: 'Lấy hàng ngay lập tức', base: 65000, icon: 'images/icons/van.png', color: '#7c3aed', isVan: true },
    { id: 'van_fast', name: 'Tải Van Nhanh', desc: 'Lấy hàng nhanh, giá tốt hơn', eta: 'Lấy hàng trong 25 phút', base: 50000, icon: 'images/icons/truck.png', color: '#0284c7', isVan: true }
  ];

  const VEHICLES = [
    { id: 'bike', name: 'Xe máy', spec: 'Hàng hóa tối đa 30kg (50×40×50cm)', mult: 1.0, icon: 'images/quick/2.png?v=2' },
    { id: 'van500', name: 'Xe Tải/ Van 500kg', spec: 'Lên tới 500kg (160×120×120cm)', mult: 2.8, icon: 'images/icons/van.png' },
    { id: 'van1000', name: 'Xe Tải/ Van 1000kg', spec: 'Lên tới 1000kg (200×150×150cm)', mult: 3.8, icon: 'images/icons/truck.png' }
  ];

  const ADDONS = [
    { id: 'cod', name: 'Thu tiền hộ (COD)', desc: '', price: 5000 },
    { id: 'hand', name: 'Giao tận tay', desc: 'Cần liên hệ tòa nhà hỗ trợ', price: 10000 },
    { id: 'bulky', name: 'Giao hàng cỡ lớn', desc: 'Lên đến 50kg, 60×70×60cm', price: 15000 },
    { id: 'load2', name: 'Bốc xếp 2 chiều', desc: 'Tối đa 50m từ điểm lấy/trả hàng', price: 88000 },
    { id: 'load1', name: 'Bốc xếp 1 chiều', desc: 'Tối đa 50m từ điểm lấy/trả hàng', price: 44000 },
    { id: 'stair2', name: 'Bốc xếp lên/xuống lầu 2 chiều', desc: 'Chỉ áp dụng đến 1 lầu/hầm', price: 137000 },
    { id: 'stair1', name: 'Bốc xếp lên/xuống lầu 1 chiều', desc: 'Chỉ áp dụng đến 1 lầu/hầm', price: 69000 },
    { id: 'wait', name: 'Phí Chờ', desc: 'Tài xế chờ trên 15 phút tại điểm giao/nhận', price: 59000 }
  ];

  const QUICK_PLACES = [
    { short: 'Sân bay T2', title: 'Ga Quốc Tế (T2) - Sân bay Tân Sơn Nhất', sub: 'Trường Sơn, P.2, Tân Bình, TP.HCM', lat: 10.8165, lng: 106.6644 },
    { short: 'Sân bay T1', title: 'Ga Quốc Nội (T1) - Sân bay Tân Sơn Nhất', sub: 'Trường Sơn, P.2, Tân Bình, TP.HCM', lat: 10.8132, lng: 106.6625 },
    { short: 'Landmark 81', title: 'Vinhomes Central Park - Landmark 81', sub: '720A Điện Biên Phủ, Bình Thạnh, TP.HCM', lat: 10.7950, lng: 106.7218 },
    { short: 'Bến Thành', title: 'Chợ Bến Thành - Quận 1', sub: 'Lê Lợi, P. Bến Thành, Quận 1, TP.HCM', lat: 10.7725, lng: 106.6980 }
  ];

  const ITEM_CATS = [
    { id: 'food', label: 'Thực phẩm', icon: '🍱' },
    { id: 'clothes', label: 'Quần áo', icon: '👕' },
    { id: 'elec', label: 'Điện tử', icon: '📱' },
    { id: 'doc', label: 'Tài liệu', icon: '📄' },
    { id: 'other', label: 'Khác', icon: '📦' }
  ];

  const state = {
    step: 'step1_home', // step1_home | step2_map | step3_contact | step4_service | step5_detail | step5b_item | step6_review
    returnStep: '',
    modal: null,
    toast: '',
    gpsLoading: false,
    pickup: { title: '86 Đường số 27', sub: 'P. Tân Quy, Quận 7, TP.HCM', floor: '', name: 'Khách hàng GoNow', phone: '0343758848', note: '', lat: 10.7412, lng: 106.7128 },
    dropoff: { title: '', sub: '', floor: '', name: '', phone: '', note: '', lat: 10.8165, lng: 106.6644 },
    mapTarget: 'dropoff',
    tempPin: { ...QUICK_PLACES[0] },
    serviceId: 'priority',
    vehicleId: 'bike',
    promoActive: true,
    promoCode: 'Ưu Tiên - Giảm 15% 7h-20h',
    item: { confirmed: false, size: 'S', weight: '', cat: '', photo: '' },
    addons: new Set()
  };

  let mapInstance = null;
  let mapMarker = null;
  let geoSeq = 0;

  const money = n => Math.round(n).toLocaleString('vi-VN') + 'đ';
  const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function calcDistanceKm() {
    if (!state.dropoff.title) return 5.2;
    const R = 6371;
    const dLat = (state.dropoff.lat - state.pickup.lat) * Math.PI / 180;
    const dLon = (state.dropoff.lng - state.pickup.lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(state.pickup.lat * Math.PI / 180) * Math.cos(state.dropoff.lat * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    const d = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.max(1.5, +(d * 1.25).toFixed(1));
  }

  function calcPricing() {
    const km = calcDistanceKm();
    const svc = SERVICES.find(s => s.id === state.serviceId) || SERVICES[0];
    const veh = VEHICLES.find(v => v.id === state.vehicleId) || VEHICLES[0];

    let baseRaw = (svc.base + km * 4800) * (veh.id === 'bike' ? 1 : veh.mult * 0.78);
    baseRaw = Math.round(baseRaw / 1000) * 1000;

    let addonSum = 0;
    state.addons.forEach(id => {
      const a = ADDONS.find(x => x.id === id);
      if (a) addonSum += a.price;
    });

    const originalTotal = baseRaw + addonSum;
    const discount = state.promoActive ? Math.round((baseRaw * 0.15) / 1000) * 1000 : 0;
    const finalTotal = Math.max(15000, originalTotal - discount);

    return { km, svc, veh, baseRaw, addonSum, originalTotal, discount, finalTotal };
  }

  function getEtaTime() {
    const d = new Date(Date.now() + 45 * 60000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function ensureRoot() {
    let root = $('#gnExpressWizard');
    if (!root) {
      root = document.createElement('div');
      root.id = 'gnExpressWizard';
      root.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#f8fafc;display:none;flex-direction:column;overflow:hidden;';
      document.body.appendChild(root);
    }
    return root;
  }

  function showToast(msg) {
    state.toast = msg;
    render();
    setTimeout(() => {
      if (state.toast === msg) { state.toast = ''; render(); }
    }, 3000);
  }

  /* ================== RENDER TỪNG TRANG ĐỘC LẬP ================== */
  function render() {
    const root = ensureRoot();
    if (root.style.display === 'none') return;

    const p = calcPricing();
    let stepHtml = '';

    switch (state.step) {
      case 'step1_home':    stepHtml = renderStep1Home(); break;
      case 'step2_map':     stepHtml = renderStep2Map(); break;
      case 'step3_contact': stepHtml = renderStep3Contact(); break;
      case 'step4_service': stepHtml = renderStep4Service(p); break;
      case 'step5_detail':  stepHtml = renderStep5Detail(p); break;
      case 'step5b_item':   stepHtml = renderStep5bItem(); break;
      case 'step6_review':  stepHtml = renderStep6Review(p); break;
    }

    root.innerHTML = `
      <div class="gexShell">
        ${state.toast ? `
          <div class="gexTopToast">
            <span class="gexToastCheck">✓</span>
            <span style="flex:1">${esc(state.toast)}</span>
            <button type="button" data-act="close-toast">✕</button>
          </div>` : ''}
        ${stepHtml}
        ${state.modal === 'vehicle' ? renderVehicleModal(p) : ''}
        ${state.modal === 'fare' ? renderFareModal(p) : ''}
        ${state.modal === 'prohibited' ? renderProhibitedModal() : ''}
      </div>`;

    if (state.step === 'step2_map' || state.step === 'step3_contact') {
      setTimeout(initLeafletMap, 30);
    }
  }

  /* TRANG 1: TRANG CHỦ EXPRESS */
  function renderStep1Home() {
    return `
      <div class="gexScroll" style="flex:1;overflow-y:auto;padding-bottom:28px">
        <div class="gexHero">
          <div class="gexTopBar">
            <button type="button" class="gexIconBtn" data-act="exit" aria-label="Quay lại">←</button>
            <span class="gexTopTitle">GoNow Express</span>
            <button type="button" class="gexTopOrdBtn" data-act="open-orders">Đơn giao hàng</button>
          </div>
          <div class="gexHeroRow">
            <div style="min-width:0">
              <h2>Giao hàng siêu tốc</h2>
              <p data-act="go-step2-drop" style="cursor:pointer">Lấy hàng trong 15 phút • Ghim bản đồ & GPS chính xác ›</p>
            </div>
            <div class="gexMascot"><img src="images/icons/courier.png" alt="GoExpress" referrerpolicy="no-referrer"></div>
          </div>
        </div>

        <div class="gexRouteCard">
          <div class="gexDots">
            <span class="gexDotBlue"></span>
            <span class="gexDotLine"></span>
            <span class="gexDotRed"></span>
          </div>
          <div class="gexRouteInputs">
            <div class="gexAddrRow" data-act="go-step2-pick">
              <div class="gexAddrMain">
                <div class="gexAddrTitle">${esc(state.pickup.title)}</div>
                <div class="gexAddrSub">${esc(state.pickup.name)} · ${esc(state.pickup.phone)}</div>
              </div>
              <button type="button" id="gexHomeGpsBtn" class="gexMiniGpsBtn ${state.gpsLoading ? 'is-loading' : ''}" data-act="home-gps-pick" title="Lấy vị trí hiện tại làm điểm lấy hàng">
                <img src="images/icons/gps.png" alt="GPS" referrerpolicy="no-referrer">
              </button>
            </div>
            <div class="gexAddrRow" data-act="go-step2-drop">
              <div class="gexAddrMain">
                ${state.dropoff.title
                  ? `<div class="gexAddrTitle">${esc(state.dropoff.title)}</div>
                     <div class="gexAddrSub">${esc(state.dropoff.name || 'Chưa có tên người nhận')}${state.dropoff.phone ? ' · ' + esc(state.dropoff.phone) : ''}</div>`
                  : `<div class="gexAddrPlaceholder">Giao đến đâu? Chạm để ghim bản đồ</div>`}
              </div>
            </div>
          </div>
          <button type="button" class="gexSwapBtn" data-act="swap-addr" title="Đổi điểm lấy và điểm giao">⇅</button>
        </div>

        <div class="gexChips">
          ${QUICK_PLACES.map((pl, idx) => `
            <button type="button" class="gexChip" data-act="quick-place" data-idx="${idx}">
              <div>
                <small>Giao đến</small>
                <b>${esc(pl.short)}</b>
              </div>
              <span class="gexChipPin"><img src="images/quick/6.png?v=2" alt="Địa điểm" referrerpolicy="no-referrer"></span>
            </button>
          `).join('')}
        </div>

        <div class="gexSec">
          <h3>Ưu đãi & Gói cước nổi bật</h3>
          <div class="gexPromoGrid">
            <div class="gexPromoCard" style="background:#ebf3ff;border:1px solid #dbeafe;cursor:pointer" data-act="apply-promo-card" data-code="Hội Chủ Shop - Giảm 20% Ưu Tiên">
              <div><b>Hội Chủ Shop</b><span>Giảm 20% giá cước đơn Ưu Tiên</span></div>
              <img class="gexPromoIco" src="images/icons/priority.png" alt="Hội chủ shop" referrerpolicy="no-referrer">
            </div>
            <div class="gexPromoCard" style="background:#f8fafc;border:1px solid #e2e8f0;cursor:pointer" data-act="apply-promo-card" data-code="Đổi điểm thưởng - Giảm 15.000đ">
              <div><b>Đổi mã ưu đãi</b><span>Đổi điểm nhận mã giảm 15.000đ</span></div>
              <img class="gexPromoIco" src="images/quick/5.png?v=2" alt="Ưu đãi" referrerpolicy="no-referrer">
            </div>
            <div class="gexPromoCard" style="background:#ebf3ff;border:1px solid #dbeafe;cursor:pointer" data-act="apply-promo-card" data-code="Đi đơn có quà - Trợ giá 15%">
              <div><b>Đi đơn có quà</b><span>Đi đơn càng nhiều, trợ giá càng hời</span></div>
              <img class="gexPromoIco" src="images/icons/gift.png" alt="Đi đơn có quà" referrerpolicy="no-referrer">
            </div>
            <div class="gexPromoCard" style="background:#f8fafc;border:1px solid #e2e8f0;cursor:pointer" data-act="select-van">
              <div><b>Xe Tải Van</b><span>Chở hàng cồng kềnh đến 1000kg</span></div>
              <img class="gexPromoIco" src="images/icons/van.png" alt="Xe tải van" referrerpolicy="no-referrer">
            </div>
          </div>
        </div>

        <div class="gexSec">
          <h3>Khám phá thêm</h3>
          <div class="gexExploreCard" data-act="go-step2-drop">
            <div class="gexExploreIco"><img src="images/icons/shopbag.png" alt="GoExpress Mua hộ" referrerpolicy="no-referrer"></div>
            <div><b>GoExpress Mua hộ</b><p>Ngồi ở nhà, cần gì tài xế GoExpress mua và giao tận nơi</p></div>
          </div>
        </div>
      </div>`;
  }

  /* TRANG 2: BẢN ĐỒ GHIM VỊ TRÍ */
  function renderStep2Map() {
    const isDrop = state.mapTarget === 'dropoff';
    return `
      <div class="gexMapPage">
        <div id="gexLeafletMap" class="gexMapCanvas"></div>

        <div class="gexMapTopBar">
          <button type="button" class="gexMapCircleBtn" data-act="back-step1" title="Quay lại">←</button>
          <div class="gexMapTitlePill">
            <span class="${isDrop ? 'gexDotRed' : 'gexDotBlue'}"></span>
            <span class="gexEllipsis">${isDrop ? 'Ghim điểm giao hàng' : 'Ghim điểm lấy hàng'}</span>
          </div>
          <button type="button" id="gexMapGpsBtn" class="gexMapCircleBtn ${state.gpsLoading ? 'is-loading' : ''}" data-act="locate-gps" title="Định vị vị trí hiện tại">
            <img src="images/icons/gps.png" alt="GPS" referrerpolicy="no-referrer">
          </button>
        </div>

        <div class="gexMapHintFloat">Chạm bản đồ hoặc kéo ghim để đặt vị trí chính xác</div>

        <div class="gexMapSheet">
          <div class="gexSheetHandle"></div>
          <div class="gexMapSearchBox">
            <input type="text" id="gexMapSearchInput" class="gexMapSearchIn" placeholder="Tìm tên đường, địa điểm tại TP.HCM..." value="${esc(state.tempPin.title)}">
            <button type="button" class="gexMapSearchBtn" data-act="search-map">Tìm</button>
          </div>
          <div class="gexMapPinTitle" id="gexPinTitle">${esc(state.tempPin.title)}</div>
          <div class="gexMapPinSub" id="gexPinSub">${esc(state.tempPin.sub || 'Chạm lên bản đồ để xác định địa chỉ')}</div>
          <div class="gexMapSubSpot">
            <img class="gexInlineIco" src="images/quick/6.png?v=2" alt="Điểm ghim" referrerpolicy="no-referrer">
            <b style="flex:1">${isDrop ? 'Đang chọn: Điểm giao hàng (Người nhận)' : 'Đang chọn: Điểm lấy hàng (Người gửi)'}</b>
          </div>
          <button type="button" class="gexPrimaryBtn" data-act="confirm-step2" style="margin-top:auto">
            ${isDrop ? 'Chọn điểm giao hàng này' : 'Chọn điểm lấy hàng này'}
          </button>
        </div>
      </div>`;
  }

  /* TRANG 3: THÔNG TIN ĐIỂM GIAO / LẤY HÀNG */
  function renderStep3Contact() {
    const isDrop = state.mapTarget === 'dropoff';
    const data = isDrop ? state.dropoff : state.pickup;
    const valid = data.name.trim().length >= 2 && data.phone.trim().length >= 8;

    return `
      <div class="gexMapPage">
        <div id="gexLeafletMap" class="gexMapCanvas is-compact"></div>

        <div class="gexMapTopBar">
          <button type="button" class="gexMapCircleBtn" data-act="back-step2" title="Quay lại">←</button>
          <div class="gexMapTitlePill">
            <span class="${isDrop ? 'gexDotRed' : 'gexDotBlue'}"></span>
            <span class="gexEllipsis">${isDrop ? 'Thông tin người nhận' : 'Thông tin người gửi'}</span>
          </div>
          <span style="width:42px;flex-shrink:0"></span>
        </div>

        <div class="gexMapSheet">
          <div class="gexSheetHandle"></div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px">
            <h3 style="font-size:18px;font-weight:800;margin:0">
              ${isDrop ? 'Thông tin điểm giao hàng' : 'Thông tin điểm lấy hàng'}
            </h3>
            <button type="button" class="gexAutofillBtn" data-act="fill-my-contact">Dùng thông tin của tôi</button>
          </div>

          <label class="gexFieldLbl">Địa chỉ đã ghim</label>
          <div class="gexAddrSelectBtn" data-act="back-step2">
            <span class="gexEllipsis">${esc(data.title)}</span>
            <span style="color:#0052cc;font-weight:700;font-size:12.5px;flex-shrink:0">Đổi trên bản đồ ›</span>
          </div>

          <label class="gexFieldLbl">Số tầng, số tòa nhà</label>
          <input type="text" class="gexInput" id="gexFloorIn" maxlength="120" placeholder="VD: Tầng 5, Tòa B hoặc Cổng chính" value="${esc(data.floor)}">
          <div class="gexCharCnt"><span id="gexFloorCnt">${data.floor.length}</span>/120</div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div>
              <label class="gexFieldLbl">Tên người liên lạc <span style="color:#dc2626">*</span></label>
              <input type="text" class="gexInput" id="gexNameIn" placeholder="Họ tên" value="${esc(data.name)}">
            </div>
            <div>
              <label class="gexFieldLbl">Số điện thoại <span style="color:#dc2626">*</span></label>
              <input type="tel" class="gexInput" id="gexPhoneIn" placeholder="09xx xxx xxx" value="${esc(data.phone)}">
            </div>
          </div>

          <label class="gexFieldLbl">Ghi chú cho tài xế</label>
          <input type="text" class="gexInput" id="gexNoteIn" placeholder="VD: Gọi khi tới nơi, giữ cẩn thận..." value="${esc(data.note)}">

          <div class="gexValidHint" id="gexContactHint" style="display:${valid ? 'none' : 'block'}">
            Vui lòng nhập tên (từ 2 ký tự) và số điện thoại hợp lệ (từ 8 số).
          </div>

          <button type="button" class="gexPrimaryBtn" id="gexContactConfirmBtn" data-act="confirm-step3" style="margin-top:14px" ${valid ? '' : 'disabled'}>
            Xác nhận thông tin
          </button>
        </div>
      </div>`;
  }

  /* TRANG 4: CHỌN DỊCH VỤ GIAO HÀNG (TRANG RIÊNG) */
  function renderStep4Service(p) {
    return `
      <div class="gexHeaderBar">
        <button type="button" class="gexBackPlain" data-act="back-step3">←</button>
        <h2>Chọn dịch vụ giao</h2>
        <span style="font-size:12px;font-weight:700;color:#0052cc">Trang 4/5</span>
      </div>

      <div class="gexScroll" style="flex:1;overflow-y:auto;padding:14px 20px 100px;background:#fff">
        <div class="gexMiniRouteBanner">
          <div><b style="color:#0052cc">● Từ:</b> ${esc(state.pickup.title)} (${esc(state.pickup.name)})</div>
          <div style="margin-top:4px"><b style="color:#dc2626">● Đến:</b> ${esc(state.dropoff.title)} (${esc(state.dropoff.name)})</div>
        </div>

        <h3 style="font-size:19px;font-weight:800;margin:16px 0 12px">Bạn muốn chọn dịch vụ giao nào?</h3>

        ${SERVICES.map(s => {
          const active = s.id === state.serviceId;
          const est = Math.round(((s.base + p.km * 4800) * (s.isVan ? 1 : 0.85)) / 1000) * 1000;
          return `
            <div class="gexSvcOption ${active ? 'active' : ''}" data-act="pick-service" data-id="${s.id}">
              <div class="gexSvcBadgeIco" style="background:#ebf3ff;border:1px solid #dbeafe"><img src="${s.icon}" alt="${esc(s.name)}" referrerpolicy="no-referrer"></div>
              <div style="flex:1">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <b style="font-size:16px">${esc(s.name)}</b>
                  <b style="font-size:16px">${s.id === 'saver' ? 'Từ ' : ''}${money(est)}</b>
                </div>
                <div style="font-size:13.5px;color:#64748b;margin-top:2px">${esc(s.desc)}</div>
              </div>
            </div>`;
        }).join('')}
      </div>

      <div class="gexFooter">
        <button type="button" class="gexPrimaryBtn" data-act="confirm-step4">
          Tiếp theo
        </button>
      </div>`;
  }

  /* TRANG 5: CHI TIẾT ĐƠN HÀNG */
  function renderStep5Detail(p) {
    const canReview = state.item.confirmed;
    return `
      <div class="gexHeaderBar">
        <button type="button" class="gexBackPlain" data-act="back-step4">←</button>
        <h2>Chi tiết đơn hàng</h2>
        <button type="button" class="gexShareBtn" data-act="share-trip" title="Chia sẻ">🔗</button>
      </div>

      <div class="gexScroll" style="flex:1;overflow-y:auto;padding-bottom:130px">
        <div class="gexCard">
          <div class="gexRouteEditBox">
            <div class="gexDots">
              <span class="gexDotBlue"></span>
              <span class="gexDotLine" style="height:34px"></span>
              <span class="gexDotRed"></span>
            </div>
            <div style="flex:1;min-width:0">
              <div class="gexStopBlock" data-act="edit-pickup">
                <div class="gexAddrTitle">${esc(state.pickup.title)}</div>
                <div class="gexAddrSub">${esc(state.pickup.name)} • ${esc(state.pickup.phone)}</div>
              </div>
              <div class="gexStopBlock" data-act="edit-dropoff" style="border-top:1px solid #f1f5f9;padding-top:10px;margin-top:10px">
                <div class="gexAddrTitle">${esc(state.dropoff.title)}</div>
                <div class="gexAddrSub">${esc(state.dropoff.name)} • ${esc(state.dropoff.phone)}</div>
              </div>
            </div>
            <button type="button" class="gexSwapMini" data-act="swap-addr">⇅</button>
          </div>

          <div class="gexRowLink" data-act="back-step4">
            <div class="gexSvcIco" style="background:#ebf3ff"><img src="${p.svc.icon}" alt="${esc(p.svc.name)}" referrerpolicy="no-referrer"></div>
            <div style="flex:1">
              <div style="font-weight:700;font-size:15px">${esc(p.svc.eta)}</div>
              <div style="font-size:13px;color:#64748b">Giao vào ${getEtaTime()} • ${esc(p.svc.name)}</div>
            </div>
            <span class="gexChevron">›</span>
          </div>

          <div class="gexRowLink" data-act="open-vehicle-modal">
            <div class="gexSvcIco"><img src="${p.veh.icon}" alt="${esc(p.veh.name)}" referrerpolicy="no-referrer"></div>
            <div style="flex:1">
              <div style="font-weight:700;font-size:15px">${esc(p.veh.name)}</div>
              <div style="font-size:13px;color:#64748b">${esc(p.veh.spec)}</div>
            </div>
            <span class="gexChevron">›</span>
          </div>

          <div class="gexRowLink" data-act="go-step5b-item">
            <div class="gexSvcIco" style="background:#fff1f2;border-color:#fecdd3"><img src="images/quick/express.png?v=2" alt="Kiện hàng" referrerpolicy="no-referrer"></div>
            <div style="flex:1">
              ${state.item.confirmed
                ? `<div style="font-weight:700;font-size:15px;color:#0f172a">Cỡ ${esc(state.item.size)} • ${esc(state.item.weight)}kg • ${esc(state.item.cat)}</div>
                   <div style="font-size:13px;color:#0052cc">Đảm bảo hàng hóa • 1 Phổ thông ✓</div>`
                : `<div style="font-weight:700;font-size:15px;color:#0284c7">Thêm chi tiết món hàng *</div>
                   <div style="font-size:13px;color:#64748b">Đảm bảo hàng hóa • 1 Phổ thông</div>`}
            </div>
            <span class="gexChevron">›</span>
          </div>
        </div>

        <div class="gexSecTitle">Áp dụng ưu đãi</div>
        <div class="gexCard" style="padding:12px 16px">
          <div class="gexRowLink" data-act="toggle-promo" style="padding:4px 0">
            <img class="gexInlineIco" src="images/quick/5.png?v=2" alt="Ưu đãi" referrerpolicy="no-referrer">
            <div style="flex:1;font-weight:600;font-size:14.5px;color:${state.promoActive ? '#0f172a' : '#64748b'}">
              ${state.promoActive ? esc(state.promoCode) : 'Chạm để áp dụng ưu đãi giảm 15%'}
            </div>
            <span style="font-size:12.5px;font-weight:700;color:#0052cc">${state.promoActive ? 'Đang dùng' : 'Áp dụng'}</span>
          </div>
        </div>

        <div class="gexSecTitle">Dịch vụ thêm</div>
        <div class="gexCard">
          ${ADDONS.map(a => `
            <label class="gexAddonRow">
              <input type="checkbox" data-act="toggle-addon" data-id="${a.id}" ${state.addons.has(a.id) ? 'checked' : ''}>
              <div style="flex:1">
                <div style="font-weight:600;font-size:14.5px;color:#0f172a">${esc(a.name)}</div>
                ${a.desc ? `<div style="font-size:12.5px;color:#64748b;margin-top:2px">${esc(a.desc)}</div>` : ''}
              </div>
              <div style="font-weight:600;font-size:14.5px;color:#0f172a">${money(a.price)}</div>
            </label>`).join('')}
        </div>
      </div>

      <div class="gexBottomCheckout">
        <div class="gexTotalRow" data-act="open-fare-modal">
          <span>Tổng cộng</span>
          <div style="display:flex;align-items:baseline;gap:8px">
            <strong class="gexFinalPrice">${money(p.finalTotal)}</strong>
            ${p.discount > 0 ? `<del class="gexOldPrice">${money(p.originalTotal)}</del>` : ''}
            <span style="font-size:13px;color:#475569">⌃</span>
          </div>
        </div>
        <div class="gexBtnRow">
          <button type="button" class="gexBookmarkBtn" data-act="save-draft" title="Lưu nháp">🔖</button>
          <button type="button" class="gexPrimaryBtn" data-act="go-step6-review" ${canReview ? '' : 'disabled'}>
            ${canReview ? 'Kiểm tra đơn hàng' : 'Thêm chi tiết món hàng để tiếp tục'}
          </button>
        </div>
      </div>`;
  }

  /* TRANG 5B: CHI TIẾT MÓN HÀNG */
  function renderStep5bItem() {
    const valid = Number(state.item.weight) > 0 && Boolean(state.item.cat);
    return `
      <div class="gexHeaderBar">
        <button type="button" class="gexBackPlain" data-act="back-step5">←</button>
        <h2>Chi tiết món hàng</h2>
        <span style="width:36px"></span>
      </div>

      <div class="gexScroll" style="flex:1;overflow-y:auto;padding:12px 20px 140px;background:#fff">
        <p style="font-size:14.5px;color:#475569;margin:0 0 16px">
          Thông tin này giúp tài xế sắp xếp và bảo quản hàng đúng cách.
        </p>

        <div class="gexBoxDiagram">
          <div class="gexShipperBox">
            <span class="gexDimTop">20cm</span>
            <span class="gexDimLeft">20cm</span>
            <img src="images/icons/courier.png" alt="GoExpress Shipper" referrerpolicy="no-referrer" style="width:80px;height:80px;object-fit:contain;">
            <span class="gexDimBot">25cm</span>
          </div>
        </div>

        <div class="gexSizeWeightGrid">
          <div>
            <div class="gexFieldLbl">Kích cỡ<span style="color:#dc2626">*</span></div>
            <div class="gexSizePills">
              ${['S', 'M', 'L', 'XL'].map(sz => `
                <button type="button" class="gexSizeBtn ${state.item.size === sz ? 'active' : ''}" data-act="pick-size" data-val="${sz}">${sz}</button>
              `).join('')}
            </div>
          </div>
          <div>
            <div class="gexFieldLbl">Trọng lượng<span style="color:#dc2626">*</span></div>
            <div class="gexWeightWrap">
              <input type="number" id="gexWeightIn" min="0.1" max="1000" step="0.1" placeholder="1" value="${esc(state.item.weight)}">
              <span>kg</span>
            </div>
          </div>
        </div>

        <label class="gexPhotoBox ${state.item.photo ? 'hasImg' : ''}" style="display:block;margin-top:18px">
          <input type="file" id="gexPhotoFile" accept="image/*" hidden>
          ${state.item.photo
            ? `<img src="${state.item.photo}" class="gexPhotoPreview" alt="Ảnh gói hàng"><div style="font-size:13px;color:#0052cc;font-weight:700">Chạm để đổi ảnh gói hàng</div>`
            : `<div style="display:flex;align-items:center;justify-content:center;gap:10px;color:#475569;font-weight:600">
                 <img src="images/icons/camera.png" alt="Thêm ảnh" referrerpolicy="no-referrer" style="width:28px;height:28px;object-fit:contain;">
                 <span>Thêm ảnh (Không bắt buộc)</span>
               </div>`}
        </label>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:22px">
          <div class="gexFieldLbl" style="margin:0">Loại hàng hoá<span style="color:#dc2626">*</span></div>
          <button type="button" class="gexProhibitedLink" data-act="show-prohibited">Mặt hàng nào bị cấm?</button>
        </div>

        <div class="gexTagPills">
          ${ITEM_CATS.map(c => `
            <button type="button" class="gexTagBtn ${state.item.cat === c.label ? 'active' : ''}" data-act="pick-cat" data-val="${esc(c.label)}">
              ${esc(c.label)} ${c.icon}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="gexFooter" style="background:#fff">
        <div class="gexGuaranteeBanner">
          Mới! Ra mắt gói Phổ thông với mức bồi thường lên đến 3.000.000đ
        </div>
        <button type="button" class="gexPrimaryBtn" id="gexItemConfirmBtn" data-act="confirm-step5b" ${valid ? '' : 'disabled'}>
          Xác nhận
        </button>
      </div>`;
  }

  /* TRANG 6: XÁC NHẬN ĐẶT ĐƠN */
  function renderStep6Review(p) {
    return `
      <div class="gexHeaderBar">
        <button type="button" class="gexBackPlain" data-act="back-step5">←</button>
        <h2>Xác nhận đơn giao hàng</h2>
        <span style="width:36px"></span>
      </div>

      <div class="gexScroll" style="flex:1;overflow-y:auto;padding-bottom:100px">
        <div class="gexCard">
          <div style="font-weight:800;font-size:15px;margin-bottom:10px">Lộ trình giao hàng (${p.km} km)</div>
          <div style="font-size:13.5px;margin-bottom:8px">
            <b style="color:#0052cc">● Điểm lấy:</b> ${esc(state.pickup.title)}<br>
            <span style="color:#64748b">${esc(state.pickup.name)} • ${esc(state.pickup.phone)}</span>
          </div>
          <div style="font-size:13.5px">
            <b style="color:#dc2626">● Điểm giao:</b> ${esc(state.dropoff.title)}<br>
            <span style="color:#64748b">${esc(state.dropoff.name)} • ${esc(state.dropoff.phone)}</span>
          </div>
        </div>

        <div class="gexCard">
          <div style="font-weight:800;font-size:15px;margin-bottom:8px">Gói dịch vụ & Hàng hóa</div>
          <div style="font-size:13.5px;line-height:1.7;color:#475569">
            • Gói giao: <b>${esc(p.svc.name)}</b> (${esc(p.veh.name)})<br>
            • Hàng hóa: <b>Cỡ ${esc(state.item.size)} • ${esc(state.item.weight)}kg • ${esc(state.item.cat)}</b><br>
            • Thanh toán: <b>Tiền mặt khi lấy/giao hàng</b>
          </div>
        </div>

        <div class="gexCard">
          <div style="font-weight:800;font-size:15px;margin-bottom:8px">Chi tiết cước phí</div>
          <div class="gexFareLine"><span>Cước vận chuyển (${p.km} km)</span><span>${money(p.baseRaw)}</span></div>
          ${p.addonSum > 0 ? `<div class="gexFareLine"><span>Dịch vụ thêm (${state.addons.size})</span><span>${money(p.addonSum)}</span></div>` : ''}
          ${p.discount > 0 ? `<div class="gexFareLine" style="color:#0052cc"><span>Ưu đãi 15%</span><span>-${money(p.discount)}</span></div>` : ''}
          <div class="gexFareLine total"><span>Tổng thanh toán</span><span>${money(p.finalTotal)}</span></div>
        </div>
      </div>

      <div class="gexFooter">
        <button type="button" class="gexPrimaryBtn" data-act="submit-order">
          Đặt giao hàng • ${money(p.finalTotal)}
        </button>
      </div>`;
  }

  /* MODAL LOẠI XE */
  function renderVehicleModal(p) {
    return `
      <div class="gexSheetOverlay" data-act="close-modal">
        <div class="gexBottomModal" onclick="event.stopPropagation()">
          <div class="gexSheetHandle"></div>
          <h3 style="font-size:20px;font-weight:800;margin:6px 0 14px">Loại xe</h3>
          ${VEHICLES.map(v => {
            const active = v.id === state.vehicleId;
            const est = Math.round(((p.svc.base + p.km * 4800) * (v.id === 'bike' ? 1 : v.mult * 0.78) * 0.85) / 1000) * 1000;
            return `
              <div class="gexSvcOption ${active ? 'active' : ''}" data-act="pick-vehicle" data-id="${v.id}">
                <div class="gexSvcBadgeIco"><img src="${v.icon}" alt="${esc(v.name)}" referrerpolicy="no-referrer"></div>
                <div style="flex:1">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <b style="font-size:16px">${esc(v.name)}</b>
                    <b style="font-size:16px">${money(est)}</b>
                  </div>
                  <div style="font-size:13.5px;color:#64748b;margin-top:2px">${esc(v.spec)}</div>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  /* MODAL CHI TIẾT GIÁ */
  function renderFareModal(p) {
    return `
      <div class="gexSheetOverlay" data-act="close-modal">
        <div class="gexBottomModal" onclick="event.stopPropagation()">
          <div class="gexSheetHandle"></div>
          <h3 style="font-size:19px;font-weight:800;margin:6px 0 12px">Chi tiết giá cước</h3>
          <div class="gexFareLine"><span>Gói ${esc(p.svc.name)} (${p.km} km)</span><span>${money(p.baseRaw)}</span></div>
          <div class="gexFareLine"><span>Dịch vụ thêm</span><span>${money(p.addonSum)}</span></div>
          <div class="gexFareLine" style="color:#0052cc"><span>Ưu đãi áp dụng</span><span>-${money(p.discount)}</span></div>
          <div class="gexFareLine total"><span>Tổng cộng</span><span>${money(p.finalTotal)}</span></div>
          <button type="button" class="gexPrimaryBtn" data-act="close-modal" style="margin-top:14px">Đóng</button>
        </div>
      </div>`;
  }

  function renderProhibitedModal() {
    return `
      <div class="gexSheetOverlay" data-act="close-modal">
        <div class="gexBottomModal" onclick="event.stopPropagation()">
          <div class="gexSheetHandle"></div>
          <h3 style="font-size:19px;font-weight:800;margin:6px 0 10px">Mặt hàng không nhận vận chuyển</h3>
          <ul style="margin:0 0 16px;padding-left:18px;font-size:14px;line-height:1.65;color:#334155">
            <li>Chất cháy nổ, bình gas, pháo, hóa chất độc hại.</li>
            <li>Vũ khí, công cụ hỗ trợ, chất cấm theo quy định pháp luật.</li>
            <li>Tiền mặt giá trị lớn, kim loại quý, giấy tờ tùy thân gốc không niêm phong.</li>
            <li>Động vật sống hoặc hàng hóa vi phạm quy định vận tải.</li>
          </ul>
          <button type="button" class="gexPrimaryBtn" data-act="close-modal">Đã hiểu</button>
        </div>
      </div>`;
  }

  /* ================== BẢN ĐỒ LEAFLET ================== */
  function initLeafletMap() {
    const el = $('#gexLeafletMap');
    if (!el || typeof L === 'undefined') return;
    if (mapInstance) {
      try { mapInstance.remove(); } catch {}
      mapInstance = null;
    }
    const isDrop = state.mapTarget === 'dropoff';
    const pt = state.step === 'step2_map' ? state.tempPin : (isDrop ? state.dropoff : state.pickup);

    mapInstance = L.map(el, { zoomControl: false }).setView([pt.lat, pt.lng], 16);
    if (typeof window.gnAttachMapTiles === 'function') window.gnAttachMapTiles(mapInstance, { maxZoom: 19, attribution: '© OpenStreetMap © CARTO' });
    else L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 19, attribution: '© OpenStreetMap © CARTO' }).addTo(mapInstance);

    const pinIcon = L.divIcon({
      className: '',
      html: `<div class="${isDrop ? 'gexRedMarker' : 'gexBlueMarker'}"><span></span></div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34]
    });

    mapMarker = L.marker([pt.lat, pt.lng], { icon: pinIcon, draggable: state.step === 'step2_map' }).addTo(mapInstance);

    if (state.step === 'step2_map') {
      mapInstance.on('click', e => updatePinCoords(e.latlng.lat, e.latlng.lng, { pan: true }));
      mapMarker.on('dragend', () => {
        const ll = mapMarker.getLatLng();
        updatePinCoords(ll.lat, ll.lng, { pan: true });
      });
    }
    setTimeout(() => { try { mapInstance && mapInstance.invalidateSize(); } catch {} }, 100);
  }

  async function resolveLatLngText(lat, lng) {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=vi`);
      if (res.ok) {
        const data = await res.json();
        if (data?.display_name) {
          const parts = data.display_name.split(',').map(s => s.trim()).filter(Boolean);
          return {
            title: parts.slice(0, 2).join(', ') || 'Vị trí đã ghim',
            sub: parts.slice(2, 5).join(', ') || `Tọa độ: ${lat.toFixed(5)}, ${lng.toFixed(5)}`
          };
        }
      }
    } catch {}
    return {
      title: 'Vị trí đã ghim trên bản đồ',
      sub: `Tọa độ: ${lat.toFixed(5)}, ${lng.toFixed(5)}`
    };
  }

  async function updatePinCoords(lat, lng, opts = {}) {
    const seq = ++geoSeq;
    state.tempPin.lat = lat;
    state.tempPin.lng = lng;
    state.tempPin.title = 'Đang xác định địa chỉ...';
    state.tempPin.sub = `Tọa độ: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;

    if (mapMarker) mapMarker.setLatLng([lat, lng]);
    if (mapInstance) {
      try {
        if (opts.fly) mapInstance.flyTo([lat, lng], 17, { duration: 0.55 });
        else if (opts.pan) mapInstance.panTo([lat, lng], { animate: true });
      } catch {}
    }

    const tEl = $('#gexPinTitle');
    const sEl = $('#gexPinSub');
    if (tEl) tEl.textContent = state.tempPin.title;
    if (sEl) sEl.textContent = state.tempPin.sub;

    const geo = await resolveLatLngText(lat, lng);
    if (seq !== geoSeq) return;
    state.tempPin.title = geo.title;
    state.tempPin.sub = geo.sub;

    const tEl2 = $('#gexPinTitle');
    const sEl2 = $('#gexPinSub');
    const inp = $('#gexMapSearchInput');
    if (tEl2) tEl2.textContent = geo.title;
    if (sEl2) sEl2.textContent = geo.sub;
    if (inp && document.activeElement !== inp) inp.value = geo.title;
  }

  async function searchMapAddress(q) {
    const term = (q || '').trim();
    if (!term) return showToast('Vui lòng nhập tên đường hoặc địa điểm cần tìm');
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(term + ', TP Hồ Chí Minh')}&limit=1&accept-language=vi`);
      const arr = await res.json();
      if (arr?.[0]) {
        const parts = arr[0].display_name.split(',').map(s => s.trim()).filter(Boolean);
        const lat = parseFloat(arr[0].lat);
        const lng = parseFloat(arr[0].lon);
        state.tempPin = {
          title: parts.slice(0, 2).join(', ') || term,
          sub: parts.slice(2, 5).join(', ') || arr[0].display_name,
          lat,
          lng
        };
        if (mapMarker) mapMarker.setLatLng([lat, lng]);
        if (mapInstance) mapInstance.flyTo([lat, lng], 16, { duration: 0.55 });
        const tEl = $('#gexPinTitle');
        const sEl = $('#gexPinSub');
        if (tEl) tEl.textContent = state.tempPin.title;
        if (sEl) sEl.textContent = state.tempPin.sub;
      } else {
        showToast('Không tìm thấy địa chỉ, hãy chạm trực tiếp lên bản đồ');
      }
    } catch {
      showToast('Không thể tìm kiếm lúc này, hãy chạm lên bản đồ');
    }
  }

  function locateGps(mode) {
    if (state.gpsLoading) return;
    if (!('geolocation' in navigator)) {
      return showToast('Thiết bị không hỗ trợ định vị GPS');
    }
    state.gpsLoading = true;
    const gpsBtn = mode === 'home' ? $('#gexHomeGpsBtn') : $('#gexMapGpsBtn');
    if (gpsBtn) gpsBtn.classList.add('is-loading');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (mode === 'home') {
          const geo = await resolveLatLngText(lat, lng);
          state.gpsLoading = false;
          state.pickup.lat = lat;
          state.pickup.lng = lng;
          state.pickup.title = geo.title;
          state.pickup.sub = geo.sub;
          showToast(`Đã cập nhật điểm lấy hàng: ${geo.title}`);
        } else {
          state.gpsLoading = false;
          if (gpsBtn) gpsBtn.classList.remove('is-loading');
          await updatePinCoords(lat, lng, { fly: true });
          showToast(`Đã định vị: ${state.tempPin.title}`);
        }
      },
      (err) => {
        state.gpsLoading = false;
        if (gpsBtn) gpsBtn.classList.remove('is-loading');
        const msg = err && err.code === 1
          ? 'Vui lòng cấp quyền Vị trí (GPS) trên trình duyệt để định vị.'
          : 'Không lấy được tín hiệu GPS, hãy chạm bản đồ để chọn vị trí.';
        showToast(msg);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  function openActivityOrdersTab() {
    closeExpress();
    const tabBtn = document.querySelector('[data-tab="orders"]') || document.querySelector('[data-go="orders"]');
    if (tabBtn) tabBtn.click();
    if (typeof window.renderOrders === 'function') {
      try { window.renderOrders(); } catch {}
    }
  }

  /* ================== SỰ KIỆN ĐIỀU HƯỚNG ================== */
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-act]');
    if (!btn || $('#gnExpressWizard')?.style.display === 'none') return;
    const act = btn.dataset.act;

    if (act === 'exit') closeExpress();
    else if (act === 'close-toast') { state.toast = ''; render(); }
    else if (act === 'open-orders') { openActivityOrdersTab(); }
    else if (act === 'home-gps-pick') { e.stopPropagation(); locateGps('home'); }
    else if (act === 'back-step1') { state.returnStep = ''; state.step = 'step1_home'; render(); }
    else if (act === 'back-step2') { state.step = 'step2_map'; render(); }
    else if (act === 'back-step3') { state.step = 'step3_contact'; render(); }
    else if (act === 'back-step4') { state.step = 'step4_service'; render(); }
    else if (act === 'back-step5') { state.step = 'step5_detail'; render(); }

    else if (act === 'go-step2-drop') {
      state.returnStep = '';
      state.mapTarget = 'dropoff';
      state.tempPin = state.dropoff.title ? { ...state.dropoff } : { ...QUICK_PLACES[0] };
      state.step = 'step2_map';
      render();
    }
    else if (act === 'go-step2-pick') {
      state.returnStep = '';
      state.mapTarget = 'pickup';
      state.tempPin = { ...state.pickup };
      state.step = 'step2_map';
      render();
    }
    else if (act === 'quick-place') {
      const pl = QUICK_PLACES[Number(btn.dataset.idx)];
      if (pl) {
        state.returnStep = '';
        state.mapTarget = 'dropoff';
        state.tempPin = { title: pl.title, sub: pl.sub, lat: pl.lat, lng: pl.lng };
        state.step = 'step2_map';
        render();
      }
    }
    else if (act === 'swap-addr') {
      if (!state.dropoff.title) return showToast('Vui lòng chọn điểm đến trước');
      const tmp = { ...state.pickup }; state.pickup = { ...state.dropoff }; state.dropoff = tmp; render();
    }
    else if (act === 'search-map') searchMapAddress($('#gexMapSearchInput')?.value || '');
    else if (act === 'locate-gps') locateGps('map');
    else if (act === 'confirm-step2') {
      const target = state.mapTarget === 'dropoff' ? state.dropoff : state.pickup;
      target.title = state.tempPin.title; target.sub = state.tempPin.sub; target.lat = state.tempPin.lat; target.lng = state.tempPin.lng;
      state.step = 'step3_contact'; render();
    }
    else if (act === 'fill-my-contact') {
      let u = null;
      for (const k of ['gonow_user', 'gn_user', 'currentUser']) {
        try {
          const parsed = JSON.parse(localStorage.getItem(k) || 'null');
          if (parsed && (parsed.name || parsed.phone || parsed.email)) { u = parsed; break; }
        } catch {}
      }
      const target = state.mapTarget === 'dropoff' ? state.dropoff : state.pickup;
      target.name = (u && (u.name || u.displayName)) || state.pickup.name || 'Khách hàng GoNow';
      target.phone = (u && u.phone) || state.pickup.phone || '0343758848';
      render();
    }
    else if (act === 'confirm-step3') {
      const target = state.mapTarget === 'dropoff' ? state.dropoff : state.pickup;
      target.floor = $('#gexFloorIn')?.value.trim() || '';
      target.name = $('#gexNameIn')?.value.trim() || '';
      target.phone = $('#gexPhoneIn')?.value.trim() || '';
      target.note = $('#gexNoteIn')?.value.trim() || '';
      if (state.returnStep === 'step5_detail' && state.dropoff.title) {
        state.returnStep = '';
        state.step = 'step5_detail';
        render();
      } else if (state.mapTarget === 'pickup' && !state.dropoff.title) {
        state.mapTarget = 'dropoff';
        state.tempPin = { ...QUICK_PLACES[0] };
        state.step = 'step2_map';
        state.toast = 'Đã lưu điểm lấy hàng. Tiếp tục chọn điểm giao hàng!';
        render();
      } else {
        state.step = 'step4_service';
        if (state.promoActive) state.toast = 'Đã áp dụng ưu đãi!';
        render();
      }
    }
    else if (act === 'pick-service') {
      state.serviceId = btn.dataset.id;
      if (state.serviceId.startsWith('van_') && state.vehicleId === 'bike') state.vehicleId = 'van500';
      else if (!state.serviceId.startsWith('van_') && state.vehicleId !== 'bike') state.vehicleId = 'bike';
      render();
    }
    else if (act === 'confirm-step4') { state.step = 'step5_detail'; render(); }
    else if (act === 'edit-pickup') { state.returnStep = 'step5_detail'; state.mapTarget = 'pickup'; state.step = 'step3_contact'; render(); }
    else if (act === 'edit-dropoff') { state.returnStep = 'step5_detail'; state.mapTarget = 'dropoff'; state.step = 'step3_contact'; render(); }
    else if (act === 'open-vehicle-modal') { state.modal = 'vehicle'; render(); }
    else if (act === 'open-fare-modal') { state.modal = 'fare'; render(); }
    else if (act === 'close-modal') { state.modal = null; render(); }
    else if (act === 'pick-vehicle') { state.vehicleId = btn.dataset.id; state.modal = null; render(); }
    else if (act === 'go-step5b-item') { state.step = 'step5b_item'; render(); }
    else if (act === 'pick-size') { state.item.size = btn.dataset.val; render(); }
    else if (act === 'pick-cat') { state.item.cat = btn.dataset.val; render(); }
    else if (act === 'confirm-step5b') { state.item.confirmed = true; state.step = 'step5_detail'; render(); }
    else if (act === 'go-step6-review') { state.step = 'step6_review'; render(); }
    else if (act === 'toggle-promo') { state.promoActive = !state.promoActive; showToast(state.promoActive ? 'Đã áp dụng ưu đãi!' : 'Đã gỡ mã ưu đãi'); }
    else if (act === 'apply-promo-card') { state.promoActive = true; state.promoCode = btn.dataset.code; showToast('Đã áp dụng ưu đãi!'); }
    else if (act === 'select-van') { state.serviceId = 'van_priority'; state.vehicleId = 'van500'; state.mapTarget = 'dropoff'; state.tempPin = { ...QUICK_PLACES[0] }; state.step = 'step2_map'; render(); }
    else if (act === 'save-draft') showToast('Đã lưu đơn hàng vào mục nháp');
    else if (act === 'share-trip') showToast('Đã sao chép liên kết theo dõi đơn hàng!');
    else if (act === 'show-prohibited') { state.modal = 'prohibited'; render(); }
    else if (act === 'submit-order') createExpressOrder();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target && e.target.id === 'gexMapSearchInput') {
      e.preventDefault();
      searchMapAddress(e.target.value || '');
    }
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if ($('#gnExpressWizard')?.style.display === 'none') return;
    if (t.dataset.act === 'toggle-addon') {
      if (t.checked) state.addons.add(t.dataset.id); else state.addons.delete(t.dataset.id);
      render();
    }
    if (t.id === 'gexPhotoFile' && t.files?.[0]) {
      const r = new FileReader();
      r.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxW = 640;
          const scale = Math.min(1, maxW / img.width);
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          state.item.photo = canvas.toDataURL('image/jpeg', 0.78);
          render();
        };
        img.src = ev.target.result;
      };
      r.readAsDataURL(t.files[0]);
    }
  });

  document.addEventListener('input', e => {
    const t = e.target;
    if ($('#gnExpressWizard')?.style.display === 'none') return;
    if (t.id === 'gexFloorIn') {
      const target = state.mapTarget === 'dropoff' ? state.dropoff : state.pickup;
      target.floor = t.value;
      const cnt = $('#gexFloorCnt'); if (cnt) cnt.textContent = t.value.length;
    }
    if (t.id === 'gexNoteIn') {
      const target = state.mapTarget === 'dropoff' ? state.dropoff : state.pickup;
      target.note = t.value;
    }
    if (t.id === 'gexNameIn' || t.id === 'gexPhoneIn') {
      const target = state.mapTarget === 'dropoff' ? state.dropoff : state.pickup;
      if (t.id === 'gexNameIn') target.name = t.value;
      if (t.id === 'gexPhoneIn') target.phone = t.value;
      const valid = target.name.trim().length >= 2 && target.phone.trim().length >= 8;
      const btn = $('#gexContactConfirmBtn');
      const hint = $('#gexContactHint');
      if (btn) btn.disabled = !valid;
      if (hint) hint.style.display = valid ? 'none' : 'block';
    }
    if (t.id === 'gexWeightIn') {
      state.item.weight = t.value;
      const btn = $('#gexItemConfirmBtn');
      if (btn) btn.disabled = !(Number(state.item.weight) > 0 && Boolean(state.item.cat));
    }
  });

  function createExpressOrder() {
    const p = calcPricing();
    const now = Date.now();
    const orderId = 'EXP-' + Math.floor(100000 + Math.random() * 900000);
    const uid = (typeof window.myUid === 'function' ? window.myUid() : '') || '';
    const newOrder = {
      id: orderId,
      uid,
      type: 'ride',
      subType: 'express',
      service: `GoNow Express • ${p.svc.name} (${p.veh.name})`,
      serviceName: `GoNow Express • ${p.svc.name}`,
      title: `Giao hàng ${p.svc.name}: ${state.pickup.title} → ${state.dropoff.title}`,
      from: state.pickup.title,
      to: state.dropoff.title,
      detail: [
        `${state.pickup.title} → ${state.dropoff.title}`,
        `📦 ${p.svc.name} (${p.veh.name}) • Cỡ ${state.item.size} • ${state.item.weight}kg • ${state.item.cat}`
      ],
      customer: `Gửi: ${state.pickup.name} (${state.pickup.phone}) → Nhận: ${state.dropoff.name} (${state.dropoff.phone})`,
      receiver: `${state.dropoff.name} (${state.dropoff.phone})`,
      itemSummary: `Cỡ ${state.item.size} • ${state.item.weight}kg • ${state.item.cat}`,
      packagePhoto: state.item.photo || '',
      total: p.finalTotal,
      price: p.finalTotal,
      pay: state.addons.has('cod') ? `Thu hộ COD (${money(p.finalTotal)})` : `Tiền mặt (${money(p.finalTotal)})`,
      status: 0,
      statusText: 'Đang tìm tài xế nhận đơn',
      cancelled: false,
      createdAt: new Date(now).toLocaleString('vi-VN'),
      ts: now,
      upd: now
    };

    ['gonow_orders', 'gn_orders', 'orders'].forEach(key => {
      try {
        const list = JSON.parse(localStorage.getItem(key) || '[]');
        if (Array.isArray(list)) {
          list.unshift(newOrder);
          localStorage.setItem(key, JSON.stringify(list));
        }
      } catch {}
    });

    if (typeof window.orders !== 'undefined' && Array.isArray(window.orders)) {
      window.orders.unshift(newOrder);
    }

    try {
      const driverQueue = JSON.parse(localStorage.getItem('gn_driver_requests') || '[]');
      driverQueue.unshift({
        ...newOrder,
        broadcastMessage: `CUỐC GIAO HÀNG MỚI (${money(p.finalTotal)}) | Nhận tại: ${state.pickup.title} → Giao đến: ${state.dropoff.title}`,
        pickupAddress: state.pickup.title,
        dropoffAddress: state.dropoff.title,
        acceptedBy: null
      });
      localStorage.setItem('gn_driver_requests', JSON.stringify(driverQueue));
    } catch {}

    try {
      const bc = new BroadcastChannel('gonow_driver_channel');
      bc.postMessage({ type: 'NEW_EXPRESS_ORDER', order: newOrder });
    } catch {}

    if (typeof window.renderOrders === 'function') { try { window.renderOrders(); } catch {} }
    if (typeof window.renderAccount === 'function') { try { window.renderAccount(); } catch {} }

    const overlay = document.createElement('div');
    overlay.className = 'gexSuccessOverlay';
    overlay.style.zIndex = '100000';
    overlay.innerHTML = `
      <div class="gexSuccessCard">
        <div class="gexCheckWrap"><div class="gexRadarRing"></div><div class="gexCheckCircle">✓</div></div>
        <h3 style="margin:0 0 6px;font-size:21px;font-weight:800">Đặt giao hàng thành công!</h3>
        <p style="margin:0;color:#475569;font-size:14px">Mã đơn <b>#${orderId}</b> • Cước phí <b>${money(p.finalTotal)}</b></p>
        <div class="gexDriverPingBadge"><span class="gexPingDot"></span><span>Đang kết nối tài xế ${esc(p.veh.name)} gần bạn...</span></div>
        <button type="button" class="gexPrimaryBtn" id="gexDoneGoOrders">Theo dõi đơn hàng</button>
      </div>`;
    document.body.appendChild(overlay);
    $('#gexDoneGoOrders', overlay).onclick = () => {
      overlay.remove();
      openActivityOrdersTab();
    };
  }

  function openExpress() {
    state.step = 'step1_home';
    state.modal = null;
    const root = ensureRoot();
    root.style.display = 'flex';
    document.body.classList.add('noScroll');
    render();
  }

  function closeExpress() {
    const root = $('#gnExpressWizard');
    if (root) root.style.display = 'none';
    document.body.classList.remove('noScroll');
  }

  // Chặn mọi nút bấm mở giao diện Express cũ và chuyển sang giao diện từng trang mới
  document.addEventListener('click', e => {
    const trigger = e.target.closest('button, a, [data-go], [data-svc], .qk, .navIt');
    if (!trigger || trigger.closest('#gnExpressWizard')) return;
    const txt = trigger.textContent.trim().toLowerCase();
    const go = (trigger.dataset.go || trigger.dataset.svc || '').toLowerCase();
    if (go === 'express' || txt === 'giao hàng' || txt.includes('giao hàng')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openExpress();
    }
  }, true);

  // Nếu trang Express cũ vô tình mở lên, tự động chuyển sang giao diện từng trang mới
  const obs = new MutationObserver(() => {
    const oldView = document.querySelector('#view-express, #expressView, .express-page');
    if (oldView && !oldView.hidden && oldView.offsetParent !== null) {
      oldView.hidden = true;
      openExpress();
    }
  });
  obs.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['hidden', 'class', 'style'] });

  window.openGoExpress = openExpress;
})();

