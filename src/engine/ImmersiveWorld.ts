import * as THREE from 'three';
import { METRO_LINE_1 } from '../data/metro';
import { TOURISM_POIS } from '../data/tourism';
import type { ActiveVehicle } from '../types';
import { buildSaigon3DEnvironment } from './ImmersiveLandmarks';
import { buildOsmUrbanMeshes, type OsmUrbanData } from './OsmUrbanBuilder';
import { loadPlayerCarModel } from './PlayerCarModel';
import type { PlayerPose } from './PlayerController';
import {
  createAircraftMesh,
  createBusMesh,
  createDoubleDeckerBusMesh,
  createMetroCarMesh,
  createPlayerCarMesh,
  createPlayerDroneMesh,
  createPlayerWalkerMesh,
  createWaterbusMesh,
  disposeVehicleObject
} from './VehicleModels';

const ORIGIN_LNG = 106.706;
const ORIGIN_LAT = 10.785;
const METERS_PER_DEG_LAT = 110574;
const METERS_PER_DEG_LNG = 111320 * Math.cos((ORIGIN_LAT * Math.PI) / 180);

export function lngLatAltToWorld(lng: number, lat: number, alt = 0): THREE.Vector3 {
  const x = (lng - ORIGIN_LNG) * METERS_PER_DEG_LNG; // +X = East
  const z = -(lat - ORIGIN_LAT) * METERS_PER_DEG_LAT; // -Z = North, +Z = South
  return new THREE.Vector3(x, alt, z);
}

interface WorldVehicleNode {
  cars: THREE.Object3D[];
}

export class ImmersiveWorld {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;
  private stars: THREE.Points;
  private rainLines: THREE.LineSegments;
  private rainEnabled = false;
  private waterMat: THREE.MeshStandardMaterial;
  private winMat: THREE.MeshStandardMaterial;
  private osmBuildingMat?: THREE.MeshStandardMaterial;
  private osmLampMat?: THREE.MeshStandardMaterial;
  private osmShopMats: THREE.MeshStandardMaterial[] = [];
  private poiBeacons: { mesh: THREE.Mesh; baseY: number; phase: number }[] = [];
  private skyMat: THREE.ShaderMaterial;
  private fallbackUrbanGroup: THREE.Group;

  private vehicleRoot = new THREE.Group();
  private vehicleNodes = new Map<string, WorldVehicleNode>();

  private playerCar: THREE.Group;
  private playerCarModelRequested = false;
  private playerWalker: THREE.Group;
  private playerDrone: THREE.Group;

  // Smooth camera state + mouse look offset
  private camPos = new THREE.Vector3(0, 50, 0);
  private camLook = new THREE.Vector3(0, 40, -100);
  private camInitialized = false;
  private lookYawOffset = 0;
  private lookPitchOffset = 0;
  private isDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private active = false;

