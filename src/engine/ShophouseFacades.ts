import * as THREE from 'three';
import type { OsmBuilding } from './OsmUrbanBuilder.ts';

/**
 * Saigon street-level realism for OSM buildings.
 *
 * ~90% of OSM footprints in central HCMC carry no height tag, so the extract
 * falls back to h = 5 m, which renders the city as flat boxes. Here we:
 *  1. estimate a plausible height from footprint area (tube houses / "nhà ống"
 *     are 3–5 floors, larger blocks 4–7) — real OSM heights are kept as-is;
 *  2. dress low/mid-rise buildings with a two-part facade: a ground-floor
 *     shopfront (signboards, rolling shutters, lit interiors) and repeating
 *     upper floors (windows, balconies, plants, AC units).
 */

/** OSM extract uses this when the source had no height tag. */
export const DEFAULT_OSM_HEIGHT_M = 5;
/** Buildings at or above this height keep the glass-tower window style. */
export const SHOPHOUSE_MAX_HEIGHT_M = 30;

const GROUND_FLOOR_M = 4.2;
const UPPER_FLOOR_M = 3.6;
/** Both facade textures span 8 tube-house bays of 4 m, so a bay's paint lines up from shopfront to roof. */
const FACADE_BAYS = 8;
const BAY_WIDTH_M = 4;
const FACADE_TEX_SPAN_M = FACADE_BAYS * BAY_WIDTH_M;

/** Absolute polygon area (m²) of a flattened [x0, z0, x1, z1, ...] ring. */
export function polygonArea(flat: number[]): number {
  let sum = 0;
  const n = flat.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    sum += flat[i * 2] * flat[j * 2 + 1] - flat[j * 2] * flat[i * 2 + 1];
  }
  return Math.abs(sum) / 2;
}

function hash01(seed: number): number {
  return (((seed * 2654435761) >>> 0) % 10007) / 10007;
}

/**
 * Deterministic plausible height (m) for a building. Buildings that already
 * carry a real OSM height (anything other than the 5 m default) are untouched.
 */
export function estimateBuildingHeight(bld: OsmBuilding, idx: number): number {
  if (bld.h !== DEFAULT_OSM_HEIGHT_M || bld.m > 0) return bld.h;
  const area = polygonArea(bld.c);
  const r = hash01(idx + 17);
  let floors: number;
  if (area < 25) floors = 1; // kiosks, guard huts
  else if (area < 60) floors = 2 + Math.floor(r * 3); // 2–4
  else if (area < 220) floors = 3 + Math.floor(r * 3); // tube houses 3–5
  else if (area < 900) floors = 4 + Math.floor(r * 4); // mini-apartments / offices 4–7
  else floors = 2 + Math.floor(r * 4); // markets, schools, warehouses 2–5
  // Ground floor is taller; add a small parapet / rooftop room
  return GROUND_FLOOR_M + Math.max(0, floors - 1) * UPPER_FLOOR_M + 0.8;
}

/** Copy of the buildings with estimated heights applied. */
export function withEstimatedHeights(buildings: OsmBuilding[]): OsmBuilding[] {
  return buildings.map((b, i) => ({ ...b, h: estimateBuildingHeight(b, i) }));
}

// Pastel paint typical of Saigon street fronts (multiplied with the facade texture)
// Per-building tint is kept light: each 4 m bay already carries its own paint in the texture
const WALL_PAINTS = [0xffffff, 0xfbf6ec, 0xf4f7fb, 0xf7f3f8, 0xf3f8f2, 0xfdf3ea];
const ROOF_COLORS = [0x6b7280, 0x8b5e4a, 0x9ca3af, 0x7c8a96, 0xa16246];

/**
 * Builds low/mid-rise walls + roofs. Geometry groups:
 *  - group 0: ground-floor shopfront walls (material 0)
 *  - group 1: upper-floor walls + roofs (material 1)
 */
