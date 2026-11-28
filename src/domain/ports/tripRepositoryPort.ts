import type { AuthUser, SavedTripRecord, TripPlan } from '../entities/trip';

export type RepositoryUnsubscribe = () => void;

export interface ITripRepositoryPort {
  readonly isConfigured: boolean;
  ensureUserProfile(user: AuthUser): Promise<void>;
  saveTrip(user: AuthUser, trip: TripPlan): Promise<string>;
  deleteTrip(userId: string, tripId: string): Promise<void>;
  subscribeTrips(
    userId: string,
    onTrips: (records: SavedTripRecord[]) => void,
    onError?: (err: Error) => void,
  ): RepositoryUnsubscribe;
}
