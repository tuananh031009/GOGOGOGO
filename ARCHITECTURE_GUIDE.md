# TÀI LIỆU KIẾN TRÚC & HƯỚNG DẪN TOÀN BỘ HỆ THỐNG GONOW

> **GoNow Super-App** là nền tảng mô phỏng siêu ứng dụng giao đồ ăn, đặt xe, đi chợ/Mall, đặt bàn nhà hàng, gửi quà tặng, đặt phòng khách sạn, ví điện tử & chat thời gian thực gồm **4 cổng riêng biệt**: **Khách hàng** (`/`), **Tài xế** (`/driver`), **Đối tác Nhà hàng** (`/partner`) và **Quản trị** (`/admin`).

---

## 1. SƠ ĐỒ KIẾN TRÚC TỔNG THỂ (ARCHITECTURE DIAGRAM)

### 1.1. Sơ đồ hệ thống 4 cổng & hạ tầng dùng chung

```text
                       ┌───────────────────────────────────────────────┐
                       │          NGƯỜI DÙNG / TRÌNH DUYỆT             │
                       └───────┬───────────┬────────────┬──────────┬───┘
                               │           │            │          │
       ┌───────────────────────▼──┐  ┌─────▼──────┐  ┌──▼───────┐ ┌▼────────────┐
       │  KHÁCH HÀNG (/)          │  │ TÀI XẾ     │  │ ĐỐI TÁC  │ │ QUẢN TRỊ    │
       │  index.html              │  │ /driver    │  │ /partner │ │ /admin      │
       │  Vanilla JS (41 modules) │  │ React + TS │  │ React+TS │ │ Vanilla JS  │
       └───────────┬──────────────┘  └─────┬──────┘  └──┬───────┘ └──────┬──────┘
                   │                       │            │                │
       ┌───────────▼───────────────────────▼────────────▼────────────────▼──────┐
       │                    SERVER NODE.JS + VITE (server.js :3000)             │
       │  • Phục vụ tĩnh: /css, /js, /images, /video                            │
       │  • Vite SSR/Transform cho React portals: /driver.html, /partner.html   │
       │  • Chặn truy cập trực tiếp file cấu hình nhạy cảm (.env, server.js...) │
       └───────────────────────────────────┬────────────────────────────────────┘
                                           │
       ┌───────────────────────────────────▼────────────────────────────────────┐
       │                  TẦNG ĐỒNG BỘ & DỮ LIỆU THỜI GIAN THỰC                 │
       │                                                                        │
       │  1. Firebase (Auth + Firestore):                                       │
       │     orders / foods / users / driverApps / partnerApps / chats / config │
       │  2. LocalStorage (gonow_orders, gonow_foods, gonow_cart, gonow_user...)│
       │  3. BroadcastChannel ('gonow_realtime_chat_v1', storage events)        │
       │  4. Bản đồ & Định tuyến miễn phí: Leaflet + Carto/OSM + Nominatim/OSRM│
       └────────────────────────────────────────────────────────────────────────┘
```

### 1.2. Sơ đồ Mermaid (Hiển thị trực quan trên GitHub / VS Code / Markdown Preview)

```mermaid
flowchart TB
    User([Người dùng / Trình duyệt]) --> Server[server.js - Express :3000 + Vite Middleware]

    Server -->|"/"| Customer[index.html - Siêu ứng dụng Khách hàng]
    Server -->|"/driver"| Driver[driver.html -> src/driver/main.tsx]
    Server -->|"/partner"| Partner[partner.html -> src/partner/main.tsx]
    Server -->|"/admin"| Admin[admin.html -> js/admin.js]

    subgraph CoreCustomer["Kiến trúc Khách hàng (Nạp tuần tự)"]
        C1[config.js + data.js + storage.js + guard.js] --> C2[js/app/* Lõi: auth, food, ride, express, checkout]
        C2 --> C3[grab-superapp.js: Nav 4 tab, Quick 3D SVG, GoXu, Tin nhắn]
        C3 --> C4[grab-hubs.js: DineOut, GoMall, GoGift, GoStay]
        C3 --> C5[activity-orders-hub.js: Hoạt động & Theo dõi tài xế]
    end

    Customer --> CoreCustomer

    subgraph SyncLayer["Tầng Dữ liệu & Realtime"]
        LS[(LocalStorage)]
        BC[(BroadcastChannel)]
        FB[(Firebase Auth & Firestore)]
        OSM[(Leaflet + OSRM + Nominatim)]
    end

    CoreCustomer <--> SyncLayer
    Driver <--> SyncLayer
    Partner <--> SyncLayer
    Admin <--> SyncLayer
```

---

## 2. SƠ ĐỒ HOẠT ĐỘNG THEO TỪNG LUỒNG CHÍNH

### 2.1. Luồng khởi động Siêu ứng dụng Khách hàng (`index.html`)

