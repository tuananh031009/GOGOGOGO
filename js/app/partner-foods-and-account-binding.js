// [AI] Đồng bộ món mới của cửa hàng đối tác lên trang chủ, và gắn tài xế/cửa hàng vào tài khoản user (kể cả sau khi đăng xuất).
// Tách từ app.js (dòng 4951–5084). Nạp theo đúng thứ tự trong index.html.
/* ================== ĐỒNG BỘ MÓN MỚI TỪ CỬA HÀNG LÊN TRANG CHỦ (BẢN FIX TRIỆT ĐỂ) ================== */
(function syncPartnerFoodsFull() {
  function buildCompleteFoodItem(cf) {
    return {
      ...cf,
      sid: cf.sid || cf.storeId || 1,
      storeId: cf.storeId || cf.sid || 1,
      shop: cf.shop || cf.storeName || 'Cửa hàng đối tác GoNow',
      sold: cf.sold || 'Mới mở bán',
      time: cf.time || '15-20 phút',
      rating: Number(cf.rating || 5.0),
      tag: cf.tag || 'Quán mới'
    };
  }

  function syncAll() {
    let changed = false;   // chỉ vẽ lại trang chủ khi có gì thật sự đổi (trước đây vẽ lại mỗi lần → trang giật/reset)
    let customFoods = [];
    let partners = [];
    try { customFoods = JSON.parse(localStorage.getItem('gonow_partner_foods') || '[]'); } catch {}
    try { partners = JSON.parse(localStorage.getItem('gonow_partners') || '[]'); } catch {}

    // 1. Nạp cửa hàng mới đăng ký vào mảng STORES (nếu có)
    if (Array.isArray(partners) && partners.length && typeof STORES !== 'undefined' && Array.isArray(STORES)) {
      partners.forEach(p => {
        const sid = p.storeId || p.id;
        if (!sid) return;
        if (!STORES.some(s => String(s.id) === String(sid))) {
          STORES.unshift({
            id: sid,
            name: p.storeName,
            district: p.district || 'Quận 1',
            near: 0.5,
            rating: 5.0,
            cats: [p.mainCat || 'Cơm', 'Đồ uống', 'Ăn vặt', 'Món nước', 'Pizza & Burger', 'Tráng miệng', 'Món chay'],
            promos: ['FOOD10']
          });
          changed = true;
        }
      });
    }

    // 2. Nạp món ăn mới vào cả biến FOODS, ALL_FOODS và localStorage('gonow_foods')
    if (Array.isArray(customFoods) && customFoods.length) {
      const normalized = customFoods.map(buildCompleteFoodItem);

      [typeof FOODS !== 'undefined' ? FOODS : null, typeof ALL_FOODS !== 'undefined' ? ALL_FOODS : null].forEach(arr => {
        if (!Array.isArray(arr)) return;
        normalized.forEach(item => {
          const idx = arr.findIndex(f => String(f.id) === String(item.id));
          if (idx >= 0) {
            const merged = { ...arr[idx], ...item };
            if (JSON.stringify(merged) !== JSON.stringify(arr[idx])) { arr[idx] = merged; changed = true; }
          } else { arr.unshift(item); changed = true; }
        });
      });

      // Đồng bộ thêm vào kho gonow_foods nếu trang chủ dùng cache này
      try {
        const storedFoods = JSON.parse(localStorage.getItem('gonow_foods') || '[]');
        if (Array.isArray(storedFoods) && storedFoods.length) {
          normalized.forEach(item => {
            const idx = storedFoods.findIndex(f => String(f.id) === String(item.id));
            if (idx >= 0) storedFoods[idx] = { ...storedFoods[idx], ...item };
            else storedFoods.unshift(item);
          });
          localStorage.setItem('gonow_foods', JSON.stringify(storedFoods));
        }
      } catch {}
    }

    // 3. Gọi lại tất cả các hàm render danh sách món trên trang chủ
    if (!changed) return;
    ['renderFood', 'renderFoods', 'renderHome', 'renderStores', 'applyFoodFilter'].forEach(fnName => {
      if (typeof window[fnName] === 'function') {
        try { window[fnName](); } catch {}
      }
    });
  }

  // Chạy ngay lập tức và chạy lại sau khi DOM/dữ liệu gốc khởi tạo xong
  syncAll();
  window.addEventListener('DOMContentLoaded', () => setTimeout(syncAll, 150));
  setTimeout(syncAll, 1500);

  // Tự động cập nhật khi tab Cửa hàng vừa thêm món hoặc khi quay lại tab trang chủ
  window.addEventListener('storage', (e) => {
    if (e.key === 'gonow_partner_foods' || e.key === 'gonow_partners') syncAll();
  });
  window.addEventListener('focus', syncAll);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncAll();
  });
})();
/* ================== GẮN VĨNH VIỄN TÀI XẾ & CỬA HÀNG VÀO TÀI KHOẢN USER (KỂ CẢ KHI ĐĂNG XUẤT) ================== */
(function bindPartnersToUserAccount() {
  function getActiveUserKey() {
    const keys = ['gonow_user', 'currentUser', 'gonow_current_user', 'user', 'authUser'];
    for (const k of keys) {
      try {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const u = JSON.parse(raw);
        if (u && (u.uid || u.id || u.email || u.phone)) {
          return String(u.uid || u.id || u.email || u.phone);
        }
      } catch {}
    }
    return '';
  }

  function syncAccountLink() {
    const uKey = getActiveUserKey();
    if (!uKey) {
      localStorage.removeItem('gonow_active_account_key');
      localStorage.removeItem('gonow_current_driver_id');
      localStorage.removeItem('gonow_current_partner_id');
      return;
    }
    localStorage.setItem('gonow_active_account_key', uKey);

    try {
      const drivers = JSON.parse(localStorage.getItem('gonow_drivers') || '[]');
      const myDrv = drivers.find(d => String(d.ownerUid) === uKey);
      if (myDrv) localStorage.setItem('gonow_current_driver_id', myDrv.id);
    } catch {}

    try {
      const partners = JSON.parse(localStorage.getItem('gonow_partners') || '[]');
      const myShop = partners.find(p => String(p.ownerUid) === uKey);
      if (myShop) localStorage.setItem('gonow_current_partner_id', myShop.id);
    } catch {}
  }

  syncAccountLink();
  setInterval(syncAccountLink, 1000);
  window.addEventListener('storage', syncAccountLink);
})();