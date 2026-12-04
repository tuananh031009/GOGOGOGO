// [AI] Xóa thanh trắng thừa ở cuối trang (kèm hàm findHeaderMemberBtn, hiện chưa nơi nào gọi).
// Tách từ app.js (dòng 6621–6666). Nạp theo đúng thứ tự trong index.html.
function findHeaderMemberBtn() {
  // Tìm mọi phần tử nằm ở thanh header phía trên (cách mép trên < 80px)
  const candidates = Array.from(document.querySelectorAll('header *, .top *'))
    .filter(el => {
      const txt = el.textContent.trim();
      if (!/^(🥉|🥈|🥇|💎|🏅)?\s*(Member|Silver|Gold|Platinum|Diamond)$/i.test(txt)) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.top < 80;
    });

  if (!candidates.length) return null;
  // Lấy thẻ bọc ngoài cùng của nút viên thuốc trắng (button/a/div có bo góc)
  const target = candidates[0];
  return target.closest('button, a, [role="button"]') || target;
}
(function fixBottomWhiteSpace() {
  const style = document.createElement('style');
  style.id = 'fix-bottom-whitespace';
  style.textContent = `
    html, body {
      min-height: auto !important;
      height: auto !important;
      padding-bottom: 76px !important; /* Chỉ chừa đúng bằng chiều cao thanh bottom nav */
      margin-bottom: 0 !important;
    }

    main, #app, .app-wrap, .page-wrap, .home-wrap, #homeView, .container {
      min-height: unset !important;
      padding-bottom: 16px !important;
      margin-bottom: 0 !important;
    }

    /* Thu gọn khoảng cách dưới cùng của khối FAQ / Footer */
    .faq, .faq-wrap, .faq-section, footer, .footer {
      margin-bottom: 0 !important;
      padding-bottom: 12px !important;
    }

    /* Ẩn hoàn toàn các spacer/padding ảo tạo khoảng trắng thừa */
    .bottom-spacer, .nav-spacer, [style*="height: 200px"], [style*="height: 250px"], [style*="height: 300px"] {
      display: none !important;
      height: 0 !important;
    }
  `;
  document.head.appendChild(style);
})();
