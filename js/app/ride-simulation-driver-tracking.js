// [AI] Mô phỏng chuyến xe (tài xế, vị trí, ETA), hồ sơ + đánh giá tài xế, màn hình theo dõi chuyến trực tiếp trên bản đồ.
// Tách từ app.js (dòng 1571–1736). Nạp theo đúng thứ tự trong index.html.
// ---- Mô phỏng chuyến xe: tài xế, vị trí, thời gian đến ----
const hashStr = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
const rad = d => d * Math.PI / 180;
function pickDriver(id, key) {
  const h = hashStr(id), d = DRIVERS[h % DRIVERS.length], models = DRIVER_MODELS[key] || DRIVER_MODELS.bike;
  const num = `${100 + h % 900}.${10 + (h >> 3) % 90}`;
  const plate = key === "bike" ? `59${"XYZ"[h % 3]}${1 + h % 9}-${num}` : `5${1 + h % 9}${"ABCDEFGH"[h % 8]}-${num}`;
  return { id: d.id, name: d.name, rating: d.rating, trips: d.trips, years: d.years, model: models[(h >> 2) % models.length], plate };
}
const simplifyPath = p => {
  if (!p || p.length < 2) return null;
  const out = [], step = (p.length - 1) / Math.min(80, p.length - 1);
  for (let i = 0; i < p.length - 1; i += step) out.push(p[Math.floor(i)]);
  out.push(p[p.length - 1]);
  return out.map(q => ({ lat: +q.lat.toFixed(5), lng: +q.lng.toFixed(5) }));
};
function rideExtra(id) {
  const pt = p => ({ lat: +p.lat.toFixed(5), lng: +p.lng.toFixed(5) });
  const map = rideMode === "map" && trip.fromLoc && trip.toLoc;
  return { from: trip.from, to: trip.to, vehicle: VEHICLES[trip.vehicle].name, km: distanceKm(),
    ...(map ? { fromLoc: pt(trip.fromLoc), toLoc: pt(trip.toLoc), path: simplifyPath(trip.path) } : {}),
    sched: trip.sched || 0, driver: pickDriver(id, trip.vehicle) };
}
const cumOf = pts => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + haversineKm(pts[i - 1], pts[i])); return c; };
function along(pts, cum, f) {
  const tot = cum[cum.length - 1];
  if (!tot) return pts[0];
  const d = Math.max(0, Math.min(1, f)) * tot;
  let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
  const k = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), a = pts[i - 1], b = pts[i];
  return { lat: a.lat + (b.lat - a.lat) * k, lng: a.lng + (b.lng - a.lng) * k };
}
const geoCache = {};
const vehKey = o => Object.keys(VEHICLES).find(k => VEHICLES[k].name === o.vehicle) || "bike";
function rideGeo(o) {
  if (geoCache[o.id]) return geoCache[o.id];
  const A = o.fromLoc, B = o.toLoc, route = o.path && o.path.length > 1 ? o.path : [A, B];
  const h = hashStr(o.id), ang = rad(h % 360), dist = 0.8 + (h % 9) / 10;   // tài xế xuất phát cách điểm đón 0,8–1,6 km
  const start = { lat: A.lat + dist / 111 * Math.cos(ang), lng: A.lng + dist / (111 * Math.cos(rad(A.lat))) * Math.sin(ang) };
  const approach = [start, A], v = VEHICLES[vehKey(o)], sp = Math.max(1, RIDE_SIM.speedUp);
  const realApp = haversineKm(start, A) * 1.3 / v.speed * 60, realTrip = (o.km || haversineKm(A, B) * 1.3) / v.speed * 60;
  return (geoCache[o.id] = { A, B, start, route, rtCum: cumOf(route), approach, appCum: cumOf(approach), realApp, realTrip,
    approachSec: Math.min(45, Math.max(12, realApp * 60 / sp)), tripSec: Math.min(150, Math.max(30, realTrip * 60 / sp)) });
}
function rideSim(o, now = Date.now()) {
  const g = rideGeo(o), e = (now - (o.sched || o.ts)) / 1000;
  const b1 = RIDE_SIM.findSec, b2 = b1 + RIDE_SIM.assignSec, b3 = b2 + g.approachSec, b4 = b3 + g.tripSec;
  const st = e < b1 ? 0 : e < b2 ? 1 : e < b3 ? 2 : e < b4 ? 3 : 4;
  const frac = st === 2 ? (e - b2) / g.approachSec : st === 3 ? (e - b3) / g.tripSec : st === 4 ? 1 : 0;
  return { st, frac, e, waiting: e < 0 };
}
function ridePos(o, sim) {
  const g = rideGeo(o), st = Math.max(o.status, sim.waiting ? 0 : sim.st);
  const f = !RIDE_SIM.auto ? 0.5 : o.status > sim.st ? 0 : sim.frac;
  const pos = st <= 1 ? g.start : st === 2 ? along(g.approach, g.appCum, f) : st === 3 ? along(g.route, g.rtCum, f) : g.B;
  return { st, f, pos };
}
function etaText(o, sim) {
  if (o.cancelled) return "Chuyến đã hủy";
  const g = rideGeo(o), mins = x => Math.max(1, Math.ceil(x));
  if (sim.waiting && o.status === 0) {
    const m = Math.ceil(-sim.e / 60);
    return `Hẹn lúc ${fmtWhen(o.sched)} • còn ${m >= 60 ? Math.floor(m / 60) + " giờ " + (m % 60) + " phút" : m + " phút"}`;
  }
  const p = ridePos(o, sim);
  if (p.st === 0) return "Đang tìm tài xế gần bạn…";
  if (p.st === 1) return `Đã có tài xế • đến đón sau ~${mins(g.realApp)} phút`;
  if (p.st === 2) return `Tài xế đến sau ~${mins(g.realApp * (1 - p.f))} phút`;
  if (p.st === 3) return `Còn ~${mins(g.realTrip * (1 - p.f))} phút đến nơi`;
  return "Đã đến nơi. Chúc bạn một ngày tốt lành!";
}
function rideTick() {
  const mine = orders.filter(o => o.type === "ride" && !o.cancelled && o.status < 4 && o.fromLoc && o.toLoc && o.uid === myUid());
  let changed = false;
  if (RIDE_SIM.auto) mine.forEach(o => {
    const sim = rideSim(o);
    if (sim.waiting || sim.st <= o.status) return;
    o.status = sim.st; o.upd = Date.now(); changed = true;
    toast(["", `Tài xế ${o.driver ? o.driver.name : ""} đã nhận chuyến của bạn`, "Tài xế đang trên đường đến đón bạn", "Bạn đã lên xe. Chúc chuyến đi vui vẻ!", "Đã đến nơi! Hãy đánh giá chuyến đi nhé."][sim.st]);
  });
  if (changed) {
    save("gonow_orders", orders); lastOrdersSig = JSON.stringify(load("gonow_orders", []));
    if (!$("#orders").hidden) renderOrders();
  }
  document.querySelectorAll("[data-eta]").forEach(el => {
    const o = orders.find(x => x.id === el.dataset.eta);
    if (o && o.fromLoc) el.textContent = etaText(o, rideSim(o));
  });
}

