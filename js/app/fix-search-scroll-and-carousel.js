// [AI] Chống giật/nhảy trang khi gõ ô tìm kiếm và làm mượt carousel banner. Xuất window.__gnOrigScrollTo cho file chi tiết sản phẩm.
// Tách từ app.js (dòng 2544, 2546–2677, 3608–3612). Nạp theo đúng thứ tự trong index.html.
(function fixSearchScrollAndCarousel() {
  const _$ = (id) => document.getElementById(id);
  const _esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const _fmt = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';

  /* --------------------------------------------------------------------------
     1. CHỐNG GIẬT / NHẢY TRANG KHI GÕ VÀO Ô TÌM KIẾM CHÍNH
     -------------------------------------------------------------------------- */
  const origScrollTo = window.scrollTo.bind(window);
  let isTypingInSearch = false;

  document.addEventListener('focusin', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      isTypingInSearch = true;
    }
  });
  document.addEventListener('focusout', () => {
    setTimeout(() => { isTypingInSearch = false; }, 150);
  });

  // Chặn mọi lệnh tự cuộn trang lên đầu khi người dùng đang gõ chữ trong ô tìm kiếm
  window.scrollTo = function (...args) {
    if (isTypingInSearch) return;
    return origScrollTo(...args);
  };

  // Giữ ổn định chiều cao vùng danh sách món ăn để không bị co giật thanh cuộn khi lọc
  document.addEventListener('input', (e) => {
    const inp = e.target;
    if (!inp || inp.tagName !== 'INPUT' || inp.closest('#rideFlowBox')) return;
    const foodSec = _$('food');
    if (foodSec && !foodSec.hidden) {
      const curH = foodSec.offsetHeight;
      if (curH > 300 && !foodSec.style.minHeight) {
        foodSec.style.minHeight = curH + 'px';
      }
    }
  }, true);

  /* --------------------------------------------------------------------------
     2. SỬA TRIỆT ĐỂ CAROUSEL (XÓA BÓNG MỜ / HÌNH CHỮ NHẬT DÍNH KHI CHUYỂN SLIDE)
     -------------------------------------------------------------------------- */
  function fixSmoothCarousel() {
    // Dọn dẹp các timer cũ có thể gây xung đột nếu chưa lưu
    const tracks = document.querySelectorAll('.carouselTrack, .bannerTrack, .heroTrack, [data-carousel-track]');
    tracks.forEach((track) => {
      if (track.dataset.v2Fixed === '1') return;
      track.dataset.v2Fixed = '1';

      // Xóa sạch clone cũ nếu có
      track.querySelectorAll('.is-clone').forEach(c => c.remove());

      const wrapper = track.parentElement;
      if (!wrapper) return;

      // Ép kiểu CSS chuẩn để không bao giờ lộ mép ảnh kế bên
      wrapper.style.overflow = 'hidden';
      wrapper.style.position = 'relative';
      track.style.display = 'flex';
      track.style.gap = '0px';
      track.style.padding = '0px';
      track.style.margin = '0px';
      track.style.width = '100%';

      const origSlides = Array.from(track.children);
      if (origSlides.length <= 1) return;

      origSlides.forEach(s => {
        s.style.flex = '0 0 100%';
        s.style.width = '100%';
        s.style.maxWidth = '100%';
        s.style.margin = '0';
        s.style.boxSizing = 'border-box';
      });

      const firstClone = origSlides[0].cloneNode(true);
      const lastClone = origSlides[origSlides.length - 1].cloneNode(true);
      firstClone.classList.add('is-clone');
      lastClone.classList.add('is-clone');
      track.appendChild(firstClone);
      track.insertBefore(lastClone, origSlides[0]);

      let idx = 1;
      let locked = false;
      let timer = null;

      const applyTransform = (withAnim) => {
        track.style.transition = withAnim ? 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)' : 'none';
        track.style.transform = `translate3d(-${idx * 100}%, 0, 0)`;
      };

      applyTransform(false);

      const next = () => {
        if (locked) return;
        locked = true;
        idx++;
        applyTransform(true);
      };

      const prev = () => {
        if (locked) return;
        locked = true;
        idx--;
        applyTransform(true);
      };

      track.addEventListener('transitionend', (e) => {
        if (e.target !== track) return;
        locked = false;
        if (idx >= origSlides.length + 1) {
          idx = 1;
          applyTransform(false);
        } else if (idx <= 0) {
          idx = origSlides.length;
          applyTransform(false);
        }
      });

      const play = () => { stop(); timer = setInterval(next, 4000); };
      const stop = () => { if (timer) { clearInterval(timer); timer = null; } };

      wrapper.addEventListener('mouseenter', stop);
      wrapper.addEventListener('mouseleave', play);

      const prevBtn = wrapper.querySelector('.prev, .carouselPrev, [data-dir="prev"]');
      const nextBtn = wrapper.querySelector('.next, .carouselNext, [data-dir="next"]');
      if (prevBtn) prevBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); stop(); prev(); play(); };
      if (nextBtn) nextBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); stop(); next(); play(); };

      play();
    });
  }

  window.__gnOrigScrollTo = origScrollTo;   // dùng ở fix-product-detail-page.js

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixSmoothCarousel);
  } else {
    setTimeout(fixSmoothCarousel, 120);
  }
})();
