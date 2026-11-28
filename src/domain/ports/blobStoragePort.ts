import type { AuthUser, TripPlan } from '../entities/trip';

export interface TripExportArtifact {
  readonly storagePath: string;
  readonly updatedAtIso: string;
  readonly sizeBytes: number;
}

/**
 * Dependency Inversion port for private per-user cloud blob storage (e.g., Firebase Storage).
 * All bucket & storage configuration is injected exclusively via `.env`.
 */
export interface IBlobStoragePort {
  readonly isEnabled: boolean;
  uploadTripSnapshot(user: AuthUser, trip: TripPlan): Promise<TripExportArtifact>;
  deleteTripSnapshot(userId: string, tripId: string): Promise<void>;
}
