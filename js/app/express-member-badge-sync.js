// [AI] GoExpress phần 3: chèn nút lối tắt định kỳ và đồng bộ huy hiệu Member ở header/trang Tài khoản khi đổi kích thước màn hình.
// Tách từ app.js (dòng 6519–6618). Nạp theo đúng thứ tự trong index.html.
(function installGoExpressBadgeSync() {
  const { injectExpressShortcut } = window.__gnExpress;

  injectExpressShortcut();
  setInterval(injectExpressShortcut, 1200);

  (function syncResponsiveMemberAndAccountBadge() {
  function getMemberInfo() {
    // Lấy thông tin hạng hiện tại từ nút Member có sẵn trên header (nếu có)
    const headerMember = document.querySelector('header .memberPill, header #memberBtn, .top button[id*="member" i], .top a[href*="member"]');
    const label = headerMember ? headerMember.textContent.trim() : '🥉 Member';
    return {
      el: headerMember,
      text: label || '🥉 Member'
    };
  }

  function injectBottomNavMember() {
    // Tìm thanh điều hướng ngang bên dưới (Trang chủ | Đặt xe | Hoạt động | Tài khoản)
    const bottomNav = document.querySelector('.bottomNav, .mobileNav, nav.tabbar, .mNav');
    if (!bottomNav || document.getElementById('gnMobileMemberTab')) return;

    const sampleItem = bottomNav.querySelector('a, button');
    if (!sampleItem) return;

    const { el: headerMember, text } = getMemberInfo();
    const mItem = sampleItem.cloneNode(true);
    mItem.id = 'gnMobileMemberTab';
    mItem.classList.remove('active', 'is-active');
    if (mItem.tagName === 'A') mItem.setAttribute('href', '#member');

    // Cập nhật icon huy chương & chữ Member
    const svg = mItem.querySelector('svg');
    if (svg) {
      svg.outerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="6"/><path d="M8.5 8.5L7 3h10l-1.5 5.5"/><path d="M12 11v6"/></svg>`;
    }
    const textNode = Array.from(mItem.querySelectorAll('span, div')).pop();
    if (textNode) {
      textNode.textContent = text.replace(/^[^\wÀ-ỹ]+/, '').trim() || 'Member';
    } else {
      mItem.textContent = 'Member';
    }

    mItem.onclick = (e) => {
      e.preventDefault();
      if (headerMember) {
        headerMember.click();
      } else if (typeof openMemberModal === 'function') {
        openMemberModal();
      } else {
        location.hash = '#member';
      }
    };

    // Chèn vào trước tab "Tài khoản" (tab cuối cùng)
    const tabs = bottomNav.children;
    if (tabs.length >= 2) {
      bottomNav.insertBefore(mItem, tabs[tabs.length - 1]);
    } else {
      bottomNav.appendChild(mItem);
    }
  }

  function injectAccountNameBadge() {
    // Tìm tiêu đề tên user trong trang "Tài khoản của tôi" (ví dụ: tuantran)
    const accHeading = document.querySelector('#accountView h2, #accountView h3, .accountCard h2, .accountCard h3, .profileName');
    if (!accHeading || accHeading.querySelector('.accMemberBadge')) return;

    const { el: headerMember, text } = getMemberInfo();
    accHeading.classList.add('accNameRow');

    const badge = document.createElement('button');
    badge.type = 'button';
    badge.className = 'accMemberBadge';
    badge.title = 'Xem quyền lợi hạng thành viên';
    badge.innerHTML = `<span>${text}</span>`;
    badge.onclick = (e) => {
      e.preventDefault();
      if (headerMember) {
        headerMember.click();
      } else if (typeof openMemberModal === 'function') {
        openMemberModal();
      }
    };

    accHeading.appendChild(badge);
  }

  // Chạy khi load trang & tự động theo dõi khi người dùng bấm chuyển sang tab Tài khoản
  const runAll = () => {
    injectBottomNavMember();
    injectAccountNameBadge();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAll);
  } else {
    runAll();
  }

  let _bt = 0;
  const observer = new MutationObserver(() => { if (_bt) return; _bt = setTimeout(() => { _bt = 0; runAll(); }, 300); });
  observer.observe(document.body, { childList: true, subtree: true });
})();
})();