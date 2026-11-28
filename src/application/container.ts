import type { IAuthPort } from '../domain/ports/authPort';
import type { IBlobStoragePort } from '../domain/ports/blobStoragePort';
import type { IGeocoderPort } from '../domain/ports/geocoderPort';
import type { IItineraryAiPort } from '../domain/ports/itineraryAiPort';
import type { ITripRepositoryPort } from '../domain/ports/tripRepositoryPort';
import type { IWeatherPort } from '../domain/ports/weatherPort';
import { GeminiHttpAdapter } from '../infrastructure/ai/geminiHttpAdapter';
import {
  FirebaseAuthAdapter,
  NullAuthAdapter,
} from '../infrastructure/firebase/firebaseAuthAdapter';
import { getFirebaseRuntime } from '../infrastructure/firebase/firebaseClient';
import {
  FirebaseStorageAdapter,
  NullBlobStorageAdapter,
} from '../infrastructure/firebase/firebaseStorageAdapter';
import {
  FirestoreTripRepository,
  NullTripRepository,
} from '../infrastructure/firebase/firestoreTripRepository';
import { OsmGeocoderAdapter } from '../infrastructure/geocoding/osmGeocoderAdapter';
import { OpenMeteoWeatherAdapter } from '../infrastructure/weather/openMeteoWeatherAdapter';

export interface AppContainer {
  readonly auth: IAuthPort;
  readonly tripRepository: ITripRepositoryPort;
  readonly blobStorage: IBlobStoragePort;
  readonly geocoder: IGeocoderPort;
  readonly weather: IWeatherPort;
  readonly itineraryAi: IItineraryAiPort;
}

let singletonContainer: AppContainer | null = null;

/**
 * Composition Root (Dependency Injection Container).
 * Wires Domain Ports to Infrastructure Adapters once per runtime, falling back
 * cleanly to Null Object adapters when Firebase `.env` variables are omitted.
 */
export function getAppContainer(): AppContainer {
  if (singletonContainer) {
    return singletonContainer;
  }

  const firebaseRuntime = getFirebaseRuntime();

  singletonContainer = Object.freeze({
    auth: firebaseRuntime
      ? new FirebaseAuthAdapter(firebaseRuntime)
      : new NullAuthAdapter(),
    tripRepository: firebaseRuntime
      ? new FirestoreTripRepository(firebaseRuntime)
      : new NullTripRepository(),
    blobStorage:
      firebaseRuntime && firebaseRuntime.storage
        ? new FirebaseStorageAdapter(firebaseRuntime)
        : new NullBlobStorageAdapter(),
    geocoder: new OsmGeocoderAdapter(),
    weather: new OpenMeteoWeatherAdapter(),
    itineraryAi: new GeminiHttpAdapter(),
  });

  return singletonContainer;
}
