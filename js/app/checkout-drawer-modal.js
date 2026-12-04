// [AI] Ngăn kéo giỏ hàng + hộp thanh toán, bản đồ xác nhận địa chỉ giao hàng, hiển thị phương thức/tổng tiền, áp dụng mã giảm giá.
// Tách từ app.js (dòng 977–1152). Nạp theo đúng thứ tự trong index.html.
// ---- GIỎ HÀNG (ngăn kéo) + MODAL ----
function resetCheckout(mode) {
  ctx = mode; vouchers = []; voucherMsg = { text: "", ok: false };
  ref = "GN" + Date.now().toString().slice(-8);
}
function openDrawer() { direct = null; guardOpen(); resetCheckout("food"); $("#modal").hidden = true; $("#drawerWrap").hidden = false; renderDrawer(); }
function openModal(mode) { guardOpen(); resetCheckout(mode); $("#drawerWrap").hidden = true; $("#modal").hidden = false; renderModal(); }
const closeModal = () => { direct = null; $("#modal").hidden = true; $("#drawerWrap").hidden = true; };
const renderCurrent = () => (ctx === "food" ? renderDrawer() : renderModal());

// Phần chung: mã giảm giá + cách thanh toán (+ QR) và bảng tổng tiền
const contactHTML = () => ctx !== "food" ? "" : `<div style="display:grid;gap:8px;margin:12px 0">
    <input class="v" id="cPhone" inputmode="tel" autocomplete="tel" placeholder="Số điện thoại nhận hàng" value="${esc(contact.phone || (user && user.phone) || "")}">
    <input class="v" id="cAddr" autocomplete="street-address" placeholder="Địa chỉ giao (số nhà, đường, phường)" value="${esc(contact.addr)}">
    <input class="v" id="cNote" placeholder="Ghi chú cho quán (không bắt buộc)" value="${esc(contact.note)}"></div>${addrMapHTML()}`;

