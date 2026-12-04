// [AI] Ẩn mục "Hôm nay ăn gì?" khỏi trang chủ.
// Tách từ app.js (dòng 6667–6703). Nạp theo đúng thứ tự trong index.html.
(function hideWhatToEatSection() {
  function removeSection() {
    // Quét tất cả thẻ có thể chứa chữ "Hôm nay ăn gì?"
    const allEls = document.querySelectorAll('h1, h2, h3, h4, h5, p, div, span, strong, b');
    allEls.forEach((el) => {
      // Chỉ lấy thẻ lá (không chứa thẻ con có cùng text) để tránh ẩn nhầm thẻ cha quá lớn
      if (el.children.length > 2) return;
      const txt = (el.textContent || '').trim().toLowerCase();
      if (txt === 'hôm nay ăn gì?' || txt === 'hôm nay ăn gì') {
        // 1. Ẩn chính tiêu đề
        el.style.setProperty('display', 'none', 'important');

        // 2. Nếu tiêu đề nằm trong một thanh header riêng (vd: .sec-head), ẩn luôn thanh header đó
        const parent = el.parentElement;
        if (parent && parent.children.length <= 2 && parent !== document.body && parent.id !== 'app') {
          parent.style.setProperty('display', 'none', 'important');
          if (parent.nextElementSibling) {
            parent.nextElementSibling.style.setProperty('display', 'none', 'important');
          }
        } else if (el.nextElementSibling) {
          // 3. Ẩn ngay khối lưới 7 thẻ danh mục nằm kế tiếp bên dưới tiêu đề
          el.nextElementSibling.style.setProperty('display', 'none', 'important');
        }
      }
    });
  }

  removeSection();
  document.addEventListener('DOMContentLoaded', removeSection);
  window.addEventListener('load', removeSection);

  // Theo dõi nếu DOM render lại sau đó
  let _t = 0;   // gom nhiều thay đổi DOM thành 1 lần quét (trước đây quét mọi div/span mỗi lần DOM đổi → giật)
  const obs = new MutationObserver(() => { if (_t) return; _t = setTimeout(() => { _t = 0; removeSection(); }, 400); });
  if (document.body) {
    obs.observe(document.body, { childList: true, subtree: true });
  }
})();