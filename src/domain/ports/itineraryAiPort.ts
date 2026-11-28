import type { OrganizeTripInput, TripDay, TripStop } from '../entities/trip';
import type { PiiScrubResult } from '../services/piiScrubber';

export interface OrganizeTripResult {
  tripTitle: string;
  days: TripDay[];
  piiReport: PiiScrubResult;
}

export interface SwapStopParams {
  city: string;
  currentStop: TripStop;
  excludePlaces: string[];
  transportMode: string;
  signal?: AbortSignal;
}

export class InvalidTravelInputError extends Error {
  public readonly field?: string;

  constructor(message: string, field?: string) {
    super(message);
    this.name = 'InvalidTravelInputError';
    this.field = field;
  }
}

export interface IItineraryAiPort {
  organizeTrip(
    input: OrganizeTripInput,
    signal?: AbortSignal,
  ): Promise<OrganizeTripResult>;
  swapSingleStop(params: SwapStopParams): Promise<TripStop>;
}
