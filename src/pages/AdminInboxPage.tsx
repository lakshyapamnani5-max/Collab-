import { useCallback, useEffect, useMemo, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  AlertCircle,
  ArrowDownUp,
  ArrowLeft,
  Download,
  Eye,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { CollabLogoMark } from '../components/CollabLogoMark';
import { SITE_CONFIG } from '../config/site';
import {
  AccountRole,
  EarlyAccessRecord,
  EarlyAccessRepositoryError,
  RegistrationStatus,
  earlyAccessRepository,
  serializeRecordsToCsv,
} from '../lib/earlyAccess';
import { triggerWelcomeEmail } from '../lib/email/client';
import { buildWelcomeEmail, buildWelcomeMailtoHref } from '../lib/email/welcomeTemplate';
import {
  firebaseAuth,
  googleAuthProvider,
  isAuthorizedAdmin,
} from '../lib/firebase/client';
import { useRouter } from '../lib/router';

type RoleFilter = 'All' | AccountRole;
type SortOrder = 'newest' | 'oldest';

const STATUS_OPTIONS: RegistrationStatus[] = ['New', 'Reviewed', 'Invited'];

function formatDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

function mapAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in was cancelled before completion.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Domain "${host}" is not yet authorized in Firebase Authentication. Add it under Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Google Sign-In is not enabled yet. Enable Google under Firebase Console → Authentication → Sign-in method.';
  }
  return 'Unable to complete Google sign-in. Please try again.';
}

