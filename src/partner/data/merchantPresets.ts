import { PartnerFoodItem } from '../types';

export const HCMC_DISTRICTS = [
  'Quận 1',
  'Quận 3',
  'Quận 5',
  'Quận 7',
  'Quận 10',
  'Bình Thạnh',
  'Phú Nhuận',
  'Tân Bình',
  'Thủ Đức',
  'Gò Vấp'
];

export const CUISINE_CATEGORIES = [
  'Cơm',
  'Món nước',
  'Đồ uống',
  'Ăn vặt',
  'Pizza & Burger',
  'Tráng miệng',
  'Món chay'
];

export const FOOD_ORDER_STEPS = [
  'Chờ quán xác nhận',
  'Quán đang chuẩn bị món',
  'Tài xế đang lấy món',
  'Đang giao đến khách',
  'Hoàn thành'
];

export const COVER_PRESETS = [
  { id: 'cover_1', label: 'Mâm cơm truyền thống', url: '/images/hero/1.jpg' },
  { id: 'cover_2', label: 'Đồ ăn nhanh & Burger', url: '/images/hero/2.jpg' },
  { id: 'cover_3', label: 'Trà sữa & Cà phê', url: '/images/hero/3.jpg' },
  { id: 'cover_4', label: 'Ẩm thực đường phố', url: '/images/cat/1.jpg' },
  { id: 'cover_5', label: 'Món nước đậm đà', url: '/images/cat/2.jpg' },
  { id: 'cover_6', label: 'Tráng miệng & Bánh', url: '/images/cat/6.jpg' }
];

export const DISH_IMAGE_PRESETS = [
  { label: 'Cơm phần', url: '/images/cat/1.jpg' },
  { label: 'Phở / Bún', url: '/images/cat/2.jpg' },
  { label: 'Trà & Cà phê', url: '/images/cat/3.jpg' },
  { label: 'Ăn vặt', url: '/images/cat/4.jpg' },
  { label: 'Burger & Gà', url: '/images/cat/5.jpg' },
  { label: 'Tráng miệng', url: '/images/cat/6.jpg' },
  { label: 'Món chay', url: '/images/cat/7.jpg' }
];

export const BANK_OPTIONS = [
  'Vietcombank',
  'Techcombank',
  'ACB',
  'MB Bank',
  'VPBank',
  'BIDV',
  'TPBank',
  'Sacombank'
];

export function formatVnd(amount: number | string | undefined): string {
  return Number(amount || 0).toLocaleString('vi-VN') + 'đ';
}

export function getCategoryStarterDishes(
  mainCat: string,
  partnerId: string,
  storeId: number,
  shopName: string
): PartnerFoodItem[] {
  const baseId = Number(String(Date.now()).slice(-6));
  const templates: Record<string, Array<{ name: string; price: number; oldPrice?: number; desc: string; img: string }>> = {
    'Cơm': [
      {
        name: 'Cơm Tấm Sườn Nướng Bì Chả',
        price: 52000,
        oldPrice: 62000,
        desc: 'Sườn cốt lết nướng mật ong thơm mềm, kèm bì, chả trứng và nước mắm kẹo chua ngọt.',
        img: '/images/cat/1.jpg'
      },
      {
        name: 'Cơm Gà Xối Mỡ Giòn Rụm',
        price: 49000,
        oldPrice: 58000,
        desc: 'Đùi gà góc tư chiên giòn vàng ươm ăn kèm cơm chiên tỏi và canh cải xanh.',
        img: '/images/hero/1.jpg'
      },
      {
        name: 'Trà Tắc Mật Ong Giải Nhiệt',
        price: 18000,
        desc: 'Tắc tươi vắt trong ngày hòa quyện mật ong nguyên chất mát lạnh.',
        img: '/images/cat/3.jpg'
      }
    ],
    'Đồ uống': [
      {
        name: 'Trà Sữa Ô Long Nướng Kem Cheese',
        price: 45000,
        oldPrice: 55000,
        desc: 'Hương trà ô long rang thơm đậm kết hợp lớp kem phô mai mặn béo.',
        img: '/images/cat/3.jpg'
      },
      {
        name: 'Trà Đào Cam Sả Thanh Mát',
        price: 42000,
        oldPrice: 49000,
        desc: 'Trà đen ủ lạnh cùng miếng đào giòn ngọt và hương sả tươi dịu nhẹ.',
        img: '/images/hero/3.jpg'
      },
      {
        name: 'Cà Phê Sữa Đá Sài Gòn',
        price: 32000,
        desc: 'Cà phê phin nguyên chất đậm vị kết hợp sữa đặc béo ngậy.',
        img: '/images/cat/6.jpg'
      }
    ],
    'Món nước': [
      {
        name: 'Phở Bò Tái Nạm Đặc Biệt',
        price: 65000,
        oldPrice: 75000,
        desc: 'Nước dùng hầm xương 12 giờ thanh ngọt tự nhiên, thịt bò tái mềm tươi ngon.',
        img: '/images/cat/2.jpg'
      },
      {
        name: 'Bún Bò Huế Giò Heo Chả Cua',
        price: 59000,
        desc: 'Đậm đà hương sả ruốc Huế truyền thống, đầy đủ giò heo, nạm bò và chả cua.',
        img: '/images/hero/1.jpg'
      }
    ],
    'Pizza & Burger': [
      {
        name: 'Burger Bò Phô Mai 2 Tầng + Khoai Chiên',
        price: 79000,
        oldPrice: 95000,
        desc: 'Bò Úc nướng lửa hồng kẹp phô mai Cheddar tan chảy và sốt đặc biệt.',
        img: '/images/cat/5.jpg'
      },
      {
        name: 'Gà Rán Giòn Cay (2 Miếng)',
        price: 69000,
        desc: 'Lớp vỏ giòn tan chuẩn vị, thịt gà mọng nước bên trong.',
        img: '/images/hero/2.jpg'
      }
    ]
  };

  const selected = templates[mainCat] || [
    {
      name: `${mainCat} Đặc Biệt ${shopName}`,
      price: 49000,
      oldPrice: 59000,
      desc: `Món bán chạy nhất tại ${shopName}, chế biến tươi nóng mỗi ngày khi nhận đơn.`,
      img: '/images/cat/1.jpg'
    },
    {
      name: `Combo Tiết Kiệm ${mainCat}`,
      price: 69000,
      oldPrice: 82000,
      desc: `Phần ăn đầy đủ kèm nước uống mát lạnh, phù hợp bữa trưa văn phòng.`,
      img: '/images/cat/4.jpg'
    }
  ];

  return selected.map((item, idx) => ({
    id: baseId + idx + 1,
    name: item.name,
    cat: mainCat,
    price: item.price,
    oldPrice: item.oldPrice,
    desc: item.desc,
    img: item.img,
    rating: 5.0,
    partnerId,
    storeId,
    shop: shopName,
    isAvailable: true,
    menuGroup: idx === 0 ? 'Ưu đãi hôm nay' : 'Thực đơn quán'
  }));
}
