import type { TripStop } from '../../domain/entities/trip';
import type { IKeyValueCache } from '../../domain/ports/cachePort';
import type {
  IGeocoderPort,
  VerifyStopResult,
} from '../../domain/ports/geocoderPort';
import { normalizeTr, normalizeTurkishAscii } from '../../domain/utils/textUtils';
import { BoundedStorageCache } from '../cache/boundedStorageCache';

const GEOCODE_CACHE_KEY = 'rotakarton_osm_geocode_cache_v2';
const MIN_REQUEST_INTERVAL_MS = 1150;
const MAX_CACHED_GEOCODES = 250;
const GEOCODE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

interface CachedGeoResult {
  readonly found: boolean;
  readonly lat?: number;
  readonly lng?: number;
  readonly displayName?: string;
}

interface NominatimItem {
  lat: string;
  lon: string;
  display_name: string;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function isMatchInCity(displayName: string, city: string): boolean {
  const normDisplay = normalizeTurkishAscii(displayName);
  const normCity = normalizeTurkishAscii(city).trim();
  if (!normCity) return true;
  const primaryCityToken = normCity.split(/[,\s/]+/)[0];
  return (
    normDisplay.includes(normCity) || normDisplay.includes(primaryCityToken)
  );
}

export function buildGoogleMapsSearchUrl(
  placeName: string,
  city: string,
): string {
  const query = `${placeName} ${city}`.trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/**
 * OpenStreetMap Nominatim Geocoder Adapter.
 * Strictly respects Nominatim's 1 req/sec rate policy, caches via bounded LRU,
 * and never invents coordinates on miss or network failure.
 */
export class OsmGeocoderAdapter implements IGeocoderPort {
  private readonly cache: IKeyValueCache<CachedGeoResult>;
  private lastNetworkRequestAt = 0;

  constructor(cache?: IKeyValueCache<CachedGeoResult>) {
    this.cache =
      cache ??
      new BoundedStorageCache<CachedGeoResult>({
        storageKey: GEOCODE_CACHE_KEY,
        maxEntries: MAX_CACHED_GEOCODES,
        ttlMs: GEOCODE_TTL_MS,
      });
  }

  private async queryNominatimOnce(
    query: string,
    signal?: AbortSignal,
  ): Promise<NominatimItem | null> {
    const elapsed = Date.now() - this.lastNetworkRequestAt;
    if (elapsed < MIN_REQUEST_INTERVAL_MS) {
      await sleep(MIN_REQUEST_INTERVAL_MS - elapsed, signal);
    }
    this.lastNetworkRequestAt = Date.now();

    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=2&accept-language=tr&q=${encodeURIComponent(query)}`;
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal,
    });

    if (!response.ok) return null;

    const data = (await response.json()) as NominatimItem[];
    return Array.isArray(data) && data.length > 0 ? data[0] : null;
  }

  public async verifyStop(
    stop: Pick<TripStop, 'placeName' | 'neighborhood' | 'osmSearchQuery'>,
    city: string,
    signal?: AbortSignal,
  ): Promise<VerifyStopResult> {
    const primaryQuery = (
      stop.osmSearchQuery || `${stop.placeName}, ${city}`
    ).trim();
    const cacheKey = normalizeTr(`${primaryQuery}|${city}`).replace(/\s+/g, ' ');
    const cached = this.cache.get(cacheKey);

    if (cached) {
      if (
        cached.found &&
        typeof cached.lat === 'number' &&
        typeof cached.lng === 'number'
      ) {
        return {
          verificationStatus: 'verified',
          lat: cached.lat,
          lng: cached.lng,
          osmDisplayName: cached.displayName,
          fromCache: true,
        };
      }
      return { verificationStatus: 'unverified', fromCache: true };
    }

    const candidateQueries = Array.from(
      new Set(
        [
          primaryQuery,
          `${stop.placeName}, ${city}`,
          stop.neighborhood && stop.neighborhood !== city
            ? `${stop.placeName}, ${stop.neighborhood}, ${city}`
            : '',
        ].filter(Boolean),
      ),
    );

    for (const candidate of candidateQueries) {
      if (signal?.aborted) {
        return { verificationStatus: 'unverified', fromCache: false };
      }
      try {
        const hit = await this.queryNominatimOnce(candidate, signal);
        if (hit && isMatchInCity(hit.display_name, city)) {
          const lat = Number.parseFloat(hit.lat);
          const lng = Number.parseFloat(hit.lon);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            this.cache.set(cacheKey, {
              found: true,
              lat,
              lng,
              displayName: hit.display_name,
            });
            return {
              verificationStatus: 'verified',
              lat,
              lng,
              osmDisplayName: hit.display_name,
              fromCache: false,
            };
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          throw err;
        }
        return { verificationStatus: 'unverified', fromCache: false };
      }
    }

    this.cache.set(cacheKey, { found: false });
    return { verificationStatus: 'unverified', fromCache: false };
  }

  public clearCache(): void {
    this.cache.clear();
  }
}
