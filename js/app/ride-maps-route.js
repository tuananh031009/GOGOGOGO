// [AI] Đặt xe kiểu cũ: bản đồ Google Maps và OpenStreetMap (Leaflet), định vị, tìm địa chỉ, tính đường đi (OSRM) và giá cước.
// Tách từ app.js (dòng 667–976). Nạp theo đúng thứ tự trong index.html.
// ---- ĐẶT XE ----
// Hai chế độ: "map" (Google Maps, khi có GOOGLE_MAPS_KEY) và "legacy" (chọn quận mô phỏng như cũ).
// Bản đồ thật: Google Maps nếu có GOOGLE_MAPS_KEY, không thì OpenStreetMap (miễn phí, không cần key).
// Nếu không tải được bản đồ (mất mạng...) thì tự quay về chế độ chọn quận mô phỏng.
const useGoogle = typeof GOOGLE_MAPS_KEY !== "undefined" && !!GOOGLE_MAPS_KEY;
let rideMode = "map";
const gm = { st: "idle", seq: 0, acSeq: { from: 0, to: 0 }, mk: {}, sug: { from: [], to: [] }, active: "from", token: null, line: null, lib: {}, map: null };
const VN_BOUNDS = { west: 106.3, east: 107.1, south: 10.3, north: 11.2 };   // ưu tiên gợi ý quanh TP.HCM
const ll = v => ({ lat: typeof v.lat === "function" ? v.lat() : v.lat, lng: typeof v.lng === "function" ? v.lng() : v.lng });

function distanceKm() {
  if (rideMode === "map") return trip.fromLoc && trip.toLoc && !trip.busy ? trip.km : 0;
  if (!trip.from || !trip.to || trip.from === trip.to) return 0;
  const [x1, y1] = DISTRICTS[trip.from], [x2, y2] = DISTRICTS[trip.to];
  // Khoảng cách đường chim bay × 1.3 (hệ số đường đi), làm tròn 0,1 km
  return Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) * 1.3 * 10) / 10);
}
// Cước = giá mở cửa + km × giá mỗi km (làm tròn nghìn đồng)
const fareOf = (v, km) => Math.round((v.base + km * v.perKm) / 1000) * 1000;
const kmUnit = () => (rideMode === "map" ? (trip.exact ? "" : " (ước tính)") : " (mô phỏng)");

function setRideMode(m) {
  rideMode = m;
  $("#rideMapUI").hidden = m !== "map"; $("#mapCol").hidden = m !== "map"; $("#rideLegacy").hidden = m !== "legacy";
  $("#ride").classList.toggle("withMap", m === "map");
  renderRide();
}

function renderRide() {
  const map = rideMode === "map";
  if (map) { trip.from = trip.fromLoc ? trip.fromLoc.address : ""; trip.to = trip.toLoc ? trip.toLoc.address : ""; }
  else { trip.from = $("#from").value; trip.to = $("#to").value; }
  const km = distanceKm(), ok = km > 0;
  const hint = trip.busy ? "Đang tính quãng đường…" : map ? "Nhập điểm đón và điểm đến để xem giá" : "Chọn 2 điểm khác nhau để xem giá";
  $("#vehicles").innerHTML = Object.entries(VEHICLES).map(([key, v]) => `
    <div class="veh ${trip.vehicle === key ? "sel" : ""}" data-act="veh" data-id="${key}">
      ${pic(`images/vehicle/${key}.png`, "thumb")}
      <div><b>${v.name}</b><small>${v.desc} • mở cửa ${money(v.base)} + ${money(v.perKm)}/km</small>
        <small>${ok ? `~${km} km${kmUnit()} • khoảng ${Math.round(km / v.speed * 60) + 3} phút` : hint}</small></div>
      <b>${ok ? "~" + money(fareOf(v, km)) : "—"}</b></div>`).join("");
  $("#bookBtn").disabled = !ok;
  $("#bookBtn").textContent = ok ? (trip.sched ? "Hẹn xe lúc " + fmtWhen(trip.sched) : "Đặt xe ngay") : trip.busy ? "Đang tính quãng đường…" : map ? "Nhập điểm đón và điểm đến" : "Chọn 2 khu vực khác nhau";
}