export function buildShophouseGeometry(buildings: OsmBuilding[]): THREE.BufferGeometry {
  const ground = { pos: [] as number[], nrm: [] as number[], uv: [] as number[], col: [] as number[], idx: [] as number[], n: 0 };
  const upper = { pos: [] as number[], nrm: [] as number[], uv: [] as number[], col: [] as number[], idx: [] as number[], n: 0 };
  const wall = new THREE.Color();
  const roof = new THREE.Color();

  const pushQuad = (
    t: typeof ground,
    p0: THREE.Vector2,
    p1: THREE.Vector2,
    y0: number,
    y1: number,
    nx: number,
    nz: number,
    u0: number,
    u1: number,
    v1: number,
    c: THREE.Color,
    shadeBottom: number,
    isCw: boolean
  ) => {
    t.pos.push(p0.x, y0, p0.y, p1.x, y0, p1.y, p0.x, y1, p0.y, p1.x, y1, p1.y);
    for (let k = 0; k < 4; k++) t.nrm.push(nx, 0, nz);
    t.uv.push(u0, 0, u1, 0, u0, v1, u1, v1);
    t.col.push(
      c.r * shadeBottom, c.g * shadeBottom, c.b * shadeBottom,
      c.r * shadeBottom, c.g * shadeBottom, c.b * shadeBottom,
      c.r, c.g, c.b,
      c.r, c.g, c.b
    );
    const o = t.n;
    if (isCw) t.idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    else t.idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
    t.n += 4;
  };

  for (let bIdx = 0; bIdx < buildings.length; bIdx++) {
    const bld = buildings[bIdx];
    const flat = bld.c;
    if (flat.length < 6) continue;
    const topY = bld.h;
    const baseY = bld.m;
    if (topY <= baseY + 1) continue;

    const contour: THREE.Vector2[] = [];
    for (let i = 0; i < flat.length; i += 2) contour.push(new THREE.Vector2(flat[i], flat[i + 1]));

    const r = hash01(bIdx * 7 + 3);
    wall.setHex(WALL_PAINTS[Math.floor(r * WALL_PAINTS.length)]);
    roof.setHex(ROOF_COLORS[Math.floor(hash01(bIdx * 13 + 5) * ROOF_COLORS.length)]);
    // Start on a random bay; shared by ground + upper so each tube house keeps one paint colour
    const uOffset = Math.floor(hash01(bIdx + 101) * FACADE_BAYS) / FACADE_BAYS;

    // Roof cap → upper material, sampling the plain wall texel at (0.02, 0.02)
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    if (tris.length > 0) {
      const start = upper.n;
      for (const p of contour) {
        upper.pos.push(p.x, topY, p.y);
        upper.nrm.push(0, 1, 0);
        upper.uv.push(0.02, 0.02);
        upper.col.push(roof.r, roof.g, roof.b);
      }
      for (const [a, b, c] of tris) upper.idx.push(start + a, start + c, start + b);
      upper.n += contour.length;
    }

    const groundTop = Math.min(topY, baseY + GROUND_FLOOR_M);
    const isCw = THREE.ShapeUtils.isClockWise(contour);
    for (let i = 0; i < contour.length; i++) {
      const p0 = contour[i];
      const p1 = contour[(i + 1) % contour.length];
      const dx = p1.x - p0.x;
      const dz = p1.y - p0.y;
      const edgeLen = Math.hypot(dx, dz);
      if (edgeLen < 0.4) continue;
      // Same outward-normal convention as buildMergedBuildings
      const nx = (isCw ? -dz : dz) / edgeLen;
      const nz = (isCw ? dx : -dx) / edgeLen;

      // Very short edges (side alleys) get the plain upper-floor wall instead of a shopfront
      if (edgeLen >= 2.5) {
        pushQuad(ground, p0, p1, baseY, groundTop, nx, nz, uOffset, uOffset + edgeLen / FACADE_TEX_SPAN_M, 1, wall, 0.78, isCw);
      } else {
        pushQuad(upper, p0, p1, baseY, groundTop, nx, nz, 0.02, 0.03, 0.02, wall, 0.78, isCw);
      }
      if (topY > groundTop + 0.5) {
        const floors = (topY - groundTop) / UPPER_FLOOR_M;
        pushQuad(upper, p0, p1, groundTop, topY, nx, nz, uOffset, uOffset + edgeLen / FACADE_TEX_SPAN_M, floors, wall, 0.92, isCw);
      }
    }
  }

  // Merge both buffers: ground first (group 0), then upper (group 1)
  const geo = new THREE.BufferGeometry();
  const offsetIdx = upper.idx.map((i) => i + ground.n);
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...ground.pos, ...upper.pos], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([...ground.nrm, ...upper.nrm], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([...ground.uv, ...upper.uv], 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute([...ground.col, ...upper.col], 3));
  geo.setIndex([...ground.idx, ...offsetIdx]);
  geo.addGroup(0, ground.idx.length, 0);
  geo.addGroup(ground.idx.length, offsetIdx.length, 1);
  return geo;
}

