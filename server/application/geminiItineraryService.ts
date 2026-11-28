import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { validateTripParameters } from '../../src/domain/services/inputGuard.ts';
import { loadServerEnv } from '../config/env.ts';
import { HttpApiError } from '../domain/errors.ts';

function getGeminiClient(): { ai: GoogleGenAI; model: string } {
  const env = loadServerEnv();
  if (!env.geminiApiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return {
    ai: new GoogleGenAI({ apiKey: env.geminiApiKey }),
    model: env.geminiModel,
  };
}

/**
 * Only Gemini 3+ models accept `thinkingConfig.thinkingLevel`; Gemini 2.x rejects it with 400.
 */
export function buildThinkingConfig(
  model: string,
): { thinkingConfig?: { thinkingLevel: ThinkingLevel } } {
  return /^gemini-[3-9]/i.test(model.trim())
    ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
    : {};
}

const STOP_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    timeBlock: {
      type: Type.STRING,
      enum: ['SABAH', 'OGLE', 'AKSAM'],
    },
    placeName: { type: Type.STRING },
    neighborhood: { type: Type.STRING },
    category: {
      type: Type.STRING,
      enum: ['KAHVE', 'YEMEK', 'GEZI', 'MUZE', 'DOGA', 'ALISVERIS'],
    },
    estimatedDurationMin: { type: Type.INTEGER },
    shortTip: { type: Type.STRING },
    osmSearchQuery: {
      type: Type.STRING,
      description: 'Nominatim için temiz arama sorgusu: Resmi Mekan Adı, Şehir',
    },
  },
  required: [
    'timeBlock',
    'placeName',
    'neighborhood',
    'category',
    'estimatedDurationMin',
    'shortTip',
    'osmSearchQuery',
  ],
};

/**
 * Stateless itinerary organizer use-case (zero persistence, zero logging of user notes).
 */
export async function organizeItineraryOnServer(
  body: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const city = typeof body.city === 'string' ? body.city.trim().slice(0, 80) : '';
  const days = Math.min(7, Math.max(1, Math.round(Number(body.days) || 2)));
  const transportMode =
    typeof body.transportMode === 'string'
      ? body.transportMode.trim().slice(0, 60)
      : 'Araçsız / Yürüyüş';
  const pace =
    typeof body.pace === 'string' ? body.pace.trim().slice(0, 60) : 'Dengeli';
  const themes = Array.isArray(body.themes)
    ? body.themes
        .filter((t: unknown): t is string => typeof t === 'string')
        .map((t: string) => t.trim().slice(0, 50))
        .filter(Boolean)
        .slice(0, 12)
    : [];
  const messyNotes =
    typeof body.messyNotes === 'string' ? body.messyNotes.trim().slice(0, 4000) : '';
  const fillGaps = body.fillGaps !== false;
  const mode = body.mode === 'notes' ? 'notes' : 'constraints';

  // Layer 1: Deterministic anti-hallucination validation
  const guard = validateTripParameters({
    city,
    transportMode,
    pace,
    themes,
    mode,
    messyNotes,
  });

  if (!guard.valid) {
    throw new HttpApiError(
      422,
      guard.reason ||
        'Girilen rota parametreleri geçerli bir seyahat planı için uygun görünmüyor.',
      { code: 'INVALID_TRAVEL_INPUT', field: guard.field },
    );
  }

  const { ai, model } = getGeminiClient();
  const stopsPerDay = pace === 'Rahat' ? '3' : pace === 'Yoğun' ? '4-5' : '3-4';

  const prompt =
    mode === 'notes' && messyNotes
      ? [
          `Görev: Kullanıcının ${city} (Türkiye) için yapıştırdığı dağınık seyahat notlarını ${days} güne bölünmüş, yürüme/semt mantığına göre kümelenmiş düzenli bir rota haline getir.`,
          `Ulaşım: ${transportMode} | Tempo: ${pace} (günde yaklaşık ${stopsPerDay} durak)`,
          themes.length > 0 ? `Öncelikli temalar: ${themes.join(', ')}` : '',
          fillGaps
            ? 'Notlardaki tüm gerçek mekanları mutlaka koru; boş kalan zaman dilimlerini aynı semtteki gerçek, bilinen yerel mekanlarla dengeli şekilde tamamla.'
            : 'Yalnızca kullanıcının notlarındaki mekanları günlere ve semtlere mantıklı sırayla yerleştir; gereksiz yeni yer ekleme.',
          `Kullanıcı notları:\n"""\n${messyNotes}\n"""`,
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `Görev: ${city} (Türkiye) için ${days} günlük, semt bazlı yürünebilir ve gerçekçi bir seyahat rotası oluştur.`,
          `Ulaşım: ${transportMode} | Tempo: ${pace} (günde yaklaşık ${stopsPerDay} durak)`,
          `Temalar: ${themes.length > 0 ? themes.join(', ') : 'Şehir kültürü, yerel lezzetler, yürüyüş'}`,
          'Her gün coğrafi olarak birbirine yakın 1-2 semte odaklansın; gereksiz zikzak rota kurma.',
        ].join('\n');

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction:
        'Sen RotaKarton için çalışan titiz, sıfır-halüsinasyonlu bir Türkçe seyahat rota düzenleyicisisin. ÖNCE kullanıcının girdiği ulaşım, tempo, tema ve notları denetle: Eğer bu parametrelerden herhangi biri gerçekçi bir Türkiye şehir gezisiyle tamamen alakasız, saçma, anlamsız, kurgusal/imkansız veya alakasız bir konuysa (örn. fantastik ulaşım aracı, rastgele harf dizisi, seyahat dışı konu), KESİNLİKLE uydurma rota oluşturma; `isValidRequest: false`, `days: []` döndür ve `rejectionReason` alanına hangi parametrenin neden uygun olmadığını ve yerine ne yazılabileceğini nazik, net Türkçe ile yaz. Parametreler gerçekçi ve uygunsa `isValidRequest: true`, `rejectionReason: ""` döndür ve tüm metinleri doğal Türkçe ile yaz. ASLA enlem/boylam koordinatı üretme. ASLA hayali mekan adı yazma; yalnızca OpenStreetMap üzerinde gerçekten bulunan resmi veya bilinen mekan, meydan, park, müze, semt veya işletme adlarını kullan. Her durak için osmSearchQuery alanına "Resmi Mekan Adı, Şehir" formatını yaz. Kısa ipucu (shortTip) en fazla 1-2 cümle, pratik ve klişesiz olsun.',
      ...buildThinkingConfig(model),
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isValidRequest: {
            type: Type.BOOLEAN,
            description:
              'Parametreler gerçekçi bir Türkiye şehir gezisi için anlamlı ve uygunsa true; alakasız, anlamsız veya imkansızsa false.',
          },
          rejectionReason: {
            type: Type.STRING,
            description:
              'isValidRequest false ise kullanıcının hangi parametreyi nasıl düzeltmesi gerektiğini anlatan net Türkçe uyarı; true ise boş string.',
          },
          tripTitle: {
            type: Type.STRING,
            description:
              'Kısa, açıklayıcı Türkçe rota başlığı (örn: 3 Gün Eskişehir — Yürüyüş & Kahve)',
          },
          days: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                dayNumber: { type: Type.INTEGER },
                title: {
                  type: Type.STRING,
                  description: 'O günün semt/tema odağı (örn: Odunpazarı & Tarih)',
                },
                stops: {
                  type: Type.ARRAY,
                  items: STOP_SCHEMA,
                },
              },
              required: ['dayNumber', 'title', 'stops'],
            },
          },
        },
        required: ['isValidRequest', 'rejectionReason', 'tripTitle', 'days'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new HttpApiError(502, 'Model boş yanıt döndürdü. Lütfen tekrar deneyin.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    throw new HttpApiError(
      502,
      'Model yanıtı ayrıştırılamadı. Lütfen tekrar deneyin.',
    );
  }

  // Layer 2: Semantic anti-hallucination gate
  if (parsed.isValidRequest === false) {
    throw new HttpApiError(
      422,
      (typeof parsed.rejectionReason === 'string' &&
        parsed.rejectionReason.trim()) ||
        'Girdiğin parametreler gerçekçi bir şehir gezisiyle uyuşmuyor. Lütfen ulaşım, tempo, tema ve notlarını gözden geçirip tekrar dene.',
      { code: 'INVALID_TRAVEL_INPUT' },
    );
  }

  if (!Array.isArray(parsed.days)) {
    throw new HttpApiError(502, 'Geçersiz rota yanıtı alındı. Lütfen tekrar deneyin.');
  }

  return { model, result: parsed };
}

