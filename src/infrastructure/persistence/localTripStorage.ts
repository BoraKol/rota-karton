import type { TripPlan } from '../../domain/entities/trip';
import { validateTripPlan } from '../../domain/services/tripValidator';

const ACTIVE_TRIP_STORAGE_KEY = 'rotakarton_active_trip_v1';

export function loadLocalTrip(): TripPlan | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(ACTIVE_TRIP_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return validateTripPlan(parsed);
  } catch {
    return null;
  }
}

export function saveLocalTripNow(trip: TripPlan): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(ACTIVE_TRIP_STORAGE_KEY, JSON.stringify(trip));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearLocalTrip(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(ACTIVE_TRIP_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