// ---- Google Maps: tải khi mở tab Đặt xe lần đầu ----
window.gm_authFailure = () => {   // Google gọi hàm này khi key sai / chưa bật dịch vụ / chưa có billing
  if (rideMode !== "map") return;
  gm.st = "failed"; setRideMode("legacy"); toast("Google Maps báo lỗi key. Đang dùng chế độ chọn quận.");
};
const mapMsg = t => { const m = $("#mapMsg"); m.textContent = t || ""; m.hidden = !t; };

function loadMapsScript() {
  return new Promise((ok, bad) => {
    if (window.google && google.maps && google.maps.importLibrary) return ok();
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_KEY)}&loading=async&language=vi&region=VN&v=weekly`;
    s.async = true; s.onload = ok; s.onerror = () => bad(new Error("Không tải được script Google Maps"));
    document.head.appendChild(s);
  });
}

async function initRideMap() {
  if (rideMode !== "map") return;
  if (!useGoogle) return initOsmMap();
  if (gm.st === "ready") return google.maps.event.trigger(gm.map, "resize");
  if (gm.st !== "idle") return;
  gm.st = "loading"; mapMsg("Đang tải bản đồ…");
  try {
    await loadMapsScript();
    const [maps, marker, places, routes, geo, core] = await Promise.all(["maps", "marker", "places", "routes", "geocoding", "core"].map(n => google.maps.importLibrary(n)));
    gm.lib = { maps, marker, places, routes, geo, core };
    gm.map = new maps.Map($("#map"), {
      center: { lat: 10.7769, lng: 106.7009 }, zoom: 13, mapId: (typeof GOOGLE_MAP_ID !== "undefined" && GOOGLE_MAP_ID) || "DEMO_MAP_ID",
      disableDefaultUI: true, zoomControl: true, fullscreenControl: true, gestureHandling: "greedy", clickableIcons: false
    });
    gm.map.addListener("click", e => pickOnMap(e.latLng));
    gm.st = "ready"; mapMsg("");
    if (!gm.autoLocated && !trip.fromLoc) { gm.autoLocated = true; locateMe(true); }   // tự hỏi vị trí hiện tại
  } catch (err) {
    console.error("Google Maps lỗi:", err);
    gm.st = "failed"; setRideMode("legacy"); toast("Chưa tải được Google Maps. Đang dùng chế độ chọn quận.");
  }
}

// Lấy vị trí hiện tại → đặt làm điểm đón. auto = true: tự hỏi quyền khi vừa mở tab Đặt xe (chỉ 1 lần)
function locateMe(auto) {
  if (gm.st !== "ready") return auto ? 0 : toast("Bản đồ chưa sẵn sàng.");
  if (!navigator.geolocation) return auto ? 0 : toast("Trình duyệt không hỗ trợ định vị.");
  if (auto) mapMsg("Đang xác định vị trí của bạn… Hãy bấm “Cho phép” khi trình duyệt hỏi."); else toast("Đang lấy vị trí của bạn…");
  navigator.geolocation.getCurrentPosition(async pos => {
    const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    const addr = await reverseGeocode(p);
    mapMsg(""); setPoint("from", { ...p, address: addr });
  }, err => {
    mapMsg("");
    toast(err.code === 1 ? "Bạn đã chặn quyền vị trí. Hãy bật lại trong cài đặt trình duyệt, hoặc tự nhập điểm đón." : "Không lấy được vị trí. Hãy bật GPS/định vị hoặc tự nhập điểm đón.");
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
}

async function reverseGeocode(p) {
  if (!useGoogle) return osmReverse(p);
  try {
    const { results } = await new gm.lib.geo.Geocoder().geocode({ location: p });
    if (results && results[0]) return results[0].formatted_address;
  } catch (err) { console.warn("Geocoding lỗi:", err); }
  return `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;
}

function pinEl(w) { const d = document.createElement("div"); d.className = "pin " + w; d.textContent = w === "from" ? "A" : "B"; return d; }
function updateMarkers() {
  if (!useGoogle) return osmMarkers();
  ["from", "to"].forEach(w => {
    const p = trip[w + "Loc"]; let m = gm.mk[w];
    if (!p) { if (m) { m.map = null; gm.mk[w] = null; } return; }
    if (!m) {
      m = new gm.lib.marker.AdvancedMarkerElement({ map: gm.map, position: p, content: pinEl(w), gmpDraggable: true, title: w === "from" ? "Điểm đón" : "Điểm đến" });
      m.addListener("dragend", async () => { const q = ll(m.position); setPoint(w, { ...q, address: await reverseGeocode(q) }); });
      gm.mk[w] = m;
    } else m.position = p;
  });
}

