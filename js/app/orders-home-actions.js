// [AI] Xác nhận đặt đơn (có kiểm tra chống spam), danh sách đơn hàng/chuyến xe, trang chủ và bảng actions (event delegation).
// Tách từ app.js (dòng 1153–1390). Nạp theo đúng thứ tự trong index.html.
// ---- ĐƠN HÀNG ----
// Bọc ngoài: khóa nút ngay khi bấm (chống click đúp / gửi trùng). Logic thật nằm trong confirmOrderCore.
// Nới lỏng bộ lọc chống spam để không chặn nhầm tài khoản mới / đặt đơn đầu / đặt bình thường
window.guardCheck = function (kind, payload = {}) {
  if (kind === "food") {
    if (!Array.isArray(payload.items) || !payload.items.length) return "Giỏ hàng đang trống.";
    if ((Number(payload.total) || 0) <= 0) return "Giá trị đơn hàng không hợp lệ.";
    return "";
  }
  if (kind === "ride" && window.gnRideGuard && typeof window.gnRideGuard.checkBooking === "function") {
    const res = window.gnRideGuard.checkBooking({
      pickup: payload.pickup || (typeof trip !== "undefined" ? trip.fromLoc : null),
      dropoff: payload.dropoff || (typeof trip !== "undefined" ? trip.toLoc : null),
      when: payload.when || ((typeof trip !== "undefined" && trip.sched) ? "later" : "now"),
      sched: payload.sched || (typeof trip !== "undefined" ? trip.sched : 0),
      skipSubmitLock: true
    });
    return res && !res.ok ? res.message : "";
  }
  return "";
};

if (typeof window.guardOnce !== "function") {
  let _orderLock = false;
  window.guardOnce = async function (fn) {
    if (_orderLock) return;
    _orderLock = true;
    try { return await fn(); }
    finally { setTimeout(() => { _orderLock = false; }, 600); }
  };
}

