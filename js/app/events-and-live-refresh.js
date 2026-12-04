// [AI] Bổ sung actions, các trình nghe sự kiện (click/input/keydown), tự làm mới khi admin đổi dữ liệu hoặc Firestore cập nhật.
// Tách từ app.js (dòng 1737–1862). Nạp theo đúng thứ tự trong index.html.
// ---- Hành động mới ----
Object.assign(actions, {
  openNav, closeNav,
  setCat: c => { $("#cat").value = c; renderFood(); },
  setPrice: p => { $("#price").value = String(p); renderFood(); },
  toggleFavOnly: () => { const c = $("#onlyFav"); c.checked = !c.checked; renderFood(); },
  pickV: c => applyVoucher(String(c)),
  rmV: c => { vouchers = vouchers.filter(v => v.code !== c); voucherMsg = { text: "", ok: false }; renderCurrent(); },
  usePlace: k => {
    if (gm.st !== "ready" || !places[k]) return toast("Bản đồ chưa sẵn sàng.");
    setPoint(trip.fromLoc ? "to" : "from", { ...places[k] }); toast(`Đã chọn ${k === "home" ? "Nhà" : "Công ty"}`);
  },
  savePlace: k => {
    const p = trip.toLoc || trip.fromLoc;
    if (!p) return toast("Chọn điểm đến trên bản đồ trước, rồi bấm ＋ để lưu.");
    places[k] = { lat: +p.lat.toFixed(5), lng: +p.lng.toFixed(5), address: p.address };
    save("gonow_places", places); placesPush(); renderPlaces(); toast(`Đã lưu ${k === "home" ? "Nhà" : "Công ty"}: ${shortLabel(p.address)}`);
  },
  delPlace: k => { delete places[k]; save("gonow_places", places); placesPush(); renderPlaces(); },
  whenNow: () => { trip.sched = 0; renderWhen(); renderRide(); },
  whenLater: () => { if (!trip.sched) trip.sched = roundMin(Date.now() + 30 * 60000); renderWhen(); renderRide(); },
  whenPlus: m => { trip.sched = roundMin(Date.now() + m * 60000); renderWhen(); renderRide(); },
  track: id => openTrack(String(id)), closeTrack,
  callDrv: () => toast("Đây là bản demo, chưa gọi được tài xế thật."),
  rateNow: () => { closeTrack(); showTab("orders"); window.scrollTo({ top: 0 }); },
  rateStar: v => {
    const [id, n] = String(v).split(":"), d = rateDraft[id] || (rateDraft[id] = { stars: 0, tags: [], text: "" });
    if ((+n >= 4) !== (d.stars >= 4)) d.tags = [];
    d.stars = +n; renderOrders();
  },
  rateTag: v => {
    const [id, i] = String(v).split(":"), d = rateDraft[id]; if (!d) return;
    const t = tagsFor(d.stars)[+i]; d.tags = d.tags.includes(t) ? d.tags.filter(x => x !== t) : [...d.tags, t]; renderOrders();
  },
  rateSend: id => {
    const d = rateDraft[id]; if (!d || !d.stars) return toast("Hãy chọn số sao trước nhé.");
    updateOrder(id, o => { o.rating = { stars: d.stars, tags: d.tags, text: d.text.trim().slice(0, 200), ts: Date.now() }; });
    delete rateDraft[id]; toast("Cảm ơn bạn đã đánh giá tài xế!");
  }
});
document.addEventListener("change", e => {
  if (e.target.id !== "whenInput") return;
  const t = new Date(e.target.value).getTime();
  if (!t || t < Date.now() + 30000) { toast("Hãy chọn giờ đón sau hiện tại ít nhất 1 phút."); return renderWhen(); }
  if (t > Date.now() + 7 * 86400000) { toast("Chỉ hẹn được tối đa 7 ngày."); return renderWhen(); }
  trip.sched = t; renderWhen(); renderRide();
});
document.addEventListener("input", e => {
  const k = e.target.dataset && e.target.dataset.rateText;
  if (k) (rateDraft[k] || (rateDraft[k] = { stars: 0, tags: [], text: "" })).text = e.target.value;
});

