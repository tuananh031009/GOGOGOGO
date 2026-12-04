// [AI] Chống nhảy ô tìm kiếm chính khi gõ và gỡ viền trắng của khung rỗng đè lên banner.
// Tách từ app.js (dòng 4850–4915). Nạp theo đúng thứ tự trong index.html.
/* ================== CHỐNG NHẢY Ô TÌM KIẾM TRANG CHÍNH KHI GÕ TỪNG CHỮ ================== */
(function fixMainSearchJump() {
  function lockSearchInput(input) {
    if (!input || input.dataset.gnSearchLocked) return;
    input.dataset.gnSearchLocked = '1';

    let savedPos = null;
    let savedScrollY = 0;

    // 1. Chặn mọi phím tắt toàn cục cướp focus khi đang gõ chữ
    input.addEventListener('keydown', function (e) {
      e.stopPropagation();
    }, true);

    // 2. Ghi nhớ vị trí con trỏ và vị trí cuộn trang trước khi DOM cập nhật
    input.addEventListener('input', function () {
      savedPos = this.selectionStart;
      savedScrollY = window.scrollY;

      // Giữ nguyên focus và vị trí con trỏ ngay sau khi danh sách món bên dưới lọc xong
      requestAnimationFrame(() => {
        if (document.activeElement !== input) {
          input.focus({ preventScroll: true });
        }
        if (savedPos !== null && typeof input.setSelectionRange === 'function') {
          try { input.setSelectionRange(savedPos, savedPos); } catch {}
        }
        if (Math.abs(window.scrollY - savedScrollY) > 2) {
          window.scrollTo({ top: savedScrollY, behavior: 'instant' });
        }
      });
    }, true);
  }

  function scanAndLock() {
    // Quét tất cả ô tìm kiếm ở trang chính / header / thanh tìm món
    const selectors = [
      '#searchInput',
      '#foodSearch',
      '#mainSearch',
      'header input[type="search"]',
      'header input[type="text"]',
      'input[placeholder*="Tìm"]'
    ];
    document.querySelectorAll(selectors.join(',')).forEach(lockSearchInput);
  }

  scanAndLock();
  // Theo dõi nếu giao diện vẽ lại ô tìm kiếm thì khóa lại ngay lập tức
  let _st = 0;
  const obs = new MutationObserver(() => { if (_st) return; _st = setTimeout(() => { _st = 0; scanAndLock(); }, 300); });
  obs.observe(document.body, { childList: true, subtree: true });
})();
/* Tự động gỡ border trắng của khung rỗng nằm đè lên banner đầu trang */
(function removeEmptyBannerBorder() {
  const clean = () => {
    document.querySelectorAll('section:first-of-type div, .hero div, #hero div, [class*="banner" i] div, [class*="hero" i] div').forEach(el => {
      const cs = getComputedStyle(el);
      if (cs.borderWidth !== '0px' && cs.borderStyle !== 'none') {
        el.style.setProperty('border', 'none', 'important');
        el.style.setProperty('outline', 'none', 'important');
      }
    });
  };
  clean();
  setTimeout(clean, 400);
})();