import { LocalStorageEarlyAccessRepository } from './localStorageRepository';
import { EarlyAccessRepository } from './types';

export * from './types';
export {
  EARLY_ACCESS_STORAGE_KEY,
  LocalStorageEarlyAccessRepository,
  isValidEmail,
  normalizeEmail,
  serializeRecordsToCsv,
} from './localStorageRepository';

/**
 * Active early-access repository instance.
 *
 * Phase 1 (current): Browser Local Storage (device- and browser-specific).
 * Phase 2 (planned): Replace with FirebaseEarlyAccessRepository implementing
 * EarlyAccessRepository without modifying any UI component.
 */
export const earlyAccessRepository: EarlyAccessRepository =
  new LocalStorageEarlyAccessRepository();
