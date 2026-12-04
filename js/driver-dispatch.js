// [AI] ĐIỀU PHỐI ĐƠN CHO TẤT CẢ TÀI XẾ (driver.html, dùng Firestore).
// - Mọi đơn mới từ BẤT KỲ tài khoản nào đều hiện realtime cho MỌI tài xế đang mở trang.
// - Tài xế bấm "Nhận" trước thì giữ đơn (Firestore transaction): người đến sau sẽ báo "đã có tài xế khác nhận".
// - Khách hàng thấy ngay thông tin tài xế vì đơn trên Firestore được cập nhật (status + driver).
// Nạp CUỐI driver.html, sau firebase-app/auth/firestore-compat.js và js/config.js. Chưa cấu hình Firebase thì tự bỏ qua (giữ chế độ demo localStorage).
(function driverDispatch() {
  if (typeof firebase === 'undefined' || typeof FIREBASE_CONFIG === 'undefined' || !FIREBASE_CONFIG.apiKey || String(FIREBASE_CONFIG.apiKey).startsWith('DIEN')) return;

  // Đơn đồ ăn chỉ hiện cho tài xế khi ở trạng thái này (FOOD_STEPS: 0 Chờ xác nhận, 1 Đang tìm tài xế).
  // Muốn tài xế thấy đơn đồ ăn NGAY khi khách đặt (không đợi admin xác nhận) thì đổi thành [0, 1].
  const FOOD_OPEN = [1];

  const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(FIREBASE_CONFIG);
  const auth = app.auth(), fs = app.firestore();
  const orders = fs.collection('orders');
  const pool = new Map();            // id -> đơn (từ Firestore)
  let uid = '', started = false, firstOpenSnap = true, driverDocFor = '', renderT = 0;
  const seenOpen = new Set();

  const isFood = o => o.type === 'food';
  const isOpen = o => !o.cancelled && !o.driverUid && Date.now() - (o.ts || 0) < 6 * 3600e3 &&   // bỏ đơn tồn đọng quá 6 giờ
     (isFood(o) ? FOOD_OPEN.includes(Number(o.status)) : Number(o.status || 0) === 0 && o.type === 'ride');
  const openStatusOf = o => (isFood(o) ? FOOD_OPEN[0] : 0);

  // Trang tài xế vẽ mọi thứ từ getOrders(): trả đơn Firestore, đơn đồ ăn được "dịch" sang dạng như chuyến xe để dùng lại giao diện sẵn có.
  const asRide = o => {
    if (!isFood(o)) return o;
    const n = (o.items || []).reduce((s, i) => s + (Number(i.qty) || 1), 0);
    return { ...o, type: 'ride', _food: true,
      detail: [`${o.storeName || 'Cửa hàng'} → ${o.address || 'Địa chỉ khách'}`, `🍜 Giao đồ ăn • ${n} món`],
      customer: (o.customer || 'Khách') + (o.phone ? ' • ' + o.phone : '') };
  };
  window.getOrders = () => [...pool.values()].map(asRide);

  const toast = m => (typeof showToast === 'function' ? showToast(m) : console.log(m));
  const redraw = () => { clearTimeout(renderT); renderT = setTimeout(() => { try { origRender(); } catch (e) { console.warn(e); } }, 120); };

  function onSnap(snap, isOpenFeed) {
    if (isOpenFeed) {
      const fresh = [];
      // gỡ đơn không còn mở khỏi pool (trừ đơn của chính mình, được nạp bằng feed thứ hai)
      [...pool.keys()].forEach(id => { const o = pool.get(id); if (o && !o.driverUid && !snap.docs.some(d => d.id === id)) pool.delete(id); });
      snap.docs.forEach(d => { const o = d.data(); pool.set(String(o.id), o); if (isOpen(o) && !seenOpen.has(o.id)) { seenOpen.add(o.id); fresh.push(o); } });
      if (!firstOpenSnap && fresh.length) {
        toast(`🔔 Có ${fresh.length} đơn mới${fresh[0].total ? ' • ' + Number(fresh[0].total).toLocaleString('vi-VN') + 'đ' : ''}!`);
        try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
      }
      firstOpenSnap = false;
    } else {
      snap.docs.forEach(d => pool.set(String(d.data().id), d.data()));
    }
    redraw();
  }
  const onErr = e => {
    console.warn('Firestore (tài xế):', e.code || e);
    toast(e.code === 'permission-denied' ? 'Chưa có quyền đọc đơn: hãy thêm luật Firestore cho tài xế (xem hướng dẫn).' : 'Mất kết nối máy chủ đơn hàng.');
  };

  // Tài khoản này là tài xế → ghi drivers/{uid} (luật Firestore dùng để biết ai là tài xế), rồi mới nghe đơn
  async function ensureStarted() {
    if (started || !uid) return;
    const drv = typeof getCurrentDriver === 'function' ? getCurrentDriver() : null;
    if (!drv) return;
    started = true;
    try {
      await fs.doc('drivers/' + uid).set({ id: drv.id, name: drv.name || '', phone: drv.phone || '', plate: drv.plate || '', vehicleType: drv.vehicleType || '', ts: Date.now() }, { merge: true });
    } catch (e) { console.warn('drivers/' + uid, e.code || e); }
    orders.where('status', 'in', [0, 1]).onSnapshot(s => onSnap(s, true), onErr);       // đơn đang chờ tài xế
    orders.where('driverUid', '==', uid).onSnapshot(s => onSnap(s, false), onErr);     // đơn mình đã nhận
  }

  // ---- Hành động của tài xế (thay thế bản localStorage) ----
  window.acceptRide = async (orderId) => {
    const drv = getCurrentDriver(); if (!drv || !uid) return toast('Đang kết nối máy chủ, thử lại sau vài giây.');
    const ref = orders.doc(String(orderId));
    try {
      await fs.runTransaction(async tx => {
        const s = await tx.get(ref);
        if (!s.exists) throw new Error('taken');
        const o = s.data();
        if (!isOpen(o)) throw new Error('taken');          // đã có tài xế khác nhận / khách hủy
        tx.update(ref, {
          status: isFood(o) ? 2 : 1,                       // đồ ăn: "Nhà hàng chuẩn bị"; chuyến xe: "Đã có tài xế"
          driver: { id: drv.id, name: drv.name, phone: drv.phone, plate: drv.plate, model: drv.plate, rating: 5.0, trips: 120, years: 2 },
          driverUid: uid, upd: Date.now()
        });
      });
      toast('✅ Bạn đã nhận đơn thành công! Khách hàng đã thấy thông tin của bạn.');
    } catch (e) {
      toast(e.message === 'taken' ? 'Đơn này đã có tài xế khác nhận nhanh hơn hoặc khách đã hủy!' : 'Không nhận được đơn (kiểm tra mạng / luật Firestore).');
      if (e.message !== 'taken') console.warn(e);
    }
  };
  window.advanceRide = async (orderId) => {
    const ref = orders.doc(String(orderId));
    try {
      let next = 0;
      await fs.runTransaction(async tx => {
        const s = await tx.get(ref); if (!s.exists) throw new Error('gone');
        const o = s.data(); if (o.driverUid !== uid) throw new Error('notmine');
        next = Math.min(4, Number(o.status || 1) + 1);
        tx.update(ref, { status: next, upd: Date.now() });
      });
      toast(next === 4 ? '🎉 Hoàn thành! Doanh thu đã được cộng.' : 'Đã cập nhật tiến độ cho khách hàng!');
    } catch (e) { toast('Không cập nhật được đơn này.'); console.warn(e); }
  };
  window.releaseRide = async (orderId) => {
    const ref = orders.doc(String(orderId));
    try {
      await fs.runTransaction(async tx => {
        const s = await tx.get(ref); if (!s.exists) throw new Error('gone');
        const o = s.data(); if (o.driverUid !== uid) throw new Error('notmine');
        tx.update(ref, { status: openStatusOf(o), driver: firebase.firestore.FieldValue.delete(), driverUid: firebase.firestore.FieldValue.delete(), upd: Date.now() });
      });
      pool.delete(String(orderId));
      toast('Đã trả đơn về hàng chờ cho các tài xế khác.');
    } catch (e) { toast('Không trả được đơn này.'); console.warn(e); }
  };

  // Mỗi lần trang vẽ lại (kể cả sau khi đăng ký tài xế) → bảo đảm đã bắt đầu nghe đơn
  const origRender = window.render;
  window.render = function () { const r = origRender.apply(this, arguments); ensureStarted(); return r; };

  auth.onAuthStateChanged(u => {
    if (!u) { auth.signInAnonymously().catch(e => console.warn('Đăng nhập ẩn danh:', e.code || e)); return; }
    uid = u.uid; ensureStarted(); redraw();
  });
})();