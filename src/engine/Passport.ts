import { SAIGON_LANDMARKS, type LandmarkPoi } from './ImmersiveLandmarks';
import { haversineMeters } from './geo';

const STORAGE_KEY = 'mini-hcmc-3d-stamps-v1';

export class SaigonPassport {
  private collected = new Set<string>();

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          for (const id of arr) {
            if (typeof id === 'string') this.collected.add(id);
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  private save(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.collected]));
    } catch {
      // ignore
    }
  }

  /** Check player coordinates; returns newly stamped landmark if within 175m */
  checkProximity(lng: number, lat: number): LandmarkPoi | null {
    for (const lm of SAIGON_LANDMARKS) {
      if (this.collected.has(lm.nameEn)) continue;
      const dist = haversineMeters([lng, lat], [lm.lng, lm.lat]);
      if (dist <= 175) {
        this.collected.add(lm.nameEn);
        this.save();
        return lm;
      }
    }
    return null;
  }

  has(nameEn: string): boolean {
    return this.collected.has(nameEn);
  }

  getCount(): number {
    return this.collected.size;
  }

  getTotal(): number {
    return SAIGON_LANDMARKS.length;
  }

  getAll(): { landmark: LandmarkPoi; collected: boolean }[] {
    return SAIGON_LANDMARKS.map((lm) => ({
      landmark: lm,
      collected: this.collected.has(lm.nameEn)
    }));
  }
}
