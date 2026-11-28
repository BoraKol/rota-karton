import {
  normalizePackingTransport,
  PACKING_CATEGORY_ORDER,
  PRESET_ACTIVITIES,
  PRESET_SEASONS,
  PRESET_STOP_CATEGORIES,
  PRESET_TIME_BLOCKS,
  PRESET_TRANSPORTS,
  PRESET_WEATHERS,
  type ActivityType,
  type PackingCategory,
  type PackingConfig,
  type PackingItem,
  type PresetTransportMode,
  type Season,
  type StopCategory,
  type TimeBlock,
  type TripDay,
  type TripPlan,
  type TripStop,
  type TripTheme,
  type VerificationStatus,
  type WeatherCondition,
} from '../entities/trip';
import { isIsoDateString } from '../utils/dateUtils';
import { isRecord, safeNumber, safeString } from '../utils/textUtils';

const VALID_TIME_BLOCKS = new Set<TimeBlock>(PRESET_TIME_BLOCKS);
const VALID_CATEGORIES = new Set<StopCategory>(PRESET_STOP_CATEGORIES);
const VALID_VERIFICATION = new Set<VerificationStatus>([
  'verified',
  'unverified',
  'pending',
]);
const VALID_TRANSPORT = new Set<PresetTransportMode>(PRESET_TRANSPORTS);
const VALID_SEASON = new Set<Season>(PRESET_SEASONS);
const VALID_WEATHER = new Set<WeatherCondition>(PRESET_WEATHERS);
const VALID_ACTIVITIES = new Set<ActivityType>(PRESET_ACTIVITIES);
const VALID_PACKING_CATEGORIES = new Set<PackingCategory>(PACKING_CATEGORY_ORDER);

function parseStop(
  raw: unknown,
  city: string,
  dayNumber: number,
  index: number,
): TripStop | null {
  if (!isRecord(raw)) return null;
  const placeName = safeString(raw.placeName, '', 120);
  if (!placeName) return null;

  const timeBlock = VALID_TIME_BLOCKS.has(raw.timeBlock as TimeBlock)
    ? (raw.timeBlock as TimeBlock)
    : 'SABAH';
  const category = VALID_CATEGORIES.has(raw.category as StopCategory)
    ? (raw.category as StopCategory)
    : 'GEZI';
  const verificationStatus = VALID_VERIFICATION.has(
    raw.verificationStatus as VerificationStatus,
  )
    ? (raw.verificationStatus as VerificationStatus)
    : 'unverified';

  const lat =
    typeof raw.lat === 'number' && Number.isFinite(raw.lat) && raw.lat >= -90 && raw.lat <= 90
      ? raw.lat
      : undefined;
  const lng =
    typeof raw.lng === 'number' && Number.isFinite(raw.lng) && raw.lng >= -180 && raw.lng <= 180
      ? raw.lng
      : undefined;

  return {
    id: safeString(raw.id, `stop-${dayNumber}-${index + 1}`, 64),
    timeBlock,
    placeName,
    neighborhood: safeString(raw.neighborhood, city, 80),
    category,
    estimatedDurationMin: Math.round(safeNumber(raw.estimatedDurationMin, 60, 15, 480)),
    shortTip: safeString(raw.shortTip, '', 240),
    osmSearchQuery: safeString(raw.osmSearchQuery, `${placeName}, ${city}`, 160),
    verificationStatus: lat !== undefined && lng !== undefined ? verificationStatus : 'unverified',
    ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}),
    ...(typeof raw.osmDisplayName === 'string'
      ? { osmDisplayName: safeString(raw.osmDisplayName, '', 220) }
      : {}),
  };
}

function parsePackingItems(rawItems: unknown): PackingItem[] {
  if (!Array.isArray(rawItems)) return [];
  const items: PackingItem[] = [];
  const limit = Math.min(rawItems.length, 120);

  for (let i = 0; i < limit; i += 1) {
    const item = rawItems[i];
    if (!isRecord(item)) continue;
    const name = safeString(item.name, '', 120);
    if (!name) continue;
    const category = VALID_PACKING_CATEGORIES.has(item.category as PackingCategory)
      ? (item.category as PackingCategory)
      : 'Temel Hazırlık';

    items.push({
      id: safeString(item.id, `pack-${i + 1}`, 64),
      ...(typeof item.ruleKey === 'string'
        ? { ruleKey: safeString(item.ruleKey, '', 64) }
        : {}),
      name,
      category,
      quantity: Math.round(safeNumber(item.quantity, 1, 1, 99)),
      checked: Boolean(item.checked),
      ...(item.isCustom ? { isCustom: true } : {}),
      ...(typeof item.note === 'string'
        ? { note: safeString(item.note, '', 140) }
        : {}),
    });
  }

  return items;
}