export function AdminInboxPage() {
  const { navigate } = useRouter();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [records, setRecords] = useState<EarlyAccessRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('All');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [previewEmailOpen, setPreviewEmailOpen] = useState(false);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const authorized = isAuthorizedAdmin(user);

  // Track Firebase Auth readiness before any Realtime DB query
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to Realtime Database ONLY after auth is ready and user is on the admin allowlist
  useEffect(() => {
    if (!authReady || !authorized) {
      setRecords([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    if (earlyAccessRepository.subscribe) {
      const unsubscribe = earlyAccessRepository.subscribe(
        (liveRecords) => {
          setRecords(liveRecords);
          setLoading(false);
          setError(null);
        },
        (repoErr) => {
          setError(repoErr.message);
          setLoading(false);
        }
      );
      return () => unsubscribe();
    }

    let active = true;
    earlyAccessRepository
      .list()
      .then((list) => {
        if (!active) return;
        setRecords(list);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof EarlyAccessRepositoryError
            ? err.message
            : 'Unable to load early access registrations.'
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, authorized]);

  useEffect(() => {
    if (!confirmClearOpen && !previewEmailOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmClearOpen(false);
        setPreviewEmailOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmClearOpen, previewEmailOpen]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithPopup(firebaseAuth, googleAuthProvider);
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    setActionNotice(null);
    setError(null);
    setAuthBusy(true);
    try {
      await signOut(firebaseAuth);
    } catch {
      setAuthError('Unable to sign out right now. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSwitchAccount = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOut(firebaseAuth);
      await signInWithPopup(firebaseAuth, googleAuthProvider);
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const counts = useMemo(() => {
    let creators = 0;
    let brands = 0;
    for (const r of records) {
      if (r.role === 'Creator') creators += 1;
      else if (r.role === 'Brand') brands += 1;
    }
    return { total: records.length, creators, brands };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = records.filter((record) => {
      if (roleFilter !== 'All' && record.role !== roleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        record.email.toLowerCase().includes(q) ||
        record.name.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      const timeA = Date.parse(a.createdAt) || 0;
      const timeB = Date.parse(b.createdAt) || 0;
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [records, roleFilter, searchQuery, sortOrder]);

  const handleStatusChange = async (id: string, nextStatus: RegistrationStatus) => {
    setError(null);
    try {
      await earlyAccessRepository.updateStatus(id, nextStatus);
      setActionNotice(`Status updated to ${nextStatus}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update registration status.'
      );
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await earlyAccessRepository.deleteById(id);
      setActionNotice('Registration removed from Realtime Database.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete registration.');
    }
  };

  const handleConfirmClearAll = async () => {
    setError(null);
    try {
      await earlyAccessRepository.clearAll();
      setConfirmClearOpen(false);
      setActionNotice('All registrations cleared from Realtime Database.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to clear registrations.');
      setConfirmClearOpen(false);
    }
  };

  const handleResendWelcomeEmail = async (record: EarlyAccessRecord) => {
    setError(null);
    setActionNotice(null);
    setSendingEmailId(record.id);
    try {
      const result = await triggerWelcomeEmail({
        email: record.email,
        name: record.name,
        role: record.role,
        allowResend: true,
      });
      if (result.sent) {
        setActionNotice(`Welcome HTML email sent to ${record.email}.`);
      } else {
        setError(result.message);
      }
    } finally {
      setSendingEmailId(null);
    }
  };

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) return;
    const csv = serializeRecordsToCsv(filteredRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute('download', `collab-early-access-${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setActionNotice(`Exported ${filteredRecords.length} registration(s) to CSV.`);
  };

  return (
    <div className="min-h-[100svh] bg-[#080610] text-white flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#080610]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-6 lg:px-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="inline-flex items-center gap-2.5 text-white whitespace-nowrap shrink-0"
          >
            <CollabLogoMark size="nav" />
            <span className="text-[15px] font-semibold tracking-[0.22em]">
              {SITE_CONFIG.brandName}
            </span>
          </a>

          <div className="flex items-center gap-5 shrink-0">
            {authorized && user?.email && (
              <span className="hidden sm:inline text-xs text-[#AAA4B7] truncate max-w-[220px]">
                {user.email}
              </span>
            )}
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 text-xs text-[#AAA4B7] transition-colors hover:text-white whitespace-nowrap disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>Sign out</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 text-xs text-[#AAA4B7] transition-colors hover:text-white whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.7} />
              <span>Back to site</span>
            </button>
          </div>
        </div>
      </header>

      {/* =====================================================================
          STATE 1: AUTH CHECKING
      ====================================================================== */}
      {!authReady ? (
        <main className="flex-1 flex items-center justify-center px-6 py-24">
          <div className="flex items-center gap-3 text-sm text-[#AAA4B7]">
            <Loader2 className="w-4 h-4 animate-spin text-[#A348F5]" />
            <span>Verifying admin session…</span>
          </div>
        </main>
      ) : !user ? (
        /* ===================================================================
           STATE 2: SIGN IN WITH GOOGLE
        ==================================================================== */
        <main className="flex-1 flex items-center justify-center px-6 py-20">
          <div className="w-full max-w-md rounded-2xl border border-white/[0.09] bg-[#0D0818] p-8 sm:p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#A348F5]/35 bg-[#7928E8]/15 text-[#C34CFF]">
              <Lock className="w-5 h-5" strokeWidth={1.7} />
            </div>
            <p className="mt-6 text-[11px] font-medium tracking-[0.24em] text-[#A348F5] uppercase">
              PRIVATE ADMIN INBOX
            </p>
            <h1 className="mt-3 text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-white">
              Sign in to COLLAB Admin
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#AAA4B7]">
              Sign in with an authorized Google account to view and manage live early
              access registrations.
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/[0.08] px-3.5 py-3 text-left text-xs leading-relaxed text-rose-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authBusy}
              className="mt-8 w-full inline-flex items-center justify-center gap-3 rounded-full bg-white px-6 py-3.5 text-sm font-medium text-[#080610] transition-opacity hover:opacity-92 disabled:opacity-60"
            >
              {authBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Connecting to Google…</span>
                </>
              ) : (
                <>
                  <svg
                    className="w-4 h-4 shrink-0"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.14-4.06 1.14-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>
          </div>
        </main>
      ) : !authorized ? (
        /* ===================================================================
           STATE 3: SIGNED IN BUT NOT AUTHORIZED ADMIN
        ==================================================================== */
        <main className="flex-1 flex items-center justify-center px-6 py-20">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/25 bg-[#0D0818] p-8 sm:p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-rose-500/35 bg-rose-500/10 text-rose-300">
              <ShieldAlert className="w-5 h-5" strokeWidth={1.7} />
            </div>
            <p className="mt-6 text-[11px] font-medium tracking-[0.24em] text-rose-300 uppercase">
              ACCESS RESTRICTED
            </p>
            <h1 className="mt-3 text-2xl font-medium tracking-[-0.02em] text-white">
              Account not authorized
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#AAA4B7]">
              You are signed in as{' '}
              <span className="text-white">{user.email ?? 'an unknown account'}</span>,
              which is not on the COLLAB admin allowlist.
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/[0.08] px-3.5 py-3 text-left text-xs text-rose-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{authError}</span>
              </div>
            )}

            <div className="mt-8 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleSwitchAccount}
                disabled={authBusy}
                className="w-full rounded-full bg-gradient-to-r from-[#7928E8] to-[#A348F5] px-6 py-3 text-sm font-medium text-white transition-all hover:brightness-110 disabled:opacity-60"
              >
                Switch Google Account
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={authBusy}
                className="w-full rounded-full border border-white/12 px-6 py-3 text-xs text-[#AAA4B7] transition-colors hover:text-white"
              >
                Sign out
              </button>
            </div>
          </div>
        </main>
      ) : (
        /* ===================================================================
           STATE 4: AUTHORIZED ADMIN INBOX (LIVE REALTIME DB)
        ==================================================================== */
        <main className="mx-auto w-full max-w-6xl px-6 lg:px-8 py-12 lg:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-[11px] font-medium tracking-[0.24em] text-[#A348F5] uppercase">
                REALTIME DATABASE · ADMIN INBOX
              </p>
              <h1 className="mt-3 text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white">
                Early Access Inbox
              </h1>
              <p className="mt-2 text-sm text-[#AAA4B7]">
                Live registrations synced directly from Firebase Realtime Database.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewEmailOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#0D0818] px-3.5 py-2 text-xs font-medium text-[#AAA4B7] transition-colors hover:border-[#A348F5]/60 hover:text-white whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5 text-[#A348F5]" strokeWidth={1.7} />
                <span>Preview HTML Mail</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredRecords.length === 0}
                className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#0D0818] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:border-[#A348F5]/60 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#A348F5]" strokeWidth={1.7} />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                disabled={records.length === 0}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-500/25 bg-rose-500/[0.06] px-3.5 py-2 text-xs font-medium text-rose-200 transition-colors hover:border-rose-400/50 hover:bg-rose-500/15 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>Clear All</span>
              </button>
            </div>
          </div>

          {/* Summary Metrics Row */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0D0818]">
            <div className="px-6 py-5">
              <p className="text-xs text-[#AAA4B7]">Total registrations</p>
              <p className="mt-2 text-3xl font-medium tracking-tight text-white tabular-nums">
                {counts.total}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs text-[#AAA4B7]">Creators</p>
              <p className="mt-2 text-3xl font-medium tracking-tight text-white tabular-nums">
                {counts.creators}
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-xs text-[#AAA4B7]">Brands</p>
              <p className="mt-2 text-3xl font-medium tracking-tight text-white tabular-nums">
                {counts.brands}
              </p>
            </div>
          </div>

          {/* Error & Action Feedback */}
          {error && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/[0.08] px-4 py-3 text-xs leading-relaxed text-rose-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {actionNotice && (
            <div
              role="status"
              className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-[#A348F5]/30 bg-[#7928E8]/10 px-4 py-2.5 text-xs text-white/90"
            >
              <span>{actionNotice}</span>
              <button
                type="button"
                onClick={() => setActionNotice(null)}
                aria-label="Dismiss message"
                className="text-[#AAA4B7] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Search, Filter & Sort Controls */}
          <div className="mt-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#AAA4B7]/65"
                strokeWidth={1.6}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or email..."
                aria-label="Search registrations by name or email"
                className="w-full rounded-xl border border-white/[0.1] bg-[#0D0818] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-[#AAA4B7]/50 focus:border-[#A348F5] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="Filter by account type"
                className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0D0818] p-1"
              >
                {(['All', 'Creator', 'Brand'] as const).map((option) => {
                  const active = roleFilter === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setRoleFilter(option)}
                      className={`rounded-lg px-3 py-1.5 text-xs transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#7928E8] text-white font-medium'
                          : 'text-[#AAA4B7] hover:text-white'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
                }
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0D0818] px-3.5 py-2.5 text-xs text-[#AAA4B7] transition-colors hover:border-white/20 hover:text-white whitespace-nowrap"
              >
                <ArrowDownUp className="w-3.5 h-3.5 text-[#A348F5]" strokeWidth={1.7} />
                <span>Date: {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}</span>
              </button>
            </div>
          </div>

          {/* Registrations Table */}
          <div className="mt-6 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0D0818]">
            {loading ? (
              <div className="px-6 py-16 flex items-center justify-center gap-2.5 text-sm text-[#AAA4B7]">
                <Loader2 className="w-4 h-4 animate-spin text-[#A348F5]" />
                <span>Loading registrations from Realtime Database…</span>
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-base font-medium text-white">
                  {records.length === 0
                    ? 'No early access registrations yet.'
                    : 'No registrations match your current search or filter.'}
                </p>
                <p className="mt-2 text-xs text-[#AAA4B7]">
                  {records.length === 0
                    ? 'New signups submitted on /early-access will appear here automatically in real time.'
                    : 'Try clearing your search query or switching the account type filter.'}
                </p>
                {records.length === 0 && (
                  <button
                    type="button"
                    onClick={() => navigate('/early-access')}
                    className="mt-6 inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#7928E8] to-[#A348F5] px-5 py-2.5 text-xs font-medium text-white hover:brightness-110 transition-all"
                  >
                    Go to Early Access Form
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[11px] font-medium tracking-[0.14em] text-[#AAA4B7] uppercase">
                      <th className="py-3.5 px-5">Email</th>
                      <th className="py-3.5 px-4">Name</th>
                      <th className="py-3.5 px-4">Account Type</th>
                      <th className="py-3.5 px-4">Signup Date</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-sm">
                    {filteredRecords.map((record) => (
                      <tr
                        key={record.id}
                        className="transition-colors hover:bg-white/[0.02]"
                      >
                        <td className="py-4 px-5 font-medium text-white whitespace-nowrap">
                          {record.email}
                        </td>
                        <td className="py-4 px-4 text-[#AAA4B7] whitespace-nowrap">
                          {record.name || <span className="text-[#AAA4B7]/45">—</span>}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={
                              record.role === 'Creator'
                                ? 'text-[#C34CFF] text-xs font-medium'
                                : 'text-white/90 text-xs font-medium'
                            }
                          >
                            {record.role}
                          </span>
                        </td>
                        <td className="py-4 px-4 font-mono text-xs text-[#AAA4B7] tabular-nums whitespace-nowrap">
                          {formatDate(record.createdAt)}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <select
                            aria-label={`Status for ${record.email}`}
                            value={record.status}
                            onChange={(e) =>
                              handleStatusChange(
                                record.id,
                                e.target.value as RegistrationStatus
                              )
                            }
                            className="rounded-lg border border-white/[0.1] bg-[#080610] px-2.5 py-1 text-xs text-white focus:border-[#A348F5] focus:outline-none"
                          >
                            {STATUS_OPTIONS.map((status) => (
                              <option
                                key={status}
                                value={status}
                                className="bg-[#080610]"
                              >
                                {status}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleResendWelcomeEmail(record)}
                              disabled={sendingEmailId === record.id}
                              title="Send HTML pre-release welcome email"
                              aria-label={`Send welcome email to ${record.email}`}
                              className="inline-flex items-center justify-center rounded-lg p-2 text-[#AAA4B7] transition-colors hover:bg-[#7928E8]/20 hover:text-white disabled:opacity-50"
                            >
                              {sendingEmailId === record.id ? (
                                <Loader2 className="w-4 h-4 animate-spin text-[#A348F5]" />
                              ) : (
                                <Send className="w-4 h-4" strokeWidth={1.6} />
                              )}
                            </button>
                            <a
                              href={buildWelcomeMailtoHref({
                                email: record.email,
                                name: record.name,
                                role: record.role,
                              })}
                              title="Open in default mail app (mailto)"
                              aria-label={`Open mail app for ${record.email}`}
                              className="inline-flex items-center justify-center rounded-lg p-2 text-[#AAA4B7] transition-colors hover:bg-white/[0.06] hover:text-white"
                            >
                              <Mail className="w-4 h-4" strokeWidth={1.6} />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleDelete(record.id)}
                              aria-label={`Delete registration for ${record.email}`}
                              className="inline-flex items-center justify-center rounded-lg p-2 text-[#AAA4B7] transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                            >
                              <Trash2 className="w-4 h-4" strokeWidth={1.6} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      )}

      {/* Accessible Confirmation Dialog for Clear All */}
      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#0D0818] p-6 shadow-2xl">
            <h2 id="clear-dialog-title" className="text-lg font-medium text-white">
              Clear all early access registrations?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#AAA4B7]">
              This will permanently remove all{' '}
              <span className="text-white tabular-nums">{counts.total}</span>{' '}
              registration(s) from Firebase Realtime Database. Export a CSV first if you
              need a backup.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="rounded-lg border border-white/[0.12] px-4 py-2 text-xs font-medium text-[#AAA4B7] transition-colors hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-500"
              >
                Clear All Registrations
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Sandboxed HTML Email Template Preview Modal */}
      {previewEmailOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-email-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 sm:p-6 backdrop-blur-sm"
        >
          <div className="flex flex-col w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0D0818] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div>
                <h2 id="preview-email-title" className="text-sm font-medium text-white">
                  Pre-Release Welcome HTML Email Preview
                </h2>
                <p className="mt-0.5 text-xs text-[#AAA4B7]">
                  Subject: Welcome to COLLAB — You have been selected for pre-release
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewEmailOpen(false)}
                aria-label="Close preview"
                className="rounded-lg p-1.5 text-[#AAA4B7] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 bg-[#080610]">
              <iframe
                title="COLLAB Welcome Email HTML Preview"
                sandbox=""
                srcDoc={
                  buildWelcomeEmail(
                    {
                      email: 'creator@example.com',
                      name: 'Maya',
                      role: 'Creator',
                    },
                    typeof window !== 'undefined' ? window.location.origin : 'https://collab.in'
                  ).html
                }
                className="w-full h-[640px] border-0 bg-[#080610]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
