// [AI] Hàm tiện ích ($, money, esc, norm, ảnh), khởi tạo Firebase Auth, toàn bộ biến trạng thái dùng chung (giỏ, đơn, user, chuyến xe...), icon SVG và các ô nhanh.
// Tách từ app.js (dòng 1–83). Nạp theo đúng thứ tự trong index.html.
// [AI] Logic chính của GoNow. Chia theo khu vực: tiện ích → ảnh → đăng nhập → đồ ăn → cửa hàng → giỏ hàng → đặt xe → QR → giỏ/modal → đơn hàng → trang chủ → sự kiện → khởi tạo.
const $ = s => document.querySelector(s);
const money = n => n.toLocaleString("vi-VN") + "đ";
const foodById = id => FOODS.find(f => f.id === id);
// Bỏ dấu để tìm "pho" vẫn ra "Phở"
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

// ---- Ảnh: khung xám trống, có file ảnh thì tự hiện ----
// Đường dẫn mặc định: images/<loại>/<id>.jpg. Muốn đổi, thêm thuộc tính img cho món/cửa hàng trong data.js.
const imgOf = (kind, o) => o.img || `images/${kind}/${o.id}.jpg`;
const CAT_ICON = { "Món nước": "🍜", "Cơm": "🍚", "Ăn vặt": "🥖", "Pizza & Burger": "🍕", "Đồ uống": "🧋", "Tráng miệng": "🍮", "Món chay": "🥗" };
const catIcon = c => CAT_ICON[c] || "🍽️";
// Ảnh lỗi/chưa có: hiện biểu tượng danh mục thay vì ô xám trống (icon rỗng = ẩn ảnh)
const failImg = icon => icon ? `this.outerHTML='<b class=&quot;ph&quot;>${icon}</b>'` : "this.remove()";
const pic = (src, cls, icon = "") => `<span class="${cls}"><img src="${src}" alt="" onerror="${failImg(icon)}"></span>`;

window.gnAttachMapTiles = function (map, opts) {
  if (!map || typeof L === "undefined") return null;
  const maxZoom = (opts && opts.maxZoom) || 19;
  const osmUrl = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
  const fallbackUrl = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
  let switched = false;
  let errCount = 0;
  const layer = L.tileLayer(osmUrl, {
    subdomains: "abc",
    maxZoom: maxZoom,
    attribution: (opts && opts.attribution) || "© OpenStreetMap contributors"
  }).addTo(map);
  layer.on("tileerror", function () {
    errCount += 1;
    if (!switched && errCount >= 4) {
      switched = true;
      try { layer.setUrl(fallbackUrl); } catch {}
    }
  });
  return layer;
};

// ---- Firebase (chỉ bật khi đã điền FIREBASE_CONFIG trong js/config.js) ----
const fbReady = typeof firebase !== "undefined" && !!FIREBASE_CONFIG.apiKey && !FIREBASE_CONFIG.apiKey.startsWith("DIEN");
let auth = null;
if (fbReady) {
  try { const fbApp = firebase.initializeApp(FIREBASE_CONFIG); auth = fbApp.auth(); dbStart(fbApp, false); }
  catch (err) { console.error("Firebase lỗi:", err); }
}
const useFirebase = !!auth;