/**
 * Stateless single-stop swapper use-case.
 */
export async function swapStopOnServer(
  body: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const city = typeof body.city === 'string' ? body.city.trim().slice(0, 80) : '';
  const currentStop =
    body.currentStop && typeof body.currentStop === 'object'
      ? (body.currentStop as Record<string, unknown>)
      : {};
  const placeName =
    typeof currentStop.placeName === 'string'
      ? currentStop.placeName.trim().slice(0, 120)
      : '';
  const neighborhood =
    typeof currentStop.neighborhood === 'string'
      ? currentStop.neighborhood.trim().slice(0, 80)
      : city;
  const timeBlock =
    typeof currentStop.timeBlock === 'string' ? currentStop.timeBlock : 'OGLE';
  const category =
    typeof currentStop.category === 'string' ? currentStop.category : 'GEZI';

  const excludePlaces = Array.isArray(body.excludePlaces)
    ? body.excludePlaces
        .filter((p: unknown): p is string => typeof p === 'string')
        .map((p) => p.trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 40)
    : [];

  const transportMode =
    typeof body.transportMode === 'string'
      ? body.transportMode.trim().slice(0, 60)
      : 'Araçsız / Yürüyüş';

  if (!city || !placeName) {
    throw new HttpApiError(400, 'Değiştirilecek durak bilgisi eksik.');
  }

  const { ai, model } = getGeminiClient();

  const prompt = [
    `Şehir: ${city} | Ulaşım: ${transportMode}`,
    `Değiştirilecek mevcut durak: "${placeName}" (Semt: ${neighborhood || city}, Zaman: ${timeBlock}, Kategori: ${category})`,
    excludePlaces.length > 0
      ? `Rotada zaten bulunan ve ASLA tekrar önerilmeyecek mekanlar: ${excludePlaces.join(', ')}`
      : '',
    'Aynı semtte veya yürüme mesafesinde, benzer atmosferde ancak farklı ve OpenStreetMap üzerinde bulunabilecek GERÇEK bir alternatif durak öner.',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction:
        'Sen RotaKarton için tek durak alternatifi üreten bir Türkçe seyahat asistanısın. ASLA koordinat üretme, ASLA uydurma mekan adı verme. Yalnızca gerçek, bilinen ve OSM Nominatim ile aranabilecek tek bir durak döndür.',
      ...buildThinkingConfig(model),
      responseMimeType: 'application/json',
      responseSchema: STOP_SCHEMA,
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new HttpApiError(502, 'Alternatif durak üretilemedi.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new HttpApiError(502, 'Alternatif durak yanıtı ayrıştırılamadı.');
  }

  return { model, stop: parsed };
}