/**
 * Runtime schema validator and sanitizer for untrusted TripPlan payloads
 * (URL hash fragments, localStorage, or cloud documents).
 */
export function validateTripPlan(raw: unknown): TripPlan | null {
  if (!isRecord(raw) || raw.version !== 1) return null;

  const city = safeString(raw.city, '', 80);
  const title = safeString(raw.title, '', 160);
  if (!city || !title) return null;

  if (!Array.isArray(raw.days) || raw.days.length === 0 || raw.days.length > 14) {
    return null;
  }

  const days: TripDay[] = [];
  for (let i = 0; i < raw.days.length; i += 1) {
    const dayRaw = raw.days[i];
    if (!isRecord(dayRaw) || !Array.isArray(dayRaw.stops)) return null;

    const stops: TripStop[] = [];
    for (let j = 0; j < dayRaw.stops.length; j += 1) {
      const stop = parseStop(dayRaw.stops[j], city, i + 1, j);
      if (!stop) return null;
      stops.push(stop);
    }

    days.push({
      dayNumber: i + 1,
      title: safeString(dayRaw.title, `${i + 1}. Gün`, 100),
      stops,
    });
  }

  const transportMode =
    safeString(raw.transportMode, 'Araçsız / Yürüyüş', 60) || 'Araçsız / Yürüyüş';
  const pace = safeString(raw.pace, 'Dengeli', 60) || 'Dengeli';
  const themes: TripTheme[] = Array.isArray(raw.themes)
    ? raw.themes
        .filter((t): t is string => typeof t === 'string')
        .map((t) => safeString(t, '', 50))
        .filter(Boolean)
        .slice(0, 12)
    : [];

  const startDate = isIsoDateString(raw.startDate) ? raw.startDate.trim() : undefined;
  const endDate = isIsoDateString(raw.endDate) ? raw.endDate.trim() : undefined;

  const rawPacking = isRecord(raw.packingConfig) ? raw.packingConfig : {};
  const fallbackPackingTransport = VALID_TRANSPORT.has(transportMode as PresetTransportMode)
    ? (transportMode as PresetTransportMode)
    : normalizePackingTransport(transportMode);

  const packingConfig: PackingConfig = {
    days: Math.round(safeNumber(rawPacking.days, days.length, 1, 14)),
    season: VALID_SEASON.has(rawPacking.season as Season)
      ? (rawPacking.season as Season)
      : 'İlkbahar',
    weatherConditions: Array.isArray(rawPacking.weatherConditions)
      ? rawPacking.weatherConditions.filter((w): w is WeatherCondition =>
          VALID_WEATHER.has(w as WeatherCondition),
        )
      : ['Güneşli'],
    transportMode: VALID_TRANSPORT.has(rawPacking.transportMode as PresetTransportMode)
      ? (rawPacking.transportMode as PresetTransportMode)
      : fallbackPackingTransport,
    activities: Array.isArray(rawPacking.activities)
      ? rawPacking.activities.filter((a): a is ActivityType =>
          VALID_ACTIVITIES.has(a as ActivityType),
        )
      : ['Şehir & Kahve'],
  };

  const dailyBudgetTry =
    typeof raw.dailyBudgetTry === 'number' && Number.isFinite(raw.dailyBudgetTry)
      ? Math.round(safeNumber(raw.dailyBudgetTry, 1500, 100, 50000))
      : undefined;

  return {
    version: 1,
    id: safeString(raw.id, `trip-${Date.now()}`, 64),
    title,
    city,
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
    daysCount: days.length,
    transportMode,
    pace,
    themes,
    createdAt: safeString(raw.createdAt, new Date().toISOString(), 40),
    ...(dailyBudgetTry !== undefined ? { dailyBudgetTry } : {}),
    days,
    packingConfig,
    packingItems: parsePackingItems(raw.packingItems),
  };
}
