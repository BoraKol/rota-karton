import { memo, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Wallet,
} from 'lucide-react';
import type { TripDay } from '../../../domain/entities/trip';
import {
  computeTripBudgetSummary,
  formatDurationShort,
  formatTry,
  MAX_DAILY_BUDGET_TRY,
  MIN_DAILY_BUDGET_TRY,
  sanitizeDailyBudget,
} from '../../../domain/services/budgetEngine';

interface BudgetTrackerCardProps {
  days: TripDay[];
  dailyBudgetTry: number;
  activeDayFilter: number | 'all';
  onChangeDailyBudget: (nextBudgetTry: number) => void;
  onSelectDayFilter?: (day: number | 'all') => void;
}

const BUDGET_PRESETS_TRY = [1000, 1500, 2500, 4000] as const;

export const BudgetTrackerCard = memo(function BudgetTrackerCard({
  days,
  dailyBudgetTry,
  activeDayFilter,
  onChangeDailyBudget,
  onSelectDayFilter,
}: BudgetTrackerCardProps) {
  const [inputValue, setInputValue] = useState<string>(String(dailyBudgetTry));
  const [isEditing, setIsEditing] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const displayedInput = isEditing ? inputValue : String(dailyBudgetTry);

  const summary = useMemo(
    () => computeTripBudgetSummary(days, dailyBudgetTry, activeDayFilter),
    [days, dailyBudgetTry, activeDayFilter],
  );

  const barWidth = Math.min(100, Math.max(0, summary.utilizationPercent));

  const statusMeta =
    summary.status === 'over'
      ? {
          label: 'Bütçe Aşıldı',
          deltaText: `${formatTry(Math.abs(summary.remainingTry))} aşıldı`,
          textClass: 'text-[#C2593F]',
          badgeClass: 'bg-[#C2593F]/10 text-[#C2593F]',
          barClass: 'bg-[#C2593F]',
          Icon: AlertTriangle,
        }
      : summary.status === 'near'
        ? {
            label: 'Sınıra Yakın',
            deltaText: `${formatTry(summary.remainingTry)} kaldı`,
            textClass: 'text-[#B45309]',
            badgeClass: 'bg-[#B45309]/10 text-[#B45309]',
            barClass: 'bg-[#B45309]',
            Icon: AlertTriangle,
          }
        : {
            label: 'Bütçe İçinde',
            deltaText: `${formatTry(summary.remainingTry)} kaldı`,
            textClass: 'text-[#1E4D3B]',
            badgeClass: 'bg-[#1E4D3B]/10 text-[#1E4D3B]',
            barClass: 'bg-[#1E4D3B]',
            Icon: CheckCircle2,
          };

  const StatusIcon = statusMeta.Icon;

  return (
    <section
      aria-label="Günlük Bütçe ve Maliyet Takibi"
      data-testid="budget-tracker-card"
      className="mb-4 sm:mb-5 bg-white border border-[#E5E0D8] rounded-xl px-4 sm:px-5 py-3.5 shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
    >
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* Left: Daily Budget Target Input */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-[#FAF8F5] border border-[#EFECE6] flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5 text-[#1E4D3B]" aria-hidden="true" />
          </div>

          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label
                htmlFor="daily-budget-input"
                className="font-semibold text-[#18181B]"
              >
                Günlük Hedef Bütçe
              </label>
              <span aria-hidden="true" className="text-[#A8A29E]">
                ·
              </span>
              <span
                data-testid="budget-scope-label"
                className="text-[#57534E]"
              >
                {summary.scopeLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative inline-flex items-center">
                <input
                  id="daily-budget-input"
                  data-testid="daily-budget-input"
                  type="number"
                  inputMode="numeric"
                  min={MIN_DAILY_BUDGET_TRY}
                  max={MAX_DAILY_BUDGET_TRY}
                  step={100}
                  value={displayedInput}
                  onFocus={() => {
                    setIsEditing(true);
                    setInputValue(String(dailyBudgetTry));
                  }}
                  onChange={(e) => {
                    const nextRaw = e.target.value;
                    setInputValue(nextRaw);
                    const parsed = Number(nextRaw);
                    if (Number.isFinite(parsed) && parsed > 0) {
                      onChangeDailyBudget(
                        Math.min(MAX_DAILY_BUDGET_TRY, Math.round(parsed)),
                      );
                    }
                  }}
                  onBlur={() => {
                    const sanitized = sanitizeDailyBudget(Number(inputValue));
                    setInputValue(String(sanitized));
                    setIsEditing(false);
                    onChangeDailyBudget(sanitized);
                  }}
                  className="w-28 pl-2.5 pr-11 py-1 text-sm font-semibold text-[#18181B] bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg font-mono-tabular focus:outline-none focus:border-[#1E4D3B]"
                />
                <span className="absolute right-2.5 text-[11px] text-[#78716C] pointer-events-none">
                  ₺/gün
                </span>
              </div>
              <div
                role="group"
                aria-label="Hızlı günlük bütçe seçenekleri"
                className="inline-flex items-center gap-1"
              >
                {BUDGET_PRESETS_TRY.map((preset) => {
                  const isCurrent = dailyBudgetTry === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        setInputValue(String(preset));
                        onChangeDailyBudget(preset);
                      }}
                      className={`px-2 py-0.5 text-[11px] font-mono-tabular font-medium rounded-md border transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#1E4D3B] text-white border-[#1E4D3B]'
                          : 'bg-[#FAF8F5] text-[#57534E] border-[#EFECE6] hover:border-[#1E4D3B]/40 hover:text-[#1E4D3B]'
                      }`}
                    >
                      {formatTry(preset)}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] text-[#78716C] whitespace-nowrap">
                {formatDurationShort(summary.totalDurationMin)} aktivite süresi bazlı
              </span>
            </div>
          </div>
        </div>

        {/* Center: Actual vs Target Summary & Progress Bar */}
        <div className="flex-1 min-w-0 xl:max-w-lg space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="text-[#57534E]">Tahmini:</span>
              <span
                data-testid="budget-actual-amount"
                className="text-sm font-bold text-[#18181B] font-mono-tabular"
              >
                {formatTry(summary.estimatedTotalTry)}
              </span>
              <span className="text-[#A8A29E]" aria-hidden="true">
                /
              </span>
              <span className="text-[#57534E]">Hedef:</span>
              <span
                data-testid="budget-target-amount"
                className="font-semibold text-[#57534E] font-mono-tabular"
              >
                {formatTry(summary.targetTotalTry)}
              </span>
            </div>

            <div
              data-testid="budget-status-label"
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${statusMeta.badgeClass}`}
            >
              <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono-tabular">{statusMeta.deltaText}</span>
              <span aria-hidden="true" className="opacity-45">
                ·
              </span>
              <span>{statusMeta.label}</span>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="Tahmini harcamanın hedef bütçeye oranı"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, summary.utilizationPercent)}
            className="w-full h-2 rounded-full bg-[#EFECE6] overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-200 ${statusMeta.barClass}`}
              style={{ width: `${barWidth}%` }}
            />
          </div>
        </div>

        {/* Right: Utilization % & Optional Per-Day Breakdown Toggle */}
        <div className="flex items-center justify-between xl:justify-end gap-3 shrink-0">
          <span
            data-testid="budget-utilization-pct"
            className="text-xs font-mono-tabular font-semibold text-[#57534E] whitespace-nowrap"
          >
            %{summary.utilizationPercent} kullanım
          </span>

          {summary.perDay.length > 1 && (
            <button
              type="button"
              data-testid="budget-breakdown-toggle"
              aria-expanded={showBreakdown}
              onClick={() => setShowBreakdown((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#18181B] bg-[#FAF8F5] border border-[#E5E0D8] hover:border-[#1E4D3B]/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Günlük Dağılım
              {showBreakdown ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Expandable Per-Day Spending Comparison Strip */}
      {showBreakdown && summary.perDay.length > 1 && (
        <div
          data-testid="budget-per-day-breakdown"
          className="mt-3 pt-3 border-t border-[#EFECE6] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5"
        >
          {summary.perDay.map((day) => {
            const isSelected = activeDayFilter === day.dayNumber;
            const dayStatusColor =
              day.status === 'over'
                ? 'text-[#C2593F]'
                : day.status === 'near'
                  ? 'text-[#B45309]'
                  : 'text-[#1E4D3B]';
            return (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() =>
                  onSelectDayFilter?.(isSelected ? 'all' : day.dayNumber)
                }
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-[#1E4D3B]/[0.06] border-[#1E4D3B]/45 shadow-xs'
                    : 'bg-[#FAF8F5] border-[#EFECE6] hover:bg-white hover:border-[#D6CFC4]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#18181B] truncate">
                    {day.dayNumber}. Gün — {day.title}
                  </div>
                  <div className="text-[11px] text-[#78716C] font-mono-tabular">
                    {day.stopsCount} durak · {formatDurationShort(day.totalDurationMin)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className={`text-xs font-bold font-mono-tabular ${dayStatusColor}`}>
                    {formatTry(day.estimatedCostTry)}
                  </div>
                  <div className="text-[10px] text-[#78716C] font-mono-tabular">
                    / {formatTry(day.targetCostTry)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
});
