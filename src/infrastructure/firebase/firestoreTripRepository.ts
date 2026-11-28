import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { AuthUser, SavedTripRecord, TripPlan } from '../../domain/entities/trip';
import type {
  ITripRepositoryPort,
  RepositoryUnsubscribe,
} from '../../domain/ports/tripRepositoryPort';
import {
  computeIsoEndDate,
  getTodayIsoDate,
  isIsoDateString,
} from '../../domain/utils/dateUtils';
import { sanitizeDocumentId, stripUndefined } from '../../domain/utils/textUtils';
import { mapCloudError, type FirebaseRuntime } from './firebaseClient';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export class FirestoreTripRepository implements ITripRepositoryPort {
  public readonly isConfigured = true;
  private readonly runtime: FirebaseRuntime;

  constructor(runtime: FirebaseRuntime) {
    this.runtime = runtime;
  }

  public async ensureUserProfile(user: AuthUser): Promise<void> {
    if (!user.emailVerified) return;

    const userRef = doc(this.runtime.db, 'users', user.uid);
    const safeDisplayName = (
      user.displayName?.trim() ||
      user.email?.split('@')[0] ||
      'Gezgin'
    ).slice(0, 80);

    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          displayName: safeDisplayName,
          email: (user.email || '').slice(0, 160),
          authProvider: user.provider,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      throw mapCloudError(error, 'write');
    }
  }

  public async saveTrip(user: AuthUser, trip: TripPlan): Promise<string> {
    if (!user.emailVerified) {
      throw new Error('EMAIL_NOT_VERIFIED');
    }

    await this.ensureUserProfile(user);

    const safeTripId = sanitizeDocumentId(trip.id);
    const tripRef = doc(this.runtime.db, 'users', user.uid, 'trips', safeTripId);

    const startDate = isIsoDateString(trip.startDate)
      ? trip.startDate
      : getTodayIsoDate();
    const daysCount = Math.min(
      14,
      Math.max(1, Math.round(trip.daysCount) || trip.days.length || 1),
    );
    const endDate = isIsoDateString(trip.endDate)
      ? trip.endDate
      : computeIsoEndDate(startDate, daysCount);

    const boundedThemes = trip.themes
      .map((t) => String(t).trim().slice(0, 50))
      .filter(Boolean)
      .slice(0, 12);

    const mutableFields = {
      title: (trip.title.trim() || `${trip.city} Rotası`).slice(0, 160),
      city: trip.city.trim().slice(0, 80),
      startDate,
      endDate,
      daysCount,
      transportMode: (trip.transportMode.trim() || 'Araçsız / Yürüyüş').slice(0, 60),
      pace: (trip.pace.trim() || 'Dengeli').slice(0, 60),
      themes: boundedThemes,
      days: stripUndefined(trip.days.slice(0, 14)),
      packingConfig: stripUndefined(trip.packingConfig),
      packingItems: stripUndefined(trip.packingItems.slice(0, 120)),
    };

    try {
      const existingSnap = await getDoc(tripRef);
      if (existingSnap.exists()) {
        await updateDoc(tripRef, {
          ...mutableFields,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(tripRef, {
          id: safeTripId,
          ownerId: user.uid,
          ...mutableFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return safeTripId;
    } catch (error) {
      throw mapCloudError(error, 'write');
    }
  }

  public async deleteTrip(userId: string, tripId: string): Promise<void> {
    const safeTripId = sanitizeDocumentId(tripId);
    try {
      await deleteDoc(doc(this.runtime.db, 'users', userId, 'trips', safeTripId));
    } catch (error) {
      throw mapCloudError(error, 'delete');
    }
  }

  public subscribeTrips(
    userId: string,
    onTrips: (records: SavedTripRecord[]) => void,
    onError?: (err: Error) => void,
  ): RepositoryUnsubscribe {
    const q = query(
      collection(this.runtime.db, 'users', userId, 'trips'),
      where('ownerId', '==', userId),
    );

    return onSnapshot(
      q,
      (snapshot) => {
        const records: SavedTripRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const savedAtIso = toIsoString(d.createdAt);
          const updatedAtIso = toIsoString(d.updatedAt);

          const tripPlan: TripPlan = {
            version: 1,
            id: typeof d.id === 'string' ? d.id : docSnap.id,
            title: typeof d.title === 'string' ? d.title : 'Kayıtlı Rota',
            city: typeof d.city === 'string' ? d.city : 'Eskişehir',
            startDate: typeof d.startDate === 'string' ? d.startDate : undefined,
            endDate: typeof d.endDate === 'string' ? d.endDate : undefined,
            daysCount: typeof d.daysCount === 'number' ? d.daysCount : 1,
            transportMode:
              typeof d.transportMode === 'string'
                ? d.transportMode
                : 'Araçsız / Yürüyüş',
            pace: typeof d.pace === 'string' ? d.pace : 'Dengeli',
            themes: Array.isArray(d.themes) ? d.themes.map(String) : [],
            createdAt: savedAtIso,
            days: Array.isArray(d.days) ? d.days : [],
            packingConfig: d.packingConfig ?? {
              days: typeof d.daysCount === 'number' ? d.daysCount : 3,
              season: 'İlkbahar',
              weatherConditions: ['Güneşli'],
              transportMode: 'Araçsız / Yürüyüş',
              activities: ['Şehir & Kahve'],
            },
            packingItems: Array.isArray(d.packingItems) ? d.packingItems : [],
          };

          return {
            id: docSnap.id,
            ownerId: typeof d.ownerId === 'string' ? d.ownerId : userId,
            trip: tripPlan,
            savedAtIso,
            updatedAtIso,
          };
        });
        records.sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso));
        onTrips(records);
      },
      (error) => {
        onError?.(mapCloudError(error, 'list'));
      },
    );
  }
}

export class NullTripRepository implements ITripRepositoryPort {
  public readonly isConfigured = false;

  public async ensureUserProfile(): Promise<void> {
    return;
  }

  public async saveTrip(): Promise<string> {
    throw new Error('Bulut veri deposu bu ortamda yapılandırılmamış.');
  }

  public async deleteTrip(): Promise<void> {
    return;
  }

  public subscribeTrips(
    _userId: string,
    onTrips: (records: SavedTripRecord[]) => void,
  ): RepositoryUnsubscribe {
    onTrips([]);
    return () => {};
  }
}
