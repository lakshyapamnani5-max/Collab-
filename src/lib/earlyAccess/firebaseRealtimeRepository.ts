import { DataSnapshot, get, onValue, ref, remove, set, update } from 'firebase/database';
import { realtimeDb } from '../firebase/client';
import { isValidEmail, normalizeEmail } from './localStorageRepository';
import {
  AccountRole,
  EarlyAccessRecord,
  EarlyAccessRepository,
  EarlyAccessRepositoryError,
  EarlyAccessSubmission,
  RegistrationStatus,
} from './types';

export const RTDB_EARLY_ACCESS_PATH = 'early_access';

const VALID_ROLES = new Set<AccountRole>(['Creator', 'Brand']);
const VALID_STATUSES = new Set<RegistrationStatus>(['New', 'Reviewed', 'Invited']);

// Client-side session cache for immediate duplicate feedback without requiring public DB reads
const submittedEmailHashes = new Set<string>();

/**
 * Derives a deterministic, Firebase RTDB-safe key from a normalized email address.
 * Using SHA-256 avoids illegal RTDB key characters (. # $ [ ] /) and prevents exposing
 * raw email addresses in path keys while letting RTDB security rules block duplicates
 * with `!data.exists()`.
 */
async function hashNormalizedEmail(normalizedEmail: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(normalizedEmail);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  // Fallback deterministic base36 hash for non-secure contexts where SubtleCrypto is absent
  let h1 = 0xdeadbeef ^ normalizedEmail.length;
  let h2 = 0x41c6ce57 ^ normalizedEmail.length;
  for (let i = 0; i < normalizedEmail.length; i++) {
    const ch = normalizedEmail.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `fb_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0)
    .toString(16)
    .padStart(8, '0')}`;
}

function parseSnapshotToRecords(snapshot: DataSnapshot): EarlyAccessRecord[] {
  if (!snapshot.exists()) {
    return [];
  }

  const rawVal = snapshot.val() as Record<string, unknown> | null;
  if (!rawVal || typeof rawVal !== 'object') {
    return [];
  }

  const records: EarlyAccessRecord[] = [];
  for (const [key, entry] of Object.entries(rawVal)) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const email = typeof obj.email === 'string' ? normalizeEmail(obj.email) : '';
    if (!email) continue;

    const role: AccountRole =
      typeof obj.role === 'string' && VALID_ROLES.has(obj.role as AccountRole)
        ? (obj.role as AccountRole)
        : 'Creator';

    const status: RegistrationStatus =
      typeof obj.status === 'string' &&
      VALID_STATUSES.has(obj.status as RegistrationStatus)
        ? (obj.status as RegistrationStatus)
        : 'New';

    const createdAt =
      typeof obj.createdAt === 'string' && !Number.isNaN(Date.parse(obj.createdAt))
        ? obj.createdAt
        : new Date().toISOString();

    const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 120) : '';
    const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : key;

    records.push({
      id,
      name,
      email,
      role,
      createdAt,
      status,
    });
  }

  return records.sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
}

function mapFirebaseError(
  error: unknown,
  context: 'register' | 'read' | 'mutate'
): EarlyAccessRepositoryError {
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  const isPermissionDenied =
    code.toUpperCase().includes('PERMISSION_DENIED') ||
    rawMessage.toUpperCase().includes('PERMISSION_DENIED');

  if (isPermissionDenied) {
    if (context === 'register') {
      return new EarlyAccessRepositoryError(
        'PERMISSION_DENIED',
        'This email is already registered for COLLAB early access, or Realtime Database rules need to be published in Firebase Console.'
      );
    }
    return new EarlyAccessRepositoryError(
      'PERMISSION_DENIED',
      'Permission denied by Firebase Realtime Database rules. Ensure you are signed in with an authorized admin email and that database.rules.json is published.'
    );
  }

  if (rawMessage.toLowerCase().includes('different region')) {
    return new EarlyAccessRepositoryError(
      'STORAGE_UNAVAILABLE',
      'Your Realtime Database is in a non-default region. Set VITE_FIREBASE_DATABASE_URL to your regional database URL from Firebase Console.'
    );
  }

  return new EarlyAccessRepositoryError(
    'NETWORK_ERROR',
    context === 'register'
      ? 'Could not reach Firebase Realtime Database. Please check your connection and try again.'
      : 'Unable to sync with Firebase Realtime Database right now.'
  );
}

export class FirebaseRealtimeEarlyAccessRepository implements EarlyAccessRepository {
  readonly storageMode = 'firebase_rtdb' as const;

  async list(): Promise<EarlyAccessRecord[]> {
    try {
      const snapshot = await get(ref(realtimeDb, RTDB_EARLY_ACCESS_PATH));
      return parseSnapshotToRecords(snapshot);
    } catch (error) {
      throw mapFirebaseError(error, 'read');
    }
  }

  subscribe(
    onRecords: (records: EarlyAccessRecord[]) => void,
    onError: (error: EarlyAccessRepositoryError) => void
  ): () => void {
    const listRef = ref(realtimeDb, RTDB_EARLY_ACCESS_PATH);
    return onValue(
      listRef,
      (snapshot) => {
        onRecords(parseSnapshotToRecords(snapshot));
      },
      (error) => {
        onError(mapFirebaseError(error, 'read'));
      }
    );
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
    const id = await hashNormalizedEmail(email);

    if (submittedEmailHashes.has(id)) {
      throw new EarlyAccessRepositoryError(
        'DUPLICATE_EMAIL',
        'This email address is already registered for COLLAB early access.'
      );
    }

    const record: EarlyAccessRecord = {
      id,
      name,
      email,
      role,
      createdAt: new Date().toISOString(),
      status: 'New',
    };

    try {
      await set(ref(realtimeDb, `${RTDB_EARLY_ACCESS_PATH}/${id}`), record);
      submittedEmailHashes.add(id);
      return record;
    } catch (error) {
      throw mapFirebaseError(error, 'register');
    }
  }

  async updateStatus(
    id: string,
    status: RegistrationStatus
  ): Promise<EarlyAccessRecord> {
    if (!VALID_STATUSES.has(status)) {
      throw new EarlyAccessRepositoryError('NOT_FOUND', 'Unsupported registration status.');
    }

    const recordRef = ref(realtimeDb, `${RTDB_EARLY_ACCESS_PATH}/${id}`);
    try {
      await update(recordRef, { status });
      const snap = await get(recordRef);
      if (!snap.exists()) {
        throw new EarlyAccessRepositoryError('NOT_FOUND', 'Registration record not found.');
      }
      const val = snap.val() as EarlyAccessRecord;
      return {
        id: val.id || id,
        name: val.name || '',
        email: normalizeEmail(val.email || ''),
        role: VALID_ROLES.has(val.role) ? val.role : 'Creator',
        createdAt: val.createdAt || new Date().toISOString(),
        status,
      };
    } catch (error) {
      if (error instanceof EarlyAccessRepositoryError) throw error;
      throw mapFirebaseError(error, 'mutate');
    }
  }

  async deleteById(id: string): Promise<void> {
    try {
      await remove(ref(realtimeDb, `${RTDB_EARLY_ACCESS_PATH}/${id}`));
      submittedEmailHashes.delete(id);
    } catch (error) {
      throw mapFirebaseError(error, 'mutate');
    }
  }

  async clearAll(): Promise<void> {
    try {
      await remove(ref(realtimeDb, RTDB_EARLY_ACCESS_PATH));
      submittedEmailHashes.clear();
    } catch (error) {
      throw mapFirebaseError(error, 'mutate');
    }
  }
}