// ---- OpenStreetMap (miễn phí): Leaflet = bản đồ, Photon/Nominatim = tìm địa chỉ, OSRM = đường đi và số km ----
const sheetH = () => { const p = document.querySelector(".ridePanel"); return p && document.body.classList.contains("ride-on") ? Math.min(p.offsetHeight, innerHeight * 0.6) : 0; };   // chiều cao bảng đặt xe che bản đồ
function focusMap(pt) {
  if (useGoogle) { gm.map.panTo(pt); gm.map.setZoom(16); } else { gm.map.setView([pt.lat, pt.lng], 16); if (innerWidth < 900 && sheetH()) gm.map.panBy([0, sheetH() / 2], { animate: false }); }
}
function loadLeaflet() {
  return new Promise((ok, bad) => {
    if (window.L && L.map) return ok();
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
    document.head.appendChild(css);
    const sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
    sc.onload = ok; sc.onerror = () => bad(new Error("Không tải được thư viện bản đồ Leaflet")); document.head.appendChild(sc);
  });
}
async function initOsmMap() {
  if (gm.st === "ready") return gm.map.invalidateSize();
  if (gm.st !== "idle") return;
  gm.st = "loading"; mapMsg("Đang tải bản đồ…");
  try {
    await loadLeaflet();
    const mapHostEl = document.getElementById("map");
    if (!mapHostEl || mapHostEl.offsetParent === null) { gm.st = "idle"; mapMsg(""); return; }
    gm.map = L.map("map", { zoomControl: true }).setView([10.7769, 106.7009], 15);
    if (typeof window.gnAttachMapTiles === "function") window.gnAttachMapTiles(gm.map, { maxZoom: 19, attribution: "© OpenStreetMap contributors" });
    else L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { subdomains: "abc", maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(gm.map);
    gm.map.on("click", e => pickOnMap(e.latlng));
    gm.st = "ready"; mapMsg("");
    setTimeout(() => gm.map.invalidateSize(), 60);
    if (!gm.autoLocated && !trip.fromLoc && !document.getElementById("rideFlowBox")) { gm.autoLocated = true; locateMe(true); }   // tự hỏi vị trí hiện tại
  } catch (err) {
    console.error("Bản đồ lỗi:", err);
    gm.st = "failed"; setRideMode("legacy"); toast("Chưa tải được bản đồ (kiểm tra mạng). Đang dùng chế độ chọn quận.");
  }
}
function osmMarkers() {
  ["from", "to"].forEach(w => {
    const q = trip[w + "Loc"]; let m = gm.mk[w];
    if (!q) { if (m) { m.remove(); gm.mk[w] = null; } return; }
    if (!m) {
      m = L.marker([q.lat, q.lng], {
        draggable: true, title: w === "from" ? "Điểm đón" : "Điểm đến",
        icon: L.divIcon({ className: "osmPin", html: `<div class="pin ${w}">${w === "from" ? "A" : "B"}</div>`, iconSize: [32, 42], iconAnchor: [16, 41] })
      }).addTo(gm.map);
      m.on("dragend", async () => { const c = m.getLatLng(), pt = { lat: c.lat, lng: c.lng }; setPoint(w, { ...pt, address: await reverseGeocode(pt) }); });
      gm.mk[w] = m;
    } else m.setLatLng([q.lat, q.lng]);
  });
}
const shortAddr = name => name.split(", ").filter(x => x !== "Việt Nam" && !/^\d{4,6}$/.test(x)).join(", ");
async function osmReverse(q) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${q.lat}&lon=${q.lng}&zoom=18&accept-language=vi`);
    const j = await r.json();
    if (j && j.display_name) return shortAddr(j.display_name);
  } catch (err) { console.warn("Nominatim reverse:", err); }
  return `${q.lat.toFixed(5)}, ${q.lng.toFixed(5)}`;
}
async function osmSearch(text) {
  try {   // Photon (dữ liệu OpenStreetMap) hỗ trợ gợi ý khi gõ
    const j = await (await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(text)}&limit=6&lat=10.78&lon=106.70&lang=default`)).json();
    const out = (j.features || []).filter(f => !f.properties.countrycode || f.properties.countrycode === "VN").map(f => {
      const pr = f.properties, main = pr.name || [pr.housenumber, pr.street].filter(Boolean).join(" ");
      const sub = [pr.name && pr.street ? (pr.housenumber ? pr.housenumber + " " : "") + pr.street : "", pr.district, pr.city || pr.state].filter(Boolean).join(", ");
      return { main, sub, label: [main, sub].filter(Boolean).join(", "), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] };
    });
    if (out.length) return out;
  } catch (err) { console.warn("Photon:", err); }
  const j = await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(text)}&countrycodes=vn&limit=6&accept-language=vi`)).json();
  return j.map(x => { const label = shortAddr(x.display_name), parts = label.split(", "); return { main: parts[0], sub: parts.slice(1).join(", "), label, lat: +x.lat, lng: +x.lon }; });
}
async function osmSuggest(which) {
  const inp = $(which === "from" ? "#pFrom" : "#pTo"), list = $(which === "from" ? "#acFrom" : "#acTo"), text = inp.value.trim();
  if (gm.st !== "ready" || text.length < 3) { list.hidden = true; return; }
  const mine = ++gm.acSeq[which];
  try {
    const res = await osmSearch(text);
    if (mine !== gm.acSeq[which]) return;
    gm.sug[which] = res;
    list.innerHTML = res.length
      ? res.map((r, i) => `<li><button type="button" class="acItem" data-act="pickSug" data-id="${which}:${i}"><b>${esc(r.main || r.label)}</b><small>${esc(r.sub)}</small></button></li>`).join("")
      : '<li class="acEmpty">Không tìm thấy địa điểm phù hợp. Hãy thử gõ thêm tên đường/quận hoặc chạm vào bản đồ.</li>';
  } catch (err) {
    console.warn("Tìm địa chỉ lỗi:", err);
    list.innerHTML = '<li class="acEmpty">Không tìm được địa chỉ lúc này. Bạn có thể chạm trực tiếp lên bản đồ để chọn điểm.</li>';
  }
  list.hidden = false;
}
async function osrmRoute(a, b) {   // máy chủ demo của OSRM (miễn phí, dữ liệu OpenStreetMap)
  const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`);
  const j = await r.json();
  if (j.code !== "Ok" || !j.routes || !j.routes[0]) throw new Error("OSRM: " + (j.code || r.status));
  return { km: j.routes[0].distance / 1000, path: j.routes[0].geometry.coordinates.map(([lng, lat]) => ({ lat, lng })) };
}