Thứ tự nạp `<script>` trong `index.html` là **bắt buộc** vì các module phía sau kế thừa hàm/biến toàn cục và ghi đè nâng cấp giao diện từ các module phía trước:

```text
[1] Thư viện ngoài: Firebase Compat (App/Auth/Firestore) + Leaflet.js
        │
        ▼
[2] Cấu hình & Lõi nền:
    js/config.js (HERO_SLIDES, BANK, FIREBASE_CONFIG)
    ──▶ js/data.js (STORES, FOODS, VOUCHERS, VEHICLES, PLACES)
    ──▶ js/storage.js (load/save LocalStorage + đồng bộ Firestore dbMirror/dbRemote)
    ──▶ js/guard.js (Hệ thống chống spam 5 tầng)
        │
        ▼
[3] Nhóm lõi chức năng (js/app/):
    core-utils-state.js ──▶ ui-tabs-rails-hero.js ──▶ auth-account.js
    ──▶ food-store-cart-logic.js ──▶ ride-maps-route.js ──▶ checkout-drawer-modal.js
    ──▶ orders-home-actions.js ──▶ ... ──▶ app-init.js (Khởi chạy init())
        │
        ▼
[4] Nhóm nâng cấp UI & Bản vá (js/app/):
    ride-flow-4step.js + fix-ride-flow-ui.js (Đặt xe 4 bước + OSRM)
    ──▶ member-tier-system.js (Thường/VIP/SVIP) + express-page.js (GoExpress)
    ──▶ activity-orders-hub.js (Tab Hoạt động + Modal tiến độ đơn điệu)
    ──▶ food-hub.js + hero-fade-promo-cards.js (Hero Fade + Mua Ngay)
    ──▶ realtime-chat.js (Cầu nối chat Firestore + BroadcastChannel)
        │
        ▼
[5] Lớp Siêu Ứng Dụng Grab-Style (Chạy sau cùng):
    grab-superapp.js (Top Header Mobile/PC, Nav 4 tab dưới đáy, Quick 3D SVG,
                      Bảng Tất cả, Tài chính, Tin nhắn realtime, Tìm kiếm chung)
    ──▶ grab-hubs.js (Mở toàn màn hình cho Đi ăn nhà hàng, GoMall/Đi chợ,
                      Quà tặng 2 bước, Khách sạn GoStay)
```

### 2.2. Luồng đặt đơn / đặt xe & Đồng bộ 3 bên (Khách ↔ Tài xế ↔ Admin/Đối tác)

```text
[KHÁCH HÀNG] Chọn món / Đặt xe / Mua Mall / Gửi quà / Đặt phòng
     │
     ├─▶ Kiểm tra bảo mật 5 tầng (js/guard.js):
     │   (Gmail xác minh? Cooldown 45s? Tối đa 2 đơn chạy? Điểm uy tín? GPS/khoảng cách?)
     │
     ├─▶ Ghi đơn vào LocalStorage ('gonow_orders') + Đẩy lên Firestore ('orders/{id}')
     │   Trạng thái ban đầu: status = 0 (Chờ xác nhận / Đang tìm tài xế)
     │
     ▼
[ĐỒNG BỘ REALTIME] (storage event + Firestore onSnapshot + BroadcastChannel)
     │
     ├──▶ [TÀI XẾ - /driver] (src/driver/services/realtimeDispatch.ts & driver-dispatch.js)
     │    • Hiện modal đơn mới → Tài xế bấm "Nhận chuyến" (Firestore Transaction chống trùng)
     │    • Cập nhật status: 1 (Nhận đơn) → 2 (Đang đến) → 3 (Đang giao/chạy) → 4 (Hoàn tất)
     │
     ├──▶ [ĐỐI TÁC - /partner] & [ADMIN - /admin]
     │    • Theo dõi đơn hàng, doanh thu, thêm món mới (đồng bộ sang khách qua partner-foods-and-account-binding.js)
     │
     └──▶ [MÀN HÌNH HOẠT ĐỘNG - activity-orders-hub.js]
          • Tự động cập nhật thẻ tiến độ & ETA đơn điệu (không giật lùi)
          • Hiển thị bản đồ Leaflet (hoặc sơ đồ tuyến A→B), nút "Nhắn tin tài xế"
```

### 2.3. Luồng Chat Realtime giữa Khách – Tài xế – Quán

```text
Khách bấm "Tin nhắn" (Nav đáy) hoặc nút "Nhắn tin" ở Hoạt động
     │
     ▼
js/app/grab-superapp.js  ──gọi──▶  window.GoNowRealtimeChat (js/app/realtime-chat.js)
                                         │
           ┌─────────────────────────────┼─────────────────────────────┐
           ▼                             ▼                             ▼
    Firestore Collection          BroadcastChannel               LocalStorage
    chats/{roomId}/messages     'gonow_realtime_chat_v1'    'gonow_realtime_chats_v1'
    (Đồng bộ đa thiết bị)       (Đồng bộ tức thì nhiều tab)    (Bộ nhớ đệm offline)
                                         ▲
                                         │
                   src/shared/realtimeChat.ts (Driver & Partner App)
```

