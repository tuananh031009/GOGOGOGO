// Giao diện Hoạt động kiểu Grab (GoNow Blue) + Theo dõi tiến độ tài xế đồng bộ & đơn điệu (không giật lùi)
(function installGrabActivityHub() {
  const _esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';

  const ACT_SVGS = {
    clock: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    back: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`,
    scooter: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="17" r="2.6"/><circle cx="18" cy="17" r="2.6"/><path d="M6 14.5l3-5h4.5l2 5M14 9.5l-1-3.5h3"/></svg>`,
    car: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l2-5h10l2 5v5a1.5 1.5 0 01-1.5 1.5H6.5A1.5 1.5 0 015 17v-5z"/><circle cx="8" cy="14" r="1" fill="currentColor"/><circle cx="16" cy="14" r="1" fill="currentColor"/></svg>`,
    food: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16a8 8 0 01-16 0z"/><path d="M8 7v2M12 6v3M16 7v2"/></svg>`,
    gift: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M3 7h18v3H3zM12 7v13M12 7c-2-2.5-5-2-5 0s3 2 5 0zm0 0c2-2.5 5-2 5 0s-3 2-5 0z"/></svg>`,
    hotel: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19V7m0 8h18v4M7 11h4a2 2 0 012 2v2H7v-4z"/><circle cx="6.5" cy="9.5" r="1.5"/></svg>`,
    dine: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v7a3 3 0 006 0V3M10 3v18M17 3v18M17 3a3.5 3.5 0 013.5 3.5V11H17"/></svg>`,
    pin: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 21s7-6 7-11a7 7 0 00-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>`,
    chat: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>`,
    map: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14"/></svg>`,
    empty: `<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>`
  };

  const state = {
    view: 'active',      // 'active' | 'history'
    cat: 'all',          // 'all' | 'ride' | 'food' | 'stay'
    trackingId: null,
    origins: {},
    stageMarks: {}       // { [id]: { status, since } } để tiến độ đi tới đơn điệu theo thời gian thực
  };

  let modalMap = null;
  let modalDrvMarker = null;
  let modalAppLine = null;
  let modalRouteLine = null;
  let modalBoundOrderId = null;

  function getDriverOrigin(id) {
    if (!state.origins[id]) {
      let h = 0;
      for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0;
      h = Math.abs(h);
      state.origins[id] = {
        x: 10 + (h % 14),
        y: 22 + ((h >> 3) % 52)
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
      list =
        typeof load === 'function'
          ? load('gonow_orders', [])
          : JSON.parse(localStorage.getItem('gonow_orders') || '[]');
    } catch {}
    if (!Array.isArray(list)) list = [];
    const uid = typeof myUid === 'function' ? myUid() : '';
    return list.filter((o) => o && (!o.uid || !uid || o.uid === uid));
  }

  function resolveDriver(o) {
    if (o.driver && o.driver.name) return o.driver;
    if (typeof pickDriver === 'function') {
      const key = /ô tô|car/i.test(o.vehicle || o.service || '') ? 'car4' : 'bike';
      return pickDriver(o.id || 'GN01', key);
    }
    return { id: 1, name: 'Nguyễn Văn Hùng', rating: 4.9, trips: 2480, model: 'Honda Vision', plate: '59X1-889.24' };
  }

  // Tính tiến độ đơn điệu đồng bộ chính xác theo trạng thái o.status + rideSim(o)
  function computeOrderProgress(o) {
    const st = Number(o.status || 0);
    const isRide = o.type === 'ride';
    const isCancel = !!o.cancelled;

    if (isCancel) {
      return { st, pct: 0, frac: 0, tripFrac: 0, eta: 'Đơn đã hủy', caption: 'Đơn hàng đã bị hủy' };
    }

    const mark = state.stageMarks[o.id];
    const now = Date.now();
    if (!mark || mark.status !== st) {
      const baseTime = Number(o.upd || o.ts || now);
      // Nếu vừa mới mở ở trạng thái 2/3 với ts cũ, giữ phần bắt đầu hợp lý mà không nhảy lùi
      const safeStart = now - baseTime > 90000 ? now - 4000 : baseTime;
      state.stageMarks[o.id] = { status: st, since: safeStart };
    }
    const elapsedMs = Math.max(0, now - state.stageMarks[o.id].since);

    // Nếu chuyến xe có GPS + rideSim & RIDE_SIM.auto bật -> đồng bộ 1:1 với rideSim/ridePos
    const hasGpsRide = isRide && o.fromLoc && o.toLoc && typeof rideSim === 'function' && typeof ridePos === 'function';
    if (hasGpsRide && typeof RIDE_SIM !== 'undefined' && RIDE_SIM.auto) {
      const sim = rideSim(o, now);
      const pos = ridePos(o, sim);
      const pct =
        pos.st === 0 ? 10 :
        pos.st === 1 ? 26 :
        pos.st === 2 ? Math.round(32 + pos.f * 32) :
        pos.st === 3 ? Math.round(66 + pos.f * 30) : 100;
      const eta = typeof etaText === 'function' ? etaText(o, sim) : '';
      return {
        st: pos.st,
        pct,
        frac: pos.f,
        tripFrac: pos.st === 3 ? pos.f : pos.st >= 4 ? 1 : 0,
        pos: pos.pos,
        eta,
        caption: eta
      };
    }

    // Chế độ đồng bộ theo trạng thái Admin / Tài xế (tiến tới đơn điệu, không dao động sin lùi)
    const stageDur = st === 2 ? 24000 : st === 3 ? 36000 : 18000;
    const monoFrac = Math.min(0.95, 0.08 + (elapsedMs / stageDur) * 0.87);

    let pct = 10;
    let eta = isRide ? 'Đang tìm tài xế gần bạn...' : 'Đang chờ xác nhận đơn...';
    let caption = eta;
    let tripFrac = 0;

    if (st === 1) {
      pct = 28;
      eta = isRide ? 'Đã có tài xế • chuẩn bị di chuyển' : 'Quán đang chuẩn bị đơn hàng';
      caption = eta;
    } else if (st === 2) {
      pct = Math.round(34 + monoFrac * 28);
      const minsLeft = Math.max(1, Math.ceil((1 - monoFrac) * 4));
      eta = isRide ? `Tài xế đang đến đón • còn ~${minsLeft} phút` : `Tài xế đang đến lấy đơn • ~${minsLeft} phút`;
      caption = eta;
    } else if (st === 3) {
      tripFrac = monoFrac;
      pct = Math.round(66 + monoFrac * 30);
      const minsLeft = Math.max(1, Math.ceil((1 - monoFrac) * (isRide ? 10 : 8)));
      eta = isRide ? `Đang trên chuyến đi • còn ~${minsLeft} phút` : `Đang giao đến bạn • còn ~${minsLeft} phút`;
      caption = eta;
    } else if (st >= 4) {
      tripFrac = 1;
      pct = 100;
      eta = isRide ? 'Đã đến nơi an toàn' : 'Giao hàng hoàn tất';
      caption = eta;
    }

    let geoPoint = null;
    if (hasGpsRide && typeof rideGeo === 'function' && typeof along === 'function') {
      const g = rideGeo(o);
      geoPoint =
        st <= 1 ? g.start :
        st === 2 ? along(g.approach, g.appCum, monoFrac) :
        st === 3 ? along(g.route, g.rtCum, monoFrac) : g.B;
    }

    return { st, pct, frac: monoFrac, tripFrac, pos: geoPoint, eta, caption };
  }

  function serviceCategoryOf(o) {
    if (o.type === 'ride') return 'ride';
    if (o.serviceTag === 'hotel' || o.serviceTag === 'dineout') return 'stay';
    return 'food';
  }

  function iconForOrder(o) {
    if (o.type === 'ride') {
      const isCar = /ô tô|car/i.test(o.vehicle || o.service || (o.detail && o.detail[1]) || '');
      return { cls: 'ride', svg: isCar ? ACT_SVGS.car : ACT_SVGS.scooter };
    }
    if (o.serviceTag === 'gift') return { cls: 'gift', svg: ACT_SVGS.gift };
    if (o.serviceTag === 'hotel') return { cls: 'hotel', svg: ACT_SVGS.hotel };
    if (o.serviceTag === 'dineout') return { cls: 'dine', svg: ACT_SVGS.dine };
    return { cls: 'food', svg: ACT_SVGS.food };
  }

  window.renderOrders = function () {
    const ordersSec = document.getElementById('orders');
    if (!ordersSec) return;

    const oldTracker = document.getElementById('gnRideActivityList');
    if (oldTracker) oldTracker.remove();

    const allMine = getMyOrders();
    const isHistoryOrder = (o) => !!o.cancelled || Number(o.status || 0) >= 4;

    const activeOrders = allMine.filter((o) => !isHistoryOrder(o));
    const historyOrders = allMine.filter((o) => isHistoryOrder(o));

    const pool = state.view === 'history' ? historyOrders : activeOrders;
    const ridePool = pool.filter((o) => serviceCategoryOf(o) === 'ride');
    const foodPool = pool.filter((o) => serviceCategoryOf(o) === 'food');
    const stayPool = pool.filter((o) => serviceCategoryOf(o) === 'stay');

    const shown =
      state.cat === 'ride' ? ridePool :
      state.cat === 'food' ? foodPool :
      state.cat === 'stay' ? stayPool : pool;

    const rideSteps =
      typeof RIDE_STEPS !== 'undefined' && Array.isArray(RIDE_STEPS)
        ? RIDE_STEPS
        : ['Đang tìm tài xế', 'Đã có tài xế', 'Tài xế đang đến', 'Đang di chuyển', 'Hoàn thành'];
    const foodSteps =
      typeof FOOD_STEPS !== 'undefined' && Array.isArray(FOOD_STEPS)
        ? FOOD_STEPS
        : ['Chờ xác nhận', 'Đang tìm tài xế', 'Đang chuẩn bị', 'Đang giao hàng', 'Đã giao'];

    ordersSec.innerHTML = `
      <div class="gnActShell">
        <div class="gnActTopBar">
          <div>
            <h2 class="gnActTitle">${state.view === 'history' ? 'Lịch sử hoạt động' : 'Hoạt động'}</h2>
            <p class="gnActSub">
              ${
                state.view === 'history'
                  ? 'Các chuyến xe, đơn hàng & đặt chỗ đã hoàn tất'
                  : 'Theo dõi trực tiếp chuyến xe & đơn hàng đang diễn ra'
              }
            </p>
          </div>
          <button type="button" id="gnToggleHistoryBtn" class="gnHistToggleBtn ${state.view === 'history' ? 'is-active' : ''}">
            ${state.view === 'history' ? ACT_SVGS.back : ACT_SVGS.clock}
            <span>${state.view === 'history' ? 'Đang diễn ra' : 'Lịch sử'}</span>
            <span class="gnHistCnt">${state.view === 'history' ? activeOrders.length : historyOrders.length}</span>
          </button>
        </div>

        <div class="gnCatTabs">
          <button type="button" class="gnCatPill ${state.cat === 'all' ? 'active' : ''}" data-gn-cat="all">
            Tất cả (${pool.length})
          </button>
          <button type="button" class="gnCatPill ${state.cat === 'ride' ? 'active' : ''}" data-gn-cat="ride">
            Di chuyển (${ridePool.length})
          </button>
          <button type="button" class="gnCatPill ${state.cat === 'food' ? 'active' : ''}" data-gn-cat="food">
            Đồ ăn & Quà (${foodPool.length})
          </button>
          <button type="button" class="gnCatPill ${state.cat === 'stay' ? 'active' : ''}" data-gn-cat="stay">
            Đặt bàn & Khách sạn (${stayPool.length})
          </button>
        </div>

        ${
          shown.length
            ? shown
                .map((o) => {
                  const isRide = o.type === 'ride';
                  const st = Number(o.status || 0);
                  const isCancel = !!o.cancelled;
                  const isDone = !isCancel && st >= 4;
                  const isLive = !isCancel && st < 4;

                  const steps = isRide ? rideSteps : foodSteps;
                  let statusLabel = isCancel ? 'Đã hủy' : steps[st] || 'Đang xử lý';
                  if (o.serviceTag === 'dineout' && !isCancel) statusLabel = 'Đã giữ bàn';
                  if (o.serviceTag === 'hotel' && !isCancel && st === 0) statusLabel = 'Chờ nhận phòng';

                  const badgeBg = isCancel ? '#fee2e2' : isDone ? '#dcfce7' : st >= 1 ? '#dbeafe' : '#fef3c7';
                  const badgeColor = isCancel ? '#b91c1c' : isDone ? '#15803d' : st >= 1 ? '#0052cc' : '#b45309';

                  const ico = iconForOrder(o);
                  const prog = computeOrderProgress(o);
                  const drv = (isRide || o.serviceTag === 'gift') && st >= 1 ? resolveDriver(o) : null;

                  let mainTitle = isRide ? 'Chuyến xe GoNow' : o.storeName || 'Đơn hàng GoNow';
                  let bodyHtml = '';
                  if (isRide) {
                    const [fromTxt, toTxt] = o.from && o.to
                      ? [o.from, o.to]
                      : String((Array.isArray(o.detail) && o.detail[0]) || 'Điểm đón → Điểm đến').split('→').map((x) => x.trim());
                    mainTitle = o.vehicle || o.service || (Array.isArray(o.detail) && o.detail[1]) || 'Chuyến xe GoNow';
                    bodyHtml = `
                      <div class="gnActTimeline">
                        <div class="gnActPointRow"><span class="gnActDot from"></span><span>${_esc(fromTxt || 'Điểm đón')}</span></div>
                        <div class="gnActPointRow"><span class="gnActDot to"></span><span>${_esc(toTxt || 'Điểm đến')}</span></div>
                      </div>`;
                  } else {
                    const itemLines =
                      Array.isArray(o.items) && o.items.length
                        ? o.items.map((i) => `${_esc(i.name)} × ${i.qty}`).join(' · ')
                        : Array.isArray(o.detail)
                          ? o.detail.map(_esc).join(' · ')
                          : '';
                    bodyHtml = `
                      <div class="gnOrdRouteBox">
                        <div style="font-weight:700;color:#0f172a;">${itemLines || 'Chi tiết đơn hàng'}</div>
                        ${
                          o.address
                            ? `<div style="margin-top:5px;font-size:12.5px;color:#475569;display:flex;align-items:center;gap:5px;">${ACT_SVGS.pin}<span>${_esc(o.address)}</span></div>`
                            : ''
                        }
                      </div>`;
                  }

                  const showLiveBar = isLive && o.serviceTag !== 'dineout' && o.serviceTag !== 'hotel';

                  return `
                    <article class="gnOrdItemCard ${isLive ? 'is-live' : ''}" data-act-card="${_esc(o.id)}">
                      <div class="gnOrdHead">
                        <div class="gnOrdTypeBadge">
                          <div class="gnOrdCircleIco ${ico.cls}">${ico.svg}</div>
                          <div style="min-width:0;">
                            <div style="font-weight:800;font-size:15px;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${_esc(mainTitle)}</div>
                            <div style="font-size:12px;color:#64748b;margin-top:2px;">#${_esc(o.id)} · ${_esc(o.createdAt || '')}</div>
                          </div>
                        </div>
                        <span class="gnOrdStatusPill" style="background:${badgeBg};color:${badgeColor};">${_esc(statusLabel)}</span>
                      </div>

                      ${bodyHtml}

                      ${
                        showLiveBar
                          ? `
                        <div class="gnActLiveStrip">
                          <div class="gnActLiveTop">
                            <span data-act-eta="${_esc(o.id)}">${_esc(prog.eta)}</span>
                            <span data-act-pct="${_esc(o.id)}" style="font-variant-numeric:tabular-nums;color:#0052cc;">${prog.pct}%</span>
                          </div>
                          <div class="gnActLiveBarTrack">
                            <div class="gnActLiveBarFill" data-act-bar="${_esc(o.id)}" style="width:${prog.pct}%;"></div>
                          </div>
                          ${
                            drv
                              ? `
                            <div class="gnActDriverChip">
                              <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                                <span class="gnActDriverAvatar">${_esc(drv.name.split(' ').pop().charAt(0))}</span>
                                <div style="min-width:0;">
                                  <div style="font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${_esc(drv.name)} · ★ ${drv.rating || '4.9'}</div>
                                  <div style="font-size:11.5px;color:#475569;">${_esc(drv.model || '')} · <b>${_esc(drv.plate || '')}</b></div>
                                </div>
                              </div>
                            </div>`
                              : ''
                          }
                        </div>`
                          : ''
                      }

                      <div class="gnOrdFoot">
                        <div>
                          <span style="font-size:12px;color:#64748b;display:block;">Tổng thanh toán</span>
                          <strong style="font-size:16px;font-weight:900;color:#0052cc;font-variant-numeric:tabular-nums;">${money(o.total || 0)}</strong>
                        </div>

                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                          ${
                            showLiveBar
                              ? `
                            <button type="button" class="gnTrackDriverBtn" data-gn-track-ride="${_esc(o.id)}">
                              ${ACT_SVGS.map}
                              <span>${isRide ? 'Xem tiến độ tài xế' : 'Xem tiến độ giao'}</span>
                            </button>
                            <button type="button" class="gnChatDriverBtn" data-gn-chat-order="${_esc(o.id)}" data-gn-chat-title="${_esc(mainTitle)}">
                              ${ACT_SVGS.chat}
                              <span>Nhắn tin</span>
                            </button>`
                              : ''
                          }
                          ${
                            isLive && st <= 1
                              ? `<button type="button" data-act="cancel" data-id="${_esc(o.id)}" style="background:#fff;color:#dc2626;border:1px solid #fecaca;border-radius:10px;padding:8px 12px;font-size:12.5px;font-weight:700;cursor:pointer;">Hủy đơn</button>`
                              : ''
                          }
                          ${
                            !isRide && !isLive && o.items
                              ? `<button type="button" data-act="reorder" data-id="${_esc(o.id)}" style="background:#ebf3ff;color:#0052cc;border:1px solid #bfdbfe;border-radius:10px;padding:8px 12px;font-size:12.5px;font-weight:700;cursor:pointer;">Đặt lại</button>`
                              : ''
                          }
                        </div>
                      </div>
                    </article>`;
                })
                .join('')
            : `
          <div style="background:#ffffff;border:1.5px dashed #cbd5e1;border-radius:20px;padding:42px 20px;text-align:center;">
            <div style="margin-bottom:10px;display:inline-grid;place-items:center;">${ACT_SVGS.empty}</div>
            <h3 style="margin:0 0 6px;font-size:16px;font-weight:800;color:#0f172a;">
              ${state.view === 'history' ? 'Chưa có lịch sử hoạt động' : 'Chưa có hoạt động đang diễn ra'}
            </h3>
            <p style="margin:0 0 16px;font-size:13.5px;color:#64748b;">
              ${
                state.view === 'history'
                  ? 'Các chuyến xe, đơn đồ ăn và đặt phòng hoàn tất sẽ hiển thị tại đây.'
                  : 'Đặt chuyến xe, đặt đồ ăn hoặc gửi quà ngay trên trang chủ GoNow!'
              }
            </p>
            ${
              state.view === 'active'
                ? `
              <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
                <button type="button" data-tab="ride" class="gnTrackDriverBtn">Đặt xe ngay</button>
                <button type="button" data-tab="food" class="gnChatDriverBtn">Về Trang chủ</button>
              </div>`
                : ''
            }
          </div>`
        }
      </div>`;
  };

  window.renderRideActivityTracker = window.renderOrders;

  function buildModalShell(r, drv, isRide, svcLine, routeLine, hasGps) {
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

    const drvStart = getDriverOrigin(r.id);
    const pickupPt = { x: 44, y: 62 };
    const dropoffPt = { x: 86, y: 28 };
    const ctrl1 = { x: (drvStart.x + pickupPt.x) / 2, y: Math.min(drvStart.y, pickupPt.y) - 16 };
    const ctrl2 = { x: 65, y: 22 };
    const stepsLabels = isRide
      ? ['Chờ duyệt', 'Nhận chuyến', 'Đang đón', 'Đang đi', 'Hoàn thành']
      : ['Chờ duyệt', 'Tìm tài xế', 'Đang lấy', 'Đang giao', 'Hoàn tất'];

    overlay.innerHTML = `
      <div class="gnTrackModalCard">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <span class="gnOrdCircleIco ${isRide ? 'ride' : 'food'}" style="width:38px;height:38px;">${isRide ? ACT_SVGS.scooter : ACT_SVGS.food}</span>
            <div style="min-width:0;">
              <h3 style="margin:0;font-size:16.5px;font-weight:900;color:#0f172a;">Tiến độ ${isRide ? 'tài xế' : 'giao hàng'}</h3>
              <div style="font-size:12px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">#${_esc(r.id)} · ${_esc(svcLine)}</div>
            </div>
          </div>
          <button type="button" id="gnCloseTrackModal" style="width:34px;height:34px;border-radius:999px;border:0;background:#f1f5f9;font-size:16px;font-weight:800;cursor:pointer;">✕</button>
        </div>

        ${
          hasGps
            ? `<div style="position:relative;margin-bottom:12px;">
                 <div id="gnTrackLeafletMap"></div>
                 <div id="gnTkCaption" style="position:absolute;left:10px;right:10px;bottom:10px;z-index:5;background:rgba(15,23,42,0.84);color:#fff;padding:7px 12px;border-radius:12px;font-size:12px;font-weight:700;"></div>
               </div>`
            : `<div class="gnLiveMapCard" style="height:190px;margin-bottom:12px;">
                 <div class="gnLiveMapGrid"></div>
                 <div class="gnLiveMapBadge" id="gnTkCaption"></div>
                 <svg class="gnLiveMapSvg" viewBox="0 0 100 100" preserveAspectRatio="none">
                   <path class="gnRouteApproach" d="M ${drvStart.x} ${drvStart.y} Q ${ctrl1.x} ${ctrl1.y} ${pickupPt.x} ${pickupPt.y}"></path>
                   <path class="gnRouteMainBg" d="M ${pickupPt.x} ${pickupPt.y} Q ${ctrl2.x} ${ctrl2.y} ${dropoffPt.x} ${dropoffPt.y}"></path>
                   <path id="gnTkSvgRouteFill" class="gnRouteMainActive" stroke-dasharray="120" stroke-dashoffset="120" d="M ${pickupPt.x} ${pickupPt.y} Q ${ctrl2.x} ${ctrl2.y} ${dropoffPt.x} ${dropoffPt.y}"></path>
                 </svg>
                 <div class="gnMapPin" style="left:${drvStart.x}%;top:${drvStart.y}%;">
                   <div class="gnMapPinDot" style="background:#64748b;"></div>
                   <span class="gnMapPinTag" style="background:rgba(51,65,85,0.88);">Xuất phát</span>
                 </div>
                 <div class="gnMapPin" style="left:${pickupPt.x}%;top:${pickupPt.y}%;">
                   <div class="gnMapPinDot" style="background:#0052cc;"></div>
                   <span class="gnMapPinTag">${isRide ? 'Điểm đón' : 'Lấy hàng'}</span>
                 </div>
                 <div class="gnMapPin" style="left:${dropoffPt.x}%;top:${dropoffPt.y}%;">
                   <div class="gnMapPinDot" style="background:#e11d48;"></div>
                   <span class="gnMapPinTag">${isRide ? 'Điểm đến' : 'Giao đến'}</span>
                 </div>
                 <div id="gnTkSvgDriver" class="gnDriverMarker" style="left:${drvStart.x}%;top:${drvStart.y}%;background:#0052cc;color:#fff;width:32px;height:32px;border-radius:999px;display:grid;place-items:center;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(0,82,204,.35);">
                   ${isRide ? ACT_SVGS.scooter : ACT_SVGS.gift}
                 </div>
               </div>`
        }

        <div style="background:#f8fafc;border:1px solid #f1f5f9;border-radius:12px;padding:10px 12px;font-size:12.5px;font-weight:700;color:#0f172a;margin-bottom:12px;display:flex;align-items:center;gap:6px;">
          ${ACT_SVGS.pin}<span>${_esc(routeLine)}</span>
        </div>

        <div style="margin-bottom:14px;">
          <div class="gnStepPillsRow" id="gnTkStepsRow">
            ${stepsLabels.map((lbl, idx) => `<span data-step-i="${idx}">${lbl}</span>`).join('')}
          </div>
          <div style="background:#e2e8f0;height:8px;border-radius:999px;overflow:hidden;">
            <div id="gnTkProgressBar" style="width:10%;height:100%;background:linear-gradient(90deg,#0052cc,#0ea5e9);border-radius:999px;transition:width 0.4s ease;"></div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px 12px;background:#ebf3ff;border:1px solid #bfdbfe;border-radius:14px;font-size:13px;">
          <div style="display:flex;align-items:center;gap:9px;min-width:0;">
            <span class="gnActDriverAvatar">${_esc(drv.name.split(' ').pop().charAt(0))}</span>
            <div style="min-width:0;">
              <div style="font-weight:800;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${_esc(drv.name)} · ★ ${drv.rating || '4.9'}</div>
              <div style="font-size:11.5px;color:#475569;">${_esc(drv.model || '')} · <b>${_esc(drv.plate || '')}</b></div>
            </div>
          </div>
          <strong style="color:#0052cc;font-variant-numeric:tabular-nums;">${money(r.total || 0)}</strong>
        </div>

        <div style="display:flex;gap:8px;margin-top:12px;">
          <button type="button" id="gnTkChatNowBtn" class="gnChatDriverBtn" style="flex:1;justify-content:center;min-height:42px;">
            ${ACT_SVGS.chat}<span>Nhắn tin tài xế</span>
          </button>
          ${
            hasGps && typeof openTrack === 'function'
              ? `<button type="button" id="gnTkFullMapBtn" class="gnTrackDriverBtn" style="flex:1;justify-content:center;min-height:42px;">Mở bản đồ lớn</button>`
              : ''
          }
        </div>
      </div>`;

    overlay.querySelector('#gnCloseTrackModal').onclick = closeDriverProgressModal;
    overlay.querySelector('#gnTkChatNowBtn').onclick = () => {
      closeDriverProgressModal();
      if (typeof window.openGoNowChatRoom === 'function') {
        window.openGoNowChatRoom(`order_${r.id}`, `#${r.id} · ${svcLine}`);
      } else if (typeof showTab === 'function') {
        showTab('messages');
      }
    };
    overlay.querySelector('#gnTkFullMapBtn')?.addEventListener('click', () => {
      const id = r.id;
      closeDriverProgressModal();
      openTrack(id);
    });

    if (hasGps && typeof L !== 'undefined' && typeof rideGeo === 'function') {
      const g = rideGeo(r);
      const mapEl = document.getElementById('gnTrackLeafletMap');
      if (mapEl) {
        if (modalMap) {
          try { modalMap.remove(); } catch {}
          modalMap = null;
        }
        modalMap = L.map(mapEl, { zoomControl: true, attributionControl: false });
        if (typeof window.gnAttachMapTiles === 'function') window.gnAttachMapTiles(modalMap, { maxZoom: 19 });
        else L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 19 }).addTo(modalMap);

        const rt = g.route.map((p) => [p.lat, p.lng]);
        modalRouteLine = L.polyline(rt, { color: '#0052cc', weight: 5, opacity: 0.9 }).addTo(modalMap);
        modalAppLine = L.polyline(g.approach.map((p) => [p.lat, p.lng]), { color: '#38bdf8', weight: 4, dashArray: '6 7' }).addTo(modalMap);

        const pinDot = (bg, txt) =>
          L.divIcon({
            className: '',
            html: `<div style="width:24px;height:24px;border-radius:999px;background:${bg};color:#fff;border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.3);display:grid;place-items:center;font-size:11px;font-weight:900;">${txt}</div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });
        L.marker([g.A.lat, g.A.lng], { icon: pinDot('#0052cc', 'A') }).addTo(modalMap);
        L.marker([g.B.lat, g.B.lng], { icon: pinDot('#e11d48', 'B') }).addTo(modalMap);

        modalDrvMarker = L.marker([g.start.lat, g.start.lng], {
          icon: L.divIcon({
            className: '',
            html: `<div style="width:34px;height:34px;border-radius:999px;background:#072a5e;color:#fff;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(7,42,94,.4);display:grid;place-items:center;">${ACT_SVGS.scooter}</div>`,
            iconSize: [34, 34],
            iconAnchor: [17, 17]
          }),
          zIndexOffset: 900
        }).addTo(modalMap);

        modalMap.fitBounds(L.latLngBounds([...rt, [g.start.lat, g.start.lng]]), { padding: [36, 36] });
        setTimeout(() => modalMap && modalMap.invalidateSize(), 60);
      }
    }
    modalBoundOrderId = r.id;
  }

  function renderDriverProgressModal() {
    if (!state.trackingId) return;
    const r = getMyOrders().find((o) => String(o.id) === String(state.trackingId));
    if (!r) {
      closeDriverProgressModal();
      return;
    }

    const isRide = r.type === 'ride';
    const drv = resolveDriver(r);
    const svcLine = isRide
      ? r.vehicle || r.service || (Array.isArray(r.detail) && r.detail[1]) || 'Chuyến xe GoNow'
      : r.storeName || 'Giao hàng GoNow';
    const routeLine = isRide
      ? Array.isArray(r.detail) && r.detail[0]
        ? r.detail[0]
        : `${r.from || 'Điểm đón'} → ${r.to || 'Điểm đến'}`
      : r.address || 'Đang giao đến địa chỉ của bạn';
    const hasGps = isRide && r.fromLoc && r.toLoc && typeof L !== 'undefined' && typeof rideGeo === 'function';

    if (!document.getElementById('gnDriverTrackModal') || modalBoundOrderId !== r.id) {
      buildModalShell(r, drv, isRide, svcLine, routeLine, hasGps);
    }

    const prog = computeOrderProgress(r);
    const capEl = document.getElementById('gnTkCaption');
    if (capEl) capEl.textContent = prog.caption;

    const barEl = document.getElementById('gnTkProgressBar');
    if (barEl) barEl.style.width = `${prog.pct}%`;

    document.querySelectorAll('#gnTkStepsRow [data-step-i]').forEach((sp) => {
      const idx = Number(sp.dataset.stepI);
      sp.classList.toggle('is-on', !r.cancelled && prog.st >= idx);
    });

    if (hasGps && modalMap && modalDrvMarker && prog.pos) {
      modalDrvMarker.setLatLng([prog.pos.lat, prog.pos.lng]);
    } else {
      const drvStart = getDriverOrigin(r.id);
      const pickupPt = { x: 44, y: 62 };
      const dropoffPt = { x: 86, y: 28 };
      const ctrl1 = { x: (drvStart.x + pickupPt.x) / 2, y: Math.min(drvStart.y, pickupPt.y) - 16 };
      const ctrl2 = { x: 65, y: 22 };

      let pt = drvStart;
      if (prog.st === 1) pt = quadPoint(drvStart, ctrl1, pickupPt, 0.25);
      else if (prog.st === 2) pt = quadPoint(drvStart, ctrl1, pickupPt, Math.max(0.28, prog.frac));
      else if (prog.st === 3) pt = quadPoint(pickupPt, ctrl2, dropoffPt, prog.tripFrac);
      else if (prog.st >= 4) pt = dropoffPt;

      const svgDrv = document.getElementById('gnTkSvgDriver');
      if (svgDrv) {
        svgDrv.style.left = `${pt.x}%`;
        svgDrv.style.top = `${pt.y}%`;
      }
      const routeFill = document.getElementById('gnTkSvgRouteFill');
      if (routeFill) {
        routeFill.setAttribute('stroke-dashoffset', String(Math.round(120 * (1 - prog.tripFrac))));
      }
    }
  }

  function closeDriverProgressModal() {
    state.trackingId = null;
    modalBoundOrderId = null;
    if (modalMap) {
      try { modalMap.remove(); } catch {}
      modalMap = null;
      modalDrvMarker = null;
      modalAppLine = null;
      modalRouteLine = null;
    }
    const overlay = document.getElementById('gnDriverTrackModal');
    if (overlay) overlay.remove();
  }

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
    const chatBtn = e.target.closest('[data-gn-chat-order]');
    if (chatBtn) {
      const id = chatBtn.dataset.gnChatOrder;
      const title = chatBtn.dataset.gnChatTitle || `Đơn #${id}`;
      if (typeof window.openGoNowChatRoom === 'function') {
        window.openGoNowChatRoom(`order_${id}`, `#${id} · ${title}`);
      } else if (typeof showTab === 'function') {
        showTab('messages');
      }
    }
  });

  // Cập nhật mượt tiến độ thẻ live & modal tracking mỗi 650ms (không nhấp nháy vì cập nhật đúng phần tử)
  setInterval(() => {
    if (state.trackingId) renderDriverProgressModal();
    const ordSec = document.getElementById('orders');
    if (ordSec && !ordSec.hidden) {
      const mine = getMyOrders();
      document.querySelectorAll('[data-act-card]').forEach((card) => {
        const o = mine.find((x) => String(x.id) === String(card.dataset.actCard));
        if (!o || o.cancelled || Number(o.status || 0) >= 4) return;
        const p = computeOrderProgress(o);
        const etaEl = card.querySelector(`[data-act-eta="${o.id}"]`);
        const pctEl = card.querySelector(`[data-act-pct="${o.id}"]`);
        const barEl = card.querySelector(`[data-act-bar="${o.id}"]`);
        if (etaEl) etaEl.textContent = p.eta;
        if (pctEl) pctEl.textContent = `${p.pct}%`;
        if (barEl) barEl.style.width = `${p.pct}%`;
      });
    }
  }, 650);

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
