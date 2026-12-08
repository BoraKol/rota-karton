import { memo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  Route,
  Trash2,
  X,
} from 'lucide-react';
import type { TripDay } from '../../../domain/entities/trip';
import { formatDurationShort } from '../../../domain/utils/dateUtils';

interface DaySectionHeaderProps {
  day: TripDay;
  dayColor: string;
  canOptimize: boolean;
  canRemoveDay: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onUpdateDayTitle: (dayNumber: number, nextTitle: string) => void;
  onRemoveDay: (dayNumber: number) => void;
  onOptimize: () => void;
  onToggleAddForm: () => void;
}

export const DaySectionHeader = memo(function DaySectionHeader({
  day,
  dayColor,
  canOptimize,
  canRemoveDay,
  isCollapsed,
  onToggleCollapse,
  onUpdateDayTitle,
  onRemoveDay,
  onOptimize,
  onToggleAddForm,
}: DaySectionHeaderProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(day.title);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const totalMinutes = day.stops.reduce(
    (sum, s) => sum + s.estimatedDurationMin,
    0,
  );

  const commitTitle = () => {
    const cleaned = draft.trim();
    setEditing(false);
    if (cleaned && cleaned !== day.title) {
      onUpdateDayTitle(day.dayNumber, cleaned);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E5E0D8]">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!isCollapsed}
          aria-label={
            isCollapsed
              ? `${day.dayNumber}. günü genişlet`
              : `${day.dayNumber}. günü daralt`
          }
          title={isCollapsed ? 'Günü genişlet' : 'Günü daralt'}
          className="p-1 -ml-1 text-[#78716C] hover:text-[#18181B] hover:bg-[#EFECE6] rounded-md transition-colors shrink-0 cursor-pointer"
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
        <span
          className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold text-white font-mono-tabular shrink-0"
          style={{ backgroundColor: dayColor }}
        >
          {day.dayNumber}
        </span>
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              commitTitle();
            }}
            className="flex items-center gap-1.5 flex-1 min-w-0 max-w-sm"
          >
            <span className="text-sm font-semibold text-[#57534E] whitespace-nowrap shrink-0">
              {day.dayNumber}. Gün —
            </span>
            <input
              type="text"
              autoFocus
              maxLength={100}
              aria-label={`${day.dayNumber}. gün başlığını düzenle`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditing(false);
              }}
              className="flex-1 min-w-0 px-2 py-0.5 text-sm font-semibold text-[#18181B] bg-white border border-[#1E4D3B] rounded-md focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Gün başlığını kaydet"
              className="p-1 text-white bg-[#1E4D3B] hover:bg-[#163A2C] rounded-md cursor-pointer shrink-0"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="İptal"
              onClick={() => setEditing(false)}
              className="p-1 text-[#57534E] hover:text-[#18181B] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </form>
        ) : (
          <div className="group/day flex items-center gap-1.5 min-w-0">
            <h2 className="text-base sm:text-lg font-semibold text-[#18181B] tracking-tight truncate">
              {day.dayNumber}. Gün — {day.title}
            </h2>
            <button
              type="button"
              aria-label={`${day.dayNumber}. gün başlığını düzenle`}
              title="Gün başlığını düzenle"
              onClick={() => {
                setDraft(day.title);
                setEditing(true);
              }}
              className="p-1 text-[#A8A29E] sm:opacity-0 sm:group-hover/day:opacity-100 focus-visible:opacity-100 hover:text-[#1E4D3B] hover:bg-[#1E4D3B]/8 rounded-md transition-all cursor-pointer shrink-0"
            >
              <Pencil className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        )}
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
              ? `${day.dayNumber}. gün duraklarını konumlarına göre en verimli sıraya diz ve geçiş sürelerini hesapla`
              : 'En iyi rota hesaplaması için haritada bulunan en az 2 durak gerekli'
          }
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:py-1 text-xs font-semibold text-[#1E4D3B] bg-[#1E4D3B]/8 hover:bg-[#1E4D3B]/15 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Route className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          En İyi Rotayı Hesapla
        </button>

        <button
          type="button"
          onClick={onToggleAddForm}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-1 text-xs font-semibold text-[#18181B] bg-white border border-[#E5E0D8] hover:border-[#1E4D3B]/45 hover:text-[#1E4D3B] rounded-lg transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Durak Ekle
        </button>

        {canRemoveDay &&
          (confirmRemove ? (
            <div className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-md bg-[#C2593F]/10 border border-[#C2593F]/30 text-[11px] shrink-0">
              <button
                type="button"
                onClick={() => {
                  setConfirmRemove(false);
                  onRemoveDay(day.dayNumber);
                }}
                className="font-semibold text-[#C2593F] hover:underline px-1 py-0.5 cursor-pointer"
              >
                Günü Sil
              </button>
              <span aria-hidden="true" className="text-[#C2593F]/40">
                ·
              </span>
              <button
                type="button"
                onClick={() => setConfirmRemove(false)}
                className="text-[#57534E] hover:text-[#18181B] px-1 py-0.5 cursor-pointer"
              >
                Vazgeç
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (day.stops.length === 0) {
                  onRemoveDay(day.dayNumber);
                } else {
                  setConfirmRemove(true);
                }
              }}
              aria-label={`${day.dayNumber}. günü kaldır`}
              title={`${day.dayNumber}. günü kaldır`}
              className="p-1.5 text-[#A8A29E] hover:text-[#C2593F] hover:bg-[#C2593F]/8 rounded-md transition-colors shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ))}
      </div>
    </div>
  );
});
