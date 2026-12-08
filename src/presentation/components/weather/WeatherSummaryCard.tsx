import { memo } from 'react';
import { Briefcase, Droplets, RefreshCw, Wind } from 'lucide-react';
import { useWeatherForecast } from '../../../application/hooks/useWeatherForecast';
import type { WeatherCondition } from '../../../domain/entities/trip';
import { formatForecastDayLabelTr } from '../../../domain/utils/dateUtils';
import { getWeatherBackdropClass } from '../../theme/tripPresentation';
import { WeatherVisualIcon } from './WeatherVisualIcon';

interface WeatherSummaryCardProps {
  city: string;
  daysCount: number;
  referenceCoords?: { lat: number; lng: number };
  onSyncPackingWeather: (conditions: WeatherCondition[]) => void;
}

export const WeatherSummaryCard = memo(function WeatherSummaryCard({
  city,
  daysCount,
  referenceCoords,
  onSyncPackingWeather,
}: WeatherSummaryCardProps) {
  const { forecast, loading, error, suggestedConditions, refresh } =
    useWeatherForecast(city, daysCount, referenceCoords);

  const todayPrecipProb = forecast?.daily[0]?.precipProbMax ?? 0;

  if (loading && !forecast) {
    return (
      <section
        aria-label="Güncel Hava Tahmini"
        className="mb-4 sm:mb-5 bg-white border border-[#E5E0D8] rounded-xl px-4 sm:px-5 py-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 animate-pulse">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#EFECE6]" />
            <div className="space-y-2">
              <div className="h-4 w-44 rounded bg-[#EFECE6]" />
              <div className="h-3 w-56 max-w-[65vw] rounded bg-[#F5F2EC]" />
            </div>
          </div>
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="h-10 w-20 rounded-lg bg-[#F5F2EC]" />
            <div className="h-10 w-20 rounded-lg bg-[#F5F2EC]" />
            <div className="h-10 w-20 rounded-lg bg-[#F5F2EC]" />
          </div>
        </div>
      </section>
    );
  }

  if (error && !forecast) {
    return (
      <section
        aria-label="Güncel Hava Tahmini"
        className="mb-4 sm:mb-5 bg-white border border-[#E5E0D8] rounded-xl px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
      >
        <p className="text-xs text-[#57534E]">
          <span className="font-semibold text-[#18181B]">
            {city} hava tahmini:
          </span>{' '}
          {error}
        </p>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#1E4D3B] bg-[#FAF8F5] border border-[#E5E0D8] rounded-md hover:border-[#1E4D3B]/40 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Tekrar Dene
        </button>
      </section>
    );
  }

  if (!forecast) return null;

  return (
    <section
      aria-label={`${forecast.city} Güncel Hava Tahmini`}
      data-testid="weather-summary-card"
      className="mb-4 sm:mb-5 bg-white border border-[#E5E0D8] rounded-xl px-4 sm:px-5 py-4 shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
    >
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* Current Conditions Summary */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${getWeatherBackdropClass(forecast.current.kind)}`}
          >
            <WeatherVisualIcon
              kind={forecast.current.kind}
              weatherCode={forecast.current.weatherCode}
              label={forecast.current.label}
              size="lg"
              testId="weather-current-icon"
            />
          </div>

          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <span className="text-sm font-semibold text-[#18181B]">
                {forecast.city} Hava Durumu
              </span>
              <span className="text-xl font-bold text-[#18181B] font-mono-tabular">
                {forecast.current.temperature}°C
              </span>
              <span className="text-xs font-medium text-[#1E4D3B]">
                {forecast.current.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#57534E]">
              <span className="font-mono-tabular">
                Hissedilen {forecast.current.apparentTemperature}°C
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono-tabular">
                <Droplets className="w-3 h-3 text-[#2563EB]" aria-hidden="true" />
                Yağış %{todayPrecipProb}
                {forecast.current.precipitationMm > 0
                  ? ` (${forecast.current.precipitationMm} mm)`
                  : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono-tabular">
                <Wind className="w-3 h-3 text-[#78716C]" aria-hidden="true" />
                {forecast.current.windSpeedKmh} km/sa
              </span>
            </div>
          </div>
        </div>

        {/* Multi-Day Strip + Packing Sync Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between xl:justify-end gap-3 min-w-0">
          <div
            aria-label="Günlük sıcaklık ve yağış tahmini"
            className="flex items-center gap-2 overflow-x-auto pb-0.5 -mx-1 px-1"
          >
            {forecast.daily.slice(0, 4).map((day, idx) => (
              <div
                key={day.date}
                className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#FAF8F5] border border-[#EFECE6] hover:border-[#D6CFC4] hover:bg-white transition-colors shrink-0"
                title={`${day.label} · Yağış olasılığı %${day.precipProbMax}`}
              >
                <WeatherVisualIcon
                  kind={day.kind}
                  weatherCode={day.weatherCode}
                  label={day.label}
                  size="sm"
                  testId="weather-daily-icon"
                />
                <div className="leading-tight">
                  <div className="text-[11px] font-semibold text-[#18181B]">
                    {formatForecastDayLabelTr(day.date, idx)}
                  </div>
                  <div className="text-[11px] text-[#57534E] font-mono-tabular whitespace-nowrap">
                    {day.tempMin}° / {day.tempMax}° · %{day.precipProbMax}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSyncPackingWeather(suggestedConditions)}
              title={`Bavul kurallarını güncelle: ${suggestedConditions.join(', ')}`}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-semibold text-[#1E4D3B] bg-[#1E4D3B]/8 hover:bg-[#1E4D3B]/15 active:scale-[0.98] rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
              Bavulu Havaya Uyarla
            </button>

            <button
              type="button"
              disabled={loading}
              aria-label="Hava tahminini yenile"
              title="Hava tahminini yenile"
              onClick={refresh}
              className="p-2 sm:p-1.5 text-[#57534E] hover:text-[#18181B] bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
});
