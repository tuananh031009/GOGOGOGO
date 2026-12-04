// [AI] Trang "Món yêu thích" làm lại: danh sách món đã tim, bỏ tim, thêm vào giỏ ngay, trạng thái trống rõ ràng.
// Mở từ ô nhanh "Yêu thích" ở trang chủ và nút ♡ trong Food Hub. Nạp CUỐI index.html.
(function favoritesPage() {
  if (document.getElementById('gnFavCss')) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => Number(n || 0).toLocaleString('vi-VN') + 'đ';

  const st = document.createElement('style'); st.id = 'gnFavCss';
  st.textContent = `
    #gnFavPage{position:fixed;inset:0;z-index:10040;background:#f8fafc;display:flex;flex-direction:column;opacity:0;transition:opacity .22s ease}
    #gnFavPage.on{opacity:1}
    #gnFavPage[hidden]{display:none}
    .gnFavTop{display:flex;align-items:center;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 14px 12px;background:#fff;border-bottom:1px solid #e2e8f0}
    .gnFavBack{width:38px;height:38px;border-radius:50%;border:0;background:#f1f5f9;font-size:18px;cursor:pointer}
    .gnFavTop h2{margin:0;font-size:19px;font-weight:800;flex:1}
    .gnFavTop small{color:#64748b;font-weight:600}
    .gnFavBody{flex:1;overflow-y:auto;padding:14px 14px calc(24px + env(safe-area-inset-bottom,0px));max-width:980px;width:100%;margin:0 auto}
    .gnFavGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
    .gnFavCard{background:#fff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
    .gnFavPic{position:relative;aspect-ratio:16/11;background:#f8fafc;display:grid;place-items:center;font-size:44px;cursor:pointer}
    .gnFavPic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .gnFavHeart{position:absolute;top:8px;right:8px;width:34px;height:34px;border-radius:50%;border:0;background:#fff;color:#dc2626;font-size:18px;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.18)}
    .gnFavInfo{padding:12px;display:flex;flex-direction:column;gap:4px;flex:1}
    .gnFavInfo b{font-size:15px}
    .gnFavInfo small{color:#64748b}
    .gnFavFoot{margin-top:auto;padding-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px}
    .gnFavPrice{font-weight:800;color:#0052cc}
    .gnFavAdd{border:0;background:#0052cc;color:#fff;font-weight:700;border-radius:10px;padding:8px 12px;cursor:pointer}
    .gnFavEmpty{text-align:center;padding:70px 20px;color:#475569}
    .gnFavEmpty .big{font-size:56px}
    .gnFavEmpty h3{margin:10px 0 6px;font-size:18px;color:#0f172a}
    .gnFavEmpty button{margin-top:14px;border:0;background:#0052cc;color:#fff;font-weight:800;border-radius:12px;padding:11px 20px;cursor:pointer}
  `;
  document.head.appendChild(st);

  let page = null;
  function list() { return (typeof favs !== 'undefined' ? favs : []).map(id => foodById(id)).filter(Boolean); }

  function render() {
    if (!page) return;
    const items = list(), keep = page.querySelector('.gnFavBody')?.scrollTop || 0;
    page.innerHTML = `
      <div class="gnFavTop">
        <button type="button" class="gnFavBack" data-fav-close aria-label="Quay lại">←</button>
        <h2>Món yêu thích <small>(${items.length})</small></h2>
      </div>
      <div class="gnFavBody">
        ${items.length ? `<div class="gnFavGrid">${items.map(f => `
          <article class="gnFavCard">
            <div class="gnFavPic" data-fav-detail="${f.id}">
              <img src="${esc(imgOf('food', f))}" alt="${esc(f.name)}" loading="lazy" onerror="this.remove()">
              <span aria-hidden="true">${catIcon(f.cat)}</span>
              <button type="button" class="gnFavHeart" data-fav-del="${f.id}" aria-label="Bỏ yêu thích ${esc(f.name)}">♥</button>
            </div>
            <div class="gnFavInfo">
              <b>${esc(f.name)}</b>
              <small>${esc(f.cat)} • ★ ${f.rating}</small>
              <div class="gnFavFoot"><span class="gnFavPrice">${money(f.price)}</span>
                <button type="button" class="gnFavAdd" data-fav-add="${f.id}">+ Thêm vào giỏ</button></div>
            </div>
          </article>`).join('')}</div>`
        : `<div class="gnFavEmpty"><div class="big">💙</div><h3>Chưa có món yêu thích</h3><p>Bấm ♡ trên món bạn thích để lưu lại và đặt nhanh lần sau.</p><button type="button" data-fav-close>Khám phá món ngon</button></div>`}
      </div>`;
    const b = page.querySelector('.gnFavBody'); if (b) b.scrollTop = keep;
  }

  function open() {
    if (!page) {
      page = document.createElement('div'); page.id = 'gnFavPage'; page.hidden = true;
      page.addEventListener('click', e => {
        const t = e.target;
        if (t.closest('[data-fav-close]')) return close();
        const del = t.closest('[data-fav-del]');
        if (del) { e.stopPropagation(); toggleFav(Number(del.dataset.favDel)); return render(); }
        const add = t.closest('[data-fav-add]');
        if (add) { e.stopPropagation(); lastActEl = null; return addCart(Number(add.dataset.favAdd), 0, 1); }
        const d = t.closest('[data-fav-detail]');
        if (d) { close(); return actions.detail(Number(d.dataset.favDetail)); }
      });
      document.body.appendChild(page);
    }
    render(); page.hidden = false;
    requestAnimationFrame(() => page.classList.add('on'));
    document.body.classList.add('noScroll');
  }
  function close() {
    if (!page) return;
    page.classList.remove('on'); document.body.classList.remove('noScroll');
    setTimeout(() => { if (!page.classList.contains('on')) page.hidden = true; }, 230);
    if (typeof showTab === 'function') { showTab('food'); }
  }
  window.openFavoritesPage = open;

  actions.favOnly = open;   // ô nhanh "Yêu thích"
  document.addEventListener('click', e => {   // nút ♡ trong Food Hub
    if (e.target.closest('[data-gfh-fav]')) { e.preventDefault(); e.stopPropagation(); open(); }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && page && !page.hidden) close(); });
})();