// [AI] Hệ thống chống spam đặt xe chuẩn Grab (GoNow Ride Anti-Spam)
// Bảo vệ theo Tài khoản (uid) + Thiết bị (deviceId):
//  1. Chỉ cho phép 1 chuyến xe đang hoạt động cùng lúc (chặn đặt nhiều xe song song)
//  2. Khóa bấm đúp (submit mutex) + giãn cách 25s giữa các lần đặt + giới hạn 15 chuyến/ngày
//  3. Phạt hủy chuyến liên tục / bom chuyến (lũy tiến 3p → 10p → 30p → 2h) có đồng hồ đếm ngược
//  4. Chặn đặt lại liên tục cùng lộ trình vừa hủy (60s) & kiểm tra tọa độ/quãng đường/giờ hẹn
(function installRideAntiSpam() {
  const CFG = {
    maxActiveImmediate: 1,
    maxActiveScheduled: 2,
    scheduleGapMin: 45,
    bookCooldownSec: 25,
    submitLockMs: 2000,
    maxDailyRides: 15,
    minKm: Number(window.GN_MIN_RIDE_KM || 1),
    maxKm: 100,
    freeCancelSec: 90,
    rapidCancelWindowMin: 15,
    rapidCancelLimit: 4,
    rapidLockMin: 2,
    cancelWindowMin: 30,
    driverCancelWindowMin: 60,
    weightedStrikeLimit: 3,
    driverCancelLimit: 2,
    sameRouteCooldownSec: 60,
    lockDurationsMin: [3, 10, 30, 120]
  };

  let _submitLockedUntil = 0;
  let _timerInterval = null;

  const _esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function getUid() {
    try {
      if (typeof myUid === 'function') {
        const u = myUid();
        if (u) return String(u);
      }
    } catch {}
    try {
      const u = JSON.parse(localStorage.getItem('gonow_user') || localStorage.getItem('currentUser') || 'null');
      if (u && (u.uid || u.email)) return String(u.uid || u.email);
    } catch {}
    return 'guest';
  }

  function getDeviceId() {
    try {
      if (typeof guardDeviceId === 'function') {
        const id = guardDeviceId();
        if (id) return String(id);
      }
    } catch {}
    const k = 'gonow_ride_dev_id';
    let id = '';
    try { id = localStorage.getItem(k) || ''; } catch {}
    if (!id) {
      id = 'rd_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      try { localStorage.setItem(k, id); } catch {}
    }
    return id;
  }

  function _readStore(key) {
    try {
      const raw = localStorage.getItem(key);
      const obj = raw ? JSON.parse(raw) : null;
      if (obj && typeof obj === 'object') return obj;
    } catch {}
    return null;
  }

  function _defaultState() {
    return {
      lastBookAt: 0,
      lockedUntil: 0,
      lockReason: '',
      bookings: [],        // [{ id, ts }]
      cancels: [],         // [{ id, ts, weight, driverAssigned, rapid }]
      blocks: [],          // [ts]
      lastCancelledRoute: null // { key, ts }
    };
  }

  function _mergeStates(a, b) {
    const now = Date.now();
    const dayAgo = now - 24 * 3600000;
    const dedupeBy = (arr, keyFn) => {
      const map = new Map();
      (arr || []).forEach(item => {
        if (!item) return;
        const k = keyFn(item);
        if (!map.has(k)) map.set(k, item);
      });
      return Array.from(map.values());
    };
    const mergedBookings = dedupeBy(
      [...(a.bookings || []), ...(b.bookings || [])].filter(x => x && x.ts > dayAgo),
      x => String(x.id || x.ts)
    ).slice(-50);
    const mergedCancels = dedupeBy(
      [...(a.cancels || []), ...(b.cancels || [])].filter(x => x && x.ts > dayAgo),
      x => String(x.id || x.ts)
    ).slice(-40);
    const mergedBlocks = Array.from(new Set(
      [...(a.blocks || []), ...(b.blocks || [])].filter(ts => ts > dayAgo)
    )).sort((x, y) => x - y).slice(-12);

    const aLock = Number(a.lockedUntil || 0);
    const bLock = Number(b.lockedUntil || 0);
    const useA = aLock >= bLock;

    const aRoute = a.lastCancelledRoute;
    const bRoute = b.lastCancelledRoute;
    let lastRoute = null;
    if (aRoute && bRoute) lastRoute = (aRoute.ts || 0) >= (bRoute.ts || 0) ? aRoute : bRoute;
    else lastRoute = aRoute || bRoute || null;

    return {
      lastBookAt: Math.max(Number(a.lastBookAt || 0), Number(b.lastBookAt || 0)),
      lockedUntil: Math.max(aLock, bLock),
      lockReason: (useA ? a.lockReason : b.lockReason) || a.lockReason || b.lockReason || '',
      bookings: mergedBookings,
      cancels: mergedCancels,
      blocks: mergedBlocks,
      lastCancelledRoute: lastRoute
    };
  }

  function loadState() {
    const uidKey = 'gonow_ride_guard_u_' + getUid();
    const devKey = 'gonow_ride_guard_d_' + getDeviceId();
    const uState = _readStore(uidKey) || _defaultState();
    const dState = _readStore(devKey) || _defaultState();
    return _mergeStates(uState, dState);
  }

  function saveState(st) {
    const uidKey = 'gonow_ride_guard_u_' + getUid();
    const devKey = 'gonow_ride_guard_d_' + getDeviceId();
    const payload = JSON.stringify(st);
    try { localStorage.setItem(uidKey, payload); } catch {}
    try { localStorage.setItem(devKey, payload); } catch {}
  }

  function fmtWait(ms) {
    const sec = Math.max(1, Math.ceil(ms / 1000));
    if (sec >= 3600) {
      const h = Math.floor(sec / 3600);
      const m = Math.ceil((sec % 3600) / 60);
      return m > 0 ? `${h} giờ ${m} phút` : `${h} giờ`;
    }
    if (sec >= 60) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return s > 0 ? `${m} phút ${s} giây` : `${m} phút`;
    }
    return `${sec} giây`;
  }

  function fmtClock(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }

  function isNumericCoord(p) {
    return !!p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))
      && Math.abs(Number(p.lat)) <= 90 && Math.abs(Number(p.lng)) <= 180
      && !(Number(p.lat) === 0 && Number(p.lng) === 0);
  }

  function calcKm(a, b) {
    if (!isNumericCoord(a) || !isNumericCoord(b)) return 3.5;
    const R = 6371;
    const dLat = (Number(b.lat) - Number(a.lat)) * Math.PI / 180;
    const dLng = (Number(b.lng) - Number(a.lng)) * Math.PI / 180;
    const s = Math.sin(dLat / 2) ** 2
      + Math.cos(Number(a.lat) * Math.PI / 180)
      * Math.cos(Number(b.lat) * Math.PI / 180)
      * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)) * 1.25;
  }

  function sameSpot(a, b) {
    if (!a || !b) return false;
    const n = x => String(x || '').trim().toLowerCase();
    if (n(a.name) && n(a.name) === n(b.name) && n(a.address) === n(b.address)) return true;
    if (!isNumericCoord(a) || !isNumericCoord(b)) return false;
    return Math.abs(Number(a.lat) - Number(b.lat)) < 0.0005 && Math.abs(Number(a.lng) - Number(b.lng)) < 0.0005;
  }

  function routeKey(pk, df) {
    if (!pk || !df) return '';
    const part = (p) => {
      if (isNumericCoord(p)) return `${Number(p.lat).toFixed(3)},${Number(p.lng).toFixed(3)}`;
      return String(p.name || p.address || '').trim().toLowerCase();
    };
    return `${part(pk)}->${part(df)}`;
  }

  function readAllOrders() {
    let list = [];
    try {
      list = (typeof load === 'function')
        ? load('gonow_orders', [])
        : JSON.parse(localStorage.getItem('gonow_orders') || '[]');
    } catch {}
    if (!Array.isArray(list)) list = [];

    const byId = new Map();
    const pushAll = (arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach(o => {
        if (!o || !o.id) return;
        const k = String(o.id);
        if (!byId.has(k)) byId.set(k, o);
      });
    };
    pushAll(list);
    if (typeof orders !== 'undefined' && Array.isArray(orders)) pushAll(orders);
    return Array.from(byId.values());
  }

  function isOrderDoneOrCancelled(o) {
    if (!o || o.cancelled) return true;
    if (typeof o.status === 'string') {
      const s = o.status.toLowerCase();
      return s === 'cancelled' || s === 'done' || s === 'completed';
    }
    return Number(o.status || 0) >= 4;
  }

  function belongsToCurrentActor(o, uid, devId) {
    if (!o) return false;
    if (!o.uid && !o.deviceId) return true;
    if (o.uid && o.uid === uid) return true;
    if (o.deviceId && o.deviceId === devId) return true;
    return false;
  }

  function getActiveRides() {
    const uid = getUid();
    const devId = getDeviceId();
    const all = readAllOrders();
    const active = all.filter(o =>
      o && o.type === 'ride' && o.subType !== 'express'
      && !isOrderDoneOrCancelled(o)
      && belongsToCurrentActor(o, uid, devId)
    );
    const immediate = active.filter(o => o.when !== 'later' && !o.sched);
    const scheduled = active.filter(o => o.when === 'later' || !!o.sched);
    return { all: active, immediate, scheduled };
  }

  function parseScheduledMs(schedInput) {
    if (typeof schedInput === 'number' && Number.isFinite(schedInput)) return schedInput;
    const str = String(schedInput || '').trim();
    if (!str) return null;
    const m = str.match(/(\d{1,2})\s*[:h]\s*(\d{2})/i);
    if (!m) return null;
    const hh = Number(m[1]), mm = Number(m[2]);
    if (hh > 23 || mm > 59) return null;
    const d = new Date();
    if (/ngày mai|mai|tomorrow/i.test(str)) d.setDate(d.getDate() + 1);
    d.setHours(hh, mm, 0, 0);
    return d.getTime();
  }

  function checkRoute(pk, df) {
    if (!pk || !df) return 'Vui lòng chọn đầy đủ điểm đón và điểm đến.';
    if ((pk.lat != null && !isNumericCoord(pk)) || (df.lat != null && !isNumericCoord(df))) {
      return 'Tọa độ điểm đón/đến không hợp lệ. Hãy chọn lại trên bản đồ.';
    }
    if (sameSpot(pk, df)) {
      return 'Điểm đón và điểm đến đang trùng nhau. Hãy chọn điểm đến khác.';
    }
    const km = calcKm(pk, df);
    const minKm = Number(window.GN_MIN_RIDE_KM || CFG.minKm);
    if (km < minKm) {
      return `Quãng đường tối thiểu để đặt xe là ${minKm} km (hiện chỉ ~${km.toFixed(1)} km). Hãy chọn điểm đến xa hơn.`;
    }
    if (km > CFG.maxKm) {
      return `Quãng đường ~${km.toFixed(1)} km vượt quá phạm vi phục vụ tối đa (${CFG.maxKm} km).`;
    }
    return '';
  }

  function checkBooking(ctx = {}) {
    const now = Date.now();
    const st = loadState();
    const when = ctx.when || 'now';
    const pk = ctx.pickup;
    const df = ctx.dropoff;

    // 1. Khóa bấm đúp / đang xử lý
    if (!ctx.skipSubmitLock && _submitLockedUntil > now) {
      return {
        ok: false,
        code: 'SUBMIT_LOCK',
        message: 'Hệ thống đang xử lý yêu cầu đặt xe trước đó, vui lòng đợi trong giây lát.',
        waitMs: _submitLockedUntil - now,
        actionType: 'wait'
      };
    }

    // 2. Tài khoản/thiết bị đang bị tạm khóa do hủy chuyến liên tục
    if (st.lockedUntil > now) {
      const waitMs = st.lockedUntil - now;
      return {
        ok: false,
        code: 'LOCKED',
        message: st.lockReason || `Bạn tạm thời chưa thể đặt xe do hủy chuyến nhiều lần gần đây. Thử lại sau ${fmtWait(waitMs)}.`,
        waitMs,
        until: st.lockedUntil,
        actionType: 'wait'
      };
    }

    // Kiểm tra thêm khóa từ guard.js (nếu có)
    if (typeof guardTrust === 'function') {
      try {
        const gt = guardTrust();
        if (gt && gt.lockedUntil > now) {
          const waitMs = gt.lockedUntil - now;
          return {
            ok: false,
            code: 'LOCKED',
            message: `Tài khoản tạm thời chưa thể đặt chuyến mới do hủy nhiều đơn gần đây. Thử lại sau ${fmtWait(waitMs)}.`,
            waitMs,
            until: gt.lockedUntil,
            actionType: 'wait'
          };
        }
      } catch {}
    }

    // 3. Chặn đặt nhiều xe cùng lúc (chuẩn Grab)
    const active = getActiveRides();
    if (when !== 'later' && active.immediate.length >= CFG.maxActiveImmediate) {
      const r = active.immediate[0];
      const route = Array.isArray(r.detail) && r.detail[0] ? r.detail[0] : `${r.from || ''} → ${r.to || ''}`;
      return {
        ok: false,
        code: 'ACTIVE_RIDE',
        message: `Bạn đang có chuyến xe #${r.id} chưa hoàn thành (${route}). Mỗi tài khoản chỉ được đặt 1 chuyến đang chạy tại một thời điểm.`,
        waitMs: 0,
        activeRide: r,
        actionType: 'orders'
      };
    }
    if (when === 'later' && active.scheduled.length >= CFG.maxActiveScheduled) {
      const r = active.scheduled[0];
      return {
        ok: false,
        code: 'MAX_SCHEDULED',
        message: `Bạn đang có ${active.scheduled.length} chuyến đặt lịch chưa hoàn thành (tối đa ${CFG.maxActiveScheduled} chuyến).`,
        waitMs: 0,
        activeRide: r,
        actionType: 'orders'
      };
    }

    // Kiểm tra giờ hẹn hợp lệ khi Đặt trước
    if (when === 'later') {
      const sVal = ctx.sched || ctx.schedTime;
      if (!String(sVal || '').trim()) {
        return {
          ok: false,
          code: 'INVALID_SCHEDULE',
          message: 'Vui lòng chọn thời gian đón dự kiến cho chuyến đặt trước.',
          waitMs: 0,
          actionType: 'reselect'
        };
      }
      const parsedMs = parseScheduledMs(sVal);
      if (parsedMs !== null) {
        if (parsedMs < now + 10 * 60000) {
          return {
            ok: false,
            code: 'INVALID_SCHEDULE',
            message: 'Giờ đặt trước phải sau thời điểm hiện tại ít nhất 10 phút.',
            waitMs: 0,
            actionType: 'reselect'
          };
        }
        const clash = active.scheduled.find(o => {
          const t = parseScheduledMs(o.sched || o.schedTime);
          return t !== null && Math.abs(t - parsedMs) < CFG.scheduleGapMin * 60000;
        });
        if (clash) {
          return {
            ok: false,
            code: 'SCHEDULE_CLASH',
            message: `Bạn đã có chuyến đặt trước #${clash.id} gần khung giờ này (cách nhau tối thiểu ${CFG.scheduleGapMin} phút).`,
            waitMs: 0,
            activeRide: clash,
            actionType: 'orders'
          };
        }
      }
    }

    // 4. Giãn cách giữa 2 lần đặt xe liên tiếp (Cooldown)
    if (st.lastBookAt && now - st.lastBookAt < CFG.bookCooldownSec * 1000) {
      const waitMs = CFG.bookCooldownSec * 1000 - (now - st.lastBookAt);
      return {
        ok: false,
        code: 'COOLDOWN',
        message: `Bạn vừa đặt chuyến trước đó. Vui lòng đợi ${fmtWait(waitMs)} trước khi đặt chuyến mới.`,
        waitMs,
        until: st.lastBookAt + CFG.bookCooldownSec * 1000,
        actionType: 'wait'
      };
    }

    // 5. Giới hạn tổng số chuyến trong 24h
    const dayAgo = now - 24 * 3600000;
    const dailyCount = (st.bookings || []).filter(b => b.ts > dayAgo).length;
    if (dailyCount >= CFG.maxDailyRides) {
      return {
        ok: false,
        code: 'DAILY_LIMIT',
        message: `Bạn đã đạt giới hạn ${CFG.maxDailyRides} chuyến xe trong 24 giờ qua để đảm bảo an toàn hệ thống.`,
        waitMs: 0,
        actionType: 'wait'
      };
    }

    // 6. Kiểm tra lộ trình & chặn spam đặt lại đúng lộ trình vừa hủy
    if (pk || df) {
      const rErr = checkRoute(pk, df);
      if (rErr) {
        return {
          ok: false,
          code: 'INVALID_ROUTE',
          message: rErr,
          waitMs: 0,
          actionType: 'reselect'
        };
      }
      const rk = routeKey(pk, df);
      const last = st.lastCancelledRoute;
      if (rk && last && last.key === rk && (now - last.ts) < CFG.sameRouteCooldownSec * 1000) {
        const waitMs = CFG.sameRouteCooldownSec * 1000 - (now - last.ts);
        return {
          ok: false,
          code: 'SAME_ROUTE',
          message: `Bạn vừa hủy lộ trình này. Vui lòng đợi ${fmtWait(waitMs)} hoặc đổi điểm đến khác.`,
          waitMs,
          until: last.ts + CFG.sameRouteCooldownSec * 1000,
          actionType: 'reselect'
        };
      }
    }

    return { ok: true, code: 'OK', message: '', waitMs: 0 };
  }

  function acquireSubmitLock() {
    const now = Date.now();
    if (_submitLockedUntil > now) return false;
    _submitLockedUntil = now + CFG.submitLockMs;
    return true;
  }

  function releaseSubmitLock() {
    _submitLockedUntil = 0;
  }

  function onRideBooked(rideOrder) {
    if (!rideOrder || rideOrder.type !== 'ride' || rideOrder.subType === 'express') return;
    const now = Date.now();
    const st = loadState();
    const dayAgo = now - 24 * 3600000;
    st.lastBookAt = now;
    st.bookings = [...(st.bookings || []).filter(b => b.ts > dayAgo), { id: String(rideOrder.id || now), ts: now }].slice(-50);
    if (st.lockedUntil <= now) {
      st.lockedUntil = 0;
      st.lockReason = '';
    }
    saveState(st);

    if (typeof guardRecord === 'function') {
      try { guardRecord(); } catch {}
    }
  }

  function onRideCancelled(rideOrder) {
    if (!rideOrder || rideOrder.type !== 'ride' || rideOrder.subType === 'express') return '';
    const now = Date.now();
    const st = loadState();
    const oid = String(rideOrder.id || '');

    // Chống trừ phạt trùng lặp nếu bấm hủy 2 lần trên cùng 1 chuyến
    if (oid && (st.cancels || []).some(c => String(c.id) === oid)) {
      return '';
    }

    const rk = routeKey(rideOrder.pickup || rideOrder.fromLoc, rideOrder.dropoff || rideOrder.toLoc);
    if (rk) st.lastCancelledRoute = { key: rk, ts: now };

    const createdAt = Number(rideOrder.ts || rideOrder.timestamp || now);
    const elapsedSec = Math.max(0, (now - createdAt) / 1000);
    const statusNum = typeof rideOrder.status === 'number'
      ? rideOrder.status
      : (/approved|accepted|delivering/i.test(String(rideOrder.status || '')) ? 1 : 0);
    const driverAssigned = statusNum >= 1;
    const isGrace = !driverAssigned && elapsedSec <= CFG.freeCancelSec;
    const weight = driverAssigned ? 2 : (isGrace ? 0 : 1);

    const dayAgo = now - 24 * 3600000;
    const cancels = [...(st.cancels || []).filter(c => c.ts > dayAgo), {
      id: oid || String(now),
      ts: now,
      weight,
      driverAssigned,
      rapid: isGrace
    }].slice(-40);

    const rapidWin = now - CFG.rapidCancelWindowMin * 60000;
    const rapidCount = cancels.filter(c => c.rapid && c.ts > rapidWin).length;

    const cancelWin = now - CFG.cancelWindowMin * 60000;
    const weightedRecent = cancels.filter(c => c.ts > cancelWin).reduce((sum, c) => sum + (c.weight || 0), 0);

    const drvWin = now - CFG.driverCancelWindowMin * 60000;
    const driverCancelsRecent = cancels.filter(c => c.driverAssigned && c.ts > drvWin).length;

    let blocks = (st.blocks || []).filter(ts => ts > dayAgo);
    let msg = '';

    if (driverCancelsRecent >= CFG.driverCancelLimit || weightedRecent >= CFG.weightedStrikeLimit) {
      const durMin = CFG.lockDurationsMin[Math.min(blocks.length, CFG.lockDurationsMin.length - 1)];
      const until = Math.max(st.lockedUntil || 0, now + durMin * 60000);
      if (st.lockedUntil <= now) blocks = [...blocks, now];
      st.lockedUntil = until;
      st.lockReason = driverCancelsRecent >= CFG.driverCancelLimit
        ? `Bạn đã hủy ${driverCancelsRecent} chuyến sau khi tài xế đã nhận đơn. Hệ thống tạm khóa đặt xe trong ${fmtWait(until - now)}.`
        : `Bạn đã hủy chuyến liên tục trong thời gian ngắn. Hệ thống tạm khóa đặt xe trong ${fmtWait(until - now)}.`;
      msg = st.lockReason;
    } else if (rapidCount >= CFG.rapidCancelLimit) {
      const until = Math.max(st.lockedUntil || 0, now + CFG.rapidLockMin * 60000);
      st.lockedUntil = until;
      st.lockReason = `Phát hiện thao tác đặt và hủy chuyến liên tục. Vui lòng thử lại sau ${fmtWait(until - now)}.`;
      msg = st.lockReason;
    } else if (driverCancelsRecent === CFG.driverCancelLimit - 1 || weightedRecent === CFG.weightedStrikeLimit - 1) {
      msg = 'Lưu ý: Bạn vừa hủy chuyến gần đây. Hủy thêm chuyến nữa có thể khiến tài khoản bị tạm khóa đặt xe.';
    }

    st.cancels = cancels;
    st.blocks = blocks;
    saveState(st);
    return msg;
  }

  function openActiveOrders() {
    try {
      const ordersTabBtn = document.querySelector('[data-tab="orders"]');
      if (ordersTabBtn) ordersTabBtn.click();
      else if (typeof showTab === 'function') showTab('orders');
      if (typeof window.renderOrders === 'function') window.renderOrders();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {}
  }

  function getBannerCheck(step, rf) {
    if (step === 'quote') {
      return checkBooking({
        pickup: rf && rf.pickup,
        dropoff: rf && rf.dropoff,
        when: (rf && rf.when) || 'now',
        schedTime: rf && rf.schedTime,
        skipSubmitLock: true
      });
    }
    return checkBooking({
      when: (rf && rf.when) || 'now',
      skipSubmitLock: true
    });
  }

  function renderBannerHtml(check) {
    if (!check || check.ok) return '';

    if (check.code === 'ACTIVE_RIDE' || check.code === 'MAX_SCHEDULED' || check.code === 'SCHEDULE_CLASH') {
      const r = check.activeRide || {};
      const route = Array.isArray(r.detail) && r.detail[0] ? r.detail[0] : `${r.from || 'Điểm đón'} → ${r.to || 'Điểm đến'}`;
      const steps = (typeof RIDE_STEPS !== 'undefined' && Array.isArray(RIDE_STEPS))
        ? RIDE_STEPS
        : ['Chờ duyệt', 'Đã tìm thấy tài xế', 'Tài xế đang đến đón', 'Đang trên chuyến đi', 'Hoàn thành'];
      const stIdx = typeof r.status === 'number' ? r.status : 0;
      const stLabel = steps[stIdx] || 'Đang xử lý';

      return `
        <div class="gnGuardBanner is-active" role="status">
          <div class="gnGuardHead">
            <span class="gnGuardTitle">🚖 Bạn đang có chuyến xe #${_esc(r.id || '')}</span>
            <span class="gnGuardBadge is-blue">${_esc(stLabel)}</span>
          </div>
          <div class="gnGuardBody">
            <div>${_esc(route)}</div>
            <div class="gnGuardHint">Theo chính sách chống đặt trùng chuyến, bạn cần hoàn tất hoặc hủy chuyến hiện tại trước khi đặt xe mới.</div>
          </div>
          <button type="button" class="gnGuardBtn" onclick="gnRideGuard.openActiveOrders()">
            📍 Xem / Hủy chuyến hiện tại
          </button>
        </div>
      `;
    }

    if (check.code === 'LOCKED' || check.code === 'COOLDOWN' || check.code === 'SAME_ROUTE' || check.code === 'DAILY_LIMIT') {
      const until = check.until || (check.waitMs ? Date.now() + check.waitMs : 0);
      const isLock = check.code === 'LOCKED' || check.code === 'DAILY_LIMIT';
      return `
        <div class="gnGuardBanner ${isLock ? 'is-danger' : 'is-warn'}" role="alert">
          <div class="gnGuardHead">
            <span class="gnGuardTitle">${isLock ? '🛡️ Tạm khóa đặt xe chống spam' : '⏳ Vui lòng đợi giây lát'}</span>
            ${until > Date.now() ? `<span class="gnGuardCountdown" data-gn-until="${until}">${fmtClock(until - Date.now())}</span>` : ''}
          </div>
          <div class="gnGuardBody">${_esc(check.message)}</div>
        </div>
      `;
    }

    if (check.code === 'INVALID_ROUTE' || check.code === 'INVALID_SCHEDULE') {
      return `
        <div class="gnGuardBanner is-danger" role="alert">
          <div class="gnGuardHead">
            <span class="gnGuardTitle">⚠️ Lộ trình chưa hợp lệ</span>
          </div>
          <div class="gnGuardBody">${_esc(check.message)}</div>
        </div>
      `;
    }

    return '';
  }

  function bindLiveTimers() {
    if (_timerInterval) {
      clearInterval(_timerInterval);
      _timerInterval = null;
    }
    const tick = () => {
      const nodes = document.querySelectorAll('[data-gn-until]');
      if (!nodes.length) {
        clearInterval(_timerInterval);
        _timerInterval = null;
        return;
      }
      const now = Date.now();
      let expired = false;
      nodes.forEach(el => {
        const until = Number(el.dataset.gnUntil || 0);
        const rem = until - now;
        if (rem <= 0) expired = true;
        else el.textContent = fmtClock(rem);
      });
      if (expired) {
        clearInterval(_timerInterval);
        _timerInterval = null;
        if (typeof window.renderRideFlow === 'function') {
          try { window.renderRideFlow(); } catch {}
        }
      }
    };
    if (document.querySelectorAll('[data-gn-until]').length) {
      tick();
      _timerInterval = setInterval(tick, 1000);
    }
  }

  window.addEventListener('storage', (e) => {
    if (e.key === 'gonow_orders' && typeof window.renderRideFlow === 'function') {
      const rideSec = document.getElementById('ride');
      if (rideSec && !rideSec.hidden) {
        try { window.renderRideFlow(); } catch {}
      }
    }
  });
  window.addEventListener('gn-remote', (e) => {
    if ((!e.detail || e.detail.key === 'gonow_orders') && typeof window.renderRideFlow === 'function') {
      const rideSec = document.getElementById('ride');
      if (rideSec && !rideSec.hidden) {
        try { window.renderRideFlow(); } catch {}
      }
    }
  });

  window.gnRideGuard = {
    CFG,
    getUid,
    getDeviceId,
    getActiveRides,
    checkRoute,
    checkBooking,
    getBannerCheck,
    renderBannerHtml,
    bindLiveTimers,
    acquireSubmitLock,
    releaseSubmitLock,
    onRideBooked,
    onRideCancelled,
    openActiveOrders,
    fmtClock,
    fmtWait
  };
})();