### 2.4. Luồng các Hub Dịch vụ Mới (`js/app/grab-hubs.js`)

```text
Quick Grid / All-Services Sheet (grab-superapp.js) ──routeService()──▶ GoNowHubs.openHub(id)
  │
  ├── 'dineout' (Đi ăn nhà hàng)
  │     └── Hub (Flash Sale, Bộ sưu tập, Quán gần)
  │           └── Chi tiết quán 7 tab (Voucher, Thực đơn, Nhận xét, Ảnh, Khoảnh khắc, Map, Tương tự)
  │                 └── Form đặt bàn (Dropdown Ngày/Giờ/Khách + Tên/SĐT/Ghi chú) ─▶ Lưu + Hoạt động
  │
  ├── 'mall' / 'mart' (GoMall & Đi chợ)
  │     └── Hub (Thứ 7 Nổ Deal, Danh mục, Thương hiệu, Lưới SKU)
  │           ├── Nút [+ Thêm] nhanh vào giỏ nổi dưới đáy
  │           └── Bấm vào thẻ ──▶ Trang chi tiết sản phẩm (PDP): Gallery, Phân loại,
  │                               Thông số, Số lượng, [Thêm vào giỏ] & [Mua ngay]
  │
  ├── 'gift' (Quà tặng 2 bước)
  │     └── Bước 1: Chọn hộp quà, mệnh giá, tên người nhận, lời chúc
  │           └── Bước 2 (gift_delivery): Nhập địa chỉ / Định vị GPS / Preset TP.HCM /
  │                                       Ghim trên bản đồ Leaflet + SĐT + Giờ giao ─▶ Tạo đơn giao quà
  │
  └── 'hotel' (Khách sạn GoStay)
        └── Hub (Lọc thành phố, Số đêm, Danh sách Resort/Khách sạn)
              └── Trang chi tiết (hotel_detail): Bộ ảnh, Chính sách, Tiện nghi SVG,
                                                 Bản đồ Leaflet, Chọn hạng phòng ─▶ Đặt phòng (+30 GoXu)
```

---

## 3. DANH MỤC & TÁC DỤNG CHI TIẾT TỪNG FILE

### 3.1. Thư mục gốc (`/`)

| File | Tác dụng & Cơ chế hoạt động |
| :--- | :--- |
| `package.json` | Khai báo các thư viện phụ thuộc (`express`, `firebase`, `leaflet`, `react`, `lucide-react`, `tailwindcss`, `vite`, `typescript`) và các lệnh chạy `dev`, `build`, `start`, `lint`. |
| `server.js` | Máy chủ Express cổng `3000`. Ở chế độ dev gắn `vite.middlewares` để biên dịch nóng React/TS cho `/driver` và `/partner`; phục vụ `index.html`, `admin.html`, tài nguyên tĩnh `/css`, `/js`, `/images`, `/video`; chặn truy cập các file cấu hình hệ thống. |
| `vite.config.ts` | Cấu hình Vite Build cho đa điểm vào (`driver.html` → `src/driver/main.tsx`, `partner.html` → `src/partner/main.tsx`), tích hợp React & Tailwind CSS v4, xuất bản build vào thư mục `dist/`. |
| `tsconfig.json` | Cấu hình trình biên dịch TypeScript kiểm tra kiểu cho mã nguồn trong `src/`. |
| `vercel.json` | Cấu hình triển khai tĩnh/rewrite đường dẫn khi host trên Vercel. |
| `.env.example` | Mẫu biến môi trường (không chứa khóa bí mật thật). |
| `index.html` | Điểm vào chính của **Siêu ứng dụng Khách hàng**: chứa khung Header tìm kiếm, Hero Carousel, Quick Grid, Thanh toán nhanh, các tab `#food`, `#ride`, `#orders`, `#account`, Bottom Sheet dịch vụ, Modal chi tiết & thứ tự nạp 50+ script. |
| `driver.html` | Khung HTML cho **Ứng dụng Tài xế** (nạp `src/driver/main.tsx` qua Vite). |
| `partner.html` | Khung HTML cho **Cổng Đối tác Nhà hàng** (nạp `src/partner/main.tsx` qua Vite). |
| `admin.html` | Trang **Quản trị Cửa hàng & Đối tác**: cổng đăng nhập quản trị, bảng điều khiển doanh thu/đơn hàng/thực đơn/voucher và ngăn kéo chỉnh sửa. |

---

### 3.2. Thư mục `js/` (Lõi nền, Dữ liệu, Bảo mật & Các cổng Admin/Legacy)