function clearRoute() { trip.path = null; if (gm.line) { if (useGoogle) gm.line.setMap(null); else gm.line.remove(); gm.line = null; } trip.km = 0; trip.busy = false; gm.seq++; }

function setPoint(which, pt) {
  if (gm.st !== "ready") return;
  trip[which + "Loc"] = pt;
  $(which === "from" ? "#pFrom" : "#pTo").value = pt.address;
  $(which === "from" ? "#acFrom" : "#acTo").hidden = true;
  updateMarkers();
  if (!(trip.fromLoc && trip.toLoc)) { clearRoute(); focusMap(pt); renderRide(); }
  else computeRoute();
}

async function pickOnMap(latLng) {
  if (gm.st !== "ready") return;
  const which = !trip.fromLoc ? "from" : !trip.toLoc ? "to" : gm.active, p = ll(latLng);
  setPoint(which, { ...p, address: await reverseGeocode(p) });
}

const haversineKm = (a, b) => {
  const R = 6371, rad = d => d * Math.PI / 180, dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

// Lấy quãng đường thật: ưu tiên Routes API (Route.computeRoutes), rồi Directions, cuối cùng ước tính đường chim bay × 1.3
async function computeRoute() {
  const a = trip.fromLoc, b = trip.toLoc;
  clearRoute();
  if (!a || !b) return renderRide();
  if (haversineKm(a, b) < 0.05) { toast("Điểm đón và điểm đến đang trùng nhau."); return renderRide(); }
  const seq = gm.seq; trip.busy = true; renderRide();
  let km = 0, path = null, exact = false;
  const R = useGoogle ? gm.lib.routes : null;
  if (!useGoogle) {
    try { const r = await osrmRoute(a, b); km = r.km; path = r.path; exact = true; }
    catch (err) { console.warn("OSRM:", err); }
  } else try {
    if (R.Route && R.Route.computeRoutes) {
      const { routes } = await R.Route.computeRoutes({ origin: a, destination: b, travelMode: "DRIVE", fields: ["path", "distanceMeters"] });
      if (routes && routes[0]) { km = routes[0].distanceMeters / 1000; path = routes[0].path.map(ll); exact = true; }
    }
  } catch (err) { console.warn("Routes API:", err); }
  if (useGoogle && !exact) {
    try {
      const res = await new R.DirectionsService().route({ origin: a, destination: b, travelMode: "DRIVING" });
      km = res.routes[0].legs[0].distance.value / 1000; path = res.routes[0].overview_path.map(ll); exact = true;
    } catch (err) { console.warn("Directions API:", err); }
  }
  if (seq !== gm.seq) return;   // người dùng đã đổi điểm trong lúc chờ
  if (!exact) { km = haversineKm(a, b) * 1.3; path = [a, b]; toast("Chưa lấy được đường đi thật, đang ước tính quãng đường."); }
  trip.km = Math.max(1, Math.round(km * 10) / 10); trip.exact = exact; trip.busy = false; trip.path = path;
  if (useGoogle) {
    gm.line = new gm.lib.maps.Polyline({ map: gm.map, path, strokeColor: "#0052cc", strokeWeight: 5, strokeOpacity: exact ? 0.9 : 0.5 });
    const bounds = new gm.lib.core.LatLngBounds(); path.forEach(p => bounds.extend(p));
    gm.map.fitBounds(bounds, { top: 90, bottom: 70 + sheetH(), left: 70, right: 70 });
  } else {
    gm.line = L.polyline(path.map(q => [q.lat, q.lng]), { color: "#0052cc", weight: 5, opacity: exact ? 0.9 : 0.5, dashArray: exact ? null : "8 8" }).addTo(gm.map);
    gm.map.fitBounds(gm.line.getBounds(), { paddingTopLeft: [50, 90], paddingBottomRight: [50, 50 + sheetH()] });
  }
  renderRide();
}

// Gợi ý địa chỉ (Places API New). Ô nhập tự vẽ để đồng bộ giao diện với web.
async function suggest(which) {
  if (!useGoogle) return osmSuggest(which);
  const inp = $(which === "from" ? "#pFrom" : "#pTo"), list = $(which === "from" ? "#acFrom" : "#acTo"), q = inp.value.trim();
  if (gm.st !== "ready" || q.length < 2) { list.hidden = true; return; }
  const mine = ++gm.acSeq[which], P = gm.lib.places;
  try {
    gm.token = gm.token || new P.AutocompleteSessionToken();
    const { suggestions } = await P.AutocompleteSuggestion.fetchAutocompleteSuggestions({ input: q, sessionToken: gm.token, includedRegionCodes: ["vn"], locationBias: VN_BOUNDS });
    if (mine !== gm.acSeq[which]) return;
    gm.sug[which] = suggestions.map(s => s.placePrediction).filter(Boolean);
    list.innerHTML = gm.sug[which].length
      ? gm.sug[which].map((p, i) => `<li><button type="button" class="acItem" data-act="pickSug" data-id="${which}:${i}"><b>${esc(p.mainText ? p.mainText.text : p.text.text)}</b><small>${esc(p.secondaryText ? p.secondaryText.text : "")}</small></button></li>`).join("")
      : '<li class="acEmpty">Không tìm thấy địa điểm phù hợp</li>';
  } catch (err) {
    console.warn("Places lỗi:", err);
    list.innerHTML = '<li class="acEmpty">Không lấy được gợi ý. Hãy kiểm tra đã bật “Places API (New)” cho key.</li>';
  }
  list.hidden = false;
}

function bindRideInputs() {
  ["from", "to"].forEach(w => {
    const inp = $(w === "from" ? "#pFrom" : "#pTo"); let t;
    inp.addEventListener("input", () => {
      if (trip[w + "Loc"]) { trip[w + "Loc"] = null; updateMarkers(); clearRoute(); renderRide(); }
      clearTimeout(t); t = setTimeout(() => suggest(w), useGoogle ? 250 : 600);   // OpenStreetMap: gõ chậm lại để không bị giới hạn lượt tìm
    });
    inp.addEventListener("focus", () => { gm.active = w; if (!trip[w + "Loc"]) suggest(w); });
    inp.addEventListener("keydown", e => {
      if (e.key === "Enter" && !$(w === "from" ? "#acFrom" : "#acTo").hidden && gm.sug[w][0]) { e.preventDefault(); actions.pickSug(w + ":0"); }
    });
  });
}

