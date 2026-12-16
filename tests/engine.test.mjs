import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { SimClock } from '../src/engine/Clock.ts';
import { TOURISM_POIS } from '../src/data/tourism.ts';
import {
  buildSampledPath,
  computeBearingRad,
  haversineMeters,
  samplePathAtDistance
} from '../src/engine/geo.ts';
import { buildMergedBuildings } from '../src/engine/OsmUrbanBuilder.ts';

test('geo helpers compute Saigon distances, bearings, and path interpolation', () => {
  const benThanh = [106.6979, 10.7711];
  const operaHouse = [106.7032, 10.7766];
  const dist = haversineMeters(benThanh, operaHouse);
  assert.ok(dist > 700 && dist < 950, `Expected ~840m, got ${dist}`);

  const bearing = computeBearingRad(benThanh, operaHouse);
  // Northeast (~0.78 rad)
  assert.ok(bearing > 0.6 && bearing < 1.0, `Expected NE bearing, got ${bearing}`);

  const sp = buildSampledPath([
    { coord: benThanh, altitude: -20, underground: true },
    { coord: operaHouse, altitude: -22, underground: true }
  ]);
  const mid = samplePathAtDistance(sp, sp.totalDist / 2);
  assert.ok(Math.abs(mid.altitude - -21) < 0.05);
  assert.equal(mid.underground, true);
});

test('SimClock wraps 24h ICT and computes daylight factor', () => {
  const clock = new SimClock();
  clock.setSeconds(12 * 3600);
  assert.equal(clock.formatTime(), '12:00:00');
  assert.ok(clock.getDaylightFactor() > 0.9);

  clock.setSeconds(2 * 3600);
  assert.equal(clock.formatTime(), '02:00:00');
  assert.ok(clock.getDaylightFactor() < 0.1);
});

test('buildMergedBuildings produces outward-facing wall normals and upward roof normals for CW and CCW footprints', () => {
  const ccwSquare = [0, 0, 20, 0, 20, 20, 0, 20];
  const cwSquare = [100, 0, 100, 20, 120, 20, 120, 0];
  const geo = buildMergedBuildings([
    { h: 30, m: 0, c: ccwSquare },
    { h: 25, m: 0, c: cwSquare }
  ]);

  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  const idx = geo.getIndex();
  assert.ok(idx, 'Expected indexed BufferGeometry');

  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const triNormal = new THREE.Vector3();
  const storedNormal = new THREE.Vector3();

  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i);
    const b = idx.getX(i + 1);
    const c = idx.getX(i + 2);
    v0.fromBufferAttribute(pos, a);
    v1.fromBufferAttribute(pos, b);
    v2.fromBufferAttribute(pos, c);
    e1.subVectors(v1, v0);
    e2.subVectors(v2, v0);
    triNormal.crossVectors(e1, e2).normalize();
    storedNormal.fromBufferAttribute(norm, a);

    const alignment = triNormal.dot(storedNormal);
    assert.ok(alignment > 0.99, `Triangle ${i / 3} winding inverted: dot=${alignment}`);
  }
});

test('public/data/saigon-urban.json contains valid central HCMC OSM features', () => {
  const raw = fs.readFileSync(new URL('../public/data/saigon-urban.json', import.meta.url), 'utf8');
  const data = JSON.parse(raw);
  assert.ok(data.roads.length > 2000, `Expected >2000 roads, got ${data.roads.length}`);
  assert.ok(data.buildings.length > 5000, `Expected >5000 buildings, got ${data.buildings.length}`);
  assert.ok(data.parks.length > 300, `Expected >300 parks, got ${data.parks.length}`);
  assert.ok(data.waters.length > 100, `Expected >100 waters, got ${data.waters.length}`);

  // Sample first 200 real OSM buildings and ensure valid indexed geometry builds cleanly
  const sampleGeo = buildMergedBuildings(data.buildings.slice(0, 200));
  assert.ok(sampleGeo.getAttribute('position').count > 0);
  assert.ok(sampleGeo.getIndex().count > 0);
});

test('TOURISM_POIS has unique IDs, valid HCMC coordinates, and bilingual labels', () => {
  assert.ok(TOURISM_POIS.length >= 10);
  const ids = new Set();
  for (const poi of TOURISM_POIS) {
    assert.ok(!ids.has(poi.id), `Duplicate POI id: ${poi.id}`);
    ids.add(poi.id);
    assert.ok(poi.name.vi && poi.name.en);
    assert.ok(poi.description.vi && poi.description.en);
    assert.equal(typeof poi.indoor, 'boolean');
    const [lng, lat] = poi.coord;
    assert.ok(lng > 106.5 && lng < 107.0, `Unexpected lng ${lng} for ${poi.id}`);
    assert.ok(lat > 10.6 && lat < 11.0, `Unexpected lat ${lat} for ${poi.id}`);
  }
});