| File | Tác dụng & Cơ chế hoạt động |
| :--- | :--- |
| `js/config.js` | Chứa `HERO_SLIDES` (nội dung banner đầu trang), `BANK` (thông tin MB Bank để tạo VietQR chuyển khoản) và `FIREBASE_CONFIG` kết nối project Firebase `gonow-66519`. |
| `js/data.js` | Cơ sở dữ liệu mẫu ban đầu: danh sách `STORES` (14 quán), `FOODS` (món ăn + tùy chọn/topping), `VOUCHERS` (`FOOD10`, `FREESHIP`, `RIDE15`), `VEHICLES` (`bike`, `car4`, `car7`), `PLACES` (địa điểm TP.HCM), `DRIVERS`. |
| `js/storage.js` | Bao bọc đọc/ghi `localStorage` an toàn (`load`/`save`) và tự động phản chiếu 2 chiều lên Firestore (`dbMirror`, `dbRemote`) cho `orders`, `foods`, `vouchers`, `settings`, `driverApps`, `partnerApps`. |
| `js/guard.js` | **Hệ thống chống spam / bom hàng 5 tầng**: (1) Gmail xác minh + `deviceId`, (2) Cooldown 45s/đơn, max 2 đơn chạy, max 10 đơn/24h, (3) Điểm uy tín `trustScore` trừ điểm và khóa khi hủy đơn liên tục, (4) Kiểm tra tọa độ & bán kính GPS, (5) Khớp quy tắc Firestore. |
| `js/app.js` | Bản tổng hợp đầy đủ (monolith gốc trước khi tách ra `js/app/*`), dùng làm nguồn tham chiếu/dự phòng. |
| `js/garb.js` | Đồng bộ số lượng món từ `#badge` sang nút giỏ hàng nổi `.gFabN`. |
| `js/express.js` | Điều phối/bảo vệ các trang độc lập của GoNow Express, tách luồng giao hàng riêng khỏi giao diện cũ. |
| `js/driver.js` | Xử lý trang đăng ký tài xế (chụp giấy tờ nén canvas, lưu `driverApps` vào Firestore + `localStorage`). |
| `js/driver-dispatch.js` | Bộ nhận & giữ đơn realtime qua Firestore Transaction cho luồng tài xế, chống 2 tài xế nhận trùng 1 đơn. |
| `js/kyc.js` | Hệ thống xác minh giấy tờ tài xế (CCCD/Bằng lái) trực tiếp trên trình duyệt: kiểm tra độ sáng/mờ ảnh camera và đối chiếu thông tin. |
| `js/partner.js` | Xử lý biểu mẫu đăng ký nhà hàng đối tác 4 bước (cơ sở, pháp lý, ngân hàng, xác nhận) lưu vào `partnerApps` & `partnerLocks`. |
| `js/admin-config.js` | Cấu hình xác thực riêng cho trang quản trị (`ADMIN_EMAILS`, mã quản trị demo). |
| `js/admin.js` | Logic chính của `admin.html`: đăng nhập Admin, thống kê doanh thu, quản lý trạng thái đơn hàng (`0→4`), thêm/sửa/ẩn món, chỉnh phí ship và quản lý mã giảm giá. |
| `js/admin-partners.js` | Bổ sung tab "Nhà hàng" và duyệt hồ sơ tài xế/đối tác ngay trong giao diện `admin.html`. |

---

### 3.3. Thư mục `js/app/` (41 Module của Siêu ứng dụng Khách hàng)

#### Nhóm A: Lõi ứng dụng, Tài khoản & Tìm kiếm
| File | Tác dụng |
| :--- | :--- |
| `core-utils-state.js` | Định nghĩa hàm tiện ích (`$`, `money`, `esc`, `norm`), khởi tạo Firebase Auth, các biến trạng thái toàn cục (`cart`, `orders`, `user`, `trip`) và danh sách `QUICK` ban đầu. |
| `ui-tabs-rails-hero.js` | Điều khiển Toast thông báo, chuyển tab (`showTab`), cuộn ngang (`.rail`) và logic cơ bản cho Hero Carousel. |
| `auth-account.js` | Giao diện & xử lý Đăng nhập, Đăng ký, Xác minh Email, Đổi tên/Đổi mật khẩu trong tab Tài khoản, Đăng xuất. |
| `account-sync-vouchers-places-schedule.js` | Đồng bộ giỏ hàng theo tài khoản (`users/{uid}`), kiểm tra điều kiện áp dụng voucher, quản lý địa điểm đã lưu (Nhà/Công ty) và hẹn giờ đặt xe. |
| `app-init.js` | Hàm `init()` khởi chạy toàn bộ ứng dụng sau khi các module lõi đã nạp xong. |
| `events-and-live-refresh.js` | Gắn sự kiện `click`/`input`/`keydown` toàn cục và lắng nghe sự kiện `storage`/`gn-remote` để tự làm mới UI khi dữ liệu thay đổi. |
| `search-no-jump.js` | Bộ tìm kiếm trên header: tìm quán và món ăn, hiển thị kết quả dạng dropdown nổi ngay dưới ô tìm kiếm mà không làm nhảy bố cục trang. |
| `fix-search-scroll-and-carousel.js` | Chống giật cuộn trang khi gõ vào ô tìm kiếm và xuất `window.__gnOrigScrollTo`. |
| `fix-search-jump-and-banner-border.js` | Xử lý triệt để lỗi nhảy trang khi gõ phím trên mobile và gỡ viền thừa quanh banner. |
| `hide-what-to-eat-section.js` | Ẩn khối "Hôm nay ăn gì?" cũ khỏi trang chủ để ưu tiên giao diện siêu ứng dụng gọn hơn. |
| `fix-bottom-whitespace.js` | Loại bỏ khoảng trắng dư thừa ở cuối trang. |

