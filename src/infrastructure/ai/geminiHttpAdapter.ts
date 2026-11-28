import {
  PRESET_STOP_CATEGORIES,
  PRESET_TIME_BLOCKS,
  type OrganizeTripInput,
  type StopCategory,
  type TimeBlock,
  type TripDay,
  type TripStop,
} from '../../domain/entities/trip';
import {
  InvalidTravelInputError,
  type IItineraryAiPort,
  type OrganizeTripResult,
  type SwapStopParams,
} from '../../domain/ports/itineraryAiPort';
import { scrubPii } from '../../domain/services/piiScrubber';
import { generateEntityId } from '../../domain/utils/textUtils';

interface RawAiStop {
  timeBlock?: string;
  placeName?: string;
  neighborhood?: string;
  category?: string;
  estimatedDurationMin?: number;
  shortTip?: string;
  osmSearchQuery?: string;
}

interface RawAiDay {
  dayNumber?: number;
  title?: string;
  stops?: RawAiStop[];
}

interface RawOrganizeResponse {
  code?: string;
  field?: string;
  result?: {
    tripTitle?: string;
    days?: RawAiDay[];
  };
  error?: string;
}

interface RawSwapResponse {
  stop?: RawAiStop;
  error?: string;
}

const VALID_TIME_BLOCKS: ReadonlySet<string> = new Set(PRESET_TIME_BLOCKS);
const VALID_CATEGORIES: ReadonlySet<string> = new Set(PRESET_STOP_CATEGORIES);

function normalizeStop(
  raw: RawAiStop,
  city: string,
  fallbackId: string,
): TripStop {
  const placeName = (raw.placeName ?? '').trim() || 'İsimsiz Durak';
  const timeBlock: TimeBlock = VALID_TIME_BLOCKS.has(raw.timeBlock ?? '')
    ? (raw.timeBlock as TimeBlock)
    : 'OGLE';
  const category: StopCategory = VALID_CATEGORIES.has(raw.category ?? '')
    ? (raw.category as StopCategory)
    : 'GEZI';
  const duration =
    typeof raw.estimatedDurationMin === 'number' &&
    Number.isFinite(raw.estimatedDurationMin)
      ? Math.min(360, Math.max(20, Math.round(raw.estimatedDurationMin)))
      : 60;

  return {
    id: fallbackId,
    timeBlock,
    placeName,
    neighborhood: (raw.neighborhood ?? '').trim() || city,
    category,
    estimatedDurationMin: duration,
    shortTip: (raw.shortTip ?? '').trim() || `${city} yürüyüş rotası durağı.`,
    osmSearchQuery:
      (raw.osmSearchQuery ?? '').trim() || `${placeName}, ${city}`,
    verificationStatus: 'pending',
  };
}

/**
 * HTTP adapter communicating with RotaKarton's stateless serverless API (/api/gemini/*).
 * Runs mandatory client-side PII scrubbing before any user text leaves the browser.
 */
export class GeminiHttpAdapter implements IItineraryAiPort {
  public async organizeTrip(
    input: OrganizeTripInput,
    signal?: AbortSignal,
  ): Promise<OrganizeTripResult> {
    const piiReport = scrubPii(input.messyNotes ?? '');
    const sanitizedCity = scrubPii(input.city).sanitizedText.trim();

    const response = await fetch('/api/gemini/organize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        mode: input.mode,
        city: sanitizedCity,
        days: input.days,
        transportMode: input.transportMode,
        pace: input.pace,
        themes: input.themes,
        messyNotes: piiReport.sanitizedText,
        fillGaps: input.fillGaps ?? true,
      }),
    });

    const payload = (await response
      .json()
      .catch(() => ({}))) as RawOrganizeResponse;

    if (response.status === 422 || payload.code === 'INVALID_TRAVEL_INPUT') {
      throw new InvalidTravelInputError(
        payload.error ||
          'Girilen parametreler geçerli bir şehir gezisiyle uyuşmuyor. Lütfen alanları kontrol et.',
        payload.field,
      );
    }

    if (!response.ok || !payload.result || !Array.isArray(payload.result.days)) {
      throw new Error(
        payload.error || 'Rota düzenlenirken beklenmeyen bir hata oluştu.',
      );
    }

    const timestamp = Date.now();
    const days: TripDay[] = payload.result.days.map((d, dayIdx) => {
      const rawStops = Array.isArray(d.stops) ? d.stops : [];
      return {
        dayNumber: dayIdx + 1,
        title: (d.title ?? '').trim() || `${dayIdx + 1}. Gün`,
        stops: rawStops.map((s, stopIdx) =>
          normalizeStop(
            s,
            sanitizedCity,
            `stop-${timestamp}-${dayIdx + 1}-${stopIdx + 1}`,
          ),
        ),
      };
    });

    if (days.length === 0) {
      throw new Error(
        'Oluşturulan rota boş döndü. Lütfen farklı kriterlerle deneyin.',
      );
    }

    return {
      tripTitle:
        (payload.result.tripTitle ?? '').trim() ||
        `${days.length} Gün ${sanitizedCity} Rotası`,
      days,
      piiReport,
    };
  }

  public async swapSingleStop(params: SwapStopParams): Promise<TripStop> {
    const response = await fetch('/api/gemini/swap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: params.signal,
      body: JSON.stringify({
        city: params.city,
        currentStop: {
          placeName: params.currentStop.placeName,
          neighborhood: params.currentStop.neighborhood,
          timeBlock: params.currentStop.timeBlock,
          category: params.currentStop.category,
        },
        excludePlaces: params.excludePlaces,
        transportMode: params.transportMode,
      }),
    });

    const payload = (await response
      .json()
      .catch(() => ({}))) as RawSwapResponse;

    if (!response.ok || !payload.stop) {
      throw new Error(
        payload.error ||
          'Alternatif durak önerisi alınamadı. Lütfen tekrar deneyin.',
      );
    }

    return normalizeStop(
      payload.stop,
      params.city,
      generateEntityId('stop-swap'),
    );
  }
}