// ---------------------------------------------------------------------------
// Canvas facade textures (browser only)
// ---------------------------------------------------------------------------

const SIGN_COLORS = ['#dc2626', '#f59e0b', '#2563eb', '#16a34a', '#db2777', '#0891b2', '#ea580c', '#7c3aed'];
/** One paint per tube-house bay: the "rainbow row" of a Saigon street front. */
const BAY_PAINTS = ['#f7dd8b', '#f4c7b8', '#bfe3d0', '#c9dcf2', '#f2ede2', '#f6d0a0', '#dccbe8', '#d6e8c4'];
const BAY_PX = 128;
const FLOOR_PX = 128;
const NEUTRAL = '#ecebe8';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Fake lettering: chunky white bars so signboards read as text from the street. */
function drawLettering(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  let cx = x;
  let s = seed;
  while (cx < x + w - 6) {
    s = (s * 9301 + 49297) % 233280;
    const lw = 5 + (s % 9);
    ctx.fillRect(cx, y, lw, h);
    cx += lw + 3 + (s % 4);
  }
}

/** Neutral texel block at uv ≈ (0.02, 0.02) used by roofs and narrow alley walls. */
function paintNeutralCorner(ctx: CanvasRenderingContext2D, h: number) {
  ctx.fillStyle = NEUTRAL;
  ctx.fillRect(0, h - 10, 24, 10);
}

/**
 * Ground-floor shopfronts: 8 bays (4 m each), 1 floor tall. Returns [colorMap, emissiveMap].
 */
export function createShopfrontTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const W = BAY_PX * FACADE_BAYS;
  const H = FLOOR_PX;
  const [c, ctx] = makeCanvas(W, H);
  const [e, ectx] = makeCanvas(W, H);
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, W, H);

  for (let bay = 0; bay < FACADE_BAYS; bay++) {
    const bx = bay * BAY_PX;
    ctx.fillStyle = BAY_PAINTS[bay];
    ctx.fillRect(bx, 0, BAY_PX, H);

    const sign = SIGN_COLORS[(bay * 5 + 2) % SIGN_COLORS.length];
    const signH = bay % 3 === 0 ? 34 : 26;
    ctx.fillStyle = sign;
    ctx.fillRect(bx + 6, 4, 116, signH);
    drawLettering(ctx, bx + 14, 10, 100, signH - 14, bay * 97 + 13);
    ectx.fillStyle = sign;
    ectx.fillRect(bx + 6, 4, 116, signH);

    const ox = bx + 12;
    const oy = signH + 10;
    const ow = 104;
    const oh = H - oy - 4;
    const style = bay % 4;
    if (style === 0 || style === 2) {
      // Half-open rolling shutter over a warm-lit shop interior with goods
      const open = style === 0 ? 0.42 : 0.6;
      ctx.fillStyle = '#f7c873';
      ctx.fillRect(ox, oy, ow, oh);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = SIGN_COLORS[(i + bay) % SIGN_COLORS.length];
        ctx.fillRect(ox + 6 + i * 16, oy + oh * 0.7, 11, 12);
      }
      ctx.fillStyle = '#9aa1a8';
      ctx.fillRect(ox, oy, ow, oh * (1 - open));
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let y = oy + 3; y < oy + oh * (1 - open); y += 4) ctx.fillRect(ox, y, ow, 1);
      ectx.fillStyle = '#ffb347';
      ectx.fillRect(ox, oy + oh * (1 - open), ow, oh * open);
    } else if (style === 1) {
      // Glass shopfront (café / phone shop)
      ctx.fillStyle = '#2b3a46';
      ctx.fillRect(ox, oy, ow, oh);
      ctx.fillStyle = 'rgba(255,240,200,0.6)';
      ctx.fillRect(ox + 4, oy + 4, ow / 2 - 6, oh - 8);
      ctx.fillRect(ox + ow / 2 + 2, oy + 4, ow / 2 - 6, oh - 8);
      ctx.fillStyle = '#e8eef2';
      ctx.fillRect(ox + ow / 2 - 1, oy, 2, oh);
      ectx.fillStyle = '#ffe3a3';
      ectx.fillRect(ox + 4, oy + 4, ow - 8, oh - 8);
    } else {
      // Closed metal shutter (shop shut / garage)
      ctx.fillStyle = '#8d949b';
      ctx.fillRect(ox, oy, ow, oh);
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      for (let y = oy + 3; y < oy + oh; y += 4) ctx.fillRect(ox, y, ow, 1);
    }
    // Shared wall between houses
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(bx, 0, 3, H);
  }
  paintNeutralCorner(ctx, H);
  return [toTexture(c), toTexture(e)];
}

