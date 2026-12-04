// [AI] Trang chi tiết món (chọn số lượng, thêm giỏ, mua ngay).
// Tách từ app.js (dòng 1863–1897). Nạp theo đúng thứ tự trong index.html.
// ---- TRANG CHI TIẾT MÓN ----
function renderDetail() {
  const f = foodById(dt.id); if (!f) return closeModal();
  const s = STORES.find(x => x.id === dt.sid), km = s ? storeKm(s) : 0;
  $("#modalBody").innerHTML = `<div class="dtPic">${pic(imgOf("food", f), "dtImg", catIcon(f.cat))}</div>
    <h2>${esc(f.name)}</h2>
    <p class="dtMeta"><span class="dtStar">★ ${f.rating}</span> • ${esc(f.cat)}</p>
    <p class="dtDesc">${esc(f.desc)}</p>
    ${s ? `<div class="dtStore"><span aria-hidden="true">🏪</span><div><b>${esc(s.name)}</b><small>${esc(s.district)} • ${km} km • khoảng ${storeMin(km)} phút • ★ ${s.rating}</small></div></div>` : ""}
    <div class="dtRow"><b class="dtPrice">${money(f.price)}</b>
      <span class="qty"><button data-act="dtQty" data-id="-1" aria-label="Giảm số lượng">−</button><i id="dtQ">${dt.qty}</i><button data-act="dtQty" data-id="1" aria-label="Tăng số lượng">+</button></span></div>
    <div class="dtActs"><button class="btn dtBuy" data-act="buyNow">Mua ngay • <span id="dtTotal">${money(f.price * dt.qty)}</span></button>
      <button class="cartIco big" data-act="dtAdd" aria-label="Thêm vào giỏ hàng" title="Thêm vào giỏ hàng">${CART_SVG}</button></div>`;
}
Object.assign(actions, {
  saveContact: saveContactInfo,
  detail: id => {
    const f = foodById(id); if (!f) return;
    const fromStore = ctx === "store" && !$("#modal").hidden;
    dt = { id, qty: 1, sid: pickStoreFor(f, fromStore ? storeId : 0) };
    openModal("detail");
  },
  dtQty: n => { dt.qty = Math.max(1, Math.min(GUARD.maxQtyPerItem, dt.qty + n)); $("#dtQ").textContent = dt.qty; $("#dtTotal").textContent = money(foodById(dt.id).price * dt.qty); },
  dtAdd: () => addCart(dt.id, dt.sid, dt.qty, closeModal),
  buyNow: () => {
    const f = foodById(dt.id); if (!f) return;
    direct = { items: [{ id: f.id, qty: dt.qty }], sid: dt.sid };
    resetCheckout("food"); guardOpen();
    $("#modal").hidden = true; $("#drawerWrap").hidden = false; renderDrawer();
  },
  addrGps
});
document.addEventListener("keydown", e => {      // Enter / Space trên ảnh món = mở chi tiết
  if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches('[data-act="detail"][role="button"]')) { e.preventDefault(); e.target.click(); }
});