document.addEventListener("click", e => {
  if (e.target.id === "confirmWrap") return closeConfirm(false);
  if (e.target.id === "navWrap") return closeNav();
  if (e.target.id === "trackWrap") return closeTrack();
  if (e.target.closest("#navDrawer [data-act],#navDrawer [data-tab]")) closeNav();
  if (!e.target.closest(".acBox")) document.querySelectorAll(".acList").forEach(l => { l.hidden = true; });
  // Liên kết chưa có trang đích (footer): không nhảy lên đầu trang
  const dead = e.target.closest('a[href="#"]');
  if (dead) { e.preventDefault(); return toast("Mục này chưa có trong bản demo"); }
  const tabBtn = e.target.closest("[data-tab]");
  if (tabBtn) { showTab(tabBtn.dataset.tab); return window.scrollTo({ top: 0 }); }
  if (e.target.id === "modal" || e.target.id === "drawerWrap") return closeModal();
  const btn = e.target.closest("[data-act]");
  if (!btn || !actions[btn.dataset.act]) return;
  const raw = btn.dataset.id;
  lastActEl = btn;
  actions[btn.dataset.act](raw !== undefined && raw !== "" && !isNaN(raw) ? +raw : raw);
});
document.addEventListener("input", e => { if (e.target.closest("#auth")) updateAuthBtn(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { if (cfmResolve) closeConfirm(false); else if (!$("#trackWrap").hidden) closeTrack(); else if (!$("#navWrap").hidden) closeNav(); else if (!$("#auth").hidden) closeAuth(); else closeModal(); }
  if (e.key === "Tab" && cfmResolve) {   // giữ focus trong hộp xác nhận
    e.preventDefault(); ($("#cfmNo") === document.activeElement ? $("#cfmYes") : $("#cfmNo")).focus();
  }
  if (e.key === "Enter") {
    if (e.target.closest("#auth") && e.target.tagName === "INPUT") submitAuth();
    if (e.target.id === "vcode") applyVoucher();
  }
});

// Dữ liệu đổi từ nơi khác (Firestore, hoặc tab admin cùng máy) → cập nhật tại chỗ, KHÔNG tải lại trang.
// Chỉ vẽ lại khi dữ liệu thật sự khác, gom nhiều thông báo liên tiếp làm một, và không đụng tới ngăn giỏ hàng khi chỉ có đơn hàng đổi.
const dataSig = () => JSON.stringify([ALL_FOODS, VOUCHERS, SHIP_FEE]);
let lastDataSig = dataSig(), lastOrdersSig = JSON.stringify(load("gonow_orders", [])), refreshTimer = 0;
function softRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    const ds = dataSig(), os = JSON.stringify(load("gonow_orders", []));
    const dataChanged = ds !== lastDataSig, ordersChanged = os !== lastOrdersSig;
    if (!dataChanged && !ordersChanged) return;
    lastDataSig = ds; lastOrdersSig = os;
    if (ordersChanged) { orders = load("gonow_orders", []); renderOrders(); }
    if (dataChanged) { cart = cart.filter(c => foodById(c.id)); cartChanged(); renderHome(); renderFood(); renderStores(); }
  }, 150);
}
window.addEventListener("gn-order-rejected", e => {
  const { id, code } = e.detail || {}, o = orders.find(x => x.id === id);
  if (DB.last && DB.last.gonow_orders) delete DB.last.gonow_orders[id];
  if (o && Date.now() - (o.ts || 0) < 180000) {
    orders = orders.filter(x => x.id !== id);
    localStorage.setItem("gonow_orders", JSON.stringify(orders));
    renderOrders();
  }
  toast(code === "permission-denied"
    ? "Không có quyền lưu đơn trên máy chủ (kiểm tra luật Firestore hoặc xác minh tài khoản)."
    : "Không gửi được đơn lên máy chủ. Hãy kiểm tra mạng rồi đặt lại.");
});
window.addEventListener("gn-remote", softRefresh);   // Firestore: admin đổi món/giá/mã, hoặc trạng thái đơn
window.addEventListener("storage", e => {            // tab khác (admin cùng máy) ghi LocalStorage
  if (e.key === "gonow_foods") { const l = load("gonow_foods", null); if (l) applyFoods(l); softRefresh(); }
  else if (e.key === "gonow_vouchers") {
    const v = load("gonow_vouchers", null);
    if (v) { Object.keys(VOUCHERS).forEach(k => delete VOUCHERS[k]); Object.assign(VOUCHERS, v); }
    softRefresh();
  } else if (e.key === "gonow_settings") { const st = load("gonow_settings", null); if (st && st.ship >= 0) SHIP_FEE = st.ship; softRefresh(); }
  else if (e.key === "gonow_orders") softRefresh();
  else if (e.key === "gonow_cart") { cart = load("gonow_cart", []).filter(c => foodById(c.id)); cartStore = load("gonow_cartstore", 0); cartChanged(true); }
});

document.addEventListener("input", e => {   // nhớ thông tin nhận hàng khi gõ (không vẽ lại để không mất con trỏ)
  const k = { cPhone: "phone", cAddr: "addr", cNote: "note" }[e.target.id];
  if (k) { contact[k] = e.target.value; if (k === "addr") { contact.loc = null; if (am.mk) { am.mk.remove(); am.mk = null; } addrSay("", ""); clearTimeout(am.t); am.t = setTimeout(addrFind, 900); } save("gonow_contact", contact); }
});

