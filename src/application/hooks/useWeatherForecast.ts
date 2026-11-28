import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CityWeatherForecast } from '../../domain/ports/weatherPort';
import { derivePackingWeatherFromForecast } from '../../domain/services/weatherClassifier';
import { getAppContainer } from '../container';

interface WeatherState {
  requestKey: string;
  forecast: CityWeatherForecast | null;
  error: string | null;
}

export function useWeatherForecast(
  city: string,
  daysCount: number,
  referenceCoords?: { lat: number; lng: number },
) {
  const { weather } = getAppContainer();
  const refLat = referenceCoords?.lat;
  const refLng = referenceCoords?.lng;

  const [refreshTick, setRefreshTick] = useState(0);
  const [state, setState] = useState<WeatherState>({
    requestKey: '',
    forecast: null,
    error: null,
  });

  const trimmedCity = city.trim();
  const clampedDays = Math.min(5, Math.max(3, daysCount));
  const currentRequestKey = `${trimmedCity}|${clampedDays}|${refLat ?? ''}|${refLng ?? ''}|${refreshTick}`;

  useEffect(() => {
    if (!trimmedCity) return;

    const controller = new AbortController();
    const forceRefresh = refreshTick > 0;

    weather
      .fetchCityForecast({
        city: trimmedCity,
        lat: refLat,
        lng: refLng,
        days: clampedDays,
        forceRefresh,
        signal: controller.signal,
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({
            requestKey: currentRequestKey,
            forecast: data,
            error: null,
          });
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (!controller.signal.aborted) {
          setState((prev) => ({
            requestKey: currentRequestKey,
            forecast: prev.forecast?.city === trimmedCity ? prev.forecast : null,
            error:
              err instanceof Error
                ? err.message
                : 'Hava tahmini şu an alınamıyor.',
          }));
        }
      });

    return () => {
      controller.abort();
    };
  }, [trimmedCity, clampedDays, refLat, refLng, refreshTick, currentRequestKey, weather]);

  const loading = Boolean(trimmedCity) && state.requestKey !== currentRequestKey;

  const forecast =
    state.forecast && state.forecast.city === trimmedCity
      ? state.forecast
      : null;

  const error = state.requestKey === currentRequestKey ? state.error : null;

  const suggestedConditions = useMemo(
    () => (forecast ? derivePackingWeatherFromForecast(forecast) : []),
    [forecast],
  );

  const refresh = useCallback(() => {
    setRefreshTick((n) => n + 1);
  }, []);

  return {
    forecast,
    loading,
    error,
    suggestedConditions,
    refresh,
  };
}
