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
  | 'PERMISSION_DENIED'
  | 'NETWORK_ERROR'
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
 * Supports one-time reads as well as optional real-time subscriptions for admin views.
 */
export interface EarlyAccessRepository {
  readonly storageMode: 'local_storage' | 'firebase_rtdb';
  list(): Promise<EarlyAccessRecord[]>;
  subscribe?: (
    onRecords: (records: EarlyAccessRecord[]) => void,
    onError: (error: EarlyAccessRepositoryError) => void
  ) => () => void;
  register(input: EarlyAccessSubmission): Promise<EarlyAccessRecord>;
  updateStatus(id: string, status: RegistrationStatus): Promise<EarlyAccessRecord>;
  deleteById(id: string): Promise<void>;
  clearAll(): Promise<void>;
}
