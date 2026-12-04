// [AI] Tự làm đầy bản đồ đặt xe khi mở trên điện thoại.
// Tách từ app.js (dòng 4916–4950). Nạp theo đúng thứ tự trong index.html.
/* ================== TỰ ĐỘNG LÀM ĐẦY BẢN ĐỒ ĐẶT XE KHI MỞ TRÊN ĐIỆN THOẠI ================== */
(function fixFullScreenRideMap() {
  function refreshRideMap() {
    const rideSec = document.getElementById('ride');
    if (!rideSec || rideSec.hidden) return;

    // Kích hoạt sự kiện resize để Leaflet tự tính lại toàn bộ khung hình full-screen
    window.dispatchEvent(new Event('resize'));

    // Gọi trực tiếp invalidateSize() nếu biến bản đồ đặt xe đang tồn tại
    const mapCandidates = [window.rideMap, window.map, window._rideMap];
    mapCandidates.forEach(m => {
      if (m && typeof m.invalidateSize === 'function') {
        try { m.invalidateSize(true); } catch {}
      }
    });
  }

  // Chạy ngay khi bấm chuyển sang tab Đặt xe hoặc bấm chọn dịch vụ Xe máy / Ô tô
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-tab="ride"], [data-service], .svcBtn, .rideSvc')) {
      setTimeout(refreshRideMap, 60);
      setTimeout(refreshRideMap, 300);
    }
  });

  // Theo dõi khi trang #ride được mở ra
  const rideEl = document.getElementById('ride');
  if (rideEl) {
    new MutationObserver(refreshRideMap).observe(rideEl, {
      attributes: true,
      attributeFilter: ['hidden', 'class', 'style']
    });
  }
})();
