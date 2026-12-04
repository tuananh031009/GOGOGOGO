// [AI] Hệ thống thành viên Thường / VIP (50K) / SVIP (150K) kèm QR chuyển khoản.
// Tách từ app.js (dòng 5085–5369). Nạp theo đúng thứ tự trong index.html.
/* ================== HỆ THỐNG MEMBER THƯỜNG / VIP (50K) / SVIP (150K) + QR CHUYỂN KHOẢN ================== */
(function installMemberTierSystem() {
  // 👇 THAY THÔNG TIN NGÂN HÀNG CỦA BẠN TẠI ĐÂY 👇
  const MY_BANK = {
    bankId: 'MB',                 // Mã ngân hàng VietQR: MB, VCB, TCB, ACB, BIDV, VTB, TPB, MBBank...
    accountNo: '0343758848',      // Số tài khoản ngân hàng của bạn
    accountName: 'Trần Lê Tuấn Anh'   // Tên chủ tài khoản (viết hoa không dấu)
  };

  const TIERS = {
    regular: { id: 'regular', name: 'Member Thường', price: 0, rideOff: 0, foodOff: 0, shipOff: 0 },
    vip:     { id: 'vip',     name: 'Member VIP',    price: 50000, rideOff: 0.10, foodOff: 0.05, shipOff: 0.50 },
    svip:    { id: 'svip',    name: 'Member SVIP',   price: 150000, rideOff: 0.20, foodOff: 0.12, shipOff: 1.00 }
  };

  const _esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const _money = n => Number(n || 0).toLocaleString('vi-VN') + 'đ';

  function getUserKey() {
    const keys = ['gonow_user', 'currentUser', 'gonow_current_user', 'user', 'authUser'];
    for (const k of keys) {
      try {
        const u = JSON.parse(localStorage.getItem(k) || 'null');
        if (u && (u.uid || u.id || u.email || u.phone)) return String(u.uid || u.id || u.email || u.phone);
      } catch {}
    }
    return 'guest_demo';
  }

  function getUserName() {
    const keys = ['gonow_user', 'currentUser', 'gonow_current_user', 'user', 'authUser'];
    for (const k of keys) {
      try {
        const u = JSON.parse(localStorage.getItem(k) || 'null');
        if (u && (u.name || u.displayName || u.email)) return String(u.name || u.displayName || u.email);
      } catch {}
    }
    return 'Khách hàng GoNow';
  }

  function getMemberMap() {
    try { return JSON.parse(localStorage.getItem('gonow_member_tiers') || '{}'); } catch { return {}; }
  }

  window.getCurrentMemberTier = function () {
    const map = getMemberMap();
    const tierId = map[getUserKey()] || 'regular';
    return TIERS[tierId] || TIERS.regular;
  };

  function getRequests() {
    try { return JSON.parse(localStorage.getItem('gonow_vip_requests') || '[]'); } catch { return []; }
  }
  function saveRequests(list) {
    localStorage.setItem('gonow_vip_requests', JSON.stringify(list));
  }

  // Hiển thị bảng chọn nâng cấp thẻ thành viên trong tab Tài khoản (#account)
  // Gắn huy hiệu logo hạng thẻ ngay cạnh tên tài khoản + mở Pop-up nâng cấp khi bấm vào
  function renderMemberSection() {
    const cur = window.getCurrentMemberTier();
    const uKey = getUserKey();
    const pendingReq = getRequests().find(r => r.userKey === uKey && r.status === 'pending');

    // Không vẽ lại khi không có gì đổi (setInterval 1,5 giây trước đây làm huy hiệu nháy/giật liên tục)
    const sig = [cur.id, uKey, pendingReq ? 1 : 0].join('|');
    const acc = document.getElementById('account');
    if (window.__gnTierSig === sig && document.getElementById('gnHeaderTierMini') && (document.getElementById('gnInlineMemberPill') || !acc || acc.hidden)) return;
    window.__gnTierSig = sig;
    const oldBox = document.getElementById('gnMemberTierBox');
    if (oldBox) oldBox.remove();

    const badgeIcon = cur.id === 'svip' ? '💎' : (cur.id === 'vip' ? '👑' : '🥉');
    const badgeLabel = cur.id === 'svip' ? 'SVIP' : (cur.id === 'vip' ? 'VIP' : 'Member');

    // Tìm tên tài khoản trong vùng #account (Tuấn Trần) hoặc trên header
    const accSec = document.getElementById('account');
    const nameEl = accSec
      ? Array.from(accSec.querySelectorAll('h1, h2, h3, .accName, .profileName, strong, div')).find(el =>
          el.children.length === 0 && el.textContent.trim().length >= 2 && el.textContent.trim().length <= 40 && !/tài khoản của tôi|đã xác minh|@/i.test(el.textContent)
        )
      : null;

    if (nameEl) {
      nameEl.style.display = 'inline-flex';
      nameEl.style.alignItems = 'center';
      nameEl.style.flexWrap = 'wrap';
      nameEl.style.gap = '8px';

      let pill = document.getElementById('gnInlineMemberPill');
      if (!pill) {
        pill = document.createElement('button');
        pill.id = 'gnInlineMemberPill';
        pill.type = 'button';
        pill.onclick = () => window.openTierSelectorModal();
        nameEl.appendChild(pill);
      }
      pill.className = `gnTierBadge ${cur.id}`;
      pill.style.cssText = 'cursor:pointer;padding:4px 11px;font-size:12px;box-shadow:0 2px 8px rgba(0,0,0,0.12);transition:transform .18s ease;';
      pill.title = 'Bấm để xem quyền lợi & nâng cấp thẻ VIP / SVIP';
      pill.innerHTML = `${badgeIcon} <span>${badgeLabel}</span>${pendingReq ? ' <span style="font-size:10px;opacity:.85;">(Chờ duyệt)</span>' : ' <span style="font-size:11px;opacity:.8;">▾</span>'}`;
    }

    // Đồng thời gắn huy hiệu nhỏ kế bên nút avatar tài khoản trên thanh Header
    const headerAccBtn = document.querySelector('header button[data-tab="account"], header .avatar, header #userBtn, header [class*="user" i]');
    if (headerAccBtn && headerAccBtn.parentElement) {
      let mini = document.getElementById('gnHeaderTierMini');
      if (!mini) {
        mini = document.createElement('button');
        mini.id = 'gnHeaderTierMini';
        mini.type = 'button';
        mini.onclick = (e) => { e.stopPropagation(); window.openTierSelectorModal(); };
        headerAccBtn.parentElement.insertBefore(mini, headerAccBtn.nextSibling);
      }
      mini.className = `gnTierBadge ${cur.id}`;
      mini.style.cssText = 'cursor:pointer;padding:4px 9px;font-size:11.5px;margin-left:6px;';
      mini.innerHTML = `${badgeIcon} ${badgeLabel}`;
    }
  }

  // Pop-up chọn gói Thường / VIP (50k) / SVIP (150k) chỉ hiện khi bấm vào huy hiệu
  window.openTierSelectorModal = function () {
    const cur = window.getCurrentMemberTier();
    const uKey = getUserKey();
    const pendingReq = getRequests().find(r => r.userKey === uKey && r.status === 'pending');

    let ov = document.getElementById('gnTierSelectOverlay');
    if (ov) ov.remove();

    ov = document.createElement('div');
    ov.id = 'gnTierSelectOverlay';
    ov.className = 'gnVipPayOverlay';
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    ov.innerHTML = `
      <div style="background:#fff;width:100%;max-width:780px;border-radius:24px;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.3);max-height:90vh;overflow-y:auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <div>
            <h3 style="margin:0;font-size:18px;font-weight:800;">💳 Thẻ thành viên GoNow</h3>
            <div style="font-size:12.5px;color:#64748b;">Nâng cấp để tự động giảm giá mọi chuyến xe & đơn đồ ăn</div>
          </div>
          <button type="button" onclick="document.getElementById('gnTierSelectOverlay').remove()" style="border:none;background:#f1f5f9;width:32px;height:32px;border-radius:50%;font-weight:800;cursor:pointer;">✕</button>
        </div>

        ${pendingReq ? `
          <div style="background:#fef3c7;border:1.5px solid #f59e0b;border-radius:12px;padding:10px 12px;margin-bottom:14px;font-size:12.5px;color:#92400e;">
            ⏳ Đang chờ duyệt gói <b>${_esc(pendingReq.tierName)}</b> • Nội dung CK: <b>${_esc(pendingReq.memo)}</b>
          </div>
        ` : ''}

        <div class="gnTierGrid">
          <div class="gnTierCard regular">
            <div>
              <div style="font-weight:800;font-size:15px;">🥉 Member Thường</div>
              <div style="font-size:19px;font-weight:800;margin:4px 0;">Miễn phí</div>
              <ul class="gnTierList" style="color:#475569;">
                <li>✓ Đặt xe & đồ ăn tiêu chuẩn</li>
                <li>✕ Không giảm giá cước & ship</li>
              </ul>
            </div>
            <button type="button" disabled style="width:100%;padding:9px;border-radius:11px;border:1px solid #cbd5e1;background:#e2e8f0;color:#475569;font-weight:700;">
              ${cur.id === 'regular' ? '✓ Đang dùng' : 'Mặc định'}
            </button>
          </div>

          <div class="gnTierCard vip">
            <div>
              <div style="font-weight:800;font-size:15px;color:#92400e;">👑 Member VIP</div>
              <div style="font-size:20px;font-weight:800;margin:4px 0;color:#b45309;">50.000đ</div>
              <ul class="gnTierList" style="color:#78350f;">
                <li>✅ <b>Giảm 10%</b> mọi chuyến xe</li>
                <li>✅ <b>Giảm 50% phí ship</b> đồ ăn</li>
                <li>✅ <b>Giảm thêm 5%</b> tiền món</li>
              </ul>
            </div>
            <button type="button" onclick="document.getElementById('gnTierSelectOverlay').remove();openMemberQrModal('vip')" ${cur.id === 'vip' || cur.id === 'svip' ? 'disabled' : ''} style="width:100%;padding:10px;border-radius:11px;border:none;background:#f59e0b;color:#fff;font-weight:800;cursor:pointer;">
              ${cur.id === 'vip' ? '✓ Đang dùng VIP' : (cur.id === 'svip' ? 'Đã vượt cấp' : 'Đăng ký VIP • 50k')}
            </button>
          </div>

          <div class="gnTierCard svip">
            <div>
              <div style="font-weight:800;font-size:15px;color:#c7d2fe;">💎 Member SVIP</div>
              <div style="font-size:20px;font-weight:800;margin:4px 0;color:#fbbf24;">150.000đ</div>
              <ul class="gnTierList" style="color:#e2e8f0;">
                <li>🌟 <b>Full quyền lợi của VIP</b></li>
                <li>💎 <b>Giảm 20%</b> mọi chuyến xe</li>
                <li>💎 <b>Freeship 0đ</b> mọi đơn hàng</li>
                <li>💎 <b>Giảm thêm 12%</b> tiền món</li>
              </ul>
            </div>
            <button type="button" onclick="document.getElementById('gnTierSelectOverlay').remove();openMemberQrModal('svip')" ${cur.id === 'svip' ? 'disabled' : ''} style="width:100%;padding:10px;border-radius:11px;border:none;background:linear-gradient(135deg,#6366f1,#4f46e5);color:#fff;font-weight:800;cursor:pointer;">
              ${cur.id === 'svip' ? '✓ Đang dùng SVIP' : 'Nâng cấp SVIP • 150k'}
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
  };
  // Mở Pop-up mã QR ngân hàng của bạn kèm nội dung chuyển khoản riêng
  window.openMemberQrModal = function (tierId) {
    const tier = TIERS[tierId];
    if (!tier) return;
    const code = Math.floor(100000 + Math.random() * 900000);
    const memo = `GONOW ${tier.id.toUpperCase()} ${code}`;
    const qrUrl = `https://img.vietqr.io/image/${MY_BANK.bankId}-${MY_BANK.accountNo}-compact2.png?amount=${tier.price}&addInfo=${encodeURIComponent(memo)}&accountName=${encodeURIComponent(MY_BANK.accountName)}`;

    let overlay = document.getElementById('gnVipQrOverlay');
    if (overlay) overlay.remove();

    overlay = document.createElement('div');
    overlay.id = 'gnVipQrOverlay';
    overlay.className = 'gnVipPayOverlay';
    overlay.innerHTML = `
      <div class="gnVipPayModal">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong style="font-size:17px;">Quét QR nâng cấp ${tier.name}</strong>
          <button type="button" id="gnCloseVipQr" style="border:none;background:#f1f5f9;width:30px;height:30px;border-radius:50%;font-weight:800;cursor:pointer;">✕</button>
        </div>
        <p style="font-size:13px;color:#64748b;margin:0 0 10px;">Chuyển khoản đúng số tiền và nội dung bên dưới để được cấp thẻ:</p>

        <img src="${qrUrl}" alt="Mã QR chuyển khoản" style="width:220px;height:220px;object-fit:contain;border-radius:16px;border:1.5px solid #e2e8f0;padding:6px;background:#fff;" />

        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:12px;margin:12px 0;text-align:left;font-size:13px;line-height:1.6;">
          <div>🏦 Ngân hàng: <b>${_esc(MY_BANK.bankId)}</b> • STK: <b>${_esc(MY_BANK.accountNo)}</b></div>
          <div>👤 Chủ TK: <b>${_esc(MY_BANK.accountName)}</b></div>
          <div>💰 Số tiền: <strong style="color:#0052cc;font-size:15px;">${_money(tier.price)}</strong></div>
          <div>📝 Nội dung bắt buộc: <code style="background:#fef3c7;color:#92400e;padding:2px 8px;border-radius:6px;font-weight:800;font-size:14px;">${_esc(memo)}</code></div>
        </div>

        <button type="button" id="gnConfirmVipPaid" style="width:100%;padding:12px;border-radius:13px;border:none;background:#0052cc;color:#fff;font-weight:800;font-size:14px;cursor:pointer;">
          ✅ Tôi đã chuyển khoản đúng nội dung
        </button>
      </div>
    `;
    document.body.appendChild(overlay);

    document.getElementById('gnCloseVipQr').onclick = () => overlay.remove();
    document.getElementById('gnConfirmVipPaid').onclick = () => {
      const reqs = getRequests();
      reqs.unshift({
        id: 'REQ-' + code,
        userKey: getUserKey(),
        userName: getUserName(),
        tierId: tier.id,
        tierName: tier.name,
        amount: tier.price,
        memo: memo,
        status: 'pending',
        createdAt: new Date().toLocaleString('vi-VN')
      });
      saveRequests(reqs);
      overlay.remove();
      renderMemberSection();
      alert(`Đã gửi yêu cầu xác nhận!\nVui lòng chờ ngân hàng xác nhận đúng nội dung "${memo}" để cấp thẻ ${tier.name}.`);
    };
  };

  // Tự động áp dụng giảm giá VIP / SVIP lên đơn hàng vừa tạo
  function applyVipDiscountToNewOrders() {
    const tier = window.getCurrentMemberTier();
    if (tier.id === 'regular') return;
    try {
      const orders = JSON.parse(localStorage.getItem('gonow_orders') || '[]');
      let changed = false;
      orders.forEach(o => {
        if (!o || o.vipApplied) return;
        o.vipApplied = tier.id;
        if (o.type === 'ride' && tier.rideOff > 0) {
          o.total = Math.round(Number(o.total || 0) * (1 - tier.rideOff));
          changed = true;
        } else if (o.type === 'food' && tier.foodOff > 0) {
          o.total = Math.max(0, Math.round(Number(o.total || 0) * (1 - tier.foodOff)));
          changed = true;
        }
      });
      if (changed) localStorage.setItem('gonow_orders', JSON.stringify(orders));
    } catch {}
  }

  renderMemberSection();
  setInterval(() => {
    renderMemberSection();
    applyVipDiscountToNewOrders();
  }, 1500);
  window.addEventListener('storage', (e) => {
    if (e.key === 'gonow_member_tiers' || e.key === 'gonow_vip_requests') renderMemberSection();
    if (e.key === 'gonow_orders') applyVipDiscountToNewOrders();
  });
})();