// [AI] Trang đặt xe (bước ghim bản đồ + báo giá): bảng trắng dưới cùng có thể THU GỌN / MỞ RA, và khung bản đồ vừa khít màn hình điện thoại.
// Nạp CUỐI CÙNG trong index.html (sau food-hub.js). Không dùng setInterval, không quan sát toàn trang.
(function rideSheetToggle() {
  if (document.getElementById('gnRideSheetCss')) return;

  /* ---------------- CSS ---------------- */
  const st = document.createElement('style');
  st.id = 'gnRideSheetCss';
  st.textContent = `
    /* Điện thoại: khung đặt xe = 1 màn hình cố định, nằm ngay trên thanh menu đáy. Bản đồ phủ kín, bảng trắng nổi ở dưới. */
    @media (max-width: 900px) {
      #ride #rideFlowBox.isMap.isMap.isMap {   /* nhân class để thắng luật cũ '#ride > *' (position:relative) */
        position: fixed !important;
        top: 0 !important; left: 0 !important; right: 0 !important;
        bottom: var(--gnNavH, 76px) !important;
        height: auto !important; min-height: 0 !important;
        margin: 0 !important; padding: 0 !important;
        border-radius: 0 !important;
        overflow: hidden !important;
        z-index: 40 !important;
        pointer-events: auto !important;
        background: #e5e7eb !important;
      }
      #ride #rideFlowBox.isMap .grbMapArea {
        position: absolute !important; inset: 0 !important;
        width: 100% !important; height: 100% !important;
        min-height: 0 !important; flex: none !important; z-index: 1 !important;
      }
      /* Ghi đè luật cũ ép bản đồ Leaflet thành position:fixed 100dvh (làm bản đồ tách khỏi bảng trắng) */
      #ride #rideFlowBox.isMap .leaflet-container {
        position: absolute !important; inset: 0 !important;
        width: 100% !important; height: 100% !important;
        max-height: none !important; z-index: 1 !important;
      }
      #ride #rideFlowBox.isMap .grbMapTopBar {
        position: absolute !important;
        top: calc(12px + env(safe-area-inset-top, 0px)) !important;
        left: 12px !important; right: 12px !important;
        z-index: 600 !important;
      }
      #ride #rideFlowBox.isMap .grbBottomSheet {
        position: absolute !important;
        left: 0 !important; right: 0 !important; bottom: 0 !important; top: auto !important;
        margin: 0 !important;
        max-height: 68% !important;
        overflow-y: auto !important;
        overscroll-behavior: contain !important;
        z-index: 700 !important;
        padding: 6px 16px 16px !important;
      }
    }

    /* Chuyển bước đặt xe bằng FADE (mờ dần), không trượt lên/xuống; chọn xe/gõ chữ thì không chạy lại hiệu ứng */
    #ride #rideFlowBox > div, #ride #rideFlowBox > * { animation: none !important; }
    #ride #rideFlowBox.gnStepFade > * { animation: gnRideFade .32s ease both !important; }
    @keyframes gnRideFade { from { opacity: 0; } to { opacity: 1; } }

    /* Thanh bật/tắt ở đầu bảng trắng */
    .gnSheetBar {
      position: sticky; top: 0; z-index: 3;
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 4px 0 8px; margin: 0; background: #fff;
      cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent;
    }
    .gnSheetBar .gnGrip { flex: 1; display: flex; justify-content: center; }
    .gnSheetBar .gnGrip i { width: 42px; height: 4px; border-radius: 99px; background: #cbd5e1; display: block; }
    .gnSheetPill {
      display: inline-flex; align-items: center; gap: 5px; border: 1px solid #cbd5e1;
      background: #f1f5f9; color: #0f172a; border-radius: 999px;
      padding: 5px 12px; font-size: 12px; font-weight: 700; cursor: pointer;
    }

    /* Trạng thái THU GỌN: chỉ còn thanh bật/tắt, nhường chỗ cho bản đồ */
    #rideFlowBox.gnSheetOff .grbBottomSheet > *:not(.gnSheetBar) { display: none !important; }
    #rideFlowBox.gnSheetOff .grbBottomSheet { padding-bottom: 8px !important; }
  `;
  document.head.appendChild(st);

  /* ---------------- Chiều cao thanh menu đáy ---------------- */
  function setNavH() {
    const nav = document.querySelector('.gTab');
    const h = nav && getComputedStyle(nav).display !== 'none' ? Math.round(nav.getBoundingClientRect().height) : 0;
    document.documentElement.style.setProperty('--gnNavH', (h || 0) + 'px');
  }
  setNavH();
  window.addEventListener('resize', setNavH);
  window.addEventListener('orientationchange', setNavH);

  /* ---------------- Gắn nút bật/tắt ---------------- */
  let collapsed = false, lastStep = '';

  function label(btn) { btn.textContent = collapsed ? '▲ Mở bảng chọn xe' : '▼ Thu gọn xem bản đồ'; }

  function enhance() {
    const box = document.getElementById('rideFlowBox');
    if (!box) return;
    const rf = window.rideFlow || {};
    // Sang bước khác thì luôn mở bảng ra lại
    if (rf.step !== lastStep) {
      lastStep = rf.step; collapsed = false;
      box.classList.remove('gnStepFade'); void box.offsetWidth; box.classList.add('gnStepFade');
      clearTimeout(box._gnFt); box._gnFt = setTimeout(() => box.classList.remove('gnStepFade'), 450);
    }
    const sheet = box.querySelector('.grbBottomSheet');
    box.classList.toggle('gnSheetOff', !!sheet && collapsed);
    if (!sheet || sheet.querySelector(':scope > .gnSheetBar')) return;

    const old = sheet.querySelector(':scope > .grbHandle');
    if (old) old.remove();
    const bar = document.createElement('div');
    bar.className = 'gnSheetBar';
    bar.innerHTML = '<span class="gnGrip"><i></i></span><button type="button" class="gnSheetPill"></button>';
    label(bar.querySelector('.gnSheetPill'));
    bar.addEventListener('click', (e) => {
      e.stopPropagation();
      collapsed = !collapsed;
      box.classList.toggle('gnSheetOff', collapsed);
      label(bar.querySelector('.gnSheetPill'));
      // Bản đồ đã phủ kín khung nên chỉ cần báo Leaflet tính lại 1 lần
      setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    });
    sheet.prepend(bar);
    box.classList.toggle('gnSheetOff', collapsed);
  }

  // Bước vẽ lại giao diện đặt xe gọi renderRideFlow() → gắn lại nút sau mỗi lần vẽ
  function wrap() {
    const orig = window.renderRideFlow;
    if (typeof orig !== 'function' || orig.__gnSheet) return false;
    const w = function () { const r = orig.apply(this, arguments); try { enhance(); } catch (e) {} return r; };
    w.__gnSheet = true;
    window.renderRideFlow = w;
    return true;
  }
  wrap();
  // Dự phòng: nếu ai đó ghi thẳng innerHTML của khung đặt xe (chỉ theo dõi con trực tiếp, không quét cả trang)
  const box = document.getElementById('rideFlowBox');
  if (box) new MutationObserver(() => { setNavH(); enhance(); }).observe(box, { childList: true });
  enhance();
})();