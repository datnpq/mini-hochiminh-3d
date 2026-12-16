# AGENTS.md — Mini Ho Chi Minh 3D

## Project Overview

**Mini Ho Chi Minh 3D** is an open-source, zero-API-key real-time 3D digital twin and interactive WebGL explorer of Ho Chi Minh City's public transportation network, built with **TypeScript**, **Vite**, **MapLibre GL JS**, and **Three.js**.

- Entry HTML: `index.html` (`#map`, `#immersive`, `#hud` inside `#app`)
- Application entry: `src/main.ts`
- Shared types: `src/types.ts`

## Commands

| Command | Purpose | Notes |
|---|---|---|
| `npm install` | Install dependencies | Use `npm ci` in CI (Node 22 in `.github/workflows/deploy.yml`) |
| `npm run dev` | Start Vite dev server | Port `5173`; proxies `/api/adsb` and `/api/opensky` (`vite.config.ts`) |
| `npm run build` | Typecheck and production build | Runs `tsc && vite build`, outputs to `dist/` |
| `npm run preview` | Preview production build locally | Serves `dist/` via Vite |
| `npm test` | Run engine unit tests | Uses Node 22 built-in test runner (`tests/*.test.mjs`) |

> Always run `npm test` and `npm run build` to verify TypeScript (`strict: true` in `tsconfig.json`), geometry/math invariants, and Vite bundling before finishing changes.

## Architecture & Key Modules

### `src/data/` — Transit Data, Presets & Localization
- `src/data/metro.ts`: `METRO_LINE_1` and `PLANNED_METRO_LINES` (`TransitRoute` definitions)
- `src/data/waterbus.ts`: `SAIGON_WATERBUS`
- `src/data/buses.ts`: `BUS_ROUTES`
- `src/data/flights.ts`: `SGN_RUNWAYS` and `SGN_FLIGHTS` (Tan Son Nhat International Airport)
- `src/data/presets.ts`: `CAMERA_PRESETS`
- `src/data/tourism.ts`: `TOURISM_POIS` (District 1 / Binh Thanh / Thu Duc / Cholon landmarks, parks, and public parking hubs)
- `src/data/i18n.ts`: Bilingual `vi` / `en` dictionary (`t(lang, key)`)

### `src/engine/` — Simulation, MapLibre & Three.js Rendering
- `src/engine/Clock.ts`: `SimClock` — ICT (UTC+7) simulation clock, playback speed multiplier, and daylight factor.
- `src/engine/geo.ts`: Geographic helpers (`haversineMeters`, `computeBearingRad`, `buildSampledPath`, `samplePathAtDistance`, `projectCoordToPathDist`).
- `src/engine/Simulator.ts`: `TransitSimulator` — compiles routes/flights into sampled 3D paths, advances vehicle poses (`ActiveVehicle`), and computes upcoming station departures (`StationDeparture`).
- `src/engine/MapController.ts`: `MapController` — manages MapLibre GL JS with OpenFreeMap styles (`liberty` / `dark`), GeoJSON route/station layers, underground mode, camera presets, and vehicle/player follow mode.
- `src/engine/ThreeLayer.ts`: `ThreeTransitLayer` — implements `maplibregl.CustomLayerInterface` to render 3D vehicles, Metro Line 1 viaduct, planned tunnels, selection ring, and player marker anchored around `[106.706, 10.785]`.
- `src/engine/ImmersiveWorld.ts`: `ImmersiveWorld` — standalone full-screen Three.js WebGL scene for immersive explore modes (`drive`, `walk`, `metro-ride`, `drone`), lazy-loaded in `src/main.ts` only when the user enters explore mode to avoid allocating a second WebGL context on initial load.
- `src/engine/ImmersiveLandmarks.ts`: `SAIGON_LANDMARKS` and `buildSaigon3DEnvironment` — procedural 3D Saigon landmarks (Landmark 81, Bitexco Tower, Ba Son Bridge, Ben Thanh Market, etc.) positioned via `lngLatAltToWorld(lng, lat, alt)`.
- `src/engine/VehicleModels.ts`: Procedural Three.js vehicle/player meshes (`createMetroCarMesh`, `createWaterbusMesh`, `createBusMesh`, `createDoubleDeckerBusMesh`, `createAircraftMesh`, `createPlayerCarMesh`, `createPlayerWalkerMesh`, `createPlayerDroneMesh`, `disposeVehicleObject`).
- `src/engine/PlayerController.ts`: `PlayerController` — keyboard and virtual control physics for `ExploreMode` (`none`, `drive`, `walk`, `metro-ride`, `drone`).
- `src/engine/LiveData.ts`: `LiveDataManager` — fetches Open-Meteo weather/air quality (`pm2_5`, `us_aqi`, `uv_index`), computes `TourismAdvisory`, and fetches live ADS-B flight data (via local Vite proxy, optional `?adsbProxy=` / `VITE_ADSB_PROXY` Cloudflare Worker in `workers/adsb-proxy.js`, or scheduled `SGN_FLIGHTS` fallback).

### `src/ui/` & `src/styles/`
- `src/ui/HUD.ts`: `HUD` — renders the bilingual overlay UI, live radar/vehicle list, layer/theme/underground toggles, time scrubber, and explore-mode pilot telemetry using inline SVG icons.
- `src/styles/main.css`: Application and HUD styles.

## Conventions & Guidelines

- **Coordinates**: All geographic coordinates use `[lng, lat]` in WGS84 (`Station.coord`, `TrackPoint.coord`, `CameraPreset.center`). `altitude` is in meters (`< 0` underground, `> 0` elevated/airborne).
- **Bilingual Support**: User-facing strings must support both `'vi'` and `'en'` via `LocalizedText` (`{ vi: string; en: string }`) or `src/data/i18n.ts`.
- **Adding Transit Routes**: Add `TransitRoute` objects to `src/data/buses.ts` or `src/data/metro.ts`; `TransitSimulator` and `MapController` / `ThreeTransitLayer` pick them up automatically.
- **Adding 3D Landmarks**: Add procedural Three.js builders in `src/engine/ImmersiveLandmarks.ts` and register coordinates in `SAIGON_LANDMARKS` using the `toWorld(lng, lat, 0)` helper.
- **External Assets & API Keys**: Keep the app zero-API-key and procedural/CDN-free for 3D models (Three.js geometry + canvas textures). The one exception is the drive-mode player car: `public/models/player-car.glb` (owner-scanned, meshopt + WebP via `gltf-transform optimize`, ~1.5 MB), loaded by `src/engine/PlayerCarModel.ts` only on first entry to drive mode, with the procedural `createPlayerCarMesh` kept as fallback. Any new bundled model must be self-hosted under `public/models/`, compressed, lazy-loaded, have a clear license, and have a procedural fallback.
- **WebGL Resource Management**: Preserve lazy-loading of `ImmersiveWorld` in `src/main.ts` and clean up Three.js geometries/materials with `disposeVehicleObject` when removing vehicles.
- **Deployment**: `.github/workflows/deploy.yml` builds with `npm ci` + `npm run build` and deploys `./dist` to GitHub Pages (`vite.config.ts` uses `base: './'`).