const confirmOrder = () => guardOnce(confirmOrderCore);
async function confirmOrderCore() {
  if (typeof blockUnverified === "function" && blockUnverified()) return;   // phải đăng nhập và xác minh email mới đặt được
  let detail, items = null, subtotal, ship = 0, store = null;
  if (ctx === "food") {
    const phone = (contact.phone || (user && user.phone) || "").replace(/[\s.]/g, "");
    if (!/^0\d{9}$/.test(phone)) { toast("Nhập số điện thoại hợp lệ (10 số, bắt đầu bằng 0)"); $("#cPhone")?.focus(); return; }
    if (contact.addr.trim().length < 8) { toast("Nhập địa chỉ giao hàng đầy đủ"); $("#cAddr")?.focus(); return; }
    contact.phone = phone; save("gonow_contact", contact);
    store = cartStoreObj();
    const groups = cartGroups();
    // Lưu tên + giá + danh mục tại thời điểm đặt, để admin vẫn thấy đúng dù sau này món bị sửa/xóa
    items = activeCart().map(c => { const f = foodById(c.id), tx = lineText(c), si = storeInfoOf(lineSid(c)); return { id: c.id, qty: c.qty, name: f.name + (tx ? ` (${tx})` : ""), price: unitPrice(c), cat: f.cat, o: c.opt || [], sid: si.id, shop: si.name, ...(c.note ? { note: c.note } : {}) }; });
    const lineOf = i => `${i.name} × ${i.qty}` + (i.note ? ` – ${i.note}` : "");
    detail = groups.length > 1
      ? groups.flatMap(g => [`Cửa hàng: ${g.name} (${g.km} km)`].concat(items.filter(i => i.sid === g.id).map(lineOf)))
      : (store ? [`Cửa hàng: ${store.name}`] : []).concat(items.map(lineOf));
    subtotal = cartSubtotal(); ship = shipFee();
  } else {
    if (trip.sched && trip.sched < Date.now() + 20000) { toast("Giờ hẹn đã qua, hãy chọn lại giờ đón."); closeModal(); renderWhen(); return; }
    const km = distanceKm();
    detail = [`${trip.from} → ${trip.to}`, `${VEHICLES[trip.vehicle].name}, ~${km} km${kmUnit()}`];
    subtotal = fareOf(VEHICLES[trip.vehicle], km);
  }
  const dup = vouchers.find(v => usedCodes().has(v.code));   // kiểm tra lại lúc đặt: mỗi tài khoản chỉ dùng mỗi mã 1 lần
  if (dup) { vouchers = vouchers.filter(v => v !== dup); voucherMsg = { text: `Mã ${dup.code} đã được dùng trước đó, đã gỡ khỏi đơn.`, ok: false }; renderCurrent(); toast(voucherMsg.text); return; }
  const t = calc(subtotal, ship);
  const blocked = guardCheck(ctx, { total: t.total, items, phone: ctx === "food" ? contact.phone : "", addr: ctx === "food" ? contact.addr : "", note: ctx === "food" ? contact.note : "" });
  if (blocked) { toast(blocked); return; }
  // Tầng 4: kiểm tra tọa độ / bán kính phục vụ / GPS thiết bị so với điểm đón-giao
  const geo = await guardGeo(ctx === "food"
    ? { kind: "food", to: contact.loc ? { lat: contact.loc.lat, lng: contact.loc.lng } : null, km: cartKm() }
    : { kind: "ride", from: rideMode === "map" ? trip.fromLoc : null, to: rideMode === "map" ? trip.toLoc : null, km: distanceKm() });
  if (geo.block) { toast(geo.block); return; }
  if (geo.confirm && !(await askConfirm({ icon: "warn", title: "Xác nhận vị trí", text: geo.confirm, yes: "Vẫn đặt", no: "Kiểm tra lại" }))) return;
  const orderId = (typeof ref !== "undefined" && ref) ? ref : ("GN" + Date.now().toString().slice(-6));
  const order = { id: orderId, type: ctx, detail, items, ...t, uid: myUid(), deviceId: guardDeviceId(), gps: geo.gps,
    ...(ctx === "food" ? { phone: contact.phone, address: contact.addr.trim(), note: contact.note.trim(), storeId: store ? store.id : 0, storeName: store ? store.name : "", stores: cartGroups().map(g => ({ id: g.id, name: g.name, km: g.km })), km: cartKm(), geo: contact.loc ? { lat: contact.loc.lat, lng: contact.loc.lng, label: contact.loc.label || "" } : null } : rideExtra(orderId)),
    paid: null,   // luôn trả khi nhận hàng (COD)

    code: vouchers.map(v => v.code).join("+"), codes: vouchers.map(v => v.code), pay: ctx === "food" ? COD : COD_RIDE, status: 0, cancelled: false,
    createdAt: new Date().toLocaleString("vi-VN"), ts: Date.now(),
    customer: user ? user.name + (user.phone ? " • " + user.phone : "") : "Khách vãng lai" };
  orders = load("gonow_orders", orders);   // [FIX] luôn đọc bản mới nhất (admin có thể vừa đổi trạng thái) trước khi thêm đơn
  orders.unshift(order); save("gonow_orders", orders); guardRecord();
  if (ctx === "food") { if (direct) direct = null; else { cart = []; cartChanged(); } } else { trip.sched = 0; renderWhen(); }
  closeModal(); showTab("orders"); window.scrollTo({ top: 0 }); toast(`Đặt thành công! Mã đơn ${order.id}`);
}

