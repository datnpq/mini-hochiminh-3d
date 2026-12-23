import { t } from '../data/i18n';
import { METRO_LINE_1 } from '../data/metro';
import { CAMERA_PRESETS } from '../data/presets';
import { TOURISM_POIS } from '../data/tourism';
import { SAIGON_LANDMARKS } from '../engine/ImmersiveLandmarks';
import type { LiveFlightStatus, LiveWeather } from '../engine/LiveData';
import type { ExploreMode, KeyState, PlayerPose } from '../engine/PlayerController';
import type { SurfaceTrafficStatus } from '../engine/Simulator';
import type { TourStop } from '../engine/TourController';
import { haversineMeters } from '../engine/geo';
import type {
  ActiveVehicle,
  CameraPreset,
  Lang,
  LayerVisibility,
  ThemeMode,
  TourismPoi
} from '../types';

export type RadarFilter = 'metro' | 'waterbus' | 'bus' | 'flight' | 'tourism';
export type SaigonEra = 2025 | 2035 | 2045;

export interface HudCallbacks {
  onToggleUnderground: () => void;
  onCycleTheme: () => void;
  onToggleLang: () => void;
  onVisibilityChange: (next: LayerVisibility) => void;
  onToggleLiveAdsb: (enabled: boolean) => void;
  onSelectPreset: (preset: CameraPreset) => void;
  onSelectPoi: (poi: TourismPoi) => void;
  onFocusVehicle: (vehicle: ActiveVehicle) => void;
  onTogglePause: () => void;
  onSpeedChange: (mult: number) => void;
  onScrubTime: (sec: number) => void;
  onSyncLive: () => void;
  onToggleFollow: () => void;
  onCloseVehicle: () => void;
  onStartExplore: (mode: ExploreMode) => void;
  onExitExplore: () => void;
  onSwitchMetroTrain: () => void;
  onToggleRain: () => void;
  onToggleSound: () => void;
  onSelectEra: (era: SaigonEra) => void;
  onToggleTour: () => void;
  onTourNext: () => void;
  onPlanTrip: (fromIdx: number, toIdx: number) => void;
  onClearTrip: () => void;
  onVirtualKey: (key: keyof KeyState, pressed: boolean) => void;
}

// Crisp geometric Saigon Signage inline SVG icons (zero emojis)
const ICON = {
  explore: `<svg class="hud-icon" viewBox="0 0 24 24"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>`,
  subway: `<svg class="hud-icon" viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="14"/><line x1="4" y1="11" x2="20" y2="11"/><line x1="8" y1="17" x2="5" y2="21"/><line x1="16" y1="17" x2="19" y2="21"/></svg>`,
  radar: `<svg class="hud-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="12" x2="18.5" y2="5.5"/></svg>`,
  theme: `<svg class="hud-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4v16"/></svg>`,
  layers: `<svg class="hud-icon" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/></svg>`,
  camera: `<svg class="hud-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M3 7V3h4M21 7V3h-4M3 17v4h4M21 17v4h-4"/></svg>`,
  play: `<svg class="hud-icon" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4" fill="currentColor"/></svg>`,
  pause: `<svg class="hud-icon" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" fill="currentColor"/><rect x="14" y="4" width="4" height="16" fill="currentColor"/></svg>`,
  car: `<svg class="hud-icon" viewBox="0 0 24 24"><path d="M3 13l2-5h14l2 5v5H3v-5z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>`,
  walk: `<svg class="hud-icon" viewBox="0 0 24 24"><circle cx="12" cy="4" r="2"/><path d="M12 7v6l3 3v5M12 13l-3 4v4M9 9h6"/></svg>`,
  drone: `<svg class="hud-icon" viewBox="0 0 24 24"><rect x="9" y="9" width="6" height="6"/><circle cx="5" cy="5" r="3"/><circle cx="19" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><line x1="7" y1="7" x2="9" y2="9"/><line x1="17" y1="7" x2="15" y2="9"/><line x1="7" y1="17" x2="9" y2="15"/><line x1="17" y1="17" x2="15" y2="15"/></svg>`,
  tour: `<svg class="hud-icon" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14"/><polygon points="10 9 15 12 10 15 10 9" fill="currentColor"/></svg>`,
  route: `<svg class="hud-icon" viewBox="0 0 24 24"><circle cx="6" cy="19" r="3"/><circle cx="18" cy="5" r="3"/><path d="M9 19h5a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h5"/></svg>`
};

export class HUD {
  private root: HTMLElement;
  private cb: HudCallbacks;
  private lang: Lang = 'vi';
  private visibility: LayerVisibility;
  private underground = false;
  private themeMode: ThemeMode = 'auto';
  private speed = 1;
  private paused = false;
  private following = false;
  private liveAdsbEnabled = true;
  private liveStatus: LiveFlightStatus = 'connecting';
  private liveFlightCount = 0;
  private weather: LiveWeather | null = null;
  private openDrawer: 'layers' | 'cameras' | 'radar' | 'explore' | 'planner' | null = null;
  private exploreMode: ExploreMode = 'none';
  private rainEnabled = false;
  private soundEnabled = false;
  private era: SaigonEra = 2025;
  private tourStop: TourStop | null = null;
  private stampStates: { name: string; collected: boolean }[] = SAIGON_LANDMARKS.map((l) => ({
    name: l.nameVi,
    collected: false
  }));
  private planFromIdx = 0;
  private planToIdx = 13;
  private radarFilter: RadarFilter = 'metro';
  private isScrubbing = false;
  private latestVehicles: ActiveVehicle[] = [];
  private lastRadarRenderMs = 0;
  private lastVehicleCardId: string | null = null;
  private lastVehicleCardUpdateMs = 0;
  private toastTimer?: number;
  private prevCounts = { metro: -1, water: -1, bus: -1, flight: -1 };

  // Cached DOM references
  private clockEl!: HTMLElement;
  private sliderEl!: HTMLInputElement;
  private countMetroEl!: HTMLElement;
  private countWaterEl!: HTMLElement;
  private countBusEl!: HTMLElement;
  private countFlightEl!: HTMLElement;
  private vehicleCardEl!: HTMLElement;
  private hintEl!: HTMLElement;
  private radarListEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private liveBadgeEl!: HTMLElement;
  private weatherEl!: HTMLElement;
  private advisoryEl!: HTMLElement;
  private trafficEl!: HTMLElement;
  private aqiEl?: HTMLElement;
  private pilotCardEl!: HTMLElement;
  private pilotSpeedEl?: HTMLElement;
  private pilotAltEl?: HTMLElement;
  private pilotCompassEl?: HTMLElement;
  private pilotLandmarkEl?: HTMLElement;
  private pilotMetroInfoEl?: HTMLElement;

