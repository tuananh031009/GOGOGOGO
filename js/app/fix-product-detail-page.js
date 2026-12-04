// [AI] Trang chi tiết sản phẩm riêng (thay popup): mở/đóng, đổi số lượng, thêm giỏ, sao chép mã ưu đãi.
// Tách từ app.js (dòng 3397–3606). Nạp theo đúng thứ tự trong index.html.
(function fixProductDetailPage() {
  const _$ = (id) => document.getElementById(id);
  const _esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const _fmt = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';
  const origScrollTo = window.__gnOrigScrollTo || window.scrollTo.bind(window);   // bản gốc, tạo ở fix-search-scroll-and-carousel.js

  /* --------------------------------------------------------------------------
     4. TRANG CHI TIẾT SẢN PHẨM RIÊNG (THAY POPUP)
     -------------------------------------------------------------------------- */
  function getAllProducts() {
    if (typeof MENU !== 'undefined' && Array.isArray(MENU) && MENU.length) return MENU;
    if (typeof FOODS !== 'undefined' && Array.isArray(FOODS) && FOODS.length) return FOODS;
    if (typeof ITEMS !== 'undefined' && Array.isArray(ITEMS) && ITEMS.length) return ITEMS;
    if (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS) && PRODUCTS.length) return PRODUCTS;
    return [];
  }

  function ensureDetailSection() {
    let sec = _$('productDetailPage');
    if (!sec) {
      sec = document.createElement('section');
      sec.id = 'productDetailPage';
      sec.className = 'wrap gnDetailPage';
      sec.hidden = true;
      const foodSec = _$('food');
      if (foodSec && foodSec.parentNode) foodSec.parentNode.insertBefore(sec, foodSec.nextSibling);
      else document.body.appendChild(sec);
    }
    return sec;
  }

  let detailQty = 1;
  let currentDetailItem = null;

  window.openProductDetailPage = function (itemOrId) {
    const all = getAllProducts();
    const item = (typeof itemOrId === 'object' && itemOrId !== null)
      ? itemOrId
      : all.find(x => String(x.id) === String(itemOrId));
    if (!item) return;

    currentDetailItem = item;
    detailQty = 1;

    ['food', 'ride', 'orders', 'profile'].forEach(id => { const el = _$(id); if (el) el.hidden = true; });
    document.querySelectorAll('.modal, .popup, #itemModal, #foodModal').forEach(m => { m.hidden = true; m.style.display = 'none'; });

    const sec = ensureDetailSection();
    sec.hidden = false;
    origScrollTo({ top: 0, behavior: 'smooth' });

    const imgUrl = item.img || item.image || item.photo || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80';
    const price = Number(item.price || 35000);
    const oldPrice = item.oldPrice ? Number(item.oldPrice) : Math.round(price * 1.2);
    const shopName = item.shop || item.store || item.restaurant || 'GoNow Kitchen • Giao nhanh 20 phút';

    const promos = [
      { code: 'GONOW20', title: 'Giảm 20.000đ đơn từ 80.000đ', sub: 'Áp dụng cho tất cả món ăn hôm nay', tag: 'Hot' },
      { code: 'FREESHIP', title: 'Miễn phí vận chuyển tối đa 15.000đ', sub: 'Cho đơn hàng trong bán kính 5km', tag: 'Freeship' },
      { code: 'COMBO15', title: 'Giảm thêm 15% khi đặt từ 2 phần', sub: 'Tự động áp dụng tại bước thanh toán', tag: 'Ưu đãi' }
    ];

    const suggestions = all.filter(x => String(x.id) !== String(item.id)).slice(0, 8);

    sec.innerHTML = `
      <div class="gnDetTopNav">
        <button type="button" class="gnDetBackBtn" onclick="closeProductDetailPage()"><span>←</span> Quay lại thực đơn</button>
        <div class="gnDetBreadcrumb">Trang chủ / Đồ ăn / <b>${_esc(item.name)}</b></div>
      </div>

      <div class="gnDetHeroCard">
        <div class="gnDetImgCol">
          <img src="${_esc(imgUrl)}" alt="${_esc(item.name)}" class="gnDetMainImg">
          <span class="gnDetBadge">Bán chạy hôm nay</span>
        </div>
        <div class="gnDetInfoCol">
          <div class="gnDetShopTag">🏪 ${_esc(shopName)}</div>
          <h1 class="gnDetTitle">${_esc(item.name)}</h1>
          <div class="gnDetMetaRow">
            <span class="gnDetStar">⭐ ${item.rating || '4.9'}</span>
            <span>•</span><span>Đã bán ${item.sold || '1.2k+'}</span>
            <span>•</span><span class="gnDetFast">⚡ Giao 15 - 25 phút</span>
          </div>
          <p class="gnDetDesc">${_esc(item.desc || item.description || 'Nguyên liệu tươi ngon tuyển chọn mỗi ngày, chế biến nóng hổi ngay khi bạn đặt đơn.')}</p>
          <div class="gnDetPriceBox">
            <span class="gnDetPrice">${_fmt(price)}</span>
            <span class="gnDetOldPrice">${_fmt(oldPrice)}</span>
            <span class="gnDetSaveTag">Tiết kiệm ${_fmt(oldPrice - price)}</span>
          </div>
          <div class="gnDetNoteBox">
            <label for="gnDetNoteInput">Ghi chú cho quán (không bắt buộc):</label>
            <input id="gnDetNoteInput" type="text" placeholder="VD: Ít cay, không hành, thêm nước chấm...">
          </div>
          <div class="gnDetActionRow">
            <div class="gnQtyControl">
              <button type="button" onclick="updateDetailQty(-1)">−</button>
              <span id="gnDetQtyVal">${detailQty}</span>
              <button type="button" onclick="updateDetailQty(1)">+</button>
            </div>
            <button type="button" class="gnDetAddBtn" id="gnDetAddBtn" onclick="addDetailToCart()">
              🛒 Thêm vào giỏ • ${_fmt(price * detailQty)}
            </button>
          </div>
        </div>
      </div>

      <div class="gnDetSection">
        <div class="gnDetSecHeader">
          <h2 class="gnDetSecTitle">🎁 Ưu đãi hôm nay</h2>
          <p class="gnDetSecSub">Chạm để sao chép mã giảm giá và dùng ngay cho đơn hàng của bạn</p>
        </div>
        <div class="gnPromoGrid">
          ${promos.map(p => `
            <div class="gnPromoCard" onclick="copyDetailPromo('${p.code}')">
              <div class="gnPromoLeft">
                <span class="gnPromoTag">${p.tag}</span>
                <div class="gnPromoTitle">${_esc(p.title)}</div>
                <div class="gnPromoSub">${_esc(p.sub)}</div>
              </div>
              <div class="gnPromoRight">
                <span class="gnPromoCode">${p.code}</span>
                <button type="button" class="gnPromoCopyBtn">Sao chép</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="gnDetSection">
        <div class="gnDetSecHeader">
          <h2 class="gnDetSecTitle">✨ Gợi ý dành cho bạn</h2>
          <p class="gnDetSecSub">Những món ngon được yêu thích nhất có thể bạn sẽ thích</p>
        </div>
        <div class="gnSugGrid">
          ${suggestions.map(s => `
            <div class="gnSugCard" onclick="openProductDetailPage('${_esc(s.id)}')">
              <div class="gnSugImgWrap">
                <img src="${_esc(s.img || s.image || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=500&q=80')}" alt="${_esc(s.name)}" loading="lazy">
              </div>
              <div class="gnSugBody">
                <div class="gnSugName">${_esc(s.name)}</div>
                <div class="gnSugShop">${_esc(s.shop || s.category || 'Món ngon đề xuất')}</div>
                <div class="gnSugFoot">
                  <span class="gnSugPrice">${_fmt(s.price)}</span>
                  <span class="gnSugViewBtn">Xem chi tiết →</span>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  };

  window.closeProductDetailPage = function () {
    const sec = _$('productDetailPage');
    if (sec) sec.hidden = true;
    const foodSec = _$('food');
    if (foodSec) foodSec.hidden = false;
  };

  window.updateDetailQty = function (delta) {
    if (!currentDetailItem) return;
    detailQty = Math.max(1, detailQty + delta);
    const price = Number(currentDetailItem.price || 35000);
    if (_$('gnDetQtyVal')) _$('gnDetQtyVal').textContent = detailQty;
    if (_$('gnDetAddBtn')) _$('gnDetAddBtn').textContent = `🛒 Thêm vào giỏ • ${_fmt(price * detailQty)}`;
  };

  window.addDetailToCart = function () {
    if (!currentDetailItem) return;
    if (typeof addToCart === 'function') {
      for (let i = 0; i < detailQty; i++) addToCart(currentDetailItem.id);
    }
    alert(`Đã thêm ${detailQty}x "${currentDetailItem.name}" vào giỏ hàng!`);
  };

  window.copyDetailPromo = function (code) {
    if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
    alert(`Đã sao chép mã ưu đãi: ${code}`);
  };

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-tab="ride"]')) {
      setTimeout(() => window.renderRideFlow(), 20);
      return;
    }
    if (e.target.closest('[data-tab]')) {
      const sec = _$('productDetailPage');
      if (sec) sec.hidden = true;
      return;
    }
    if (e.target.closest('button, .addBtn, [data-act="add"]')) return;

    const card = e.target.closest('.card, .foodCard, .itemCard, .menuItem, [data-item-id], [data-id]');
    if (!card || card.closest('#productDetailPage')) return;

    const clickedTitleOrImg = e.target.closest('img, h3, h4, .title, .name, .foodName, .cardTitle');
    if (!clickedTitleOrImg) return;

    const rawId = card.dataset.itemId || card.dataset.id;
    const all = getAllProducts();
    let matched = rawId ? all.find(x => String(x.id) === String(rawId)) : null;

    if (!matched) {
      const titleEl = card.querySelector('h3, h4, .title, .name, .foodName, .cardTitle');
      const titleTxt = titleEl ? titleEl.textContent.trim().toLowerCase() : '';
      if (titleTxt) matched = all.find(x => String(x.name || '').trim().toLowerCase() === titleTxt);
    }

    if (matched) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openProductDetailPage(matched);
    }
  }, true);
})();
