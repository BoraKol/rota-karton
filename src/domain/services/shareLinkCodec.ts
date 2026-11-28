import type { TripPlan } from '../entities/trip';
import { validateTripPlan } from './tripValidator';

export const SHARE_HASH_PREFIX = '#plan=';
const MAX_ENCODED_HASH_LENGTH = 100_000;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(base64url: string): Uint8Array {
  const padded = base64url
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(base64url.length + ((4 - (base64url.length % 4)) % 4), '=');

  if (typeof atob === 'function') {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

export function encodeTripToHash(trip: TripPlan): string {
  const json = JSON.stringify(trip);
  const bytes = new TextEncoder().encode(json);
  return `${SHARE_HASH_PREFIX}${bytesToBase64Url(bytes)}`;
}

export function buildShareUrl(trip: TripPlan, currentHref: string): string {
  const hash = encodeTripToHash(trip);
  try {
    const url = new URL(currentHref);
    // Strictly never transmit trip payloads in query parameters (URL fragments stay client-side)
    url.search = '';
    url.hash = hash;
    return url.toString();
  } catch {
    const base = currentHref.split('#')[0].split('?')[0];
    return `${base}${hash}`;
  }
}

export function decodeTripFromHash(hash: string): TripPlan | null {
  if (!hash || !hash.startsWith(SHARE_HASH_PREFIX)) {
    return null;
  }
  const encoded = hash.slice(SHARE_HASH_PREFIX.length).trim();
  if (!encoded || encoded.length > MAX_ENCODED_HASH_LENGTH) {
    return null;
  }
  try {
    const bytes = base64UrlToBytes(encoded);
    const json = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(json);
    return validateTripPlan(parsed);
  } catch {
    return null;
  }
}