// ---- Trạng thái (đồng bộ với LocalStorage) ----
let cart = load("gonow_cart", []).filter(c => foodById(c.id));   // [{id, qty}]  (chỉ lưu id + số lượng, giá lấy từ FOODS)
let favs = load("gonow_favs", []);      // [id]
let orders = load("gonow_orders", []);  // đơn đồ ăn + chuyến xe, phân biệt bằng order.type
let trip = { from: "", to: "", vehicle: "bike", fromLoc: null, toLoc: null, km: 0, exact: false, busy: false, path: null, sched: 0 };   // fromLoc/toLoc = {lat, lng, address} (chế độ Google Maps)
let ctx = "food";        // đang mở: food (giỏ hàng) | ride | location | store
let vouchers = [];       // các mã đang áp dụng (cộng dồn các mã khác loại)
let voucherMsg = { text: "", ok: false };
const COD = "Thanh toán khi nhận hàng (COD)", COD_RIDE = "Trả tiền mặt cho tài xế";   // chỉ còn một cách thanh toán
let ref = "";            // mã đơn dự kiến, cũng là nội dung chuyển khoản
let user = useFirebase ? null : load("gonow_user", null);   // {name, email?, phone?}
let authMode = "login";    // "login" | "register"
let loc = load("gonow_loc", "Quận 1");
let cartStore = load("gonow_cartstore", 0);                       // mỗi giỏ chỉ thuộc một cửa hàng
let contact = { phone: "", addr: "", note: "", ...load("gonow_contact", {}) };   // thông tin nhận hàng
const cid = load("gonow_cid", null) || (() => { const v = "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); save("gonow_cid", v); return v; })();
const myUid = () => (auth && auth.currentUser && auth.currentUser.uid) || cid;   // id gắn đơn với người dùng (Firebase uid, hoặc id thiết bị)
if (!DISTRICTS[loc]) loc = "Quận 1";
let storeId = 0;
let storesShown = 6;
let places = load("gonow_places", {});         // địa điểm đã lưu: { home, work } = {lat, lng, address}
let cartOwner = load("gonow_cartowner", "");   // uid chủ của giỏ đang lưu trên máy ("" = khách)
let cartUnsub = null, cartPushT = 0, cartRemoteTs = 0;
const rateDraft = {};                          // đánh giá tài xế đang soạn dở: { [orderId]: {stars, tags, text} }
let lastActEl = null;
let direct = null;                             // "Mua ngay": {items:[{id,qty}], sid} – đơn tách riêng, không đụng tới giỏ hàng
let dt = { id: 0, qty: 1, sid: 0 };            // món đang xem ở trang chi tiết
const activeCart = () => (direct ? direct.items : cart);
const CART_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h2.6l2.2 11h10.4l2.2-8.500H6"/><path d="M12.600 8.600v4M10.600 10.600h4"/></svg>';                          // nút vừa bấm (để hiệu ứng "bay vào giỏ")

// Hàng ô vuông trên cùng: [nhãn, hành động, tham số]. Ảnh: images/quick/1.png, 2.png...
// Bộ icon SVG vector đồng bộ phong cách Grab (nét bo tròn, phối màu xanh thương hiệu #00B14F)
const QUICK_SVGS = {
  food: `<svg viewBox="0 0 36 36" width="32" height="32" fill="none"><rect x="6" y="13" width="24" height="15" rx="4" fill="#0052CC"/><path d="M12 13V10a6 6 0 0112 0v3" stroke="#0041A8" stroke-width="2.4" stroke-linecap="round"/><circle cx="14" cy="20" r="1.8" fill="#fff"/><circle cx="22" cy="20" r="1.8" fill="#fff"/><path d="M15 24h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`,
  bike: `<svg viewBox="0 0 36 36" width="32" height="32" fill="none"><circle cx="10" cy="24" r="4.5" stroke="#0041A8" stroke-width="2.4" fill="#fff"/><circle cx="26" cy="24" r="4.5" stroke="#0041A8" stroke-width="2.4" fill="#fff"/><path d="M10 24l5-8h6l3 5h2M18 16l-2-5h-3" stroke="#0052CC" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="23" cy="11" r="2.2" fill="#0052CC"/></svg>`,
  car4: `<svg viewBox="0 0 36 36" width="32" height="32" fill="none"><path d="M7 18l3.2-6.5A3 3 0 0112.9 10h10.2a3 3 0 012.7 1.5L29 18v6a2 2 0 01-2 2h-1a2 2 0 01-2-2v-1H12v1a2 2 0 01-2 2H9a2 2 0 01-2-2v-6z" fill="#0052CC"/><path d="M11 17l2-4.2h10L25 17H11z" fill="#EBF3FF"/><circle cx="11.5" cy="20.5" r="1.6" fill="#fff"/><circle cx="24.5" cy="20.5" r="1.6" fill="#fff"/></svg>`,
  car7: `<svg viewBox="0 0 36 36" width="32" height="32" fill="none"><path d="M5 17l2.5-6.2A2.8 2.8 0 0110.1 9h15.8a2.8 2.8 0 012.6 1.8L31 17v7a2 2 0 01-2 2h-1a2 2 0 01-2-2v-1H10v1a2 2 0 01-2 2H7a2 2 0 01-2-2v-7z" fill="#0041A8"/><rect x="9.5" y="12" width="7" height="4.5" rx="1" fill="#EBF3FF"/><rect x="18.5" y="12" width="8" height="4.5" rx="1" fill="#EBF3FF"/><circle cx="10.5" cy="20.5" r="1.6" fill="#fff"/><circle cx="25.5" cy="20.5" r="1.6" fill="#fff"/></svg>`,
  promo: `<svg viewBox="0 0 36 36" width="32" height="32" fill="none"><path d="M6 12a2 2 0 012-2h20a2 2 0 012 2v3.5a2.5 2.5 0 000 5V24a2 2 0 01-2 2H8a2 2 0 01-2-2v-3.5a2.5 2.5 0 000-5V12z" fill="#E11D48"/><path d="M14.5 21.5l7-7" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="14.5" cy="15" r="1.6" fill="#fff"/><circle cx="21.5" cy="21" r="1.6" fill="#fff"/></svg>`,
  nearby: `<svg viewBox="0 0 36 36" width="32" height="32" fill="none"><path d="M18 6c-5.5 0-10 4.3-10 9.6 0 6.8 10 14.4 10 14.4s10-7.6 10-14.4C28 10.3 23.5 6 18 6z" fill="#0052CC"/><circle cx="18" cy="15.5" r="4" fill="#fff"/></svg>`,
  fav: `<svg viewBox="0 0 36 36" width="32" height="32" fill="none"><path d="M18 28.5S7.5 21.8 7.5 14.2C7.5 10.6 10.3 8 13.7 8c2 0 3.7.9 4.3 2.4C18.6 8.9 20.3 8 22.3 8c3.4 0 6.2 2.6 6.2 6.2 0 7.6-10.5 14.3-10.5 14.3z" fill="#DC2626"/></svg>`,
  orders: `<svg viewBox="0 0 36 36" width="32" height="32" fill="none"><rect x="9" y="6" width="18" height="24" rx="3" fill="#0052CC"/><path d="M13 13h10M13 18h10M13 23h6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  driver: `<svg viewBox="0 0 36 36" width="32" height="32" fill="none"><circle cx="18" cy="14" r="6" fill="#0052CC"/><path d="M11 13c1.5-4.5 12.5-4.5 14 0" stroke="#0041A8" stroke-width="3" stroke-linecap="round"/><path d="M8 28c1.5-5 6-7 10-7s8.5 2 10 7" fill="#0041A8"/></svg>`,
  partner: `<svg viewBox="0 0 36 36" width="32" height="32" fill="none"><path d="M7 15h22v13a2 2 0 01-2 2H9a2 2 0 01-2-2V15z" fill="#EBF3FF" stroke="#0041A8" stroke-width="2.2"/><path d="M5 15l2.5-7h21L31 15a3.5 3.5 0 01-6.5 0 3.5 3.5 0 01-6.5 0 3.5 3.5 0 01-6.5 0A3.5 3.5 0 015 15z" fill="#0052CC"/><rect x="15" y="21" width="6" height="9" rx="1" fill="#0052CC"/></svg>`
};

const QUICK = [
  ["Đồ ăn", "toFoods", ""],
  ["Xe máy", "ride", "bike"],
  ["Ô tô", "ride", "car4"],
  ["Ô tô 7 chỗ", "ride", "car7"],
  ["Ưu đãi", "toPromos", ""],
  ["Quán gần bạn", "toStores", ""],
  ["Yêu thích", "favOnly", ""],
  ["Đơn hàng", "tab", "orders"],
  ["Làm tài xế", "go", "driver.html"],
  ["Mở quán", "go", "partner.html"]
];
