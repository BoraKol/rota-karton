import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { loadFirebaseEnvConfig, type FirebaseEnvConfig } from '../config/env';

export type CloudOperationType =
  | 'create'
  | 'update'
  | 'delete'
  | 'list'
  | 'get'
  | 'write'
  | 'storage_upload'
  | 'storage_delete';

/**
 * Sanitized cloud error class that never leaks PII (emails, UIDs, provider data)
 * or internal Firebase infrastructure identifiers into logs or UI boundaries.
 */
export class CloudOperationError extends Error {
  public readonly operation: CloudOperationType;
  public readonly code: string;

  constructor(operation: CloudOperationType, code: string, message: string) {
    super(message);
    this.name = 'CloudOperationError';
    this.operation = operation;
    this.code = code;
  }
}

export function mapCloudError(
  error: unknown,
  operation: CloudOperationType,
): CloudOperationError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : 'cloud/unknown';

  const rawMessage = error instanceof Error ? error.message : '';
  if (rawMessage.includes('Quota exceeded') || code === 'resource-exhausted') {
    return new CloudOperationError(
      operation,
      'resource-exhausted',
      'Günlük bulut işlem kotasına ulaşıldı. Lütfen daha sonra tekrar deneyin.',
    );
  }
  if (code === 'permission-denied' || code === 'storage/unauthorized') {
    return new CloudOperationError(
      operation,
      'permission-denied',
      'Bu bulut işlemi için yetki veya e-posta doğrulaması gerekiyor.',
    );
  }
  if (code === 'unavailable' || rawMessage.includes('offline')) {
    return new CloudOperationError(
      operation,
      'unavailable',
      'Bulut servisine şu an ulaşılamıyor. İnternet bağlantınızı kontrol edin.',
    );
  }

  return new CloudOperationError(
    operation,
    code,
    'Bulut işlemi tamamlanamadı. Lütfen tekrar deneyin.',
  );
}

export interface FirebaseRuntime {
  readonly app: FirebaseApp;
  readonly auth: Auth;
  readonly db: Firestore;
  readonly googleProvider: GoogleAuthProvider;
  readonly storage: FirebaseStorage | null;
  readonly config: FirebaseEnvConfig;
}

let cachedRuntime: FirebaseRuntime | null | undefined;

/**
 * Lazy singleton factory initializing Firebase strictly from `.env` variables.
 * Never throws on boot when `.env` Firebase credentials are omitted.
 */
export function getFirebaseRuntime(): FirebaseRuntime | null {
  if (cachedRuntime !== undefined) {
    return cachedRuntime;
  }

  const envConfig = loadFirebaseEnvConfig();
  if (!envConfig) {
    cachedRuntime = null;
    return null;
  }

  const firebaseOptions = {
    apiKey: envConfig.apiKey,
    authDomain: envConfig.authDomain,
    projectId: envConfig.projectId,
    appId: envConfig.appId,
    ...(envConfig.storageBucket ? { storageBucket: envConfig.storageBucket } : {}),
    ...(envConfig.messagingSenderId
      ? { messagingSenderId: envConfig.messagingSenderId }
      : {}),
    ...(envConfig.measurementId ? { measurementId: envConfig.measurementId } : {}),
  };

  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseOptions);
  const auth = getAuth(app);
  const db = envConfig.firestoreDatabaseId
    ? getFirestore(app, envConfig.firestoreDatabaseId)
    : getFirestore(app);

  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });

  const storage =
    envConfig.storageEnabled && envConfig.storageBucket
      ? getStorage(app, `gs://${envConfig.storageBucket.replace(/^gs:\/\//, '')}`)
      : null;

  cachedRuntime = {
    app,
    auth,
    db,
    googleProvider,
    storage,
    config: envConfig,
  };
  return cachedRuntime;
}
