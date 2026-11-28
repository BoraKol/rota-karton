import { memo } from 'react';
import { Plus, Route } from 'lucide-react';
import type { TripDay } from '../../../domain/entities/trip';
import { formatDurationShort } from '../../../domain/utils/dateUtils';

interface DaySectionHeaderProps {
  day: TripDay;
  dayColor: string;
  canOptimize: boolean;
  onOptimize: () => void;
  onToggleAddForm: () => void;
}

export const DaySectionHeader = memo(function DaySectionHeader({
  day,
  dayColor,
  canOptimize,
  onOptimize,
  onToggleAddForm,
}: DaySectionHeaderProps) {
  const totalMinutes = day.stops.reduce(
    (sum, s) => sum + s.estimatedDurationMin,
    0,
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E5E0D8]">
      <div className="flex items-baseline gap-2.5 min-w-0">
        <span
          className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold text-white font-mono-tabular shrink-0"
          style={{ backgroundColor: dayColor }}
        >
          {day.dayNumber}
        </span>
        <h2 className="text-base sm:text-lg font-semibold text-[#18181B] tracking-tight">
          {day.dayNumber}. Gün — {day.title}
        </h2>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs text-[#57534E]">
        <span className="font-mono-tabular whitespace-nowrap">
          {day.stops.length} durak · {formatDurationShort(totalMinutes)}
        </span>

        <button
          type="button"
          data-testid={`optimize-day-${day.dayNumber}-btn`}
          disabled={!canOptimize}
          onClick={onOptimize}
          title={
            canOptimize
              ? `${day.dayNumber}. gün duraklarını OSM koordinatlarına göre en verimli sıraya diz ve geçiş sürelerini hesapla`
              : 'En iyi rota hesaplaması için en az 2 OSM doğrulanmış durak gerekli'
          }
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:py-1 text-xs font-medium text-[#1E4D3B] bg-[#1E4D3B]/8 hover:bg-[#1E4D3B]/15 disabled:opacity-40 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Route className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          En İyi Rotayı Hesapla
        </button>

        <button
          type="button"
          onClick={onToggleAddForm}
          className="inline-flex items-center gap-1 px-1.5 py-1 text-xs font-medium text-[#1E4D3B] hover:text-[#163A2C] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Durak Ekle
        </button>
      </div>
    </div>
  );
});