#### Nhóm B: Đặt đồ ăn, Cửa hàng, Giỏ hàng & Thành viên
| File | Tác dụng |
| :--- | :--- |
| `food-store-cart-logic.js` | Lọc/sắp xếp món ăn, tính khoảng cách & phí ship từ quán tới khách, tính giá theo tùy chọn/topping, thêm/sửa/xóa giỏ hàng. |
| `checkout-drawer-modal.js` | Ngăn kéo giỏ hàng bên phải, hộp thoại thanh toán, bản đồ chọn địa chỉ giao hàng, áp mã giảm giá và tạo mã QR VietQR. |
| `orders-home-actions.js` | Hàm xác nhận đặt đơn (gọi `guard.js`), render trang chủ (`renderHome`) và bảng `actions` trung tâm (`data-act="..."`). |
| `ui-stores-nav-effects-filters.js` | Vẽ lưới Quảng Cáo Cửa Hàng, điều khiển menu dọc mobile, hiệu ứng bay vào giỏ hàng và bộ lọc món. |
| `food-detail-page.js` | Trang chi tiết món ăn cơ bản (chọn số lượng, ghi chú, thêm giỏ). |
| `fix-product-detail-page.js` | Nâng cấp trang chi tiết món ăn thành màn hình riêng có chọn biến thể, sao chép mã giảm giá và gợi ý món liên quan. |
| `fix-detail-add-to-cart.js` | Vá lỗi thêm vào giỏ từ trang chi tiết món, hiển thị popup xác nhận và mở ngăn kéo giỏ hàng. |
| `food-hub.js` | Dữ liệu `window.GN_FAMOUS_BRANDS` (10 thương hiệu lớn như Jollibee, KFC, Highlands, Phúc Long...), Food Hub toàn màn hình và trang chi tiết cửa hàng `openGoNowMerchantDetail()`. |
| `hero-fade-promo-cards.js` | Nâng cấp **Hero Carousel sang hiệu ứng crossfade GPU mượt (chống giật chữ)** và gắn dãy thẻ **"Mua Ngay"** ngay dưới thanh thanh toán trang chủ. |
| `favorites-page.js` | Trang "Món yêu thích" độc lập (xem món đã thả tim, bỏ tim, thêm nhanh vào giỏ). |
| `partner-foods-and-account-binding.js` | Tự động đồng bộ món mới do đối tác đăng tải lên trang chủ khách hàng và liên kết tài khoản tài xế/cửa hàng. |
| `member-tier-system.js` | Hệ thống hạng thành viên **Thường / VIP (50K) / SVIP (150K)** với quyền lợi giảm giá, freeship và thanh toán nâng cấp qua QR chuyển khoản. |

