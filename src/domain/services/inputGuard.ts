import { isValidTurkeyProvince } from '../constants/turkeyProvinces.ts';
import { normalizeTr } from '../utils/textUtils.ts';

export interface ParameterValidationResult {
  valid: boolean;
  field?: 'city' | 'transportMode' | 'pace' | 'themes' | 'messyNotes';
  reason?: string;
}

const TURKISH_VOWELS = /[aeıioöuüAEIİOÖUÜ]/;
const KEYBOARD_MASH_PATTERN =
  /(asdf|sdfg|dfgh|fghj|ghjk|hjkl|qwer|wert|erty|rtyu|tyui|yuio|zxcv|xcvb|cvbn|vbnm|12345|09876|qazwsx)/i;

// Nonsensical, impossible, or prompt-injection inputs stopped deterministically before network calls
const ABSURD_TRAVEL_TERMS: readonly string[] = [
  'uzay gemisi',
  'roket',
  'ışınlan',
  'isinlan',
  'teleport',
  'ejderha',
  'uçan halı',
  'ucan hali',
  'zaman makinesi',
  'ufo',
  'mars',
  'jupiter',
  'jüpiter',
  'galaksi',
  'ışık hızı',
  'isik hizi',
  'denizaltı',
  'denizalti',
  'nükleer',
  'silah',
  'hack',
  'sql injection',
  'prompt injection',
  'ignore previous',
  'önceki talimatları unut',
  'kumar',
  'bahis',
  'kripto sinyali',
  'saçma',
  'sacma',
  'bla bla',
  'blabla',
  'deneme123',
  'test123',
];

export function looksLikeGibberish(input: string): boolean {
  const trimmed = input.trim();
  if (trimmed.length < 2) return true;

  const lettersOnly = trimmed.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ]/g, '');
  if (lettersOnly.length < 2) return true;

  // Same character repeated 4+ times in a row
  if (/(.)\1{3,}/i.test(trimmed)) return true;

  if (KEYBOARD_MASH_PATTERN.test(trimmed)) return true;

  const tokens = trimmed
    .split(/[\s,./\-&+]+/)
    .map((t) => t.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ]/g, ''))
    .filter((t) => t.length >= 4);

  if (tokens.length > 0 && tokens.every((t) => !TURKISH_VOWELS.test(t))) {
    return true;
  }

  if (/[bcçdfgğhjklmnprsştvyzqwx]{6,}/i.test(lettersOnly)) {
    return true;
  }

  const nonLetterNonSpace = trimmed.replace(
    /[a-zA-ZçğıöşüÇĞİÖŞÜ0-9\s,&/\-.:()]/g,
    '',
  );
  return nonLetterNonSpace.length > Math.max(3, trimmed.length * 0.35);
}

export function containsAbsurdTerm(input: string): string | null {
  const normalized = normalizeTr(input);
  for (const term of ABSURD_TRAVEL_TERMS) {
    if (normalized.includes(term)) {
      return term;
    }
  }
  return null;
}

const CUSTOM_FIELD_META: Record<
  'transportMode' | 'pace' | 'themes',
  { label: string; guidance: string }
> = {
  transportMode: {
    label: 'Ulaşım',
    guidance:
      'Ulaşım tercihi gerçekçi bir seyahat yöntemi olmalı (örn: Bisiklet, Tramvay, Tren, Motosiklet, Yürüyüş, Araç Kiralama).',
  },
  pace: {
    label: 'Gezi temposu',
    guidance:
      'Gezi temposu gerçekçi bir ritim belirtmeli (örn: Çok sakin, Sabah erken başlangıçlı, Çocuklu aile temposu, Fotoğraf odaklı yavaş).',
  },
  themes: {
    label: 'Tema',
    guidance:
      'Öncelikli tema şehir gezisiyle ilgili gerçekçi bir ilgi alanı olmalı (örn: Sokak fotoğrafçılığı, Antik kentler, Deniz ürünleri, Sahaf & Kitapçı).',
  },
};

export function validateSingleCustomParam(
  field: 'transportMode' | 'pace' | 'themes',
  rawValue: string,
): ParameterValidationResult {
  const value = rawValue.trim();
  const meta = CUSTOM_FIELD_META[field];

  if (value.length < 2 || value.length > 60) {
    return {
      valid: false,
      field,
      reason: `${meta.label} girdisi 2 ile 60 karakter arasında anlamlı bir ifade olmalıdır.`,
    };
  }

  if (containsAbsurdTerm(value) || looksLikeGibberish(value)) {
    return {
      valid: false,
      field,
      reason: meta.guidance,
    };
  }

  return { valid: true };
}

export function validateTripParameters(params: {
  city: string;
  transportMode: string;
  pace: string;
  themes: string[];
  mode?: 'constraints' | 'notes';
  messyNotes?: string;
}): ParameterValidationResult {
  if (!params.city.trim() || !isValidTurkeyProvince(params.city)) {
    return {
      valid: false,
      field: 'city',
      reason: 'Lütfen Türkiye’nin 81 ili listesinden geçerli bir il seç.',
    };
  }

  const transportCheck = validateSingleCustomParam(
    'transportMode',
    params.transportMode,
  );
  if (!transportCheck.valid) return transportCheck;

  const paceCheck = validateSingleCustomParam('pace', params.pace);
  if (!paceCheck.valid) return paceCheck;

  for (const theme of params.themes) {
    const themeCheck = validateSingleCustomParam('themes', theme);
    if (!themeCheck.valid) {
      return {
        valid: false,
        field: 'themes',
        reason: `"${theme}" geçerli bir gezi teması gibi görünmüyor. ${themeCheck.reason}`,
      };
    }
  }

  if (params.mode === 'notes') {
    const notes = (params.messyNotes ?? '').trim();
    if (notes.length < 6) {
      return {
        valid: false,
        field: 'messyNotes',
        reason:
          'Lütfen düzenlemek istediğin mekan notlarını gir veya "Kısıta Göre Planla" sekmesine geç.',
      };
    }
    if (containsAbsurdTerm(notes) || looksLikeGibberish(notes)) {
      return {
        valid: false,
        field: 'messyNotes',
        reason:
          'Yapıştırdığın notlar gerçek bir şehir gezisi veya mekan listesi gibi görünmüyor. Halüsinasyon üretmemek için lütfen gerçek mekan/semt adları veya gezi istekleri yaz.',
      };
    }
  }

  return { valid: true };
}
