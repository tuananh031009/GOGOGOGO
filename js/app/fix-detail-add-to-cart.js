// [AI] Sửa lỗi thêm vào giỏ từ trang chi tiết, popup xanh lá và tự mở ngăn kéo giỏ (2 bản vá liên tiếp).
// Tách từ app.js (dòng 4243–4482). Nạp theo đúng thứ tự trong index.html.


/* ================== 2. SỬA LỖI THÊM VÀO GIỎ Ở TRANG CHI TIẾT + POP-UP XANH LÁ ĐẸP MẮT ================== */
(function fixDetailAddToCartAndModernPopups() {
  const _esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // Pop-up xanh lá dùng chung cho cả Thêm vào giỏ hàng & Đặt đơn đồ ăn thành công
  window.showGreenActionModal = function (opts) {
    const o = opts || {};
    const old = document.getElementById('grbRideSuccessOverlay');
    if (old) old.remove();

    const overlay = document.createElement('div');
    overlay.id = 'grbRideSuccessOverlay';
    overlay.className = 'grbPopOverlay';
    overlay.innerHTML = `
      <div class="grbPopBox" role="dialog" aria-modal="true">
        <div class="grbSpinStage">
          <svg class="grbSpinSvg" viewBox="0 0 80 80">
            <circle class="grbSpinTrack" cx="40" cy="40" r="34"></circle>
            <circle class="grbSpinArc" cx="40" cy="40" r="34"></circle>
          </svg>
          <div class="grbCheckBadge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
        </div>

        ${o.badge ? `<span class="grbPopCode">${_esc(o.badge)}</span>` : ''}
        <h2 class="grbPopTitle">${_esc(o.title || 'Thành công!')}</h2>
        <p class="grbPopDesc">${o.desc || ''}</p>

        ${o.summaryHtml ? `<div class="grbPopSummary">${o.summaryHtml}</div>` : ''}

        <div style="display:flex;flex-direction:column;gap:10px;">
          ${o.primaryText ? `<button type="button" class="grbPopBackBtn" id="grbPopPrimaryAct">${_esc(o.primaryText)}</button>` : ''}
          <button type="button" id="grbPopBackBtn" style="width:100%;background:#f3f4f6;color:#374151;border:none;border-radius:14px;padding:12px 16px;font-size:14px;font-weight:700;cursor:pointer;">
            ${_esc(o.closeText || '← Quay trở lại')}
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const closeModal = () => overlay.remove();
    document.getElementById('grbPopBackBtn').onclick = closeModal;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

    if (o.primaryText && typeof o.onPrimary === 'function') {
      document.getElementById('grbPopPrimaryAct').onclick = () => {
        closeModal();
        o.onPrimary();
      };
    }
  };

  // Hàm thêm món vào giỏ hàng chuẩn xác (chạy được trên cả detail.html lẫn index.html)
  function addFoodItemToGoNowCart(foodId, qty, note) {
    const id = Number(foodId);
    const amountQty = Math.max(1, Number(qty) || 1);
    const allList = (typeof ALL_FOODS !== 'undefined' && Array.isArray(ALL_FOODS))
      ? ALL_FOODS
      : ((typeof FOODS !== 'undefined' && Array.isArray(FOODS)) ? FOODS : []);
    const food = allList.find(f => Number(f.id) === id);

    // Đọc giỏ hàng hiện tại từ gonow_cart
    let cart = [];
    try {
      cart = (typeof load === 'function')
        ? load('gonow_cart', [])
        : JSON.parse(localStorage.getItem('gonow_cart') || '[]');
    } catch {}
    if (!Array.isArray(cart)) cart = [];

    const existing = cart.find(item => Number(item.id) === id && (item.note || '') === (note || ''));
    if (existing) {
      existing.qty = Number(existing.qty || 1) + amountQty;
    } else {
      cart.push({
        id: id,
        qty: amountQty,
        note: note || '',
        name: food ? food.name : 'Món ăn GoNow',
        price: food ? Number(food.price) : 0,
        cat: food ? food.cat : 'Đồ ăn'
      });
    }

    // Lưu vào localStorage & cập nhật biến cart toàn cục nếu có
    if (typeof save === 'function') save('gonow_cart', cart);
    else localStorage.setItem('gonow_cart', JSON.stringify(cart));

    if (typeof window.cart !== 'undefined' && Array.isArray(window.cart) && window.cart !== cart) {
      window.cart.length = 0;
      window.cart.push(...cart);
    }

    // Cập nhật huy hiệu số lượng trên nút Giỏ hàng
    const totalCount = cart.reduce((s, x) => s + Number(x.qty || 1), 0);
    document.querySelectorAll('#cartCnt, .cartCnt, [data-cart-count]').forEach(el => {
      el.textContent = totalCount;
      el.hidden = totalCount === 0;
    });
    if (typeof renderCart === 'function') { try { renderCart(); } catch {} }
    if (typeof updateCartBadge === 'function') { try { updateCartBadge(); } catch {} }

    return { food, totalCount, amountQty };
  }

  // Bắt sự kiện click vào nút "Thêm vào giỏ hàng" ở trang chi tiết (detail.html hoặc modal chi tiết)
  document.addEventListener('click', function (e) {
    const addBtn = e.target.closest('#detailAddBtn, #addToCartBtn, [data-act="detailAdd"], [data-act="addDetail"], .detailAddBtn');
    const isDetailTextBtn = !addBtn && e.target.closest('button') && /thêm vào giỏ/i.test(e.target.closest('button').textContent || '');
    const btn = addBtn || (isDetailTextBtn ? e.target.closest('button') : null);
    if (!btn) return;

    // Lấy ID món ăn từ data-id, biến toàn cục hoặc tham số ?id= trên URL (detail.html?id=...)
    const urlId = new URLSearchParams(window.location.search).get('id');
    const foodId = btn.dataset.id || btn.getAttribute('data-food-id') || window.currentDetailId || window.detailFoodId || urlId;
    if (!foodId) return; // Nếu là nút thêm nhanh có sẵn handler chuẩn ở ngoài thì bỏ qua

    e.preventDefault();
    e.stopImmediatePropagation();

    const qtyInput = document.querySelector('#detailQty, #qtyVal, .qtyVal, input[name="qty"]');
    const qty = qtyInput ? (parseInt(qtyInput.value || qtyInput.textContent, 10) || 1) : 1;
    const noteInput = document.querySelector('#detailNote, #itemNote');
    const note = noteInput ? noteInput.value.trim() : '';

    const { food, totalCount, amountQty } = addFoodItemToGoNowCart(foodId, qty, note);
    const foodName = food ? food.name : 'Món ăn đã chọn';
    const subPrice = food ? (food.price * amountQty).toLocaleString('vi-VN') + 'đ' : '';

    window.showGreenActionModal({
      badge: `GIỎ HÀNG HIỆN CÓ ${totalCount} MÓN`,
      title: 'Thêm vào giỏ thành công!',
      desc: `Đã thêm <b>${amountQty} × ${_esc(foodName)}</b> vào giỏ hàng của bạn.`,
      summaryHtml: subPrice ? `
        <div class="grbPopFareRow">
          <span>Tạm tính món vừa thêm</span>
          <strong>${_esc(subPrice)}</strong>
        </div>
      ` : '',
      primaryText: '🛒 Xem giỏ hàng & Thanh toán',
      onPrimary: () => {
        const cartBtn = document.querySelector('#openCartBtn, [data-act="openCart"], .cartBtn, a[href*="cart"]');
        if (cartBtn) cartBtn.click();
        else if (window.location.pathname.includes('detail')) window.location.href = 'index.html#cart';
      },
      closeText: '← Tiếp tục xem món'
    });
  }, true); // Dùng capture = true để chặn trước các handler cũ bị lỗi hoặc gọi alert()

  // Chặn luôn mọi alert() thô cứng khi thêm giỏ hàng hoặc đặt đơn đồ ăn thành công
  const _nativeAlert = window.alert.bind(window);
  window.alert = function (msg) {
    const text = String(msg || '');
    if (/thêm vào giỏ|đã thêm|đặt hàng thành công|đặt đơn thành công/i.test(text)) {
      const isOrder = /đặt hàng|đặt đơn/i.test(text);
      window.showGreenActionModal({
        badge: isOrder ? 'ĐƠN HÀNG ĐÃ GỬI ADMIN' : 'CẬP NHẬT GIỎ HÀNG',
        title: isOrder ? 'Đặt đơn thành công!' : 'Đã thêm vào giỏ hàng!',
        desc: _esc(text),
        primaryText: isOrder ? '📦 Theo dõi đơn hàng của bạn' : '🛒 Mở giỏ hàng',
        onPrimary: () => {
          if (isOrder) {
            const tab = document.querySelector('[data-tab="orders"]');
            if (tab) tab.click();
          } else {
            const cartBtn = document.querySelector('#openCartBtn, [data-act="openCart"], .cartBtn');
            if (cartBtn) cartBtn.click();
          }
        },
        closeText: '← Quay trở lại'
      });
      return;
    }
    return _nativeAlert(msg);
  };
})();
/* ================== SỬA TRIỆT ĐỂ THÊM VÀO GIỎ TỪ TRANG CHI TIẾT + MỞ NGĂN KÉO GIỎ HÀNG ================== */
(function fixDetailPageAddCartFinal() {
  const _esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // 1. Nối chuẩn xác nút "Thêm vào giỏ" của trang chi tiết (#productDetailPage) vào hàm addCart() gốc
  window.addDetailToCart = function () {
    const all = (typeof FOODS !== 'undefined' && Array.isArray(FOODS)) ? FOODS : [];
    const titleEl = document.querySelector('#productDetailPage .gnDetTitle');
    const titleTxt = titleEl ? titleEl.textContent.trim().toLowerCase() : '';
    const item = all.find(x => String(x.name || '').trim().toLowerCase() === titleTxt) || all[0];
    if (!item) return;

    const qtyEl = document.getElementById('gnDetQtyVal');
    const qty = qtyEl ? (parseInt(qtyEl.textContent, 10) || 1) : 1;
    const noteEl = document.getElementById('gnDetNoteInput');
    const note = noteEl ? noteEl.value.trim() : '';

    // Gọi đúng hàm addCart() gốc của app_3.js để cập nhật biến cart, cartStore, #badge và đồng bộ Firestore!
    if (typeof addCart === 'function') {
      addCart(item.id, 0, qty, null, { note: note });
    }

    const totalItems = (typeof cart !== 'undefined' && Array.isArray(cart))
      ? cart.reduce((sum, c) => sum + (Number(c.qty) || 1), 0)
      : qty;
    const subTotal = (Number(item.price || 0) * qty).toLocaleString('vi-VN') + 'đ';

    // Hiện Pop-up xanh lá hiện đại thay thế alert()
    if (typeof window.showGreenActionModal === 'function') {
      window.showGreenActionModal({
        badge: `GIỎ HÀNG ĐANG CÓ ${totalItems} MÓN`,
        title: 'Đã thêm vào giỏ hàng!',
        desc: `Đã thêm <b>${qty} × ${_esc(item.name)}</b>${note ? ` (Ghi chú: <i>${_esc(note)}</i>)` : ''} vào giỏ hàng.`,
        summaryHtml: `
          <div class="grbPopFareRow">
            <span>Tạm tính món vừa chọn</span>
            <strong>${subTotal}</strong>
          </div>
        `,
        primaryText: '🛒 Mở giỏ hàng & Thanh toán',
        onPrimary: () => {
          if (typeof openDrawer === 'function') openDrawer();
          else if (typeof actions !== 'undefined' && actions.openCart) actions.openCart();
        },
        closeText: '← Tiếp tục xem món'
      });
    }
  };

  // 2. Bắt trực tiếp click vào nút #gnDetAddBtn (chặn handler cũ dùng addToCart sai tên)
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('#gnDetAddBtn');
    if (!btn) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    window.addDetailToCart();
  }, true);
})();