// Nội dung chính của đơn: món ăn (ảnh, số lượng, giá) hoặc lộ trình chuyến xe
function orderBody(o) {
  if (o.type === "food") {
    const lines = (o.items || []).map(i => {
      const f = foodById(i.id), name = i.name || (f && f.name);
      if (!name) return "";
      const price = i.price != null ? i.price : f ? f.price : 0;
      return `<li>${pic(f ? imgOf("food", f) : `images/food/${i.id}.jpg`, "thumb", catIcon(i.cat || (f && f.cat)))}<div class="oiName"><b>${esc(name)}</b><small>${money(price)} × ${i.qty}</small></div><b>${money(price * i.qty)}</b></li>`;
    }).join("");
    return (o.storeName ? `<p class="oStore">🏪 <b>${esc(o.storeName)}</b>${o.km ? ` • cách bạn ${o.km} km` : ""}</p>` : "")
      + (lines ? `<ul class="oLines">${lines}</ul>` : `<p>${o.detail.map(esc).join("<br>")}</p>`);
  }
  const [a, b] = o.from ? [o.from, o.to] : String(o.detail[0] || "").split(" → ");
  return `<div class="oRoute"><div><i class="rA">A</i><span>${esc(a || "")}</span></div><div><i class="rB">B</i><span>${esc(b || "")}</span></div></div>`;
}
function orderInfo(o) {
  const rows = o.type === "food"
    ? [["Giao đến", o.address], ["Số điện thoại", o.phone], ["Ghi chú", o.note], ["Thanh toán", o.pay]]
    : [["Phương tiện", o.vehicle || String(o.detail[1] || "").split(",")[0]], ["Quãng đường", o.km ? `~${o.km} km` : ""], ["Giờ đón", o.sched ? fmtWhen(o.sched) : ""], ["Thanh toán", o.pay]];
  const list = rows.filter(r => r[1]);
  return list.length ? `<dl class="oInfo">${list.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : "";
}
function orderCard(o) {
  const food = o.type === "food", steps = food ? FOOD_STEPS : RIDE_STEPS;
  const done = !o.cancelled && o.status === 4, active = !o.cancelled && o.status < 4;
  const live = !food && o.fromLoc && o.toLoc, sim = live ? rideSim(o) : null;
  const wait = !!(live && active && o.status === 0 && sim.waiting);
  const badge = o.cancelled ? '<span class="tag bad">Đã hủy</span>' : wait ? `<span class="tag sch">Hẹn ${fmtWhen(o.sched)}</span>` : `<span class="tag ${done ? "done" : "live"}">${steps[o.status]}</span>`;
  const track = o.cancelled ? '<p class="oCancel">Đơn này đã bị hủy.</p>'
    : `<ol class="track">${steps.map((st, i) => `<li class="${i < o.status || done ? "done" : i === o.status ? "now" : ""}"><i>${i < o.status || done ? "✓" : i + 1}</i><span>${st}</span></li>`).join("")}</ol>`;
  const eta = live && active ? `<p class="etaLine" data-eta="${esc(o.id)}">${esc(etaText(o, sim))}</p>` : "";
  const drv = !food && o.driver && !o.cancelled && o.status >= 1 ? driverHTML(o.driver) : "";
  const rate = !food && done && o.driver ? rateHTML(o) : "";
  const sum = `<div class="oSum"><div><span>Tạm tính</span><span>${money(o.subtotal)}</span></div>
    ${food ? `<div><span>Phí giao hàng</span><span>${money(o.ship)}</span></div>` : ""}
    ${o.discount ? `<div class="disc"><span>Giảm giá${o.code ? ` (${esc(String(o.code).replace(/\+/g, " + "))})` : ""}</span><span>−${money(o.discount)}</span></div>` : ""}
    <div class="tot"><span>Tổng cộng</span><b>${money(o.total)}</b></div></div>`;
  const acts = [
    live && active ? `<button class="btn sm" data-act="track" data-id="${esc(o.id)}">${wait ? "Xem lộ trình" : "Theo dõi trực tiếp"}</button>` : "",
    active && o.status <= 1 ? `<button class="btn sm ghost" data-act="cancel" data-id="${esc(o.id)}">Hủy đơn</button>` : "",
    food && o.items && !active ? `<button class="btn sm" data-act="reorder" data-id="${esc(o.id)}">Đặt lại đơn này</button>` : ""
  ].join("");
  return `<article class="ordCard ${o.cancelled ? "cancelled" : ""}">
    <header><span class="oIcon ${o.type}" aria-hidden="true">${food ? "🍜" : "🛵"}</span>
      <div class="oHead"><b>${food ? "Đơn đồ ăn" : "Chuyến xe"} #${esc(o.id)}</b><small>${esc(o.createdAt)}</small></div>${badge}</header>
    ${track}${eta}${drv}${orderBody(o)}${orderInfo(o)}${sum}${rate}${acts ? `<div class="acts">${acts}</div>` : ""}</article>`;
}

function renderOrders() {
  const type = $("#orderFilter").value, st = $("#orderStatus").value;
  const mine = orders.filter(o => !o.uid || o.uid === myUid());
  const live = mine.filter(o => !o.cancelled && o.status < 4).length, done = mine.filter(o => !o.cancelled && o.status === 4);
  $("#orderStats").hidden = !mine.length;
  $("#orderStats").innerHTML = [["Tổng số đơn", mine.length], ["Đang xử lý", live], ["Hoàn tất", done.length], ["Đã chi tiêu", money(done.reduce((t, o) => t + o.total, 0))]]
    .map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join("");
  const list = mine.filter(o => (type === "all" || o.type === type)
    && (st === "all" || (st === "cancelled" ? o.cancelled : st === "done" ? !o.cancelled && o.status === 4 : !o.cancelled && o.status < 4)));
  $("#orderList").innerHTML = list.length ? list.map(orderCard).join("")
    : `<div class="empty ordEmpty"><span aria-hidden="true">🧾</span><p>${mine.length ? "Không có đơn nào khớp bộ lọc." : "Chưa có đơn nào. Hãy đặt món hoặc đặt xe đầu tiên của bạn!"}</p>${mine.length ? "" : '<button class="btn" data-act="toFoods">Đặt món ngay</button>'}</div>`;
  reveal($("#orderList"));
}

function updateOrder(id, fn) {
  orders = load("gonow_orders", orders);
  const o = orders.find(x => String(x.id) === String(id));
  if (o) {
    fn(o);
    o.upd = Date.now();
    save("gonow_orders", orders);
    if (typeof window.renderOrders === "function") window.renderOrders();
    else renderOrders();
    if (typeof window.renderRideFlow === "function") { try { window.renderRideFlow(); } catch {} }
  }
}

// Ảnh danh mục: ưu tiên images/cat/<tên-không-dấu>.jpg (vd mon-nuoc.jpg), nếu chưa có thì dùng số thứ tự cũ 1.jpg, 2.jpg...
const slug = c => norm(c).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const catPic = (c, i) => `<span class="catImg"><img src="images/cat/${slug(c)}.jpg" alt="" onerror="this.onerror=function(){this.remove()};this.src='images/cat/${i + 1}.jpg'"></span>`;

// ---- TRANG CHỦ: lời chào, ô nhanh, danh mục, ưu đãi ----
function renderHome() {
$("#quick").innerHTML = QUICK.map(([label, act, id], i) =>
  `<button class="qk" data-act="${act}" data-id="${id}"><span class="qIcon"><img src="images/quick/${i + 1}.png?v=2" alt="${label}" referrerpolicy="no-referrer"></span><span>${label}</span></button>`
).join(""); // ... giữ nguyên phần còn lại của renderHome()
  const cats = [...new Set(FOODS.map(f => f.cat))];
  $("#cats").innerHTML = cats.map((c, i) => `<button class="cat" data-act="pickCat" data-id="${c}">
    ${catPic(c, i)}<span>${c}</span></button>`).join("");
  $("#ftCats").innerHTML = cats.map(c => `<li><button class="fl" data-act="pickCat" data-id="${c}">${c}</button></li>`).join("");
  const top = [...FOODS].sort((a, b) => b.rating - a.rating).slice(0, 6);   // 6 món đánh giá cao nhất
  $("#promos").innerHTML = top.map(f => foodCard(f, true)).join("");
  buildFilterUI(); updateRails(); reveal();
}

// ---- SỰ KIỆN: gom vào một chỗ bằng event delegation ----
const actions = {
  home: () => { closeAuth(); showTab("food"); window.scrollTo({ top: 0, behavior: "smooth" }); },
  openCart: openDrawer,
  browse: () => { closeModal(); showTab("food"); goto("#moreStores"); },
  location: () => openModal("location"), setLoc: setLoc,
  store: id => { storeId = id; openModal("store"); },
  search: () => { showTab("food"); renderFood(); goto("#foodList"); },
  searchFor: t => { $("#q").value = t; actions.search(); },
  pickCat: c => { showTab("food"); $("#cat").value = c; renderFood(); goto("#foodList"); },
  favOnly: () => { showTab("food"); $("#onlyFav").checked = true; renderFood(); goto("#foodList"); },
  ride: key => {
    trip.vehicle = key;
    const rfl = window.rideFlow || (window.rideFlow = {});
    rfl.svcId = key;                       // chọn sẵn loại xe khách vừa bấm (bike / car4 / car7)
    rfl.step = "search"; rfl.focus = "dropoff"; rfl.query = ""; rfl.dropoff = null;   // vào thẳng bước chọn điểm đến
    showTab("ride"); renderRide(); window.scrollTo({ top: 0, behavior: "smooth" });
  },
  toPromos: () => { showTab("food"); goto(document.getElementById("gnAds") ? "#gnAds" : "#moreStores"); },
  toStores: () => { showTab("food"); goto("#moreStores"); },
  tab: id => { showTab(id); window.scrollTo({ top: 0 }); },
  go: url => { location.href = url; },
  toFaq: () => { showTab("food"); goto("#faq"); },
  loadMore: () => { storesShown += 6; renderStores(); },
  slide: id => {
    const r = $("#" + id), end = r.scrollLeft + r.clientWidth >= r.scrollWidth - 4;
    r.scrollTo({ left: end ? 0 : r.scrollLeft + r.clientWidth * 0.8, behavior: "smooth" });
  },
  // đăng nhập
  login: () => { if (!user) openAuth(); else { showTab("account"); window.scrollTo({ top: 0 }); } },
  closeAuth: closeAuth,
  openVerify: () => openVerify(),
  vEmailResend: sendVerifyEmail, vEmailCheck: checkEmailVerified,
  vDone: finishVerify,
  authMode: m => { authMode = m; renderAuth(); },
  authSubmit: submitAuth, resetPw: resetPassword,
  togglePass: () => { const p = $("#aPass"), show = p.type === "password"; p.type = show ? "text" : "password"; $(".showPass").textContent = show ? "Ẩn" : "Hiện"; },
  close: closeModal,
  add: id => addCart(id, ctx === "store" && !$("#modal").hidden ? storeId : 0), fav: id => toggleFav(id),
  inc: id => changeQty(id, 1), dec: id => changeQty(id, -1),
  del: key => { if (direct) return closeModal(); cart = cart.filter(c => lineKey(c) !== String(key)); cartChanged(); },
  clear: () => askConfirm({ icon: "trash", danger: true, title: "Xóa toàn bộ giỏ hàng?", text: "Tất cả món trong giỏ sẽ bị xóa.", yes: "Xóa giỏ hàng", no: "Giữ lại" })
    .then(ok => { if (ok) { cart = []; cartChanged(); } }),
  // đặt xe + Google Maps
  useGps: () => locateMe(false),
  swapRoute: () => {
    if (gm.st !== "ready") return;
    [trip.fromLoc, trip.toLoc] = [trip.toLoc, trip.fromLoc];
    $("#pFrom").value = trip.fromLoc ? trip.fromLoc.address : ""; $("#pTo").value = trip.toLoc ? trip.toLoc.address : "";
    updateMarkers(); computeRoute();
  },
  pickSug: async v => {
    const [w, i] = String(v).split(":"), pred = gm.sug[w] && gm.sug[w][+i];
    if (!pred) return;
    $(w === "from" ? "#acFrom" : "#acTo").hidden = true;
    if (!useGoogle) return setPoint(w, { lat: pred.lat, lng: pred.lng, address: pred.label });
    try {
      const place = pred.toPlace();
      await place.fetchFields({ fields: ["location", "formattedAddress"] });
      gm.token = null;   // kết thúc phiên gợi ý
      setPoint(w, { ...ll(place.location), address: pred.text.text });
    } catch (err) { console.warn(err); toast("Không lấy được vị trí địa điểm này."); }
  },
  heroGo: i => { if (i !== hs.i) { showHero(i); restartHero(); } },
  heroPrev: () => moveHero(-1), heroNext: () => moveHero(1),
  toFoods: () => { showTab("food"); goto("#foodList"); },
  toOrders: () => { showTab("orders"); window.scrollTo({ top: 0 }); },
  logout: logout, saveName: saveName, changePw: changePassword,
  reorder: id => {
    const o = orders.find(x => x.id === id), items = o && o.items ? o.items.filter(i => foodById(i.id)) : [];
    if (!items.length) return toast("Các món trong đơn này hiện không còn bán.");
    const go = () => { cart = items.map(i => { const sid = Number(i.sid) || Number(o.storeId) || 0; return { id: i.id, qty: i.qty, opt: i.o || [], note: i.note || "", k: makeKey(i.id, i.o || [], i.note || "") + "|s" + sid, sid }; }); cartStore = o.storeId || 0; cartChanged(); openDrawer(); toast("Đã thêm lại các món vào giỏ"); };
    if (cart.length) askConfirm({ icon: "warn", title: "Thay giỏ hàng hiện tại?", text: "Giỏ đang có món khác. Đặt lại sẽ thay bằng các món của đơn này.", yes: "Thay giỏ hàng", no: "Giữ giỏ cũ" }).then(ok => { if (ok) go(); });
    else go();
  },
  veh: key => { trip.vehicle = key; renderRide(); },
  book: () => {
    if (distanceKm() <= 0) return;
    if (trip.sched && trip.sched < Date.now() + 30000) { toast("Giờ hẹn đã qua, hãy chọn lại giờ đón."); return renderWhen(); }
    openModal("ride");
  },
  applyV: applyVoucher, confirm: confirmOrder,
  cancel: id => {
    const curList = load("gonow_orders", typeof orders !== "undefined" ? orders : []);
    const target = Array.isArray(curList) ? curList.find(x => String(x.id) === String(id)) : null;
    const isAssignedRide = target && target.type === "ride" && Number(target.status || 0) >= 1;
    const warnText = isAssignedRide
      ? `Tài xế đã nhận chuyến ${id}. Hủy chuyến lúc này có thể trừ điểm uy tín và tạm khóa đặt xe nếu hủy nhiều lần.`
      : `Đơn ${id} sẽ bị hủy và không thể khôi phục.`;
    return askConfirm({ icon: "warn", danger: true, title: "Hủy đơn này?", text: warnText, yes: "Hủy đơn", no: "Giữ đơn" })
      .then(ok => {
        if (!ok) return;
        updateOrder(id, o => {
          o.cancelled = true;
          o.cancelledAt = Date.now();
          const w1 = typeof guardCancel === "function" ? guardCancel(o) : "";
          const w2 = (window.gnRideGuard && typeof window.gnRideGuard.onRideCancelled === "function")
            ? window.gnRideGuard.onRideCancelled(o)
            : "";
          const msg = w2 || w1;
          if (msg) setTimeout(() => toast(msg), 350);
        });
      });
  },
  resetDemo: () => askConfirm({ icon: "trash", danger: true, title: "Xóa dữ liệu demo?", text: "Giỏ hàng, món yêu thích và lịch sử đơn sẽ bị xóa khỏi trình duyệt này.", yes: "Xóa dữ liệu", no: "Giữ lại" })
    .then(ok => {
      if (!ok) return;
      clearDemoData(); cart = []; favs = []; orders = [];
      cartChanged(); renderHome(); renderFood(); renderOrders(); toast("Đã xóa dữ liệu demo");
    })
};