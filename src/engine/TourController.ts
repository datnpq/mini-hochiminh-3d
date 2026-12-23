import type { CameraPreset, LocalizedText } from '../types';

export interface TourStop {
  id: string;
  title: LocalizedText;
  caption: LocalizedText;
  durationMs: number;
  preset: CameraPreset;
}

export const SAIGON_TOUR_STOPS: TourStop[] = [
  {
    id: 'tour-benthanh',
    title: { vi: '1/6 • Chợ Bến Thành & Ga Trung tâm', en: '1/6 • Ben Thanh Market & Central Hub' },
    caption: {
      vi: 'Trái tim Quận 1 — điểm giao nhau của 4 tuyến Metro tương lai dưới lòng đất.',
      en: 'Heart of District 1 — future underground interchange of 4 Saigon Metro lines.'
    },
    durationMs: 9000,
    preset: {
      id: 't1',
      name: { vi: 'Bến Thành', en: 'Ben Thanh' },
      center: [106.6982, 10.7720],
      zoom: 16.0,
      pitch: 64,
      bearing: 38,
      underground: false
    }
  },
  {
    id: 'tour-notredame',
    title: { vi: '2/6 • Nhà thờ Đức Bà & Dinh Độc Lập', en: '2/6 • Notre-Dame & Independence Palace' },
    caption: {
      vi: 'Trục di sản kiến trúc hơn trăm năm giữa những hàng sao đen Quận 1.',
      en: 'Historic architectural axis framed by century-old District 1 avenues.'
    },
    durationMs: 9000,
    preset: {
      id: 't2',
      name: { vi: 'Nhà thờ Đức Bà', en: 'Notre-Dame' },
      center: [106.6976, 10.7784],
      zoom: 16.2,
      pitch: 62,
      bearing: -35,
      underground: false
    }
  },
  {
    id: 'tour-subway',
    title: { vi: '3/6 • Hầm ngầm Metro Bến Thành – Ba Son', en: '3/6 • Underground Metro Tunnel' },
    caption: {
      vi: 'Chế độ ngầm: 2,6 km hầm ngầm hiện đại nối Bến Thành – Nhà hát TP – Ba Son.',
      en: 'Underground mode: 2.6 km twin-bored subway tunnel beneath downtown Saigon.'
    },
    durationMs: 9500,
    preset: {
      id: 't3',
      name: { vi: 'Hầm ngầm', en: 'Subway' },
      center: [106.7035, 10.7768],
      zoom: 15.6,
      pitch: 60,
      bearing: -20,
      underground: true
    }
  },
  {
    id: 'tour-waterbus',
    title: { vi: '4/6 • Bến Bạch Đằng & Cầu Ba Son', en: '4/6 • Bach Dang Pier & Ba Son Bridge' },
    caption: {
      vi: 'Saigon Waterbus rẽ sóng dọc sông Sài Gòn qua cây cầu dây văng biểu tượng.',
      en: 'Saigon Waterbus cruising past the iconic cable-stayed Ba Son Bridge.'
    },
    durationMs: 9500,
    preset: {
      id: 't4',
      name: { vi: 'Bạch Đằng', en: 'Bach Dang' },
      center: [106.7095, 10.7778],
      zoom: 15.4,
      pitch: 65,
      bearing: 28,
      underground: false
    }
  },
  {
    id: 'tour-landmark81',
    title: { vi: '5/6 • Landmark 81 & Cầu Sài Gòn', en: '5/6 • Landmark 81 & Saigon Bridge' },
    caption: {
      vi: 'Tàu Metro số 1 vút lên cầu cạn lướt ngay dưới chân tòa tháp cao 461m.',
      en: 'Elevated Metro Line 1 glides past the 461m Landmark 81 spire across Saigon River.'
    },
    durationMs: 10000,
    preset: {
      id: 't5',
      name: { vi: 'Landmark 81', en: 'Landmark 81' },
      center: [106.7245, 10.7975],
      zoom: 15.3,
      pitch: 66,
      bearing: 42,
      underground: false
    }
  },
  {
    id: 'tour-sgn',
    title: { vi: '6/6 • Sân bay Quốc tế Tân Sơn Nhất (SGN)', en: '6/6 • Tan Son Nhat Airport (SGN)' },
    caption: {
      vi: 'Cửa ngõ hàng không nhộn nhịp nhất Việt Nam với hai đường băng 25R/25L.',
      en: 'Vietnam’s busiest aviation hub with parallel runways 25R/25L.'
    },
    durationMs: 9500,
    preset: {
      id: 't6',
      name: { vi: 'Tân Sơn Nhất', en: 'SGN' },
      center: [106.663, 10.818],
      zoom: 14.3,
      pitch: 58,
      bearing: -75,
      underground: false
    }
  }
];

export class TourController {
  private active = false;
  private stopIndex = 0;
  private timer?: number;
  private onStep: (stop: TourStop, index: number, total: number) => void;
  private onEnd: () => void;

  constructor(
    onStep: (stop: TourStop, index: number, total: number) => void,
    onEnd: () => void
  ) {
    this.onStep = onStep;
    this.onEnd = onEnd;
  }

  isActive(): boolean {
    return this.active;
  }

  start(): void {
    this.stop();
    this.active = true;
    this.stopIndex = 0;
    this.runCurrentStop();
  }

  next(): void {
    if (!this.active) return;
    if (this.timer) window.clearTimeout(this.timer);
    this.stopIndex++;
    if (this.stopIndex >= SAIGON_TOUR_STOPS.length) {
      this.stop();
      this.onEnd();
      return;
    }
    this.runCurrentStop();
  }

  stop(): void {
    this.active = false;
    if (this.timer) {
      window.clearTimeout(this.timer);
      this.timer = undefined;
    }
  }

  private runCurrentStop(): void {
    if (!this.active) return;
    const stop = SAIGON_TOUR_STOPS[this.stopIndex];
    this.onStep(stop, this.stopIndex, SAIGON_TOUR_STOPS.length);
    this.timer = window.setTimeout(() => {
      this.next();
    }, stop.durationMs);
  }
}
