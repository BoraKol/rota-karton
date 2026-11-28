import type { StopCategory, TimeBlock } from '../../domain/entities/trip';
import type { WeatherVisualKind } from '../../domain/ports/weatherPort';
import {
  CATEGORY_CHART_COLORS,
  CATEGORY_LABELS,
} from '../../domain/services/categoryDistribution';

export { CATEGORY_CHART_COLORS, CATEGORY_LABELS };

export function getWeatherBackdropClass(kind: WeatherVisualKind): string {
  switch (kind) {
    case 'clear-day':
      return 'bg-[#FEF6E4] border-[#F3DFB4]';
    case 'clear-night':
    case 'partly-night':
      return 'bg-[#EEF2F8] border-[#D7DFEE]';
    case 'partly-day':
      return 'bg-[#FAF5EB] border-[#EAE0CC]';
    case 'cloudy':
      return 'bg-[#F3F2EF] border-[#E2DFD8]';
    case 'fog':
      return 'bg-[#F2F1EE] border-[#DFDDD7]';
    case 'drizzle':
    case 'rain':
      return 'bg-[#EFF5FC] border-[#D5E4F7]';
    case 'snow':
      return 'bg-[#EDF7F6] border-[#CCE6E3]';
    case 'storm':
      return 'bg-[#FBF1EE] border-[#EED5CE]';
  }
}

export const DAY_COLORS: readonly string[] = [
  '#1E4D3B', // 1. Gün: Forest
  '#C2593F', // 2. Gün: Terracotta
  '#2563EB', // 3. Gün: Cobalt
  '#B45309', // 4. Gün: Ochre
  '#0F766E', // 5. Gün: Teal
  '#475569', // 6. Gün: Slate
  '#9F1239', // 7. Gün: Burgundy
] as const;

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export function getDayColor(dayNumber: number): string {
  const index = Math.max(0, dayNumber - 1) % DAY_COLORS.length;
  const candidate = DAY_COLORS[index];
  return HEX_COLOR_PATTERN.test(candidate) ? candidate : '#1E4D3B';
}

export const TIME_BLOCK_LABELS: Readonly<Record<TimeBlock, string>> = {
  SABAH: 'Sabah',
  OGLE: 'Öğle',
  AKSAM: 'Akşam',
};

export function getCategoryLabel(category: StopCategory): string {
  return CATEGORY_LABELS[category] ?? category;
}
