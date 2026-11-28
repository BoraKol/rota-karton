import type { WeatherCondition } from '../entities/trip';
import type {
  CityWeatherForecast,
  WeatherVisualKind,
} from '../ports/weatherPort';

export function describeWmoCode(
  code: number,
  isDay = true,
): {
  label: string;
  kind: WeatherVisualKind;
} {
  if (code === 0) {
    return isDay
      ? { label: 'Açık ve güneşli', kind: 'clear-day' }
      : { label: 'Açık gece', kind: 'clear-night' };
  }
  if (code === 1) {
    return {
      label: isDay ? 'Az bulutlu' : 'Az bulutlu gece',
      kind: isDay ? 'partly-day' : 'partly-night',
    };
  }
  if (code === 2) {
    return {
      label: isDay ? 'Parçalı bulutlu' : 'Parçalı bulutlu gece',
      kind: isDay ? 'partly-day' : 'partly-night',
    };
  }
  if (code === 3) return { label: 'Çok bulutlu', kind: 'cloudy' };
  if (code === 45 || code === 48) return { label: 'Sisli / puslu', kind: 'fog' };
  if (code >= 51 && code <= 57) {
    return { label: 'Çiseleme / hafif yağış', kind: 'drizzle' };
  }
  if (code >= 61 && code <= 65) return { label: 'Yağmurlu', kind: 'rain' };
  if (code === 66 || code === 67) return { label: 'Dondurucu yağmur', kind: 'rain' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { label: 'Kar yağışlı', kind: 'snow' };
  }
  if (code >= 80 && code <= 82) return { label: 'Sağanak yağışlı', kind: 'rain' };
  if (code >= 95 && code <= 99) {
    return { label: 'Gök gürültülü sağanak', kind: 'storm' };
  }
  return {
    label: 'Değişken bulutlu',
    kind: isDay ? 'partly-day' : 'partly-night',
  };
}

function isWetKind(kind: WeatherVisualKind): boolean {
  return kind === 'drizzle' || kind === 'rain' || kind === 'storm';
}

function isClearKind(kind: WeatherVisualKind): boolean {
  return kind === 'clear-day' || kind === 'clear-night';
}

/**
 * Pure deterministic mapper translating a real weather forecast into
 * RotaKarton's packing engine weather conditions.
 */
export function derivePackingWeatherFromForecast(
  forecast: CityWeatherForecast,
): WeatherCondition[] {
  const result = new Set<WeatherCondition>();

  const maxPrecipProb = Math.max(
    0,
    ...forecast.daily.map((d) => d.precipProbMax),
  );
  const hasRainKind =
    isWetKind(forecast.current.kind) ||
    forecast.daily.some((d) => isWetKind(d.kind));
  const hasSnowKind =
    forecast.current.kind === 'snow' ||
    forecast.daily.some((d) => d.kind === 'snow');

  const minTemp = Math.min(
    forecast.current.temperature,
    ...forecast.daily.map((d) => d.tempMin),
  );
  const maxTemp = Math.max(
    forecast.current.temperature,
    ...forecast.daily.map((d) => d.tempMax),
  );

  if (hasRainKind || maxPrecipProb >= 35 || forecast.current.precipitationMm > 0) {
    result.add('Yağmurlu');
  }

  if (hasSnowKind || minTemp <= 5) {
    result.add('Soğuk/Karlı');
  }

  if (
    forecast.current.windSpeedKmh >= 24 ||
    (minTemp > 5 && minTemp <= 14)
  ) {
    result.add('Serin/Rüzgarlı');
  }

  if (
    maxTemp >= 20 ||
    isClearKind(forecast.current.kind) ||
    forecast.daily.some((d) => isClearKind(d.kind))
  ) {
    result.add('Güneşli');
  }

  if (result.size === 0) {
    result.add('Serin/Rüzgarlı');
  }

  return Array.from(result);
}