// ---- Bản đồ xác nhận địa chỉ giao hàng (OpenStreetMap, miễn phí) ----
const am = { map: null, mk: null, seq: 0, fseq: 0, t: 0, res: "", msg: "" };
const addrHas = () => !!contact.loc;
function addrMapHTML() {
  return `<div class="addrBox"><div class="addrHead"><b>Đây có đúng chỗ bạn ở không?</b><button type="button" class="link2" data-act="addrGps">📍 Dùng vị trí của tôi</button></div>
    <div class="addrMapWrap"><div id="addrMap" class="addrMap"></div></div>
    <p class="addrRes ${contact.loc ? "ok" : ""}" id="addrRes">${esc(am.msg || am.res || "")}</p>
    <p class="addrHint">Nhập địa chỉ ở trên, bản đồ sẽ tự tìm. Nếu ghim chưa đúng, hãy kéo ghim hoặc chạm vào bản đồ để chọn lại. Đây chỉ giúp tài xế tìm nhà dễ hơn.</p></div>`;
}
function addrSay(msg, res) { if (msg !== undefined) am.msg = msg; if (res !== undefined) am.res = res; const n = $("#addrRes"); if (n) { n.textContent = am.msg || am.res || ""; n.classList.toggle("ok", !!contact.loc && !am.msg); } }
async function addrMapMount() {
  const el = $("#addrMap"); if (!el || ctx !== "food") return;
  if (am.map) { try { am.map.remove(); } catch (e) {} am.map = am.mk = null; }
  const seq = ++am.seq;
  try { await loadLeaflet(); } catch (err) { addrSay("Chưa tải được bản đồ (kiểm tra mạng). Bạn vẫn đặt hàng được bình thường."); return; }
  if (seq !== am.seq || !document.body.contains(el)) return;
  const l0 = contact.loc;
  am.map = L.map(el, { zoomControl: true }).setView(l0 ? [l0.lat, l0.lng] : [10.7769, 106.7009], l0 ? 17 : 12);
  if (typeof window.gnAttachMapTiles === "function") window.gnAttachMapTiles(am.map, { maxZoom: 19, attribution: "© OpenStreetMap © CARTO" });
  else L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", { subdomains: "abcd", maxZoom: 19, attribution: "© OpenStreetMap © CARTO" }).addTo(am.map);
  am.map.on("click", e => addrPin({ lat: e.latlng.lat, lng: e.latlng.lng }));
  if (l0) addrMarker(l0); else if (contact.addr.trim().length >= 8) addrFind();
  [80, 400].forEach(ms => setTimeout(() => am.map && am.map.invalidateSize(), ms));
}
function addrMarker(pt) {
  if (!am.map) return;
  if (am.mk) am.mk.setLatLng([pt.lat, pt.lng]);
  else {
    am.mk = L.marker([pt.lat, pt.lng], { draggable: true, title: "Vị trí nhận hàng", icon: L.divIcon({ className: "osmPin", html: '<div class="pin to">●</div>', iconSize: [32, 42], iconAnchor: [16, 41] }) }).addTo(am.map);
    am.mk.on("dragend", () => { const c = am.mk.getLatLng(); addrPin({ lat: c.lat, lng: c.lng }); });
  }
}
async function addrPin(pt, label) {                 // đặt ghim + ghi nhớ; chưa có tên đường thì hỏi OpenStreetMap
  contact.loc = { lat: +pt.lat.toFixed(6), lng: +pt.lng.toFixed(6), label: label || "" };
  addrMarker(contact.loc); save("gonow_contact", contact);
  if (am.map) am.map.setView([pt.lat, pt.lng], Math.max(am.map.getZoom(), 17));
  addrSay("", "Đang xác định vị trí…");
  if (!label) { const l = await osmReverse(pt); if (contact.loc && contact.loc.lat === +pt.lat.toFixed(6)) { contact.loc.label = l; save("gonow_contact", contact); } label = l; }
  addrSay("", "Ghim đang ở: " + label);
}
async function addrFind() {
  const text = contact.addr.trim(); if (text.length < 5 || !am.map) return;
  const seq = ++am.fseq; addrSay("Đang tìm trên bản đồ…");
  try {
    const list = await osmSearch(/hồ chí minh|hcm|sài gòn/i.test(text) ? text : text + ", Hồ Chí Minh");
    if (seq !== am.fseq) return;
    if (!list.length) { addrSay("Chưa tìm thấy địa chỉ này. Hãy chạm vào bản đồ để chọn đúng chỗ bạn ở."); return; }
    addrSay(""); addrPin({ lat: list[0].lat, lng: list[0].lng }, list[0].label);
  } catch (err) { console.warn("Tìm địa chỉ giao:", err); addrSay("Chưa tìm được địa chỉ lúc này. Bạn có thể chạm vào bản đồ để chọn chỗ."); }
}
function addrGps() {
  if (!navigator.geolocation) return toast("Thiết bị không hỗ trợ định vị.");
  if (!am.map) return toast("Bản đồ chưa sẵn sàng.");
  addrSay("Đang lấy vị trí của bạn…");
  navigator.geolocation.getCurrentPosition(
    pos => addrPin({ lat: pos.coords.latitude, lng: pos.coords.longitude }).then(() => { if (contact.loc && contact.loc.label && contact.addr.trim().length < 8) { contact.addr = contact.loc.label; save("gonow_contact", contact); const i = $("#cAddr"); if (i) i.value = contact.addr; } }),
    () => addrSay("Không lấy được vị trí. Hãy cho phép truy cập vị trí hoặc chạm vào bản đồ."), { enableHighAccuracy: true, timeout: 10000 });
}
function payHTML(t) {
  const ride = ctx !== "food", used = usedCodes();
  const sug = Object.entries(VOUCHERS).filter(([c, v]) => v.type === ctx && !vouchers.some(x => x.code === c) && !used.has(c));
  return contactHTML() + `<div class="vbox"><input class="v" id="vcode" placeholder="Nhập mã giảm giá" autocomplete="off" value="">
      <button class="btn sm" data-act="applyV">Áp dụng</button></div>
    ${vouchers.length ? `<div class="vApplied">${vouchers.map(v => `<span class="vTag"><b>${esc(v.code)}</b><i>${esc(v.text || "")}</i><button type="button" data-act="rmV" data-id="${esc(v.code)}" aria-label="Gỡ mã ${esc(v.code)}">✕</button></span>`).join("")}</div>` : ""}
    <p class="msg ${voucherMsg.ok ? "ok" : "bad"}">${esc(voucherMsg.text)}</p>
    ${sug.length ? `<div class="vSug"><span>Mã dành cho bạn:</span>${sug.map(([c, v]) => `<button type="button" data-act="pickV" data-id="${esc(c)}" title="${esc(v.text || "")}">${esc(c)}</button>`).join("")}</div>` : ""}
    <div class="codBox"><span class="codIcon" aria-hidden="true">💵</span>
      <div><b>${ride ? "Trả tiền mặt cho tài xế" : "Thanh toán khi nhận hàng (COD)"}</b>
      <small>${ride ? "Thanh toán trực tiếp khi hoàn thành chuyến." : "Bạn chỉ trả tiền khi đã nhận món. Hãy chuẩn bị " + money(t.total) + " tiền mặt."}</small></div></div>`;
}
function sumHTML(t) {
  return `<div class="sum"><div class="row"><span>Tạm tính</span><span>${money(t.subtotal)}</span></div>
    ${ctx === "food" ? `<div class="row"><span>Phí giao hàng</span><span>${money(t.ship)}</span></div>` : ""}
    <div class="row"><span>Giảm giá</span><span>−${money(t.discount)}</span></div>
    <div class="row total"><span>Tổng cộng</span><span>${money(t.total)}</span></div></div>`;
}
const confirmLabel = () => (ctx === "food" ? "Đặt hàng (COD)" : trip.sched ? "Xác nhận hẹn xe" : "Xác nhận đặt xe");

