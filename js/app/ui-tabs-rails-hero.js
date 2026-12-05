// [AI] Toast, chuyển tab, các hàng cuộn ngang (kéo chuột) và carousel banner đầu trang chủ (HERO_SLIDES).
// Tách từ app.js (dòng 84–196). Nạp theo đúng thứ tự trong index.html.
// ---- Tiện ích ----
let toastTimer = 0;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("on");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), Math.max(2200, msg.length * 60));   // câu dài hiện lâu hơn
}
const goto = sel => { const el = $(sel); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); };

function showTab(tab) {
  if (tab === "account" && !user) return openAuth();   // chưa đăng nhập → mở trang đăng nhập
  document.body.classList.toggle("ride-on", tab === "ride");   // tab đặt xe: bản đồ full màn hình (css/ride.css)
  ["food", "ride", "orders", "account"].forEach(name => {
    $("#" + name).hidden = name !== tab;
    document.querySelectorAll(`[data-tab="${name}"]`).forEach(b => b.classList.toggle("active", name === tab));
  });
  if (tab === "orders") renderOrders();
  if (tab === "account") renderAccount();
  if (tab === "ride") initRideMap();
  updateRails();
}

// Hiện mũi tên ❯ chỉ khi hàng cuộn ngang bị tràn
function updateRails() {
  document.querySelectorAll(".railWrap").forEach(w => {
    const r = w.querySelector(".rail"), b = w.querySelector(".next");
    if (r && b) b.hidden = r.scrollWidth <= r.clientWidth + 4;
  });
}

// Kéo chuột để cuộn ngang các hàng (điện thoại thật vuốt được sẵn; đây là cho chuột / chế độ giả lập trên PC)
function initRailDrag() {
  document.querySelectorAll(".rail, .quick").forEach(r => {
    let down = false, moved = false, sx = 0, sl = 0, lastX = 0, lastT = 0, v = 0, raf = 0;
    r.addEventListener("pointerdown", e => {
      if (e.pointerType !== "mouse") return;
      cancelAnimationFrame(raf);
      down = true; moved = false;
      sx = lastX = e.clientX;
      sl = r.scrollLeft;
      lastT = performance.now();
      v = 0;
    });
    window.addEventListener("pointermove", e => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 4) {
        moved = true;
        r.classList.add("drag");
        r.classList.add("is-drag");
      }
      if (!moved) return;
      r.scrollLeft = sl - dx;
      const now = performance.now(), dt = Math.max(4, now - lastT);
      v = 0.72 * v + 0.28 * ((lastX - e.clientX) / dt);
      lastX = e.clientX;
      lastT = now;
    });
    window.addEventListener("pointerup", () => {
      if (!down) return;
      down = false;
      if (!moved) {
        r.classList.remove("drag", "is-drag");
        return;
      }
      let vel = Math.max(-2.6, Math.min(2.6, v));
      const glide = () => {
        if (Math.abs(vel) > 0.03) {
          r.scrollLeft += vel * 15;
          vel *= 0.92;
          raf = requestAnimationFrame(glide);
        } else {
          r.classList.remove("drag", "is-drag");
        }
      };
      raf = requestAnimationFrame(glide);
    });
    r.addEventListener("dragstart", e => e.preventDefault());
    r.addEventListener("click", e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  });
}

// ---- HERO: carousel ảnh (danh sách HERO_SLIDES trong js/config.js). Ảnh đặt trong images/hero/ ----
const hs = { list: [], i: 0, timer: 0, hover: false, x0: null };
function heroSlides() {
  const raw = typeof HERO_SLIDES !== "undefined" && Array.isArray(HERO_SLIDES) ? HERO_SLIDES : [];
  const l = raw.filter(x => x && x.title);
  return l.length ? l : [{ title: "Món ngon<br>đến tận cửa nhà bạn", text: "", cta: "", act: "" }];
}
function renderHero() {
  hs.list = heroSlides();
  $("#introVideo").innerHTML = hs.list.map((x, k) => `<div class="hslide tone${k % 4}">${x.img ? `<img src="${esc(x.img)}" alt="" ${k ? "" : 'fetchpriority="high"'} onerror="this.remove()">` : ""}</div>`).join("");
  const many = hs.list.length > 1;
  $("#heroDots").hidden = !many;
  document.querySelectorAll(".heroNav").forEach(b => { b.hidden = !many; });
  $("#heroDots").innerHTML = hs.list.map((_, k) => `<button type="button" data-act="heroGo" data-id="${k}" aria-label="Chuyển tới slide ${k + 1}"></button>`).join("");
  showHero(0, true);
  const hero = $("#hero");
  // Chỉ hiện chữ hero khi ảnh đầu đã tải xong (chờ tối đa 1,5 giây) → không bị nháy chữ trước ảnh
  const reveal = () => hero.classList.remove("loading"), firstImg = $("#introVideo img");
  if (firstImg && !firstImg.complete) { firstImg.addEventListener("load", reveal, { once: true }); firstImg.addEventListener("error", reveal, { once: true }); setTimeout(reveal, 1500); }
  else reveal();
  ["mouseenter", "focusin"].forEach(ev => hero.addEventListener(ev, () => { hs.hover = true; }));
  ["mouseleave", "focusout"].forEach(ev => hero.addEventListener(ev, () => { hs.hover = false; }));
  hero.addEventListener("touchstart", e => { hs.x0 = e.touches[0].clientX; }, { passive: true });
  hero.addEventListener("touchend", e => {   // vuốt trái/phải để chuyển slide
    if (hs.x0 === null) return;
    const dx = e.changedTouches[0].clientX - hs.x0; hs.x0 = null;
    if (Math.abs(dx) > 50) moveHero(dx < 0 ? 1 : -1);
  });
  restartHero();
}
function showHero(i, first) {
  const n = hs.list.length; hs.i = ((i % n) + n) % n;
  const x = hs.list[hs.i], box = $(".heroIn");
  // Slide cũ giữ nguyên độ mờ cho tới khi slide mới phủ kín → không bị "chớp" nền giữa hai ảnh
  const slides = [...document.querySelectorAll(".hslide")], old = slides.find(el => el.classList.contains("on"));
  slides.forEach((el, k) => {
    if (k === hs.i) { el.classList.remove("prev"); el.classList.add("on"); }
    else if (el === old) { el.classList.remove("on"); el.classList.add("prev"); setTimeout(() => el.classList.remove("prev"), 950); }
    else el.classList.remove("on", "prev");
  });
  document.querySelectorAll("#heroDots button").forEach((el, k) => { el.classList.toggle("on", k === hs.i); el.setAttribute("aria-current", k === hs.i ? "true" : "false"); });
  const apply = () => {
    $("#heroTitle").innerHTML = x.title;
    $("#heroText").innerHTML = x.text || ""; $("#heroText").hidden = !x.text;
    $("#heroCta").innerHTML = x.cta ? `<button class="btn heroBtn" data-act="${esc(x.act || "toFoods")}" data-id="${esc(x.id || "")}">${esc(x.cta)}</button>` : "";
    box.classList.remove("swap");
  };
  if (first) apply(); else { box.classList.add("swap"); setTimeout(apply, 220); }
}
const moveHero = d => { showHero(hs.i + d); restartHero(); };
function restartHero() {
  clearInterval(hs.timer);
  if (hs.list.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;   // người dùng tắt chuyển động → không tự chạy
  hs.timer = setInterval(() => { if (!hs.hover && !document.hidden) showHero(hs.i + 1); }, 6000);
}

