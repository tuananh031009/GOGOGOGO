// [AI] Gắn lại showTab/renderRide cho luồng 4 bước và hàm init() khởi chạy toàn bộ trang. PHẢI nạp cuối cùng trong nhóm lõi.
// Tách từ app.js (dòng 2502–2543). Nạp theo đúng thứ tự trong index.html.
// Tự động vẽ lại giao diện 4 bước khi showTab("ride") hoặc renderRide() chạy
const _origShowTab = showTab;
showTab = function (tab) {
  _origShowTab(tab);
  if (tab === "ride") {
    if (rFlow.step === "search") mountRideSearchShell();
    else renderRideFlow();
  }
};
const _origRenderRide = renderRide;
renderRide = function () {
  _origRenderRide();
  if (rFlow.step !== "search") renderRideFlow();
};
// ---- KHỞI TẠO ----
function init() {
  setTimeout(() => { if (document.activeElement !== $("#q")) $("#q").value = ""; }, 400);   // trình duyệt hay tự điền tên đăng nhập vào ô tìm kiếm
  $("#cat").insertAdjacentHTML("beforeend", [...new Set(FOODS.map(f => f.cat))].map(c => `<option>${c}</option>`).join(""));
  const opts = '<option value="">-- Chọn quận --</option>' + Object.keys(DISTRICTS).map(d => `<option>${d}</option>`).join("");
  $("#from").innerHTML = opts; $("#to").innerHTML = opts; $("#from").value = loc;
  let qTimer = 0;   // gõ tìm kiếm: đợi 250ms sau phím cuối mới lọc (không lọc/vẽ lại mỗi phím → hết giật)
  $("#q").addEventListener("input", () => { clearTimeout(qTimer); qTimer = setTimeout(renderFood, 250); });
  $("#q").addEventListener("blur", () => { const g = $("#foodGrid"); if (g) g.style.minHeight = ""; });
  ["cat", "price", "sort", "onlyFav"].forEach(id => $("#" + id).addEventListener("input", renderFood));
  ["from", "to"].forEach(id => $("#" + id).addEventListener("change", renderRide));
  $("#orderFilter").addEventListener("change", renderOrders); $("#orderStatus").addEventListener("change", renderOrders);
  $("#q").addEventListener("keydown", e => { if (e.key === "Enter") actions.search(); });
  $("#lang").addEventListener("change", e => { e.target.value = "vi"; toast("Bản demo hiện chỉ có tiếng Việt"); });
  window.addEventListener("resize", updateRails);
  $("#cfmYes").addEventListener("click", () => closeConfirm(true));
  $("#cfmNo").addEventListener("click", () => closeConfirm(false));
  bindRideInputs(); setRideMode(rideMode);
  if (useFirebase) auth.onAuthStateChanged(u => {   // khách chưa đăng nhập dùng tài khoản ẩn danh để đơn vẫn gắn với một uid
    if (!u) { setUser(null); cartWatch(null); guestReset(); auth.signInAnonymously().catch(() => {}); return; }
    if (u.isAnonymous && u.uid !== cid && orders.some(o => o.uid === cid)) {   // [FIX] đơn đặt lúc chưa đăng nhập ẩn danh mang uid thiết bị → chuyển sang uid Firebase để khớp bộ lọc & luật Firestore
      orders.forEach(o => { if (o.uid === cid) o.uid = u.uid; }); save("gonow_orders", orders);
    }
    setUser(u.isAnonymous ? null : u); dbWatchOrders(u.uid); renderOrders();
    if (!u.isAnonymous) guardOnLogin(u);
    cartWatch(u.isAnonymous ? null : u); if (u.isAnonymous) guestReset();
  });   // tự giữ trạng thái đăng nhập khi tải lại trang
  initRailDrag(); renderHero(); renderHome(); renderFood(); renderStores(); renderRide(); renderLoc(); cartChanged(true); renderUser(); showTab("food");
  renderPlaces(); renderWhen(); renderNavUser(); reveal(); rideTick(); setInterval(rideTick, 1000);
}
init();