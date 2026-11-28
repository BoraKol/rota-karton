import type { Season } from '../entities/trip';

/**
 * Cached Intl.DateTimeFormat singletons & pure date/duration helpers (DRY + zero GC churn).
 */
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const shortDateFormatter = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const longDateFormatter = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const shortDateTimeFormatter = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const weekdayShortFormatter = new Intl.DateTimeFormat('tr-TR', {
  weekday: 'short',
});

export function isIsoDateString(value: unknown): value is string {
  return typeof value === 'string' && ISO_DATE_REGEX.test(value.trim());
}

function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayIsoDate(): string {
  return formatLocalIsoDate(new Date());
}

export function computeIsoEndDate(startDate: string, daysCount: number): string {
  const parsed = ISO_DATE_REGEX.test(startDate)
    ? new Date(`${startDate}T12:00:00`)
    : new Date();
  const base = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const safeDays = Math.max(1, Math.min(14, Math.round(daysCount) || 1));
  base.setDate(base.getDate() + (safeDays - 1));
  return formatLocalIsoDate(base);
}

/**
 * Infers the Northern Hemisphere / Turkey travel season from a YYYY-MM-DD date string.
 */
export function inferSeasonFromIsoDate(isoDate?: string): Season {
  const candidate =
    isoDate && ISO_DATE_REGEX.test(isoDate)
      ? new Date(`${isoDate}T12:00:00`)
      : new Date();
  const date = Number.isNaN(candidate.getTime()) ? new Date() : candidate;
  const month = date.getMonth() + 1; // 1–12
  if (month === 12 || month <= 2) return 'Kış';
  if (month <= 5) return 'İlkbahar';
  if (month <= 8) return 'Yaz';
  return 'Sonbahar';
}

export function formatTripDateRangeTr(
  start?: string,
  end?: string,
  emptyFallback: string | null = null,
): string | null {
  if (!start) return emptyFallback;
  try {
    const startFormatted = shortDateFormatter.format(new Date(`${start}T12:00:00`));
    if (!end || end === start) return startFormatted;
    const endFormatted = shortDateFormatter.format(new Date(`${end}T12:00:00`));
    return `${startFormatted} – ${endFormatted}`;
  } catch {
    return end ? `${start} – ${end}` : start;
  }
}

export function formatDateLongTr(isoString: string): string {
  try {
    return longDateFormatter.format(new Date(isoString));
  } catch {
    return longDateFormatter.format(new Date());
  }
}

export function formatUpdatedTimestampTr(isoString: string): string {
  try {
    return shortDateTimeFormatter.format(new Date(isoString));
  } catch {
    return '';
  }
}

export function formatForecastDayLabelTr(dateIso: string, index: number): string {
  if (index === 0) return 'Bugün';
  if (index === 1) return 'Yarın';
  try {
    return weekdayShortFormatter.format(new Date(`${dateIso}T12:00:00`));
  } catch {
    return `${index + 1}. Gün`;
  }
}

export function formatDurationShort(totalMin: number): string {
  const safeMin = Math.max(0, Math.round(totalMin));
  const hours = Math.floor(safeMin / 60);
  const mins = safeMin % 60;
  if (hours === 0) return `${mins} dk`;
  if (mins === 0) return `${hours} sa`;
  return `${hours} sa ${mins} dk`;
}
