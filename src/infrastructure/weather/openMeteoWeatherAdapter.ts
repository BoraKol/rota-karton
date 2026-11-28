import type { IKeyValueCache } from '../../domain/ports/cachePort';
import type {
  CityWeatherForecast,
  DailyForecastItem,
  FetchWeatherParams,
  IWeatherPort,
} from '../../domain/ports/weatherPort';
import { describeWmoCode } from '../../domain/services/weatherClassifier';
import { normalizeTr } from '../../domain/utils/textUtils';
import { BoundedStorageCache } from '../cache/boundedStorageCache';

const WEATHER_CACHE_KEY = 'rotakarton_weather_cache_v3';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_CACHED_CITIES = 40;

interface OpenMeteoGeocodeResponse {
  results?: Array<{
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
  }>;
}

interface OpenMeteoForecastResponse {
  current?: {
    temperature_2m?: number;
    apparent_temperature?: number;
    precipitation?: number;
    weather_code?: number;
    wind_speed_10m?: number;
    is_day?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
    precipitation_sum?: number[];
  };
}

/**
 * Open-Meteo Weather Adapter with bounded LRU cache, AbortSignal cancellation,
 * and in-flight request deduplication to prevent duplicate network traffic.
 */
export class OpenMeteoWeatherAdapter implements IWeatherPort {
  private readonly cache: IKeyValueCache<CityWeatherForecast>;
  private readonly inFlight = new Map<string, Promise<CityWeatherForecast>>();

  constructor(cache?: IKeyValueCache<CityWeatherForecast>) {
    this.cache =
      cache ??
      new BoundedStorageCache<CityWeatherForecast>({
        storageKey: WEATHER_CACHE_KEY,
        maxEntries: MAX_CACHED_CITIES,
        ttlMs: CACHE_TTL_MS,
      });
  }

  public async fetchCityForecast(
    params: FetchWeatherParams,
  ): Promise<CityWeatherForecast> {
    const city = params.city.trim();
    const forecastDays = Math.min(7, Math.max(3, Math.round(params.days ?? 3)));
    const cacheKey = `${normalizeTr(city)}|${forecastDays}`;

    if (!params.forceRefresh) {
      const cached = this.cache.get(cacheKey);
      if (cached) return cached;

      const existingRequest = this.inFlight.get(cacheKey);
      if (existingRequest && !params.signal) {
        return existingRequest;
      }
    }

    const requestPromise = this.performFetch(
      city,
      forecastDays,
      params.lat,
      params.lng,
      params.signal,
    ).then((forecast) => {
      this.cache.set(cacheKey, forecast);
      return forecast;
    });

    if (!params.signal) {
      this.inFlight.set(cacheKey, requestPromise);
      void requestPromise.finally(() => {
        if (this.inFlight.get(cacheKey) === requestPromise) {
          this.inFlight.delete(cacheKey);
        }
      });
    }

    return requestPromise;
  }

  private async performFetch(
    city: string,
    forecastDays: number,
    initialLat?: number,
    initialLng?: number,
    signal?: AbortSignal,
  ): Promise<CityWeatherForecast> {
    let lat = initialLat;
    let lng = initialLng;
    let resolvedName = city;

    if (typeof lat !== 'number' || typeof lng !== 'number') {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=tr&format=json`;
      const geoRes = await fetch(geoUrl, { signal });
      if (!geoRes.ok) {
        throw new Error('Şehir konumu hava tahmini için çözümlenemedi.');
      }
      const geoData = (await geoRes.json()) as OpenMeteoGeocodeResponse;
      const hit = geoData.results?.[0];
      if (!hit) {
        throw new Error(`"${city}" için hava tahmini konumu bulunamadı.`);
      }
      lat = hit.latitude;
      lng = hit.longitude;
      resolvedName = hit.name || city;
    }

    const forecastUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
      `&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum` +
      `&timezone=auto&forecast_days=${forecastDays}`;

    const res = await fetch(forecastUrl, { signal });
    if (!res.ok) {
      throw new Error('Güncel hava tahmini alınamadı.');
    }

    const data = (await res.json()) as OpenMeteoForecastResponse;
    if (!data.current || !data.daily?.time?.length) {
      throw new Error('Hava durumu verisi eksik döndü.');
    }

    const currentCode = Number(data.current.weather_code ?? 0);
    const currentIsDay = data.current.is_day !== 0;
    const currentDesc = describeWmoCode(currentCode, currentIsDay);

    const daily: DailyForecastItem[] = data.daily.time.map((date, idx) => {
      const code = Number(data.daily?.weather_code?.[idx] ?? 0);
      const desc = describeWmoCode(code, true);
      return {
        date,
        weatherCode: code,
        label: desc.label,
        kind: desc.kind,
        tempMin: Math.round(Number(data.daily?.temperature_2m_min?.[idx] ?? 0)),
        tempMax: Math.round(Number(data.daily?.temperature_2m_max?.[idx] ?? 0)),
        precipProbMax: Math.round(
          Number(data.daily?.precipitation_probability_max?.[idx] ?? 0),
        ),
        precipSumMm: Number(
          Number(data.daily?.precipitation_sum?.[idx] ?? 0).toFixed(1),
        ),
      };
    });

    return {
      city,
      resolvedName,
      fetchedAt: Date.now(),
      current: {
        temperature: Math.round(Number(data.current.temperature_2m ?? 0)),
        apparentTemperature: Math.round(
          Number(
            data.current.apparent_temperature ?? data.current.temperature_2m ?? 0,
          ),
        ),
        windSpeedKmh: Math.round(Number(data.current.wind_speed_10m ?? 0)),
        precipitationMm: Number(
          Number(data.current.precipitation ?? 0).toFixed(1),
        ),
        weatherCode: currentCode,
        isDay: currentIsDay,
        label: currentDesc.label,
        kind: currentDesc.kind,
      },
      daily,
    };
  }

  public clearCache(): void {
    this.inFlight.clear();
    this.cache.clear();
  }
}