// ---- Hồ sơ tài xế + đánh giá ----
const starsTxt = n => "★".repeat(n) + "☆".repeat(5 - n);
const avatarOf = (name, photo, cls) => avatarHTML({ name, photo }, cls);
function driverHTML(d) {
  if (!d) return "";
  return `<div class="drvCard">${avatarOf(d.name, `images/driver/${d.id}.jpg`, "drv")}
    <div class="drvTxt"><b>${esc(d.name)}</b><small>★ ${d.rating} • ${Number(d.trips).toLocaleString("vi-VN")} chuyến • ${d.years} năm</small>
      <small>${esc(d.model)} • <span class="plate">${esc(d.plate)}</span></small></div>
    <button class="drvCall" type="button" data-act="callDrv" aria-label="Gọi tài xế">📞</button></div>`;
}
const RATE_TAGS = { good: ["Lái xe an toàn", "Đúng giờ", "Thân thiện", "Xe sạch sẽ", "Đi đúng lộ trình"], bad: ["Đến trễ", "Lái xe ẩu", "Thái độ chưa tốt", "Xe chưa sạch", "Đi sai lộ trình"] };
const tagsFor = s => (s >= 4 ? RATE_TAGS.good : RATE_TAGS.bad);
function rateHTML(o) {
  if (o.rating) return `<div class="rated"><b>Bạn đã đánh giá tài xế</b><span class="stars on">${starsTxt(o.rating.stars)}</span>${o.rating.tags && o.rating.tags.length ? `<small>${o.rating.tags.map(esc).join(" • ")}</small>` : ""}${o.rating.text ? `<small>“${esc(o.rating.text)}”</small>` : ""}</div>`;
  const dr = rateDraft[o.id] || { stars: 0, tags: [], text: "" };
  return `<div class="rate"><b>Chuyến đi thế nào?</b>
    <div class="stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= dr.stars ? "on" : ""}" data-act="rateStar" data-id="${esc(o.id)}:${n}" aria-label="${n} sao">★</button>`).join("")}</div>
    ${dr.stars ? `<div class="rtags">${tagsFor(dr.stars).map((t, i) => `<button type="button" class="${dr.tags.includes(t) ? "on" : ""}" data-act="rateTag" data-id="${esc(o.id)}:${i}">${t}</button>`).join("")}</div>
    <textarea data-rate-text="${esc(o.id)}" maxlength="200" rows="2" placeholder="Nhận xét thêm (không bắt buộc)">${esc(dr.text)}</textarea>
    <button class="btn sm" type="button" data-act="rateSend" data-id="${esc(o.id)}">Gửi đánh giá</button>` : ""}</div>`;
}

// ---- Theo dõi chuyến xe trực tiếp ----
const tk = { id: "", map: null, drv: null, appLine: null, raf: 0, last: 0, st: -1 };
const pinIcon = w => L.divIcon({ className: "osmPin", html: `<div class="pin ${w}">${w === "from" ? "A" : "B"}</div>`, iconSize: [32, 42], iconAnchor: [16, 41] });
function renderTrackInfo(o, st) {
  $("#tkInfo").innerHTML = `${driverHTML(o.driver)}
    <ol class="track tkSteps">${RIDE_STEPS.map((s, i) => `<li class="${i < st ? "done" : i === st ? "now" : ""}"><i>${i < st ? "✓" : i + 1}</i><span>${s}</span></li>`).join("")}</ol>
    <div class="oRoute"><div><i class="rA">A</i><span>${esc(o.from)}</span></div><div><i class="rB">B</i><span>${esc(o.to)}</span></div></div>
    ${st === 4 && o.driver && !o.rating ? `<button class="btn block" type="button" data-act="rateNow">Đánh giá tài xế</button>` : ""}`;
}
async function openTrack(id) {
  const o = orders.find(x => x.id === id);
  if (!o || !o.fromLoc || !o.toLoc) return toast("Chuyến này chưa có dữ liệu bản đồ.");
  tk.id = id; tk.st = -1; $("#trackWrap").hidden = false; document.body.classList.add("noScroll");
  $("#tkEta").textContent = "Đang tải bản đồ…";
  try { await loadLeaflet(); } catch (err) { toast("Không tải được bản đồ, hãy kiểm tra mạng."); return closeTrack(); }
  if (tk.id !== id) return;
  if (tk.map) { tk.map.remove(); tk.map = null; }
  const g = rideGeo(o), rt = g.route.map(p => [p.lat, p.lng]);
  tk.map = L.map("trackMap", { zoomControl: true });
  if (typeof window.gnAttachMapTiles === "function") window.gnAttachMapTiles(tk.map, { maxZoom: 19, attribution: "© OpenStreetMap © CARTO" });
  else L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", { subdomains: "abcd", maxZoom: 19, attribution: "© OpenStreetMap © CARTO" }).addTo(tk.map);
  L.polyline(rt, { color: "#0052cc", weight: 5, opacity: 0.9 }).addTo(tk.map);
  tk.appLine = L.polyline(g.approach.map(p => [p.lat, p.lng]), { color: "#1769d1", weight: 4, opacity: 0.8, dashArray: "6 8" }).addTo(tk.map);
  L.marker([g.A.lat, g.A.lng], { icon: pinIcon("from"), interactive: false }).addTo(tk.map);
  L.marker([g.B.lat, g.B.lng], { icon: pinIcon("to"), interactive: false }).addTo(tk.map);
  const emoji = vehKey(o) === "bike" ? "🛵" : "🚗";
  tk.drv = L.marker([g.start.lat, g.start.lng], { icon: L.divIcon({ className: "drvIcon", html: `<div class="drvDot"><span>${emoji}</span></div>`, iconSize: [44, 44], iconAnchor: [22, 22] }), zIndexOffset: 1000, interactive: false }).addTo(tk.map);
  tk.map.fitBounds(L.latLngBounds([...rt, [g.start.lat, g.start.lng]]), { padding: [50, 50] });
  setTimeout(() => tk.map && tk.map.invalidateSize(), 80);
  osrmRoute(g.start, g.A).then(r => {       // đường đón thật (nếu máy chủ trả lời kịp)
    if (tk.id !== id || !tk.map || r.path.length < 2) return;
    g.approach = r.path; g.appCum = cumOf(r.path); tk.appLine.setLatLngs(r.path.map(p => [p.lat, p.lng]));
  }).catch(() => {});
  cancelAnimationFrame(tk.raf); tk.raf = requestAnimationFrame(trackFrame);
}
function trackFrame() {
  const o = orders.find(x => x.id === tk.id);
  if ($("#trackWrap").hidden || !tk.map) return;
  if (!o || o.cancelled) { toast("Chuyến xe đã bị hủy."); return closeTrack(); }
  const sim = rideSim(o), p = ridePos(o, sim);
  tk.drv.setLatLng([p.pos.lat, p.pos.lng]);
  const now = performance.now();
  if (now - tk.last > 500) {
    tk.last = now; $("#tkEta").textContent = etaText(o, sim);
    if (p.st !== tk.st) { tk.st = p.st; renderTrackInfo(o, p.st); $("#tkSub").textContent = RIDE_STEPS[p.st]; }
    if (p.st >= 2 && p.st < 4 && !tk.map.getBounds().pad(-0.15).contains([p.pos.lat, p.pos.lng])) tk.map.panTo([p.pos.lat, p.pos.lng]);
  }
  tk.raf = requestAnimationFrame(trackFrame);
}
function closeTrack() {
  cancelAnimationFrame(tk.raf); tk.id = "";
  if (tk.map) { tk.map.remove(); tk.map = null; }
  $("#trackWrap").hidden = true; document.body.classList.remove("noScroll");
}

