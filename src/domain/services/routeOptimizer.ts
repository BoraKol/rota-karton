import {
  normalizePackingTransport,
  type TimeBlock,
  type TransportMode,
  type TripStop,
} from '../entities/trip';

const EARTH_RADIUS_KM = 6371;
const URBAN_DETOUR_FACTOR = 1.28;
const WALKING_SPEED_KMH = 4.5;
const DRIVING_SPEED_KMH = 26;
const EXACT_TSP_MAX_NODES = 11;

const TIME_BLOCK_ORDER: Readonly<Record<TimeBlock, number>> = {
  SABAH: 0,
  OGLE: 1,
  AKSAM: 2,
};

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface RouteLegEstimate {
  fromStopId: string;
  toStopId: string;
  fromName: string;
  toName: string;
  distanceKm: number;
  distanceLabel: string;
  walkMinutes: number;
  driveMinutes: number;
  primaryMode: 'walk' | 'drive';
}

export interface DayRouteOptimizationResult {
  optimizedStops: TripStop[];
  reordered: boolean;
  verifiedCount: number;
  originalDistanceKm: number;
  optimizedDistanceKm: number;
  savedDistanceKm: number;
  legs: RouteLegEstimate[];
  totalWalkMinutes: number;
  totalDriveMinutes: number;
}

type OpenTspSolverStrategy = (distMatrix: readonly Float64Array[]) => number[];

export function hasValidCoords(
  stop: TripStop,
): stop is TripStop & { lat: number; lng: number } {
  return (
    stop.verificationStatus === 'verified' &&
    typeof stop.lat === 'number' &&
    Number.isFinite(stop.lat) &&
    typeof stop.lng === 'number' &&
    Number.isFinite(stop.lng)
  );
}

export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistanceLabel(km: number): string {
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 10) * 10);
    return `${meters} m`;
  }
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export function resolvePrimaryTravelMode(
  transportMode?: TransportMode,
): 'walk' | 'drive' {
  if (!transportMode) return 'walk';
  return normalizePackingTransport(transportMode) === 'Özel Araç'
    ? 'drive'
    : 'walk';
}

export function estimateLegBetweenPoints(
  from: TripStop & GeoPoint,
  to: TripStop & GeoPoint,
  transportMode?: TransportMode,
): RouteLegEstimate {
  const straightKm = haversineKm(from, to);
  const roadKm = Number((straightKm * URBAN_DETOUR_FACTOR).toFixed(2));
  const walkMinutes = Math.max(1, Math.round((roadKm / WALKING_SPEED_KMH) * 60));
  const driveOverhead = roadKm < 0.35 ? 1 : 2;
  const driveMinutes = Math.max(
    1,
    Math.round((roadKm / DRIVING_SPEED_KMH) * 60) + driveOverhead,
  );

  return {
    fromStopId: from.id,
    toStopId: to.id,
    fromName: from.placeName,
    toName: to.placeName,
    distanceKm: roadKm,
    distanceLabel: formatDistanceLabel(roadKm),
    walkMinutes,
    driveMinutes,
    primaryMode: resolvePrimaryTravelMode(transportMode),
  };
}

export function computeDayRouteLegs(
  stops: readonly TripStop[],
  transportMode?: TransportMode,
): RouteLegEstimate[] {
  const legs: RouteLegEstimate[] = [];
  for (let i = 0; i < stops.length - 1; i += 1) {
    const from = stops[i];
    const to = stops[i + 1];
    if (hasValidCoords(from) && hasValidCoords(to)) {
      legs.push(estimateLegBetweenPoints(from, to, transportMode));
    }
  }
  return legs;
}

function pathRoadDistanceKm(points: readonly GeoPoint[]): number {
  let total = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    total += haversineKm(points[i], points[i + 1]) * URBAN_DETOUR_FACTOR;
  }
  return total;
}

/**
 * Held-Karp exact open-path TSP solver using flat TypedArrays (minimal heap overhead).
 */
const heldKarpExactStrategy: OpenTspSolverStrategy = (distMatrix) => {
  const n = distMatrix.length;
  const size = 1 << n;
  const dp = new Float64Array(size * n);
  dp.fill(Infinity);
  const parent = new Int16Array(size * n);
  parent.fill(-1);

  for (let i = 0; i < n; i += 1) {
    dp[(1 << i) * n + i] = 0;
  }

  for (let mask = 1; mask < size; mask += 1) {
    for (let last = 0; last < n; last += 1) {
      if ((mask & (1 << last)) === 0) continue;
      const curCost = dp[mask * n + last];
      if (!Number.isFinite(curCost)) continue;

      const row = distMatrix[last];
      for (let next = 0; next < n; next += 1) {
        if ((mask & (1 << next)) !== 0) continue;
        const nextMask = mask | (1 << next);
        const candCost = curCost + row[next];
        const idx = nextMask * n + next;
        if (candCost < dp[idx]) {
          dp[idx] = candCost;
          parent[idx] = last;
        }
      }
    }
  }

  const fullMask = size - 1;
  let bestLast = 0;
  let bestCost = Infinity;
  for (let i = 0; i < n; i += 1) {
    const cost = dp[fullMask * n + i];
    if (cost < bestCost) {
      bestCost = cost;
      bestLast = i;
    }
  }

  const order: number[] = [];
  let mask = fullMask;
  let cur = bestLast;
  while (cur !== -1) {
    order.push(cur);
    const prev = parent[mask * n + cur];
    mask ^= 1 << cur;
    cur = prev;
  }
  order.reverse();
  return order;
};