  constructor(container: HTMLElement) {
    this.container = container;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'immersive-canvas';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0x0f172a, 0.00022);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0x0f172a);

    this.camera = new THREE.PerspectiveCamera(
      66,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.4,
      9000
    );

    // Atmospheric sky gradient dome
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x1d4ed8) },
        horizonColor: { value: new THREE.Color(0x93c5fd) }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          gl_FragColor = vec4(mix(horizonColor, topColor, pow(h, 0.55)), 1.0);
        }
      `
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(6200, 24, 16), this.skyMat);
    skyDome.frustumCulled = false;
    this.scene.add(skyDome);

    // Lighting + Dynamic Shadow Frustum
    this.hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff7ed, 1.8);
    this.sunLight.position.set(420, 680, 320);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.left = -520;
    this.sunLight.shadow.camera.right = 520;
    this.sunLight.shadow.camera.top = 520;
    this.sunLight.shadow.camera.bottom = -520;
    this.sunLight.shadow.camera.near = 60;
    this.sunLight.shadow.camera.far = 1800;
    this.sunLight.shadow.bias = -0.0006;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Twinkling starfield dome for evening/night immersion
    this.stars = this.createStarfield();
    this.scene.add(this.stars);

    // 3D Saigon Rain particle system (follows camera)
    this.rainLines = this.createRainSystem();
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    // Build 3D Saigon landmarks + fallback skyline, then stream real OSM streets & buildings
    const env = buildSaigon3DEnvironment(lngLatAltToWorld);
    this.waterMat = env.waterMat;
    this.winMat = env.winMat;
    this.fallbackUrbanGroup = env.fallbackUrbanGroup;
    this.scene.add(env.group);

    void this.loadRealOsmUrban(env.winTex);

    // Build 3D Metro Line 1 elevated viaduct + glowing underground subway tunnel rings + station canopies!
    this.scene.add(this.buildMetro3DInfrastructure());

    // Floating 3D Tourism & Public Utility POI beacons in the 3D world
    this.scene.add(this.buildTourismBeacons());

    // Live transit vehicles root
    this.scene.add(this.vehicleRoot);

    // Player 3D avatars
    this.playerCar = createPlayerCarMesh();
    this.playerWalker = createPlayerWalkerMesh();
    this.playerDrone = createPlayerDroneMesh();
    for (const p of [this.playerCar, this.playerWalker, this.playerDrone]) {
      p.visible = false;
      this.scene.add(p);
    }

    this.bindEvents();
  }

  /**
   * Lazily swaps the procedural player car for the scanned glTF model the first
   * time drive mode is used. The procedural mesh stays as fallback if loading fails.
   */
  private async upgradePlayerCarModel(): Promise<void> {
    if (this.playerCarModelRequested) return;
    this.playerCarModelRequested = true;
    try {
      const model = await loadPlayerCarModel(this.renderer);
      for (const child of this.playerCar.children) child.visible = false;
      this.playerCar.add(model);
    } catch (err) {
      console.warn('[ImmersiveWorld] player car model failed to load, keeping procedural car', err);
    }
  }

  private async loadRealOsmUrban(winTex: THREE.CanvasTexture): Promise<void> {
    try {
      const res = await fetch('./data/saigon-urban.json');
      if (!res.ok) return;
      const data = (await res.json()) as OsmUrbanData;
      const built = buildOsmUrbanMeshes(data, winTex, this.waterMat);
      this.osmBuildingMat = built.buildingMat;
      this.osmLampMat = built.lampMat;
      this.osmShopMats = built.shophouseMats;
      this.scene.add(built.group);
      this.fallbackUrbanGroup.visible = false;
    } catch {
      // Keep fallback procedural skyline if offline/missing
    }
  }

  private createStarfield(): THREE.Points {
    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.45;
      const r = 3600;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.max(120, r * Math.cos(phi));
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 7,
      transparent: true,
      opacity: 0.75,
      fog: false
    });
    return new THREE.Points(geo, mat);
  }

  private buildMetro3DInfrastructure(): THREE.Group {
    const group = new THREE.Group();
    const pts = METRO_LINE_1.path.map((p) => lngLatAltToWorld(p.coord[0], p.coord[1], p.altitude));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.15);

    // Continuous glowing blue track guideway
    const trackGeo = new THREE.TubeGeometry(curve, 240, 2.6, 8, false);
    const trackMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.4
    });
    group.add(new THREE.Mesh(trackGeo, trackMat));

    // Elevated concrete viaduct piers & underground neon tunnel arches
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 });
    const ringGeo = new THREE.TorusGeometry(9.5, 0.55, 8, 20, Math.PI);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const samples = 220;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const p = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);

      if (p.y >= 6 && i % 3 === 0) {
        // Elevated concrete support pier
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.9, p.y, 8), pillarMat);
        pier.position.set(p.x, p.y / 2, p.z);
        group.add(pier);
      } else if (p.y < -3) {
        // Glowing arched underground tunnel rib!
        const arch = new THREE.Mesh(ringGeo, ringMat);
        arch.position.set(p.x, p.y - 1.2, p.z);
        arch.lookAt(p.x + tangent.x, p.y - 1.2 + tangent.y, p.z + tangent.z);
        group.add(arch);
      }
    }

    // Metro Line 1 station canopies & underground entrance portals
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.4
    });
    const platformMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
    for (const st of METRO_LINE_1.stations) {
      const pos = lngLatAltToWorld(st.coord[0], st.coord[1], st.altitude);
      if (st.elevationType === 'elevated') {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 46), platformMat);
        deck.position.set(pos.x, pos.y - 0.8, pos.z);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(18, 0.9, 48), canopyMat);
        roof.position.set(pos.x, pos.y + 5.6, pos.z);
        group.add(deck, roof);
      } else {
        // Glowing surface entrance marker above underground stations
        const portal = new THREE.Mesh(new THREE.BoxGeometry(12, 3.2, 12), canopyMat);
        portal.position.set(pos.x, 1.6, pos.z);
        group.add(portal);
      }
    }

    return group;
  }

  private buildTourismBeacons(): THREE.Group {
    const group = new THREE.Group();
    const diamondGeo = new THREE.OctahedronGeometry(3.2, 0);
    const ringGeo = new THREE.RingGeometry(4.2, 5.4, 24);
    ringGeo.rotateX(-Math.PI / 2);

    TOURISM_POIS.forEach((poi, idx) => {
      const colorHex =
        poi.category === 'landmark'
          ? 0xd9381e
          : poi.category === 'park'
            ? 0x0f8a5f
            : 0x7c3aed;

      const pos = lngLatAltToWorld(poi.coord[0], poi.coord[1], 0);
      const baseY = poi.id === 'poi-landmark-81' ? 475 : poi.id === 'poi-bitexco' ? 275 : 42;

      const diamondMat = new THREE.MeshBasicMaterial({ color: colorHex });
      const diamond = new THREE.Mesh(diamondGeo, diamondMat);
      diamond.position.set(pos.x, baseY, pos.z);
      group.add(diamond);
      this.poiBeacons.push({ mesh: diamond, baseY, phase: idx * 0.7 });

      const ringMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(pos.x, 0.32, pos.z);
      group.add(ring);
    });

    return group;
  }

  private createRainSystem(): THREE.LineSegments {
    const dropCount = 900;
    const positions = new Float32Array(dropCount * 6);
    for (let i = 0; i < dropCount; i++) {
      const x = (Math.random() - 0.5) * 180;
      const y = Math.random() * 110;
      const z = (Math.random() - 0.5) * 180;
      const idx = i * 6;
      positions[idx] = x;
      positions[idx + 1] = y;
      positions[idx + 2] = z;
      positions[idx + 3] = x - 0.6;
      positions[idx + 4] = y - 4.2;
      positions[idx + 5] = z - 0.4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.48
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.frustumCulled = false;
    return lines;
  }

  setRainEnabled(enabled: boolean): void {
    this.rainEnabled = enabled;
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', (e) => {
      if (!this.active) return;
      this.isDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    });
    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.active || !this.isDragging) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.lookYawOffset -= dx * 0.0045;
      this.lookPitchOffset = Math.max(-0.6, Math.min(0.7, this.lookPitchOffset - dy * 0.0035));
    });

    // Mobile & tablet touch swipe 360° look-around
    canvas.addEventListener(
      'touchstart',
      (e) => {
        if (!this.active || e.touches.length !== 1) return;
        this.isDragging = true;
        this.lastMouseX = e.touches[0].clientX;
        this.lastMouseY = e.touches[0].clientY;
      },
      { passive: true }
    );
    canvas.addEventListener(
      'touchmove',
      (e) => {
        if (!this.active || !this.isDragging || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - this.lastMouseX;
        const dy = e.touches[0].clientY - this.lastMouseY;
        this.lastMouseX = e.touches[0].clientX;
        this.lastMouseY = e.touches[0].clientY;
        this.lookYawOffset -= dx * 0.0055;
        this.lookPitchOffset = Math.max(-0.6, Math.min(0.7, this.lookPitchOffset - dy * 0.0045));
      },
      { passive: true }
    );
    canvas.addEventListener('touchend', () => {
      this.isDragging = false;
    });

    window.addEventListener('resize', () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });
  }

  setActive(active: boolean): void {
    if (this.active === active) return;
    this.active = active;
    this.container.classList.toggle('active', active);
    if (active) {
      this.camInitialized = false;
      this.lookYawOffset = 0;
      this.lookPitchOffset = 0;
    }
  }

  isActive(): boolean {
    return this.active;
  }

  /** Shop signs & interiors light up after dusk; upper-floor windows glow softer. */
  private setShopGlow(night: number): void {
    const [shop, upper] = this.osmShopMats;
    if (shop) shop.emissiveIntensity = 0.08 + night * 1.1;
    if (upper) upper.emissiveIntensity = 0.02 + night * 0.75;
  }

  private updateAtmosphere(daylightFactor: number, isUnderground: boolean): void {
    if (isUnderground) {
      const ugColor = new THREE.Color(0x040b18);
      this.scene.background = ugColor;
      this.fog.color.copy(ugColor);
      this.fog.density = 0.0012;
      this.skyMat.uniforms.topColor.value.copy(ugColor);
      this.skyMat.uniforms.horizonColor.value.copy(ugColor);
      this.hemiLight.intensity = 0.7;
      this.sunLight.intensity = 0.35;
      this.stars.visible = false;
      this.winMat.emissiveIntensity = 0.85;
      if (this.osmBuildingMat) this.osmBuildingMat.emissiveIntensity = 0.65;
      this.setShopGlow(0.5);
      return;
    }

    const nightSky = new THREE.Color(0x081024);
    const sunsetSky = new THREE.Color(0x7c3f58);
    const daySky = new THREE.Color(0x60a5fa);

    const nightTop = new THREE.Color(0x020617);
    const sunsetTop = new THREE.Color(0x1e293b);
    const dayTop = new THREE.Color(0x0284c7);

    const skyColor = new THREE.Color();
    const topColor = new THREE.Color();
    if (daylightFactor < 0.5) {
      skyColor.copy(nightSky).lerp(sunsetSky, daylightFactor * 2);
      topColor.copy(nightTop).lerp(sunsetTop, daylightFactor * 2);
    } else {
      skyColor.copy(sunsetSky).lerp(daySky, (daylightFactor - 0.5) * 2);
      topColor.copy(sunsetTop).lerp(dayTop, (daylightFactor - 0.5) * 2);
    }

    this.scene.background = skyColor;
    this.fog.color.copy(skyColor);
    this.fog.density = 0.00018;
    this.skyMat.uniforms.topColor.value.copy(topColor);
    this.skyMat.uniforms.horizonColor.value.copy(skyColor);
    this.hemiLight.intensity = 0.55 + daylightFactor * 0.85;
    this.sunLight.intensity = 0.45 + daylightFactor * 1.75;
    this.stars.visible = daylightFactor < 0.55;
    (this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - daylightFactor * 1.9);
    const winEmit = 0.16 + (1 - daylightFactor) * 0.72;
    this.winMat.emissiveIntensity = winEmit;
    if (this.osmBuildingMat) this.osmBuildingMat.emissiveIntensity = winEmit * 0.78;
    this.setShopGlow(1 - daylightFactor);
    if (this.osmLampMat) this.osmLampMat.emissiveIntensity = 0.15 + (1 - daylightFactor) * 1.65;
    this.waterMat.emissiveIntensity = 0.14 + (1 - daylightFactor) * 0.25;
  }

  private syncVehicles(vehicles: ActiveVehicle[]): void {
    const activeIds = new Set<string>();

    for (const v of vehicles) {
      activeIds.add(v.id);
      let node = this.vehicleNodes.get(v.id);
      if (!node) {
        node = this.createVehicleNode(v);
        this.vehicleNodes.set(v.id, node);
        for (const car of node.cars) this.vehicleRoot.add(car);
      }

      if (v.cars && v.cars.length > 0 && node.cars.length === v.cars.length) {
        for (let i = 0; i < v.cars.length; i++) {
          const cp = v.cars[i];
          const mesh = node.cars[i];
          const p = lngLatAltToWorld(cp.lng, cp.lat, cp.altitude + 1.5);
          mesh.position.copy(p);
          mesh.rotation.order = 'YXZ';
          mesh.rotation.y = -cp.bearing;
          mesh.rotation.x = cp.pitch;
        }
      } else {
        const mesh = node.cars[0];
        const p = lngLatAltToWorld(v.lng, v.lat, v.altitude + (v.kind === 'flight' ? 0 : 0.5));
        mesh.position.copy(p);
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = -v.bearing;
        mesh.rotation.x = v.pitch;
      }
    }

    for (const [id, node] of this.vehicleNodes.entries()) {
      if (!activeIds.has(id)) {
        for (const car of node.cars) {
          this.vehicleRoot.remove(car);
          disposeVehicleObject(car);
        }
        this.vehicleNodes.delete(id);
      }
    }
  }

  private createVehicleNode(v: ActiveVehicle): WorldVehicleNode {
    if (v.kind === 'metro' || v.kind === 'future-metro') {
      const count = v.cars?.length ?? 3;
      const cars: THREE.Object3D[] = [];
      for (let i = 0; i < count; i++) {
        cars.push(createMetroCarMesh(v.color, v.accentColor ?? '#38bdf8', i === 0, i === count - 1));
      }
      return { cars };
    }
    if (v.kind === 'waterbus') return { cars: [createWaterbusMesh()] };
    if (v.kind === 'flight') {
      return { cars: [createAircraftMesh(v.color, v.accentColor ?? '#ffffff')] };
    }
    if (v.routeId === 'bus-city01') {
      return { cars: [createDoubleDeckerBusMesh()] };
    }
    return { cars: [createBusMesh(v.color)] };
  }

  render(pose: PlayerPose, vehicles: ActiveVehicle[], daylightFactor: number): void {
    if (!this.active) return;

    const isUnderground = pose.mode === 'metro-ride' && pose.altitude < -2;
    this.updateAtmosphere(daylightFactor, isUnderground);
    this.syncVehicles(vehicles);

    // Gently decay manual mouse look offset back toward center when not dragging
    if (!this.isDragging) {
      this.lookYawOffset *= 0.96;
      this.lookPitchOffset *= 0.96;
    }

    const pWorld = lngLatAltToWorld(pose.lng, pose.lat, pose.altitude);
    this.sunLight.position.set(pWorld.x + 360, 620, pWorld.z + 280);
    this.sunLight.target.position.set(pWorld.x, 0, pWorld.z);
    this.sunLight.target.updateMatrixWorld();

    this.playerCar.visible = false;
    this.playerWalker.visible = false;
    this.playerDrone.visible = false;

    const totalYaw = pose.bearing + this.lookYawOffset;
    const forward = new THREE.Vector3(Math.sin(totalYaw), 0, -Math.cos(totalYaw));
    const targetCamPos = new THREE.Vector3();
    const targetLookAt = new THREE.Vector3();
    let targetFov = 66;

    if (pose.mode === 'drive') {
      if (!this.playerCarModelRequested) void this.upgradePlayerCarModel();
      this.playerCar.visible = true;
      this.playerCar.position.set(pWorld.x, 0.25, pWorld.z);
      this.playerCar.rotation.order = 'YXZ';
      this.playerCar.rotation.y = -pose.bearing;
      this.playerCar.rotation.z = pose.roll;

      // Exciting low 3rd-person chase camera behind the EV car!
      targetCamPos.copy(pWorld).addScaledVector(forward, -14).add(new THREE.Vector3(0, 5.2, 0));
      targetLookAt
        .copy(pWorld)
        .addScaledVector(forward, 38)
        .add(new THREE.Vector3(0, 3.8 + this.lookPitchOffset * 25, 0));
      targetFov = 66 + Math.min(18, (pose.speedKmh / 120) * 18);
    } else if (pose.mode === 'walk') {
      const bob = pose.speedKmh > 1 ? Math.abs(Math.sin(pose.animPhase * 9)) * 0.22 : 0;
      this.playerWalker.visible = true;
      this.playerWalker.position.set(pWorld.x, bob, pWorld.z);
      this.playerWalker.rotation.order = 'YXZ';
      this.playerWalker.rotation.y = -pose.bearing;

      // Cozy over-shoulder street-level pedestrian camera looking up at the skyline!
      targetCamPos.copy(pWorld).addScaledVector(forward, -6.5).add(new THREE.Vector3(0, 3.2 + bob, 0));
      targetLookAt
        .copy(pWorld)
        .addScaledVector(forward, 42)
        .add(new THREE.Vector3(0, 8.5 + this.lookPitchOffset * 30, 0));
      targetFov = 68;
    } else if (pose.mode === 'metro-ride') {
      // True Driver's Cab first-person POV right at the front of the Metro Line 1 train!
      const cabForward = new THREE.Vector3(
        Math.sin(totalYaw) * Math.cos(pose.pitch),
        Math.sin(pose.pitch),
        -Math.cos(totalYaw) * Math.cos(pose.pitch)
      );
      targetCamPos.copy(pWorld).addScaledVector(cabForward, 11.5).add(new THREE.Vector3(0, 4.4, 0));
      targetLookAt
        .copy(pWorld)
        .addScaledVector(cabForward, 85)
        .add(new THREE.Vector3(0, 4.2 + this.lookPitchOffset * 35, 0));
      targetFov = 70 + Math.min(10, (pose.speedKmh / 80) * 10);
    } else if (pose.mode === 'drone') {
      const hover = Math.sin(pose.animPhase * 3.5) * 0.45;
      this.playerDrone.visible = true;
      this.playerDrone.position.set(pWorld.x, pWorld.y + hover, pWorld.z);
      this.playerDrone.rotation.order = 'YXZ';
      this.playerDrone.rotation.y = -pose.bearing;
      this.playerDrone.rotation.x = pose.pitch;
      this.playerDrone.rotation.z = pose.roll;
      this.playerDrone.scale.setScalar(1.35);

      this.playerDrone.traverse((child) => {
        if (child.userData.isRotor) child.rotation.y = pose.animPhase * 32;
      });

      // Dramatic aerial FPV chase camera soaring over Saigon River & Landmark 81!
      targetCamPos
        .copy(pWorld)
        .addScaledVector(forward, -16)
        .add(new THREE.Vector3(0, 5.5, 0));
      targetLookAt
        .copy(pWorld)
        .addScaledVector(forward, 95)
        .add(new THREE.Vector3(0, -12 + this.lookPitchOffset * 65, 0));
      targetFov = 72 + Math.min(14, (pose.speedKmh / 160) * 14);
    }

    if (!this.camInitialized) {
      this.camPos.copy(targetCamPos);
      this.camLook.copy(targetLookAt);
      this.camInitialized = true;
    } else {
      const smooth = pose.mode === 'metro-ride' ? 0.25 : 0.14;
      this.camPos.lerp(targetCamPos, smooth);
      this.camLook.lerp(targetLookAt, smooth);
    }

    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov += (targetFov - this.camera.fov) * 0.12;
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Gently bob & rotate 3D Tourism POI beacons
    for (const b of this.poiBeacons) {
      b.mesh.rotation.y = pose.animPhase * 1.4 + b.phase;
      b.mesh.position.y = b.baseY + Math.sin(pose.animPhase * 2.2 + b.phase) * 2.4;
    }

    // Animate 3D Saigon rain streaks around the camera when raining (and above ground)
    const showRain = this.rainEnabled && !isUnderground;
    this.rainLines.visible = showRain;
    if (showRain) {
      this.rainLines.position.set(this.camPos.x, Math.max(0, this.camPos.y - 45), this.camPos.z);
      const posAttr = this.rainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 1] -= 2.4;
        arr[i + 4] -= 2.4;
        if (arr[i + 1] < 0) {
          arr[i + 1] = 110;
          arr[i + 4] = 105.8;
        }
      }
      posAttr.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
