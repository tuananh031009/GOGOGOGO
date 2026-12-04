/* ================= BỘ THƯƠNG HIỆU NỔI TIẾNG DÙNG CHUNG (TRANG CHỦ + FOOD HUB) ================= */
/* ================= TỰ ĐỘNG THAY THẾ ẢNH LỖI 404 (XE + MÓN ĂN + DANH MỤC) ================= */
(function autoFallbackBrokenImages() {
  const VEHICLE_SVG = {
    bike: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#ebf3ff"/><text x="32" y="42" font-size="32" text-anchor="middle">🛵</text></svg>'),
    car4: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#ebf3ff"/><text x="32" y="42" font-size="32" text-anchor="middle">🚗</text></svg>'),
    car7: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#f1f5f9"/><text x="32" y="42" font-size="32" text-anchor="middle">🚐</text></svg>')
  };

  const FOOD_FALLBACK = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80';

  // Bắt toàn bộ sự kiện lỗi tải ảnh trên trang (capture = true) — bỏ qua tile bản đồ & ảnh đã tự xử lý onerror
  window.addEventListener('error', function (e) {
    const img = e.target;
    if (!img || img.tagName !== 'IMG' || img.dataset.fallbackDone) return;
    const rawSrc = img.getAttribute('src') || '';
    if (
      img.classList.contains('leaflet-tile') ||
      img.hasAttribute('onerror') ||
      img.dataset.noFallback === '1' ||
      /tile\.openstreetmap\.org|basemaps\.cartocdn\.com|\/\d+\/\d+\/\d+/i.test(rawSrc) ||
      img.closest('.leaflet-container, .leaflet-pane, .addrMap, .addrMapWrap, #map, #trackMap, #gexLeafletMap, #gfPinMapHost, #gfQuoteMapHost, .grbMapArea, .dbArt, .emptyArt, .avatar')
    ) {
      return;
    }
    img.dataset.fallbackDone = '1';

    const src = rawSrc.toLowerCase();
    if (src.includes('bike')) img.src = VEHICLE_SVG.bike;
    else if (src.includes('car7')) img.src = VEHICLE_SVG.car7;
    else if (src.includes('car4')) img.src = VEHICLE_SVG.car4;
    else img.src = FOOD_FALLBACK;
  }, true);
})();
window.GN_FAMOUS_BRANDS = [
  {
    id: 1,
    name: 'Jollibee - Gà Giòn Vui Vẻ',
    branch: '- EC Lê Văn Khương',
    cat: 'Món Philippines · Gà rán',
    cats: ['Pizza & Burger', 'Ăn vặt'],
    rating: '4.8',
    reviews: '3K+',
    priceTier: '$',
    priceDim: '$$$',
    shipFee: 0,
    oldShipFee: 10000,
    eta: '25 phút',
    famous: true,
    ad: false,
    exclusive: true,
    area: 'Quận 1',
    bg: '#E31837',
    cover: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=800&q=80',
    svg: `<svg viewBox="0 0 120 120" width="84" height="84">
      <circle cx="60" cy="60" r="54" fill="#fff"/>
      <circle cx="60" cy="54" r="30" fill="#E31837"/>
      <path d="M36 46c6-16 42-16 48 0" fill="#FFC72C"/>
      <circle cx="50" cy="54" r="4" fill="#fff"/><circle cx="70" cy="54" r="4" fill="#fff"/>
      <path d="M51 64q9 8 18 0" stroke="#FFC72C" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <text x="60" y="99" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="16" fill="#E31837">Jollibee</text>
    </svg>`,
    vouchers: [
      { title: 'Giảm 25.000đ', sub: 'Đơn hàng từ 25.000đ' },
      { title: 'Ưu đãi đến 10%', sub: 'Đặt đơn nhóm' }
    ],
    dishes: [
      { id: 101, name: '2 Gà Giòn Vui Vẻ + 2 Mỳ Ý Jolly + 1 Khoai Tây', price: 145000, oldPrice: 180000, promo: 'Giảm 35.000đ', menuGroup: 'Ưu đãi hôm nay', desc: '2 Gà Giòn Vui Vẻ + 2 Mỳ Ý Jolly vừa + 1 Khoai Tây Chiên vừa + 2 Nước Ngọt.', img: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80' },
      { id: 102, name: '3 Gà Giòn Vui Vẻ + 1 Mỳ Ý Jolly', price: 145000, oldPrice: 178000, promo: 'Giảm 33.000đ', menuGroup: 'Dành cho bạn', desc: 'Combo 3 miếng gà giòn rụm kèm 1 phần mỳ ý sốt bò bằm.', img: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=500&q=80' },
      { id: 103, name: '1 Burger Gà Giòn + Khoai Tây Chiên', price: 49000, oldPrice: 60000, promo: 'Giảm 11.000đ', menuGroup: 'Món Mới', desc: 'Burger gà phi lê chiên giòn kẹp xà lách tươi và sốt béo ngậy.', img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80' }
    ]
  },
  {
    id: 2,
    name: 'KFC - Gà Rán Kentucky',
    branch: '- Nguyễn Trãi, Quận 1',
    cat: 'Gà rán · Thức ăn nhanh',
    cats: ['Pizza & Burger', 'Ăn vặt'],
    rating: '4.7',
    reviews: '5K+',
    priceTier: '$$',
    priceDim: '$$',
    shipFee: 0,
    oldShipFee: 12000,
    eta: '22 phút',
    famous: true,
    ad: true,
    exclusive: false,
    area: 'Quận 1',
    bg: '#F40027',
    cover: 'https://images.unsplash.com/photo-1513639776629-7b61b0ac49cb?w=800&q=80',
    svg: `<svg viewBox="0 0 120 120" width="84" height="84">
      <rect x="10" y="10" width="100" height="100" rx="22" fill="#fff"/>
      <rect x="24" y="14" width="14" height="92" fill="#F40027"/>
      <rect x="53" y="14" width="14" height="92" fill="#F40027"/>
      <rect x="82" y="14" width="14" height="92" fill="#F40027"/>
      <rect x="18" y="42" width="84" height="36" rx="8" fill="#111"/>
      <text x="60" y="67" text-anchor="middle" font-family="Arial Black,sans-serif" font-weight="900" font-size="25" fill="#fff" letter-spacing="1">KFC</text>
    </svg>`,
    vouchers: [
      { title: 'Giảm 30.000đ', sub: 'Đơn từ 120.000đ' },
      { title: 'Freeship 15K', sub: 'Mọi đơn hàng' }
    ],
    dishes: [
      { id: 201, name: 'Combo Gà Rán 2 Miếng + Pepsi', price: 89000, oldPrice: 112000, promo: 'Giảm 23.000đ', menuGroup: 'Ưu đãi hôm nay', desc: '2 miếng gà rán giòn cay chuẩn vị Kentucky kèm 1 ly Pepsi mát lạnh.', img: 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=500&q=80' },
      { id: 202, name: 'Burger Zinger Gà Giòn Cay', price: 58000, oldPrice: 0, promo: '', menuGroup: 'Dành cho bạn', desc: 'Phi lê ức gà giòn cay nguyên miếng cùng xà lách và sốt mayonnaise.', img: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=500&q=80' },
      { id: 203, name: 'Gà Viên Popcorn Vừa + Khoai Tây', price: 45000, oldPrice: 55000, promo: 'Giảm 10.000đ', menuGroup: 'Món Ăn Nhẹ', desc: 'Gà viên chiên giòn rụm ăn kèm khoai tây chiên vàng ươm.', img: 'https://images.unsplash.com/photo-1562967914-608f82629710?w=500&q=80' }
    ]
  },
  {
    id: 3,
    name: 'Highlands Coffee',
    branch: '- Vincom Đồng Khởi',
    cat: 'Cà phê · Trà trái cây',
    cats: ['Đồ uống', 'Tráng miệng'],
    rating: '4.8',
    reviews: '4K+',
    priceTier: '$$',
    priceDim: '$$',
    shipFee: 0,
    oldShipFee: 10000,
    eta: '18 phút',
    famous: true,
    ad: false,
    exclusive: true,
    area: 'Quận 1',
    bg: '#B22830',
    cover: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&q=80',
    svg: `<svg viewBox="0 0 120 120" width="84" height="84">
      <ellipse cx="60" cy="60" rx="54" ry="42" fill="#fff" stroke="#B22830" stroke-width="5"/>
      <path d="M32 62c12-16 44-16 56 0" stroke="#5C3A21" stroke-width="4" fill="none"/>
      <path d="M40 70c10-10 30-10 40 0" stroke="#007A3B" stroke-width="4" fill="none"/>
      <text x="60" y="54" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="13" fill="#B22830">HIGHLANDS</text>
      <text x="60" y="86" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="10" fill="#5C3A21" letter-spacing="1.5">COFFEE</text>
    </svg>`,
    vouchers: [
      { title: 'Mua 2 Tặng 1', sub: 'Dòng Trà & Freeze' },
      { title: 'Giảm 20.000đ', sub: 'Đơn từ 80.000đ' }
    ],
    dishes: [
      { id: 301, name: 'Trà Sen Vàng (Củ Năng) Size M', price: 45000, oldPrice: 55000, promo: 'Giảm 10.000đ', menuGroup: 'Ưu đãi hôm nay', desc: 'Trà ô long thanh mát kết hợp hạt sen bùi bùi, củ năng giòn và lớp kem phô mai.', img: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80' },
      { id: 302, name: 'Freeze Trà Xanh Thạch Giòn', price: 55000, oldPrice: 0, promo: '', menuGroup: 'Dành cho bạn', desc: 'Đá xay matcha đậm vị trà xanh Thái Nguyên kèm thạch trà xanh và kem tươi.', img: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=500&q=80' },
      { id: 303, name: 'Phin Sữa Đá Truyền Thống', price: 39000, oldPrice: 45000, promo: 'Giảm 6.000đ', menuGroup: 'Cà Phê Phin', desc: 'Cà phê phin đậm đà hòa quyện sữa đặc ngọt béo chuẩn gu Việt.', img: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500&q=80' }
    ]
  },
  {
    id: 4,
    name: 'Phúc Long Coffee & Tea',
    branch: '- Ngô Đức Kế, Quận 1',
    cat: 'Trà sữa · Trà đậm vị',
    cats: ['Đồ uống', 'Tráng miệng'],
    rating: '4.9',
    reviews: '6K+',
    priceTier: '$$',
    priceDim: '$$',
    shipFee: 0,
    oldShipFee: 10000,
    eta: '20 phút',
    famous: true,
    ad: true,
    exclusive: false,
    area: 'Quận 1',
    bg: '#00703C',
    cover: 'https://images.unsplash.com/photo-1558857563-b371033873b8?w=800&q=80',
    svg: `<svg viewBox="0 0 120 120" width="84" height="84">
      <circle cx="60" cy="60" r="52" fill="#fff" stroke="#00703C" stroke-width="5"/>
      <path d="M60 26c-12 10-16 22-8 32 8-10 12-22 8-32z" fill="#00703C"/>
      <path d="M60 32c12 8 16 18 8 26-8-8-12-18-8-26z" fill="#00A859"/>
      <text x="60" y="76" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="13" fill="#00703C">PHÚC LONG</text>
      <text x="60" y="90" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="8.5" fill="#00703C">COFFEE &amp; TEA</text>
    </svg>`,
    vouchers: [
      { title: 'Giảm 25.000đ', sub: 'Đơn từ 90.000đ' },
      { title: 'Freeship 0đ', sub: 'Bán kính 3km' }
    ],
    dishes: [
      { id: 401, name: 'Trà Sữa Phúc Long Đậm Vị', price: 50000, oldPrice: 60000, promo: 'Giảm 10.000đ', menuGroup: 'Ưu đãi hôm nay', desc: 'Hồng trà ủ lạnh đậm hương thơm nồng hòa cùng sữa béo mịn.', img: 'https://images.unsplash.com/photo-1558857563-b371033873b8?w=500&q=80' },
      { id: 402, name: 'Trà Đào Cam Sả Phúc Long', price: 55000, oldPrice: 0, promo: '', menuGroup: 'Dành cho bạn', desc: 'Trà đen thanh mát kết hợp miếng đào giòn ngọt và hương sả tươi.', img: 'https://images.unsplash.com/photo-1499638673689-79a0b5115d87?w=500&q=80' },
      { id: 403, name: 'Trà Vải Lài Thanh Mát', price: 52000, oldPrice: 0, promo: '', menuGroup: 'Trà Trái Cây', desc: 'Trà lài thơm dịu kết hợp trái vải ngâm mọng nước.', img: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=500&q=80' }
    ]
  },
  {
    id: 5,
    name: 'Lotteria - Burger & Gà Rán',
    branch: '- Lê Lợi, Quận 1',
    cat: 'Burger · Gà sốt đậu',
    cats: ['Pizza & Burger', 'Ăn vặt'],
    rating: '4.6',
    reviews: '2K+',
    priceTier: '$',
    priceDim: '$$$',
    shipFee: 0,
    oldShipFee: 10000,
    eta: '24 phút',
    famous: true,
    ad: false,
    exclusive: false,
    area: 'Quận 1',
    bg: '#D6001C',
    cover: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=800&q=80',
    svg: `<svg viewBox="0 0 120 120" width="84" height="84">
      <circle cx="60" cy="60" r="52" fill="#FFD100" stroke="#fff" stroke-width="4"/>
      <circle cx="60" cy="60" r="40" fill="#D6001C"/>
      <text x="60" y="66" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="17" fill="#fff">LOTTERIA</text>
    </svg>`,
    vouchers: [
      { title: 'Giảm 20.000đ', sub: 'Combo Burger' },
      { title: 'Freeship 10K', sub: 'Đơn từ 50K' }
    ],
    dishes: [
      { id: 501, name: 'Gà Sốt H&S (2 Miếng) + Khoai Tây', price: 85000, oldPrice: 105000, promo: 'Giảm 20.000đ', menuGroup: 'Ưu đãi hôm nay', desc: 'Gà rán phủ sốt cay ngọt H&S trứ danh của Lotteria kèm khoai tây lắc.', img: 'https://images.unsplash.com/photo-1562967914-608f82629710?w=500&q=80' },
      { id: 502, name: 'Burger Bulgogi Bò Nướng', price: 48000, oldPrice: 0, promo: '', menuGroup: 'Dành cho bạn', desc: 'Bánh burger nhân thịt bò nướng sốt Bulgogi đậm vị Hàn Quốc.', img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80' }
    ]
  },
  {
    id: 6,
    name: 'Pizza Hut Vietnam',
    branch: '- Đồng Khởi, Quận 1',
    cat: 'Pizza · Mỳ Ý đút lò',
    cats: ['Pizza & Burger'],
    rating: '4.8',
    reviews: '2K+',
    priceTier: '$$$',
    priceDim: '$',
    shipFee: 0,
    oldShipFee: 15000,
    eta: '30 phút',
    famous: true,
    ad: true,
    exclusive: true,
    area: 'Quận 1',
    bg: '#EE3124',
    cover: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&q=80',
    svg: `<svg viewBox="0 0 120 120" width="84" height="84">
      <circle cx="60" cy="60" r="52" fill="#fff"/>
      <path d="M26 52L60 28l34 24-12 6H38z" fill="#EE3124"/>
      <text x="60" y="78" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="17" fill="#111">Pizza</text>
      <text x="60" y="96" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="17" fill="#EE3124">Hut</text>
    </svg>`,
    vouchers: [
      { title: 'Giảm 50.000đ', sub: 'Pizza Cỡ Vừa & Lớn' },
      { title: 'Freeship 0đ', sub: 'Mọi đơn Pizza' }
    ],
    dishes: [
      { id: 601, name: 'Pizza Hải Sản Xốt Pesto (Cỡ Vừa)', price: 169000, oldPrice: 219000, promo: 'Giảm 50.000đ', menuGroup: 'Ưu đãi hôm nay', desc: 'Tôm, mực tươi ngon trên nền xốt Pesto xanh thơm lừng và phô mai Mozzarella.', img: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&q=80' },
      { id: 602, name: 'Pizza Pepperoni Xúc Xích Ý', price: 139000, oldPrice: 0, promo: '', menuGroup: 'Dành cho bạn', desc: 'Xúc xích Pepperoni nướng giòn cạnh phủ đầy phô mai kéo sợi.', img: 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=500&q=80' }
    ]
  },
  {
    id: 7,
    name: 'Starbucks Coffee',
    branch: '- New World, Quận 1',
    cat: 'Cà phê Ý · Frappuccino',
    cats: ['Đồ uống', 'Tráng miệng'],
    rating: '4.9',
    reviews: '3K+',
    priceTier: '$$$',
    priceDim: '$',
    shipFee: 10000,
    oldShipFee: 18000,
    eta: '22 phút',
    famous: true,
    ad: false,
    exclusive: false,
    area: 'Quận 1',
    bg: '#006241',
    cover: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80',
    svg: `<svg viewBox="0 0 120 120" width="84" height="84">
      <circle cx="60" cy="60" r="52" fill="#006241" stroke="#fff" stroke-width="4"/>
      <circle cx="60" cy="60" r="36" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 3"/>
      <polygon points="60,28 64,40 76,40 66,47 70,59 60,52 50,59 54,47 44,40 56,40" fill="#fff"/>
      <text x="60" y="80" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="11.5" fill="#fff" letter-spacing="0.8">STARBUCKS</text>
    </svg>`,
    vouchers: [
      { title: 'Giảm 25.000đ', sub: 'Đơn từ 110.000đ' }
    ],
    dishes: [
      { id: 701, name: 'Caramel Macchiato Đá (Grande)', price: 85000, oldPrice: 95000, promo: 'Giảm 10.000đ', menuGroup: 'Ưu đãi hôm nay', desc: 'Espresso đậm đà hòa sữa tươi đánh mịn cùng sốt caramel ngọt ngào.', img: 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=500&q=80' },
      { id: 702, name: 'Green Tea Cream Frappuccino', price: 90000, oldPrice: 0, promo: '', menuGroup: 'Dành cho bạn', desc: 'Bột trà xanh Nhật Bản xay mịn cùng sữa tươi và lớp kem whipping.', img: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=500&q=80' }
    ]
  },
  {
    id: 8,
    name: "McDonald's",
    branch: '- Bến Thành, Quận 1',
    cat: 'Burger Bò · Khoai Tây Chiên',
    cats: ['Pizza & Burger', 'Ăn vặt'],
    rating: '4.7',
    reviews: '4K+',
    priceTier: '$$',
    priceDim: '$$',
    shipFee: 0,
    oldShipFee: 10000,
    eta: '20 phút',
    famous: true,
    ad: false,
    exclusive: false,
    area: 'Quận 1',
    bg: '#DA291C',
    cover: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=800&q=80',
    svg: `<svg viewBox="0 0 120 120" width="84" height="84">
      <rect x="10" y="10" width="100" height="100" rx="22" fill="#DA291C" stroke="#fff" stroke-width="4"/>
      <path d="M32 86V48c0-14 14-14 14 0v32M60 80V48c0-14 14-14 14 0v38" stroke="#FFC72C" stroke-width="9" fill="none" stroke-linecap="round"/>
    </svg>`,
    vouchers: [
      { title: 'Giảm 25.000đ', sub: 'Combo Big Mac' }
    ],
    dishes: [
      { id: 801, name: 'Combo Burger Big Mac + Khoai + Coke', price: 99000, oldPrice: 125000, promo: 'Giảm 26.000đ', menuGroup: 'Ưu đãi hôm nay', desc: '2 lớp bò nướng lửa hồng, phô mai Cheddar, xà lách và sốt Big Mac đặc biệt.', img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80' },
      { id: 802, name: 'Gà Rán McCrispy (2 Miếng)', price: 76000, oldPrice: 0, promo: '', menuGroup: 'Dành cho bạn', desc: 'Gà rán giòn tan mọng nước bên trong.', img: 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=500&q=80' }
    ]
  },
  {
    id: 9,
    name: 'Mixue Ice Cream & Tea',
    branch: '- Trần Hưng Đạo, Quận 1',
    cat: 'Kem tươi · Trà sữa giá rẻ',
    cats: ['Đồ uống', 'Tráng miệng'],
    rating: '4.8',
    reviews: '5K+',
    priceTier: '$',
    priceDim: '$$$',
    shipFee: 0,
    oldShipFee: 10000,
    eta: '15 phút',
    famous: true,
    ad: false,
    exclusive: false,
    area: 'Quận 1',
    bg: '#E60012',
    cover: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=800&q=80',
    svg: `<svg viewBox="0 0 120 120" width="84" height="84">
      <circle cx="60" cy="60" r="52" fill="#fff"/>
      <circle cx="60" cy="48" r="22" fill="#fff" stroke="#E60012" stroke-width="4"/>
      <polygon points="46,28 60,14 74,28" fill="#E60012"/>
      <circle cx="53" cy="46" r="3" fill="#111"/><circle cx="67" cy="46" r="3" fill="#111"/>
      <polygon points="60,49 56,54 64,54" fill="#FF8C00"/>
      <text x="60" y="92" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="18" fill="#E60012">MIXUE</text>
    </svg>`,
    vouchers: [
      { title: 'Freeship 0đ', sub: 'Đơn từ 40.000đ' }
    ],
    dishes: [
      { id: 901, name: 'Trà Sữa Trân Châu Đường Đen (L)', price: 25000, oldPrice: 30000, promo: 'Giảm 5.000đ', menuGroup: 'Ưu đãi hôm nay', desc: 'Trà sữa thơm béo cùng trân châu đường đen dẻo mềm.', img: 'https://images.unsplash.com/photo-1558857563-b371033873b8?w=500&q=80' },
      { id: 902, name: 'Hồng Trà Kem Tươi Mixue', price: 25000, oldPrice: 0, promo: '', menuGroup: 'Dành cho bạn', desc: 'Hồng trà thanh mát phủ lớp kem sữa tươi vani mát lạnh.', img: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500&q=80' }
    ]
  },
  {
    id: 10,
    name: 'KOI Thé Vietnam',
    branch: '- Hồ Tùng Mậu, Quận 1',
    cat: 'Trà sữa · Trân châu Hoàng Kim',
    cats: ['Đồ uống'],
    rating: '4.9',
    reviews: '3K+',
    priceTier: '$$',
    priceDim: '$$',
    shipFee: 0,
    oldShipFee: 12000,
    eta: '21 phút',
    famous: true,
    ad: false,
    exclusive: false,
    area: 'Quận 1',
    bg: '#C69C6D',
    cover: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=800&q=80',
    svg: `<svg viewBox="0 0 120 120" width="84" height="84">
      <circle cx="60" cy="60" r="52" fill="#fff" stroke="#8C6239" stroke-width="4"/>
      <text x="60" y="58" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="26" fill="#603813">KOI</text>
      <text x="60" y="82" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="18" fill="#C69C6D">Thé</text>
    </svg>`,
    vouchers: [
      { title: 'Giảm 20.000đ', sub: 'Đơn từ 85.000đ' }
    ],
    dishes: [
      { id: 1001, name: 'Trà Sữa Trân Châu Hoàng Kim (M)', price: 58000, oldPrice: 68000, promo: 'Giảm 10.000đ', menuGroup: 'Ưu đãi hôm nay', desc: 'Hồng trà sữa chuẩn Đài Loan cùng trân châu Hoàng Kim dai giòn mật ong.', img: 'https://images.unsplash.com/photo-1558857563-b371033873b8?w=500&q=80' },
      { id: 1002, name: 'Lục Trà Mật Ong Macchiato', price: 62000, oldPrice: 0, promo: '', menuGroup: 'Dành cho bạn', desc: 'Lục trà lài thanh khiết phủ lớp kem Macchiato sánh mịn.', img: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=500&q=80' }
    ]
  }
];

/* ================= GONOW FOOD HUB – DÙNG CHUNG GIỎ HÀNG GỐC TRANG CHỦ ================= */
(function initGoNowFoodHub() {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = n => Number(n || 0).toLocaleString('vi-VN');

  // Ép ngăn kéo giỏ hàng gốc (#drawerWrap), modal (#modal), xác nhận (#confirmWrap), đăng nhập (#auth) nổi cao hơn #gnFoodHub
  if (!document.getElementById('gnFoodHubZFix')) {
    const zStyle = document.createElement('style');
    zStyle.id = 'gnFoodHubZFix';
    zStyle.textContent = `
      #drawerWrap { z-index: 10050 !important; }
      #modal { z-index: 10060 !important; }
      #confirmWrap { z-index: 10070 !important; }
      #auth { z-index: 10080 !important; }
      #toast { z-index: 10090 !important; }
      .gfhStoreLogoOverlay {
        position: absolute; top: 8px; left: 8px; z-index: 4;
        width: 40px; height: 40px; border-radius: 12px;
        background: #fff; padding: 3px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.22);
        display: flex; align-items: center; justify-content: center;
      }
      .gfhStoreLogoOverlay svg { width: 100%; height: 100%; }
      .gfhSdLogo svg { width: 100%; height: 100%; display: block; }
    `;
    document.head.appendChild(zStyle);
  }

  const state = {
    open: false,
    subView: 'home',       // 'home' | 'delivery'
    navTab: 'explore',     // explore | nearby | promo
    query: '',
    filter: 'all',

    // Màn hình 3: Chi tiết cửa hàng
    activeStoreId: null,
    storeCat: 'all',
    storeSearch: '',
    storeVegOnly: false,

    // Màn hình 4: Chi tiết tùy chọn từng món ăn
    activeDish: null,
    selectedAddons: {},
    selectedChoices: {},
    dishQty: 1,
    dishNote: '',

    // Animation thêm giỏ hàng thành công
    addedSuccessInfo: null
  };

  /* ---------------- ĐỒNG BỘ HOÀN TOÀN VỚI GIỎ HÀNG CHÍNH CỦA TRANG CHỦ ---------------- */
  function readMainCartArray() {
    try { if (typeof cart !== 'undefined' && Array.isArray(cart)) return cart; } catch {}
    try { if (Array.isArray(window.cart)) return window.cart; } catch {}
    try {
      const parsed = JSON.parse(localStorage.getItem('gonow_cart') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function getCartTotalCount() {
    return readMainCartArray().reduce((sum, it) => sum + Math.max(1, Number(it.qty || 1)), 0);
  }

  function syncCartBadges() {
    const total = getCartTotalCount();
    const mainBadge = document.getElementById('badge');
    if (mainBadge) mainBadge.textContent = String(total);

    const hubBadge = document.getElementById('gfhCartCount');
    if (hubBadge) hubBadge.textContent = total > 0 ? String(total) : '';

    const topBtnBadge = document.getElementById('gfhTopCartCount');
    if (topBtnBadge) topBtnBadge.textContent = String(total);
  }

  // Mở chính xác ngăn kéo Giỏ hàng gốc (#drawerWrap) của trang chủ
  function openMainCartDrawer() {
    syncCartBadges();
    if (typeof openDrawer === 'function') {
      openDrawer();
      return;
    }
    if (typeof actions !== 'undefined' && typeof actions.openCart === 'function') {
      actions.openCart();
      return;
    }
    const triggerBtn = document.querySelector('header .cartBtn[data-act="openCart"], [data-act="openCart"]');
    if (triggerBtn) {
      triggerBtn.click();
    } else {
      const wrap = document.getElementById('drawerWrap');
      if (wrap) wrap.hidden = false;
      try { if (typeof renderDrawer === 'function') renderDrawer(); } catch {}
    }
  }

  // Đăng ký toàn bộ món của thương hiệu vào FOODS & ALL_FOODS để giỏ hàng gốc luôn nhận diện được ảnh, tên, giá
  function registerBrandDishesToCore() {
    try {
      const coreFoods = (typeof FOODS !== 'undefined' && Array.isArray(FOODS)) ? FOODS : (Array.isArray(window.FOODS) ? window.FOODS : null);
      const allFoods = (typeof ALL_FOODS !== 'undefined' && Array.isArray(ALL_FOODS)) ? ALL_FOODS : null;
      (window.GN_FAMOUS_BRANDS || []).forEach(b => {
        (b.dishes || []).forEach(d => {
          const entry = {
            id: Number(d.id),
            storeId: Number(b.id),
            name: d.name,
            shop: b.name,
            price: Number(d.price),
            cat: b.cats?.[0] || 'Pizza & Burger',
            img: d.img,
            desc: d.desc || ''
          };
          if (coreFoods && !coreFoods.some(f => Number(f.id) === entry.id)) coreFoods.push(entry);
          if (allFoods && !allFoods.some(f => Number(f.id) === entry.id)) allFoods.push(entry);
        });
      });
    } catch {}
  }

  // Bơm món ăn tùy chọn thẳng vào biến `cart` lõi & gọi `cartChanged()` của trang chủ
  function pushCustomizedItemToMainCart(dish, unitPrice, qty, chosenLabels, rawNote) {
    registerBrandDishesToCore();
    const optSuffix = chosenLabels.length ? ` (${chosenLabels.join(', ')})` : '';
    const fullTitle = `${dish.name}${optSuffix}`;
    const noteText = String(rawNote || '').trim();

    const isNativeFood = (typeof FOODS !== 'undefined' && Array.isArray(FOODS) && FOODS.some(f => Number(f.id) === Number(dish.id)))
      || (Array.isArray(window.FOODS) && window.FOODS.some(f => Number(f.id) === Number(dish.id)));

    const targetId = (!chosenLabels.length && isNativeFood)
      ? Number(dish.id)
      : Number(`${dish.id}${Math.floor(100 + Math.random() * 899)}`);

    if (targetId !== Number(dish.id)) {
      const foodEntry = {
        id: targetId,
        storeId: dish.storeId || 1,
        name: fullTitle,
        shop: dish.storeName || 'Đối tác GoNow',
        price: Number(unitPrice),
        cat: dish.cat || 'Món ngon',
        img: dish.img,
        desc: dish.desc || ''
      };
      try {
        if (typeof FOODS !== 'undefined' && Array.isArray(FOODS) && !FOODS.some(f => Number(f.id) === targetId)) {
          FOODS.push(foodEntry);
        }
        if (typeof ALL_FOODS !== 'undefined' && Array.isArray(ALL_FOODS) && !ALL_FOODS.some(f => Number(f.id) === targetId)) {
          ALL_FOODS.push(foodEntry);
        }
      } catch {}
    }

    try {
      if (typeof cart !== 'undefined' && Array.isArray(cart)) {
        const sid = Number(dish.storeId) || 0;
        // Giỏ hàng cho phép nhiều cửa hàng: mỗi dòng nhớ cửa hàng của nó (sid)
        if (typeof cartStore !== 'undefined' && sid) {
          cartStore = sid;
          localStorage.setItem('gonow_cartstore', String(cartStore));
        }

        const key = ((typeof makeKey === 'function') ? makeKey(targetId, [], noteText) : `${targetId}|${noteText}`) + (sid ? `|s${sid}` : '');
        const exist = cart.find(c => (c.k || `${c.id}|${c.note || ''}`) === key);
        if (exist) {
          exist.qty = Number(exist.qty || 1) + qty;
        } else {
          cart.push({ id: targetId, qty, opt: [], note: noteText, k: key, sid });
        }

        if (typeof cartChanged === 'function') {
          cartChanged();
        } else {
          localStorage.setItem('gonow_cart', JSON.stringify(cart));
        }
      } else {
        const list = readMainCartArray();
        const found = list.find(x => Number(x.id) === targetId);
        if (found) found.qty = Number(found.qty || 1) + qty;
        else list.push({ id: targetId, qty, opt: [], note: noteText, k: `${targetId}|${noteText}` });
        localStorage.setItem('gonow_cart', JSON.stringify(list));
      }
    } catch (err) {
      console.error('Lỗi đồng bộ giỏ hàng GoNow:', err);
    }

    syncCartBadges();
  }

  document.addEventListener('click', () => {
    if (state.open) setTimeout(syncCartBadges, 80);
  });

  // Sinh bộ nhóm tùy chọn có thêm lựa chọn "Không chọn gì"
  function buildDishOptionGroups(dish, merchant) {
    const rawGroups = (Array.isArray(dish.optionGroups) && dish.optionGroups.length)
      ? JSON.parse(JSON.stringify(dish.optionGroups))
      : (() => {
          const catText = `${dish.name || ''} ${dish.cat || ''} ${merchant?.cat || ''}`.toLowerCase();
          const isDrink = /trà|cà phê|coffee|nước|sinh tố|matcha|sữa|kem|freeze|macchiato|frappuccino/.test(catText);

          if (isDrink) {
            return [
              {
                id: 'topping',
                title: 'Thêm Topping:',
                type: 'multi',
                required: false,
                badge: 'Không bắt buộc',
                items: [
                  { id: 'tp1', label: 'Trân châu đường đen / Hoàng Kim', price: 8000 },
                  { id: 'tp2', label: 'Kem phô mai Macchiato', price: 10000 },
                  { id: 'tp3', label: 'Thạch dừa / Củ năng giòn', price: 6000 }
                ]
              },
              {
                id: 'size',
                title: 'Chọn kích cỡ ly:',
                type: 'single',
                required: true,
                badge: 'Chọn 1',
                items: [
                  { id: 'sz_m', label: 'Size Vừa (M)', price: 0 },
                  { id: 'sz_l', label: 'Size Lớn (L)', price: 7000 }
                ]
              },
              {
                id: 'ice_sugar',
                title: 'Chọn mức đá & đường:',
                type: 'single',
                required: true,
                badge: 'Chọn 1',
                items: [
                  { id: 'is_100', label: '100% Đường · 100% Đá', price: 0 },
                  { id: 'is_70', label: '70% Đường · 70% Đá', price: 0 },
                  { id: 'is_50', label: '50% Đường · Ít đá', price: 0 }
                ]
              }
            ];
          }

          return [
            {
              id: 'extra_sauce',
              title: 'Mua Thêm Tương & Món Kèm:',
              type: 'multi',
              required: false,
              badge: 'Không bắt buộc',
              items: [
                { id: 'sc1', label: 'Thêm 2 gói tương chua ngọt / tương ớt', price: 1000 },
                { id: 'sc2', label: 'Thêm 2 gói tương cà', price: 1000 }
              ]
            },
            {
              id: 'main_choice',
              title: 'Chọn vị / Phần ăn chính:',
              type: 'single',
              required: true,
              badge: 'Chọn 1',
              items: [
                { id: 'mc1', label: 'Vị truyền thống tiêu chuẩn', price: 0 },
                { id: 'mc2', label: 'Sốt cay đậm đà đặc biệt', price: 2000 },
                { id: 'mc3', label: 'Nâng cấp phần lớn thêm topping', price: 10000 }
              ]
            },
            {
              id: 'drink_choice',
              title: 'Chọn 1 Nước uống kèm:',
              type: 'single',
              required: true,
              badge: 'Chọn 1',
              items: [
                { id: 'dr1', label: '1 Pepsi vừa', price: 0 },
                { id: 'dr2', label: '1 7Up vừa', price: 0 },
                { id: 'dr3', label: '1 Mirinda Cam vừa', price: 0 },
                { id: 'dr4', label: '1 Pepsi Lớn', price: 5000 },
                { id: 'dr5', label: '1 Nước suối', price: 5000 }
              ]
            }
          ];
        })();

    return rawGroups.map(g => {
      g.items = (g.items || []).map(it => ({
        ...it,
        isNone: Boolean(it.isNone || /không chọn gì|ko chọn gì/i.test(String(it.label || '')))
      }));
      const hasNone = g.items.some(it => it.isNone);
      if (!hasNone) {
        g.items.push({ id: `${g.id}_none`, label: 'Không chọn gì', price: 0, isNone: true });
      }
      return g;
    });
  }

  // Hợp nhất danh sách cửa hàng: Ưu tiên các thương hiệu nổi tiếng (Jollibee, KFC, Highlands, Phúc Long...) + đối tác
  function buildMerchantFeed() {
    registerBrandDishesToCore();
    const merchants = (window.GN_FAMOUS_BRANDS || []).map(b => ({ ...b }));

    let partnerShops = [];
    let partnerFoods = [];
    try { partnerShops = JSON.parse(localStorage.getItem('gonow_partners') || '[]'); } catch {}
    try { partnerFoods = JSON.parse(localStorage.getItem('gonow_partner_foods') || '[]'); } catch {}

    partnerShops.forEach((p, idx) => {
      const items = partnerFoods.filter(f => (String(f.storeId) === String(p.storeId) || f.shop === p.storeName) && f.isAvailable !== false);
      if (items.length) {
        merchants.push({
          id: p.storeId || (100 + idx),
          name: p.storeName,
          branch: `- ${p.district || 'TP.HCM'}`,
          rating: '4.9',
          reviews: '100+',
          priceTier: '$$',
          priceDim: '$$',
          cat: p.mainCat || 'Món Việt',
          shipFee: 0,
          oldShipFee: 10000,
          eta: p.prepMinutes ? `${p.prepMinutes} phút` : '19 phút',
          famous: true,
          ad: false,
          exclusive: false,
          area: p.district || 'Quận 1',
          cover: p.coverImg || items[0].img,
          vouchers: [
            { title: 'Giảm 25.000đ', sub: 'Đơn hàng từ 25.000đ' },
            { title: 'Ưu đãi Quán', sub: 'Freeship 15K' }
          ],
          dishes: items.map((f, i) => ({
            ...f,
            oldPrice: Math.round((Number(f.price) * 1.2) / 1000) * 1000,
            promo: i === 0 ? 'Giảm 20%' : '',
            menuGroup: i === 0 ? 'Ưu đãi hôm nay' : 'Thực đơn quán',
            desc: f.desc || `Món đặc trưng tại ${p.storeName}, chế biến tươi nóng mỗi ngày.`
          }))
        });
      }
    });

    return merchants;
  }

  function findMerchantById(id) {
    const list = buildMerchantFeed();
    return list.find(m => String(m.id) === String(id))
      || list.find(m => m.name.toLowerCase().includes(String(id).toLowerCase()))
      || list[0];
  }

  function findDishGlobal(dishId) {
    const list = buildMerchantFeed();
    for (const m of list) {
      const d = m.dishes.find(x => String(x.id) === String(dishId));
      if (d) return { dish: d, merchant: m };
    }
    return null;
  }

  // Mở thẳng Trang chi tiết cửa hàng (có thể gọi từ Trang chủ hoặc từ bên trong Food Hub)
  function openMerchantPage(storeId) {
    state.open = true;
    state.activeStoreId = storeId;
    state.storeCat = 'all';
    state.storeSearch = '';
    state.storeVegOnly = false;
    state.activeDish = null;
    state.addedSuccessInfo = null;
    renderHub();
  }

  function openDishCustomizer(dishId, storeId) {
    const found = findDishGlobal(dishId);
    if (!found) return;
    const merchant = storeId ? findMerchantById(storeId) : found.merchant;
    const groups = buildDishOptionGroups(found.dish, merchant);

    state.open = true;
    if (!state.activeStoreId) state.activeStoreId = merchant.id;
    state.activeDish = { ...found.dish, optionGroups: groups, storeName: merchant.name, storeId: merchant.id };
    state.selectedAddons = {};
    state.selectedChoices = {};
    state.dishQty = 1;
    state.dishNote = '';
    renderHub();
  }

  function calcActiveDishPricing() {
    const d = state.activeDish;
    if (!d) return { unitTotal: 0, grandTotal: 0, saved: 0, allRequiredDone: false };

    let extra = 0;
    let allRequiredDone = true;

    (d.optionGroups || []).forEach(g => {
      if (g.type === 'multi') {
        g.items.forEach(it => {
          if (state.selectedAddons[it.id] && !it.isNone) extra += Number(it.price || 0);
        });
      } else if (g.type === 'single') {
        const chosenId = state.selectedChoices[g.id];
        if (g.required && !chosenId) allRequiredDone = false;
        const chosenObj = g.items.find(it => it.id === chosenId);
        if (chosenObj && !chosenObj.isNone) extra += Number(chosenObj.price || 0);
      }
    });

    const basePrice = Number(d.price || 0);
    const oldPrice = Number(d.oldPrice || 0);
    const unitTotal = basePrice + extra;
    const grandTotal = unitTotal * state.dishQty;
    const saved = oldPrice > basePrice ? (oldPrice - basePrice) * state.dishQty : 0;

    return { unitTotal, grandTotal, saved, allRequiredDone };
  }

  function commitDishToCart() {
    const d = state.activeDish;
    if (!d) return;
    const { unitTotal, grandTotal, allRequiredDone } = calcActiveDishPricing();
    if (!allRequiredDone) return;

    const chosenLabels = [];
    (d.optionGroups || []).forEach(g => {
      if (g.type === 'single' && state.selectedChoices[g.id]) {
        const it = g.items.find(x => x.id === state.selectedChoices[g.id]);
        if (it && !it.isNone) chosenLabels.push(it.label);
      }
      if (g.type === 'multi') {
        g.items.forEach(it => {
          if (state.selectedAddons[it.id] && !it.isNone) chosenLabels.push(it.label);
        });
      }
    });

    pushCustomizedItemToMainCart(d, unitTotal, state.dishQty, chosenLabels, state.dishNote);

    state.addedSuccessInfo = {
      name: d.name,
      qty: state.dishQty,
      total: grandTotal
    };
    state.activeDish = null;
    renderHub();
  }

  function getFilteredMerchants() {
    let list = buildMerchantFeed();
    const curLoc = (document.getElementById('locText')?.textContent || '').split(',')[0].trim();

    if (state.subView === 'home') {
      if (state.navTab === 'nearby' && curLoc) {
        const near = list.filter(m => String(m.area).toLowerCase().includes(curLoc.toLowerCase()));
        if (near.length) list = near;
      } else if (state.navTab === 'promo') {
        list = list.filter(m => m.shipFee === 0 || m.famous);
      }
    }

    if (state.filter === 'freeship') list = list.filter(m => m.shipFee <= 18000);
    else if (state.filter === 'top') list = list.filter(m => Number(m.rating) >= 4.7);
    else if (state.filter === 'budget') list = list.filter(m => m.dishes.some(d => Number(d.price) <= 50000));

    if (state.query.trim()) {
      const kw = state.query.trim().toLowerCase();
      list = list.filter(m =>
        m.name.toLowerCase().includes(kw) ||
        m.cat.toLowerCase().includes(kw) ||
        m.dishes.some(d => d.name.toLowerCase().includes(kw))
      );
    }
    return list;
  }

  function renderDishCard(d, idx, isFeaturedView, storeId) {
    const price = Number(d.price || 45000);
    const hasSale = isFeaturedView && (d.oldPrice > 0 || idx === 0 || idx === 2);
    const oldPrice = d.oldPrice || (hasSale ? Math.round((price * 1.3) / 1000) * 1000 : 0);
    const badgeTxt = isFeaturedView ? (d.promo || (idx === 0 ? 'Giảm 50%' : (idx === 2 ? 'Giảm 5.000đ' : ''))) : '';

    return `
      <div class="gfhDishItem" data-open-store="${storeId}">
        <div class="gfhDishPic">
          <img src="${esc(d.img)}" alt="${esc(d.name)}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80'">
          ${badgeTxt ? `<div class="gfhDishPromo">${esc(badgeTxt)}</div>` : ''}
          <button type="button" class="gfhQuickAdd" data-open-store="${storeId}" aria-label="Xem cửa hàng">+</button>
        </div>
        <div class="gfhDishPrice ${hasSale ? 'sale' : ''}">
          <span>${money(price)}</span>
          ${oldPrice ? `<s>${money(oldPrice)}</s>` : ''}
        </div>
        <div class="gfhDishName">${esc(d.name)}</div>
      </div>
    `;
  }

  function renderFeaturedStoreCard(m) {
    return `
      <article class="gfhStoreCard ${m.exclusive ? 'featured' : ''}">
        ${m.exclusive ? `<div class="gfhExclusiveBar">Chỉ có trên GoNow</div>` : ''}
        <div class="gfhStoreBody">
          <div class="gfhStoreHead" data-open-store="${m.id}">
            <div class="gfhStoreThumb">
              <img src="${esc(m.cover)}" alt="${esc(m.name)}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=80'">
              ${m.svg ? `<div class="gfhStoreLogoOverlay" title="${esc(m.name)}">${m.svg}</div>` : `<div class="gfhTopCornerTag">Chỉ trên<br>GoNowFood</div>`}
              <div class="gfhThumbRibbons">
                <span>Giảm 50%</span>
                <span>Ưu đãi 70K</span>
              </div>
            </div>
            <div class="gfhStoreInfo">
              <div class="gfhStoreTitleRow">
                ${m.ad ? `<span class="gfhAdTag">Quảng cáo</span>` : ''}
                <div class="gfhStoreName">${esc(m.name)}</div>
                <span class="gfhDotsMenu">⋮</span>
              </div>
              <div class="gfhStoreMeta1">
                <span class="gfhStar">★ ${m.rating}</span>
                <span>(${m.reviews})</span>
                <span>·</span>
                <span>${m.priceTier}<span class="gfhPriceDim">${m.priceDim || ''}</span></span>
                <span>·</span>
                <span>${esc(m.cat)}</span>
              </div>
              <div class="gfhStoreMeta2">
                ${m.shipFee === 0
                  ? `<span class="gfhFreeShip">∞ Miễn phí</span> <span class="gfhOldShip">${money(m.oldShipFee)}đ</span>`
                  : `<span class="gfhFreeShip">🛵 ${money(m.shipFee)}đ</span>`}
                <span class="gfhFastTag">⚡ ${m.eta}</span>
              </div>
              ${m.famous ? `<div class="gfhFamousPill">★ Tạp Dề Vàng ›</div>` : ''}
              <div class="gfhVoucherStrip">
                ${m.vouchers.map(v => `
                  <div class="gfhVoucherChip">
                    <div class="gfhVoucherBadge">ƯU<br>ĐÃI</div>
                    <div class="gfhVoucherTxt">
                      <b>${esc(v.title)}</b>
                      <small>${esc(v.sub)}</small>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="gfhDishRail">
            ${m.dishes.slice(0, 3).map((d, i) => renderDishCard(d, i, true, m.id)).join('')}
          </div>
        </div>
      </article>
    `;
  }

  function renderDeliveryStoreRow(m, idx) {
    return `
      <article class="gfhDelivStore">
        <div class="gfhStoreHead" data-open-store="${m.id}">
          <div class="gfhStoreThumb">
            <img src="${esc(m.cover)}" alt="${esc(m.name)}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=80'">
            ${m.svg ? `<div class="gfhStoreLogoOverlay" title="${esc(m.name)}">${m.svg}</div>` : ''}
            <div class="gfhThumbRibbons">
              <span>Giảm 50%</span>
              <span>Món 33K</span>
            </div>
          </div>
          <div class="gfhStoreInfo">
            <div class="gfhStoreTitleRow">
              <div class="gfhStoreName">${esc(m.name)}</div>
              <span class="gfhDotsMenu">⋮</span>
            </div>
            <div class="gfhStoreMeta1">
              <span class="gfhStar">★ ${m.rating}</span>
              <span>(${m.reviews})</span>
              <span>·</span>
              <span>${m.priceTier}<span class="gfhPriceDim">${m.priceDim || ''}</span></span>
              <span>·</span>
              <span>${esc(m.cat)}</span>
            </div>
            <div class="gfhStoreMeta2">
              ${m.shipFee === 0
                ? `<span class="gfhFreeShip">∞ Miễn phí</span> <span class="gfhOldShip">${money(m.oldShipFee)}đ</span>`
                : `<span class="gfhFreeShip">🛵 ${money(m.shipFee)}đ</span>`}
              <span class="gfhFastTag">⚡ ${m.eta}</span>
            </div>
            ${idx % 2 === 0 ? `<div class="gfhFamousPill">★ Tạp Dề Vàng ›</div>` : ''}
            <div class="gfhVoucherStrip">
              ${m.vouchers.map(v => `
                <div class="gfhVoucherChip">
                  <div class="gfhVoucherBadge">ƯU<br>ĐÃI</div>
                  <div class="gfhVoucherTxt">
                    <b>${esc(v.title)}</b>
                    <small>${esc(v.sub)}</small>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="gfhDishRail">
          ${m.dishes.slice(0, 3).map((d, i) => renderDishCard(d, i, true, m.id)).join('')}
        </div>
      </article>
    `;
  }

  function renderStoreDetailHTML() {
    if (!state.activeStoreId) return '';
    const m = findMerchantById(state.activeStoreId);
    const categories = ['all', ...new Set(m.dishes.map(d => d.menuGroup || 'Thực đơn quán'))];
    const cartCount = getCartTotalCount();

    let visibleDishes = m.dishes;
    if (state.storeCat !== 'all') {
      visibleDishes = visibleDishes.filter(d => (d.menuGroup || 'Thực đơn quán') === state.storeCat);
    }
    if (state.storeVegOnly) {
      visibleDishes = visibleDishes.filter(d => d.veg || /chay|rau|đậu/i.test(d.name));
    }
    if (state.storeSearch.trim()) {
      const kw = state.storeSearch.trim().toLowerCase();
      visibleDishes = visibleDishes.filter(d => d.name.toLowerCase().includes(kw) || (d.desc || '').toLowerCase().includes(kw));
    }

    const promoDishes = m.dishes.filter(d => d.oldPrice > d.price || d.promo);
    const forYouDishes = m.dishes.slice(0, 4);

    return `
      <div class="gfhStoreDetailView" id="gfhStoreDetailView">
        <div class="gfhSdStickyBar">
          <div class="gfhSdStickyInner">
            <div class="gfhSdTopNav">
              <button type="button" class="gfhDelivBack" data-gfh-close-store aria-label="Quay lại">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
              </button>
              <div class="gfhSdTitleCol">
                <b>${esc(m.name)}</b>
                <small>${esc(m.branch || '- TP.HCM')}</small>
              </div>
              <button type="button" class="gfhSdChipBtn" data-gfh-open-cart>
                🛒 Giỏ hàng (<span id="gfhTopCartCount">${cartCount}</span>)
              </button>
            </div>

            <div class="gfhSdFilterBar">
              <select id="gfhSdCatSelect" class="gfhPill" aria-label="Danh mục món">
                ${categories.map(c => `<option value="${esc(c)}" ${state.storeCat === c ? 'selected' : ''}>${c === 'all' ? 'Tất cả danh mục' : esc(c)}</option>`).join('')}
              </select>
              <button type="button" class="gfhPill ${state.storeVegOnly ? 'on' : ''}" data-gfh-toggle-veg>
                🌱 Ăn chay
              </button>
              <div class="gfhDelivSearch" style="margin:0;height:34px;flex:1;min-width:150px;">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
                <input type="search" id="gfhSdSearchInput" value="${esc(state.storeSearch)}" placeholder="Tìm món trong quán...">
              </div>
            </div>
          </div>
        </div>

        <div class="gfhSdScroll">
          <div class="gfhSdCover">
            <img src="${esc(m.cover)}" alt="${esc(m.name)}">
            <div class="gfhSdCoverOverlay">
              <button type="button" class="gfhGlassCircle" data-gfh-close-store aria-label="Quay lại">←</button>
              <div style="display:flex;gap:8px;">
                <button type="button" class="gfhGlassCircle" aria-label="Yêu thích">♡</button>
                <span class="gfhGlassBtn">🛵 Giao hàng</span>
              </div>
            </div>
          </div>

          <div class="gfhSdContainer">
            <div class="gfhSdInfoCard">
              <div class="gfhSdLogo" style="background:#fff;padding:4px;">${m.svg || `<img src="${esc(m.cover)}" alt="${esc(m.name)}">`}</div>
              <div class="gfhSdMainMeta">
                <div class="gfhGoldBadge">🏅 Tạp Dề Vàng ›</div>
                <h2>${esc(m.name)}</h2>
                <div class="gfhSdBranch">${esc(m.branch || '- TP.HCM')}</div>
                <div class="gfhSdSubStats">
                  <span class="gfhStar">★ ${m.rating}</span>
                  <span>(${m.reviews})</span>
                  <span>·</span>
                  <span class="gfhFreeShip">∞ Miễn phí ${money(m.oldShipFee || 10000)}đ</span>
                  <span>·</span>
                  <span>${esc(m.eta)}</span>
                </div>
              </div>
            </div>

            <div class="gfhSdActionChips">
              <button type="button" class="gfhSdChipBtn orange">👥 Đặt đơn nhóm</button>
              <button type="button" class="gfhSdChipBtn">📅 Đặt giao sau</button>
              <button type="button" class="gfhSdChipBtn">🔗 Chia sẻ</button>
            </div>

            ${promoDishes.length ? `
              <div class="gfhSdSecTitle"><span>Ưu đãi hôm nay</span><span>→</span></div>
              <div class="gfhSdPromoRail">
                ${promoDishes.map(d => `
                  <div class="gfhSdPromoCard" data-open-dish="${d.id}">
                    <img src="${esc(d.img)}" alt="${esc(d.name)}">
                    <div class="gfhSdPromoInfo">
                      <b>${esc(d.name)}</b>
                      <p>${esc(d.desc || '')}</p>
                      <div class="gfhDishPrice">
                        <span>${money(d.price)}</span>
                        ${d.oldPrice ? `<s>${money(d.oldPrice)}</s>` : ''}
                      </div>
                    </div>
                    <button type="button" class="gfhSdPlusBtn" data-open-dish="${d.id}">+</button>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <div class="gfhSdSecTitle"><span>Dành cho bạn</span></div>
            <div class="gfhSdForYouGrid">
              ${forYouDishes.map(d => `
                <div class="gfhSdFyCard" data-open-dish="${d.id}">
                  <div class="gfhSdFyPic">
                    <img src="${esc(d.img)}" alt="${esc(d.name)}">
                    <button type="button" class="gfhQuickAdd" style="top:auto;bottom:8px;right:8px;" data-open-dish="${d.id}">+</button>
                  </div>
                  <div class="gfhSdFyBody">
                    <b>${esc(d.name)}</b>
                    <div class="gfhDishPrice">
                      <span>${money(d.price)}</span>
                      ${d.oldPrice ? `<s>${money(d.oldPrice)}</s>` : ''}
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>

            <div class="gfhSdSecTitle">
              <span>${state.storeCat === 'all' ? 'Thực đơn cửa hàng' : esc(state.storeCat)} (${visibleDishes.length} món)</span>
            </div>
            <div class="gfhSdMenuList">
              ${visibleDishes.length ? visibleDishes.map(d => `
                <div class="gfhSdMenuRow" data-open-dish="${d.id}">
                  <div class="gfhSdMenuPic"><img src="${esc(d.img)}" alt="${esc(d.name)}"></div>
                  <div class="gfhSdMenuInfo">
                    <h4>${esc(d.name)}</h4>
                    <div class="gfhSdMenuDesc">${esc(d.desc || 'Món ngon đặc trưng tại quán.')}</div>
                    <div class="gfhDishPrice">
                      <span>${money(d.price)}</span>
                      ${d.oldPrice ? `<s>${money(d.oldPrice)}</s>` : ''}
                    </div>
                  </div>
                  <button type="button" class="gfhSdPlusBtn" data-open-dish="${d.id}" aria-label="Chọn món">+</button>
                </div>
              `).join('') : `<div style="padding:28px;text-align:center;color:#64748b;">Không tìm thấy món phù hợp trong quán</div>`}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderDishCustomizerHTML() {
    const d = state.activeDish;
    if (!d) return '';
    const { grandTotal, saved, allRequiredDone } = calcActiveDishPricing();

    return `
      <div class="gfhItemModal" id="gfhItemModal">
        <div class="gfhItemSheet" role="dialog" aria-label="${esc(d.name)}">
          <div class="gfhItemScroll">
            <div class="gfhItemHero">
              <img src="${esc(d.img)}" alt="${esc(d.name)}">
              <button type="button" class="gfhItemClose" data-gfh-close-dish aria-label="Đóng">✕</button>
            </div>

            <div class="gfhItemHeadBlock">
              <div class="gfhItemTitleRow">
                <h2>${esc(d.name)}</h2>
                <div class="gfhItemPriceCol">
                  ${d.oldPrice ? `<s>${money(d.oldPrice)}</s>` : ''}
                  <b>${money(d.price)}</b>
                  <small>Giá gốc</small>
                </div>
              </div>
              ${saved > 0 ? `<div class="gfhItemSaveBadge">🏷️ Giảm ${money(d.oldPrice - d.price)}đ</div>` : ''}
              <p class="gfhItemDesc">${esc(d.desc || '')}</p>
            </div>

            ${(d.optionGroups || []).map(g => `
              <div class="gfhOptGroup">
                <div class="gfhOptHead">
                  <b>${esc(g.title)}</b>
                  <span class="gfhOptBadge ${g.required ? 'req' : ''}">${esc(g.badge)}</span>
                </div>
                ${g.items.map(it => {
                  const isChecked = g.type === 'multi'
                    ? !!state.selectedAddons[it.id]
                    : state.selectedChoices[g.id] === it.id;
                  return `
                    <label class="gfhOptRow">
                      <div class="gfhOptLeft">
                        <input
                          class="gfhOptControl"
                          type="${g.type === 'multi' ? 'checkbox' : 'radio'}"
                          name="gfh_opt_${esc(g.id)}"
                          data-opt-group="${esc(g.id)}"
                          data-opt-type="${g.type}"
                          data-opt-id="${esc(it.id)}"
                          ${isChecked ? 'checked' : ''}
                        >
                        <span class="gfhOptLabel" ${it.isNone ? 'style="color:#64748b;font-style:italic;"' : ''}>${esc(it.label)}</span>
                      </div>
                      ${Number(it.price) > 0 ? `<span class="gfhOptPrice">+${money(it.price)}</span>` : ''}
                    </label>
                  `;
                }).join('')}
              </div>
            `).join('')}

            <div class="gfhNoteBlock">
              <div class="gfhOptHead">
                <b>Thêm lưu ý cho quán</b>
                <span class="gfhOptBadge">Không bắt buộc</span>
              </div>
              <textarea id="gfhDishNoteInput" class="gfhNoteTextarea" placeholder="Việc thực hiện yêu cầu còn tùy thuộc vào khả năng của quán.">${esc(state.dishNote)}</textarea>

              <div class="gfhQtyControl">
                <button type="button" class="gfhQtyBtn minus" data-gfh-qty="-1">−</button>
                <span class="gfhQtyVal">${state.dishQty}</span>
                <button type="button" class="gfhQtyBtn plus" data-gfh-qty="1">+</button>
              </div>
            </div>
          </div>

          <div class="gfhItemFooter">
            ${saved > 0 ? `<div class="gfhItemSaveLine">Bạn tiết kiệm được <b>${money(saved)}đ</b> sau khi giảm giá.</div>` : ''}
            <button type="button" class="gfhAddToCartBtn" id="gfhConfirmAddBtn" ${allRequiredDone ? '' : 'disabled'}>
              Thêm vào giỏ hàng - ${money(grandTotal)}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderAddedSuccessHTML() {
    const info = state.addedSuccessInfo;
    if (!info) return '';
    const totalCount = getCartTotalCount();

    return `
      <div class="gfhSuccessOverlay" id="gfhSuccessOverlay">
        <div class="gfhSuccessCard">
          <div class="gfhCheckCircle">
            <svg class="gfhCheckSvg" width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 13l4 4L19 7"/>
            </svg>
          </div>
          <h3>Đã thêm vào giỏ hàng!</h3>
          <p><b>${info.qty} × ${esc(info.name)}</b><br>Tạm tính món: <b style="color:#0052cc;">${money(info.total)}đ</b></p>
          <div class="gfhSuccessBtns">
            <button type="button" class="gfhViewCartPrimaryBtn" data-gfh-go-cart>
              🛒 Xem giỏ hàng của bạn (${totalCount})
            </button>
            <button type="button" class="gfhContinueBtn" data-gfh-close-success>
              Tiếp tục chọn món
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderHub() {
    let hub = document.getElementById('gnFoodHub');
    if (!hub) {
      hub = document.createElement('div');
      hub.id = 'gnFoodHub';
      hub.hidden = true;
      document.body.appendChild(hub);
    }

    if (!state.open) {
      hub.hidden = true;
      return;
    }
    hub.hidden = false;

    // Trước khi vẽ lại: nhớ vị trí cuộn của mọi vùng cuộn + ô nhập đang gõ (tránh bị nhảy lên đầu khi chọn tùy chọn món)
    const uiSnap = captureHubUi(hub);
    const viewKey = [state.subView, state.activeStoreId, state.activeDish && state.activeDish.id, !!state.addedSuccessInfo].join('|');
    const sameView = hub.dataset.viewKey === viewKey;
    hub.dataset.viewKey = viewKey;
    hub.classList.toggle('gnNoAnim', sameView);   // cùng một màn hình → tắt animation vào/ra (không "kéo lên kéo xuống" lại)

    const locLabel = document.getElementById('locText')?.textContent || 'Quận 1, TP.HCM';
    const cartCount = getCartTotalCount();
    const merchants = getFilteredMerchants();
    const homeSecTitle = state.navTab === 'nearby'
      ? `Quán ngon gần ${locLabel.split(',')[0]}`
      : (state.navTab === 'promo' ? 'Ưu đãi hôm nay' : 'Nhà hàng nổi tiếng');

    hub.innerHTML = `
      <div class="gfhShell">
        <div class="gfhScroll" id="gfhScroll">
          <div class="gfhHero">
            <div class="gfhTopRow">
              <button type="button" class="gfhBackBtn" data-gfh-close aria-label="Về trang chủ">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
              </button>
              <div class="gfhAddrBox" data-gfh-loc>
                <div class="gfhAddrSub">Giao ngay</div>
                <div class="gfhAddrMain">${esc(locLabel)} ▾</div>
              </div>
              <div class="gfhTopActs">
                <button type="button" class="gfhCircleIcon" data-gfh-fav aria-label="Yêu thích">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 21s-7-4.5-9-9a5.4 5.4 0 019-5.5A5.4 5.4 0 0121 12c-2 4.5-9 9-9 9z"/></svg>
                </button>
                <button type="button" class="gfhCircleIcon" data-gfh-open-cart aria-label="Giỏ hàng">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M6 8h12l1 12H5L6 8zM9 8a3 3 0 016 0"/></svg>
                </button>
              </div>
            </div>

            <div class="gfhSearchWrap ${state.query ? 'hasVal' : ''}" id="gfhSearchBox">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
              <input type="search" id="gfhMainInput" value="${esc(state.query)}" placeholder="Bạn đang thèm gì nào?">
              <button type="button" class="gfhSearchClear" id="gfhClearSearch">✕</button>
            </div>

            <div class="gfhCampaign">
              <div class="gfhCampText">
                <div class="gfhCampTitle">ĐẤU GU CÀ PHÊ</div>
                <p class="gfhCampSub">Cà phê đen VS Cà phê sữa<br>Giảm 50% Đấu Gu <span class="gfhCampArrow">→</span></p>
              </div>
              <div class="gfhBrandCluster" aria-hidden="true">
                <span class="gfhBrandTile" style="color:#E31837;">JOLLI<br>BEE</span>
                <span class="gfhBrandTile" style="background:#F40027;color:#fff;">KFC</span>
                <span class="gfhBrandTile" style="background:#B22830;color:#fff;">HIGH<br>LANDS</span>
                <span class="gfhBrandTile" style="color:#2563eb;">KOI<br>Thé</span>
                <span class="gfhBrandTile" style="background:#78350f;color:#fde047;">MIXUE</span>
                <span class="gfhBrandTile" style="color:#15803d;">PHÚC<br>LONG</span>
              </div>
            </div>
          </div>

          <div class="gfhModeSwitch">
            <button type="button" class="gfhModeBtn active" data-gfh-open-delivery>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="5.5" cy="17.5" r="2.5"/><circle cx="18.5" cy="17.5" r="2.5"/><path d="M8 17.5h7l2-6h-5l-1.5-3H7"/></svg>
              Đặt giao món
            </button>
            <button type="button" class="gfhModeBtn" data-gfh-dinein>
              <span class="gfhPctBadge">%</span>
              Đi Ăn Nhà Hàng
            </button>
          </div>

          <div class="gfhSecTitle">${esc(homeSecTitle)}</div>
          <div class="gfhStoreFeed">
            ${merchants.map(m => renderFeaturedStoreCard(m)).join('')}
          </div>
        </div>

        <nav class="gfhBottomNav" aria-label="Điều hướng GoNow Food">
          <button type="button" class="gfhNavBtn ${state.navTab === 'explore' ? 'active' : ''}" data-gfh-tab="explore">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 3v7a3 3 0 006 0V3M7 10v11M17 3v18M17 3c2 0 3 2 3 5s-1 5-3 5"/></svg>
            Khám phá
          </button>
          <button type="button" class="gfhNavBtn ${state.navTab === 'nearby' ? 'active' : ''}" data-gfh-tab="nearby">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6 7-11a7 7 0 00-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>
            Gần tôi
          </button>
          <button type="button" class="gfhNavBtn ${state.navTab === 'promo' ? 'active' : ''}" data-gfh-tab="promo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><circle cx="7" cy="7" r="1.5"/></svg>
            Ưu đãi
          </button>
          <button type="button" class="gfhNavBtn" data-gfh-open-cart>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8h12l1 12H5L6 8zM9 8a3 3 0 016 0"/></svg>
            <span class="gfhCartPill" id="gfhCartCount">${cartCount > 0 ? cartCount : ''}</span>
            Giỏ hàng
          </button>
        </nav>

        <div class="gfhDeliveryView" id="gfhDeliveryView" ${state.subView === 'delivery' ? '' : 'hidden'}>
          <div class="gfhDelivHeader">
            <div class="gfhDelivTop">
              <button type="button" class="gfhDelivBack" data-gfh-back-home aria-label="Quay lại">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
              </button>
              <div class="gfhDelivAddr" data-gfh-loc>
                <small>Giao ngay</small>
                <b>${esc(locLabel)} ▾</b>
              </div>
              <button type="button" class="gfhSdChipBtn" data-gfh-open-cart>🛒 (${cartCount})</button>
            </div>

            <div class="gfhDelivSearch">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
              <input type="search" id="gfhDelivInput" value="${esc(state.query)}" placeholder="Bạn đang thèm gì nào?">
            </div>

            <div class="gfhDelivFilters">
              <button type="button" class="gfhIconPill" data-gfh-filter="all" aria-label="Bộ lọc">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 6h16M7 12h10M10 18h4"/></svg>
              </button>
              <button type="button" class="gfhPill ${state.filter === 'top' ? 'on' : ''}" data-gfh-filter="${state.filter === 'top' ? 'all' : 'top'}">
                ⇅ Lọc theo ▾
              </button>
              <button type="button" class="gfhPill ${state.filter === 'freeship' ? 'on' : ''}" data-gfh-filter="${state.filter === 'freeship' ? 'all' : 'freeship'}">
                🛵 Dưới 18.000đ
              </button>
              <button type="button" class="gfhPill ${state.filter === 'budget' ? 'on' : ''}" data-gfh-filter="${state.filter === 'budget' ? 'all' : 'budget'}">
                Món dưới 50K
              </button>
            </div>
          </div>

          <div class="gfhDelivScroll" id="gfhDelivScroll">
            ${merchants.map((m, idx) => renderDeliveryStoreRow(m, idx)).join('')}
          </div>
        </div>

        ${renderStoreDetailHTML()}
        ${renderDishCustomizerHTML()}
        ${renderAddedSuccessHTML()}
      </div>
    `;

    bindHubEvents(hub);
    restoreHubUi(hub, uiSnap);
  }

  function hubScrollKey(el) {
    if (el.id) return '#' + el.id;
    const c = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : '';
    return c ? '.' + c : '';
  }
  function captureHubUi(hub) {
    const sc = {};
    hub.querySelectorAll('*').forEach(el => {
      if (el.scrollTop > 0 && el.scrollHeight > el.clientHeight) { const k = hubScrollKey(el); if (k) sc[k] = el.scrollTop; }
    });
    const a = document.activeElement;
    const focus = (a && hub.contains(a) && a.id && /^(INPUT|TEXTAREA)$/.test(a.tagName))
      ? { id: a.id, s: a.selectionStart, e: a.selectionEnd } : null;
    return { sc, focus };
  }
  function restoreHubUi(hub, snap) {
    if (!snap) return;
    Object.keys(snap.sc).forEach(k => { try { const el = hub.querySelector(k); if (el) el.scrollTop = snap.sc[k]; } catch (e) {} });
    if (snap.focus) {
      const el = document.getElementById(snap.focus.id);
      if (el) { try { el.focus({ preventScroll: true }); el.setSelectionRange(snap.focus.s, snap.focus.e); } catch (e) {} }
    }
  }
  if (!document.getElementById('gnHubNoAnimCss')) {
    const st = document.createElement('style'); st.id = 'gnHubNoAnimCss';
    st.textContent = '#gnFoodHub.gnNoAnim *, #gnFoodHub.gnNoAnim *::before, #gnFoodHub.gnNoAnim *::after { animation: none !important; transition: none !important; }';
    document.head.appendChild(st);
  }

  function bindHubEvents(hub) {
    hub.onclick = e => e.stopPropagation();

    hub.querySelectorAll('[data-gfh-close]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        state.open = false;
        state.subView = 'home';
        state.activeStoreId = null;
        state.activeDish = null;
        renderHub();
      };
    });

    const openDelivBtn = hub.querySelector('[data-gfh-open-delivery]');
    if (openDelivBtn) {
      openDelivBtn.onclick = e => {
        e.preventDefault();
        e.stopPropagation();
        state.subView = 'delivery';
        renderHub();
      };
    }

    const dineInBtn = hub.querySelector('[data-gfh-dinein]');
    if (dineInBtn) {
      dineInBtn.onclick = e => {
        e.stopPropagation();
        state.filter = state.filter === 'top' ? 'all' : 'top';
        renderHub();
      };
    }

    const backHomeBtn = hub.querySelector('[data-gfh-back-home]');
    if (backHomeBtn) {
      backHomeBtn.onclick = e => {
        e.stopPropagation();
        state.subView = 'home';
        renderHub();
      };
    }

    hub.querySelectorAll('[data-gfh-loc]').forEach(el => {
      el.onclick = e => { e.stopPropagation(); document.getElementById('locBtn')?.click(); };
    });

    hub.querySelectorAll('[data-gfh-tab]').forEach(btn => {
      btn.onclick = e => { e.stopPropagation(); state.navTab = btn.dataset.gfhTab; renderHub(); };
    });

    hub.querySelectorAll('[data-gfh-open-cart]').forEach(btn => {
      btn.onclick = e => {
        e.preventDefault();
        e.stopPropagation();
        openMainCartDrawer();
      };
    });

    hub.querySelectorAll('[data-gfh-filter]').forEach(btn => {
      btn.onclick = e => { e.stopPropagation(); state.filter = btn.dataset.gfhFilter; renderHub(); };
    });

    hub.querySelectorAll('[data-open-store]').forEach(el => {
      el.onclick = e => {
        e.preventDefault();
        e.stopPropagation();
        openMerchantPage(el.dataset.openStore);
      };
    });

    hub.querySelectorAll('[data-gfh-close-store]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        state.activeStoreId = null;
        renderHub();
      };
    });

    const catSel = hub.querySelector('#gfhSdCatSelect');
    if (catSel) catSel.onchange = e => { state.storeCat = e.target.value; renderHub(); };

    const vegBtn = hub.querySelector('[data-gfh-toggle-veg]');
    if (vegBtn) vegBtn.onclick = e => { e.stopPropagation(); state.storeVegOnly = !state.storeVegOnly; renderHub(); };

    const sdSearchIn = hub.querySelector('#gfhSdSearchInput');
    if (sdSearchIn) sdSearchIn.oninput = e => { state.storeSearch = e.target.value; renderHub(); };

    hub.querySelectorAll('[data-open-dish]').forEach(el => {
      el.onclick = e => {
        e.preventDefault();
        e.stopPropagation();
        openDishCustomizer(el.dataset.openDish, state.activeStoreId);
      };
    });

    const closeDishBtn = hub.querySelector('[data-gfh-close-dish]');
    if (closeDishBtn) closeDishBtn.onclick = e => { e.stopPropagation(); state.activeDish = null; renderHub(); };

    const itemModal = hub.querySelector('#gfhItemModal');
    if (itemModal) {
      itemModal.onclick = e => { if (e.target === itemModal) { state.activeDish = null; renderHub(); } };
    }

    hub.querySelectorAll('.gfhOptControl').forEach(inp => {
      inp.onchange = () => {
        const gId = inp.dataset.optGroup;
        const oId = inp.dataset.optId;
        const group = (state.activeDish?.optionGroups || []).find(g => String(g.id) === String(gId));
        const clickedItem = group?.items?.find(it => String(it.id) === String(oId));

        if (inp.dataset.optType === 'multi') {
          if (clickedItem?.isNone) {
            if (inp.checked) {
              (group?.items || []).forEach(it => {
                delete state.selectedAddons[it.id];
              });
              state.selectedAddons[oId] = true;
            } else {
              delete state.selectedAddons[oId];
            }
          } else {
            if (inp.checked) {
              state.selectedAddons[oId] = true;
              (group?.items || []).forEach(it => {
                if (it.isNone) delete state.selectedAddons[it.id];
              });
            } else {
              delete state.selectedAddons[oId];
            }
          }
        } else {
          state.selectedChoices[gId] = oId;
        }
        renderHub();
      };
    });

    const noteIn = hub.querySelector('#gfhDishNoteInput');
    if (noteIn) noteIn.oninput = e => { state.dishNote = e.target.value; };

    hub.querySelectorAll('[data-gfh-qty]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        state.dishQty = Math.max(1, state.dishQty + Number(btn.dataset.gfhQty));
        renderHub();
      };
    });

    const confirmAddBtn = hub.querySelector('#gfhConfirmAddBtn');
    if (confirmAddBtn) confirmAddBtn.onclick = e => { e.stopPropagation(); commitDishToCart(); };

    const goCartFromSuccess = hub.querySelector('[data-gfh-go-cart]');
    if (goCartFromSuccess) {
      goCartFromSuccess.onclick = e => {
        e.stopPropagation();
        state.addedSuccessInfo = null;
        renderHub();
        openMainCartDrawer();
      };
    }

    const closeSuccessBtn = hub.querySelector('[data-gfh-close-success]');
    if (closeSuccessBtn) {
      closeSuccessBtn.onclick = e => {
        e.stopPropagation();
        state.addedSuccessInfo = null;
        renderHub();
      };
    }

    const mainIn = hub.querySelector('#gfhMainInput');
    const delivIn = hub.querySelector('#gfhDelivInput');
    const onSearch = val => {
      state.query = val;
      const merchants = getFilteredMerchants();
      const homeFeed = hub.querySelector('.gfhStoreFeed');
      const delivFeed = hub.querySelector('#gfhDelivScroll');
      if (homeFeed) homeFeed.innerHTML = merchants.map(m => renderFeaturedStoreCard(m)).join('');
      if (delivFeed) delivFeed.innerHTML = merchants.map((m, i) => renderDeliveryStoreRow(m, i)).join('');
      if (mainIn && mainIn.value !== val) mainIn.value = val;
      if (delivIn && delivIn.value !== val) delivIn.value = val;
      hub.querySelectorAll('[data-open-store]').forEach(el => {
        el.onclick = e => { e.stopPropagation(); openMerchantPage(el.dataset.openStore); };
      });
    };

    if (mainIn) mainIn.oninput = e => onSearch(e.target.value);
    if (delivIn) delivIn.oninput = e => onSearch(e.target.value);

    const clearBtn = hub.querySelector('#gfhClearSearch');
    if (clearBtn) clearBtn.onclick = e => { e.stopPropagation(); state.query = ''; renderHub(); };
  }

  document.addEventListener('click', e => {
    const qkBtn = e.target.closest('#quick .qk, #quick [data-act="toFoods"]');
    if (!qkBtn || qkBtn.dataset.gxExpress || qkBtn.id === 'gonowExpressQuickBtn') return;

    const label = (qkBtn.textContent || '').trim().toLowerCase();
    const act = (qkBtn.dataset.act || '').toLowerCase();
    const id = (qkBtn.dataset.id || '').toLowerCase();

    if ((label.includes('đồ ăn') && !label.includes('giao')) || id === 'food' || act === 'food' || act === 'tofoods') {
      e.preventDefault();
      e.stopImmediatePropagation();
      state.open = true;
      state.subView = 'home';
      state.navTab = 'explore';
      state.activeStoreId = null;
      state.activeDish = null;
      renderHub();
    }
  }, true);

  window.openGoNowFoodHub = () => {
    state.open = true;
    state.subView = 'home';
    state.activeStoreId = null;
    state.activeDish = null;
    renderHub();
  };

  window.openGoNowMerchantDetail = (storeId) => {
    openMerchantPage(storeId);
  };

  window.closeGoNowFoodHub = () => {
    if (!state.open) return;
    state.open = false;
    state.subView = 'home';
    state.activeStoreId = null;
    state.activeDish = null;
    renderHub();
  };

  if (typeof window.showTab === 'function' && !window.showTab.__gnHubHide) {
    const prevShowTab = window.showTab;
    window.showTab = function (tab) {
      if (tab !== 'food') window.closeGoNowFoodHub();
      return prevShowTab.apply(this, arguments);
    };
    window.showTab.__gnHubHide = true;
  }
})();

/* ================= NÂNG CẤP LOGO "QUẢNG CÁO CỬA HÀNG" TRANG CHỦ & MỞ THẲNG CHI TIẾT QUÁN ================= */
(function upgradeFamousStoreLogosOnHome() {
  const brands = window.GN_FAMOUS_BRANDS || [];
  if (!brands.length) return;

  // Đồng bộ tên và danh mục cho mảng STORES gốc
  try {
    if (typeof STORES !== 'undefined' && Array.isArray(STORES)) {
      STORES.forEach((st, idx) => {
        const brand = brands[idx % brands.length];
        st.name = brand.name;
        st.brandId = brand.id;
        if (Array.isArray(brand.cats)) st.cats = brand.cats;
      });
    }
  } catch {}

  function applyFamousStoreLogos() {
    const grid = document.getElementById('storeGrid');
    if (!grid) return;

    const cards = Array.from(grid.children);
    if (!cards.length) return;

    cards.forEach((card, idx) => {
      const brand = brands[idx % brands.length];
      card.dataset.gnBrandId = String(brand.id);
      card.style.cursor = 'pointer';

      // Cập nhật tên cửa hàng trên thẻ
      const titleEl = card.querySelector('h3, h4, b, strong, .name, .sName, .gTitle');
      if (titleEl && titleEl.textContent !== brand.name) {
        titleEl.textContent = brand.name;
      }

      // Thay icon cũ thành Logo SVG thương hiệu sắc nét
      const mediaBox = card.querySelector('.thumb, .pic, .gImg, .img, .cover, span:first-child, div:first-child');
      if (mediaBox && !mediaBox.dataset.brandApplied) {
        mediaBox.dataset.brandApplied = '1';
        mediaBox.style.background = `linear-gradient(135deg, ${brand.bg}18 0%, ${brand.bg}33 100%)`;
        mediaBox.style.display = 'flex';
        mediaBox.style.alignItems = 'center';
        mediaBox.style.justifyContent = 'center';

        const oldPh = mediaBox.querySelector('.ph, img');
        if (oldPh) oldPh.remove();

        const logoWrap = document.createElement('div');
        logoWrap.className = 'gnBrandLogoWrap';
        logoWrap.style.cssText = 'display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 6px 14px rgba(0,0,0,0.14));transition:transform .2s ease;';
        logoWrap.innerHTML = brand.svg;
        mediaBox.prepend(logoWrap);
      }
    });
  }

  // Bắt sự kiện click vào bất kỳ thẻ/logo cửa hàng nào ở mục "Quảng Cáo Cửa Hàng" (#storeGrid)
  // -> Mở thẳng Trang chi tiết cửa hàng đó trong Food Hub (bấm món bên trong -> mở chi tiết sản phẩm)
  document.addEventListener('click', (e) => {
    const storeCard = e.target.closest('#storeGrid > *');
    if (!storeCard) return;

    const brandId = storeCard.dataset.gnBrandId;
    if (brandId && typeof window.openGoNowMerchantDetail === 'function') {
      e.preventDefault();
      e.stopImmediatePropagation();
      window.openGoNowMerchantDetail(brandId);
    }
  }, true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(applyFamousStoreLogos, 150));
  } else {
    setTimeout(applyFamousStoreLogos, 150);
  }

  const gridEl = document.getElementById('storeGrid');
  if (gridEl) {
    new MutationObserver(applyFamousStoreLogos).observe(gridEl, { childList: true });
  }
})();

/* ================= KHÔI PHỤC HOẠT ĐỘNG HERO CAROUSEL TRANG CHỦ ================= */
(function ensureHeroCarouselWorks() {
  if (typeof showHero === 'function') return;   // carousel gốc (ui-tabs-rails-hero.js) đã chạy → không chạy thêm bộ thứ hai (2 bộ đổi slide chồng nhau gây giật)
  let timer = null;
  let curIdx = 0;

  function getSlides() {
    const media = document.getElementById('introVideo');
    if (!media) return [];
    let slides = Array.from(media.querySelectorAll('.heroSlide'));
    if (!slides.length) {
      slides = Array.from(media.children).filter(el => el.tagName === 'IMG' || el.tagName === 'VIDEO' || el.tagName === 'DIV');
    }
    return slides;
  }

  function getHeroData() {
    try { if (typeof HERO_SLIDES !== 'undefined' && Array.isArray(HERO_SLIDES)) return HERO_SLIDES; } catch {}
    try { if (Array.isArray(window.HERO_SLIDES)) return window.HERO_SLIDES; } catch {}
    try { if (typeof INTRO_SLIDES !== 'undefined' && Array.isArray(INTRO_SLIDES)) return INTRO_SLIDES; } catch {}
    return [];
  }

  function syncCarousel(idx) {
    const hero = document.getElementById('hero');
    const slides = getSlides();
    const data = getHeroData();
    const total = Math.max(slides.length, data.length);
    if (!hero || total <= 1) return;

    curIdx = ((idx % total) + total) % total;
    hero.classList.remove('loading');

    const prevBtn = hero.querySelector('[data-act="heroPrev"]');
    const nextBtn = hero.querySelector('[data-act="heroNext"]');
    const dotsBox = document.getElementById('heroDots');
    if (prevBtn) prevBtn.hidden = false;
    if (nextBtn) nextBtn.hidden = false;
    if (dotsBox) {
      dotsBox.hidden = false;
      if (dotsBox.children.length !== total) {
        dotsBox.innerHTML = Array.from({ length: total }, (_, i) =>
          `<button type="button" class="heroDot ${i === curIdx ? 'active' : ''}" data-hero-dot="${i}" aria-label="Slide ${i + 1}"></button>`
        ).join('');
      } else {
        Array.from(dotsBox.children).forEach((d, i) => d.classList.toggle('active', i === curIdx));
      }
    }

    if (slides.length) {
      slides.forEach((sl, i) => {
        const active = i === curIdx;
        sl.classList.toggle('active', active);
        sl.style.opacity = active ? '1' : '0';
        sl.style.zIndex = active ? '2' : '1';
        sl.style.pointerEvents = active ? 'auto' : 'none';
        sl.style.transition = 'opacity 0.55s ease';
      });
    }

    const item = data[curIdx];
    if (item) {
      const tEl = document.getElementById('heroTitle');
      const pEl = document.getElementById('heroText');
      if (tEl && item.title) tEl.innerHTML = item.title;
      if (pEl && (item.text || item.sub)) pEl.innerHTML = item.text || item.sub;
    }
  }

  function startAutoPlay() {
    clearInterval(timer);
    timer = setInterval(() => {
      const foodSec = document.getElementById('food');
      const hub = document.getElementById('gnFoodHub');
      if (foodSec && !foodSec.hidden && (!hub || hub.hidden)) {
        syncCarousel(curIdx + 1);
      }
    }, 4500);
  }

  document.addEventListener('click', e => {
    const prev = e.target.closest('[data-act="heroPrev"]');
    if (prev) { e.preventDefault(); e.stopImmediatePropagation(); syncCarousel(curIdx - 1); startAutoPlay(); return; }
    const next = e.target.closest('[data-act="heroNext"]');
    if (next) { e.preventDefault(); e.stopImmediatePropagation(); syncCarousel(curIdx + 1); startAutoPlay(); return; }
    const dot = e.target.closest('[data-hero-dot]');
    if (dot) { e.preventDefault(); e.stopImmediatePropagation(); syncCarousel(Number(dot.dataset.heroDot) || 0); startAutoPlay(); }
  }, true);

  function boot() {
    const hero = document.getElementById('hero');
    if (!hero) return;
    hero.addEventListener('mouseenter', () => clearInterval(timer));
    hero.addEventListener('mouseleave', startAutoPlay);
    syncCarousel(0);
    startAutoPlay();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 120));
  else setTimeout(boot, 120);
})();
/* ================= SỬA LỖI NÚT "GIAO HÀNG" (HỘP CARTON) TRONG #QUICK ================= */
/* ================= SỬA LỖI BẢN ĐỒ ĐÈ LÊN HEADER & BẬT/TẮT BẢNG CHỌN XE ================= */
/* ================= FIX CHUẨN BẢNG CHỌN XE THEO DOM THỰC TẾ (MOBILE + DESKTOP) ================= */
(function fixRealBookingBottomSheet() {
  if (!document.getElementById('gnRealRideSheetStyle')) {
    const st = document.createElement('style');
    st.id = 'gnRealRideSheetStyle';
    st.textContent = `
      /* Khóa cuộn trang chính trên Mobile để bảng không bị trôi tuột lên trên */
      html.gnRideMobileLock, body.gnRideMobileLock {
        overflow: hidden !important;
        height: 100% !important;
      }

      /* Khung màn hình bản đồ trên Mobile (dưới 768px): phủ kín từ mép trên tới sát Bottom Nav (64px) */
      @media (max-width: 768px) {
        .gnRideMapStage {
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          right: 0 !important;
          bottom: 64px !important;
          width: 100% !important;
          height: calc(100dvh - 64px) !important;
          overflow: hidden !important;
          z-index: 45 !important;
          background: #e2e8f0 !important;
        }
        .gnRideMapStage .leaflet-container,
        .gnRideMapStage [id*="map" i],
        .gnRideMapStage [class*="map" i]:not(.gnRideRealSheet):not(.gnRideTopBar) {
          position: absolute !important;
          inset: 0 !important;
          width: 100% !important;
          height: 100% !important;
          z-index: 1 !important;
        }
        .gnRideTopBar {
          position: absolute !important;
          top: 12px !important;
          left: 12px !important;
          right: 12px !important;
          z-index: 15 !important;
        }
        .gnRideRealSheet {
          position: absolute !important;
          left: 0 !important;
          right: 0 !important;
          bottom: 0 !important;
          top: auto !important;
          margin: 0 !important;
          max-height: calc(100% - 70px) !important;
          overflow-y: auto !important;
          overscroll-behavior: contain !important;
          border-radius: 22px 22px 0 0 !important;
          background: #ffffff !important;
          box-shadow: 0 -8px 28px rgba(15, 23, 42, 0.16) !important;
          padding: 8px 14px 14px !important;
          z-index: 20 !important;
          transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1) !important;
          transform: translateY(0) !important;
        }
        .gnRideRealSheet.isCollapsed {
          transform: translateY(calc(100% - 50px)) !important;
          overflow: hidden !important;
        }
      }

      /* Trên Desktop (> 768px): giữ nằm gọn trong luồng trang dưới Header xanh GoNow, KHÔNG đè Header */
      @media (min-width: 769px) {
        .gnRideMapStage {
          position: relative !important;
          top: auto !important;
          left: auto !important;
          right: auto !important;
          bottom: auto !important;
          overflow: hidden !important;
          border-radius: 20px !important;
        }
        .gnRideRealSheet {
          position: relative !important;
          top: auto !important;
          bottom: auto !important;
          transform: none !important;
          z-index: 10 !important;
        }
        .gnRideRealSheet.isCollapsed > *:not(.gnSheetToggleBar):not(:nth-child(2)) {
          display: none !important;
        }
      }

      /* Thanh điều khiển Bật / Tắt bảng chọn xe */
      .gnSheetToggleBar {
        position: sticky !important;
        top: 0 !important;
        z-index: 6 !important;
        background: #ffffff !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        padding: 2px 0 8px !important;
        cursor: pointer !important;
        user-select: none !important;
      }
      .gnSheetTogglePill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: #f1f5f9;
        color: #0f172a;
        border: 1px solid #cbd5e1;
        border-radius: 999px;
        padding: 4px 12px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
    `;
    document.head.appendChild(st);
  }

  let isCollapsed = false;

  // Tìm chính xác thẻ khung trắng bao quanh chữ "Lộ trình dự kiến" / nút "Đặt GoBike"
  function findRealSheetElement() {
    // Bỏ đoạn quét mọi <div> + textContent (rất nặng, là nguyên nhân treo trang khi chọn điểm đến)
    return document.querySelector('.gfQuoteSheet, .gfPinSheet');
  }

  function applySheetState(sheet) {
    if (!sheet) return;
    if (sheet.dataset.gnApplied === String(isCollapsed)) return;
    sheet.dataset.gnApplied = String(isCollapsed);
    sheet.classList.toggle('isCollapsed', isCollapsed);
    const btn = sheet.querySelector('.gnSheetTogglePill');
    if (btn) {
      btn.innerHTML = isCollapsed ? '▲ Mở bảng chọn xe' : '▼ Thu gọn xem bản đồ';
    }
    if (typeof gm !== 'undefined' && gm.map && gm.map.invalidateSize) {
      setTimeout(() => { try { gm.map.invalidateSize(); } catch {} }, 320);
    }
  }

  function syncRealSheet() {
    const sheet = findRealSheetElement();
    const isMobile = window.innerWidth <= 768;

    if (!sheet) {
      document.documentElement.classList.remove('gnRideMobileLock');
      document.body.classList.remove('gnRideMobileLock');
      document.querySelectorAll('.gnRideMapStage').forEach(el => el.classList.remove('gnRideMapStage'));
      return;
    }

    const stage = sheet.parentElement;
    if (stage) {
      stage.classList.add('gnRideMapStage');
      // Tìm thanh địa chỉ trên cùng bên trong stage
      const topBar = Array.from(stage.children).find(ch =>
        ch !== sheet && (ch.textContent || '').includes('→') && ch.offsetHeight < 90
      );
      if (topBar) topBar.classList.add('gnRideTopBar');
    }

    sheet.classList.add('gnRideRealSheet');

    if (isMobile) {
      document.documentElement.classList.add('gnRideMobileLock');
      document.body.classList.add('gnRideMobileLock');
    } else {
      document.documentElement.classList.remove('gnRideMobileLock');
      document.body.classList.remove('gnRideMobileLock');
    }

    if (!sheet.dataset.gnToggleAttached) {
      sheet.dataset.gnToggleAttached = '1';
      // Ẩn thanh gạch ngang cũ nếu có
      const firstChild = sheet.firstElementChild;
      if (firstChild && firstChild.offsetHeight <= 16 && !(firstChild.textContent || '').trim()) {
        firstChild.style.display = 'none';
      }

      const bar = document.createElement('div');
      bar.className = 'gnSheetToggleBar';
      bar.innerHTML = `
        <span style="width:42px;height:4px;border-radius:99px;background:#cbd5e1;display:inline-block;"></span>
        <button type="button" class="gnSheetTogglePill">▼ Thu gọn xem bản đồ</button>
      `;
      bar.onclick = (e) => {
        e.stopPropagation();
        isCollapsed = !isCollapsed;
        applySheetState(sheet);
      };
      sheet.prepend(bar);
    }

    applySheetState(sheet);
  }

  let _gnRaf = 0;
  const scheduleRealSheet = () => { if (_gnRaf) return; _gnRaf = requestAnimationFrame(() => { _gnRaf = 0; syncRealSheet(); }); };
  new MutationObserver(scheduleRealSheet).observe(document.getElementById('ride') || document.body, { childList: true, subtree: true });
  window.addEventListener('resize', scheduleRealSheet);
  syncRealSheet();
})();
/* ================= BẢN VÁ AN TOÀN CHO NÚT GIAO HÀNG (KHÔNG GÂY LẶP VÔ TẬN) ================= */
(function fixQuickDeliveryButtonSafe() {
  let running = false;
  function syncDeliveryBtn() {
    if (running) return;
    running = true;
    try {
      const quick = document.getElementById('quick');
      if (!quick) return;
      const items = Array.from(quick.querySelectorAll('.qk'));
      const delivBtn = items[2];
      if (!delivBtn) return;

      delivBtn.dataset.gxExpress = '1';
      delivBtn.dataset.act = 'express';
      const labelEl = delivBtn.querySelector('span:last-child, small, b, div:last-child');
      if (labelEl && labelEl.textContent.trim() === 'Đồ ăn') {
        labelEl.textContent = 'Giao hàng';
      }
    } finally {
      running = false;
    }
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#quick .qk');
    if (!btn) return;
    const items = Array.from(document.querySelectorAll('#quick .qk'));
    if (btn.dataset.gxExpress === '1' || btn.dataset.act === 'express' || items.indexOf(btn) === 2) {
      e.stopImmediatePropagation();
      const hub = document.getElementById('gnFoodHub');
      if (hub) hub.hidden = true;
      if (typeof window.openGoNowExpress === 'function') window.openGoNowExpress();
      else if (typeof window.openGoExpress === 'function') window.openGoExpress();
    }
  }, true);

  setTimeout(syncDeliveryBtn, 150);
})();
/* ================= CHỐNG TREO KHI BẤM GỢI Ý & GẮN NÚT THU GỌN BẢNG CHỌN XE ================= */
(function safeRideQuoteEnhance() {
  if (document.getElementById('gnSafeQuoteCss')) return;

  const st = document.createElement('style');
  st.id = 'gnSafeQuoteCss';
  st.textContent = `
    /* Mobile: cố định bảng chọn xe sát ngay trên thanh menu dưới cùng (64px) */
    @media (max-width: 768px) {
      .gfQuoteSheet, .gfPinSheet, .grbQuoteSheet, [class*="QuoteSheet"] {
        position: fixed !important;
        left: 0 !important;
        right: 0 !important;
        bottom: 64px !important;
        top: auto !important;
        margin: 0 !important;
        max-height: calc(100dvh - 135px) !important;
        overflow-y: auto !important;
        border-radius: 20px 20px 0 0 !important;
        background: #ffffff !important;
        box-shadow: 0 -8px 24px rgba(15, 23, 42, 0.15) !important;
        padding: 10px 16px 14px !important;
        z-index: 45 !important;
        transition: transform 0.28s ease !important;
      }
      .gfQuoteSheet.isCollapsed, .gfPinSheet.isCollapsed,
      .grbQuoteSheet.isCollapsed, [class*="QuoteSheet"].isCollapsed {
        transform: translateY(calc(100% - 52px)) !important;
        overflow: hidden !important;
      }
    }

    /* Desktop: giữ nguyên trong khung dưới Header xanh GoNow, không đè Header */
    @media (min-width: 769px) {
      .gfQuoteSheet.isCollapsed > *:not(.gnSheetToggleBar):not(:nth-child(2)),
      .grbQuoteSheet.isCollapsed > *:not(.gnSheetToggleBar):not(:nth-child(2)),
      [class*="QuoteSheet"].isCollapsed > *:not(.gnSheetToggleBar):not(:nth-child(2)) {
        display: none !important;
      }
    }

    .gnSheetToggleBar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 2px 0 8px;
      cursor: pointer;
      user-select: none;
    }
    .gnSheetTogglePill {
      background: #f1f5f9;
      color: #0f172a;
      border: 1px solid #cbd5e1;
      border-radius: 999px;
      padding: 4px 12px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
  `;
  document.head.appendChild(st);

  // Chỉ xử lý đúng 1 lần sau thao tác click của người dùng (không chạy ngầm)
  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('.gnSheetToggleBar');
    if (toggle) {
      const sheet = toggle.parentElement;
      if (!sheet) return;
      const collapsed = sheet.classList.toggle('isCollapsed');
      const pill = toggle.querySelector('.gnSheetTogglePill');
      if (pill) pill.textContent = collapsed ? '▲ Mở bảng chọn xe' : '▼ Thu gọn xem bản đồ';
      return;
    }

    setTimeout(() => {
      const sheet = document.querySelector('.gfQuoteSheet, .gfPinSheet, .grbQuoteSheet, [class*="QuoteSheet"]');
      if (!sheet || sheet.dataset.gnBarDone) return;
      sheet.dataset.gnBarDone = '1';

      const bar = document.createElement('div');
      bar.className = 'gnSheetToggleBar';
      bar.innerHTML = `
        <span style="width:42px;height:4px;border-radius:99px;background:#cbd5e1;display:inline-block;"></span>
        <button type="button" class="gnSheetTogglePill">▼ Thu gọn xem bản đồ</button>
      `;
      sheet.prepend(bar);
    }, 150);
  });
})();