<div align="center">

# 🌆 Mini Ho Chi Minh 3D

### Cả Sài Gòn thu nhỏ trong trình duyệt: Metro, buýt sông, xe buýt, máy bay, tất cả đều chạy theo thời gian thực.
**Bản đồ 3D mã nguồn mở về giao thông TP.HCM, do cộng đồng cùng xây.**

*An open-source, real-time 3D miniature of Ho Chi Minh City's transit, built by the community and inspired by [Mini Tokyo 3D](https://github.com/nagix/mini-tokyo-3d).*

<a href="https://datnpq.github.io/mini-hochiminh-3d/"><img src="https://img.shields.io/badge/▶_CHƠI_NGAY-Live_Demo-e11d48?style=for-the-badge" alt="Live Demo"></a>
<a href="#-cùng-xây-sài-gòn-mini--contribute"><img src="https://img.shields.io/badge/🤝_Góp_một_tay-Contribute-22c55e?style=for-the-badge" alt="Contribute"></a>

[![GitHub stars](https://img.shields.io/github/stars/datnpq/mini-hochiminh-3d?style=social)](https://github.com/datnpq/mini-hochiminh-3d/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/datnpq/mini-hochiminh-3d?style=social)](https://github.com/datnpq/mini-hochiminh-3d/fork)
<br/>
[![Deploy](https://github.com/datnpq/mini-hochiminh-3d/actions/workflows/deploy.yml/badge.svg)](https://github.com/datnpq/mini-hochiminh-3d/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000.svg)](https://threejs.org/)
[![MapLibre GL](https://img.shields.io/badge/MapLibre_GL-v5-285aab.svg)](https://maplibre.org/)
[![Zero API Key](https://img.shields.io/badge/API_key-không_cần-f59e0b.svg)](#-tính-năng--features)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-22c55e.svg)](CONTRIBUTING.md)
[![Good first issues](https://img.shields.io/github/issues/datnpq/mini-hochiminh-3d/good%20first%20issue?label=good%20first%20issues&color=7c3aed)](https://github.com/datnpq/mini-hochiminh-3d/labels/good%20first%20issue)

<br/>

<a href="https://datnpq.github.io/mini-hochiminh-3d/"><img src="docs/assets/demo-map.gif" alt="Mini Ho Chi Minh 3D: bản đồ giao thông 3D thời gian thực" width="100%"></a>

<sub>Metro số 1, Saigon Waterbus và xe buýt chạy theo lịch trình mô phỏng (ICT, UTC+7). Bấm vào bất kỳ phương tiện nào để theo dõi.</sub>

</div>

---

## 🎮 Không chỉ xem: lái, đi bộ, bay khắp Sài Gòn

<table>
<tr>
<td width="50%"><img src="docs/assets/demo-drone.gif" alt="Lái drone quanh Landmark 81 và cầu Ba Son"><br/><b>🛸 Lái drone</b> vòng quanh Landmark 81, cầu Ba Son và sông Sài Gòn</td>
<td width="50%"><img src="docs/assets/demo-drive.gif" alt="Lái xe dạo phố Quận 1"><br/><b>🚗 Lái xe dạo phố</b> quanh Quận 1, Bến Thành, Thủ Thiêm bằng mẫu SUV 3D <b>scan từ xe thật</b></td>
</tr>
<tr>
<td><img src="docs/assets/explore-walk.jpg" alt="Đi bộ Nguyễn Huệ"><br/><b>🚶 Đi bộ</b> dọc phố đi bộ Nguyễn Huệ và Bến Bạch Đằng, ngước nhìn Bitexco</td>
<td><img src="docs/assets/explore-metro-ride.jpg" alt="Ngồi buồng lái Metro số 1"><br/><b>🚇 Ngồi buồng lái Metro số 1</b> chui hầm Bến Thành rồi băng qua cầu Sài Gòn</td>
</tr>
</table>

## 🗺️ Bộ sưu tập / Gallery

<table>
<tr>
<td width="50%"><img src="docs/assets/metro-line-1.jpg" alt="Metro số 1 trên cầu cạn"><br/><sub><b>Metro số 1</b> (Bến Thành → Suối Tiên): 14 ga, cầu cạn 3D</sub></td>
<td width="50%"><img src="docs/assets/waterbus-thu-thiem.jpg" alt="Saigon Waterbus"><br/><sub><b>Saigon Waterbus</b> men theo sông Sài Gòn</sub></td>
</tr>
<tr>
<td><img src="docs/assets/underground-ben-thanh.jpg" alt="Chế độ ngầm Bến Thành"><br/><sub><b>Chế độ ngầm</b>: nhìn xuyên lòng đất xuống ga ngầm Bến Thành</sub></td>
<td><img src="docs/assets/map-night.jpg" alt="Sài Gòn về đêm"><br/><sub><b>Sài Gòn về đêm</b>: ngày, hoàng hôn, đêm thay đổi theo đồng hồ mô phỏng</sub></td>
</tr>
<tr>
<td><img src="docs/assets/explore-drone.jpg" alt="Drone trên cầu Ba Son"><br/><sub><b>HUD phi công</b>: tốc độ, độ cao, la bàn, công trình gần nhất</sub></td>
<td><img src="docs/assets/map-overview.jpg" alt="Toàn cảnh"><br/><sub><b>Toàn cảnh</b>: radar trực tiếp, đếm phương tiện, song ngữ VI / EN</sub></td>
</tr>
</table>

---

## ✨ Tính năng / Features

| | |
|---|---|
| 🚇 **Metro số 1** | Đủ 14 ga Bến Thành – Suối Tiên (3 ga ngầm, 11 ga trên cao), cầu cạn 3D, đoàn tàu 3 toa |
| 🗺️ **Metro quy hoạch** | Tuyến 2, 3A, 4: bật lớp hiển thị và cho chạy thử tàu tương lai |
| ⛴️ **Saigon Waterbus** | Bạch Đằng → Bình An → Thanh Đa → Hiệp Bình Chánh → Linh Đông |
| 🚌 **Xe buýt & VinBus** | D4, 152, 109 (sân bay), 01 (Bến Thành – Chợ Lớn), xe buýt 2 tầng; mô phỏng kẹt xe giờ cao điểm và trời mưa |
| ✈️ **Sân bay Tân Sơn Nhất** | Máy bay 3D cất/hạ cánh 25R/25L, **dữ liệu ADS-B thật** (tự dự phòng theo lịch bay) |
| 🌦️ **Thời tiết & không khí** | Nhiệt độ, AQI/PM2.5, UV từ Open-Meteo kèm gợi ý đi lại; mưa 3D |
| 🏛️ **Du lịch & bãi xe** | Điểm tham quan, công viên, bãi giữ xe công cộng, chỉ đường tới ga gần nhất |
| 🎮 **4 chế độ khám phá** | Lái xe, đi bộ, ngồi Metro, drone: thành phố 3D dựng từ dữ liệu OpenStreetMap thật (đường, tòa nhà, công viên, sông) |
| 🆓 **Zero API key** | MapLibre + OpenFreeMap + Three.js. Hầu hết mô hình 3D dựng bằng code; xe của người chơi là bản scan 3D nén còn ~1,5 MB, chỉ tải khi bạn vào chế độ lái |

---

## 🤝 Cùng xây Sài Gòn mini / Contribute

> **Tầm nhìn:** một bản đồ 3D sống động của **toàn bộ** TP.HCM, nơi mỗi tuyến buýt, mỗi nhà ga, mỗi công trình quen thuộc đều do chính người Sài Gòn (và người thương Sài Gòn) góp vào.
>
> Hiện tại mới phủ được Quận 1, Quận 3, Bình Thạnh, Thủ Thiêm và một phần Thủ Đức. **Còn rất nhiều chỗ trống để bạn ghi tên mình lên bản đồ!**

### ⚡ Đóng góp đầu tiên chỉ mất ~10 phút

Không cần biết Three.js. Phần lớn dữ liệu chỉ là **mảng tọa độ** trong `src/data/`. Ví dụ thêm một tuyến buýt vào `src/data/buses.ts`:

```ts
{
  id: 'bus-56',
  code: '56',
  kind: 'bus',
  name: { vi: 'Tuyến 56 (Chợ Lớn – ĐH GTVT)', en: 'Route 56 (Cho Lon – UTC2)' },
  operator: { vi: 'Xe buýt TP.HCM', en: 'HCMC Bus' },
  color: '#0ea5e9',
  headwaySec: 900, startHour: 5, endHour: 21,
  cruiseSpeedKmh: 22, dwellSec: 25,
  stations: [
    { id: '56-01', code: '56-1', name: { vi: 'Bến xe Chợ Lớn', en: 'Cho Lon Bus Terminal' },
      coord: [106.6510, 10.7510], altitude: 1, elevationType: 'ground', lineIds: ['bus-56'] },
    // ...thêm các trạm [lng, lat]
  ],
  path: [ { coord: [106.6510, 10.7510], altitude: 1 }, /* ...tọa độ dọc tuyến đường */ ]
}
```

Lưu file là xe tự chạy trên bản đồ 2D lẫn 3D. 🎉

> 💡 Mẹo lấy tọa độ: chuột phải trên [openstreetmap.org](https://www.openstreetmap.org/) → *Show address*. Nhớ ghi theo thứ tự **`[kinh độ, vĩ độ]`** (lng, lat).

### 🧩 Việc đang cần người nhận

| Độ khó | Việc | Ở đâu |
|---|---|---|
| 🟢 Dễ | Thêm tuyến xe buýt TP.HCM thực tế (trạm + lộ trình) | `src/data/buses.ts` |
| 🟢 Dễ | Thêm điểm du lịch, chợ, bãi giữ xe | `src/data/tourism.ts` |
| 🟢 Dễ | Sửa tọa độ ga/trạm chưa chính xác, sửa bản dịch VI/EN | `src/data/*`, `src/data/i18n.ts` |
| 🟡 Vừa | Dựng công trình 3D: Bưu điện Thành phố, Nhà hát Lớn, Cầu Phú Mỹ, Cầu Thủ Thiêm, Nhà ga T3 Tân Sơn Nhất | `src/engine/ImmersiveLandmarks.ts` |
| 🟡 Vừa | Mở rộng thành phố 3D ra Chợ Lớn, Tân Sơn Nhất, Thủ Đức | `public/data/saigon-urban.json` |
| 🔴 Khó | Nhập dữ liệu GTFS mở / GPS xe buýt thời gian thực | `src/engine/Simulator.ts`, `LiveData.ts` |
| 🔴 Khó | Joystick cảm ứng mượt hơn, WebXR/VR, âm thanh môi trường | `src/engine/PlayerController.ts` |

👉 Xem chi tiết từng bước trong **[CONTRIBUTING.md](CONTRIBUTING.md)**, hoặc [mở Issue](https://github.com/datnpq/mini-hochiminh-3d/issues/new/choose) để đề xuất tuyến xe / công trình bạn muốn thấy.

**Không biết code?** Bạn vẫn giúp được rất nhiều:
- ⭐ **Star repo** để nhiều người biết đến dự án hơn
- 📸 Gửi ảnh tham khảo, tọa độ chính xác của nhà ga, trạm buýt, công trình
- 🐛 Báo lỗi hiển thị trên máy/điện thoại của bạn
- 📣 Chia sẻ lên group dev, group yêu Sài Gòn, Facebook, X, Threads...

---

## 🚀 Chạy cục bộ / Quick Start

```bash
git clone https://github.com/datnpq/mini-hochiminh-3d.git
cd mini-hochiminh-3d
npm install
npm run dev        # http://localhost:5173
```

| Lệnh | Việc |
|---|---|
| `npm run dev` | Dev server (có proxy ADS-B sẵn) |
| `npm test` | Unit test engine (Node 22+) |
| `npm run build` | Kiểm tra TypeScript + build production ra `dist/` |

### 🎮 Phím tắt chế độ Khám phá

| Phím / Controls | Chức năng / Action |
|---|---|
| `W` `A` `S` `D` / `↑` `↓` `←` `→` | Di chuyển, lái, rẽ |
| `Shift` | Tăng tốc, chạy, Drone Sport Mode |
| `Space` / `E` · `Q` / `C` | Bay lên, hạ độ cao (Drone) |
| Kéo chuột / vuốt | Xoay góc nhìn 360° |
| `ESC` | Về bản đồ tổng quan |

---

## 🏗️ Kiến trúc / Architecture

```mermaid
flowchart LR
  D["src/data/*<br/>Tuyến, ga, chuyến bay,<br/>du lịch, i18n"] --> S["TransitSimulator<br/>+ SimClock (ICT)"]
  L["LiveDataManager<br/>Open-Meteo · ADS-B"] --> H
  S --> M["MapController<br/>MapLibre + OpenFreeMap"]
  S --> T["ThreeTransitLayer<br/>3D trên bản đồ"]
  S --> W["ImmersiveWorld<br/>Thế giới 3D khám phá<br/>(lazy-load)"]
  O["saigon-urban.json<br/>OSM: đường, tòa nhà, sông"] --> W
  S --> H["HUD<br/>Radar · Điều khiển · VI/EN"]
```

```text
src/
├── data/        # 👈 Dễ đóng góp nhất: tuyến, ga, tọa độ, điểm du lịch, bản dịch
├── engine/      # Mô phỏng, MapLibre, Three.js, mô hình 3D, điều khiển người chơi
└── ui/          # HUD
public/data/     # Dữ liệu đô thị OSM đã xử lý sẵn cho thế giới 3D
workers/         # Cloudflare Worker proxy ADS-B (tùy chọn)
```

---

## ⭐ Star History

<a href="https://star-history.com/#datnpq/mini-hochiminh-3d&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=datnpq/mini-hochiminh-3d&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=datnpq/mini-hochiminh-3d&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=datnpq/mini-hochiminh-3d&type=Date" />
  </picture>
</a>

## 💛 Những người đã góp tay / Contributors

<a href="https://github.com/datnpq/mini-hochiminh-3d/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=datnpq/mini-hochiminh-3d" alt="Contributors" />
</a>

*Tên bạn có thể là người tiếp theo ở đây. Một PR thêm một trạm buýt cũng tính!* 🚏

---

## 🙏 Cảm ơn / Credits

- Cảm hứng từ [Mini Tokyo 3D](https://github.com/nagix/mini-tokyo-3d) của **Akihiko Kusanagi**.
- Bản đồ vector và dữ liệu tòa nhà từ [OpenFreeMap](https://openfreemap.org/) và cộng đồng [OpenStreetMap](https://www.openstreetmap.org/).
- Thời tiết và chất lượng không khí từ [Open-Meteo](https://open-meteo.com/); dữ liệu máy bay từ [adsb.lol](https://adsb.lol/).

Phát hành theo giấy phép [MIT](LICENSE).

<div align="center">
<br/>

**Nếu bạn thương Sài Gòn, hãy để lại một ⭐ nhé!**

<a href="https://datnpq.github.io/mini-hochiminh-3d/"><b>▶ Mở Mini Ho Chi Minh 3D</b></a>

</div>