  constructor(
    root: HTMLElement,
    initialVisibility: LayerVisibility,
    cb: HudCallbacks
  ) {
    this.root = root;
    this.visibility = { ...initialVisibility };
    this.cb = cb;
    this.render();
  }

  setLang(lang: Lang): void {
    this.lang = lang;
    this.render();
  }

  setLiveInfo(
    weather: LiveWeather | null,
    flightInfo: { status: LiveFlightStatus; count: number; source: string },
    enabled: boolean
  ): void {
    this.weather = weather;
    this.liveStatus = flightInfo.status;
    this.liveFlightCount = flightInfo.count;
    this.liveAdsbEnabled = enabled;
    this.updateLiveStripDOM();
  }

  showToast(message: string): void {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('show');
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('show');
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl?.classList.remove('show');
    }, 2600);
  }

  setState(partial: {
    underground?: boolean;
    themeMode?: ThemeMode;
    speed?: number;
    paused?: boolean;
    following?: boolean;
    visibility?: LayerVisibility;
    exploreMode?: ExploreMode;
    rainEnabled?: boolean;
    soundEnabled?: boolean;
    era?: SaigonEra;
    tourStop?: TourStop | null;
    stamps?: { name: string; collected: boolean }[];
  }): void {
    if (partial.underground !== undefined) this.underground = partial.underground;
    if (partial.themeMode !== undefined) this.themeMode = partial.themeMode;
    if (partial.speed !== undefined) this.speed = partial.speed;
    if (partial.paused !== undefined) this.paused = partial.paused;
    if (partial.following !== undefined) this.following = partial.following;
    if (partial.visibility !== undefined) this.visibility = { ...partial.visibility };
    if (partial.exploreMode !== undefined) this.exploreMode = partial.exploreMode;
    if (partial.rainEnabled !== undefined) this.rainEnabled = partial.rainEnabled;
    if (partial.soundEnabled !== undefined) this.soundEnabled = partial.soundEnabled;
    if (partial.era !== undefined) this.era = partial.era;
    if (partial.tourStop !== undefined) this.tourStop = partial.tourStop;
    if (partial.stamps !== undefined) this.stampStates = partial.stamps;
    this.render();
  }

  private bumpCount(el: HTMLElement, key: keyof typeof this.prevCounts, value: number): void {
    if (this.prevCounts[key] === value) return;
    this.prevCounts[key] = value;
    el.textContent = String(value);
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  updatePilotTelemetry(pose: PlayerPose | null, keys: KeyState): void {
    if (!pose || this.exploreMode === 'none') return;
    if (this.pilotSpeedEl) this.pilotSpeedEl.textContent = String(pose.speedKmh);
    if (this.pilotAltEl) this.pilotAltEl.textContent = String(Math.round(pose.altitude));

    if (this.pilotCompassEl) {
      const deg = (Math.round((pose.bearing * 180) / Math.PI) % 360 + 360) % 360;
      const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
      const cardinal = dirs[Math.round(deg / 45) % 8];
      this.pilotCompassEl.textContent = `${cardinal} ${String(deg).padStart(3, '0')}°`;
    }

    if (this.pilotLandmarkEl) {
      let nearest = SAIGON_LANDMARKS[0];
      let bestDist = Infinity;
      for (const lm of SAIGON_LANDMARKS) {
        const d = haversineMeters([pose.lng, pose.lat], [lm.lng, lm.lat]);
        if (d < bestDist) {
          bestDist = d;
          nearest = lm;
        }
      }
      const distStr = bestDist >= 1000 ? `${(bestDist / 1000).toFixed(1)}km` : `${Math.round(bestDist)}m`;
      const name = this.lang === 'vi' ? nearest.nameVi : nearest.nameEn;
      this.pilotLandmarkEl.textContent = `${name} • ${distStr}`;
    }

    if (this.pilotMetroInfoEl && pose.metroVehicle) {
      const mv = pose.metroVehicle;
      const stopTxt =
        mv.status === 'boarding'
          ? `${t(this.lang, 'currentStop')}: ${mv.currentStation?.[this.lang] ?? ''}`
          : `${t(this.lang, 'nextStop')}: ${mv.nextStation?.[this.lang] ?? ''}`;
      this.pilotMetroInfoEl.textContent = `${mv.label} • ${stopTxt}`;
    }

    const mapKeys: [string, boolean][] = [
      ['forward', keys.forward],
      ['backward', keys.backward],
      ['left', keys.left],
      ['right', keys.right],
      ['up', keys.up],
      ['down', keys.down],
      ['boost', keys.boost]
    ];
    for (const [k, isPressed] of mapKeys) {
      const btn = this.pilotCardEl?.querySelector(`[data-vkey="${k}"]`);
      if (btn) btn.classList.toggle('pressed', isPressed);
    }
  }

  updateFrame(
    timeFormatted: string,
    timeSec: number,
    vehicles: ActiveVehicle[],
    selected: ActiveVehicle | null,
    traffic?: SurfaceTrafficStatus
  ): void {
    this.latestVehicles = vehicles;
    if (this.clockEl) this.clockEl.textContent = timeFormatted;
    if (this.sliderEl && !this.isScrubbing) {
      this.sliderEl.value = String(Math.floor(timeSec));
    }

    if (this.trafficEl && traffic) {
      const nextText = traffic.label[this.lang];
      const nextClass = `traffic-strip level-${traffic.level}`;
      if (this.trafficEl.textContent !== nextText) {
        this.trafficEl.textContent = nextText;
      }
      if (this.trafficEl.className !== nextClass) {
        this.trafficEl.className = nextClass;
      }
    }

    let metro = 0;
    let water = 0;
    let bus = 0;
    let flight = 0;
    for (const v of vehicles) {
      if (v.kind === 'metro' || v.kind === 'future-metro') metro++;
      else if (v.kind === 'waterbus') water++;
      else if (v.kind === 'bus') bus++;
      else if (v.kind === 'flight') flight++;
    }
    if (this.countMetroEl) this.bumpCount(this.countMetroEl, 'metro', metro);
    if (this.countWaterEl) this.bumpCount(this.countWaterEl, 'water', water);
    if (this.countBusEl) this.bumpCount(this.countBusEl, 'bus', bus);
    if (this.countFlightEl) this.bumpCount(this.countFlightEl, 'flight', flight);

    this.renderVehicleCard(selected);

    if (this.openDrawer === 'radar' && performance.now() - this.lastRadarRenderMs > 700) {
      this.lastRadarRenderMs = performance.now();
      this.renderRadarList();
    }
  }

  private updateLiveStripDOM(): void {
    if (this.liveBadgeEl) {
      const isLive = this.liveStatus === 'live' && this.liveAdsbEnabled;
      this.liveBadgeEl.className = `live-badge ${isLive ? '' : 'sim'}`;
      const label =
        isLive
          ? `${t(this.lang, 'liveAdsb')} (${this.liveFlightCount})`
          : this.liveStatus === 'connecting' && this.liveAdsbEnabled
            ? t(this.lang, 'liveConnecting')
            : t(this.lang, 'liveSim');
      this.liveBadgeEl.innerHTML = `<span class="live-dot"></span><span>${label}</span>`;
    }

    if (this.weatherEl) {
      if (this.weather) {
        this.weatherEl.style.display = 'inline-flex';
        const parts = [`SGN ${this.weather.tempC}°C`];
        if (this.weather.usAqi !== null) parts.push(`AQI ${this.weather.usAqi}`);
        if (this.weather.uvIndex !== null) parts.push(`UV ${Math.round(this.weather.uvIndex)}`);
        const pmStr = this.weather.pm25 !== null ? ` • PM2.5 ${this.weather.pm25.toFixed(1)} µg/m³` : '';
        this.weatherEl.title = `${this.weather.label[this.lang]} • ${this.weather.windKmh} km/h • ${this.weather.humidity}%${pmStr}`;
        this.weatherEl.textContent = parts.join(' • ');
      } else {
        this.weatherEl.style.display = 'none';
      }
    }

    if (this.advisoryEl) {
      if (this.weather) {
        this.advisoryEl.style.display = 'block';
        this.advisoryEl.className = `advisory-strip level-${this.weather.advisory.level}`;
        this.advisoryEl.textContent = this.weather.advisory.summary[this.lang];
      } else {
        this.advisoryEl.style.display = 'none';
      }
    }

    if (this.aqiEl) {
      if (this.weather && this.weather.usAqi !== null && this.weather.usAqi !== undefined) {
        const aqi = this.weather.usAqi;
        this.aqiEl.style.display = 'inline-flex';
        this.aqiEl.className = `aqi-pill ${aqi > 100 ? 'high' : aqi > 50 ? 'mod' : ''}`;
        this.aqiEl.title = `US AQI ${aqi}${this.weather.pm25 !== null && this.weather.pm25 !== undefined ? ` • PM2.5: ${this.weather.pm25} µg/m³` : ''}`;
        this.aqiEl.textContent = `AQI ${aqi}`;
      } else {
        this.aqiEl.style.display = 'none';
      }
    }
  }

  private renderRadarList(): void {
    if (!this.radarListEl) return;

    if (this.radarFilter === 'tourism') {
      const recommendIndoor = this.weather?.advisory.recommendIndoor ?? false;
      this.radarListEl.innerHTML = TOURISM_POIS.map((p) => {
        const badgeColor =
          p.category === 'landmark'
            ? '#d9381e'
            : p.category === 'park'
              ? '#0f8a5f'
              : '#7c3aed';
        const catShort = p.category === 'landmark' ? 'POI' : p.category === 'park' ? 'PARK' : 'HUB';
        const fitLabel = recommendIndoor
          ? p.indoor
            ? t(this.lang, 'poiIndoor')
            : '!'
          : p.indoor
            ? t(this.lang, 'poiIndoor')
            : t(this.lang, 'poiOutdoor');
        return `
          <button class="radar-item" data-poi-id="${p.id}">
            <div class="radar-item-left">
              <span class="vc-badge" style="background:${badgeColor};font-size:10px;padding:2px 6px">${catShort}</span>
              <div style="min-width:0">
                <div class="radar-item-name">${p.name[this.lang]}</div>
                <div class="radar-item-sub">${p.district[this.lang]} • ${p.hours[this.lang]}</div>
              </div>
            </div>
            <span class="radar-item-speed">${fitLabel}</span>
          </button>
        `;
      }).join('');

      this.radarListEl.querySelectorAll<HTMLButtonElement>('[data-poi-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const poi = TOURISM_POIS.find((p) => p.id === btn.dataset.poiId);
          if (poi) {
            this.openDrawer = null;
            this.cb.onSelectPoi(poi);
            this.render();
          }
        });
      });
      return;
    }

    const filtered = this.latestVehicles.filter((v) => {
      if (this.radarFilter === 'metro') return v.kind === 'metro' || v.kind === 'future-metro';
      return v.kind === this.radarFilter;
    });

    if (filtered.length === 0) {
      this.radarListEl.innerHTML = `<div class="radar-item-sub" style="padding:10px 4px;text-align:center">${t(this.lang, 'radarEmpty')}</div>`;
      return;
    }

    this.radarListEl.innerHTML = filtered
      .slice(0, 16)
      .map(
        (v) => `
        <button class="radar-item" data-vehicle-id="${v.id}">
          <div class="radar-item-left">
            <span class="vc-badge" style="background:${v.color};font-size:10px;padding:2px 6px">${v.routeCode}</span>
            <div style="min-width:0">
              <div class="radar-item-name">${v.label}</div>
              <div class="radar-item-sub">→ ${v.directionLabel[this.lang]}</div>
            </div>
          </div>
          <span class="radar-item-speed">${v.speedKmh} km/h</span>
        </button>
      `
      )
      .join('');

    this.radarListEl.querySelectorAll<HTMLButtonElement>('[data-vehicle-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.vehicleId;
        const target = this.latestVehicles.find((v) => v.id === id);
        if (target) {
          this.openDrawer = null;
          this.cb.onFocusVehicle(target);
          this.render();
        }
      });
    });
  }

  private renderVehicleCard(v: ActiveVehicle | null): void {
    if (!this.vehicleCardEl) return;
    if (!v) {
      this.lastVehicleCardId = null;
      this.vehicleCardEl.classList.remove('open');
      return;
    }

    this.hintEl?.classList.add('hidden');
    this.vehicleCardEl.classList.add('open');

    const statusKey =
      v.status === 'boarding'
        ? 'statusBoarding'
        : v.status === 'approaching'
          ? 'statusApproaching'
          : v.status === 'landing'
            ? 'statusLanding'
            : v.status === 'takeoff'
              ? 'statusTakeoff'
              : 'statusRunning';

    const stopLabel =
      v.kind === 'flight'
        ? t(this.lang, 'routeLabel')
        : v.status === 'boarding'
          ? t(this.lang, 'currentStop')
          : t(this.lang, 'nextStop');

    const stopVal =
      v.kind === 'flight'
        ? `${v.origin?.[this.lang] ?? ''} → ${v.destination?.[this.lang] ?? ''}`
        : v.status === 'boarding'
          ? v.currentStation?.[this.lang] ?? ''
          : `${v.nextStation?.[this.lang] ?? ''}${v.etaSec ? ` (${t(this.lang, 'etaPrefix')} ${v.etaSec}s)` : ''}`;

    const altText =
      v.altitude < -2
        ? `${Math.round(v.altitude)} m (${t(this.lang, 'undergroundShort')})`
        : `${Math.round(v.altitude)} m`;

    // Fast in-place update when the same vehicle is still selected (eliminates 60fps innerHTML thrashing!)
    if (this.lastVehicleCardId === v.id) {
      const now = performance.now();
      if (now - this.lastVehicleCardUpdateMs < 180) return;
      this.lastVehicleCardUpdateMs = now;

      const setText = (sel: string, val: string) => {
        const el = this.vehicleCardEl.querySelector(sel);
        if (el && el.textContent !== val) el.textContent = val;
      };
      setText('#vc-status', t(this.lang, statusKey));
      setText('#vc-speed', `${v.speedKmh} km/h`);
      setText('#vc-alt', altText);
      setText('#vc-stop-label', stopLabel);
      setText('#vc-stop-val', stopVal);
      const fill = this.vehicleCardEl.querySelector<HTMLElement>('#vc-progress-fill');
      if (fill) fill.style.width = `${Math.round(v.progress * 100)}%`;
      const followBtn = this.vehicleCardEl.querySelector<HTMLElement>('[data-action="toggle-follow"]');
      if (followBtn) {
        followBtn.classList.toggle('active', this.following);
        followBtn.textContent = this.following ? t(this.lang, 'following') : t(this.lang, 'follow');
      }
      return;
    }

    this.lastVehicleCardId = v.id;
    this.lastVehicleCardUpdateMs = performance.now();

    this.vehicleCardEl.innerHTML = `
      <div class="vc-top-bar" style="background:${v.color}"></div>
      <div class="vc-inner">
        <div class="vc-header">
          <div>
            <div class="vc-badge-row">
              <span class="vc-badge" style="background:${v.color}">${v.routeCode}</span>
              <span class="vc-title">${v.label}</span>
            </div>
            <div class="vc-operator">${v.operator[this.lang]}</div>
          </div>
          <button class="vc-close" data-action="close-vc" title="${t(this.lang, 'close')}">×</button>
        </div>
        <div class="vc-grid">
          <div>
            <div class="vc-field-label">${t(this.lang, 'direction')}</div>
            <div class="vc-field-val">${v.directionLabel[this.lang]}</div>
          </div>
          <div>
            <div class="vc-field-label">${t(this.lang, 'statusLabel')}</div>
            <div class="vc-field-val" id="vc-status">${t(this.lang, statusKey)}</div>
          </div>
          <div>
            <div class="vc-field-label">${t(this.lang, 'speedLabel')}</div>
            <div class="vc-field-val" id="vc-speed">${v.speedKmh} km/h</div>
          </div>
          <div>
            <div class="vc-field-label">${t(this.lang, 'altitudeLabel')}</div>
            <div class="vc-field-val" id="vc-alt">${altText}</div>
          </div>
        </div>
        <div>
          <div class="vc-field-label" id="vc-stop-label">${stopLabel}</div>
          <div class="vc-field-val" id="vc-stop-val">${stopVal}</div>
        </div>
        <div class="vc-progress-track">
          <div class="vc-progress-fill" id="vc-progress-fill" style="width:${Math.round(v.progress * 100)}%;background:${v.color}"></div>
        </div>
        <button class="vc-follow-btn ${this.following ? 'active' : ''}" data-action="toggle-follow">
          ${this.following ? t(this.lang, 'following') : t(this.lang, 'follow')}
        </button>
      </div>
    `;

    this.vehicleCardEl.querySelector('[data-action="close-vc"]')?.addEventListener('click', () => {
      this.cb.onCloseVehicle();
    });
    this.vehicleCardEl
      .querySelector('[data-action="toggle-follow"]')
      ?.addEventListener('click', () => {
        this.cb.onToggleFollow();
      });
  }

  private render(): void {
    const themeLabel =
      this.themeMode === 'auto'
        ? t(this.lang, 'themeAuto')
        : this.themeMode === 'day'
          ? t(this.lang, 'themeDay')
          : t(this.lang, 'themeNight');

    this.root.innerHTML = `
      <!-- Floating Saigon Stamp Toast -->
      <div class="hud-toast" id="hud-toast"></div>

      <!-- Top Left: Saigon Street-Sign Transit Plaque -->
      <div class="hud-card hud-top-left">
        <div class="plaque-header">
          <div>
            <div class="brand-title">
              <span class="brand-tag">SGN</span>
              <h1>${t(this.lang, 'title')}</h1>
            </div>
            <div class="brand-sub">${t(this.lang, 'subtitle')}</div>
          </div>
          <div class="clock-box" id="hud-clock">08:30:00</div>
        </div>

        <div class="plaque-body">
          <div class="live-strip">
            <span class="live-badge sim" id="hud-live-badge"></span>
            <div style="display:flex;gap:5px;align-items:center">
              <span class="aqi-pill" id="hud-aqi" style="display:none"></span>
              <span class="weather-pill" id="hud-weather" style="display:none"></span>
            </div>
          </div>
          <div class="advisory-strip" id="hud-advisory" style="display:none"></div>
          <div class="traffic-strip level-smooth" id="hud-traffic"></div>

          <div class="stats-row">
            <button class="stat-pill" data-radar="metro">
              <span class="stat-pill-top"><span class="stat-dot" style="background:#005eb8"></span>${t(this.lang, 'metro')}</span>
              <strong id="cnt-metro">0</strong>
            </button>
            <button class="stat-pill" data-radar="waterbus">
              <span class="stat-pill-top"><span class="stat-dot" style="background:#f2b705"></span>${t(this.lang, 'waterbus')}</span>
              <strong id="cnt-water">0</strong>
            </button>
            <button class="stat-pill" data-radar="bus">
              <span class="stat-pill-top"><span class="stat-dot" style="background:#0f8a5f"></span>${t(this.lang, 'bus')}</span>
              <strong id="cnt-bus">0</strong>
            </button>
            <button class="stat-pill" data-radar="flight">
              <span class="stat-pill-top"><span class="stat-dot" style="background:#d9381e"></span>${t(this.lang, 'flights')}</span>
              <strong id="cnt-flight">0</strong>
            </button>
          </div>

          <!-- Saigon Time Machine Era Switcher -->
          <div class="era-row">
            <span class="era-label">${t(this.lang, 'eraLabel')} TP.HCM</span>
            <div class="era-group">
              ${([2025, 2035, 2045] as SaigonEra[])
                .map(
                  (y) =>
                    `<button class="era-btn ${this.era === y ? 'active' : ''}" data-era="${y}">${y}</button>`
                )
                .join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- Top Right: Mechanical Controls & Drawers -->
      <div class="hud-top-right">
        <div class="hud-card toolbar">
          <button class="tool-btn explore-highlight ${this.openDrawer === 'explore' || this.exploreMode !== 'none' ? 'active' : ''}" data-action="drawer-explore">
            ${ICON.explore}<span>${t(this.lang, 'explore')}</span>
          </button>
          <button class="tool-btn ${this.tourStop ? 'active' : ''}" data-action="toggle-tour">
            ${ICON.tour}<span>${this.tourStop ? t(this.lang, 'tourStop') : t(this.lang, 'tour')}</span>
          </button>
          <button class="tool-btn ${this.openDrawer === 'planner' ? 'active' : ''}" data-action="drawer-planner">
            ${ICON.route}<span>${t(this.lang, 'planner')}</span>
          </button>
          <button class="tool-btn ${this.underground ? 'active' : ''}" data-action="underground">
            ${ICON.subway}<span>${t(this.lang, 'underground')}</span>
          </button>
          <button class="tool-btn ${this.openDrawer === 'radar' ? 'active' : ''}" data-action="drawer-radar">
            ${ICON.radar}<span>${t(this.lang, 'radar')}</span>
          </button>
          <button class="tool-btn" data-action="theme">
            ${ICON.theme}<span>${themeLabel}</span>
          </button>
          <button class="tool-btn ${this.openDrawer === 'layers' ? 'active' : ''}" data-action="drawer-layers">
            ${ICON.layers}<span>${t(this.lang, 'layers')}</span>
          </button>
          <button class="tool-btn ${this.openDrawer === 'cameras' ? 'active' : ''}" data-action="drawer-cameras">
            ${ICON.camera}<span>${t(this.lang, 'cameras')}</span>
          </button>
          <button class="tool-btn" data-action="lang">${this.lang.toUpperCase()}</button>
        </div>

        <!-- Metro Line 1 Trip Planner Drawer -->
        <div class="hud-card dropdown-panel ${this.openDrawer === 'planner' ? 'open' : ''}">
          <div class="panel-heading">${t(this.lang, 'plannerTitle')}</div>
          <div class="panel-body">
            ${this.renderPlannerInner()}
          </div>
        </div>

        <!-- Explore Mode Launcher Drawer -->
        <div class="hud-card dropdown-panel ${this.openDrawer === 'explore' ? 'open' : ''}">
          <div class="panel-heading">${t(this.lang, 'exploreTitle')}</div>
          <div class="panel-body">
            <button class="explore-card-btn ${this.exploreMode === 'drive' ? 'active' : ''}" data-explore="drive">
              <span class="explore-card-icon">${ICON.car}</span>
              <div>
                <div class="explore-card-title">${t(this.lang, 'modeDrive')}</div>
                <div class="explore-card-desc">${t(this.lang, 'modeDriveDesc')}</div>
              </div>
            </button>
            <button class="explore-card-btn ${this.exploreMode === 'walk' ? 'active' : ''}" data-explore="walk">
              <span class="explore-card-icon">${ICON.walk}</span>
              <div>
                <div class="explore-card-title">${t(this.lang, 'modeWalk')}</div>
                <div class="explore-card-desc">${t(this.lang, 'modeWalkDesc')}</div>
              </div>
            </button>
            <button class="explore-card-btn ${this.exploreMode === 'metro-ride' ? 'active' : ''}" data-explore="metro-ride">
              <span class="explore-card-icon">${ICON.subway}</span>
              <div>
                <div class="explore-card-title">${t(this.lang, 'modeMetro')}</div>
                <div class="explore-card-desc">${t(this.lang, 'modeMetroDesc')}</div>
              </div>
            </button>
            <button class="explore-card-btn ${this.exploreMode === 'drone' ? 'active' : ''}" data-explore="drone">
              <span class="explore-card-icon">${ICON.drone}</span>
              <div>
                <div class="explore-card-title">${t(this.lang, 'modeDrone')}</div>
                <div class="explore-card-desc">${t(this.lang, 'modeDroneDesc')}</div>
              </div>
            </button>
          </div>
        </div>

        <!-- Layers Drawer -->
        <div class="hud-card dropdown-panel ${this.openDrawer === 'layers' ? 'open' : ''}">
          <div class="panel-heading">${t(this.lang, 'layers')}</div>
          <div class="panel-body">
            ${this.renderLayerToggle('metro1', '#005eb8', t(this.lang, 'layerMetro1'))}
            ${this.renderLayerToggle('waterbus', '#f2b705', t(this.lang, 'layerWaterbus'))}
            ${this.renderLayerToggle('buses', '#0f8a5f', t(this.lang, 'layerBuses'))}
            ${this.renderLayerToggle('flights', '#d9381e', t(this.lang, 'layerFlights'))}
            <label class="layer-toggle">
              <span class="layer-toggle-left">
                <span class="layer-swatch" style="background:#0f8a5f"></span>
                <span>${t(this.lang, 'toggleLiveAdsb')}</span>
              </span>
              <input type="checkbox" id="toggle-live-adsb" ${this.liveAdsbEnabled ? 'checked' : ''} />
            </label>
            ${this.renderLayerToggle('plannedMetro', '#f97316', t(this.lang, 'layerPlannedMetro'))}
            ${this.renderLayerToggle('simulatePlannedMetro', '#ea580c', t(this.lang, 'layerSimPlanned'))}
            ${this.renderLayerToggle('tourismPois', '#d9381e', t(this.lang, 'layerTourismPois'))}
            ${this.renderLayerToggle('buildings3d', '#524e46', t(this.lang, 'layerBuildings'))}
          </div>
        </div>

        <!-- Camera Presets Drawer -->
        <div class="hud-card dropdown-panel ${this.openDrawer === 'cameras' ? 'open' : ''}">
          <div class="panel-heading">${t(this.lang, 'cameras')}</div>
          <div class="panel-body">
            ${CAMERA_PRESETS.map(
              (p) =>
                `<button class="preset-btn" data-preset="${p.id}">${p.name[this.lang]}</button>`
            ).join('')}
          </div>
        </div>

        <!-- Live Radar Drawer -->
        <div class="hud-card dropdown-panel ${this.openDrawer === 'radar' ? 'open' : ''}">
          <div class="panel-heading">${t(this.lang, 'radarTitle')}</div>
          <div class="panel-body">
            <div class="radar-filters">
              <button class="radar-filter-btn ${this.radarFilter === 'metro' ? 'active' : ''}" data-rfilter="metro">${t(this.lang, 'metro')}</button>
              <button class="radar-filter-btn ${this.radarFilter === 'waterbus' ? 'active' : ''}" data-rfilter="waterbus">${t(this.lang, 'waterbus')}</button>
              <button class="radar-filter-btn ${this.radarFilter === 'bus' ? 'active' : ''}" data-rfilter="bus">${t(this.lang, 'bus')}</button>
              <button class="radar-filter-btn ${this.radarFilter === 'flight' ? 'active' : ''}" data-rfilter="flight">${t(this.lang, 'flights')}</button>
              <button class="radar-filter-btn ${this.radarFilter === 'tourism' ? 'active' : ''}" data-rfilter="tourism">${t(this.lang, 'tourismTab')}</button>
            </div>
            <div class="radar-list" id="hud-radar-list"></div>
          </div>
        </div>
      </div>

      <!-- Bottom Left: Vehicle Inspector -->
      <div class="hud-card hud-vehicle-card" id="hud-vehicle-card"></div>

      <!-- Bottom Left: 60s Cinematic Tour Postcard -->
      <div class="hud-card hud-tour-card ${this.tourStop ? 'open' : ''}" id="hud-tour-card">
        ${
          this.tourStop
            ? `
              <div class="tour-header">
                <span class="tour-title">${this.tourStop.title[this.lang]}</span>
                <button class="pilot-exit-btn" data-action="toggle-tour">×</button>
              </div>
              <div class="tour-body">
                <div class="tour-caption">${this.tourStop.caption[this.lang]}</div>
                <div class="tour-actions">
                  <button class="vc-follow-btn" data-action="tour-next">${t(this.lang, 'tourNext')}</button>
                </div>
              </div>
            `
            : ''
        }
      </div>

      <!-- Bottom Right: Active Pilot / Explore Console -->
      <div class="hud-card hud-pilot-card ${this.exploreMode !== 'none' ? 'open' : ''}" id="hud-pilot-card">
        ${this.renderPilotCardInner()}
      </div>

      <!-- Subtle Hint -->
      <div class="hud-hint ${this.exploreMode !== 'none' ? 'hidden' : ''}" id="hud-hint">${t(this.lang, 'hintClick')}</div>

      <!-- Bottom Center: Mechanical Time & Playback Dock -->
      <div class="hud-card hud-bottom-center">
        <button class="tool-btn" data-action="pause" title="${t(this.lang, this.paused ? 'play' : 'pause')}">
          ${this.paused ? ICON.play : ICON.pause}
        </button>
        <input class="time-slider" id="hud-time-slider" type="range" min="0" max="86399" step="60" value="30600" />
        <div class="time-presets">
          <button class="time-chip" data-time-sec="30600">${t(this.lang, 'morningRush')}</button>
          <button class="time-chip" data-time-sec="63900">${t(this.lang, 'sunsetTime')}</button>
          <button class="time-chip" data-time-sec="73800">${t(this.lang, 'nightTime')}</button>
        </div>
        <div class="speed-group">
          ${[1, 5, 20, 60]
            .map(
              (m) =>
                `<button class="speed-btn ${this.speed === m ? 'active' : ''}" data-speed="${m}">${m}x</button>`
            )
            .join('')}
        </div>
        <button class="tool-btn" data-action="live">${t(this.lang, 'now')}</button>
      </div>
    `;

    this.clockEl = this.root.querySelector('#hud-clock')!;
    this.sliderEl = this.root.querySelector('#hud-time-slider')!;
    this.countMetroEl = this.root.querySelector('#cnt-metro')!;
    this.countWaterEl = this.root.querySelector('#cnt-water')!;
    this.countBusEl = this.root.querySelector('#cnt-bus')!;
    this.countFlightEl = this.root.querySelector('#cnt-flight')!;
    this.vehicleCardEl = this.root.querySelector('#hud-vehicle-card')!;
    this.hintEl = this.root.querySelector('#hud-hint')!;
    this.radarListEl = this.root.querySelector('#hud-radar-list')!;
    this.toastEl = this.root.querySelector('#hud-toast')!;
    this.liveBadgeEl = this.root.querySelector('#hud-live-badge')!;
    this.weatherEl = this.root.querySelector('#hud-weather')!;
    this.advisoryEl = this.root.querySelector('#hud-advisory')!;
    this.trafficEl = this.root.querySelector('#hud-traffic')!;
    this.aqiEl = this.root.querySelector('#hud-aqi') ?? undefined;
    this.pilotCardEl = this.root.querySelector('#hud-pilot-card')!;
    this.pilotSpeedEl = this.root.querySelector('#pilot-speed') ?? undefined;
    this.pilotAltEl = this.root.querySelector('#pilot-alt') ?? undefined;
    this.pilotCompassEl = this.root.querySelector('#pilot-compass') ?? undefined;
    this.pilotLandmarkEl = this.root.querySelector('#pilot-landmark') ?? undefined;
    this.pilotMetroInfoEl = this.root.querySelector('#pilot-metro-info') ?? undefined;
    this.lastVehicleCardId = null;

    this.prevCounts = { metro: -1, water: -1, bus: -1, flight: -1 };
    this.updateLiveStripDOM();
    if (this.openDrawer === 'radar') {
      this.renderRadarList();
    }
    this.bindEvents();
  }

  private renderPilotCardInner(): string {
    if (this.exploreMode === 'none') return '';
    const meta: Record<Exclude<ExploreMode, 'none'>, { icon: string; titleKey: string }> = {
      drive: { icon: ICON.car, titleKey: 'modeDrive' },
      walk: { icon: ICON.walk, titleKey: 'modeWalk' },
      'metro-ride': { icon: ICON.subway, titleKey: 'modeMetro' },
      drone: { icon: ICON.drone, titleKey: 'modeDrone' }
    };
    const info = meta[this.exploreMode];

    const controlsHtml =
      this.exploreMode === 'metro-ride'
        ? `
          <div class="vc-field-val" id="pilot-metro-info" style="font-size:11.5px">Metro Line 1</div>
          <button class="vc-follow-btn" data-action="switch-metro">${t(this.lang, 'switchTrain')}</button>
        `
        : `
          <div class="pilot-dpad">
            <div class="dpad-grid">
              <div></div>
              <button class="key-btn" data-vkey="forward">W</button>
              <div></div>
              <button class="key-btn" data-vkey="left">A</button>
              <button class="key-btn" data-vkey="backward">S</button>
              <button class="key-btn" data-vkey="right">D</button>
            </div>
            <div class="dpad-vert">
              ${
                this.exploreMode === 'drone'
                  ? `
                    <button class="key-btn" style="height:32px" data-vkey="up">UP ▲</button>
                    <button class="key-btn" style="height:32px" data-vkey="down">DN ▼</button>
                  `
                  : `<button class="key-btn" style="height:72px" data-vkey="boost">BOOST</button>`
              }
            </div>
          </div>
          <div class="pilot-hints">
            ${this.exploreMode === 'drone' ? `${t(this.lang, 'droneAltHint')} • ${t(this.lang, 'boostHint')}` : t(this.lang, 'boostHint')}
          </div>
        `;

    return `
      <div class="pilot-header">
        <div class="pilot-mode-badge">${info.icon}<span>${t(this.lang, info.titleKey)}</span></div>
        <button class="pilot-exit-btn" data-action="exit-explore">${t(this.lang, 'exitExplore')}</button>
      </div>
      <div class="pilot-body">
        <div class="pilot-telemetry">
          <div>
            <div class="vc-field-label">${t(this.lang, 'speedLabel')}</div>
            <div><span class="pilot-num" id="pilot-speed">0</span><span class="pilot-unit">km/h</span></div>
          </div>
          <div>
            <div class="vc-field-label">${t(this.lang, 'altitudeLabel')}</div>
            <div><span class="pilot-num" id="pilot-alt">0</span><span class="pilot-unit">m</span></div>
          </div>
        </div>
        <div class="pilot-compass-row">
          <span id="pilot-compass">NE 045°</span>
          <span id="pilot-landmark">Landmark 81</span>
          <div style="display:flex;gap:4px">
            <button class="pilot-rain-btn ${this.rainEnabled ? 'active' : ''}" data-action="toggle-rain">${this.lang === 'vi' ? 'MƯA' : 'RAIN'}</button>
            <button class="pilot-rain-btn ${this.soundEnabled ? 'active' : ''}" data-action="toggle-sound">${this.soundEnabled ? 'SFX' : 'MUTE'}</button>
          </div>
        </div>
        <div class="stamp-strip" title="${t(this.lang, 'stampsTitle')}">
          <span class="vc-field-label" style="color:var(--ink)">${t(this.lang, 'stampsTitle')} ${this.stampStates.filter((s) => s.collected).length}/${this.stampStates.length}</span>
          <div class="stamp-dots">
            ${this.stampStates
              .map(
                (s) =>
                  `<span class="stamp-dot ${s.collected ? 'collected' : ''}" title="${s.name}"></span>`
              )
              .join('')}
          </div>
        </div>
        ${controlsHtml}
      </div>
    `;
  }

  private renderPlannerInner(): string {
    const stations = METRO_LINE_1.stations;
    const stops = Math.abs(this.planToIdx - this.planFromIdx);
    const estMin = Math.max(2, Math.round(stops * 2.15));
    // Official HURC1 Metro Line 1 cashless fare scale (6,000 - 19,000 VND / 7,000 - 20,000 cash)
    const fareVnd = stops === 0 ? 0 : Math.min(20000, 7000 + Math.max(0, stops - 2) * 1200);
    const fareLabel = fareVnd === 0 ? '0đ' : `${Math.round(fareVnd / 1000)}k đ`;

    const opts = (selected: number) =>
      stations
        .map(
          (st, idx) =>
            `<option value="${idx}" ${idx === selected ? 'selected' : ''}>${st.code} • ${st.name[this.lang]}</option>`
        )
        .join('');

    return `
      <div>
        <div class="vc-field-label">${t(this.lang, 'plannerFrom')}</div>
        <select class="planner-select" id="planner-from">${opts(this.planFromIdx)}</select>
      </div>
      <div>
        <div class="vc-field-label">${t(this.lang, 'plannerTo')}</div>
        <select class="planner-select" id="planner-to">${opts(this.planToIdx)}</select>
      </div>
      <div class="planner-result">
        <div>
          <div class="planner-result-num">${stops}</div>
          <div class="planner-result-lbl">${t(this.lang, 'plannerStops')}</div>
        </div>
        <div>
          <div class="planner-result-num">~${estMin}</div>
          <div class="planner-result-lbl">${t(this.lang, 'plannerMin')}</div>
        </div>
        <div>
          <div class="planner-result-num">${fareLabel}</div>
          <div class="planner-result-lbl">HURC1</div>
        </div>
      </div>
      <div class="planner-actions">
        <button class="vc-follow-btn" data-action="plan-go">${t(this.lang, 'plannerGo')}</button>
        <button class="tool-btn" data-action="plan-clear">${t(this.lang, 'plannerClear')}</button>
      </div>
    `;
  }

  private renderLayerToggle(key: keyof LayerVisibility, color: string, label: string): string {
    const checked = this.visibility[key] ? 'checked' : '';
    return `
      <label class="layer-toggle">
        <span class="layer-toggle-left">
          <span class="layer-swatch" style="background:${color}"></span>
          <span>${label}</span>
        </span>
        <input type="checkbox" data-layer="${key}" ${checked} />
      </label>
    `;
  }

  private bindEvents(): void {
    this.root.querySelector('[data-action="underground"]')?.addEventListener('click', () => {
      this.cb.onToggleUnderground();
    });
    this.root.querySelector('[data-action="theme"]')?.addEventListener('click', () => {
      this.cb.onCycleTheme();
    });
    this.root.querySelector('[data-action="lang"]')?.addEventListener('click', () => {
      this.cb.onToggleLang();
    });
    this.root.querySelector('[data-action="drawer-layers"]')?.addEventListener('click', () => {
      this.openDrawer = this.openDrawer === 'layers' ? null : 'layers';
      this.render();
    });
    this.root.querySelector('[data-action="drawer-cameras"]')?.addEventListener('click', () => {
      this.openDrawer = this.openDrawer === 'cameras' ? null : 'cameras';
      this.render();
    });
    this.root.querySelector('[data-action="drawer-radar"]')?.addEventListener('click', () => {
      this.openDrawer = this.openDrawer === 'radar' ? null : 'radar';
      this.render();
    });
    this.root.querySelector('[data-action="drawer-explore"]')?.addEventListener('click', () => {
      this.openDrawer = this.openDrawer === 'explore' ? null : 'explore';
      this.render();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-explore]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.explore as ExploreMode;
        this.openDrawer = null;
        this.cb.onStartExplore(mode);
      });
    });
    this.root.querySelector('[data-action="exit-explore"]')?.addEventListener('click', () => {
      this.cb.onExitExplore();
    });
    this.root.querySelector('[data-action="switch-metro"]')?.addEventListener('click', () => {
      this.cb.onSwitchMetroTrain();
    });
    this.root.querySelector('[data-action="toggle-rain"]')?.addEventListener('click', () => {
      this.cb.onToggleRain();
    });
    this.root.querySelector('[data-action="toggle-sound"]')?.addEventListener('click', () => {
      this.cb.onToggleSound();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-action="toggle-tour"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.openDrawer = null;
        this.cb.onToggleTour();
      });
    });
    this.root.querySelector('[data-action="tour-next"]')?.addEventListener('click', () => {
      this.cb.onTourNext();
    });
    this.root.querySelector('[data-action="drawer-planner"]')?.addEventListener('click', () => {
      this.openDrawer = this.openDrawer === 'planner' ? null : 'planner';
      this.render();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-era]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextEra = Number(btn.dataset.era) as SaigonEra;
        this.cb.onSelectEra(nextEra);
      });
    });
    this.root.querySelector<HTMLSelectElement>('#planner-from')?.addEventListener('change', (e) => {
      this.planFromIdx = Number((e.target as HTMLSelectElement).value);
      this.render();
    });
    this.root.querySelector<HTMLSelectElement>('#planner-to')?.addEventListener('change', (e) => {
      this.planToIdx = Number((e.target as HTMLSelectElement).value);
      this.render();
    });
    this.root.querySelector('[data-action="plan-go"]')?.addEventListener('click', () => {
      this.cb.onPlanTrip(this.planFromIdx, this.planToIdx);
    });
    this.root.querySelector('[data-action="plan-clear"]')?.addEventListener('click', () => {
      this.cb.onClearTrip();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-vkey]').forEach((btn) => {
      const k = btn.dataset.vkey as keyof KeyState;
      const down = (e: Event) => {
        e.preventDefault();
        this.cb.onVirtualKey(k, true);
      };
      const up = () => this.cb.onVirtualKey(k, false);
      btn.addEventListener('mousedown', down);
      btn.addEventListener('mouseup', up);
      btn.addEventListener('mouseleave', up);
      btn.addEventListener('touchstart', down, { passive: false });
      btn.addEventListener('touchend', up);
    });
    this.root.querySelector('[data-action="pause"]')?.addEventListener('click', () => {
      this.cb.onTogglePause();
    });
    this.root.querySelector('[data-action="live"]')?.addEventListener('click', () => {
      this.cb.onSyncLive();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-radar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.radar as RadarFilter;
        this.radarFilter = filter;
        this.openDrawer = 'radar';
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-rfilter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.radarFilter = btn.dataset.rfilter as RadarFilter;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mult = Number(btn.dataset.speed);
        this.cb.onSpeedChange(mult);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-time-sec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onScrubTime(Number(btn.dataset.timeSec));
      });
    });

    this.root.querySelector<HTMLInputElement>('#toggle-live-adsb')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      this.liveAdsbEnabled = checked;
      this.cb.onToggleLiveAdsb(checked);
    });

    this.root.querySelectorAll<HTMLInputElement>('[data-layer]').forEach((input) => {
      input.addEventListener('change', () => {
        const key = input.dataset.layer as keyof LayerVisibility;
        this.visibility = { ...this.visibility, [key]: input.checked };
        if (key === 'simulatePlannedMetro' && input.checked) {
          this.visibility.plannedMetro = true;
        }
        this.cb.onVisibilityChange(this.visibility);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = CAMERA_PRESETS.find((p) => p.id === btn.dataset.preset);
        if (preset) {
          this.openDrawer = null;
          this.cb.onSelectPreset(preset);
          this.render();
        }
      });
    });

    this.sliderEl.addEventListener('mousedown', () => {
      this.isScrubbing = true;
    });
    this.sliderEl.addEventListener('touchstart', () => {
      this.isScrubbing = true;
    });
    const endScrub = () => {
      this.isScrubbing = false;
    };
    this.sliderEl.addEventListener('mouseup', endScrub);
    this.sliderEl.addEventListener('touchend', endScrub);
    this.sliderEl.addEventListener('input', () => {
      this.cb.onScrubTime(Number(this.sliderEl.value));
    });
  }
}
