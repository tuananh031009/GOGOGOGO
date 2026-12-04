// [AI] Danh sách món (tìm/lọc/sắp xếp), yêu thích, thẻ cửa hàng, khoảng cách + phí ship, giá món theo tùy chọn, thêm/sửa giỏ hàng, tính tổng tiền.
// Tách từ app.js (dòng 477–666). Nạp theo đúng thứ tự trong index.html.
// ---- ĐỒ ĂN: tìm kiếm, lọc, sắp xếp ----
function foodCard(f, promo) {
  const liked = favs.includes(f.id);
  return `<article class="card">
    <div class="pic" data-act="detail" data-id="${f.id}" role="button" tabindex="0" aria-label="Xem chi tiết ${esc(f.name)}"><img src="${imgOf("food", f)}" alt="${esc(f.name)}" loading="lazy" decoding="async" onerror="${failImg(catIcon(f.cat))}">${promo ? '<span class="promo">Ưu đãi</span>' : ""}<button class="heart ${liked ? "on" : ""}" data-act="fav" data-id="${f.id}" aria-label="Yêu thích">${liked ? "♥" : "♡"}</button></div>
    <div class="info"><b class="nm" data-act="detail" data-id="${f.id}">${esc(f.name)}</b><small>${esc(f.cat)} • ★ ${f.rating}</small><small>${esc(f.desc)}</small>
      <div class="cardFoot"><span class="price">${money(f.price)}</span>
        <button class="cartIco" data-act="add" data-id="${f.id}" aria-label="Thêm ${esc(f.name)} vào giỏ hàng" title="Thêm vào giỏ hàng">${CART_SVG}</button></div></div></article>`;
}

function renderFood() {
  const raw = $("#q").value.trim(), q = norm(raw), cat = $("#cat").value;
  const maxPrice = +$("#price").value, sort = $("#sort").value, onlyFav = $("#onlyFav").checked;
  const list = FOODS.filter(f =>
    norm(f.name + " " + f.cat).includes(q) && (cat === "all" || f.cat === cat) &&
    (!maxPrice || f.price <= maxPrice) && (!onlyFav || favs.includes(f.id)));
  if (sort === "asc") list.sort((a, b) => a.price - b.price);
  if (sort === "desc") list.sort((a, b) => b.price - a.price);
  $("#foodList").textContent = raw ? `Kết quả cho “${raw}”` : "Toàn bộ thực đơn";
  const grid = $("#foodGrid"), sy = window.scrollY;
  grid.style.minHeight = Math.max(grid.offsetHeight, parseInt(grid.style.minHeight) || 0) + "px";   // không cho trang co lại → không bị nhảy lên
  grid.innerHTML = list.length ? list.map(foodCard).join("")
    : `<p class="empty">${onlyFav && !favs.length ? "Bạn chưa có món yêu thích. Bấm ♡ trên món để lưu lại nhé." : "Không tìm thấy món phù hợp. Thử đổi từ khóa hoặc bộ lọc nhé."}</p>`;
  grid.querySelectorAll(".card").forEach(c => c.classList.add("rv", "in"));   // hiện ngay, không chạy lại hiệu ứng "tải lại"
  syncFilterUI();
  if (Math.abs(window.scrollY - sy) > 2) (window.__gnOrigScrollTo || window.scrollTo.bind(window))({ top: sy, left: 0, behavior: "instant" });
}

function toggleFav(id) {
  favs = favs.includes(id) ? favs.filter(x => x !== id) : [...favs, id];
  save("gonow_favs", favs);
  const on = favs.includes(id);
  document.querySelectorAll(`.heart[data-id="${id}"]`).forEach(b => {   // đổi tại chỗ, không vẽ lại cả danh sách
    b.classList.toggle("on", on); b.textContent = on ? "♥" : "♡"; b.classList.add("pop"); setTimeout(() => b.classList.remove("pop"), 350);
  });
  syncFilterUI();
  if ($("#onlyFav").checked) renderFood();
}

