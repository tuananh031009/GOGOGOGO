// [AI] Đồng bộ giỏ hàng theo tài khoản (Firestore), quy tắc dùng mã giảm giá, địa điểm đã lưu (Nhà/Công ty), hẹn giờ đặt xe.
// Tách từ app.js (dòng 1477–1570). Nạp theo đúng thứ tự trong index.html.
// ---- Giỏ hàng đồng bộ theo tài khoản (Firestore: users/{uid}); khách vãng lai dùng LocalStorage ----
const userDoc = () => (useFirebase && DB.fs && auth.currentUser && !auth.currentUser.isAnonymous) ? DB.fs.doc("users/" + auth.currentUser.uid) : null;
function cartPush() {
  const d = userDoc();
  if (!d) return;
  clearTimeout(cartPushT);
  cartPushT = setTimeout(() => {
    cartRemoteTs = Date.now();
    d.set({
      cart: {
        items: cart.map(c => ({ id: c.id, qty: c.qty, opt: c.opt || [], note: c.note || "", k: c.k || `${c.id}|${c.note || ""}`, sid: c.sid || 0 })),
        store: cartStore || 0,
        ts: cartRemoteTs
      }
    }, { merge: true }).catch(() => {});
  }, 400);
}
function placesPush() { const d = userDoc(); if (d) d.set({ places }, { merge: true }).catch(dbWarn); }
function setCartRemote(items, store) {
  cart = items.map(c => ({ id: c.id, qty: c.qty, opt: c.opt || [], note: c.note || "", k: c.k || makeKey(c.id, c.opt || [], c.note || ""), sid: c.sid || 0 })); cartStore = store || 0; cartChanged(true);
}
function setCartOwner(v) { cartOwner = v; save("gonow_cartowner", v); }
function cartWatch(u) {
  if (cartUnsub) { cartUnsub(); cartUnsub = null; }
  if (!u || !DB.fs) return;
  let first = true;
  cartUnsub = DB.fs.doc("users/" + u.uid).onSnapshot(s => {
    const d = s.exists ? s.data() : {}, rc = d.cart;
    const items = rc ? (rc.items || []).filter(c => foodById(c.id) && c.qty > 0) : [];
    if (first) {
      first = false;
      if (cartOwner === "" && cart.length) {            // giỏ của khách → gộp vào giỏ tài khoản
        if (!items.length) cartPush();
        else if (true) {   // giỏ nhiều cửa hàng: luôn gộp được
          const m = items.map(c => ({ ...c }));
          cart.forEach(g => { const x = m.find(c => lineKey(c) === lineKey(g)); if (x) x.qty += g.qty; else m.push({ ...g }); });
          setCartRemote(m, cartStore); cartPush(); toast("Đã gộp giỏ hàng của bạn vào tài khoản");
        } else { setCartRemote(items, rc.store); toast("Đã khôi phục giỏ hàng trong tài khoản của bạn"); }
      } else if (cartOwner === u.uid) {                 // cùng tài khoản: bản trên mây là chuẩn
        if (rc) setCartRemote(items, rc.store); else if (cart.length) cartPush();
      } else {                                          // máy đang giữ giỏ của người khác
        if (rc) setCartRemote(items, rc.store); else setCartRemote([], 0);
      }
      setCartOwner(u.uid);
      if (d.places) { places = d.places; save("gonow_places", places); renderPlaces(); }
      else if (Object.keys(places).length) placesPush();
    } else {
      if (rc && rc.ts !== cartRemoteTs && !s.metadata.hasPendingWrites) setCartRemote(items, rc.store);
      if (d.places && JSON.stringify(d.places) !== JSON.stringify(places)) { places = d.places; save("gonow_places", places); renderPlaces(); }
    }
  }, dbWarn);
}
function guestReset() {                                  // đăng xuất: giỏ & địa điểm đã lưu nằm trên tài khoản, máy trở lại trạng thái khách
  if (!cartOwner) return;
  cart = []; cartStore = 0; places = {}; save("gonow_places", places); setCartOwner("");
  cartChanged(true); renderPlaces();
}

// ---- Mã giảm giá: mỗi tài khoản dùng mỗi mã 1 lần (tính từ các đơn chưa hủy), cộng dồn mã khác loại ----
const vKind = v => (v.freeship ? "freeship" : v.pct ? "pct" : "other");
function usedCodes() {
  const s = new Set();
  orders.forEach(o => {
    if (o.uid !== myUid() || o.cancelled) return;
    (o.codes || (o.code ? String(o.code).split("+") : [])).forEach(c => s.add(c));
  });
  return s;
}

// ---- Địa điểm đã lưu (Nhà / Công ty) ----
const shortLabel = a => { const s = String(a || "").split(",")[0].trim(); return s.length > 24 ? s.slice(0, 23) + "…" : s; };
function renderPlaces() {
  const el = $("#placeChips"); if (!el) return;
  el.innerHTML = [["home", "🏠", "Nhà"], ["work", "🏢", "Công ty"]].map(([k, ic, name]) => places[k]
    ? `<span class="pl saved"><button type="button" data-act="usePlace" data-id="${k}" title="${esc(places[k].address)}">${ic} <b>${name}</b><small>${esc(shortLabel(places[k].address))}</small></button><button type="button" class="plx" data-act="delPlace" data-id="${k}" aria-label="Xóa ${name}">✕</button></span>`
    : `<button type="button" class="pl add" data-act="savePlace" data-id="${k}">${ic} ${name} <b>＋</b></button>`).join("");
}

// ---- Hẹn giờ ----
const p2 = n => String(n).padStart(2, "0");
const toLocalInput = ts => { const d = new Date(ts); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const fmtWhen = ts => { const d = new Date(ts), t = `${p2(d.getHours())}:${p2(d.getMinutes())}`; return d.toDateString() === new Date().toDateString() ? `${t} hôm nay` : `${t} ${p2(d.getDate())}/${p2(d.getMonth() + 1)}`; };
function renderWhen() {
  const later = !!trip.sched, pick = $("#whenPick"); if (!pick) return;
  document.querySelectorAll("#rideWhen .whenTabs button").forEach(b => b.classList.toggle("on", (b.dataset.act === "whenLater") === later));
  pick.hidden = !later;
  if (later) {
    const inp = $("#whenInput"); inp.min = toLocalInput(Date.now() + 60000); inp.max = toLocalInput(Date.now() + 7 * 86400000);
    if (document.activeElement !== inp) inp.value = toLocalInput(trip.sched);
    $("#whenNote").textContent = `Hẹn đón lúc ${fmtWhen(trip.sched)}. Tài xế sẽ được gán đúng giờ này.`;
  }
}
const roundMin = ts => Math.ceil(ts / 60000) * 60000;