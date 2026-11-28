import type { TripStop } from '../entities/trip';

export interface VerifyStopResult {
  verificationStatus: 'verified' | 'unverified';
  lat?: number;
  lng?: number;
  osmDisplayName?: string;
  fromCache: boolean;
}

export interface IGeocoderPort {
  verifyStop(
    stop: Pick<TripStop, 'placeName' | 'neighborhood' | 'osmSearchQuery'>,
    city: string,
    signal?: AbortSignal,
  ): Promise<VerifyStopResult>;
  clearCache(): void;
}
