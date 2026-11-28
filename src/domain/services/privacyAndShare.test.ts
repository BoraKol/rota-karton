import assert from 'node:assert/strict';
import test from 'node:test';
import { createEskisehirDemoTrip } from '../data/demoTrip';
import { scrubPii } from './piiScrubber';
import {
  buildShareUrl,
  decodeTripFromHash,
  encodeTripToHash,
} from './shareLinkCodec';

test('scrubPii redacts TC Kimlik, Turkish phone, email, IBAN, and PNR codes', () => {
  const messy = [
    'Odunpazarı evleri sabah gezisi',
    'TC: 12345678901',
    'Tel: 0532 123 45 67 ve +90 555 987 65 43',
    'Mail: gezgin.test@ornek.com',
    'IBAN: TR33 0006 1005 1978 6457 8413 26',
    'PNR: AB12CD veya Rezervasyon Kodu: XY98Z2',
  ].join('\n');

  const result = scrubPii(messy);

  assert.ok(result.redactionCount >= 6);
  assert.ok(result.detectedTypes.includes('TC_KIMLIK'));
  assert.ok(result.detectedTypes.includes('TELEFON'));
  assert.ok(result.detectedTypes.includes('EPOSTA'));
  assert.ok(result.detectedTypes.includes('IBAN_KART'));
  assert.ok(result.detectedTypes.includes('PNR_REZERVASYON'));

  assert.equal(result.sanitizedText.includes('12345678901'), false);
  assert.equal(result.sanitizedText.includes('0532 123 45 67'), false);
  assert.equal(result.sanitizedText.includes('gezgin.test@ornek.com'), false);
  assert.equal(result.sanitizedText.includes('TR33 0006'), false);
  assert.equal(result.sanitizedText.includes('AB12CD'), false);
  assert.equal(result.sanitizedText.includes('XY98Z2'), false);
  assert.ok(result.sanitizedText.includes('Odunpazarı evleri sabah gezisi'));
  assert.ok(result.sanitizedText.includes('[GİZLENDİ]'));
});

test('scrubPii does not falsely redact normal Turkish travel notes', () => {
  const safeNotes =
    '3 gün Eskişehir: Odunpazarı Evleri, Sazova Parkı, saat 14:30 gibi Porsuk kenarı kahve, 2026 bahar tatili, 90 dk müze.';
  const result = scrubPii(safeNotes);

  assert.equal(result.redactionCount, 0);
  assert.deepEqual(result.detectedTypes, []);
  assert.equal(result.sanitizedText, safeNotes);
});

test('encodeTripToHash and decodeTripFromHash roundtrip strictly via #plan= fragment', () => {
  const demo = createEskisehirDemoTrip();
  const hash = encodeTripToHash(demo);

  assert.ok(hash.startsWith('#plan='));
  assert.equal(hash.includes('?plan='), false);

  const shareUrl = buildShareUrl(demo, 'https://rotakarton.vercel.app/?utm=bad#old');
  assert.equal(shareUrl.includes('?'), false);
  assert.ok(shareUrl.includes('#plan='));

  const decoded = decodeTripFromHash(hash);
  assert.ok(decoded !== null);
  assert.equal(decoded?.city, 'Eskişehir');
  assert.equal(decoded?.days.length, 3);
  assert.equal(decoded?.days[0].stops[0].placeName, 'Odunpazarı Evleri');
  assert.equal(decoded?.days[0].stops[0].lat, 39.7634);
});

test('decodeTripFromHash returns null on malformed or tampered fragments', () => {
  assert.equal(decodeTripFromHash(''), null);
  assert.equal(decodeTripFromHash('#other=123'), null);
  assert.equal(decodeTripFromHash('#plan=not-valid-base64!!!'), null);
  assert.equal(decodeTripFromHash('#plan=e30'), null);
});
