export type TimeBlock = 'SABAH' | 'OGLE' | 'AKSAM';

export type StopCategory =
  | 'KAHVE'
  | 'YEMEK'
  | 'GEZI'
  | 'MUZE'
  | 'DOGA'
  | 'ALISVERIS';

export type VerificationStatus = 'verified' | 'unverified' | 'pending';

export type PresetTransportMode =
  | 'Araçsız / Yürüyüş'
  | 'Toplu Taşıma'
  | 'Tren / Otobüs'
  | 'Uçak'
  | 'Özel Araç';

export type TransportMode = PresetTransportMode | (string & {});

export type PresetTripPace = 'Rahat' | 'Dengeli' | 'Yoğun';
export type TripPace = PresetTripPace | (string & {});

export type Season = 'İlkbahar' | 'Yaz' | 'Sonbahar' | 'Kış';

export type WeatherCondition =
  | 'Güneşli'
  | 'Yağmurlu'
  | 'Serin/Rüzgarlı'
  | 'Soğuk/Karlı';

export type ActivityType =
  | 'Şehir & Kahve'
  | 'Uzun Yürüyüş'
  | 'Deniz / Plaj'
  | 'Doğa / Trekking'
  | 'Şık Akşam';

export type PresetTripTheme =
  | 'Kahve & Kafe'
  | 'Tarih & Müze'
  | 'Yürüyüş'
  | 'Yerel Lezzetler'
  | 'Doğa/Park';

export type TripTheme = PresetTripTheme | (string & {});

export type PackingCategory =
  | 'Giyim'
  | 'Hava Durumu & Ekipman'
  | 'Teknoloji & Şarj'
  | 'Kişisel Bakım'
  | 'Temel Hazırlık';

export type WorkspaceView = 'route' | 'packing' | 'card';

export const PRESET_TIME_BLOCKS: readonly TimeBlock[] = [
  'SABAH',
  'OGLE',
  'AKSAM',
] as const;

export const PRESET_STOP_CATEGORIES: readonly StopCategory[] = [
  'KAHVE',
  'YEMEK',
  'GEZI',
  'MUZE',
  'DOGA',
  'ALISVERIS',
] as const;

export const PRESET_TRANSPORTS: readonly PresetTransportMode[] = [
  'Araçsız / Yürüyüş',
  'Toplu Taşıma',
  'Özel Araç',
  'Tren / Otobüs',
  'Uçak',
] as const;

export const PACKING_TRANSPORTS: readonly PresetTransportMode[] = [
  'Araçsız / Yürüyüş',
  'Tren / Otobüs',
  'Uçak',
  'Özel Araç',
] as const;

export const PRESET_PACES: readonly PresetTripPace[] = [
  'Rahat',
  'Dengeli',
  'Yoğun',
] as const;

export const PRESET_THEMES: readonly PresetTripTheme[] = [
  'Kahve & Kafe',
  'Tarih & Müze',
  'Yürüyüş',
  'Yerel Lezzetler',
  'Doğa/Park',
] as const;

export const PRESET_SEASONS: readonly Season[] = [
  'İlkbahar',
  'Yaz',
  'Sonbahar',
  'Kış',
] as const;

export const PRESET_WEATHERS: readonly WeatherCondition[] = [
  'Güneşli',
  'Yağmurlu',
  'Serin/Rüzgarlı',
  'Soğuk/Karlı',
] as const;

export const PRESET_ACTIVITIES: readonly ActivityType[] = [
  'Şehir & Kahve',
  'Uzun Yürüyüş',
  'Deniz / Plaj',
  'Doğa / Trekking',
  'Şık Akşam',
] as const;

export const PACKING_CATEGORY_ORDER: readonly PackingCategory[] = [
  'Giyim',
  'Hava Durumu & Ekipman',
  'Teknoloji & Şarj',
  'Kişisel Bakım',
  'Temel Hazırlık',
] as const;

