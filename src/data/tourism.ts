import type { TourismPoi } from '../types';

export const TOURISM_POIS: TourismPoi[] = [
  {
    id: 'poi-ben-thanh-market',
    category: 'landmark',
    name: { vi: 'Chợ Bến Thành', en: 'Ben Thanh Market' },
    description: {
      vi: 'Biểu tượng kiến trúc & ẩm thực truyền thống trung tâm Quận 1, kết nối trực tiếp ga ngầm Metro Bến Thành.',
      en: 'Iconic District 1 heritage market & street-food hub, directly connected to Ben Thanh Underground Metro Station.'
    },
    hours: { vi: '06:00 – 22:00 (Chợ đêm đến 23:00)', en: '06:00 – 22:00 (Night market til 23:00)' },
    coord: [106.698, 10.7725],
    indoor: true,
    district: { vi: 'Quận 1', en: 'District 1' }
  },
  {
    id: 'poi-independence-palace',
    category: 'landmark',
    name: { vi: 'Dinh Độc Lập', en: 'Independence Palace' },
    description: {
      vi: 'Di tích quốc gia đặc biệt giữa khuôn viên xanh mát, tham quan nội thất lịch sử bên trong tòa nhà.',
      en: 'Historic national landmark set in lush grounds with indoor exhibition halls.'
    },
    hours: { vi: '08:00 – 15:30', en: '08:00 – 15:30' },
    coord: [106.6953, 10.7769],
    indoor: true,
    district: { vi: 'Quận 1', en: 'District 1' }
  },
  {
    id: 'poi-notre-dame',
    category: 'landmark',
    name: { vi: 'Nhà thờ Đức Bà & Bưu điện TP', en: 'Notre-Dame Cathedral & Central Post Office' },
    description: {
      vi: 'Cụm kiến trúc Pháp cổ điển nổi tiếng tại Quảng trường Công xã Paris.',
      en: 'Classic French-colonial architectural ensemble at Paris Commune Square.'
    },
    hours: { vi: '07:30 – 18:00', en: '07:30 – 18:00' },
    coord: [106.6995, 10.7798],
    indoor: true,
    district: { vi: 'Quận 1', en: 'District 1' }
  },
  {
    id: 'poi-opera-house',
    category: 'landmark',
    name: { vi: 'Nhà hát Thành phố', en: 'Saigon Opera House' },
    description: {
      vi: 'Công trình nghệ thuật biểu diễn cổ điển nằm ngay trên ga ngầm Metro L1-02.',
      en: 'Historic performing arts landmark sitting directly atop Opera House Metro Station.'
    },
    hours: { vi: '09:00 – 21:30', en: '09:00 – 21:30' },
    coord: [106.7032, 10.7766],
    indoor: true,
    district: { vi: 'Quận 1', en: 'District 1' }
  },
  {
    id: 'poi-bitexco',
    category: 'landmark',
    name: { vi: 'Bitexco Saigon Skydeck', en: 'Bitexco Saigon Skydeck' },
    description: {
      vi: 'Đài quan sát toàn cảnh 360° sông Sài Gòn và trung tâm thành phố từ tầng 49.',
      en: '360° indoor observation deck overlooking Saigon River and District 1 from Floor 49.'
    },
    hours: { vi: '09:30 – 21:30', en: '09:30 – 21:30' },
    coord: [106.7044, 10.7716],
    indoor: true,
    district: { vi: 'Quận 1', en: 'District 1' }
  },
  {
    id: 'poi-war-remnants',
    category: 'landmark',
    name: { vi: 'Bảo tàng Chứng tích Chiến tranh', en: 'War Remnants Museum' },
    description: {
      vi: 'Một trong những bảo tàng thu hút khách quốc tế hàng đầu TP.HCM, thuận tiện ghé thăm khi trời mưa hoặc nắng gắt.',
      en: 'One of HCMC’s top-visited museums, ideal in rainy or high-UV hours.'
    },
    hours: { vi: '07:30 – 17:30', en: '07:30 – 17:30' },
    coord: [106.6921, 10.7795],
    indoor: true,
    district: { vi: 'Quận 3', en: 'District 3' }
  },
  {
    id: 'poi-landmark-81',
    category: 'landmark',
    name: { vi: 'Landmark 81 SkyView', en: 'Landmark 81 SkyView' },
    description: {
      vi: 'Tòa nhà cao nhất Việt Nam (461m) với trung tâm thương mại, công viên ven sông và đài quan sát.',
      en: 'Vietnam’s tallest skyscraper (461m) featuring indoor mall, SkyView deck, and riverside park.'
    },
    hours: { vi: '09:30 – 22:00', en: '09:30 – 22:00' },
    coord: [106.7218, 10.7949],
    indoor: true,
    district: { vi: 'Bình Thạnh', en: 'Binh Thanh' }
  },
  {
    id: 'poi-binh-tay',
    category: 'landmark',
    name: { vi: 'Chợ Bình Tây (Chợ Lớn)', en: 'Binh Tay Market (Cholon)' },
    description: {
      vi: 'Trung tâm văn hóa – giao thương di sản Chợ Lớn, kết nối tuyến xe buýt số 01 từ Bến Thành.',
      en: 'Historic Cholon commercial landmark connected directly via Bus Route 01 from Ben Thanh.'
    },
    hours: { vi: '06:00 – 19:00', en: '06:00 – 19:00' },
    coord: [106.6512, 10.7495],
    indoor: true,
    district: { vi: 'Quận 6', en: 'District 6' }
  },
  {
    id: 'poi-nguyen-hue',
    category: 'park',
    name: { vi: 'Phố đi bộ Nguyễn Huệ', en: 'Nguyen Hue Walking Street' },
    description: {
      vi: 'Trục quảng trường đi bộ trung tâm nối UBND TP đến Bến Bạch Đằng, sôi động nhất vào buổi tối.',
      en: 'Central pedestrian boulevard linking City Hall to Bach Dang Pier, liveliest at sunset and night.'
    },
    hours: { vi: '24/7 (Cấm xe cơ giới cuối tuần tối)', en: '24/7 (Pedestrian-only weekend evenings)' },
    coord: [106.7037, 10.7745],
    indoor: false,
    district: { vi: 'Quận 1', en: 'District 1' }
  },
  {
    id: 'poi-bach-dang-park',
    category: 'park',
    name: { vi: 'Công viên Bến Bạch Đằng', en: 'Bach Dang Wharf Park' },
    description: {
      vi: 'Công viên ven sông Sài Gòn nhìn sang cầu Ba Son & Thủ Thiêm, điểm xuất phát Saigon Waterbus.',
      en: 'Saigon Riverfront promenade facing Ba Son Bridge & Thu Thiem; departure pier for Saigon Waterbus.'
    },
    hours: { vi: '24/7', en: '24/7' },
    coord: [106.7066, 10.7742],
    indoor: false,
    district: { vi: 'Quận 1', en: 'District 1' }
  },
  {
    id: 'poi-thu-thiem-park',
    category: 'park',
    name: { vi: 'Công viên Bờ sông Thủ Thiêm', en: 'Saigon Riverfront Park (Thu Thiem)' },
    description: {
      vi: 'Không gian công cộng ngắm đường chân trời Quận 1, vườn hoa hướng dương & cầu Ba Son.',
      en: 'Scenic riverside park overlooking District 1 skyline and Ba Son Bridge.'
    },
    hours: { vi: '05:00 – 22:00', en: '05:00 – 22:00' },
    coord: [106.7105, 10.7765],
    indoor: false,
    district: { vi: 'TP. Thủ Đức', en: 'Thu Duc City' }
  },
  {
    id: 'poi-park-239',
    category: 'parking',
    name: { vi: 'Bến xe buýt Sài Gòn & Bãi xe 23/9', en: 'Saigon Bus Hub & 23/9 Park Parking' },
    description: {
      vi: 'Đầu mối xe buýt trung tâm (D4, 152, 109, 01) và bãi gửi xe ngầm/công cộng cạnh ga Metro Bến Thành.',
      en: 'Central bus terminal (D4, 152, 109, 01) and public parking adjacent to Ben Thanh Metro Station.'
    },
    hours: { vi: '04:30 – 23:00', en: '04:30 – 23:00' },
    coord: [106.6952, 10.7689],
    indoor: false,
    district: { vi: 'Quận 1', en: 'District 1' }
  },
  {
    id: 'poi-vincom-parking',
    category: 'parking',
    name: { vi: 'Hầm gửi xe Vincom Đồng Khởi', en: 'Vincom Dong Khoi Public Parking' },
    description: {
      vi: 'Bãi đỗ xe ngầm sức chứa lớn phục vụ khu Nhà hát Thành phố – Phố đi bộ Nguyễn Huệ.',
      en: 'High-capacity underground parking serving Opera House & Nguyen Hue Walking Street.'
    },
    hours: { vi: '07:00 – 23:00', en: '07:00 – 23:00' },
    coord: [106.7021, 10.7781],
    indoor: true,
    district: { vi: 'Quận 1', en: 'District 1' }
  },
  {
    id: 'poi-van-thanh-park',
    category: 'parking',
    name: { vi: 'Bãi giữ xe Park & Ride Ga Văn Thánh', en: 'Van Thanh Metro Park & Ride Area' },
    description: {
      vi: 'Điểm trung chuyển gửi xe cá nhân để chuyển sang Metro số 1 vào trung tâm Quận 1.',
      en: 'Transit interchange area to park private vehicles and board Metro Line 1 into District 1.'
    },
    hours: { vi: '05:00 – 22:30', en: '05:00 – 22:30' },
    coord: [106.7155, 10.7963],
    indoor: false,
    district: { vi: 'Bình Thạnh', en: 'Binh Thanh' }
  }
];
