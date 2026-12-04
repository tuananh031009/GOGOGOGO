// [AI] Hiệu ứng gợn sóng (ripple) khi bấm nút trang đặt xe.
// Tách từ app.js (dòng 4019–4040). Nạp theo đúng thứ tự trong index.html.
/* ================== HIỆU ỨNG GỢN SÓNG (RIPPLE) CHO NÚT ĐẶT XE ================== */
document.addEventListener('pointerdown', function (e) {
  const btn = e.target.closest(
    '.grbPrimaryBtn, .grbPopBackBtn, .grbSvcCard, .grbVehCard, .grbChipItem, .grbGpsPill, .grbCurrentLocBanner, .grbGpsMiniBtn, .grbMapBtn, .grbSwapBtn, .grbIconBtn, .grbBackBtn, .grbCircleBtn'
  );
  if (!btn) return;

  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const wave = document.createElement('span');
  const isLightBtn = btn.classList.contains('grbSvcCard') || btn.classList.contains('grbVehCard') || btn.classList.contains('grbChipItem') || btn.classList.contains('grbCurrentLocBanner') || btn.classList.contains('grbGpsMiniBtn') || btn.classList.contains('grbBackBtn') || btn.classList.contains('grbCircleBtn');

  wave.className = 'grbRippleWave' + (isLightBtn ? ' is-dark' : '');
  wave.style.width = wave.style.height = size + 'px';
  wave.style.left = (e.clientX - rect.left - size / 2) + 'px';
  wave.style.top = (e.clientY - rect.top - size / 2) + 'px';

  if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative';
  btn.style.overflow = 'hidden';
  btn.appendChild(wave);
  setTimeout(() => wave.remove(), 600);
});
