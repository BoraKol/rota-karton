export interface FirebaseEnvConfig {
  readonly apiKey: string;
  readonly authDomain: string;
  readonly projectId: string;
  readonly storageBucket?: string;
  readonly messagingSenderId?: string;
  readonly appId: string;
  readonly measurementId?: string;
  readonly firestoreDatabaseId?: string;
  readonly storageEnabled: boolean;
}

function readEnvVar(key: string): string {
  const env = (import.meta as unknown as { env?: Record<string, unknown> }).env;
  const raw = env?.[key];
  return typeof raw === 'string' ? raw.trim() : '';
}

/**
 * Loads Firebase client configuration exclusively from environment variables (.env).
 * Zero credentials, bucket names, or database IDs are hardcoded in source code.
 * Returns null if required Firebase variables are absent, enabling graceful local/guest mode.
 */
export function loadFirebaseEnvConfig(): FirebaseEnvConfig | null {
  const apiKey = readEnvVar('VITE_FIREBASE_API_KEY');
  const authDomain = readEnvVar('VITE_FIREBASE_AUTH_DOMAIN');
  const projectId = readEnvVar('VITE_FIREBASE_PROJECT_ID');
  const appId = readEnvVar('VITE_FIREBASE_APP_ID');

  if (!apiKey || !authDomain || !projectId || !appId) {
    return null;
  }

  const storageBucket = readEnvVar('VITE_FIREBASE_STORAGE_BUCKET') || undefined;
  const messagingSenderId =
    readEnvVar('VITE_FIREBASE_MESSAGING_SENDER_ID') || undefined;
  const measurementId = readEnvVar('VITE_FIREBASE_MEASUREMENT_ID') || undefined;
  const firestoreDatabaseId =
    readEnvVar('VITE_FIREBASE_FIRESTORE_DATABASE_ID') || undefined;
  const storageEnabled =
    readEnvVar('VITE_FIREBASE_STORAGE_ENABLED').toLowerCase() === 'true' &&
    Boolean(storageBucket);

  return Object.freeze({
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
    measurementId,
    firestoreDatabaseId,
    storageEnabled,
  });
}