#### Nhóm C: Đặt xe (GoBike / GoCar) & Giao hàng GoExpress
| File | Tác dụng |
| :--- | :--- |
| `ride-maps-route.js` | Xử lý bản đồ Leaflet + OpenStreetMap, định vị GPS, gợi ý địa chỉ và tính đường đi OSRM cơ bản. |
| `ride-flow-4step.js` | Luồng đặt xe 4 bước chuẩn Grab: Chọn dịch vụ → Tìm điểm đón/đến → Ghim bản đồ → Xem báo giá & Đặt xe. |
| `fix-ride-flow-ui.js` | Tích hợp tìm kiếm địa chỉ Nominatim API và vẽ tuyến đường OSRM miễn phí trực tiếp lên bản đồ Leaflet tại TP.HCM. |
| `fix-ride-fullscreen-map.js` | Tự động căn chỉnh bản đồ đặt xe tràn toàn màn hình trên điện thoại. |
| `ride-sheet-toggle.js` | Hỗ trợ vuốt lên/xuống (bottom sheet) mượt mà trên màn hình chọn điểm và báo giá đặt xe. |
| `ride-anti-spam.js` | Chặn đặt nhiều chuyến xe song song và chống spam nút đặt xe. |
| `ride-button-ripple.js` | Thêm hiệu ứng gợn sóng (ripple) khi bấm nút trên giao diện đặt xe. |
| `ride-success-popup.js` | Popup thông báo "Đặt xe thành công" kèm hiệu ứng vòng tròn xác nhận. |
| `ride-connect-orders-admin.js` | Kết nối đơn đặt xe từ luồng 4 bước vào `gonow_orders`, Admin và Firestore. |
| `ride-simulation-driver-tracking.js` | Bộ nội suy tọa độ xe chạy dọc tuyến đường (`rideSim`, `ridePos`, `rideGeo`, `etaText`) và hồ sơ tài xế. |
| `ride-live-driver-animation.js` | Cập nhật vị trí marker tài xế mượt mà trên bản đồ OpenStreetMap không nháy lại toàn màn hình. |
| `express-core-shortcut.js` | Phần 1 của GoExpress: cấu hình dịch vụ giao hàng hỏa tốc, hàm địa chỉ ngược và lối tắt. |
| `express-page.js` | Phần 2 của GoExpress: trang đặt giao hàng `openExpressPage()` với bản đồ chọn 2 đầu, bắt buộc chụp/chọn ảnh kiện hàng, gửi đơn cho tài xế. |
| `express-member-badge-sync.js` | Phần 3 của GoExpress: đồng bộ huy hiệu thành viên trên header và màn hình tài khoản. |

#### Nhóm D: Siêu Ứng Dụng Grab-Style, Hoạt động, Chat Realtime & Các Hub Dịch vụ Mới
| File | Tác dụng |
| :--- | :--- |
| `grab-superapp.js` | **Bộ điều khiển Super-App chính**: Dựng Header Mobile (`[Scan] [Tìm kiếm] [GoXu] [Avatar]`), Thanh Tab 4 mục cố định dưới đáy (`Trang chủ`, `Hoạt động`, `Tài chính`, `Tin nhắn`), lưới **Quick Grid 10 dịch vụ icon 3D SVG** trượt mượt 2 trang, bảng **Tất cả dịch vụ**, ví **GoPay & GoXu**, khung **Tin nhắn realtime** và **Bản đồ TP.HCM**. |
| `grab-hubs.js` | **4 Hub dịch vụ chuyên sâu theo phong cách Grab**: (1) *Đi ăn nhà hàng* (Hub + Bộ sưu tập + Chi tiết 7 tab + Lightbox + Form đặt bàn chọn ngày/giờ/khách), (2) *GoMall & Đi chợ* (Hub + Trang chi tiết sản phẩm PDP có chọn biến thể & Mua ngay), (3) *Quà tặng* (2 bước: chọn quà/lời chúc → chọn vị trí giao hàng trên bản đồ Leaflet & định vị GPS), (4) *Khách sạn GoStay* (Hub + Trang chi tiết phòng/tiện nghi/bản đồ + đặt phòng). |
| `activity-orders-hub.js` | **Tab Hoạt động kiểu Grab**: Lọc theo *Tất cả / Di chuyển / Đồ ăn & Quà / Đặt bàn & Khách sạn*, chuyển đổi *Đang diễn ra / Lịch sử*, thanh tiến độ đơn điệu đồng bộ chính xác (không giật lùi), modal *Theo dõi tiến độ tài xế* với bản đồ Leaflet / tuyến A→B và nút mở thẳng phòng chat tài xế. |
| `realtime-chat.js` | **Cầu nối Chat Realtime**: Lưu và đồng bộ tin nhắn qua Firestore (`chats/{roomId}/messages`), `BroadcastChannel` (giữa nhiều tab cùng trình duyệt) và `localStorage`, hỗ trợ gửi tin nhắn giữa Khách, Tài xế và Quán. |

---

### 3.4. Thư mục `src/` (Ứng dụng React + TypeScript cho Tài xế & Đối tác)

#### `src/shared/`
| File | Tác dụng |
| :--- | :--- |
| `realtimeChat.ts` | Module TypeScript dùng chung cho app Tài xế & Đối tác để gửi/nhận tin nhắn realtime với app Khách hàng qua Firestore + BroadcastChannel + LocalStorage. |

