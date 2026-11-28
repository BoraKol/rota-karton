export type PiiCategory =
  | 'TC_KIMLIK'
  | 'TELEFON'
  | 'EPOSTA'
  | 'IBAN_KART'
  | 'PNR_REZERVASYON';

export interface PiiScrubResult {
  sanitizedText: string;
  redactionCount: number;
  detectedTypes: PiiCategory[];
}

export const PII_LABELS: Record<PiiCategory, string> = {
  TC_KIMLIK: 'TC Kimlik No',
  TELEFON: 'Telefon Numarası',
  EPOSTA: 'E-posta Adresi',
  IBAN_KART: 'IBAN / Kart Numarası',
  PNR_REZERVASYON: 'PNR / Rezervasyon Kodu',
};

const REDACTED = '[GİZLENDİ]';

interface PiiRule {
  readonly pattern: RegExp;
  readonly category: PiiCategory;
}

const PII_RULES: readonly PiiRule[] = [
  // 1. Email addresses
  { pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, category: 'EPOSTA' },
  // 2. Turkish & international IBAN
  { pattern: /\bTR\s?\d{2}(?:[\s-]?\d{4}){5}[\s-]?\d{2}\b/gi, category: 'IBAN_KART' },
  { pattern: /\b[A-Z]{2}\d{2}(?:[\s-]?[A-Z0-9]{4}){3,7}\b/g, category: 'IBAN_KART' },
  // 3. Payment card numbers (13-19 digits, optionally grouped)
  { pattern: /\b(?:\d{4}[\s-]?){3}\d{1,7}\b/g, category: 'IBAN_KART' },
  // 4. Contextual PNR / Booking / Reservation codes
  {
    pattern:
      /\b(?:PNR|rezervasyon(?:\s*(?:kodu|no|numarası))?|bilet(?:\s*(?:kodu|no))?|onay\s*kodu|booking(?:\s*(?:ref|code|id))?|voucher(?:\s*no)?)\s*[:#=-]?\s*[A-Z0-9-]{5,14}\b/gi,
    category: 'PNR_REZERVASYON',
  },
  // 5. Turkish mobile & landline phone numbers
  {
    pattern: /(?:\+90|0090|0)\s*\(?[2-5]\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}\b/g,
    category: 'TELEFON',
  },
  {
    pattern: /(?<![0-9])5\d{2}[\s.-]\d{3}[\s.-]?\d{2}[\s.-]?\d{2}\b/g,
    category: 'TELEFON',
  },
  // 6. Turkish National ID (TC Kimlik No: 11 digits starting with 1-9)
  { pattern: /(?<![0-9])[1-9]\d{10}(?![0-9])/g, category: 'TC_KIMLIK' },
  // 7. Standalone uppercase 6-char PNR-like alphanumeric codes (both A-Z and 0-9)
  {
    pattern:
      /(?<![A-Za-z0-9])(?=[A-Z0-9]{6}(?![A-Za-z0-9]))(?=[A-Z0-9]*[A-Z])(?=[A-Z0-9]*\d)[A-Z0-9]{6}(?![A-Za-z0-9])/g,
    category: 'PNR_REZERVASYON',
  },
];

/**
 * Deterministically scans and redacts accidental sensitive data locally
 * before any user notes are sent over the network.
 */
export function scrubPii(input: string): PiiScrubResult {
  if (!input) {
    return { sanitizedText: '', redactionCount: 0, detectedTypes: [] };
  }

  let text = input;
  let redactionCount = 0;
  const detected = new Set<PiiCategory>();

  for (const rule of PII_RULES) {
    text = text.replace(rule.pattern, (match) => {
      if (match.includes(REDACTED)) {
        return match;
      }
      redactionCount += 1;
      detected.add(rule.category);
      return REDACTED;
    });
  }

  return {
    sanitizedText: text,
    redactionCount,
    detectedTypes: Array.from(detected),
  };
}
