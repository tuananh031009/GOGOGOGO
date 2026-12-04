// [AI] Popup "Đặt xe thành công" với animation vòng xanh lá.
// Tách từ app.js (dòng 3614–3720). Nạp theo đúng thứ tự trong index.html.
/* ================== POP-UP ĐẶT XE THÀNH CÔNG (ANIMATION VÒNG XANH LÁ) ================== */
(function installModernRideSuccessPopup() {
  const _esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  window.showRideSuccessModal = function (opts) {
    const info = opts || {};
    const svcName = info.svcName || 'GoCar / GoBike';
    const fareText = info.fareText || '';
    const rf = window.rideFlow || {};
    const pkName = info.pickup || (rf.pickup && rf.pickup.name) || 'Điểm đón hiện tại của bạn';
    const dfName = info.dropoff || (rf.dropoff && rf.dropoff.name) || 'Điểm đến đã chọn';
    const code = 'GN-' + Math.floor(100000 + Math.random() * 900000);

    const old = document.getElementById('grbRideSuccessOverlay');
    if (old) old.remove();

    const overlay = document.createElement('div');
    overlay.id = 'grbRideSuccessOverlay';
    overlay.className = 'grbPopOverlay';
    overlay.innerHTML = `
      <div class="grbPopBox" role="dialog" aria-modal="true">
        <!-- Vòng tròn xanh lá quay 1 vòng và bung dấu tích -->
        <div class="grbSpinStage">
          <svg class="grbSpinSvg" viewBox="0 0 80 80">
            <circle class="grbSpinTrack" cx="40" cy="40" r="34"></circle>
            <circle class="grbSpinArc" cx="40" cy="40" r="34"></circle>
          </svg>
          <div class="grbCheckBadge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
        </div>

        <span class="grbPopCode">MÃ CHUYẾN #${code}</span>
        <h2 class="grbPopTitle">Đặt xe thành công!</h2>
        <p class="grbPopDesc">
          Đã xác nhận chuyến <b>${_esc(svcName)}</b>. Hệ thống đang điều phối tài xế gần bạn nhất...
        </p>

        <div class="grbPopSummary">
          <div class="grbPopRow">
            <span class="grbPopDotBlue"></span>
            <span class="grbPopAddr">${_esc(pkName)}</span>
          </div>
          <div class="grbPopRow">
            <span class="grbPopDotRed"></span>
            <span class="grbPopAddr">${_esc(dfName)}</span>
          </div>
          ${fareText ? `
            <div class="grbPopDivider"></div>
            <div class="grbPopFareRow">
              <span>Tổng cước phí</span>
              <strong>${_esc(fareText)}</strong>
            </div>
          ` : ''}
        </div>

        <button type="button" class="grbPopBackBtn" id="grbPopBackBtn">
          ← Quay trở lại
        </button>
      </div>
    `;

    document.body.appendChild(overlay);

    const closeAndReset = () => {
      overlay.classList.add('is-closing');
      setTimeout(() => {
        overlay.remove();
        if (window.rideFlow) {
          window.rideFlow.step = 'home';
          if (typeof window.renderRideFlow === 'function') window.renderRideFlow();
        }
      }, 200);
    };

    document.getElementById('grbPopBackBtn').onclick = closeAndReset;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeAndReset();
    });
  };

  // Ghi đè hàm đặt xe mới
  window.rfBookNow = function (fare, svcName) {
    window.showRideSuccessModal({
      svcName: svcName,
      fareText: Number(fare || 0).toLocaleString('vi-VN') + 'đ'
    });
  };

  // Chặn luôn mọi lệnh alert() đặt xe cũ nếu code phía trên vô tình gọi tới
  const _nativeAlert = window.alert.bind(window);
  window.alert = function (msg) {
    const text = String(msg || '');
    if (text.includes('Đặt ') && text.includes('thành công')) {
      const mSvc = text.match(/Đặt\s+(.+?)\s+thành công/i);
      const mFare = text.match(/([\d.,]+đ)/i);
      window.showRideSuccessModal({
        svcName: mSvc ? mSvc[1] : 'Chuyến xe',
        fareText: mFare ? mFare[1] : ''
      });
      return;
    }
    return _nativeAlert(msg);
  };
})();
