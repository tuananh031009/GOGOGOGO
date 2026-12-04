// [AI] Trang đặt xe (bước ghim bản đồ + báo giá): bảng trắng dưới cùng có thể VUỐT LÊN / VUỐT XUỐNG mượt mà (và bấm chạm), khung bản đồ phủ kín vừa khít màn hình.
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
      #ride #rideFlowBox.isMap .grbMapTopBar {
        top: calc(12px + env(safe-area-inset-top, 0px)) !important;
      }
    }

    /* Desktop: giữ khung đặt xe trong vùng nội dung, phủ bản đồ kín và cho phép kéo/vuốt bảng xe mượt trên nền bản đồ */
    @media (min-width: 901px) {
      #ride #rideFlowBox.isMap.isMap.isMap {
        position: relative !important;
        height: calc(100vh - 112px) !important;
        min-height: 540px !important;
        border-radius: 20px !important;
        overflow: hidden !important;
        background: #e5e7eb !important;
      }
      #ride #rideFlowBox.isMap .grbMapTopBar {
        top: 14px !important;
      }
    }

    /* Chung cho cả Mobile & Desktop ở bước bản đồ / chọn xe */
    #ride #rideFlowBox.isMap .grbMapArea {
      position: absolute !important; inset: 0 !important;
      width: 100% !important; height: 100% !important;
      min-height: 0 !important; flex: none !important; z-index: 1 !important;
    }
    /* Ghi đè luật cũ ép bản đồ Leaflet thành position:fixed 100dvh */
    #ride #rideFlowBox.isMap .leaflet-container {
      position: absolute !important; inset: 0 !important;
      width: 100% !important; height: 100% !important;
      max-height: none !important; z-index: 1 !important;
    }
    #ride #rideFlowBox.isMap .grbMapTopBar {
      position: absolute !important;
      left: 12px !important; right: 12px !important;
      z-index: 600 !important;
    }
    #ride #rideFlowBox.isMap .grbBottomSheet {
      position: absolute !important;
      left: 0 !important; right: 0 !important; bottom: 0 !important; top: auto !important;
      margin: 0 auto !important;
      max-width: 720px !important;
      max-height: 70% !important;
      overflow-y: auto !important;
      overscroll-behavior: contain !important;
      z-index: 700 !important;
      padding: 0 16px 16px !important;
      border-radius: 24px 24px 0 0 !important;
      background: #ffffff !important;
      box-shadow: 0 -10px 30px rgba(15, 23, 42, 0.16) !important;
      transform: translate3d(0, var(--gnSheetY, 0px), 0) !important;
      transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1) !important;
      will-change: transform;
    }
    #ride #rideFlowBox.isMap .grbBottomSheet.gnDragging {
      transition: none !important;
      overflow-y: hidden !important;
      user-select: none !important;
    }
    #ride #rideFlowBox.isMap.gnSheetOff .grbBottomSheet {
      overflow: hidden !important;
    }

    /* Chuyển bước đặt xe bằng FADE (mờ dần), không trượt lên/xuống; chọn xe/gõ chữ thì không chạy lại hiệu ứng */
    #ride #rideFlowBox > div, #ride #rideFlowBox > * { animation: none !important; }
    #ride #rideFlowBox.gnStepFade > * { animation: gnRideFade .28s ease both !important; }
    @keyframes gnRideFade { from { opacity: 0; } to { opacity: 1; } }

    /* Thanh tay nắm vuốt lên/xuống ở đầu bảng trắng */
    .gnSheetBar {
      position: sticky; top: 0; z-index: 6;
      display: flex; flex-direction: column; align-items: center; gap: 7px;
      margin: 0 -16px 6px; padding: 9px 16px 9px;
      background: #ffffff;
      border-radius: 24px 24px 0 0;
      border-bottom: 1px solid #f1f5f9;
      touch-action: none;
      cursor: grab;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }
    .gnDragging .gnSheetBar {
      cursor: grabbing;
    }
    .gnSheetGrip {
      width: 44px; height: 5px; border-radius: 999px;
      background: #cbd5e1;
      transition: width 0.2s ease, background 0.2s ease;
    }
    .gnDragging .gnSheetGrip,
    .gnSheetBar:active .gnSheetGrip {
      width: 58px;
      background: #0052cc;
    }
    .gnSheetSubRow {
      width: 100%;
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .gnSheetHint {
      font-size: 12.5px; font-weight: 700; color: #475569;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .gnSheetPill {
      display: inline-flex; align-items: center; gap: 5px;
      border: 1px solid #bfdbfe;
      background: #ebf3ff; color: #0052cc;
      border-radius: 999px;
      padding: 5px 12px; font-size: 12px; font-weight: 800;
      cursor: pointer; flex-shrink: 0;
      transition: background 0.16s ease, transform 0.16s ease;
    }
    .gnSheetPill:active {
      transform: scale(0.95);
    }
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

  /* ---------------- Trạng thái & Tính vị trí trượt GPU ---------------- */
  let collapsed = false;
  let lastStep = '';
  let justDraggedAt = 0;
  let activeRO = null;

  function getPeekHeight(sheet) {
    const bar = sheet.querySelector(':scope > .gnSheetBar');
    return bar ? (bar.offsetHeight + 4) : 58;
  }

  function getMaxY(sheet) {
    return Math.max(0, sheet.offsetHeight - getPeekHeight(sheet));
  }

  function updateBarCopy(sheet, isOff) {
    const bar = sheet.querySelector(':scope > .gnSheetBar');
    if (!bar) return;
    const pill = bar.querySelector('.gnSheetPill');
    const hint = bar.querySelector('.gnSheetHint');
    const rf = window.rideFlow || {};
    const isPin = rf.step === 'pin';

    if (pill) {
      pill.textContent = isOff
        ? (isPin ? '▲ Mở xác nhận' : '▲ Chọn xe')
        : '▼ Xem bản đồ';
    }
    if (hint) {
      hint.textContent = isOff
        ? (isPin ? 'Vuốt lên để xác nhận vị trí' : 'Vuốt lên để chọn loại xe')
        : 'Vuốt xuống để xem bản đồ';
    }
  }

  function applyState(sheet, box, nextCollapsed, instant) {
    collapsed = !!nextCollapsed;
    const maxY = getMaxY(sheet);
    const targetY = collapsed ? maxY : 0;

    if (instant) sheet.classList.add('gnDragging');
    sheet.style.setProperty('--gnSheetY', targetY + 'px');
    if (box) box.classList.toggle('gnSheetOff', collapsed);
    updateBarCopy(sheet, collapsed);

    if (instant) {
      void sheet.offsetWidth;
      sheet.classList.remove('gnDragging');
    }

    if (!collapsed && sheet.scrollTop > 0) {
      sheet.scrollTop = 0;
    }
  }

  /* ---------------- Vuốt lên / Vuốt xuống mượt 60–120fps ---------------- */
  function attachSwipe(sheet, box) {
    if (sheet.dataset.gnSwipeReady === '1') return;
    sheet.dataset.gnSwipeReady = '1';

    let dragActive = false;
    let pointerId = null;
    let startY = 0;
    let startX = 0;
    let anchorY = 0;
    let baseY = 0;
    let maxY = 0;
    let curY = 0;
    let rafId = 0;
    let samples = [];

    function pushSample(y) {
      const now = performance.now();
      samples.push({ y, t: now });
      if (samples.length > 6) samples.shift();
    }

    function getVelocity() {
      if (samples.length < 2) return 0;
      const latest = samples[samples.length - 1];
      let ref = samples[0];
      for (let i = samples.length - 2; i >= 0; i--) {
        if (latest.t - samples[i].t <= 110) ref = samples[i];
        else break;
      }
      const dt = latest.t - ref.t;
      return dt > 8 ? (latest.y - ref.y) / dt : 0; // px / ms
    }

    function rubberBand(raw) {
      if (raw < 0) return Math.max(-26, raw * 0.22);
      if (raw > maxY) return maxY + Math.min(26, (raw - maxY) * 0.22);
      return raw;
    }

    function schedulePaint(y) {
      curY = y;
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        sheet.style.setProperty('--gnSheetY', curY + 'px');
      });
    }

    function beginDrag(clientY) {
      dragActive = true;
      maxY = getMaxY(sheet);
      baseY = collapsed ? maxY : 0;
      anchorY = clientY;
      curY = baseY;
      samples = [];
      pushSample(clientY);
      sheet.classList.add('gnDragging');
    }

    function moveDrag(clientY) {
      pushSample(clientY);
      const nextY = rubberBand(baseY + (clientY - anchorY));
      schedulePaint(nextY);
    }

    function endDrag() {
      if (!dragActive) return;
      dragActive = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      sheet.classList.remove('gnDragging');

      const vy = getVelocity();
      let nextCollapsed = collapsed;
      if (vy > 0.32) nextCollapsed = true;
      else if (vy < -0.32) nextCollapsed = false;
      else if (maxY > 0) {
        nextCollapsed = collapsed ? (curY > maxY * 0.72) : (curY > maxY * 0.28);
      }

      justDraggedAt = performance.now();
      applyState(sheet, box, nextCollapsed, false);
    }

    // 1. Kéo bằng Pointer Events trên thanh tay nắm (.gnSheetBar) & phần tiêu đề không tương tác
    const bar = sheet.querySelector(':scope > .gnSheetBar');
    if (bar) {
      let pending = false;
      bar.addEventListener('pointerdown', (e) => {
        if (e.button && e.button !== 0) return;
        pending = true;
        pointerId = e.pointerId;
        startY = e.clientY;
        startX = e.clientX;
      });

      bar.addEventListener('pointermove', (e) => {
        if (!pending || e.pointerId !== pointerId) return;
        const dy = e.clientY - startY;
        const dx = e.clientX - startX;
        if (!dragActive) {
          if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
            pending = false;
            return;
          }
          if (Math.abs(dy) >= 5) {
            try { bar.setPointerCapture(pointerId); } catch {}
            beginDrag(e.clientY);
          } else {
            return;
          }
        }
        moveDrag(e.clientY);
      });

      const stopPointer = (e) => {
        if (!pending || e.pointerId !== pointerId) return;
        pending = false;
        try { bar.releasePointerCapture(pointerId); } catch {}
        pointerId = null;
        if (dragActive) endDrag();
      };
      bar.addEventListener('pointerup', stopPointer);
      bar.addEventListener('pointercancel', stopPointer);
    }

    // 2. Trên cảm ứng (mobile): vuốt xuống từ đầu danh sách xe (khi scrollTop <= 0) hoặc vuốt lên khi đang thu gọn
    let tPending = false;
    let tStartY = 0;
    let tStartX = 0;

    sheet.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      if (e.target.closest('.gnSheetBar, select, input, textarea')) return;
      tPending = true;
      tStartY = e.touches[0].clientY;
      tStartX = e.touches[0].clientX;
    }, { passive: true });

    sheet.addEventListener('touchmove', (e) => {
      if (!tPending || e.touches.length !== 1) return;
      const y = e.touches[0].clientY;
      const x = e.touches[0].clientX;
      const dy = y - tStartY;
      const dx = x - tStartX;

      if (!dragActive) {
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
          tPending = false;
          return;
        }
        if (collapsed && dy < -6) {
          beginDrag(y);
        } else if (!collapsed && sheet.scrollTop <= 1 && dy > 8) {
          beginDrag(y);
        } else if (!collapsed && dy < -6) {
          // Đang cuộn danh sách xe bình thường
          tPending = false;
          return;
        } else {
          return;
        }
      }

      if (e.cancelable) e.preventDefault();
      moveDrag(y);
    }, { passive: false });

    const endTouch = () => {
      tPending = false;
      if (dragActive) endDrag();
    };
    sheet.addEventListener('touchend', endTouch, { passive: true });
    sheet.addEventListener('touchcancel', endTouch, { passive: true });

    // 3. Kéo bằng chuột trên phần đầu tóm tắt (.grbQuoteTopInfo / .grbSheetTitle)
    let mDown = false;
    let mStartY = 0;
    const onWinMove = (e) => {
      if (!mDown) return;
      if (!dragActive && Math.abs(e.clientY - mStartY) >= 5) {
        beginDrag(e.clientY);
      }
      if (dragActive) moveDrag(e.clientY);
    };
    const onWinUp = () => {
      window.removeEventListener('mousemove', onWinMove);
      window.removeEventListener('mouseup', onWinUp);
      if (!mDown) return;
      mDown = false;
      if (dragActive) endDrag();
    };
    sheet.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (!e.target.closest('.grbQuoteTopInfo, .grbSheetTitle')) return;
      mDown = true;
      mStartY = e.clientY;
      window.addEventListener('mousemove', onWinMove);
      window.addEventListener('mouseup', onWinUp);
    });

    // Giữ vị trí chính xác khi chiều cao bảng thay đổi (xoay màn hình, hiện cảnh báo lỗi)
    if (typeof ResizeObserver === 'function') {
      if (activeRO) activeRO.disconnect();
      activeRO = new ResizeObserver(() => {
        if (!dragActive && collapsed && sheet.isConnected) {
          applyState(sheet, box, true, true);
        }
      });
      activeRO.observe(sheet);
    }
  }

  /* ---------------- Gắn thanh vuốt & đồng bộ khi render lại ---------------- */
  function enhance() {
    const box = document.getElementById('rideFlowBox');
    if (!box) return;
    const rf = window.rideFlow || {};
    // Sang bước khác thì luôn mở bảng ra lại
    if (rf.step !== lastStep) {
      lastStep = rf.step;
      collapsed = false;
      box.classList.remove('gnStepFade'); void box.offsetWidth; box.classList.add('gnStepFade');
      clearTimeout(box._gnFt);
      box._gnFt = setTimeout(() => box.classList.remove('gnStepFade'), 360);
    }

    const sheet = box.querySelector('.grbBottomSheet');
    if (!sheet) {
      box.classList.remove('gnSheetOff');
      return;
    }

    if (!sheet.querySelector(':scope > .gnSheetBar')) {
      const old = sheet.querySelector(':scope > .grbHandle');
      if (old) old.remove();

      const bar = document.createElement('div');
      bar.className = 'gnSheetBar';
      bar.innerHTML = `
        <span class="gnSheetGrip" aria-hidden="true"></span>
        <div class="gnSheetSubRow">
          <span class="gnSheetHint">Vuốt xuống để xem bản đồ</span>
          <button type="button" class="gnSheetPill"></button>
        </div>
      `;

      bar.addEventListener('click', (e) => {
        e.stopPropagation();
        if (performance.now() - justDraggedAt < 250) return;
        applyState(sheet, box, !collapsed, false);
      });

      sheet.prepend(bar);
    }

    attachSwipe(sheet, box);
    applyState(sheet, box, collapsed, true);
  }

  // Bước vẽ lại giao diện đặt xe gọi renderRideFlow() → gắn lại nút sau mỗi lần vẽ
  function wrap() {
    const orig = window.renderRideFlow;
    if (typeof orig !== 'function' || orig.__gnSheet) return false;
    const w = function () {
      const r = orig.apply(this, arguments);
      try { enhance(); } catch (e) {}
      return r;
    };
    w.__gnSheet = true;
    window.renderRideFlow = w;
    return true;
  }
  wrap();

  // Dự phòng: nếu render trực tiếp innerHTML của #rideFlowBox
  const box = document.getElementById('rideFlowBox');
  if (box) new MutationObserver(() => { setNavH(); enhance(); }).observe(box, { childList: true });
  window.addEventListener('resize', () => {
    const b = document.getElementById('rideFlowBox');
    const s = b && b.querySelector('.grbBottomSheet');
    if (s && collapsed) applyState(s, b, true, true);
  });
  enhance();
})();