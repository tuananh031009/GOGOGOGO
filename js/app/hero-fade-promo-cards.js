// [AI] 1) Carousel hero chỉ FADE (ghi đè showHero), 2) hàng "Đặt ngay" dưới ô nhanh, 3) ảnh món tiêu biểu thay logo ở "Quảng Cáo Cửa Hàng".
// Nạp SAU food-hub.js (cần window.GN_FAMOUS_BRANDS, openGoNowMerchantDetail). Không sửa file cũ.
(function heroFadePromoCards() {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const brands = () => (window.GN_FAMOUS_BRANDS || []);
  const shortName = b => String(b.name || "").split(" - ")[0].trim();

  /* ============ 1. HERO: GPU-only crossfade (pre-rendered layers, zero reflow/jump) ============ */
  const FADE_MS = 850, EVERY_MS = 5500;
  let heroIdx = 0, heroTimer = 0;
  const heroSlidesEl = () => [...document.querySelectorAll("#introVideo .hslide")];
  const heroList = () => (typeof hs !== "undefined" && hs.list && hs.list.length) ? hs.list : (typeof HERO_SLIDES !== "undefined" && Array.isArray(HERO_SLIDES) ? HERO_SLIDES.filter(x => x && x.title) : []);

  function preloadHeroImages() {
    heroList().forEach((s) => {
      if (s && s.img) {
        const im = new Image();
        im.src = s.img;
        if (typeof im.decode === "function") im.decode().catch(() => {});
      }
    });
  }

  function ensureHeroLayers(list) {
    const box = document.querySelector("#hero .heroIn");
    if (!box || !list.length) return [];
    const existing = [...box.querySelectorAll(".gnHeroLayer")];
    if (existing.length === list.length && box.dataset.gnLayered === "1") return existing;
    box.dataset.gnLayered = "1";
    box.classList.remove("swap");
    box.innerHTML = list.map((x, idx) => {
      const Tag = idx === 0 ? "h1" : "h2";
      const idAttr = idx === 0 ? ' id="heroTitle"' : "";
      const txtId = idx === 0 ? ' id="heroText"' : "";
      const ctaId = idx === 0 ? ' id="heroCta"' : "";
      const btnHtml = x.cta
        ? `<button class="btn heroBtn" data-act="${esc(x.act || "toFoods")}" data-id="${esc(x.id || "")}">${esc(x.cta)}</button>`
        : "";
      return `<div class="gnHeroLayer${idx === heroIdx ? " on" : ""}" data-hero-layer="${idx}" aria-hidden="${idx === heroIdx ? "false" : "true"}">
        <${Tag}${idAttr} class="gnHeroTitle">${x.title || ""}</${Tag}>
        <p${txtId} class="codes gnHeroText" style="visibility:${x.text ? "visible" : "hidden"}">${x.text || ""}</p>
        <div${ctaId} class="heroCta gnHeroCta">${btnHtml}</div>
      </div>`;
    }).join("");
    return [...box.querySelectorAll(".gnHeroLayer")];
  }

  function heroGoTo(i, first) {
    const slides = heroSlidesEl(), list = heroList(), n = slides.length;
    if (!n) return;
    const prevI = heroIdx;
    const nextI = ((i % n) + n) % n, cur = slides[prevI], nxt = slides[nextI];
    if (!first && nextI === prevI) return;
    heroIdx = nextI; if (typeof hs !== "undefined") hs.i = nextI;

    slides.forEach(el => { el.classList.remove("on", "prev"); });
    slides.forEach(el => {
      if (el !== cur && el !== nxt) {
        clearTimeout(el._gnT);
        el.style.transition = "none";
        el.style.opacity = "0";
        el.style.zIndex = "0";
      }
    });

    if (first || !cur || cur === nxt) {
      clearTimeout(nxt._gnT);
      nxt.style.transition = "none";
      nxt.style.opacity = "1";
      nxt.style.zIndex = "2";
    } else {
      clearTimeout(cur._gnT);
      clearTimeout(nxt._gnT);
      cur.style.transition = "none";
      cur.style.opacity = "1";
      cur.style.zIndex = "1";
      nxt.style.transition = "none";
      nxt.style.opacity = "0";
      nxt.style.zIndex = "2";
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          nxt.style.transition = `opacity ${FADE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
          nxt.style.opacity = "1";
        });
      });
      cur._gnT = setTimeout(() => {
        if (cur !== heroSlidesEl()[heroIdx]) {
          cur.style.transition = "none";
          cur.style.opacity = "0";
          cur.style.zIndex = "0";
        }
      }, FADE_MS + 100);
    }

    document.querySelectorAll("#heroDots button").forEach((el, k) => el.classList.toggle("on", k === nextI));
    const layers = ensureHeroLayers(list);
    layers.forEach((layer, k) => {
      const on = k === nextI;
      layer.classList.toggle("on", on);
      layer.setAttribute("aria-hidden", on ? "false" : "true");
    });
  }

  function heroStart() {
    clearInterval(heroTimer);
    if (typeof hs !== "undefined") clearInterval(hs.timer);
    if (heroSlidesEl().length < 2) return;
    heroTimer = setInterval(() => {
      const hover = typeof hs !== "undefined" && hs.hover;
      if (!hover && !document.hidden) heroGoTo(heroIdx + 1);
    }, EVERY_MS);
  }
  try {
    if (typeof hs !== "undefined") clearInterval(hs.timer);
    if (typeof showHero === "function") showHero = function (i, first) { heroGoTo(i, first); };
    if (typeof restartHero === "function") restartHero = function () { heroStart(); };
  } catch (err) { console.warn("Hero:", err); }
  function heroBoot() {
    try {
      preloadHeroImages();
      if (!heroSlidesEl().length && typeof renderHero === "function") renderHero();
      if (typeof hs !== "undefined") clearInterval(hs.timer);
      const list = heroList();
      ensureHeroLayers(list);
      const cur = Math.max(0, heroSlidesEl().findIndex(el => el.classList.contains("on")));
      heroIdx = cur; heroGoTo(cur, true); heroStart();
      const hero = document.getElementById("hero"); if (hero) setTimeout(() => hero.classList.remove("loading"), 80);
    } catch (err) { console.warn("Hero boot:", err); }
  }

  /* ============ 2. "ĐẶT NGAY" ============ */
  function adCard(b) {
    const v = (b.vouchers && b.vouchers[0]) || {};
    const dish = (b.dishes || []).find(d => d.img);
    const photo = (dish && dish.img) || b.cover || "";
    const big = v.title || "Ưu đãi hôm nay";
    return `<button type="button" class="gnAd" data-gn-brand="${esc(b.id)}" aria-label="${esc(shortName(b))}: ${esc(big)}">
      <span class="gnAdArt" style="--c:${esc(b.bg || "#e31837")}">
        ${photo ? `<img class="gnAdPhoto" src="${esc(photo)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ""}
        <span class="gnAdShade"></span>
        <span class="gnAdCopy"><span class="gnAdChip">${esc(shortName(b))}</span><span class="gnAdBig">${esc(big)}</span></span>
        <span class="gnAdFoot">GoNow Food <i></i><em>${esc(shortName(b))}</em></span>
      </span>
      <b class="gnAdTitle">${esc(big)}${v.sub ? " · " + esc(v.sub) : ""}</b>
      <small class="gnAdSub"><b>Quảng cáo</b> · ${esc(b.name)}</small></button>`;
  }
  // Nếu bạn tự làm ảnh banner: đặt images/promo/<id quán>.jpg (hoặc .webp/.png) → thẻ chỉ hiện đúng ảnh đó
  function tryCustomArt(card, b) {
    const exts = ["jpg", "webp", "png"];
    const next = k => {
      if (k >= exts.length) return;
      const im = new Image(), url = `images/promo/${b.id}.${exts[k]}`;
      im.onload = () => {
        const art = card.querySelector(".gnAdArt"); if (!art) return;
        art.classList.add("custom"); art.innerHTML = "";
        im.className = "gnAdPhoto"; im.alt = ""; art.appendChild(im);
      };
      im.onerror = () => next(k + 1);
      im.src = url;
    };
    next(0);
  }
  function mountAds() {
    if (document.getElementById("gnAds")) return;
    const quick = document.getElementById("quick"), list = brands().filter(b => b && (b.vouchers || []).length).slice(0, 8);
    if (!quick || !list.length) return;
    const anchor = document.querySelector(".gnHomePayRow") || document.querySelector(".gnQuickSection") || quick;
    const sec = document.createElement("section");
    sec.id = "gnAds"; sec.className = "gnAds"; sec.setAttribute("aria-label", "Mua Ngay");
    sec.innerHTML = `<div class="gnAdsHead"><h2>Mua Ngay</h2><button type="button" class="gnAdsMore" aria-label="Xem thêm">›</button></div>
      <div class="gnAdsRail" id="gnAdsRail">${list.map(adCard).join("")}</div>`;
    anchor.insertAdjacentElement("afterend", sec);
    const rail = sec.querySelector("#gnAdsRail");
    list.forEach(b => tryCustomArt(rail.querySelector(`[data-gn-brand="${b.id}"]`), b));

    // Bấm thẻ → trang chi tiết cửa hàng quảng cáo
    rail.addEventListener("click", e => {
      const c = e.target.closest(".gnAd"); if (!c) return;
      if (typeof window.openGoNowMerchantDetail === "function") window.openGoNowMerchantDetail(Number(c.dataset.gnBrand) || c.dataset.gnBrand);
      else if (typeof toast === "function") toast("Trang cửa hàng chưa sẵn sàng.");
    });
    sec.querySelector(".gnAdsMore").addEventListener("click", () => {
      const w = (rail.querySelector(".gnAd") || {}).offsetWidth || 300;
      const end = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
      rail.scrollTo({ left: end ? 0 : rail.scrollLeft + w + 14, behavior: "smooth" });
    });

    // Kéo chuột để vuốt (điện thoại vuốt tay sẵn); thả chuột → tự khớp về thẻ gần nhất
    let down = false, moved = false, sx = 0, sl = 0;
    rail.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") return; down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; });
    window.addEventListener("pointermove", e => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 5) { moved = true; rail.classList.add("is-drag"); }
      if (moved) rail.scrollLeft = sl - dx;
    });
    window.addEventListener("pointerup", () => {
      if (!down) return; down = false;
      if (!moved) return;
      const cards = [...rail.querySelectorAll(".gnAd")];
      const near = cards.reduce((a, c) => Math.abs(c.offsetLeft - rail.scrollLeft) < Math.abs(a.offsetLeft - rail.scrollLeft) ? c : a, cards[0]);
      rail.classList.remove("is-drag");
      rail.scrollTo({ left: near.offsetLeft - cards[0].offsetLeft, behavior: "smooth" });
    });
    rail.addEventListener("dragstart", e => e.preventDefault());
  }

  /* ============ 3. "QUẢNG CÁO CỬA HÀNG": ảnh món tiêu biểu thay logo ============ */
  // Vẽ lại lưới từ chính danh sách quán nổi tiếng, theo đúng thứ tự: tên quán, ảnh món và quán được mở khi bấm luôn khớp nhau.
  // (Bộ cũ đặt logo/tên theo vị trí thẻ nên bị lệch; ở đây đánh dấu data-brand-applied để bộ cũ bỏ qua, không chèn logo nữa.)
  const dishPhoto = b => { const d = (b.dishes || []).find(x => x.img); return (d && d.img) || b.cover || ""; };
  const storeTagOf = b => (Number(b.shipFee) === 0 && !(b.vouchers || []).length) ? "Freeship" : ((b.vouchers || [])[0] || {}).title || (Number(b.shipFee) === 0 ? "Freeship" : "Ưu đãi");
  function brandStoreCard(b) {
    const photo = dishPhoto(b);
    return `<button type="button" class="gStore gnBrandStore" data-gn-brand-id="${esc(b.id)}" aria-label="${esc(b.name)}">
      <span class="gPic" data-brand-applied="1"><span class="gImg" data-brand-applied="1">${photo ? `<img class="gnDishImg" src="${esc(photo)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ""}</span><i class="gTag">${esc(storeTagOf(b))}</i></span>
      <span class="gName">${esc(b.name)}</span>
      <span class="gMeta"><span class="gnR">★ ${esc(b.rating || "4.5")}</span><span>${esc(b.eta || "")}</span></span></button>`;
  }
  function renderBrandStores() {
    const grid = document.getElementById("storeGrid"), list = brands();
    if (!grid || !list.length) return;
    grid.innerHTML = list.map(brandStoreCard).join("");
  }
  if (typeof renderStores === "function") renderStores = function () { renderBrandStores(); };
  document.addEventListener("click", e => {
    const c = e.target.closest("#storeGrid .gnBrandStore"); if (!c) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (typeof window.openGoNowMerchantDetail === "function") window.openGoNowMerchantDetail(Number(c.dataset.gnBrandId) || c.dataset.gnBrandId);
  }, true);

  const boot = () => { heroBoot(); mountAds(); renderBrandStores(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 200)); else setTimeout(boot, 200);
})();