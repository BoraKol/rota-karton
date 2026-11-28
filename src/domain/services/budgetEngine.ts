import type { StopCategory, TripDay, TripStop } from '../entities/trip';
import { formatDurationShort } from '../utils/dateUtils';

export { formatDurationShort };

export const DEFAULT_DAILY_BUDGET_TRY = 1500;
export const MIN_DAILY_BUDGET_TRY = 100;
export const MAX_DAILY_BUDGET_TRY = 50000;

/**
 * Estimated hourly spending rate (TRY / hour) per stop category,
 * paired with each stop's `estimatedDurationMin` as a deterministic cost proxy.
 */
export const CATEGORY_HOURLY_RATE_TRY: Readonly<Record<StopCategory, number>> = {
  DOGA: 90,
  GEZI: 140,
  MUZE: 220,
  KAHVE: 260,
  YEMEK: 380,
  ALISVERIS: 420,
};

export type BudgetStatus = 'under' | 'near' | 'over';

export interface DayBudgetBreakdown {
  dayNumber: number;
  title: string;
  stopsCount: number;
  totalDurationMin: number;
  estimatedCostTry: number;
  targetCostTry: number;
  remainingTry: number;
  status: BudgetStatus;
}

export interface TripBudgetSummary {
  scopeLabel: string;
  scopedDaysCount: number;
  dailyBudgetTry: number;
  targetTotalTry: number;
  estimatedTotalTry: number;
  remainingTry: number;
  utilizationPercent: number;
  totalDurationMin: number;
  status: BudgetStatus;
  perDay: DayBudgetBreakdown[];
}

export function sanitizeDailyBudget(raw: number): number {
  if (!Number.isFinite(raw)) return DEFAULT_DAILY_BUDGET_TRY;
  return Math.min(
    MAX_DAILY_BUDGET_TRY,
    Math.max(MIN_DAILY_BUDGET_TRY, Math.round(raw)),
  );
}

export function estimateStopCostTry(stop: TripStop): number {
  const durationMin = Math.max(0, Number(stop.estimatedDurationMin) || 0);
  if (durationMin === 0) return 0;
  const hourlyRate = CATEGORY_HOURLY_RATE_TRY[stop.category] ?? 180;
  const raw = (durationMin / 60) * hourlyRate;
  return Math.max(20, Math.round(raw / 10) * 10);
}

function resolveBudgetStatus(estimated: number, target: number): BudgetStatus {
  if (target <= 0) return estimated > 0 ? 'over' : 'under';
  const ratio = estimated / target;
  if (ratio > 1) return 'over';
  if (ratio >= 0.85) return 'near';
  return 'under';
}

export function computeTripBudgetSummary(
  days: readonly TripDay[],
  dailyBudgetInput: number,
  activeDayFilter: number | 'all' = 'all',
): TripBudgetSummary {
  const dailyBudgetTry = Math.max(0, Math.round(Number(dailyBudgetInput) || 0));

  const perDay: DayBudgetBreakdown[] = days.map((day) => {
    let totalDurationMin = 0;
    let estimatedCostTry = 0;
    for (const stop of day.stops) {
      totalDurationMin += Number(stop.estimatedDurationMin) || 0;
      estimatedCostTry += estimateStopCostTry(stop);
    }
    const targetCostTry = dailyBudgetTry;
    return {
      dayNumber: day.dayNumber,
      title: day.title,
      stopsCount: day.stops.length,
      totalDurationMin,
      estimatedCostTry,
      targetCostTry,
      remainingTry: targetCostTry - estimatedCostTry,
      status: resolveBudgetStatus(estimatedCostTry, targetCostTry),
    };
  });

  const scoped =
    activeDayFilter === 'all'
      ? perDay
      : perDay.filter((d) => d.dayNumber === activeDayFilter);

  const scopedDaysCount = scoped.length;
  const scopeLabel =
    activeDayFilter === 'all'
      ? `Tüm Rota (${scopedDaysCount} Gün)`
      : `${activeDayFilter}. Gün`;

  const targetTotalTry = scopedDaysCount * dailyBudgetTry;
  let estimatedTotalTry = 0;
  let totalDurationMin = 0;
  for (const d of scoped) {
    estimatedTotalTry += d.estimatedCostTry;
    totalDurationMin += d.totalDurationMin;
  }

  const remainingTry = targetTotalTry - estimatedTotalTry;
  const utilizationPercent =
    targetTotalTry > 0
      ? Math.round((estimatedTotalTry / targetTotalTry) * 100)
      : estimatedTotalTry > 0
        ? 100
        : 0;

  return {
    scopeLabel,
    scopedDaysCount,
    dailyBudgetTry,
    targetTotalTry,
    estimatedTotalTry,
    remainingTry,
    utilizationPercent,
    totalDurationMin,
    status: resolveBudgetStatus(estimatedTotalTry, targetTotalTry),
    perDay,
  };
}

export function formatTry(amount: number): string {
  return `${Math.round(amount).toLocaleString('tr-TR')} ₺`;
}
