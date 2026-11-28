export type WeatherVisualKind =
  | 'clear-day'
  | 'clear-night'
  | 'partly-day'
  | 'partly-night'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export interface DailyForecastItem {
  date: string;
  weatherCode: number;
  label: string;
  kind: WeatherVisualKind;
  tempMin: number;
  tempMax: number;
  precipProbMax: number;
  precipSumMm: number;
}

export interface CityWeatherForecast {
  city: string;
  resolvedName: string;
  fetchedAt: number;
  current: {
    temperature: number;
    apparentTemperature: number;
    windSpeedKmh: number;
    precipitationMm: number;
    weatherCode: number;
    isDay: boolean;
    label: string;
    kind: WeatherVisualKind;
  };
  daily: DailyForecastItem[];
}

export interface FetchWeatherParams {
  city: string;
  lat?: number;
  lng?: number;
  days?: number;
  forceRefresh?: boolean;
  signal?: AbortSignal;
}

export interface IWeatherPort {
  fetchCityForecast(params: FetchWeatherParams): Promise<CityWeatherForecast>;
  clearCache(): void;
}
