// [AI] Tích hợp bản đồ OpenStreetMap (Leaflet.js + Nominatim API + OSRM Routing) phong cách Grab cho GoNow.
// Hoạt động hoàn toàn miễn phí, không dùng API key trả phí.
// Mặc định hiển thị tại TP. Hồ Chí Minh (10.7769, 106.7009), mức zoom 15.
(function fixRideFlowUI() {
  const _$ = (id) => document.getElementById(id);
  const _esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const _ico = (src, alt = '', cls = '') =>
    `<img src="${src}" alt="${_esc(alt)}"${cls ? ` class="${cls}"` : ''} referrerpolicy="no-referrer">`;

  /* --------------------------------------------------------------------------
     1. DỮ LIỆU JSON MẪU CÁC ĐIỂM GHIM NỔI BẬT TẠI TP. HỒ CHÍ MINH
     Mỗi điểm gồm: tên địa điểm, địa chỉ, vĩ độ (lat), kinh độ (lng), mô tả
     -------------------------------------------------------------------------- */
  const SAMPLE_PLACES = [
    {
      id: 'ben-thanh',
      name: 'Chợ Bến Thành',
      address: 'Đường Lê Lợi, Phường Bến Thành, Quận 1, TP. Hồ Chí Minh',
      lat: 10.7725,
      lng: 106.6980,
      description: 'Biểu tượng trung tâm Quận 1, thuận tiện bắt GoBike & GoCar đi mọi hướng.',
      icon: '🏛️',
      hot: true
    },
    {
      id: 'nguyen-hue',
      name: 'Phố đi bộ Nguyễn Huệ',
      address: 'Đường Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
      lat: 10.7734,
      lng: 106.7037,
      description: 'Khu vực trung tâm sôi động, điểm đón/trả khách phổ biến nhất TP.HCM.',
      icon: '🌆',
      hot: true
    },
    {
      id: 'nha-tho-duc-ba',
      name: 'Nhà thờ Đức Bà Sài Gòn',
      address: '01 Công xã Paris, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
      lat: 10.7798,
      lng: 106.6990,
      description: 'Điểm tham quan nổi tiếng cạnh Bưu điện Thành phố, nhiều tài xế túc trực.',
      icon: '⛪',
      hot: false
    },
    {
      id: 'dinh-doc-lap',
      name: 'Dinh Độc Lập',
      address: '135 Nam Kỳ Khởi Nghĩa, Phường Bến Thành, Quận 1, TP. Hồ Chí Minh',
      lat: 10.7769,
      lng: 106.6953,
      description: 'Khuôn viên trung tâm thoáng rộng, dễ dàng hẹn tài xế đón ngay cổng chính.',
      icon: '🏰',
      hot: false
    },
    {
      id: 'landmark-81',
      name: 'Landmark 81',
      address: '720A Điện Biên Phủ, Phường 22, Quận Bình Thạnh, TP. Hồ Chí Minh',
      lat: 10.7950,
      lng: 106.7218,
      description: 'Tòa nhà cao nhất Việt Nam & Vinhomes Central Park, điểm đón sảnh TTTM.',
      icon: '🏙️',
      hot: true
    },
    {
      id: 'crescent-mall',
      name: 'Crescent Mall Quận 7',
      address: '101 Tôn Dật Tiên, Phường Tân Phú, Quận 7, TP. Hồ Chí Minh',
      lat: 10.7289,
      lng: 106.7191,
      description: 'Trung tâm thương mại Phú Mỹ Hưng, thuận tiện di chuyển khu Nam Sài Gòn.',
      icon: '🛍️',
      hot: false
    },
    {
      id: 'tan-son-nhat',
      name: 'Sân bay Tân Sơn Nhất',
      address: 'Đường Trường Sơn, Phường 2, Quận Tân Bình, TP. Hồ Chí Minh',
      lat: 10.8185,
      lng: 106.6588,
      description: 'Ga Quốc nội & Quốc tế, hỗ trợ đặt lịch đón trước giờ bay.',
      icon: '✈️',
      hot: true
    },
    {
      id: 'khtn-q5',
      name: 'ĐH Khoa học Tự nhiên',
      address: '227 Nguyễn Văn Cừ, Phường 4, Quận 5, TP. Hồ Chí Minh',
      lat: 10.7629,
      lng: 106.6822,
      description: 'Cổng chính Nguyễn Văn Cừ, khu vực đông sinh viên và tuyến xe buýt.',
      icon: '🎓',
      hot: false
    }
  ];
  window.GN_SAMPLE_PLACES = SAMPLE_PLACES;

  /* --------------------------------------------------------------------------
     2. TRẠNG THÁI DÙNG CHUNG CHO LUỒNG ĐẶT XE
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
  rf.recents = Array.isArray(rf.recents) ? rf.recents : SAMPLE_PLACES.slice(0, 5).map(p => ({
    name: p.name,
    address: p.address,
    lat: p.lat,
    lng: p.lng,
    description: p.description
  }));

  // Tọa độ mặc định: Trung tâm TP. Hồ Chí Minh, mức zoom 15
  const CENTER = (typeof DEFAULT_CENTER !== 'undefined' && Array.isArray(DEFAULT_CENTER))
    ? DEFAULT_CENTER
    : [10.7769, 106.7009];
  const DEFAULT_ZOOM = 15;

  // Quản lý các instance bản đồ Leaflet để dọn dẹp sạch khi chuyển bước
  let _homeMapCtx = null;
  let _pinMapCtx = null;
  let _quoteMapCtx = null;
  let _pinGeoSeq = 0;
  let _routeSeq = 0;
  let _searchDebounce = null;
  let _searchSeq = 0;
  let _liveNomResults = [];
  let _homeOsmResults = [];
  let _pinOsmResults = [];
  const _osmSearchCache = new Map();

  function _destroyMapCtx(ctx) {
    if (!ctx) return null;
    if (ctx.vehTimer) clearInterval(ctx.vehTimer);
    if (ctx.map) {
      try { ctx.map.remove(); } catch {}
    }
    return null;
  }

  function _destroyAllRideMaps() {
    _homeMapCtx = _destroyMapCtx(_homeMapCtx);
    _pinMapCtx = _destroyMapCtx(_pinMapCtx);
    _quoteMapCtx = _destroyMapCtx(_quoteMapCtx);
  }

  function _attachOsmTiles(map) {
    if (typeof window.gnAttachMapTiles === 'function') {
      return window.gnAttachMapTiles(map, { maxZoom: 19, attribution: '© OpenStreetMap contributors' });
    }
    return L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      subdomains: 'abc',
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);
  }

  /* --------------------------------------------------------------------------
     3. DỊCH VỤ OPENSTREETMAP MIỄN PHÍ: NOMINATIM / PHOTON / OSRM
     -------------------------------------------------------------------------- */
  // Tìm kiếm địa chỉ miễn phí qua Nominatim API (fallback sang Photon API nếu cần)
  async function _searchOsmAddresses(query) {
    const q = String(query || '').trim();
    if (q.length < 2) return [];
    const cacheKey = q.toLowerCase();
    if (_osmSearchCache.has(cacheKey)) return _osmSearchCache.get(cacheKey);

    const biasedQ = /hồ chí minh|tp\.?\s*hcm|sài gòn|vietnam|việt nam/i.test(q) ? q : `${q}, TP. Hồ Chí Minh`;
    let results = [];

    // 1. Ưu tiên Nominatim OpenStreetMap Search API
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(biasedQ)}&countrycodes=vn&limit=6&addressdetails=1&accept-language=vi`;
      const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length) {
          results = data.map((item) => {
            const parts = String(item.display_name || '').split(',').map(x => x.trim()).filter(Boolean);
            const name = item.name || parts[0] || q;
            const addr = parts.filter(x => x !== 'Việt Nam' && !/^\d{4,6}$/.test(x)).slice(0, 4).join(', ');
            return {
              name,
              address: addr || item.display_name || q,
              lat: Number(item.lat),
              lng: Number(item.lon),
              description: item.type ? `Kết quả OpenStreetMap (${item.type})` : 'Địa điểm trên OpenStreetMap'
            };
          }).filter(x => Number.isFinite(x.lat) && Number.isFinite(x.lng));
        }
      }
    } catch {}

    // 2. Fallback sang Photon API (cũng dùng dữ liệu OpenStreetMap, miễn phí)
    if (!results.length) {
      try {
        const pUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lat=${CENTER[0]}&lon=${CENTER[1]}`;
        const pRes = await fetch(pUrl);
        if (pRes.ok) {
          const pData = await pRes.json();
          const feats = Array.isArray(pData?.features) ? pData.features : [];
          results = feats
            .filter(f => !f.properties?.countrycode || f.properties.countrycode === 'VN')
            .map((f) => {
              const pr = f.properties || {};
              const name = pr.name || [pr.housenumber, pr.street].filter(Boolean).join(' ') || q;
              const addr = [
                pr.name && pr.street ? [pr.housenumber, pr.street].filter(Boolean).join(' ') : '',
                pr.district,
                pr.city || pr.state || 'TP. Hồ Chí Minh'
              ].filter(Boolean).join(', ');
              return {
                name,
                address: addr || 'TP. Hồ Chí Minh',
                lat: Number(f.geometry?.coordinates?.[1]),
                lng: Number(f.geometry?.coordinates?.[0]),
                description: 'Địa điểm tìm qua OpenStreetMap Photon'
              };
            }).filter(x => Number.isFinite(x.lat) && Number.isFinite(x.lng));
        }
      } catch {}
    }

    if (results.length) _osmSearchCache.set(cacheKey, results);
    return results;
  }

  // Dịch ngược tọa độ -> tên đường/địa chỉ tiếng Việt qua Nominatim Reverse API
  async function _reverseGeocode(lat, lng) {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&accept-language=vi`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.display_name) {
          const parts = data.display_name
            .split(',')
            .map(s => s.trim())
            .filter(x => x && x !== 'Việt Nam' && !/^\d{4,6}$/.test(x));
          return {
            name: parts.slice(0, 2).join(', ') || 'Vị trí đã ghim',
            address: parts.slice(0, 4).join(', ') || data.display_name
          };
        }
      }
    } catch {}
    return {
      name: 'Vị trí đã ghim trên bản đồ',
      address: `Tọa độ: ${lat.toFixed(5)}, ${lng.toFixed(5)}`
    };
  }

  // Tính lộ trình đi đường thực tế trên OpenStreetMap bằng OSRM API
  async function _fetchOsrmRoute(orig, dest) {
    const url = `https://router.project-osrm.org/route/v1/driving/${orig.lng},${orig.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('OSRM HTTP ' + res.status);
    const data = await res.json();
    if (data.code !== 'Ok' || !data.routes || !data.routes[0]) throw new Error('OSRM empty');
    const rt = data.routes[0];
    const coords = (rt.geometry?.coordinates || []).map(([lng, lat]) => [lat, lng]);
    return {
      km: Math.max(0.5, rt.distance / 1000),
      durationMin: Math.max(3, Math.round(rt.duration / 60)),
      coords
    };
  }

  /* --------------------------------------------------------------------------
     4. RENDER CÁC BƯỚC ĐẶT XE PHONG CÁCH GRAB + OPENSTREETMAP
     -------------------------------------------------------------------------- */
  window.renderRideFlow = function () {
    const rideSec = _$('ride');
    if (!rideSec) return;
    if (rideSec.hidden && !document.body.classList.contains('ride-on')) return;
    rideSec.hidden = false;
    const box = _$('rideFlowBox');
    if (!box) return;

    const step = rf.step || 'home';
    box.classList.toggle('isMap', step === 'pin' || step === 'quote');

    _destroyAllRideMaps();

    if (step === 'home') return _renderHome(box);
    if (step === 'search') return _renderSearch(box);
    if (step === 'pin') return _renderPin(box);
    if (step === 'quote') return _renderQuote(box);
  };

  // Tạo nội dung HTML cho Popup thông tin điểm ghim phong cách Grab
  function _buildPoiPopupHtml(poi, idxRef) {
    const badge = poi.description || 'Địa điểm gợi ý trên bản đồ OpenStreetMap';
    return `
      <div>
        <div class="grbPopCardTitle">${poi.icon ? poi.icon + ' ' : '📍 '}${_esc(poi.name)}</div>
        <div class="grbPopCardAddr">${_esc(poi.address)}</div>
        <div class="grbPopCardDesc">${_esc(badge)}<br><small>Vĩ độ: ${Number(poi.lat).toFixed(4)} • Kinh độ: ${Number(poi.lng).toFixed(4)}</small></div>
        <div class="grbPopCardActs">
          <button type="button" class="grbPopCardBtn" onclick="rfMapPickPoi(${idxRef}, 'pickup')">Đón tại đây</button>
          <button type="button" class="grbPopCardBtn is-pri" onclick="rfMapPickPoi(${idxRef}, 'dropoff')">Đi đến đây</button>
        </div>
      </div>
    `;
  }

  // Tạo vài xe tài xế GoBike/GoCar quanh tọa độ để bản đồ giống Grab
  function _spawnNearbyVehicles(map, centerLat, centerLng) {
    if (!map || typeof L === 'undefined') return { timer: null };
    const offsets = [
      { dLat: 0.0028, dLng: -0.0032, ico: '🛵' },
      { dLat: -0.0021, dLng: 0.0036, ico: '🚗' },
      { dLat: 0.0034, dLng: 0.0024, ico: '🛵' },
      { dLat: -0.0030, dLng: -0.0022, ico: '🚗' }
    ];
    const markers = offsets.map((o) => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="grbVehMapDot">${o.ico}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      return L.marker([centerLat + o.dLat, centerLng + o.dLng], { icon, interactive: false }).addTo(map);
    });
    let tick = 0;
    const timer = setInterval(() => {
      if (!map || !map._container || !map._container.isConnected) return clearInterval(timer);
      tick += 0.35;
      markers.forEach((mk, idx) => {
        const base = offsets[idx];
        const lat = centerLat + base.dLat + Math.sin(tick + idx * 1.4) * 0.00055;
        const lng = centerLng + base.dLng + Math.cos(tick + idx * 1.1) * 0.00055;
        mk.setLatLng([lat, lng]);
      });
    }, 1800);
    return { timer };
  }

  /* BƯỚC 1: MÀN HÌNH CHÍNH ĐẶT XE VỚI BẢN ĐỒ OPENSTREETMAP MẶC ĐỊNH ZOOM 15 */
  function _renderHome(box) {
    const list = rf.saved.concat(rf.recents).slice(0, 5);
    const curPkName = rf.pickup ? rf.pickup.name : 'TP. Hồ Chí Minh (Chưa bật GPS)';
    const homeGuard = (window.gnRideGuard && typeof window.gnRideGuard.getBannerCheck === 'function')
      ? window.gnRideGuard.getBannerCheck('home', rf)
      : null;
    const homeBannerHtml = (homeGuard && !homeGuard.ok && window.gnRideGuard.renderBannerHtml)
      ? window.gnRideGuard.renderBannerHtml(homeGuard)
      : '';

    box.innerHTML = `
      <div class="grbWrap">
        <!-- KHUNG BẢN ĐỒ OPENSTREETMAP TRỰC QUAN GIỐNG GRAB -->
        <div class="grbHomeMapStage">
          <div id="gfHomeMapHost" class="grbHomeMapCanvas"></div>

          <!-- Lớp điều khiển nổi phía trên bản đồ: Quay lại + GPS + Thanh tìm kiếm Nominatim -->
          <div class="grbHomeMapOverlayTop">
            <div class="grbHomeMapNavRow">
              <button class="grbCircleBtn" type="button" onclick="goFoodTab()" title="Quay lại">←</button>
              <div class="grbGpsPill" style="background:rgba(15,23,42,0.78);border-color:rgba(255,255,255,0.28);" onclick="rfRequestCurrentGPS(true)">
                ${_ico('images/icons/gps.png', 'GPS', 'grbGpsPillIco' + (rf.gpsLoading ? ' is-spin' : ''))}
                <span class="grbGpsText">${rf.gpsLoading ? 'Đang định vị GPS...' : _esc(curPkName)}</span>
                <span class="grbGpsAction">${rf.gpsLoading ? 'Đang dò' : 'Vị trí tôi'}</span>
              </div>
            </div>

            <div class="grbOsmSearchWrap">
              <form class="grbOsmSearchBar" onsubmit="event.preventDefault(); rfHomeSearchOsm()">
                <span class="grbDotBlue" aria-hidden="true"></span>
                <input id="gfHomeOsmInput" type="search" autocomplete="off" placeholder="Tìm đường, địa điểm ở TP.HCM (OpenStreetMap)..." oninput="rfHomeSuggestOsm(this.value)">
                <button type="submit" class="grbOsmSearchGo">Tìm</button>
              </form>
              <div id="gfHomeOsmDrop" class="grbOsmDrop" hidden></div>
            </div>
          </div>

          <span class="grbMapSourceBadge">🗺️ OpenStreetMap • TP.HCM</span>

          <!-- Các nút nổi góc phải bản đồ: Vị trí của tôi + Phóng to/Thu nhỏ -->
          <div class="grbMapFabStack">
            <button type="button" id="gfHomeLocateBtn" class="grbMapFabBtn is-locate ${rf.gpsLoading ? 'is-loading' : ''}" title="Vị trí của tôi" onclick="rfRequestCurrentGPS(true)">
              ${_ico('images/icons/gps.png', 'Vị trí của tôi')}
            </button>
            <button type="button" class="grbMapFabBtn" title="Phóng to" onclick="rfHomeMapZoom(1)">+</button>
            <button type="button" class="grbMapFabBtn" title="Thu nhỏ" onclick="rfHomeMapZoom(-1)">−</button>
          </div>
        </div>

        <!-- THẺ ĐẶT XE NỔI PHÍA DƯỚI BẢN ĐỒ -->
        <div class="grbHomeFloatingPanel">
          <div class="grbHomeHeadingRow">
            <h1 class="grbHomeHeadingTitle">Di chuyển cùng GoNow</h1>
            <span class="grbHomeHeadingSub">${SAMPLE_PLACES.length} điểm ghim gợi ý</span>
          </div>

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
            <button type="button" class="grbChipItem" onclick="rfOpenPin()">
              📍 Ghim bản đồ
            </button>
          </div>
        </div>

        <div class="grbBody">
          ${homeBannerHtml}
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

          <div class="grbSecTitle">Điểm đến phổ biến tại TP.HCM (chạm để đặt xe)</div>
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

    _mountHomeOsmMap();
    if (window.gnRideGuard && typeof window.gnRideGuard.bindLiveTimers === 'function') {
      window.gnRideGuard.bindLiveTimers();
    }
  }

  // Khởi tạo bản đồ OpenStreetMap màn hình chính tại TP.HCM (10.7769, 106.7009), zoom 15
  function _mountHomeOsmMap() {
    const host = _$('gfHomeMapHost');
    if (!host) return;
    if (typeof L === 'undefined') {
      host.innerHTML = `<div style="height:100%;display:grid;place-items:center;color:#475569;font-size:13px;padding:16px;text-align:center;">Đang tải bản đồ OpenStreetMap...</div>`;
      return;
    }

    const focusPt = rf.pickup && rf.pickup.lat != null ? [rf.pickup.lat, rf.pickup.lng] : CENTER;
    const map = L.map(host, { zoomControl: false }).setView(focusPt, DEFAULT_ZOOM);
    _attachOsmTiles(map);

    // Gắn toàn bộ danh sách điểm ghim JSON mẫu (Popup thông tin khi click)
    SAMPLE_PLACES.forEach((poi, idx) => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="grbPoiPin ${poi.hot ? 'is-hot' : ''}">${poi.icon || '📍'}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -14]
      });
      const mk = L.marker([poi.lat, poi.lng], { icon }).addTo(map);
      mk.bindPopup(_buildPoiPopupHtml(poi, idx));
    });

    // Nếu đã có vị trí của tôi -> hiển thị marker radar xanh
    let userMarker = null;
    let userCircle = null;
    if (rf.pickup && rf.pickup.lat != null) {
      userMarker = L.marker([rf.pickup.lat, rf.pickup.lng], {
        icon: L.divIcon({ className: '', html: '<div class="grbUserPulse"></div>', iconSize: [18, 18], iconAnchor: [9, 9] })
      }).addTo(map).bindPopup(`
        <div class="grbPopCardTitle">🔵 Vị trí đón của bạn</div>
        <div class="grbPopCardAddr">${_esc(rf.pickup.name)} — ${_esc(rf.pickup.address)}</div>
      `);
      userCircle = L.circle([rf.pickup.lat, rf.pickup.lng], {
        radius: 110,
        color: '#0052cc',
        fillColor: '#3b82f6',
        fillOpacity: 0.14,
        weight: 1.5
      }).addTo(map);
    }

    const veh = _spawnNearbyVehicles(map, focusPt[0], focusPt[1]);
    _homeMapCtx = { map, userMarker, userCircle, searchMarker: null, vehTimer: veh.timer };
    window._rideMap = map;

    setTimeout(() => { try { map.invalidateSize(); } catch {} }, 120);
  }

  window.rfHomeMapZoom = (delta) => {
    if (_homeMapCtx && _homeMapCtx.map) {
      _homeMapCtx.map.setZoom(_homeMapCtx.map.getZoom() + delta);
    }
  };

  // Chọn điểm từ Popup của Marker JSON mẫu hoặc kết quả tìm kiếm
  window._gnTempPopupPois = [];
  window.rfMapPickPoi = (idxRef, target) => {
    const poi = idxRef >= 1000
      ? window._gnTempPopupPois[idxRef - 1000]
      : SAMPLE_PLACES[idxRef];
    if (!poi) return;
    const pt = { name: poi.name, address: poi.address, lat: Number(poi.lat), lng: Number(poi.lng) };
    if (target === 'pickup') {
      rf.pickup = pt;
      _showMiniToast(`🔵 Đã đặt điểm đón: ${pt.name}`);
      if (rf.step === 'pin') {
        rf.pinPoint = { ...pt };
        renderRideFlow();
      } else if (rf.dropoff) {
        rf.step = 'quote';
        renderRideFlow();
      } else {
        renderRideFlow();
      }
    } else {
      rf.dropoff = pt;
      if (!rf.pickup) rf.pickup = { name: 'Trung tâm TP. Hồ Chí Minh', address: 'Quận 1, TP. Hồ Chí Minh', lat: CENTER[0], lng: CENTER[1] };
      rf.step = 'quote';
      renderRideFlow();
    }
  };

  function _placeHomeSearchMarker(poi) {
    if (!_homeMapCtx || !_homeMapCtx.map) return;
    const map = _homeMapCtx.map;
    if (_homeMapCtx.searchMarker) {
      try { _homeMapCtx.searchMarker.remove(); } catch {}
    }
    const idxSlot = 1000 + window._gnTempPopupPois.length;
    window._gnTempPopupPois.push(poi);
    const mk = L.marker([poi.lat, poi.lng], {
      icon: _makePinIcon(false)
    }).addTo(map);
    mk.bindPopup(_buildPoiPopupHtml(poi, idxSlot));
    map.flyTo([poi.lat, poi.lng], 16, { duration: 0.7 });
    setTimeout(() => { try { mk.openPopup(); } catch {} }, 380);
    _homeMapCtx.searchMarker = mk;
  }

  let _homeSugTimer = null;
  let _homeSugSeq = 0;
  window.rfHomeSuggestOsm = (val) => {
    const drop = _$('gfHomeOsmDrop');
    if (!drop) return;
    const q = String(val || '').trim();
    if (q.length < 2) {
      drop.hidden = true;
      return;
    }
    clearTimeout(_homeSugTimer);
    _homeSugTimer = setTimeout(async () => {
      const seq = ++_homeSugSeq;
      drop.hidden = false;
      drop.innerHTML = `<div class="grbOsmDropEmpty">Đang tìm "${_esc(q)}" trên OpenStreetMap...</div>`;
      const res = await _searchOsmAddresses(q);
      if (seq !== _homeSugSeq || !_$('gfHomeOsmDrop')) return;
      _homeOsmResults = res;
      if (!res.length) {
        drop.innerHTML = `<div class="grbOsmDropEmpty">Không tìm thấy địa điểm phù hợp. Hãy thử gõ thêm tên quận.</div>`;
        return;
      }
      drop.innerHTML = res.map((r, i) => `
        <button type="button" class="grbOsmDropItem" onclick="rfPickOsmHome(${i})">
          <span>📍</span>
          <div>
            <div class="grbOsmDropTitle">${_esc(r.name)}</div>
            <div class="grbOsmDropSub">${_esc(r.address)}</div>
          </div>
        </button>
      `).join('');
    }, 400);
  };

  window.rfPickOsmHome = (i) => {
    const item = _homeOsmResults[i];
    const drop = _$('gfHomeOsmDrop');
    const inp = _$('gfHomeOsmInput');
    if (drop) drop.hidden = true;
    if (!item) return;
    if (inp) inp.value = item.name;
    _placeHomeSearchMarker(item);
  };

  window.rfHomeSearchOsm = async () => {
    const inp = _$('gfHomeOsmInput');
    const drop = _$('gfHomeOsmDrop');
    if (!inp) return;
    const q = inp.value.trim();
    if (!q) return _showMiniToast('Hãy nhập tên đường hoặc địa điểm cần tìm');
    if (drop) drop.hidden = true;
    _showMiniToast('🔍 Đang tìm trên OpenStreetMap...');
    const res = await _searchOsmAddresses(q);
    if (!res.length) {
      return _showMiniToast('Không tìm thấy địa điểm này trên OpenStreetMap');
    }
    _homeOsmResults = res;
    _placeHomeSearchMarker(res[0]);
  };

  /* BƯỚC 2: NHẬP ĐIỂM ĐÓN / ĐIỂM ĐẾN + TÌM KIẾM THẬT QUA NOMINATIM API */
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
                <input id="gfInputPickup" class="grbInput" type="text" autocomplete="off" value="${_esc(pkVal)}" placeholder="Nhập điểm đón của bạn..." onfocus="rfFocusInput('pickup')" oninput="rfOnType('pickup', this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault(); rfUseTypedAddress();}">
                <button type="button" class="grbGpsIconBtn" title="Dùng vị trí hiện tại (GPS)" onclick="rfRequestCurrentGPS(false)">
                  ${_ico('images/icons/gps.png', 'GPS')}
                </button>
                <button id="gfClrPickup" type="button" class="grbClrBtn" style="display:${pkVal ? 'inline-grid' : 'none'}" onclick="rfClearPt('pickup')" title="Xóa điểm đón">✕</button>
              </div>
              <div class="grbInputSep"></div>
              <div id="gfRowDropoff" class="grbInputWrap ${rf.focus === 'dropoff' ? 'isFocus' : ''}">
                <input id="gfInputDropoff" class="grbInput" type="text" autocomplete="off" value="${_esc(dfVal)}" placeholder="Bạn muốn đến đâu?" onfocus="rfFocusInput('dropoff')" oninput="rfOnType('dropoff', this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault(); rfUseTypedAddress();}">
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
          <button type="button" class="grbMapBtn" onclick="rfOpenPin()">${_ico('images/quick/6.png?v=2', 'Bản đồ')} Chọn điểm trên OpenStreetMap</button>
        </div>
      </div>
    `;

    _updateSuggestionList(false);

    setTimeout(() => {
      const targetInp = rf.focus === 'pickup' ? _$('gfInputPickup') : _$('gfInputDropoff');
      if (targetInp) {
        targetInp.focus();
        const len = targetInp.value.length;
        try { targetInp.setSelectionRange(len, len); } catch {}
      }
    }, 10);
  }

  function _updateSuggestionList(isLoadingOsm) {
    const container = _$('gfSugListContainer');
    if (!container) return;

    const pool = rf.subTab === 'saved' ? rf.saved : rf.recents;
    const q = (rf.query || '').trim();
    const qLow = q.toLowerCase();
    const filtered = qLow ? pool.filter(x => (x.name + ' ' + x.address).toLowerCase().includes(qLow)) : pool;
    const origin = rf.pickup && rf.pickup.lat != null ? rf.pickup : { lat: CENTER[0], lng: CENTER[1] };

    let osmHtml = '';
    if (q.length >= 2) {
      if (isLoadingOsm) {
        osmHtml += `<div class="grbEmpty" style="padding:14px;">🔍 Đang tìm "${_esc(q)}" trên OpenStreetMap...</div>`;
      } else if (_liveNomResults.length) {
        osmHtml += _liveNomResults.map((p, idx) => {
          const km = _calcKm(origin, p);
          return `
            <div class="grbPlaceRow" style="background:#f8fbff;" onclick="rfSelectNomSug(${idx})">
              <div class="grbPlaceIcon" style="background:#ebf3ff;border-color:#93c5fd;">📍</div>
              <div class="grbPlaceInfo">
                <div class="grbPlaceName">${_esc(p.name)}</div>
                <div class="grbPlaceAddr">${_esc(p.address)}</div>
              </div>
              <span class="grbPlaceDist">${km.toFixed(1)} km</span>
            </div>
          `;
        }).join('');
      }

      osmHtml += `
        <div class="grbPlaceRow" style="background:#ebf3ff;" onclick="rfUseTypedAddress()">
          <div class="grbPlaceIcon" style="background:#0052cc;border-color:#0052cc;color:#fff;">🔍</div>
          <div class="grbPlaceInfo">
            <div class="grbPlaceName">Tìm & chọn địa chỉ: "${_esc(q)}"</div>
            <div class="grbPlaceAddr">Tự động định vị tọa độ thực qua OpenStreetMap Nominatim</div>
          </div>
          <span class="grbArrow">›</span>
        </div>
      `;
    }

    const localHtml = filtered.map((p) => {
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
    }).join('');

    container.innerHTML = osmHtml + localHtml + (
      (!osmHtml && !localHtml)
        ? `<div class="grbEmpty">Nhập tên đường, địa điểm hoặc bấm "Chọn điểm trên OpenStreetMap" bên dưới.</div>`
        : ''
    );
  }

  /* BƯỚC 3: GHIM BẢN ĐỒ OPENSTREETMAP (ZOOM 15 + THANH TÌM KIẾM + ĐIỂM GHIM JSON MẪU + GPS) */
  function _renderPin(box) {
    const isPk = rf.pinTarget === 'pickup';
    const pt = rf.pinPoint || { lat: CENTER[0], lng: CENTER[1], name: 'Trung tâm TP. Hồ Chí Minh', address: 'Chạm hoặc kéo ghim trên bản đồ' };
    box.innerHTML = `
      <div class="grbMapTopBar">
        <button type="button" class="grbCircleBtn" title="Quay lại" onclick="rfStepBack()">←</button>
        <div class="grbPinSearchWrap">
          <form class="grbPinSearchRow" onsubmit="event.preventDefault(); rfPinSearchOsm()">
            <span class="${isPk ? 'grbDotBlue' : 'grbDotRed'}"></span>
            <input id="gfPinOsmInput" type="search" autocomplete="off" placeholder="${isPk ? 'Tìm điểm đón trên OpenStreetMap...' : 'Tìm điểm đến trên OpenStreetMap...'}" oninput="rfPinSuggestOsm(this.value)">
            <button type="submit" class="grbPinSearchGo">Tìm</button>
          </form>
          <div id="gfPinOsmDrop" class="grbOsmDrop" hidden></div>
        </div>
      </div>

      <div class="grbMapHintPill">Chạm bản đồ, kéo ghim hoặc tìm địa chỉ để di chuyển</div>
      <button type="button" id="gfPinGpsFab" class="grbMapGpsFab ${rf.gpsLoading ? 'is-loading' : ''}" title="Vị trí của tôi" onclick="rfRequestCurrentGPS(false)">
        ${_ico('images/icons/gps.png', 'Vị trí của tôi')}
      </button>

      <div class="grbMapArea" id="gfPinMapHost"></div>

      <div class="grbBottomSheet">
        <div class="grbHandle"></div>
        <div class="grbSheetTitle">${isPk ? 'Xác nhận điểm đón (OpenStreetMap)' : 'Xác nhận điểm đến (OpenStreetMap)'}</div>
        <div class="grbPinSummary">
          <span class="${isPk ? 'grbDotBlue' : 'grbDotRed'}"></span>
          <div class="grbPlaceInfo">
            <div class="grbPlaceName" id="gfPinName">${_esc(pt.name)}</div>
            <div class="grbPlaceAddr" id="gfPinAddr">${_esc(pt.address)}</div>
          </div>
          <button type="button" class="grbPinEditBtn" onclick="rideFlow.step='search'; renderRideFlow()">Danh sách</button>
        </div>
        <button type="button" class="grbPrimaryBtn" onclick="rfConfirmPin()">${isPk ? 'Xác nhận điểm đón này' : 'Xác nhận điểm đến này'}</button>
      </div>
    `;

    _mountPinMap('gfPinMapHost', pt, async (lat, lng, presetMeta) => {
      const seq = ++_pinGeoSeq;
      if (presetMeta) {
        rf.pinPoint = { name: presetMeta.name, address: presetMeta.address, lat, lng };
        if (_$('gfPinName')) _$('gfPinName').textContent = presetMeta.name;
        if (_$('gfPinAddr')) _$('gfPinAddr').textContent = presetMeta.address;
        return;
      }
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

  let _pinSugTimer = null;
  let _pinSugSeq = 0;
  window.rfPinSuggestOsm = (val) => {
    const drop = _$('gfPinOsmDrop');
    if (!drop) return;
    const q = String(val || '').trim();
    if (q.length < 2) { drop.hidden = true; return; }
    clearTimeout(_pinSugTimer);
    _pinSugTimer = setTimeout(async () => {
      const seq = ++_pinSugSeq;
      drop.hidden = false;
      drop.innerHTML = `<div class="grbOsmDropEmpty">Đang tìm "${_esc(q)}"...</div>`;
      const res = await _searchOsmAddresses(q);
      if (seq !== _pinSugSeq || !_$('gfPinOsmDrop')) return;
      _pinOsmResults = res;
      drop.innerHTML = res.length
        ? res.map((r, i) => `
          <button type="button" class="grbOsmDropItem" onclick="rfPickOsmPin(${i})">
            <span>📍</span>
            <div>
              <div class="grbOsmDropTitle">${_esc(r.name)}</div>
              <div class="grbOsmDropSub">${_esc(r.address)}</div>
            </div>
          </button>
        `).join('')
        : `<div class="grbOsmDropEmpty">Không tìm thấy địa chỉ phù hợp</div>`;
    }, 400);
  };

  function _movePinToLocation(item) {
    if (!item) return;
    ++_pinGeoSeq;
    rf.pinPoint = { name: item.name, address: item.address, lat: item.lat, lng: item.lng };
    if (_$('gfPinName')) _$('gfPinName').textContent = item.name;
    if (_$('gfPinAddr')) _$('gfPinAddr').textContent = item.address;
    if (_pinMapCtx && _pinMapCtx.map && _pinMapCtx.marker) {
      _pinMapCtx.marker.setLatLng([item.lat, item.lng]);
      _pinMapCtx.marker.bindPopup(`<div class="grbPopCardTitle">${_esc(item.name)}</div><div class="grbPopCardAddr">${_esc(item.address)}</div>`).openPopup();
      _pinMapCtx.map.flyTo([item.lat, item.lng], 16, { duration: 0.65 });
    }
  }

  window.rfPickOsmPin = (i) => {
    const item = _pinOsmResults[i];
    const drop = _$('gfPinOsmDrop');
    const inp = _$('gfPinOsmInput');
    if (drop) drop.hidden = true;
    if (!item) return;
    if (inp) inp.value = item.name;
    _movePinToLocation(item);
  };

  window.rfPinSearchOsm = async () => {
    const inp = _$('gfPinOsmInput');
    const drop = _$('gfPinOsmDrop');
    if (!inp) return;
    const q = inp.value.trim();
    if (!q) return _showMiniToast('Nhập tên đường hoặc địa điểm để tìm');
    if (drop) drop.hidden = true;
    _showMiniToast('🔍 Đang tìm địa điểm...');
    const res = await _searchOsmAddresses(q);
    if (!res.length) return _showMiniToast('Không tìm thấy địa điểm này');
    _pinOsmResults = res;
    _movePinToLocation(res[0]);
  };

  function _mountPinMap(hostId, pt, onPick) {
    const host = _$(hostId);
    if (!host) return;
    if (typeof L === 'undefined') {
      _pinMapCtx = null;
      host.innerHTML = `<div style="height:100%;display:grid;place-items:center;color:#4b5563;font-size:13px;padding:16px;text-align:center;">Bản đồ đang tải. Bạn vẫn có thể bấm xác nhận bên dưới.</div>`;
      return;
    }
    const lat = Number(pt?.lat) || CENTER[0];
    const lng = Number(pt?.lng) || CENTER[1];
    host.innerHTML = '<div style="width:100%;height:100%"></div>';
    const m = L.map(host.firstChild, { zoomControl: false }).setView([lat, lng], DEFAULT_ZOOM);
    _attachOsmTiles(m);

    // Hiển thị thêm các điểm ghim JSON mẫu để người dùng chọn nhanh trên bản đồ
    SAMPLE_PLACES.forEach((poi, idx) => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="grbPoiPin ${poi.hot ? 'is-hot' : ''}">${poi.icon || '📍'}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      const poiMk = L.marker([poi.lat, poi.lng], { icon }).addTo(m);
      poiMk.bindPopup(_buildPoiPopupHtml(poi, idx));
    });

    const isPkPin = rf.pinTarget === 'pickup';
    const mk = L.marker([lat, lng], {
      icon: _makePinIcon(isPkPin),
      draggable: true,
      zIndexOffset: 900
    }).addTo(m);

    _pinMapCtx = { map: m, marker: mk, isPk: isPkPin };
    window._rideMap = m;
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

    setTimeout(() => { try { m.invalidateSize(); } catch {} }, 100);
  }

  /* BƯỚC 4: CHỌN LOẠI XE & LỘ TRÌNH THỰC TẾ OSRM TRÊN OPENSTREETMAP */
  function _getServicesList() {
    return (typeof SVC !== 'undefined' && Array.isArray(SVC) && SVC.length) ? SVC : [
      { id: 'bike', name: 'GoBike', desc: 'Xe máy nhanh gọn, len lỏi tốt', base: 12000, perKm: 4500, eta: '3 phút' },
      { id: 'car4', name: 'GoCar 4 chỗ', desc: 'Ô tô máy lạnh êm ái', base: 25000, perKm: 9500, eta: '5 phút' },
      { id: 'car7', name: 'GoCar 7 chỗ', desc: 'Rộng rãi cho nhóm & hành lý', base: 32000, perKm: 11500, eta: '6 phút' }
    ];
  }

  function _fareOf(s, km) {
    return Math.round(((s.base || 15000) + km * (s.perKm || 5000)) / 1000) * 1000;
  }

  // Chọn xe mượt mà không vẽ lại bản đồ
  window.rfSelectQuoteVeh = (svcId) => {
    rf.svcId = svcId;
    const svcs = _getServicesList();
    const km = rf.routeKm || _calcKm(rf.pickup, rf.dropoff);
    const cur = svcs.find(s => s.id === svcId) || svcs[0];
    document.querySelectorAll('#gfQuoteVehList .grbVehCard').forEach((el) => {
      el.classList.toggle('active', el.dataset.svcid === cur.id);
    });
    const cta = _$('gfQuotePrimaryCta');
    if (cta && !cta.disabled && cta.dataset.guardReady === '1') {
      const fare = _fareOf(cur, km);
      cta.textContent = `Đặt ${cur.name} • ${fare.toLocaleString('vi-VN')}đ`;
      cta.setAttribute('onclick', `rfBookNow(${fare}, '${cur.name.replace(/'/g, "\\'")}')`);
    }
  };

  window.rfFitQuoteRoute = () => {
    if (_quoteMapCtx && _quoteMapCtx.map && _quoteMapCtx.bounds) {
      try { _quoteMapCtx.map.fitBounds(_quoteMapCtx.bounds, { padding: [55, 55] }); } catch {}
    }
  };

  function _renderQuote(box) {
    if (!rf.pickup) rf.pickup = { name: 'Vị trí hiện tại của bạn', address: 'TP. Hồ Chí Minh', lat: CENTER[0], lng: CENTER[1] };
    if (!rf.dropoff) { rf.step = 'search'; return renderRideFlow(); }

    const km = rf.routeKm || _calcKm(rf.pickup, rf.dropoff);
    const durMin = rf.routeMin || Math.max(4, Math.round(km * 3));
    const svcs = _getServicesList();
    if (!rf.svcId) rf.svcId = svcs[0].id;
    const cur = svcs.find(s => s.id === rf.svcId) || svcs[0];

    const guardCheckRes = (window.gnRideGuard && typeof window.gnRideGuard.getBannerCheck === 'function')
      ? window.gnRideGuard.getBannerCheck('quote', rf)
      : { ok: !window.rfRideCheck(rf.pickup, rf.dropoff), code: 'INVALID_ROUTE', message: window.rfRideCheck(rf.pickup, rf.dropoff), actionType: 'reselect' };
    const guardBannerHtml = (!guardCheckRes.ok && window.gnRideGuard && window.gnRideGuard.renderBannerHtml)
      ? window.gnRideGuard.renderBannerHtml(guardCheckRes)
      : (!guardCheckRes.ok ? `<div class="gnGuardBanner is-danger">⚠️ ${_esc(guardCheckRes.message)}</div>` : '');

    let primaryCtaHtml = `
      <button type="button" id="gfQuotePrimaryCta" data-guard-ready="1" class="grbPrimaryBtn" onclick="rfBookNow(${_fareOf(cur, km)}, '${_esc(cur.name)}')">
        Đặt ${cur.name} • ${_fareOf(cur, km).toLocaleString('vi-VN')}đ
      </button>`;
    if (!guardCheckRes.ok) {
      if (guardCheckRes.actionType === 'orders') {
        primaryCtaHtml = `<button type="button" id="gfQuotePrimaryCta" class="grbPrimaryBtn" onclick="gnRideGuard.openActiveOrders()">Xem / Hủy chuyến hiện tại</button>`;
      } else if (guardCheckRes.actionType === 'reselect') {
        primaryCtaHtml = `<button type="button" id="gfQuotePrimaryCta" class="grbPrimaryBtn" onclick="rideFlow.step='search'; rideFlow.focus='dropoff'; renderRideFlow()">Chọn lại lộ trình</button>`;
      } else {
        primaryCtaHtml = `<button type="button" id="gfQuotePrimaryCta" class="grbPrimaryBtn is-disabled" disabled>${guardCheckRes.code === 'LOCKED' ? 'Tạm khóa đặt xe chống spam' : 'Vui lòng đợi hết thời gian chờ'}</button>`;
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
        <button type="button" class="grbCircleBtn" title="Xem toàn tuyến đường" onclick="rfFitQuoteRoute()">⛶</button>
      </div>

      <div class="grbMapArea grbMapQuote" id="gfQuoteMapHost"></div>

      <div class="grbBottomSheet">
        <div class="grbHandle"></div>
        <div class="grbQuoteTopInfo">
          <span id="gfQuoteDistLine">Lộ trình OpenStreetMap: <b>${km.toFixed(1)} km</b> (~${durMin} phút)</span>
          <span class="grbTimeBadge">${rf.when === 'later' ? '🕒 ' + _esc(rf.schedTime || 'Đặt trước') : '⚡ Đón ngay'}</span>
        </div>

        ${guardBannerHtml}

        <div class="grbVehicleList" id="gfQuoteVehList">
          ${svcs.map(s => {
            const active = s.id === cur.id;
            const fare = _fareOf(s, km);
            const vehImg = String(s.id).includes('bike') ? 'images/quick/2.png?v=2' : (String(s.id).includes('7') ? 'images/quick/4.png?v=2' : 'images/quick/3.png?v=2');
            return `
              <div class="grbVehCard ${active ? 'active' : ''}" data-svcid="${_esc(s.id)}" onclick="rfSelectQuoteVeh('${_esc(s.id)}')">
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

    _mountQuoteMap('gfQuoteMapHost', rf.pickup, rf.dropoff);
    if (window.gnRideGuard && typeof window.gnRideGuard.bindLiveTimers === 'function') {
      window.gnRideGuard.bindLiveTimers();
    }
  }

  async function _mountQuoteMap(hostId, orig, dest) {
    const host = _$(hostId);
    if (!host) return;
    if (typeof L === 'undefined') {
      host.innerHTML = `<div style="height:100%;display:grid;place-items:center;color:#4b5563;font-size:13px;padding:16px;text-align:center;">Bản đồ OpenStreetMap đang tải...</div>`;
      return;
    }

    const latA = Number(orig?.lat) || CENTER[0], lngA = Number(orig?.lng) || CENTER[1];
    const latB = Number(dest?.lat) || CENTER[0], lngB = Number(dest?.lng) || CENTER[1];
    host.innerHTML = '<div style="width:100%;height:100%"></div>';

    const m = L.map(host.firstChild, { zoomControl: false }).setView([latA, lngA], DEFAULT_ZOOM);
    _attachOsmTiles(m);

    const mkA = L.marker([latA, lngA], { icon: _makePinIcon(true) }).addTo(m);
    mkA.bindPopup(`<div class="grbPopCardTitle">🔵 Điểm đón</div><div class="grbPopCardAddr">${_esc(orig.name)}<br><small>${_esc(orig.address || '')}</small></div>`);

    const mkB = L.marker([latB, lngB], { icon: _makePinIcon(false) }).addTo(m);
    mkB.bindPopup(`<div class="grbPopCardTitle">🔴 Điểm đến</div><div class="grbPopCardAddr">${_esc(dest.name)}<br><small>${_esc(dest.address || '')}</small></div>`);

    // Vẽ đường tạm trong khi chờ OSRM trả đường thực tế
    let routeOutline = L.polyline([[latA, lngA], [latB, lngB]], { color: '#072a5e', weight: 7, opacity: 0.28 }).addTo(m);
    let routeLine = L.polyline([[latA, lngA], [latB, lngB]], { color: '#0052cc', weight: 4, dashArray: '7,7' }).addTo(m);
    const bounds = L.latLngBounds([[latA, lngA], [latB, lngB]]);

    if (Math.abs(latA - latB) < 1e-6 && Math.abs(lngA - lngB) < 1e-6) {
      m.setView([latA, lngA], DEFAULT_ZOOM);
    } else {
      try { m.fitBounds(bounds, { padding: [55, 55] }); } catch { m.setView([latB, lngB], DEFAULT_ZOOM); }
    }

    const veh = _spawnNearbyVehicles(m, latA, lngA);
    _quoteMapCtx = { map: m, bounds, vehTimer: veh.timer };
    window._rideMap = m;
    setTimeout(() => { try { m.invalidateSize(); } catch {} }, 100);

    // Gọi OSRM để vẽ tuyến đường bộ OpenStreetMap thật
    const seq = ++_routeSeq;
    try {
      const osrm = await _fetchOsrmRoute({ lat: latA, lng: lngA }, { lat: latB, lng: lngB });
      if (seq !== _routeSeq || rf.step !== 'quote' || !_quoteMapCtx || _quoteMapCtx.map !== m) return;
      if (osrm.coords.length >= 2) {
        routeOutline.remove();
        routeLine.remove();
        routeOutline = L.polyline(osrm.coords, { color: '#003a99', weight: 8, opacity: 0.35, lineCap: 'round' }).addTo(m);
        routeLine = L.polyline(osrm.coords, { color: '#0052cc', weight: 5, opacity: 0.95, lineCap: 'round' }).addTo(m);
        const rtBounds = routeLine.getBounds();
        _quoteMapCtx.bounds = rtBounds;
        try { m.fitBounds(rtBounds, { padding: [55, 55] }); } catch {}

        // Cập nhật quãng đường & giá cước thực tế trên UI mà không re-mount bản đồ
        rf.routeKm = Math.round(osrm.km * 10) / 10;
        rf.routeMin = osrm.durationMin;
        const distLine = _$('gfQuoteDistLine');
        if (distLine) {
          distLine.innerHTML = `Lộ trình thực tế: <b>${rf.routeKm.toFixed(1)} km</b> (~${rf.routeMin} phút)`;
        }
        const svcs = _getServicesList();
        document.querySelectorAll('#gfQuoteVehList .grbVehCard').forEach((card) => {
          const svc = svcs.find(x => x.id === card.dataset.svcid);
          const priceEl = card.querySelector('.grbVehPrice');
          if (svc && priceEl) priceEl.textContent = _fareOf(svc, rf.routeKm).toLocaleString('vi-VN') + 'đ';
        });
        window.rfSelectQuoteVeh(rf.svcId || svcs[0].id);
      }
    } catch {}
  }

  /* --------------------------------------------------------------------------
     5. ĐỊNH VỊ VỊ TRÍ CỦA TÔI (GEOLOCATION API) + CẬP NHẬT LÊN BẢN ĐỒ
     -------------------------------------------------------------------------- */
  window.rfRequestCurrentGPS = function (stayOnHome) {
    if (rf.gpsLoading) return;
    if (!('geolocation' in navigator)) {
      _showGpsPermissionModal('Thiết bị hoặc trình duyệt của bạn không hỗ trợ định vị GPS.');
      return;
    }

    rf.gpsLoading = true;
    const pinFab = _$('gfPinGpsFab');
    const homeFab = _$('gfHomeLocateBtn');
    if (rf.step === 'pin' && pinFab) {
      pinFab.classList.add('is-loading');
    } else if (rf.step === 'home' && homeFab && _homeMapCtx && _homeMapCtx.map) {
      homeFab.classList.add('is-loading');
      const pillTxt = document.querySelector('.grbHomeMapStage .grbGpsText');
      if (pillTxt) pillTxt.textContent = 'Đang xác định vị trí của bạn...';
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
        if (_$('gfPinGpsFab')) _$('gfPinGpsFab').classList.remove('is-loading');
        if (_$('gfHomeLocateBtn')) _$('gfHomeLocateBtn').classList.remove('is-loading');

        // Đang ở bước Ghim -> flyTo + dời ghim chính
        if (rf.step === 'pin') {
          ++_pinGeoSeq;
          rf.pinPoint = { ...loc };
          if (rf.pinTarget === 'pickup' || !rf.pickup) rf.pickup = { ...loc };
          if (_pinMapCtx && _pinMapCtx.map && _pinMapCtx.marker) {
            try {
              _pinMapCtx.marker.setLatLng([lat, lng]);
              _pinMapCtx.map.flyTo([lat, lng], 16, { duration: 0.65 });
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

        // Đang ở màn hình Home có sẵn bản đồ -> flyTo mượt và gắn marker radar xanh
        if (rf.step === 'home' && stayOnHome && _homeMapCtx && _homeMapCtx.map) {
          const map = _homeMapCtx.map;
          if (_homeMapCtx.userMarker) {
            _homeMapCtx.userMarker.setLatLng([lat, lng]);
          } else {
            _homeMapCtx.userMarker = L.marker([lat, lng], {
              icon: L.divIcon({ className: '', html: '<div class="grbUserPulse"></div>', iconSize: [18, 18], iconAnchor: [9, 9] })
            }).addTo(map);
          }
          if (_homeMapCtx.userCircle) {
            _homeMapCtx.userCircle.setLatLng([lat, lng]);
          } else {
            _homeMapCtx.userCircle = L.circle([lat, lng], {
              radius: 110, color: '#0052cc', fillColor: '#3b82f6', fillOpacity: 0.14, weight: 1.5
            }).addTo(map);
          }
          _homeMapCtx.userMarker.bindPopup(`
            <div class="grbPopCardTitle">🔵 Vị trí hiện tại của bạn</div>
            <div class="grbPopCardAddr">${_esc(placeName)}<br><small>${_esc(placeAddr)}</small></div>
          `);
          map.flyTo([lat, lng], 16, { duration: 0.75 });
          setTimeout(() => { try { _homeMapCtx.userMarker.openPopup(); } catch {} }, 450);
          const pillTxt = document.querySelector('.grbHomeMapStage .grbGpsText');
          if (pillTxt) pillTxt.textContent = placeName;
          _showMiniToast(`📍 Đã định vị: ${placeName}`);
          return;
        }

        if (!stayOnHome && rf.step === 'search' && !rf.dropoff) {
          rf.focus = 'dropoff';
        }
        renderRideFlow();
        _showMiniToast(`📍 Đã xác định vị trí: ${placeName}`);
      },
      (err) => {
        rf.gpsLoading = false;
        if (_$('gfPinGpsFab')) _$('gfPinGpsFab').classList.remove('is-loading');
        if (_$('gfHomeLocateBtn')) _$('gfHomeLocateBtn').classList.remove('is-loading');
        if (rf.step !== 'pin') renderRideFlow();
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
     6. CÁC HÀM HỖ TRỢ, KIỂM TRA LỘ TRÌNH & ĐIỀU HƯỚNG
     -------------------------------------------------------------------------- */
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

  window.GN_MIN_RIDE_KM = window.GN_MIN_RIDE_KM || 1;
  function _sameSpot(a, b) {
    if (!a || !b) return false;
    const n = x => String(x || '').trim().toLowerCase();
    if (n(a.name) && n(a.name) === n(b.name) && n(a.address) === n(b.address)) return true;
    if (a.lat == null || b.lat == null) return false;
    return Math.abs(a.lat - b.lat) < 0.0005 && Math.abs(a.lng - b.lng) < 0.0005;
  }

  window.rfRideCheck = function (pk, df) {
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
      iconAnchor: [17, 34],
      popupAnchor: [0, -32]
    });
  }

  window.goFoodTab = () => { const btn = document.querySelector('[data-tab="food"]'); if (btn) btn.click(); };
  window.rfOpenSearch = (later) => { rf.step = 'search'; rf.focus = 'dropoff'; rf.query = ''; _liveNomResults = []; if (later) rf.when = 'later'; renderRideFlow(); };
  window.rfPickQuick = (i) => {
    const p = rf.saved.concat(rf.recents)[i];
    if (!p) return;
    rf.routeKm = null; rf.routeMin = null;
    rf.dropoff = { ...p };
    if (!rf.pickup) rf.pickup = { name: 'Trung tâm TP. Hồ Chí Minh', address: 'Quận 1, TP. Hồ Chí Minh', lat: CENTER[0], lng: CENTER[1] };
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

    const q = String(val || '').trim();
    clearTimeout(_searchDebounce);
    if (q.length < 2) {
      _liveNomResults = [];
      _updateSuggestionList(false);
      return;
    }

    _updateSuggestionList(true);
    _searchDebounce = setTimeout(async () => {
      const seq = ++_searchSeq;
      const res = await _searchOsmAddresses(q);
      if (seq !== _searchSeq || rf.step !== 'search') return;
      _liveNomResults = res;
      _updateSuggestionList(false);
    }, 420);
  };

  window.rfSelectNomSug = (idx) => {
    const p = _liveNomResults[idx];
    if (!p) return;
    rf.routeKm = null; rf.routeMin = null;
    rf[rf.focus || 'dropoff'] = { ...p };
    rf.query = '';
    _liveNomResults = [];
    if (!rf.pickup) rf.pickup = { name: 'Trung tâm TP. Hồ Chí Minh', address: 'Quận 1, TP. Hồ Chí Minh', lat: CENTER[0], lng: CENTER[1] };
    rf.step = rf.dropoff ? 'quote' : 'search';
    renderRideFlow();
  };

  window.rfUseTypedAddress = async () => {
    const text = (rf.query || '').trim();
    if (!text) return;
    const target = rf.focus || 'dropoff';
    _showMiniToast('🔍 Đang định vị địa chỉ trên OpenStreetMap...');
    const res = await _searchOsmAddresses(text);
    const hit = res[0] || {
      name: text,
      address: `${text}, TP. Hồ Chí Minh`,
      lat: CENTER[0],
      lng: CENTER[1]
    };
    rf.routeKm = null; rf.routeMin = null;
    rf[target] = { name: hit.name, address: hit.address, lat: hit.lat, lng: hit.lng };
    rf.query = '';
    _liveNomResults = [];
    if (!rf.pickup) rf.pickup = { name: 'Trung tâm TP. Hồ Chí Minh', address: 'Quận 1, TP. Hồ Chí Minh', lat: CENTER[0], lng: CENTER[1] };
    rf.step = rf.dropoff ? 'quote' : 'search';
    renderRideFlow();
  };

  window.rfClearPt = (which) => {
    rf[which] = null;
    rf.focus = which;
    rf.query = '';
    _liveNomResults = [];
    const inp = which === 'pickup' ? _$('gfInputPickup') : _$('gfInputDropoff');
    const clr = which === 'pickup' ? _$('gfClrPickup') : _$('gfClrDropoff');
    if (inp) { inp.value = ''; inp.focus(); }
    if (clr) clr.style.display = 'none';
    _updateSuggestionList(false);
  };

  window.rfSwapPts = () => {
    [rf.pickup, rf.dropoff] = [rf.dropoff, rf.pickup];
    rf.routeKm = null; rf.routeMin = null;
    renderRideFlow();
  };

  window.rfSelectSug = (i) => {
    const pool = rf.subTab === 'saved' ? rf.saved : rf.recents;
    const p = pool[i];
    if (!p) return;
    rf.routeKm = null; rf.routeMin = null;
    rf[rf.focus || 'dropoff'] = { ...p };
    rf.query = '';
    _liveNomResults = [];
    if (!rf.pickup) rf.pickup = { name: 'Trung tâm TP. Hồ Chí Minh', address: 'Quận 1, TP. Hồ Chí Minh', lat: CENTER[0], lng: CENTER[1] };
    rf.step = rf.dropoff ? 'quote' : 'search';
    renderRideFlow();
  };

  window.rfOpenPin = () => {
    rf.pinTarget = rf.focus || 'dropoff';
    rf.pinPoint = { ...(rf[rf.pinTarget] || { lat: CENTER[0], lng: CENTER[1], name: 'Trung tâm TP. Hồ Chí Minh', address: 'Chạm bản đồ để chọn vị trí' }) };
    rf.step = 'pin';
    renderRideFlow();
  };

  window.rfConfirmPin = () => {
    rf.routeKm = null; rf.routeMin = null;
    if (rf.pinPoint) rf[rf.pinTarget || 'dropoff'] = { ...rf.pinPoint };
    if (!rf.pickup) rf.pickup = { name: 'Trung tâm TP. Hồ Chí Minh', address: 'Quận 1, TP. Hồ Chí Minh', lat: CENTER[0], lng: CENTER[1] };
    rf.step = rf.dropoff ? 'quote' : 'search';
    renderRideFlow();
  };

  window.rfBookNow = (fare, name) => {
    _showMiniToast(`Đặt ${name} thành công! Giá cước: ${Number(fare).toLocaleString('vi-VN')}đ.`);
    rf.step = 'home';
    renderRideFlow();
  };
})();