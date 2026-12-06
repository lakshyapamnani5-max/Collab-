import {
  AccountRole,
  EarlyAccessRecord,
  EarlyAccessRepository,
  EarlyAccessRepositoryError,
  EarlyAccessSubmission,
  RegistrationStatus,
} from './types';

export const EARLY_ACCESS_STORAGE_KEY = 'collab_early_access';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const VALID_ROLES = new Set<AccountRole>(['Creator', 'Brand']);
const VALID_STATUSES = new Set<RegistrationStatus>(['New', 'Reviewed', 'Invited']);

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const normalized = normalizeEmail(raw);
  return normalized.length > 0 && normalized.length <= 254 && EMAIL_PATTERN.test(normalized);
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `collab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeRecord(candidate: unknown): EarlyAccessRecord | null {
  if (!candidate || typeof candidate !== 'object') {
    return null;
  }
  const obj = candidate as Record<string, unknown>;
  const rawEmail = typeof obj.email === 'string' ? normalizeEmail(obj.email) : '';
  if (!rawEmail) {
    return null;
  }

  const role: AccountRole =
    typeof obj.role === 'string' && VALID_ROLES.has(obj.role as AccountRole)
      ? (obj.role as AccountRole)
      : 'Creator';

  const status: RegistrationStatus =
    typeof obj.status === 'string' && VALID_STATUSES.has(obj.status as RegistrationStatus)
      ? (obj.status as RegistrationStatus)
      : 'New';

  const createdAt =
    typeof obj.createdAt === 'string' && !Number.isNaN(Date.parse(obj.createdAt))
      ? obj.createdAt
      : new Date().toISOString();

  const id = typeof obj.id === 'string' && obj.id.trim().length > 0 ? obj.id.trim() : generateId();
  const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 120) : '';

  return {
    id,
    name,
    email: rawEmail,
    role,
    createdAt,
    status,
  };
}

function getSafeLocalStorage(): Storage {
  if (typeof window === 'undefined') {
    throw new EarlyAccessRepositoryError(
      'STORAGE_UNAVAILABLE',
      'Browser storage is not available in this environment.'
    );
  }

  try {
    const storage = window.localStorage;
    const probeKey = '__collab_storage_probe__';
    storage.setItem(probeKey, '1');
    storage.removeItem(probeKey);
    return storage;
  } catch {
    throw new EarlyAccessRepositoryError(
      'STORAGE_UNAVAILABLE',
      'Local Storage is disabled or blocked in this browser. Enable browser storage or disable private browsing restrictions to register.'
    );
  }
}

export class LocalStorageEarlyAccessRepository implements EarlyAccessRepository {
  readonly storageMode = 'local_storage' as const;
  private readonly storageKey: string;

  constructor(storageKey: string = EARLY_ACCESS_STORAGE_KEY) {
    this.storageKey = storageKey;
  }

  private readAllSync(): EarlyAccessRecord[] {
    const storage = getSafeLocalStorage();
    const raw = storage.getItem(this.storageKey);

    if (!raw) {
      return [];
    }

    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }

      const seenEmails = new Set<string>();
      const validRecords: EarlyAccessRecord[] = [];

      for (const item of parsed) {
        const record = sanitizeRecord(item);
        if (record && !seenEmails.has(record.email)) {
          seenEmails.add(record.email);
          validRecords.push(record);
        }
      }

      return validRecords;
    } catch {
      // Gracefully recover from malformed data without throwing on read
      return [];
    }
  }

  private writeAllSync(records: EarlyAccessRecord[]): void {
    const storage = getSafeLocalStorage();
    try {
      storage.setItem(this.storageKey, JSON.stringify(records));
    } catch {
      throw new EarlyAccessRepositoryError(
        'STORAGE_WRITE_FAILED',
        'Unable to save registration to Local Storage. Your browser storage may be full.'
      );
    }
  }

  async list(): Promise<EarlyAccessRecord[]> {
    return this.readAllSync();
  }

  async register(input: EarlyAccessSubmission): Promise<EarlyAccessRecord> {
    const email = normalizeEmail(input.email);
    if (!isValidEmail(email)) {
      throw new EarlyAccessRepositoryError(
        'INVALID_EMAIL',
        'Please enter a valid email address.'
      );
    }

    const role: AccountRole = VALID_ROLES.has(input.role) ? input.role : 'Creator';
    const name = (input.name ?? '').trim().slice(0, 120);

    // Always read the latest persisted list before appending so existing entries are preserved
    const existing = this.readAllSync();
    const isDuplicate = existing.some(
      (record) => normalizeEmail(record.email) === email
    );

    if (isDuplicate) {
      throw new EarlyAccessRepositoryError(
        'DUPLICATE_EMAIL',
        'This email address is already registered for COLLAB early access on this browser.'
      );
    }

    const nextRecord: EarlyAccessRecord = {
      id: generateId(),
      name,
      email,
      role,
      createdAt: new Date().toISOString(),
      status: 'New',
    };

    this.writeAllSync([nextRecord, ...existing]);
    return nextRecord;
  }

  async updateStatus(
    id: string,
    status: RegistrationStatus
  ): Promise<EarlyAccessRecord> {
    if (!VALID_STATUSES.has(status)) {
      throw new EarlyAccessRepositoryError('NOT_FOUND', 'Unsupported registration status.');
    }

    const existing = this.readAllSync();
    let updated: EarlyAccessRecord | null = null;

    const next = existing.map((record) => {
      if (record.id === id) {
        updated = { ...record, status };
        return updated;
      }
      return record;
    });

    if (!updated) {
      throw new EarlyAccessRepositoryError('NOT_FOUND', 'Registration record not found.');
    }

    this.writeAllSync(next);
    return updated;
  }

  async deleteById(id: string): Promise<void> {
    const existing = this.readAllSync();
    const filtered = existing.filter((record) => record.id !== id);
    this.writeAllSync(filtered);
  }

  async clearAll(): Promise<void> {
    const storage = getSafeLocalStorage();
    try {
      storage.removeItem(this.storageKey);
    } catch {
      throw new EarlyAccessRepositoryError(
        'STORAGE_WRITE_FAILED',
        'Unable to clear Local Storage entries.'
      );
    }
  }
}

export function serializeRecordsToCsv(records: EarlyAccessRecord[]): string {
  const headers = ['ID', 'Name', 'Email', 'Account Type', 'Status', 'Created At'];
  const escapeCell = (value: string): string => {
    // Guard against spreadsheet formula injection while preserving readability
    const safeValue = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safeValue.replace(/"/g, '""')}"`;
  };

  const rows = records.map((r) =>
    [r.id, r.name, r.email, r.role, r.status, r.createdAt].map(escapeCell).join(',')
  );

  return [headers.join(','), ...rows].join('\r\n');
}