function reverseInPlace(arr: number[], left: number, right: number): void {
  let l = left;
  let r = right;
  while (l < r) {
    const tmp = arr[l];
    arr[l] = arr[r];
    arr[r] = tmp;
    l += 1;
    r -= 1;
  }
}

/**
 * Multi-start nearest-neighbor + O(1)-delta in-place 2-opt open-path TSP heuristic.
 * Zero temporary array allocations in the hot refinement loop.
 */
const nearestNeighborTwoOptStrategy: OpenTspSolverStrategy = (distMatrix) => {
  const n = distMatrix.length;
  let bestPath: number[] = [];
  let bestCost = Infinity;

  const visited = new Uint8Array(n);

  for (let start = 0; start < n; start += 1) {
    visited.fill(0);
    const order = [start];
    visited[start] = 1;

    while (order.length < n) {
      const last = order[order.length - 1];
      const row = distMatrix[last];
      let nearest = -1;
      let nearestDist = Infinity;
      for (let j = 0; j < n; j += 1) {
        if (!visited[j] && row[j] < nearestDist) {
          nearestDist = row[j];
          nearest = j;
        }
      }
      if (nearest === -1) break;
      visited[nearest] = 1;
      order.push(nearest);
    }

    let improved = true;
    while (improved) {
      improved = false;
      for (let i = 0; i < n - 2; i += 1) {
        const a = order[i];
        const b = order[i + 1];
        for (let k = i + 2; k < n; k += 1) {
          const c = order[k];
          const oldEdges =
            distMatrix[a][b] + (k + 1 < n ? distMatrix[c][order[k + 1]] : 0);
          const newEdges =
            distMatrix[a][c] + (k + 1 < n ? distMatrix[b][order[k + 1]] : 0);
          if (newEdges + 1e-6 < oldEdges) {
            reverseInPlace(order, i + 1, k);
            improved = true;
            break;
          }
        }
      }
    }

    let cost = 0;
    for (let i = 0; i < order.length - 1; i += 1) {
      cost += distMatrix[order[i]][order[i + 1]];
    }
    if (cost < bestCost) {
      bestCost = cost;
      bestPath = order;
    }
  }

  return bestPath;
};

/**
 * Reorders a single day's OSM-verified stops into the shortest logical path
 * while preserving morning-to-evening flow direction and keeping unverified stops at the end.
 */
export function optimizeDayStopsOrder(
  stops: readonly TripStop[],
  transportMode?: TransportMode,
): DayRouteOptimizationResult {
  const verified = stops.filter(hasValidCoords);
  const unverified = stops.filter((s) => !hasValidCoords(s));

  if (verified.length < 2) {
    return {
      optimizedStops: [...stops],
      reordered: false,
      verifiedCount: verified.length,
      originalDistanceKm: 0,
      optimizedDistanceKm: 0,
      savedDistanceKm: 0,
      legs: [],
      totalWalkMinutes: 0,
      totalDriveMinutes: 0,
    };
  }

  const n = verified.length;
  const distMatrix: Float64Array[] = Array.from({ length: n }, (_, i) => {
    const row = new Float64Array(n);
    for (let j = 0; j < n; j += 1) {
      row[j] = i === j ? 0 : haversineKm(verified[i], verified[j]);
    }
    return row;
  });

  const solver: OpenTspSolverStrategy =
    n <= EXACT_TSP_MAX_NODES
      ? heldKarpExactStrategy
      : nearestNeighborTwoOptStrategy;
  const rawOrder = solver(distMatrix);

  const firstIdx = rawOrder[0];
  const lastIdx = rawOrder[rawOrder.length - 1];
  const firstBlock = TIME_BLOCK_ORDER[verified[firstIdx].timeBlock];
  const lastBlock = TIME_BLOCK_ORDER[verified[lastIdx].timeBlock];

  const orientedOrder =
    lastBlock < firstBlock || (lastBlock === firstBlock && lastIdx < firstIdx)
      ? [...rawOrder].reverse()
      : rawOrder;

  const optimizedVerified = orientedOrder.map((idx) => verified[idx]);
  const originalDistanceKm = Number(pathRoadDistanceKm(verified).toFixed(2));
  const optimizedDistanceKm = Number(
    pathRoadDistanceKm(optimizedVerified).toFixed(2),
  );

  const meaningfullyShorter = optimizedDistanceKm + 0.02 < originalDistanceKm;
  const finalVerified = meaningfullyShorter ? optimizedVerified : verified;
  const optimizedStops = [...finalVerified, ...unverified];

  const reordered = optimizedStops.some(
    (stop, index) => stop.id !== stops[index]?.id,
  );

  const legs = computeDayRouteLegs(optimizedStops, transportMode);
  let totalWalkMinutes = 0;
  let totalDriveMinutes = 0;
  for (const leg of legs) {
    totalWalkMinutes += leg.walkMinutes;
    totalDriveMinutes += leg.driveMinutes;
  }

  const finalDistanceKm = Number(pathRoadDistanceKm(finalVerified).toFixed(2));
  const savedDistanceKm = Number(
    Math.max(0, originalDistanceKm - finalDistanceKm).toFixed(2),
  );

  return {
    optimizedStops,
    reordered,
    verifiedCount: verified.length,
    originalDistanceKm,
    optimizedDistanceKm: finalDistanceKm,
    savedDistanceKm,
    legs,
    totalWalkMinutes,
    totalDriveMinutes,
  };
}