export interface TripStop {
  id: string;
  timeBlock: TimeBlock;
  placeName: string;
  neighborhood: string;
  category: StopCategory;
  estimatedDurationMin: number;
  shortTip: string;
  osmSearchQuery: string;
  verificationStatus: VerificationStatus;
  lat?: number;
  lng?: number;
  osmDisplayName?: string;
}

export type StopDraft = Pick<
  TripStop,
  | 'placeName'
  | 'neighborhood'
  | 'timeBlock'
  | 'category'
  | 'estimatedDurationMin'
  | 'shortTip'
>;

export interface TripDay {
  dayNumber: number;
  title: string;
  stops: TripStop[];
}

export interface PackingConfig {
  days: number;
  season: Season;
  weatherConditions: WeatherCondition[];
  transportMode: PresetTransportMode;
  activities: ActivityType[];
}

export interface PackingItem {
  id: string;
  ruleKey?: string;
  name: string;
  category: PackingCategory;
  quantity: number;
  checked: boolean;
  isCustom?: boolean;
  note?: string;
}

export interface TripPlan {
  version: 1;
  id: string;
  title: string;
  city: string;
  startDate?: string;
  endDate?: string;
  daysCount: number;
  transportMode: TransportMode;
  pace: TripPace;
  themes: TripTheme[];
  createdAt: string;
  dailyBudgetTry?: number;
  days: TripDay[];
  packingConfig: PackingConfig;
  packingItems: PackingItem[];
}

export interface OrganizeTripInput {
  mode: 'constraints' | 'notes';
  city: string;
  startDate: string;
  days: number;
  transportMode: TransportMode;
  pace: TripPace;
  themes: TripTheme[];
  season: Season;
  weatherConditions: WeatherCondition[];
  messyNotes?: string;
  fillGaps?: boolean;
}

export interface ManualTripInput {
  city: string;
  startDate: string;
  days: number;
  transportMode: TransportMode;
  pace: TripPace;
  themes: TripTheme[];
  season: Season;
  weatherConditions: WeatherCondition[];
}

export interface SavedTripRecord {
  id: string;
  ownerId: string;
  trip: TripPlan;
  savedAtIso: string;
  updatedAtIso: string;
}

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
  provider: 'google' | 'password';
}

export function normalizePackingTransport(raw: string): PresetTransportMode {
  const lower = raw.trim().toLocaleLowerCase('tr-TR');
  if (lower.includes('uçak') || lower.includes('ucak') || lower.includes('havaliman')) {
    return 'Uçak';
  }
  if (
    lower.includes('tren') ||
    lower.includes('otobüs') ||
    lower.includes('otobus') ||
    lower.includes('yht')
  ) {
    return 'Tren / Otobüs';
  }
  if (
    lower.includes('özel araç') ||
    lower.includes('ozel arac') ||
    lower.includes('araba') ||
    lower.includes('otomobil') ||
    lower.includes('kiralık araç') ||
    lower.includes('motor') ||
    lower.includes('karavan')
  ) {
    return 'Özel Araç';
  }
  if (
    lower.includes('toplu') ||
    lower.includes('metro') ||
    lower.includes('tramvay') ||
    lower.includes('vapur') ||
    lower.includes('dolmuş')
  ) {
    return 'Toplu Taşıma';
  }
  return 'Araçsız / Yürüyüş';
}

export function deriveActivitiesFromTrip(
  transportMode: string,
  themes: readonly string[],
): ActivityType[] {
  const set = new Set<ActivityType>(['Şehir & Kahve']);
  const joined = `${transportMode} ${themes.join(' ')}`.toLocaleLowerCase('tr-TR');
  if (joined.includes('yürüyüş') || joined.includes('yuruyus') || joined.includes('araçsız')) {
    set.add('Uzun Yürüyüş');
  }
  if (
    joined.includes('doğa') ||
    joined.includes('doga') ||
    joined.includes('park') ||
    joined.includes('trekking')
  ) {
    set.add('Doğa / Trekking');
  }
  if (joined.includes('deniz') || joined.includes('plaj') || joined.includes('koy')) {
    set.add('Deniz / Plaj');
  }
  return Array.from(set);
}
