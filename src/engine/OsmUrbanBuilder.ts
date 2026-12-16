import * as THREE from 'three';
import {
  SHOPHOUSE_MAX_HEIGHT_M,
  buildShophouseGeometry,
  createShopfrontTextures,
  createUpperFloorTextures,
  withEstimatedHeights
} from './ShophouseFacades.ts';

export interface OsmRoad {
  /** 1 = local/minor, 2 = secondary/tertiary, 3 = primary/trunk, 4 = pedestrian plaza */
  k: number;
  /** 1 = bridge, 0 = surface */
  b: number;
  /** Flattened [x0, z0, x1, z1, ...] in world meters */
  c: number[];
}

export interface OsmBuilding {
  h: number;
  m: number;
  /** Flattened [x0, z0, x1, z1, ...] in world meters */
  c: number[];
}

export interface OsmUrbanData {
  roads: OsmRoad[];
  buildings: OsmBuilding[];
  parks: number[][];
  waters: number[][];
}

function createRoadAsphaltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#27303f';
  ctx.fillRect(0, 0, 128, 128);
  // Subtle aggregate grain for asphalt realism
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 128;
    const y = (i * 137) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }
  // Crisp side edge lines
  ctx.fillStyle = 'rgba(248, 250, 252, 0.35)';
  ctx.fillRect(4, 0, 2, 128);
  ctx.fillRect(122, 0, 2, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRibbonGeometry(
  polylines: { pts: number[]; width: number; y: number; bridge: boolean }[],
  dashed = false
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  for (const line of polylines) {
    const { pts, width, y, bridge } = line;
    const halfW = width * 0.5;
    let distAcc = 0;

    for (let i = 0; i < pts.length - 2; i += 2) {
      const x0 = pts[i];
      const z0 = pts[i + 1];
      const x1 = pts[i + 2];
      const z1 = pts[i + 3];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.4) continue;

      if (dashed && Math.floor(distAcc / 14) % 2 === 1) {
        distAcc += segLen;
        continue;
      }

      const nx = -dz / segLen;
      const nz = dx / segLen;
      const ySeg = bridge ? y + 3.2 : y;

      positions.push(
        x0 - nx * halfW, ySeg, z0 - nz * halfW,
        x0 + nx * halfW, ySeg, z0 + nz * halfW,
        x1 - nx * halfW, ySeg, z1 - nz * halfW,
        x1 + nx * halfW, ySeg, z1 + nz * halfW
      );
      for (let k = 0; k < 4; k++) normals.push(0, 1, 0);

      const v0 = distAcc / 16;
      const v1 = (distAcc + segLen) / 16;
      uvs.push(0, v0, 1, v0, 0, v1, 1, v1);

      indices.push(
        vertOffset, vertOffset + 1, vertOffset + 2,
        vertOffset + 1, vertOffset + 3, vertOffset + 2
      );
      vertOffset += 4;
      distAcc += segLen;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function buildMergedPolygons(polys: number[][], y: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  for (const flat of polys) {
    if (flat.length < 6) continue;
    const contour: THREE.Vector2[] = [];
    for (let i = 0; i < flat.length; i += 2) {
      contour.push(new THREE.Vector2(flat[i], flat[i + 1]));
    }
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    if (tris.length === 0) continue;

    for (const p of contour) {
      positions.push(p.x, y, p.y);
      normals.push(0, 1, 0);
    }
    for (const [a, b, c] of tris) {
      // Flip winding so +Y faces upward in XZ plane
      indices.push(vertOffset + a, vertOffset + c, vertOffset + b);
    }
    vertOffset += contour.length;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

export function buildMergedBuildings(buildings: OsmBuilding[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  const col = new THREE.Color();

  for (let bIdx = 0; bIdx < buildings.length; bIdx++) {
    const bld = buildings[bIdx];
    const flat = bld.c;
    if (flat.length < 6) continue;

    const topY = bld.h;
    const baseY = bld.m;
    if (topY <= baseY + 1) continue;

    const contour: THREE.Vector2[] = [];
    for (let i = 0; i < flat.length; i += 2) {
      contour.push(new THREE.Vector2(flat[i], flat[i + 1]));
    }

    // Architectural palette based on building height & deterministic hash
    const hash = ((bIdx * 2654435761) >>> 0) % 100;
    if (topY >= 45) {
      // High-rise glass / steel towers
      col.setHSL(0.57 + (hash % 6) * 0.01, 0.28, 0.56 + (hash % 10) * 0.015);
    } else if (topY >= 20) {
      // Mid-rise commercial / apartment blocks
      col.setHSL(0.58 - (hash % 8) * 0.02, 0.14, 0.65 + (hash % 12) * 0.012);
    } else {
      // Low-rise Saigon shophouses & colonial cream/terracotta tones
      if (hash < 45) col.setHex(0xe2d5be);
      else if (hash < 72) col.setHex(0xcbd5e1);
      else if (hash < 88) col.setHex(0xd6c0a8);
      else col.setHex(0xbac7d6);
    }

    // 1. Roof cap
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    if (tris.length > 0) {
      const roofStart = vertOffset;
      for (const p of contour) {
        positions.push(p.x, topY, p.y);
        normals.push(0, 1, 0);
        uvs.push(0.02, 0.02); // non-window solid roof texel
        colors.push(col.r * 0.82, col.g * 0.84, col.b * 0.88);
      }
      for (const [a, b, c] of tris) {
        indices.push(roofStart + a, roofStart + c, roofStart + b);
      }
      vertOffset += contour.length;
    }

    // 2. Perimeter facade walls with ground-level AO shading
    const wallH = topY - baseY;
    const vMax = Math.max(1, wallH / 22);
    // Compute polygon orientation once per building in (X, Z) space
    const isCw = THREE.ShapeUtils.isClockWise(contour);
    for (let i = 0; i < contour.length; i++) {
      const p0 = contour[i];
      const p1 = contour[(i + 1) % contour.length];
      const dx = p1.x - p0.x;
      const dz = p1.y - p0.y;
      const edgeLen = Math.hypot(dx, dz);
      if (edgeLen < 0.4) continue;

      // Outward normal in (X=East, Z=South):
      // CCW contour (isCw=false): interior is on the left (+Z for +X edge), so outward is (dz, -dx)
      // CW contour (isCw=true): interior is on the right, so outward is (-dz, dx)
      const nx = (isCw ? -dz : dz) / edgeLen;
      const nz = (isCw ? dx : -dx) / edgeLen;

      const uMax = Math.max(0.5, edgeLen / 16);
      positions.push(
        p0.x, baseY, p0.y,
        p1.x, baseY, p1.y,
        p0.x, topY, p0.y,
        p1.x, topY, p1.y
      );
      for (let k = 0; k < 4; k++) normals.push(nx, 0, nz);
      uvs.push(0, 0, uMax, 0, 0, vMax, uMax, vMax);

      // Subtle vertical ambient occlusion gradient (darker at street level)
      colors.push(
        col.r * 0.72, col.g * 0.72, col.b * 0.74,
        col.r * 0.72, col.g * 0.72, col.b * 0.74,
        col.r, col.g, col.b,
        col.r, col.g, col.b
      );

      // Match Three.js right-handed CCW front face to outward normal
      if (isCw) {
        indices.push(
          vertOffset, vertOffset + 1, vertOffset + 2,
          vertOffset + 1, vertOffset + 3, vertOffset + 2
        );
      } else {
        indices.push(
          vertOffset, vertOffset + 2, vertOffset + 1,
          vertOffset + 1, vertOffset + 2, vertOffset + 3
        );
      }
      vertOffset += 4;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

/** Build real OSM roads, sidewalks, buildings, parks, trees & river meshes for ImmersiveWorld. */
export function buildOsmUrbanMeshes(
  data: OsmUrbanData,
  winTex: THREE.CanvasTexture,
  waterMat: THREE.MeshStandardMaterial
): {
  group: THREE.Group;
  buildingMat: THREE.MeshStandardMaterial;
  lampMat: THREE.MeshStandardMaterial;
  shophouseMats: THREE.MeshStandardMaterial[];
} {
  const group = new THREE.Group();

  // 1. Real Saigon River & Canals
  const waterGeo = buildMergedPolygons(data.waters, 0.04);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // 2. Real Parks & Green Spaces
  const parkGeo = buildMergedPolygons(data.parks, 0.07);
  const parkMat = new THREE.MeshStandardMaterial({
    color: 0x1e5c3a,
    roughness: 0.9,
    metalness: 0.02
  });
  const parkMesh = new THREE.Mesh(parkGeo, parkMat);
  parkMesh.receiveShadow = true;
  group.add(parkMesh);

  // 3. Real Road Network (sidewalks, asphalt, pedestrian plazas, center lane markings)
  const asphaltLines: { pts: number[]; width: number; y: number; bridge: boolean }[] = [];
  const sidewalkLines: { pts: number[]; width: number; y: number; bridge: boolean }[] = [];
  const plazaLines: { pts: number[]; width: number; y: number; bridge: boolean }[] = [];
  const laneMarkLines: { pts: number[]; width: number; y: number; bridge: boolean }[] = [];

  for (const r of data.roads) {
    const isBridge = r.b === 1;
    if (r.k === 4) {
      plazaLines.push({ pts: r.c, width: 16, y: 0.14, bridge: isBridge });
      continue;
    }
    const roadW = r.k === 3 ? 17 : r.k === 2 ? 11 : 6.8;
    sidewalkLines.push({ pts: r.c, width: roadW + 4.2, y: 0.09, bridge: isBridge });
    asphaltLines.push({ pts: r.c, width: roadW, y: 0.16, bridge: isBridge });
    if (r.k >= 2) {
      laneMarkLines.push({ pts: r.c, width: 0.35, y: 0.21, bridge: isBridge });
    }
  }

  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });
  const sidewalkMesh = new THREE.Mesh(buildRibbonGeometry(sidewalkLines), sidewalkMat);
  sidewalkMesh.receiveShadow = true;
  group.add(sidewalkMesh);

  const roadTex = createRoadAsphaltTexture();
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: roadTex,
    roughness: 0.82,
    metalness: 0.08
  });
  const roadMesh = new THREE.Mesh(buildRibbonGeometry(asphaltLines), roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  const plazaMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
  const plazaMesh = new THREE.Mesh(buildRibbonGeometry(plazaLines), plazaMat);
  plazaMesh.receiveShadow = true;
  group.add(plazaMesh);

  const markMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const markMesh = new THREE.Mesh(buildRibbonGeometry(laneMarkLines, true), markMat);
  group.add(markMesh);

  // 4. Real OSM footprints. Untagged heights are estimated (tube houses 3–5 floors);
  //    towers keep the glass window style, low/mid-rise get Saigon shopfront facades.
  const sized = withEstimatedHeights(data.buildings);
  const towers = sized.filter((b) => b.h >= SHOPHOUSE_MAX_HEIGHT_M);
  const shophouses = sized.filter((b) => b.h < SHOPHOUSE_MAX_HEIGHT_M);

  const [shopMap, shopEmit] = createShopfrontTextures();
  const [upperMap, upperEmit] = createUpperFloorTextures();
  const shophouseMats = [
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: shopMap,
      emissive: 0xffffff,
      emissiveMap: shopEmit,
      emissiveIntensity: 0.15,
      roughness: 0.78,
      metalness: 0.05
    }),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: upperMap,
      emissive: 0xffffff,
      emissiveMap: upperEmit,
      emissiveIntensity: 0.1,
      roughness: 0.86,
      metalness: 0.02
    })
  ];
  const shophouseMesh = new THREE.Mesh(buildShophouseGeometry(shophouses), shophouseMats);
  shophouseMesh.castShadow = true;
  shophouseMesh.receiveShadow = true;
  group.add(shophouseMesh);

  const buildingGeo = buildMergedBuildings(towers);
  const buildingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: winTex,
    emissive: 0x93c5fd,
    emissiveMap: winTex,
    emissiveIntensity: 0.22,
    roughness: 0.42,
    metalness: 0.35
  });
  const buildingMesh = new THREE.Mesh(buildingGeo, buildingMat);
  buildingMesh.castShadow = true;
  buildingMesh.receiveShadow = true;
  group.add(buildingMesh);

  // 5. Instanced Street & Park Trees along major avenues & parks
  const treePositions: [number, number, number][] = [];
  for (const r of data.roads) {
    if (r.k < 3 || r.b === 1) continue;
    for (let i = 0; i < r.c.length - 2; i += 2) {
      const x0 = r.c[i];
      const z0 = r.c[i + 1];
      const x1 = r.c[i + 2];
      const z1 = r.c[i + 3];
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 22) continue;
      const nx = -(z1 - z0) / len;
      const nz = (x1 - x0) / len;
      const steps = Math.min(4, Math.floor(len / 28));
      for (let s = 1; s <= steps; s++) {
        const f = s / (steps + 1);
        const mx = x0 + (x1 - x0) * f;
        const mz = z0 + (z1 - z0) * f;
        const side = (treePositions.length % 2 === 0 ? 1 : -1) * 10.2;
        const scale = 0.8 + ((treePositions.length * 17) % 10) * 0.045;
        treePositions.push([mx + nx * side, mz + nz * side, scale]);
        if (treePositions.length >= 1100) break;
      }
      if (treePositions.length >= 1100) break;
    }
    if (treePositions.length >= 1100) break;
  }

  if (treePositions.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.4, 5);
    const crownGeo = new THREE.DodecahedronGeometry(2.6, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
    crowns.castShadow = true;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < treePositions.length; i++) {
      const [tx, tz, sc] = treePositions[i];
      dummy.position.set(tx, 1.7 * sc, tz);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 4.4 * sc, tz);
      dummy.scale.set(sc * 1.05, sc * 0.92, sc * 1.05);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    group.add(trunks, crowns);
  }

  // 6. Instanced Saigon Boulevard Streetlamps along major avenues (k === 3)
  const lampPositions: [number, number][] = [];
  for (const r of data.roads) {
    if (r.k !== 3 || r.b === 1) continue;
    for (let i = 0; i < r.c.length - 2; i += 2) {
      const x0 = r.c[i];
      const z0 = r.c[i + 1];
      const x1 = r.c[i + 2];
      const z1 = r.c[i + 3];
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 30) continue;
      const nx = -(z1 - z0) / len;
      const nz = (x1 - x0) / len;
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const side = (lampPositions.length % 2 === 0 ? 1 : -1) * 9.2;
      lampPositions.push([mx + nx * side, mz + nz * side]);
      if (lampPositions.length >= 650) break;
    }
    if (lampPositions.length >= 650) break;
  }

  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.25,
    roughness: 0.3
  });

  if (lampPositions.length > 0) {
    const poleGeo = new THREE.CylinderGeometry(0.14, 0.2, 6.2, 5);
    const bulbGeo = new THREE.SphereGeometry(0.45, 6, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.5 });

    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
    const bulbs = new THREE.InstancedMesh(bulbGeo, lampMat, lampPositions.length);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < lampPositions.length; i++) {
      const [lx, lz] = lampPositions[i];
      dummy.position.set(lx, 3.1, lz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, 6.3, lz);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
    }
    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    group.add(poles, bulbs);
  }

  return { group, buildingMat, lampMat, shophouseMats };
}