#### `src/driver/` (Ứng dụng Tài xế `/driver`)
| File | Tác dụng |
| :--- | :--- |
| `main.tsx` | Điểm khởi chạy React mount `App.tsx` vào `driver.html`. |
| `App.tsx` | Điều phối tổng thể app Tài xế: kiểm tra hồ sơ onboarding, bật/tắt trạng thái trực tuyến, quản lý các tab (`Trang chủ`, `Thu nhập`, `Thưởng`, `Tài khoản`) và hộp thoại chat khách hàng. |
| `types.ts` | Định nghĩa kiểu TypeScript cho tài xế, chuyến đi, đơn hàng và thu nhập. |
| `index.css` | CSS Tailwind riêng cho giao diện Tài xế. |
| `components/MobilePhoneFrame.tsx` | Khung giả lập màn hình điện thoại khi mở cổng tài xế trên PC. |
| `components/TopStatsBar.tsx` | Thanh thống kê thu nhập trong ngày, tỷ lệ nhận chuyến và nút Bật/Tắt hoạt động. |
| `components/SimulatedHcmcMap.tsx` | Bản đồ khu vực TP.HCM hiển thị vị trí tài xế, điểm đón và điểm trả khách. |
| `components/IncomingOrderModal.tsx` | Modal đổ chuông báo đơn mới (GoBike/GoCar/GoFood/GoGift) với nút Nhận đơn / Bỏ qua. |
| `components/ActiveTripFlow.tsx` | Luồng xử lý chuyến đang chạy từng bước (`Đến điểm đón` → `Đã đón/lấy hàng` → `Hoàn tất`) kèm nút chat trực tiếp với khách. |
| `components/BottomNav.tsx` | Thanh điều hướng dưới đáy của app Tài xế. |
| `components/EarningsTab.tsx` | Màn hình thống kê doanh thu ngày/tuần và lịch sử cuốc xe. |
| `components/RewardsTab.tsx` | Màn hình nhiệm vụ thưởng ngọc / thưởng doanh số tài xế. |
| `components/AccountTab.tsx` | Thông tin tài xế, phương tiện, hạng tài xế và cài đặt. |
| `components/DriverOnboarding.tsx` | Màn hình đăng ký & chờ duyệt hồ sơ tài xế mới. |
| `services/firebaseClient.ts` | Khởi tạo Firebase SDK cho phía Tài xế & Đối tác. |
| `services/realtimeDispatch.ts` | Lắng nghe đơn hàng mới từ Firestore/LocalStorage và cập nhật trạng thái đơn realtime về cho Khách hàng. |
| `data/mockHcmc.ts` | Dữ liệu khu vực TP.HCM, vùng heatmap nhân giá (`HEATMAP_ZONES`), nhãn phương tiện và hàm tạo đơn mô phỏng. |
| `hooks/useDriverStore.ts` | Hook quản lý toàn bộ state cho app Tài xế: xác thực Firebase, lắng nghe đơn realtime, nhận/nhả chuyến atomic, cập nhật tiến độ và chat. |

#### `src/partner/` (Cổng Đối tác Nhà hàng `/partner`)
| File | Tác dụng |
| :--- | :--- |
| `main.tsx` | Điểm khởi chạy React mount `App.tsx` vào `partner.html`. |
| `App.tsx` | Điều phối tổng thể cổng Đối tác (Onboarding nhà hàng mới hoặc Dashboard quản lý quán). |
| `types.ts` | Định nghĩa kiểu TypeScript cho gian hàng, món ăn, đơn đặt bàn/giao món của Đối tác. |
| `index.css` | CSS Tailwind riêng cho cổng Đối tác. |
| `components/MerchantDashboard.tsx` | Bảng điều khiển quán: nhận/duyệt đơn món mới, quản lý thực đơn (thêm món mới đồng bộ ra trang chủ khách), theo dõi doanh thu và chat với khách. |
| `components/MerchantOnboarding.tsx` | Luồng đăng ký mở gian hàng GoFood Partner. |
| `components/StorefrontPreview.tsx` | Xem trước giao diện cửa hàng như cách khách hàng nhìn thấy trên ứng dụng. |
| `data/merchantPresets.ts` | Danh sách quận TP.HCM, danh mục ẩm thực và thực đơn mẫu khởi tạo theo loại hình quán. |
| `hooks/useMerchantStore.ts` | Hook quản lý state cổng Đối tác: lưu cửa hàng (`gonow_partners`), đồng bộ món ăn (`gonow_partner_foods`) và đọc/cập nhật đơn hàng (`gonow_orders`). |

---

### 3.5. Thư mục `css/` & `css/style/` (Giao diện & Thứ tự ưu tiên)

