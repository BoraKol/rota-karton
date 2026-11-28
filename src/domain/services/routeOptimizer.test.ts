import assert from 'node:assert/strict';
import test from 'node:test';
import type { TripStop } from '../entities/trip';
import {
  computeDayRouteLegs,
  haversineKm,
  optimizeDayStopsOrder,
} from './routeOptimizer';

function makeStop(
  id: string,
  placeName: string,
  lat: number,
  lng: number,
  timeBlock: 'SABAH' | 'OGLE' | 'AKSAM' = 'OGLE',
  verified = true,
): TripStop {
  return {
    id,
    timeBlock,
    placeName,
    neighborhood: 'Merkez',
    category: 'GEZI',
    estimatedDurationMin: 60,
    shortTip: '',
    osmSearchQuery: placeName,
    verificationStatus: verified ? 'verified' : 'unverified',
    lat: verified ? lat : undefined,
    lng: verified ? lng : undefined,
  };
}

test('haversineKm calculates realistic geographic distances', () => {
  const zero = haversineKm(
    { lat: 39.7634, lng: 30.5256 },
    { lat: 39.7634, lng: 30.5256 },
  );
  assert.equal(zero, 0);

  const dist = haversineKm(
    { lat: 39.7634, lng: 30.5256 },
    { lat: 39.7621, lng: 30.4648 },
  );
  assert.ok(dist > 4.5 && dist < 6.0, `Expected ~5.2 km, got ${dist}`);
});

test('optimizeDayStopsOrder untangles a zig-zagged route and saves distance', () => {
  const stopA = makeStop('a', 'Batı Parkı', 39.76, 30.46, 'SABAH');
  const stopB = makeStop('b', 'Orta Müze', 39.76, 30.49, 'OGLE');
  const stopC = makeStop('c', 'Çarşı', 39.76, 30.52, 'OGLE');
  const stopD = makeStop('d', 'Doğu Tepesi', 39.76, 30.55, 'AKSAM');

  const result = optimizeDayStopsOrder(
    [stopA, stopD, stopB, stopC],
    'Araçsız / Yürüyüş',
  );

  assert.equal(result.reordered, true);
  assert.deepEqual(
    result.optimizedStops.map((s) => s.id),
    ['a', 'b', 'c', 'd'],
  );
  assert.ok(result.savedDistanceKm > 5);
  assert.equal(result.legs.length, 3);
  assert.ok(result.totalWalkMinutes > result.totalDriveMinutes);
});

test('optimizeDayStopsOrder uses in-place 2-opt heuristic efficiently for >11 stops', () => {
  // 13 scrambled collinear stops
  const ordered = Array.from({ length: 13 }, (_, idx) =>
    makeStop(
      `s-${idx}`,
      `Durak ${idx}`,
      39.76,
      30.4 + idx * 0.015,
      idx === 0 ? 'SABAH' : idx === 12 ? 'AKSAM' : 'OGLE',
    ),
  );
  const scrambled = [
    ordered[0],
    ordered[12],
    ordered[2],
    ordered[10],
    ordered[4],
    ordered[8],
    ordered[6],
    ordered[1],
    ordered[11],
    ordered[3],
    ordered[9],
    ordered[5],
    ordered[7],
  ];

  const result = optimizeDayStopsOrder(scrambled, 'Araçsız / Yürüyüş');
  assert.equal(result.reordered, true);
  assert.ok(result.savedDistanceKm > 30);
  assert.deepEqual(
    result.optimizedStops.map((s) => s.id),
    ordered.map((s) => s.id),
  );
});

test('optimizeDayStopsOrder preserves unverified stops at the end without dropping them', () => {
  const stop1 = makeStop('1', 'Kuzey', 39.78, 30.52, 'SABAH');
  const unverified = makeStop('u', 'Doğrulanmamış Kafe', 0, 0, 'OGLE', false);
  const stop2 = makeStop('2', 'Güney', 39.75, 30.52, 'AKSAM');

  const result = optimizeDayStopsOrder([stop1, unverified, stop2], 'Özel Araç');
  assert.equal(result.optimizedStops.length, 3);
  assert.equal(result.optimizedStops[2].id, 'u');
  assert.equal(result.legs.length, 1);
  assert.equal(result.legs[0].primaryMode, 'drive');
});

test('computeDayRouteLegs returns walking and driving ETAs for consecutive verified stops', () => {
  const s1 = makeStop('1', 'Adalar', 39.7768, 30.5179);
  const s2 = makeStop('2', 'Haller', 39.7796, 30.5067);
  const legs = computeDayRouteLegs([s1, s2], 'Araçsız / Yürüyüş');

  assert.equal(legs.length, 1);
  assert.equal(legs[0].primaryMode, 'walk');
  assert.ok(legs[0].walkMinutes >= 10 && legs[0].walkMinutes <= 25);
  assert.ok(legs[0].driveMinutes >= 2 && legs[0].driveMinutes <= 10);
});