function renderDrawer() {
  const body = $("#drawerBody"), keep = body.querySelector(".dScroll")?.scrollTop || 0, oldMap = $("#addrMap");
  const close = `<div class="dHead"><button class="dx" data-act="close" aria-label="Đóng"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>`;
  if (!activeCart().length) {
    body.innerHTML = close + `<div class="dEmpty"><span class="emptyArt"><img src="images/empty-cart.png" alt="" onerror="this.remove()"></span>
      <h3>Bắt đầu chọn món!</h3><p>Thêm món ăn vào giỏ hàng và đặt đơn tại đây.</p>
      <button class="link2" data-act="browse">Duyệt cửa hàng</button></div>`;
    return;
  }
  const t = calc(cartSubtotal(), shipFee());
  const lines = activeCart().map(c => { const f = foodById(c.id), k = esc(lineKey(c)), up = unitPrice(c), tx = lineText(c); return `<div class="line">${pic(imgOf("food", f), "thumb")}
      <div class="lmeta"><b>${esc(f.name)}</b>${tx ? `<small class="lopt">${esc(tx)}</small>` : ""}${c.note ? `<small class="lopt">Ghi chú: ${esc(c.note)}</small>` : ""}<small>${money(up)}</small>
        <span class="qty"><button data-act="dec" data-id="${k}" aria-label="Giảm">−</button><i>${c.qty}</i><button data-act="inc" data-id="${k}" aria-label="Tăng">+</button></span></div>
      <b>${money(up * c.qty)}</b><button class="ico" data-act="del" data-id="${k}" aria-label="Xóa ${esc(f.name)}">✕</button></div>`; }).join("");
  body.innerHTML = close + `<h2 class="dTitle">${direct ? "Mua ngay" : "Giỏ hàng của bạn"}</h2>
    ${cartGroups().length ? `<p style="margin:0 20px 8px;font-size:13px;opacity:.8">${cartGroups().length > 1 ? "Giỏ gồm " + cartGroups().length + " cửa hàng (mỗi cửa hàng một phí giao)" : "Cửa hàng"}: ${cartGroups().map(g => `<b>${esc(g.name)}</b> • ${g.km} km`).join(" &nbsp;|&nbsp; ")}</p>` : ""}
    <div class="dScroll">${lines}${direct ? '<p class="note" style="margin:6px 0 0">Đơn này tách riêng, không ảnh hưởng giỏ hàng của bạn.</p>' : '<button class="link" data-act="clear">Xóa toàn bộ giỏ hàng</button>'}${payHTML(t)}</div>
    <div class="dFoot">${sumHTML(t)}<button class="btn block" data-act="confirm">${confirmLabel()}</button></div>`;
  body.querySelector(".dScroll").scrollTop = keep;
  const ph = $("#addrMap");                       // giữ nguyên bản đồ đang chạy khi giỏ vẽ lại (không bị tải lại / nháy)
  if (ph) { if (oldMap && am.map) { ph.replaceWith(oldMap); setTimeout(() => am.map && am.map.invalidateSize(), 50); } else addrMapMount(); }
}

