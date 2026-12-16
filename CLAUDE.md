# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Read `@AGENTS.md` first: it holds the module map, commands table, and project conventions (coordinates, bilingual strings, adding routes/landmarks, zero-API-key rule, deployment). This file only adds what AGENTS.md does not cover.

## Commands

- `npm run dev` — Vite on port 5173 (proxies `/api/adsb` → adsb.lol, `/api/opensky` → OpenSky).
- `npm run build` — `tsc && vite build`; `tsc` is the only typecheck/lint step (no ESLint/Prettier configured).
- `npm test` — `node --experimental-strip-types --test tests/*.test.mjs` (needs Node 22.6+).
- Single test: `node --experimental-strip-types --test --test-name-pattern="SimClock" tests/engine.test.mjs`
- Tests are `.mjs` files that import `.ts` sources directly with explicit `.ts` extensions via Node type-stripping, so only modules free of TS-only syntax (enums, parameter properties, etc.) and free of browser/Vite-only APIs at import time can be unit-tested. Keep `geo.ts`, `Clock.ts`, `OsmUrbanBuilder.ts`, and `src/data/*` importable this way.

## Architecture: two separate 3D render paths

The app has two independent Three.js scenes with **different coordinate frames** — check which one you are in before touching geometry:

1. **Map overlay** (`ThreeLayer.ts`): a MapLibre `CustomLayerInterface` that draws vehicles, the Metro viaduct and tunnels into the MapLibre WebGL context, anchored at `[106.706, 10.785]` using MapLibre's Mercator matrix. Always loaded.
2. **Immersive world** (`ImmersiveWorld.ts`): a separate full-screen WebGL context, dynamically `import()`ed from `src/main.ts` only when an explore mode starts. It uses local meters from the same origin via `lngLatAltToWorld` (+X = east, −Z = north, Y = altitude). `ImmersiveLandmarks.ts` and `OsmUrbanBuilder.ts` build into this frame.

`TransitSimulator` (`Simulator.ts`) is the single source of vehicle state for both: it compiles `src/data/*` routes into sampled paths (`geo.ts`) and is advanced by `SimClock` (ICT/UTC+7 sim time with speed multiplier). `MapController`, `ThreeTransitLayer`, `ImmersiveWorld` and `HUD` all read from it; `LiveDataManager` feeds weather/AQI/ADS-B in parallel.

## Static urban data

- `public/data/saigon-urban.json` (~800 KB) holds pre-decoded OpenFreeMap z14 tiles (x 13047–13049, y 7697–7699: roads, building footprints/heights, parks, water) already in immersive-world meters (flattened `[x0, z0, x1, z1, …]`; see the `OsmUrbanData` types in `OsmUrbanBuilder.ts`). No generator script exists in the repo; it was extracted once (Overpass was unreachable). A test checks its validity.
- Load it with the relative path `./data/saigon-urban.json`, because `base: './'` is needed for GitHub Pages subpath hosting.

## ADS-B proxy worker

`workers/adsb-proxy.js` is an optional Cloudflare Worker used in production in place of the Vite dev proxy: `npx wrangler deploy workers/adsb-proxy.js --name mini-hcmc-proxy`, then pass `?adsbProxy=<url>` or set `VITE_ADSB_PROXY` at build time. Without it, flights fall back to scheduled `SGN_FLIGHTS`.

## Session handoff

Handoff notes live in `docs/handoff/` (latest: `handoff-20261211-2225.md`), including which official HCMC APIs were tested and rejected (no CORS/auth required), so check there before trying a new live-data source.
