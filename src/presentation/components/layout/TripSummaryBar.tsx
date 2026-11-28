import { useState } from 'react';
import { Calendar, Trash2 } from 'lucide-react';
import type { TripPlan } from '../../../domain/entities/trip';
import { formatTripDateRangeTr } from '../../../domain/utils/dateUtils';

interface TripSummaryBarProps {
  trip: TripPlan;
  totalStops: number;
  onLoadDemo: () => void;
  onWipeBrowserData: () => void;
}

export function TripSummaryBar({
  trip,
  totalStops,
  onLoadDemo,
  onWipeBrowserData,
}: TripSummaryBarProps) {
  const [confirmWipe, setConfirmWipe] = useState(false);
  const formattedTripDates = formatTripDateRangeTr(trip.startDate, trip.endDate);

  return (
    <div className="no-print border-b border-[#E5E0D8] bg-white/70">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <h1 className="text-lg sm:text-2xl font-semibold text-[#18181B] tracking-tight truncate">
            {trip.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#57534E]">
            <span className="font-medium text-[#18181B]">{trip.city}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{trip.days.length} Gün</span>
            {formattedTripDates && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono-tabular">
                  <Calendar
                    className="w-3 h-3 text-[#78716C]"
                    aria-hidden="true"
                  />
                  {formattedTripDates}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{totalStops} Durak</span>
            <span aria-hidden="true">·</span>
            <span>{trip.transportMode}</span>
            <span aria-hidden="true">·</span>
            <span>Tempo: {trip.pace}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setConfirmWipe(false);
              onLoadDemo();
            }}
            className="text-xs font-medium text-[#1E4D3B] hover:underline underline-offset-2 whitespace-nowrap cursor-pointer"
          >
            Örnek Eskişehir Rotası
          </button>

          {confirmWipe ? (
            <div className="inline-flex items-center gap-2 text-xs bg-[#C2593F]/10 border border-[#C2593F]/30 rounded-lg px-3 py-1.5">
              <span className="font-medium text-[#9A3412]">
                Yerel veriler silinsin mi?
              </span>
              <button
                type="button"
                onClick={() => {
                  setConfirmWipe(false);
                  onWipeBrowserData();
                }}
                className="font-semibold text-[#C2593F] hover:underline cursor-pointer"
              >
                Evet, Sil
              </button>
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                className="text-[#57534E] hover:text-[#18181B] cursor-pointer"
              >
                Vazgeç
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#78716C] hover:text-[#C2593F] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Yerel Önbelleği Sil
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