function renderModal() {
  $("#modal .box").classList.toggle("mDetail", ctx === "detail");
  if (ctx === "detail") return renderDetail();
  if (ctx === "location") {
    $("#modalBody").innerHTML = `<h2>Chọn khu vực của bạn</h2><p class="note">Vị trí mô phỏng. Khoảng cách cửa hàng sẽ tính theo khu vực bạn chọn.</p><div style="margin-top:12px">`
      + Object.keys(DISTRICTS).map(d => `<button class="opt ${d === loc ? "sel" : ""}" data-act="setLoc" data-id="${d}"><span>${d}, TP.HCM</span><span>${d === loc ? "✓" : ""}</span></button>`).join("") + "</div>";
    return;
  }
  if (ctx === "store") {
    const s = STORES.find(x => x.id === storeId), km = storeKm(s);
    const menu = FOODS.filter(f => s.cats.includes(f.cat));
    $("#modalBody").innerHTML = `<h2>${s.name}</h2>
      <p class="sub">${km} km • khoảng ${storeMin(km)} phút • ★ ${s.rating} • Giao ${money(SHIP_FEE)}</p>
      <div class="chips" style="margin-bottom:8px">${s.promos.map(chip).join("")}</div>
      ${menu.map(f => `<div class="menuRow"><span class="clk" data-act="detail" data-id="${f.id}" role="button" tabindex="0" aria-label="Xem chi tiết ${esc(f.name)}">${pic(imgOf("food", f), "thumb")}</span><span class="mi" style="margin-left:0"><b>${f.name}</b><small>${f.desc}</small></span><b>${money(f.price)}</b>
        <button class="cartIco sm" data-act="add" data-id="${f.id}" aria-label="Thêm ${esc(f.name)} vào giỏ hàng" title="Thêm vào giỏ hàng">${CART_SVG}</button></div>`).join("")}
      <div class="acts"><button class="btn" data-act="openCart">Xem giỏ hàng</button><button class="btn ghost" data-act="close">Tiếp tục xem</button></div>`;
    return;
  }
  // ctx === "ride": xác nhận chuyến xe
  const v = VEHICLES[trip.vehicle], km = distanceKm();
  const t = calc(fareOf(v, km), 0);
  $("#modalBody").innerHTML = `<h2>Xác nhận chuyến xe</h2>
    <div class="row"><span>${esc(trip.from)} → ${esc(trip.to)}</span><b>~${km} km</b></div>
    <div class="row"><span>${v.name}</span><b>${money(t.subtotal)}</b></div>
    ${trip.sched ? `<div class="row"><span>Giờ đón</span><b>${fmtWhen(trip.sched)}</b></div>` : ""}
    <p class="note">${rideMode === "map" ? "Giá chỉ là ước tính, có thể thay đổi theo thực tế." : "Khoảng cách mô phỏng, giá chỉ là ước tính."}</p>
    ${payHTML(t)}${sumHTML(t)}
    <div class="acts"><button class="btn" data-act="confirm">${confirmLabel()}</button><button class="btn ghost" data-act="close">Hủy chuyến</button></div>`;
}

function applyVoucher(pick) {
  const code = (typeof pick === "string" && pick ? pick : ($("#vcode") ? $("#vcode").value : "")).trim().toUpperCase();
  const v = VOUCHERS[code];
  const subtotal = ctx === "food" ? cartSubtotal() : fareOf(VEHICLES[trip.vehicle], distanceKm());
  const clash = v && vouchers.find(x => vKind(x) === vKind(v));
  const set = (text, ok) => { voucherMsg = { text, ok }; };
  if (!code) set("Vui lòng nhập mã giảm giá.", false);
  else if (!v) set("Mã không tồn tại.", false);
  else if (v.type !== ctx) set(`Mã ${code} chỉ áp dụng cho ${v.type === "food" ? "đơn đồ ăn" : "chuyến xe"}.`, false);
  else if (!user) set("Hãy đăng nhập để dùng mã giảm giá (mỗi tài khoản dùng mỗi mã 1 lần).", false);
  else if (vouchers.some(x => x.code === code)) set(`Mã ${code} đã được áp dụng rồi.`, false);
  else if (usedCodes().has(code)) set(`Tài khoản của bạn đã dùng mã ${code} rồi, mỗi mã chỉ dùng được 1 lần.`, false);
  else if (v.min && subtotal < v.min) set(`Mã ${code} cần đơn từ ${money(v.min)}.`, false);
  else if (clash) set(`Mã ${code} cùng loại với ${clash.code}. Chỉ cộng dồn được các mã khác loại (giảm % + miễn phí giao).`, false);
  else { vouchers.push({ code, ...v }); set(`Đã áp dụng ${code}: ${v.text}`, true); }
  renderCurrent();
}

// Dự phòng nếu chưa khai báo ở file khác
if (typeof guardCheck !== "function") {
  window.guardCheck = function () { return ""; };
}
if (typeof guardRecord !== "function") {
  window.guardRecord = function () {};
}
if (typeof guardCancel !== "function") {
  window.guardCancel = function () {};
}