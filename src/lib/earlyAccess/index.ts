import { FirebaseRealtimeEarlyAccessRepository } from './firebaseRealtimeRepository';
import { EarlyAccessRepository } from './types';

export * from './types';
export {
  FirebaseRealtimeEarlyAccessRepository,
  RTDB_EARLY_ACCESS_PATH,
} from './firebaseRealtimeRepository';
export {
  EARLY_ACCESS_STORAGE_KEY,
  LocalStorageEarlyAccessRepository,
  isValidEmail,
  normalizeEmail,
  serializeRecordsToCsv,
} from './localStorageRepository';

/**
 * Active early-access repository instance backed by Firebase Realtime Database.
 */
export const earlyAccessRepository: EarlyAccessRepository =
  new FirebaseRealtimeEarlyAccessRepository();
