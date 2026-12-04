// [AI] Lưới quán, menu dọc điện thoại, hiệu ứng hiện dần khi cuộn + giỏ hàng bay, bộ lọc món (danh mục, mức giá).
// Tách từ app.js (dòng 1391–1476). Nạp theo đúng thứ tự trong index.html.
// ==========================================================================
// [AI] BẢN CẬP NHẬT: menu dọc điện thoại, hiệu ứng, đồng bộ giỏ hàng theo tài khoản,
// đặt xe nâng cao (địa điểm đã lưu, hẹn giờ, tài xế, theo dõi trực tiếp, đánh giá), bộ lọc món.
// ==========================================================================

// Phần "cửa hàng" đã bỏ khỏi trang chủ; giữ hàm rỗng để các nơi còn gọi không báo lỗi (lỗi này từng làm init() dừng giữa chừng).
// Lưới quán kiểu Grab: ảnh lớn + thẻ cam "Giảm …" + tên + ★ điểm + khoảng cách; sắp theo quãng đường từ khu vực đã chọn
const storeTag = s => { const v = VOUCHERS[(s.promos || [])[0]]; return v ? (v.pct ? `Giảm ${v.pct}%` : v.freeship ? "Freeship" : "Ưu đãi") : ""; };
function renderStores() {
  const el = $("#storeGrid"); if (!el) return;
  el.innerHTML = [...STORES].sort((a, b) => storeKm(a) - storeKm(b)).map(s => `<button class="gStore" data-act="store" data-id="${s.id}">
    <span class="gPic">${pic(imgOf("store", s), "gImg", catIcon(s.cats[0]))}${storeTag(s) ? `<i class="gTag">${storeTag(s)}</i>` : ""}</span>
    <span class="gName">${esc(s.name)}</span>
    <span class="gMeta"><b>★ ${s.rating}</b><span>${storeKm(s)} km</span></span></button>`).join("");
}

// ---- Menu dọc (điện thoại) ----
function openNav() {
  const w = $("#navWrap"); w.hidden = false; document.body.classList.add("noScroll");
  requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add("on")));
}
function closeNav() {
  const w = $("#navWrap"); if (w.hidden) return;
  w.classList.remove("on"); document.body.classList.remove("noScroll");
  setTimeout(() => { if (!w.classList.contains("on")) w.hidden = true; }, 230);
}
function renderNavUser() {
  const n = $("#navUser"); if (!n) return;
  n.innerHTML = user
    ? `${avatarHTML(user)}<div class="nuTxt"><b>${esc(user.name)}</b><small>${esc(user.email || "")}</small></div>`
    : `<div class="nuTxt"><b>Chào bạn!</b><small>Đăng nhập để lưu giỏ hàng và đơn hàng</small></div><button class="btn sm" data-act="login">Đăng nhập</button>`;
  $("#navAccount").hidden = !user; $("#navLogout").hidden = !user;
  $("#navLoc").textContent = loc;
}

// ---- Hiệu ứng: hiện dần khi cuộn + nút thêm giỏ "bay" vào giỏ ----
const reveal = (() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = "IntersectionObserver" in window && !calm
    ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px", threshold: 0.05 })
    : null;
  return root => {
    if (!io) return;
    (root || document).querySelectorAll(".card:not(.rv),.cat:not(.rv),.qk:not(.rv),.secHead:not(.rv),.ordCard:not(.rv)").forEach((el, i) => {
      el.classList.add("rv"); el.style.setProperty("--d", Math.min(i % 8, 7) * 50 + "ms"); io.observe(el);
    });
  };
})();

function flyToCart() {
  const btn = lastActEl; lastActEl = null;
  const cartEl = document.querySelector(".cartBtn");
  const bump = () => { if (!cartEl) return; cartEl.classList.remove("bump"); void cartEl.offsetWidth; cartEl.classList.add("bump"); };
  if (!btn || btn.dataset.act !== "add" || !cartEl || !cartEl.getClientRects().length || matchMedia("(prefers-reduced-motion: reduce)").matches) return bump();
  const src = btn.closest(".card,.menuRow"), img = src && src.querySelector("img");
  const a = (img || btn).getBoundingClientRect(), b = cartEl.getBoundingClientRect(), S = 56;
  const el = document.createElement("div"); el.className = "fly";
  if (img && img.currentSrc) el.style.backgroundImage = `url("${img.currentSrc}")`;
  const sx = a.left + a.width / 2 - S / 2, sy = a.top + a.height / 2 - S / 2;
  el.style.left = sx + "px"; el.style.top = sy + "px";
  document.body.appendChild(el);
  const dx = b.left + b.width / 2 - S / 2 - sx, dy = b.top + b.height / 2 - S / 2 - sy;
  const run = el.animate([
    { transform: "translate(0,0) scale(1)", opacity: 1 },
    { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 70}px) scale(.8)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${dx}px,${dy}px) scale(.2)`, opacity: 0.5 }
  ], { duration: 680, easing: "cubic-bezier(.45,.05,.35,1)" });
  run.onfinish = () => { el.remove(); bump(); };
}

// ---- Bộ lọc món: chip danh mục, mức giá, sắp xếp, nút yêu thích ----
const PRICES = [[0, "Mọi giá"], [50000, "Dưới 50K"], [100000, "Dưới 100K"]];
function buildFilterUI() {
  const cats = [...new Set(FOODS.map(f => f.cat))];
  $("#fCats").innerHTML = `<button class="fChip" data-act="setCat" data-id="all">Tất cả</button>`
    + cats.map(c => `<button class="fChip" data-act="setCat" data-id="${esc(c)}"><span aria-hidden="true">${catIcon(c)}</span>${esc(c)}</button>`).join("");
  $("#fPrice").innerHTML = PRICES.map(([v, t]) => `<button data-act="setPrice" data-id="${v}">${t}</button>`).join("");
  syncFilterUI();
}
function syncFilterUI() {
  const cat = $("#cat").value, price = +$("#price").value, fav = $("#onlyFav").checked;
  document.querySelectorAll("#fCats .fChip").forEach(b => b.classList.toggle("on", b.dataset.id === cat));
  document.querySelectorAll("#fPrice button").forEach(b => b.classList.toggle("on", +b.dataset.id === price));
  const f = $("#fFav"); f.classList.toggle("on", fav); f.setAttribute("aria-pressed", fav); $("#favN").textContent = favs.length;
}

