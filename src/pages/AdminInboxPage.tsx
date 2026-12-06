import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  ArrowLeft,
  Download,
  Info,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CollabLogoMark } from '../components/CollabLogoMark';
import { SITE_CONFIG } from '../config/site';
import {
  AccountRole,
  EARLY_ACCESS_STORAGE_KEY,
  EarlyAccessRecord,
  EarlyAccessRepositoryError,
  RegistrationStatus,
  earlyAccessRepository,
  serializeRecordsToCsv,
} from '../lib/earlyAccess';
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

export function AdminInboxPage() {
  const { navigate } = useRouter();

  const [records, setRecords] = useState<EarlyAccessRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('All');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await earlyAccessRepository.list();
      setRecords(list);
    } catch (err) {
      if (err instanceof EarlyAccessRepositoryError) {
        setError(err.message);
      } else {
        setError('Unable to read registrations from Local Storage.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === EARLY_ACCESS_STORAGE_KEY) {
        loadRecords();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [loadRecords]);

  useEffect(() => {
    if (!confirmClearOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmClearOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmClearOpen]);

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
    try {
      const updated = await earlyAccessRepository.updateStatus(id, nextStatus);
      setRecords((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update registration status.'
      );
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await earlyAccessRepository.deleteById(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
      setActionNotice('Registration removed from this browser.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete registration.');
    }
  };

  const handleConfirmClearAll = async () => {
    try {
      await earlyAccessRepository.clearAll();
      setRecords([]);
      setConfirmClearOpen(false);
      setActionNotice('All local registrations cleared.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to clear registrations.');
      setConfirmClearOpen(false);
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
    <div className="min-h-[100svh] bg-[#080610] text-white">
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

          <div className="flex items-center gap-4 shrink-0">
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

      <main className="mx-auto max-w-6xl px-6 lg:px-8 py-12 lg:py-16">
        {/* Heading & Actions */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-[11px] font-medium tracking-[0.24em] text-[#A348F5] uppercase">
              LOCAL OWNER UTILITY · /ADMIN
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white">
              Early Access Inbox
            </h1>
            <p className="mt-2 text-sm text-[#AAA4B7]">
              Inspect, filter, and export registrations saved in this browser’s Local
              Storage.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadRecords}
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#0D0818] px-3.5 py-2 text-xs font-medium text-[#AAA4B7] transition-colors hover:border-white/25 hover:text-white whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.7} />
              <span>Refresh</span>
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

        {/* Transparent Local-Only & Security Limitation Notice */}
        <div className="mt-8 rounded-xl border border-white/[0.08] bg-[#0D0818] px-5 py-4 flex items-start gap-3.5">
          <Info
            className="w-4 h-4 shrink-0 mt-0.5 text-[#A348F5]"
            strokeWidth={1.7}
            aria-hidden="true"
          />
          <div className="text-xs leading-relaxed text-[#AAA4B7] space-y-1">
            <p className="text-white/90 font-medium">
              Temporary local-only testing inbox (not authenticated or cloud-synced)
            </p>
            <p>
              This route reads directly from{' '}
              <code className="font-mono text-white/85">
                localStorage[&quot;{EARLY_ACCESS_STORAGE_KEY}&quot;]
              </code>{' '}
              on this device and browser only. A frontend-only{' '}
              <code className="font-mono text-white/85">/admin</code> page is not
              private or access-controlled. In the next development phase, replacing{' '}
              <code className="font-mono text-white/85">
                LocalStorageEarlyAccessRepository
              </code>{' '}
              with Firebase Authentication and a cloud database will enable secure
              multi-device access without redesigning this interface.
            </p>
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
            className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/[0.08] px-4 py-3 text-xs text-rose-200"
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
            {/* Role Filter */}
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

            {/* Sort Toggle */}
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
            <div className="px-6 py-16 text-center text-sm text-[#AAA4B7]">
              Loading local registrations…
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-base font-medium text-white">
                {records.length === 0
                  ? 'No early access registrations in this browser yet.'
                  : 'No registrations match your current search or filter.'}
              </p>
              <p className="mt-2 text-xs text-[#AAA4B7]">
                {records.length === 0
                  ? 'Submit the early access form on the home page to see entries appear here.'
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
                            <option key={status} value={status} className="bg-[#080610]">
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleDelete(record.id)}
                          aria-label={`Delete registration for ${record.email}`}
                          className="inline-flex items-center justify-center rounded-lg p-2 text-[#AAA4B7] transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.6} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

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
              Clear all local registrations?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#AAA4B7]">
              This will permanently remove all{' '}
              <span className="text-white tabular-nums">{counts.total}</span>{' '}
              registration(s) stored in this browser’s Local Storage. Export a CSV first
              if you want a backup.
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
    </div>
  );
}