/**
 * Upper residential floors: 8 bays (4 m each), 1 floor tall, repeating vertically.
 * Styles cycle through balcony + plants, shutters + AC unit, laundry balcony and
 * security grille. Returns [colorMap, emissiveMap].
 */
export function createUpperFloorTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const W = BAY_PX * FACADE_BAYS;
  const H = FLOOR_PX;
  const [c, ctx] = makeCanvas(W, H);
  const [e, ectx] = makeCanvas(W, H);
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, W, H);

  for (let bay = 0; bay < FACADE_BAYS; bay++) {
    const bx = bay * BAY_PX;
    ctx.fillStyle = BAY_PAINTS[bay];
    ctx.fillRect(bx, 0, BAY_PX, H);
    // Floor slab line + shared wall
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(bx, 0, BAY_PX, 5);
    ctx.fillRect(bx, 0, 3, H);

    const style = (bay * 3 + 1) % 4;
    const wx = bx + 22;
    const wy = 20;
    const ww = 84;
    const wh = style === 1 ? 62 : 80;
    // Window glass
    ctx.fillStyle = '#3c4b57';
    ctx.fillRect(wx, wy, ww, wh);
    ctx.fillStyle = bay % 2 ? '#8fb3c9' : '#a9c3cf';
    ctx.fillRect(wx + 4, wy + 4, ww / 2 - 6, wh - 8);
    ctx.fillRect(wx + ww / 2 + 2, wy + 4, ww / 2 - 6, wh - 8);
    ectx.fillStyle = bay % 3 === 0 ? '#5a4520' : '#ffd27a';
    ectx.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);

    if (style === 0 || style === 2) {
      // Balcony railing
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(bx + 14, 88, 100, 4);
      ctx.fillStyle = 'rgba(55,65,81,0.85)';
      for (let x = bx + 16; x < bx + 112; x += 6) ctx.fillRect(x, 92, 2, 22);
      ctx.fillRect(bx + 14, 112, 100, 4);
      if (style === 0) {
        // Potted plants / bougainvillea
        ctx.fillStyle = '#2f7d32';
        ctx.beginPath();
        ctx.arc(bx + 28, 86, 9, 0, Math.PI * 2);
        ctx.arc(bx + 100, 84, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0457b';
        ctx.beginPath();
        ctx.arc(bx + 104, 80, 4, 0, Math.PI * 2);
        ctx.arc(bx + 96, 78, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Laundry line
        ctx.fillStyle = '#4b5563';
        ctx.fillRect(bx + 18, 70, 92, 1);
        const cloth = ['#ef4444', '#3b82f6', '#fafafa', '#facc15', '#22c55e'];
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = cloth[(i + bay) % cloth.length];
          ctx.fillRect(bx + 22 + i * 17, 71, 12, 14 + (i % 2) * 5);
        }
      }
    } else if (style === 1) {
      // Green louvred shutters + AC unit
      ctx.fillStyle = '#2f6f5e';
      ctx.fillRect(wx - 12, wy, 12, wh);
      ctx.fillRect(wx + ww, wy, 12, wh);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let y = wy + 3; y < wy + wh; y += 5) {
        ctx.fillRect(wx - 12, y, 12, 1);
        ctx.fillRect(wx + ww, y, 12, 1);
      }
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(bx + 40, 92, 48, 26);
      ctx.fillStyle = '#6b7280';
      ctx.beginPath();
      ctx.arc(bx + 76, 105, 9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Security grille over the window
      ctx.fillStyle = 'rgba(31,41,55,0.9)';
      for (let x = wx; x <= wx + ww; x += 10) ctx.fillRect(x, wy, 2, wh);
      ctx.fillRect(wx, wy + wh / 2, ww, 2);
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(bx + 14, 104, 100, 4);
    }
  }
  paintNeutralCorner(ctx, H);
  return [toTexture(c), toTexture(e)];
}