// ---- CỬA HÀNG (mô phỏng) ----
// Khoảng cách = đường chim bay từ khu vực đã chọn × 1.3 + độ lệch trong khu vực của cửa hàng
function storeKm(s) {
  const [x1, y1] = DISTRICTS[loc], [x2, y2] = DISTRICTS[s.district];
  return Math.round((Math.hypot(x2 - x1, y2 - y1) * 1.3 + s.near) * 10) / 10;
}
// ---- Giỏ hàng NHIỀU cửa hàng: mỗi dòng trong giỏ nhớ cửa hàng của nó (c.sid) ----
function storeInfoOf(sid) {
  sid = Number(sid) || 0;
  const s = STORES.find(x => x.id === sid);
  if (s) return { id: s.id, name: s.name, km: storeKm(s) };
  const b = (window.GN_FAMOUS_BRANDS || []).find(x => Number(x.id) === sid);
  if (b) return { id: sid, name: b.name, km: 3 };
  return { id: sid, name: "Cửa hàng", km: 2 };
}
const lineSid = c => Number(c.sid) || (direct ? Number(direct.sid) : 0) || Number(cartStore) || 0;
function cartGroups(list) {                     // [{id, name, km, lines:[...]}] theo từng cửa hàng
  list = list || activeCart();
  const m = new Map();
  list.forEach(c => { const sid = lineSid(c); if (!m.has(sid)) m.set(sid, { ...storeInfoOf(sid), lines: [] }); m.get(sid).lines.push(c); });
  return [...m.values()];
}
const cartStoreObj = () => { const g = cartGroups(); return g.length ? { id: g[0].id, name: g.map(x => x.name).join(" + ") } : null; };
const cartKm = () => cartGroups().reduce((mx, g) => Math.max(mx, g.km), 0);
// Phí giao = phí cơ bản (SHIP_FEE, admin chỉnh) cho 2 km đầu + 5.000đ mỗi km tiếp theo
const shipFeeKm = km => SHIP_FEE + Math.max(0, Math.ceil(km - 2)) * 5000;
const shipFee = () => cartGroups().reduce((sum, g) => sum + shipFeeKm(g.km), 0);   // mỗi cửa hàng một phí giao
const storeMin = km => Math.round(km / 25 * 60) + 12;
const chip = code => { const v = VOUCHERS[code]; if (!v) return ""; return `<span class="chip">${code}: ${v.pct ? "giảm " + v.pct + "%" : "miễn phí giao" + (v.min ? " từ " + v.min / 1000 + "K" : "")}</span>`; };

function storeCard(s) {
  return `<button class="store" data-act="store" data-id="${s.id}">
    ${pic(imgOf("store", s), "logoBox", catIcon(s.cats[0]))}
    <span class="sname">${esc(s.name)}</span>
    <span class="smeta"><span>${storeKm(s)} km • ★ ${s.rating}</span><span>Giao ${money(shipFeeKm(storeKm(s)))}</span></span>
    <span class="chips">${s.promos.map(chip).join("")}</span></button>`;
}


const renderLoc = () => { $("#locText").textContent = loc + ", TP.HCM"; const nl = $("#navLoc"); if (nl) nl.textContent = loc; };
function setLoc(d) {
  loc = d; save("gonow_loc", loc);
  renderLoc(); renderStores();
  $("#from").value = loc; renderRide();   // điểm đón mặc định = khu vực đã chọn
  closeModal(); toast("Đã chọn khu vực " + d);
}
function makeKey(foodId, opt = [], note = "") {
  const normOpt = Array.isArray(opt)
    ? opt.map(o => (o && typeof o === "object" ? `${o.group ?? o.grp ?? ""}:${o.id ?? o.name ?? o.value ?? ""}` : String(o ?? ""))).join(",")
    : String(opt ?? "");
  return `${Number(foodId) || foodId}|${normOpt}|${String(note || "").trim()}`;
}

function lineKey(item) {
  if (!item) return "";
  if (item.k) return String(item.k);
  return makeKey(item.id, item.opt || [], item.note || "");
}
if (typeof lineText !== "function") {
  window.lineText = function (item) {
    if (!item || !Array.isArray(item.opt) || !item.opt.length) return "";
    return item.opt
      .map(o => (typeof o === "string" ? o : (o && (o.name || o.label || o.value || o.id)) || ""))
      .filter(Boolean)
      .join(", ");
  };
}

