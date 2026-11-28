import type { StopCategory, TripDay } from '../entities/trip';

export const CATEGORY_LABELS: Readonly<Record<StopCategory, string>> = {
  KAHVE: 'Kahve',
  YEMEK: 'Yemek',
  GEZI: 'Gezi',
  MUZE: 'Müze',
  DOGA: 'Doğa',
  ALISVERIS: 'Alışveriş',
};

export const CATEGORY_CHART_COLORS: Readonly<Record<StopCategory, string>> = {
  GEZI: '#1E4D3B',
  YEMEK: '#C2593F',
  KAHVE: '#B45309',
  MUZE: '#2563EB',
  DOGA: '#0F766E',
  ALISVERIS: '#9F1239',
};

export interface CategoryDistributionItem {
  category: StopCategory;
  label: string;
  count: number;
  percentage: number;
  totalDurationMin: number;
  color: string;
}

export interface CategoryDistributionResult {
  scopeLabel: string;
  totalStops: number;
  items: CategoryDistributionItem[];
}

export function computeCategoryDistribution(
  days: readonly TripDay[],
  activeDayFilter: number | 'all',
): CategoryDistributionResult {
  const scopeLabel =
    activeDayFilter === 'all' ? 'Tüm Günler' : `${activeDayFilter}. Gün`;

  const scopedDays =
    activeDayFilter === 'all'
      ? days
      : days.filter((day) => day.dayNumber === activeDayFilter);

  const counts = new Map<
    StopCategory,
    { count: number; totalDurationMin: number }
  >();

  let totalStops = 0;
  for (const day of scopedDays) {
    for (const stop of day.stops) {
      totalStops += 1;
      const prev = counts.get(stop.category);
      if (prev) {
        prev.count += 1;
        prev.totalDurationMin += stop.estimatedDurationMin || 0;
      } else {
        counts.set(stop.category, {
          count: 1,
          totalDurationMin: stop.estimatedDurationMin || 0,
        });
      }
    }
  }

  if (totalStops === 0) {
    return { scopeLabel, totalStops: 0, items: [] };
  }

  const items: CategoryDistributionItem[] = Array.from(counts.entries())
    .map(([category, stats]) => ({
      category,
      label: CATEGORY_LABELS[category] ?? category,
      count: stats.count,
      percentage: Math.round((stats.count / totalStops) * 100),
      totalDurationMin: stats.totalDurationMin,
      color: CATEGORY_CHART_COLORS[category] ?? '#57534E',
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if (b.totalDurationMin !== a.totalDurationMin) {
        return b.totalDurationMin - a.totalDurationMin;
      }
      return a.label.localeCompare(b.label, 'tr-TR');
    });

  return { scopeLabel, totalStops, items };
}
