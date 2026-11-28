import { deleteObject, ref, uploadBytes } from 'firebase/storage';
import type { AuthUser, TripPlan } from '../../domain/entities/trip';
import type {
  IBlobStoragePort,
  TripExportArtifact,
} from '../../domain/ports/blobStoragePort';
import { sanitizeDocumentId, stripUndefined } from '../../domain/utils/textUtils';
import { mapCloudError, type FirebaseRuntime } from './firebaseClient';

const MAX_SNAPSHOT_BYTES = 512 * 1024; // 512 KB hard client-side cap

/**
 * Private per-user Firebase Storage adapter.
 * Bucket resolution comes strictly from `.env` (`VITE_FIREBASE_STORAGE_BUCKET`),
 * and writes are isolated strictly under `users/{uid}/trips/{tripId}/snapshot.json`
 * protected by `storage.rules`.
 */
export class FirebaseStorageAdapter implements IBlobStoragePort {
  public readonly isEnabled = true;
  private readonly runtime: FirebaseRuntime;

  constructor(runtime: FirebaseRuntime) {
    this.runtime = runtime;
  }

  public async uploadTripSnapshot(
    user: AuthUser,
    trip: TripPlan,
  ): Promise<TripExportArtifact> {
    if (!this.runtime.storage) {
      throw new Error('Bulut dosya depolama etkin değil.');
    }
    if (!user.emailVerified) {
      throw new Error('EMAIL_NOT_VERIFIED');
    }

    const safeTripId = sanitizeDocumentId(trip.id);
    const storagePath = `users/${user.uid}/trips/${safeTripId}/snapshot.json`;
    const serialized = JSON.stringify(stripUndefined(trip));
    const bytes = new TextEncoder().encode(serialized);

    if (bytes.byteLength > MAX_SNAPSHOT_BYTES) {
      throw new Error('Rota yedeği izin verilen maksimum boyutu aşıyor.');
    }

    try {
      const storageRef = ref(this.runtime.storage, storagePath);
      await uploadBytes(storageRef, bytes, {
        contentType: 'application/json',
        cacheControl: 'private, max-age=0, no-store',
        customMetadata: {
          ownerId: user.uid,
          tripId: safeTripId,
        },
      });
      return {
        storagePath,
        updatedAtIso: new Date().toISOString(),
        sizeBytes: bytes.byteLength,
      };
    } catch (error) {
      throw mapCloudError(error, 'storage_upload');
    }
  }

  public async deleteTripSnapshot(userId: string, tripId: string): Promise<void> {
    if (!this.runtime.storage) return;

    const safeTripId = sanitizeDocumentId(tripId);
    const storagePath = `users/${userId}/trips/${safeTripId}/snapshot.json`;
    try {
      await deleteObject(ref(this.runtime.storage, storagePath));
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'storage/object-not-found') return;
      throw mapCloudError(error, 'storage_delete');
    }
  }
}

export class NullBlobStorageAdapter implements IBlobStoragePort {
  public readonly isEnabled = false;

  public async uploadTripSnapshot(): Promise<TripExportArtifact> {
    throw new Error('Firebase Storage bu ortamda etkinleştirilmemiş.');
  }

  public async deleteTripSnapshot(): Promise<void> {
    return;
  }
}