| File | Tác dụng |
| :--- | :--- |
| `css/grab.css` | Bộ giao diện gốc mang phong cách Grab (header, thanh tìm kiếm, nút nổi, thẻ món ăn/quán, responsive mobile). |
| `css/admin.css` | Giao diện trang quản trị `admin.html` (sidebar, bảng dữ liệu, modal/panel). |
| `css/driver.css` | Giao diện bổ sung cho trang đăng ký tài xế legacy. |
| `css/partner.css` | Giao diện bổ sung cho trang đăng ký đối tác legacy. |
| `css/style/base-theme-layout.css` | Biến màu (`--brand: #0052cc`), font chữ, reset layout và lưới cơ bản. |
| `css/style/typography-buttons-account-orders.css` | Kiểu chữ, các loại nút chuẩn, layout trang Tài khoản và Đơn hàng gốc. |
| `css/style/food-card-address-map-account-page.css` | Thẻ món ăn, thẻ địa chỉ, bản đồ nhỏ và khối thông tin tài khoản. |
| `css/style/mobile-header-filters-vouchers-tracking.css` | Tối ưu header mobile, thanh chip lọc, hiển thị voucher và khung theo dõi cũ. |
| `css/style/mobile-fixes-carousel-banner.css` | Sửa lỗi tràn màn hình ngang, căn chỉnh banner và carousel trên điện thoại. |
| `css/style/ride-animations-driver-map.css` | Animation xe chạy, pin bản đồ và đường đi tuyến xe. |
| `css/style/ride-flow-4step-base.css` | Bố cục luồng đặt xe 4 bước. |
| `css/style/ride-grab-ui.css` | Giao diện đặt xe kiểu Grab (bảng chọn xe, giá cước, thanh kéo bottom sheet). |
| `css/style/popups-gps-ride-success.css` | Popup xác nhận GPS và popup đặt xe thành công. |
| `css/style/product-detail-page.css` | Giao diện trang chi tiết món ăn (ảnh lớn, nút chọn topping, thanh đặt món). |
| `css/style/member-and-goexpress.css` | Giao diện gói thành viên VIP/SVIP và dịch vụ giao hàng GoExpress. |
| `css/style/food-hub.css` | Giao diện Food Hub và trang chi tiết thương hiệu lớn. |
| `css/style/hero-fade-promo-cards.css` | **Hiệu ứng Crossfade Hero Carousel mượt không giật chữ** + dãy thẻ quảng cáo **Mua Ngay**. |
| `css/style/activity-orders-hub.css` | Giao diện **Tab Hoạt động** kiểu Grab (timeline A→B, thanh tiến độ live, chip tài xế, modal tracking). |
| `css/style/grab-superapp.css` | Giao diện **Super-App GoNow**: Header mobile Grab (Scan/Search/GoXu/Avatar), Quick Grid 3D SVG to & trượt mượt, thanh điều hướng 4 tab cố định dưới đáy (cả PC & Mobile), Ví GoPay, Chat realtime. |
| `css/style/grab-hubs.css` | Giao diện cho **4 Hub dịch vụ**: Đi ăn nhà hàng (7 tab chi tiết + form đặt bàn dropdown), GoMall & Đi chợ (thêm trang chi tiết sản phẩm PDP), Quà tặng (2 bước + bản đồ chọn nơi giao), Khách sạn GoStay (thêm trang chi tiết hạng phòng, tiện nghi, bản đồ). |

---

## 4. CẤU TRÚC LƯU TRỮ DỮ LIỆU (LOCALSTORAGE & FIRESTORE)

| Khóa LocalStorage / Collection Firestore | Dữ liệu lưu trữ |
| :--- | :--- |
| `gonow_orders` / `orders/{id}` | Toàn bộ đơn đồ ăn, chuyến xe, đơn giao hàng GoExpress, đơn GoMall, đơn giao Quà tặng (`serviceTag: 'gift'`), đặt bàn (`'dineout'`), đặt phòng (`'hotel'`). |
| `gonow_foods` / `foods/{id}` | Danh sách món ăn hiển thị (gồm món mặc định + món do Admin/Partner thêm mới). |
| `gonow_cart` & `gonow_cartstore` | Giỏ hàng hiện tại của khách và ID quán đang chọn. |
| `gonow_user` / `users/{uid}` | Thông tin tài khoản đang đăng nhập, giỏ hàng đồng bộ, hạng thành viên, lịch sử GoXu. |
| `gonow_superapp_v1` | Trạng thái Super-App: số dư ví GoPay, số dư GoXu, thông báo, danh sách yêu thích (quán, Mall, quà, khách sạn), lịch sử đặt bàn & check-in. |
| `gonow_realtime_chats_v1` / `chats/{roomId}` | Phòng chat và lịch sử tin nhắn realtime giữa Khách ↔ Tài xế ↔ Quán. |
| `gonow_driverapps` / `driverApps/{id}` | Hồ sơ đăng ký tài xế chờ Admin duyệt. |
| `gonow_partnerapps` / `partnerApps/{id}` | Hồ sơ đăng ký đối tác nhà hàng chờ Admin duyệt. |

---

## 5. CÁCH CHẠY & KIỂM TRA HỆ THỐNG

- **Chạy môi trường phát triển (cổng 3000):** `npm run dev` → Mở `http://localhost:3000/` (Khách), `/driver` (Tài xế), `/partner` (Đối tác), `/admin` (Quản trị).
- **Biên dịch & kiểm tra TypeScript (cho phần React Driver & Partner):** `npm run build` hoặc `npm run lint`.
- **Kiểm tra cú pháp các file JS khách hàng:** `node --check js/app/grab-superapp.js js/app/grab-hubs.js js/app/activity-orders-hub.js`.
