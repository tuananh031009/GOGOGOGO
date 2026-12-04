// [AI] Ô tìm kiếm trên thanh header: tìm quán + món và hiện kết quả trong bảng nổi ngay dưới ô (không đổi bố cục trang → không bị nhảy).
// Trước đây ô này vẽ kết quả vào danh sách món đã bị ẩn khỏi trang chủ nên gõ gì cũng không thấy gì.
// Chặn các bộ xử lý cũ của riêng ô #q (lọc lại lưới ẩn, giữ min-height, cuộn...) bằng listener ở window (pha capture).
// Nạp SAU food-hub.js.
(function headerSearch() {
  const q = document.getElementById("q"); if (!q) return;
  const box = q.closest(".search") || q.parentElement;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const N = s => { s = String(s || "").toLowerCase(); try { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d"); } catch (e) { return s; } };
  const money = n => Number(n || 0).toLocaleString("vi-VN") + "đ";
  const icon = c => (typeof catIcon === "function" ? catIcon(c) : "🍽️");

  const st = document.createElement("style");
  st.textContent = `
    #gnSearchPanel{position:fixed;z-index:10035;background:#fff;border:1px solid #e4e9e6;border-radius:16px;box-shadow:0 18px 44px rgba(7,24,54,.22);
      max-height:min(70vh,560px);overflow-y:auto;overscroll-behavior:contain;padding:6px 0;color:#111827}
    #gnSearchPanel[hidden]{display:none}
    #gnSearchPanel .gnSH{padding:10px 16px 4px;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#6b7280}
    #gnSearchPanel .gnSR{display:flex;align-items:center;gap:12px;width:100%;padding:8px 16px;border:0;background:none;text-align:left;cursor:pointer;font:inherit;color:inherit}
    #gnSearchPanel .gnSR:hover,#gnSearchPanel .gnSR:focus-visible{background:#ebf3ff;outline:0}
    #gnSearchPanel .gnST{position:relative;flex:none;width:48px;height:48px;border-radius:12px;overflow:hidden;background:#eef2f0;display:grid;place-items:center;font-size:22px}
    #gnSearchPanel .gnST img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    #gnSearchPanel .gnSI{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
    #gnSearchPanel .gnSI span{font-size:14.5px;font-weight:700;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    #gnSearchPanel .gnSI small{font-size:12.5px;color:#6b7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #gnSearchPanel .gnSP{flex:none;font-weight:800;color:#0052cc;font-size:14px}
    #gnSearchPanel .gnSE{padding:26px 18px;text-align:center;color:#6b7280;font-size:14px}
  `;
  document.head.appendChild(st);
  const panel = document.createElement("div");
  panel.id = "gnSearchPanel"; panel.hidden = true; panel.setAttribute("role", "listbox");
  document.body.appendChild(panel);

  const hide = () => { panel.hidden = true; };
  function place() {
    if (panel.hidden) return;
    const r = box.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    const w = Math.min(vw - 16, Math.max(r.width, 360));
    panel.style.top = Math.round(r.bottom + 8) + "px";
    panel.style.left = Math.round(Math.min(Math.max(8, r.left), vw - w - 8)) + "px";
    panel.style.width = Math.round(w) + "px";
  }
  const thumb = (src, c) => `<span class="gnST">${esc(icon(c))}${src ? `<img src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()">` : ""}</span>`;

  function render() {
    const kw = N(q.value).trim().split(/\s+/).filter(Boolean);
    if (!kw.length) return hide();
    const hit = t => { t = N(t); return kw.every(k => t.includes(k)); };
    const brands = window.GN_FAMOUS_BRANDS || [];
    const stores = brands.filter(b => hit([b.name, b.cat, (b.cats || []).join(" ")].join(" "))).slice(0, 5);
    const seen = new Set(), dishes = [];
    brands.forEach(b => (b.dishes || []).forEach(d => {
      if (hit([d.name, d.menuGroup, b.name].join(" "))) { dishes.push({ k: "b", id: b.id, name: d.name, price: d.price, img: d.img || b.cover, sub: b.name }); seen.add(String(d.id)); }
    }));
    (typeof FOODS !== "undefined" ? FOODS : []).forEach(f => {
      if (!seen.has(String(f.id)) && hit([f.name, f.cat].join(" "))) dishes.push({ k: "f", id: f.id, name: f.name, price: f.price, img: typeof imgOf === "function" ? imgOf("food", f) : "", sub: f.cat, cat: f.cat });
    });
    let html = "";
    if (stores.length) html += `<div class="gnSH">Quán</div>` + stores.map(b => `<button type="button" class="gnSR" role="option" data-k="s" data-id="${esc(b.id)}">${thumb(b.cover, "")}<span class="gnSI"><span>${esc(b.name)}</span><small>${esc(b.cat || "")}${b.eta ? " • " + esc(b.eta) : ""}</small></span></button>`).join("");
    if (dishes.length) html += `<div class="gnSH">Món ăn</div>` + dishes.slice(0, 12).map(d => `<button type="button" class="gnSR" role="option" data-k="${d.k}" data-id="${esc(d.id)}">${thumb(d.img, d.cat)}<span class="gnSI"><span>${esc(d.name)}</span><small>${esc(d.sub || "")}</small></span><b class="gnSP">${money(d.price)}</b></button>`).join("");
    if (!html) html = `<div class="gnSE">Không tìm thấy “${esc(q.value.trim())}”.<br>Thử từ khóa khác, ví dụ: gà, trà sữa, pizza…</div>`;
    panel.innerHTML = html; panel.hidden = false; panel.scrollTop = 0; place();
  }

  panel.addEventListener("mousedown", e => e.preventDefault());      // bấm vào bảng không làm ô tìm kiếm mất focus
  panel.addEventListener("click", e => {
    const r = e.target.closest(".gnSR"); if (!r) return;
    const k = r.dataset.k, id = r.dataset.id;
    hide(); q.blur();
    if (k === "f" && typeof actions !== "undefined" && actions.detail) actions.detail(Number(id));
    else if (typeof window.openGoNowMerchantDetail === "function") window.openGoNowMerchantDetail(Number(id) || id);
  });

  // window + capture = chạy trước mọi bộ xử lý cũ của ô #q → chặn chúng
  window.addEventListener("input", e => { if (e.target !== q) return; e.stopImmediatePropagation(); render(); }, true);
  window.addEventListener("keydown", e => {
    if (e.target !== q) return;
    if (e.key === "Enter") { e.preventDefault(); e.stopImmediatePropagation(); render(); const f = panel.querySelector(".gnSR"); if (f && !panel.hidden && panel.querySelectorAll(".gnSR").length === 1) f.click(); }
    else if (e.key === "Escape") { hide(); }
  }, true);
  q.addEventListener("search", render);
  q.addEventListener("focus", () => { if (q.value.trim()) render(); });
  document.addEventListener("click", e => { if (!panel.hidden && !panel.contains(e.target) && !box.contains(e.target)) hide(); });
  window.addEventListener("resize", place);
  window.addEventListener("scroll", place, { passive: true });
  if (typeof actions !== "undefined") actions.search = () => { q.focus(); render(); };   // nút kính lúp + searchFor
})();