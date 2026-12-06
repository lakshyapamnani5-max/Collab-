export type AccountRole = 'Creator' | 'Brand';

export type RegistrationStatus = 'New' | 'Reviewed' | 'Invited';

export interface EarlyAccessRecord {
  id: string;
  name: string;
  email: string;
  role: AccountRole;
  createdAt: string;
  status: RegistrationStatus;
}

export interface EarlyAccessSubmission {
  name?: string;
  email: string;
  role: AccountRole;
}

export type RepositoryErrorCode =
  | 'INVALID_EMAIL'
  | 'DUPLICATE_EMAIL'
  | 'STORAGE_UNAVAILABLE'
  | 'STORAGE_WRITE_FAILED'
  | 'NOT_FOUND';

export class EarlyAccessRepositoryError extends Error {
  readonly code: RepositoryErrorCode;

  constructor(code: RepositoryErrorCode, message: string) {
    super(message);
    this.name = 'EarlyAccessRepositoryError';
    this.code = code;
  }
}

/**
 * Backend-agnostic contract for early-access registration persistence.
 *
 * Initial release uses LocalStorageEarlyAccessRepository.
 * In Phase 2, implement FirebaseEarlyAccessRepository against this interface
 * and swap the exported singleton in src/lib/earlyAccess/index.ts without
 * changing the signup form or admin inbox UI.
 */
export interface EarlyAccessRepository {
  readonly storageMode: 'local_storage' | 'firebase';
  list(): Promise<EarlyAccessRecord[]>;
  register(input: EarlyAccessSubmission): Promise<EarlyAccessRecord>;
  updateStatus(id: string, status: RegistrationStatus): Promise<EarlyAccessRecord>;
  deleteById(id: string): Promise<void>;
  clearAll(): Promise<void>;
}