function unitPrice(itemOrFood, optSel = []) {
  // Hỗ trợ cả 2 kiểu gọi: unitPrice(cartItem) hoặc unitPrice(food, optSel)
  const isCartItem = itemOrFood && typeof itemOrFood === "object" && "id" in itemOrFood && !("price" in itemOrFood);
  const f = isCartItem ? foodById(itemOrFood.id) : itemOrFood;
  if (!f) return 0;

  const base = Number(f.price) || 0;
  const sel = isCartItem ? (itemOrFood.opt || []) : (optSel || []);

  // Nếu có hàm tính giá option riêng (ví dụ optionExtra / optPrice), dùng nó; nếu không thì cộng delta từ danh sách option của món
  if (typeof optionExtra === "function") {
    return Math.max(0, base + (Number(optionExtra(f, sel)) || 0));
  }

  let extra = 0;
  if (Array.isArray(f.options) && Array.isArray(sel)) {
    for (const choice of sel) {
      for (const grp of f.options) {
        const found = (grp.choices || grp.items || []).find(
          c => (c.id ?? c.name ?? c) === (choice && typeof choice === "object" ? (choice.id ?? choice.name) : choice)
        );
        if (found && typeof found === "object") {
          extra += Number(found.price ?? found.extra ?? 0) || 0;
        }
      }
    }
  }
  return Math.max(0, base + extra);
}
// ---- GIỎ HÀNG ----
function cartSubtotal() {
  const list = (typeof direct !== "undefined" && direct) ? [direct] : (cart || []);
  return list.reduce((sum, c) => sum + unitPrice(c) * (Number(c.qty) || 1), 0);
}   // unitPrice: giá món + phụ thu tùy chọn (js/options.js)

function cartChanged(remote) {
  if (!cart.length) cartStore = 0;
  save("gonow_cart", cart); save("gonow_cartstore", cartStore);
  $("#badge").textContent = cart.reduce((s, c) => s + c.qty, 0);
  if (!$("#drawerWrap").hidden) renderDrawer();
  if (!remote) cartPush();   // đã đăng nhập: đẩy giỏ lên Firestore để đăng nhập máy nào cũng thấy
}

// Quán bán món này: ưu tiên quán đang chọn / quán đang có trong giỏ (nếu bán đúng danh mục), không thì quán gần nhất
function pickStoreFor(f, sid = 0) {
  const cur = STORES.find(s => s.id === cartStore);
  return sid || (cur && cart.length && cur.cats.includes(f.cat) ? cur.id
    : (STORES.filter(s => s.cats.includes(f.cat)).sort((x, y) => storeKm(x) - storeKm(y))[0] || {}).id || 0);
}
function addCart(id, sid = 0, qty = 1, after, line = {}) {
  const f = foodById(Number(id) || id);
  if (!f) return;
  direct = null;
  sid = pickStoreFor(f, sid);
  cartStore = sid;                                   // cửa hàng thêm gần nhất (giỏ cho phép nhiều cửa hàng)
  const opt = line.opt || (typeof defaultSel === "function" ? defaultSel(f) : []);
  const note = line.note || "";
  const k = makeKey(f.id, opt, note) + "|s" + sid;   // cùng món nhưng khác cửa hàng → dòng riêng
  const item = cart.find(c => lineKey(c) === k);
  const maxQ = (typeof GUARD !== "undefined" && GUARD.maxQtyPerItem) || 99;
  if (item) item.qty = Math.min(maxQ, item.qty + qty);
  else cart.push({ id: f.id, qty: Math.min(maxQ, qty), opt, note, k, sid });
  cartChanged();
  if (typeof flyToCart === "function") flyToCart();
  toast(`Đã thêm ${f.name} vào giỏ`);
  if (after) after();
}

function changeQty(key, delta) {
  const item = activeCart().find(c => lineKey(c) === String(key));
  if (!item) return;
  item.qty += delta;
  if (direct) { item.qty = Math.max(1, Math.min(GUARD.maxQtyPerItem, item.qty)); renderDrawer(); return; }   // mua ngay: tối thiểu 1
  if (item.qty <= 0) cart = cart.filter(c => lineKey(c) !== String(key));
  cartChanged();
}

// Công thức tiền: tổng = tạm tính − giảm giá + phí giao. Sửa quy tắc giảm giá tại đây.
function calc(subtotal, ship) {
  vouchers = vouchers.filter(v => {
    if (v.min && subtotal < v.min) { voucherMsg = { text: `Mã ${v.code} không còn đủ điều kiện, đã gỡ.`, ok: false }; return false; }
    return true;
  });
  let discount = 0;
  vouchers.forEach(v => { if (v.pct) discount += Math.round(subtotal * v.pct / 100); if (v.freeship) ship = 0; });
  discount = Math.min(discount, subtotal);
  return { subtotal, discount, ship, total: subtotal - discount + ship };
}