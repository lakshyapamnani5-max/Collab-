import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Check,
  Copy,
  Cpu,
  Download,
  FileText,
  Globe,
  Loader2,
  Monitor,
  Radio,
  Share2,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
import {
  ACTIVE_SESSION_TTL_MS,
  ANALYTICS_DATABASE_RULES_JSON,
  buildTrafficTimeline,
  clearAllAnalyticsData,
  computeBreakdown,
  getRangeStartTimestamp,
  serializeAnalyticsToCsv,
} from '../lib/analytics/adminRepository';
import {
  ActiveVisitorSession,
  AnalyticsBreakdownRow,
  AnalyticsTimeRange,
  DeviceType,
  PageViewEvent,
} from '../lib/analytics/types';

interface AdminAnalyticsPanelProps {
  activeSessions: ActiveVisitorSession[];
  events: PageViewEvent[];
  loading: boolean;
  error: string | null;
  permissionDenied: boolean;
  totalSignups: number;
  onNotice: (message: string) => void;
  onError: (message: string) => void;
}

const TIME_RANGES: ReadonlyArray<{ id: AnalyticsTimeRange; label: string }> = [
  { id: '1h', label: 'Last 1h' },
  { id: '24h', label: '24h' },
  { id: '7d', label: '7d' },
  { id: '30d', label: '30d' },
  { id: 'all', label: 'All Time' },
];

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes < 60) return `${minutes}m ${seconds}s`;
  const hours = Math.floor(minutes / 60);
  const remMinutes = minutes % 60;
  return `${hours}h ${remMinutes}m`;
}

function formatRelativeTime(ts: number, now: number): string {
  const diffSec = Math.max(0, Math.floor((now - ts) / 1000));
  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

function DeviceIcon({ type }: { type: DeviceType }) {
  if (type === 'Phone') {
    return <Smartphone className="w-3.5 h-3.5 text-[#C34CFF] shrink-0" strokeWidth={1.7} />;
  }
  if (type === 'Tablet') {
    return <Tablet className="w-3.5 h-3.5 text-[#A348F5] shrink-0" strokeWidth={1.7} />;
  }
  return <Monitor className="w-3.5 h-3.5 text-[#AAA4B7] shrink-0" strokeWidth={1.7} />;
}

interface BreakdownCardProps {
  title: string;
  icon: React.ReactNode;
  rows: AnalyticsBreakdownRow[];
  emptyText: string;
  headerRight?: React.ReactNode;
}

function BreakdownCard({
  title,
  icon,
  rows,
  emptyText,
  headerRight,
}: BreakdownCardProps) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0D0818] p-5 flex flex-col">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[#A348F5] shrink-0">{icon}</span>
          <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-white truncate">
            {title}
          </h3>
        </div>
        {headerRight}
      </div>

      {rows.length === 0 ? (
        <div className="py-10 text-center text-xs text-[#AAA4B7]/70">{emptyText}</div>
      ) : (
        <div className="mt-4 space-y-3">
          {rows.map((row) => (
            <div key={row.label} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-white/90 truncate font-medium" title={row.label}>
                  {row.label}
                </span>
                <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                  <span className="text-white">{row.count}</span>
                  <span className="text-[11px] text-[#AAA4B7] w-11 text-right">
                    {row.percent.toFixed(row.percent % 1 === 0 ? 0 : 1)}%
                  </span>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7928E8] via-[#A348F5] to-[#C34CFF] transition-all duration-300"
                  style={{ width: `${Math.max(4, Math.min(100, row.percent))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminAnalyticsPanel({
  activeSessions,
  events,
  loading,
  error,
  permissionDenied,
  totalSignups,
  onNotice,
  onError,
}: AdminAnalyticsPanelProps) {
  const [range, setRange] = useState<AnalyticsTimeRange>('24h');
  const [deviceView, setDeviceView] = useState<'type' | 'model'>('type');
  const [geoView, setGeoView] = useState<'timezone' | 'screen'>('timezone');
  const [hoveredBucket, setHoveredBucket] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [copiedRules, setCopiedRules] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  // Tick every 5s so live session durations and stale-session filtering stay fresh
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  const liveNowSessions = useMemo(
    () => activeSessions.filter((s) => now - s.lastSeen <= ACTIVE_SESSION_TTL_MS),
    [activeSessions, now]
  );

  const liveDeviceSplit = useMemo(() => {
    let phones = 0;
    let tablets = 0;
    let desktops = 0;
    for (const s of liveNowSessions) {
      if (s.deviceType === 'Phone') phones += 1;
      else if (s.deviceType === 'Tablet') tablets += 1;
      else desktops += 1;
    }
    return { phones, tablets, desktops };
  }, [liveNowSessions]);

  const filteredEvents = useMemo(() => {
    const startTs = getRangeStartTimestamp(range, now);
    if (startTs === 0) return events;
    return events.filter((e) => e.timestamp >= startTs);
  }, [events, range, now]);

  const summary = useMemo(() => {
    const visitorSet = new Set<string>();
    const sessionSet = new Set<string>();
    let mobileViews = 0;

    for (const ev of filteredEvents) {
      visitorSet.add(ev.visitorId);
      sessionSet.add(ev.sessionId);
      if (ev.deviceType === 'Phone' || ev.deviceType === 'Tablet') {
        mobileViews += 1;
      }
    }

    const totalViews = filteredEvents.length;
    const uniqueVisitors = visitorSet.size;
    const totalSessions = sessionSet.size;
    const pagesPerSession =
      totalSessions > 0 ? (totalViews / totalSessions).toFixed(1) : '0.0';
    const mobileShare =
      totalViews > 0 ? Math.round((mobileViews / totalViews) * 100) : 0;

    // Overall conversion rate based on all-time unique visitors vs signups
    const allTimeVisitors = new Set(events.map((e) => e.visitorId)).size;
    const conversionRate =
      allTimeVisitors > 0
        ? Math.min(100, (totalSignups / allTimeVisitors) * 100).toFixed(1)
        : null;

    return {
      totalViews,
      uniqueVisitors,
      totalSessions,
      pagesPerSession,
      mobileShare,
      conversionRate,
    };
  }, [filteredEvents, events, totalSignups]);

  const timeline = useMemo(
    () => buildTrafficTimeline(filteredEvents, range, now),
    [filteredEvents, range, now]
  );

  const maxTimelineViews = useMemo(
    () => Math.max(1, ...timeline.map((b) => b.views)),
    [timeline]
  );

  const pageBreakdown = useMemo(
    () => computeBreakdown(filteredEvents, (e) => e.page, 10),
    [filteredEvents]
  );
  const deviceTypeBreakdown = useMemo(
    () => computeBreakdown(filteredEvents, (e) => e.deviceType, 4),
    [filteredEvents]
  );
  const deviceModelBreakdown = useMemo(
    () => computeBreakdown(filteredEvents, (e) => e.deviceModel, 8),
    [filteredEvents]
  );
  const browserBreakdown = useMemo(
    () => computeBreakdown(filteredEvents, (e) => e.browser, 8),
    [filteredEvents]
  );
  const osBreakdown = useMemo(
    () => computeBreakdown(filteredEvents, (e) => e.os, 8),
    [filteredEvents]
  );
  const referrerBreakdown = useMemo(
    () => computeBreakdown(filteredEvents, (e) => e.referrer, 8),
    [filteredEvents]
  );
  const timezoneBreakdown = useMemo(
    () => computeBreakdown(filteredEvents, (e) => e.timezone, 8),
    [filteredEvents]
  );
  const screenBreakdown = useMemo(
    () => computeBreakdown(filteredEvents, (e) => e.screen, 8),
    [filteredEvents]
  );

  const recentEvents = useMemo(() => filteredEvents.slice(0, 25), [filteredEvents]);

  const handleCopyRules = async () => {
    try {
      await navigator.clipboard.writeText(ANALYTICS_DATABASE_RULES_JSON);
      setCopiedRules(true);
      onNotice('Updated Firebase Realtime Database rules copied to clipboard.');
      setTimeout(() => setCopiedRules(false), 2000);
    } catch {
      onError('Could not copy database rules to clipboard.');
    }
  };

  const handleExportCsv = () => {
    if (filteredEvents.length === 0) return;
    const csv = serializeAnalyticsToCsv(filteredEvents);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute('download', `collab-web-analytics-${range}-${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotice(`Exported ${filteredEvents.length} pageview event(s) to CSV.`);
  };

  const handleConfirmClear = async () => {
    setClearing(true);
    try {
      await clearAllAnalyticsData();
      setConfirmClearOpen(false);
      onNotice('Web analytics history cleared from Realtime Database.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to clear web analytics.');
      setConfirmClearOpen(false);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Row & Time Range Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.24em] text-[#A348F5] uppercase">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <span>REALTIME TELEMETRY · LIVE WEB ANALYTICS</span>
          </div>
          <h1 className="mt-3 text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white">
            Web Analytics
          </h1>
          <p className="mt-2 text-sm text-[#AAA4B7]">
            Live active visitors, pages, phones, browsers, operating systems, and traffic
            sources in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Analytics time range"
            className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0D0818] p-1"
          >
            {TIME_RANGES.map((item) => {
              const active = range === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRange(item.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#7928E8] text-white font-medium'
                      : 'text-[#AAA4B7] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredEvents.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#0D0818] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:border-[#A348F5]/60 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#A348F5]" strokeWidth={1.7} />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            disabled={events.length === 0 && activeSessions.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-500/25 bg-rose-500/[0.06] px-3.5 py-2 text-xs font-medium text-rose-200 transition-colors hover:border-rose-400/50 hover:bg-rose-500/15 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.7} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Permission / Rules Setup Callout (only if Firebase rules not published yet) */}
      {permissionDenied && (
        <div
          role="alert"
          className="rounded-2xl border border-[#C34CFF]/35 bg-[#7928E8]/10 p-5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 text-[#C34CFF] mt-0.5" />
              <div>
                <h2 className="text-sm font-medium text-white">
                  Publish updated Realtime Database Rules to activate Live Analytics
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#AAA4B7]">
                  Your Firebase project <span className="text-white">collab-75e8f</span>{' '}
                  blocked access to <code className="text-[#C34CFF]">web_analytics</code>.
                  Copy the updated rules below and paste them in{' '}
                  <span className="text-white">
                    Firebase Console → Realtime Database → Rules → Publish
                  </span>
                  .
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyRules}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#7928E8] to-[#A348F5] px-4 py-2 text-xs font-medium text-white hover:brightness-110 transition-all shrink-0"
            >
              {copiedRules ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Rules Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Updated Rules</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {error && !permissionDenied && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/[0.08] px-4 py-3 text-xs leading-relaxed text-rose-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Hero KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0D0818]">
        <div className="px-6 py-5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#AAA4B7]">Live Now</p>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Active
            </span>
          </div>
          <p className="mt-2 text-3xl font-medium tracking-tight text-white tabular-nums">
            {liveNowSessions.length}
          </p>
          <p className="mt-1.5 text-[11px] text-[#AAA4B7] tabular-nums">
            {liveDeviceSplit.phones} Phone · {liveDeviceSplit.desktops} Desktop
            {liveDeviceSplit.tablets > 0 ? ` · ${liveDeviceSplit.tablets} Tablet` : ''}
          </p>
        </div>

        <div className="px-6 py-5">
          <p className="text-xs text-[#AAA4B7]">Page Views</p>
          <p className="mt-2 text-3xl font-medium tracking-tight text-white tabular-nums">
            {summary.totalViews}
          </p>
          <p className="mt-1.5 text-[11px] text-[#AAA4B7] tabular-nums">
            {summary.pagesPerSession} pages / session
          </p>
        </div>

        <div className="px-6 py-5">
          <p className="text-xs text-[#AAA4B7]">Unique Visitors</p>
          <p className="mt-2 text-3xl font-medium tracking-tight text-white tabular-nums">
            {summary.uniqueVisitors}
          </p>
          <p className="mt-1.5 text-[11px] text-[#AAA4B7] tabular-nums">
            {summary.totalSessions} session{summary.totalSessions === 1 ? '' : 's'}
          </p>
        </div>

        <div className="px-6 py-5">
          <p className="text-xs text-[#AAA4B7]">Mobile Share</p>
          <p className="mt-2 text-3xl font-medium tracking-tight text-white tabular-nums">
            {summary.mobileShare}%
          </p>
          <p className="mt-1.5 text-[11px] text-[#AAA4B7] tabular-nums">
            {summary.conversionRate !== null
              ? `${summary.conversionRate}% signup conversion`
              : 'Waiting for traffic'}
          </p>
        </div>
      </div>

      {/* LIVE NOW: Active Visitors Table */}
      <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0D0818]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Radio className="w-4 h-4 text-emerald-400" strokeWidth={1.8} />
            <h2 className="text-sm font-medium text-white">
              Live Visitors Right Now ({liveNowSessions.length})
            </h2>
          </div>
          <span className="text-[11px] text-[#AAA4B7]">
            Updates automatically as visitors browse or leave
          </span>
        </div>

        {loading ? (
          <div className="px-6 py-12 flex items-center justify-center gap-2.5 text-sm text-[#AAA4B7]">
            <Loader2 className="w-4 h-4 animate-spin text-[#A348F5]" />
            <span>Connecting to live analytics stream…</span>
          </div>
        ) : liveNowSessions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-white">
              No active public visitors right now.
            </p>
            <p className="mt-1.5 text-xs text-[#AAA4B7]">
              Open any public page (like <code className="text-[#C34CFF]">/</code> or{' '}
              <code className="text-[#C34CFF]">/early-access</code>) on your phone or in
              another tab to see live presence appear instantly.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium tracking-[0.14em] text-[#AAA4B7] uppercase">
                  <th className="py-3 px-5">Live Page</th>
                  <th className="py-3 px-4">Device / Phone</th>
                  <th className="py-3 px-4">Browser</th>
                  <th className="py-3 px-4">OS</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Screen &amp; Region</th>
                  <th className="py-3 px-5 text-right">Time on Site</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {liveNowSessions.map((session) => (
                  <tr
                    key={session.sessionId}
                    className="transition-colors hover:bg-white/[0.02]"
                  >
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                        <span className="font-mono font-medium text-white">
                          {session.page}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 text-white/90">
                        <DeviceIcon type={session.deviceType} />
                        <span>{session.deviceModel}</span>
                        <span className="text-[#AAA4B7]/60">({session.deviceType})</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-white/85 whitespace-nowrap">
                      {session.browser}
                    </td>
                    <td className="py-3.5 px-4 text-[#AAA4B7] whitespace-nowrap">
                      {session.os}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="text-[#C34CFF] font-medium">
                        {session.referrer}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#AAA4B7] whitespace-nowrap">
                      <span className="font-mono text-[11px]">{session.screen}</span>
                      <span className="mx-1.5 text-white/20">·</span>
                      <span>{session.timezone}</span>
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono text-white/90 tabular-nums whitespace-nowrap">
                      {formatDuration(now - session.startedAt)}
                      <span className="ml-2 text-[11px] text-[#AAA4B7]">
                        ({session.pageViews}p)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Traffic Timeline Chart */}
      <section className="rounded-xl border border-white/[0.08] bg-[#0D0818] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/[0.06]">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#A348F5]" strokeWidth={1.7} />
            <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-white">
              Traffic Over Time
            </h2>
          </div>
          <div className="text-xs text-[#AAA4B7] font-mono tabular-nums">
            {hoveredBucket !== null && timeline[hoveredBucket] ? (
              <span>
                <span className="text-white">{timeline[hoveredBucket].label}</span> ·{' '}
                <span className="text-[#C34CFF]">
                  {timeline[hoveredBucket].views} views
                </span>{' '}
                · {timeline[hoveredBucket].visitors} visitors
              </span>
            ) : (
              <span>Hover any bar for interval details</span>
            )}
          </div>
        </div>

        <div className="mt-5 h-44 flex items-end gap-1.5 sm:gap-2 pt-4">
          {timeline.map((bucket, idx) => {
            const heightPct =
              bucket.views > 0 ? Math.max(8, Math.round((bucket.views / maxTimelineViews) * 100)) : 2;
            const isHovered = hoveredBucket === idx;
            return (
              <div
                key={`${bucket.label}-${idx}`}
                onMouseEnter={() => setHoveredBucket(idx)}
                onMouseLeave={() => setHoveredBucket(null)}
                className="flex-1 h-full flex flex-col justify-end items-center gap-2 group cursor-default min-w-0"
              >
                <div className="w-full flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-md transition-all duration-200 ${
                      bucket.views === 0
                        ? 'bg-white/[0.05]'
                        : isHovered
                          ? 'bg-gradient-to-t from-[#7928E8] via-[#A348F5] to-[#E07BFF]'
                          : 'bg-gradient-to-t from-[#7928E8]/80 via-[#A348F5]/90 to-[#C34CFF]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-[#AAA4B7]/75 truncate max-w-full">
                  {timeline.length <= 15 || idx % 3 === 0 || idx === timeline.length - 1
                    ? bucket.label
                    : ''}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6 Analytical Breakdown Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <BreakdownCard
          title="Top Pages"
          icon={<FileText className="w-4 h-4" strokeWidth={1.7} />}
          rows={pageBreakdown}
          emptyText="No page views recorded in this range."
        />

        <BreakdownCard
          title={deviceView === 'type' ? 'Devices' : 'Phone & Device Models'}
          icon={<Smartphone className="w-4 h-4" strokeWidth={1.7} />}
          rows={deviceView === 'type' ? deviceTypeBreakdown : deviceModelBreakdown}
          emptyText="No device data recorded yet."
          headerRight={
            <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#080610] p-0.5">
              <button
                type="button"
                onClick={() => setDeviceView('type')}
                className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  deviceView === 'type'
                    ? 'bg-[#7928E8] text-white'
                    : 'text-[#AAA4B7] hover:text-white'
                }`}
              >
                Type
              </button>
              <button
                type="button"
                onClick={() => setDeviceView('model')}
                className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  deviceView === 'model'
                    ? 'bg-[#7928E8] text-white'
                    : 'text-[#AAA4B7] hover:text-white'
                }`}
              >
                Models
              </button>
            </div>
          }
        />

        <BreakdownCard
          title="Browsers"
          icon={<Globe className="w-4 h-4" strokeWidth={1.7} />}
          rows={browserBreakdown}
          emptyText="No browser data recorded yet."
        />

        <BreakdownCard
          title="Operating Systems"
          icon={<Cpu className="w-4 h-4" strokeWidth={1.7} />}
          rows={osBreakdown}
          emptyText="No OS data recorded yet."
        />

        <BreakdownCard
          title="Traffic Sources"
          icon={<Share2 className="w-4 h-4" strokeWidth={1.7} />}
          rows={referrerBreakdown}
          emptyText="No referrer data recorded yet."
        />

        <BreakdownCard
          title={geoView === 'timezone' ? 'Regions / Timezones' : 'Screen Resolutions'}
          icon={<Monitor className="w-4 h-4" strokeWidth={1.7} />}
          rows={geoView === 'timezone' ? timezoneBreakdown : screenBreakdown}
          emptyText="No screen or region data recorded yet."
          headerRight={
            <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#080610] p-0.5">
              <button
                type="button"
                onClick={() => setGeoView('timezone')}
                className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  geoView === 'timezone'
                    ? 'bg-[#7928E8] text-white'
                    : 'text-[#AAA4B7] hover:text-white'
                }`}
              >
                Region
              </button>
              <button
                type="button"
                onClick={() => setGeoView('screen')}
                className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  geoView === 'screen'
                    ? 'bg-[#7928E8] text-white'
                    : 'text-[#AAA4B7] hover:text-white'
                }`}
              >
                Screen
              </button>
            </div>
          }
        />
      </section>

      {/* Live Recent Pageviews Feed */}
      <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0D0818]">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <h2 className="text-sm font-medium text-white">Recent Page Visits</h2>
          <span className="text-[11px] text-[#AAA4B7] font-mono tabular-nums">
            Showing latest {recentEvents.length} of {filteredEvents.length}
          </span>
        </div>

        {recentEvents.length === 0 ? (
          <div className="px-6 py-12 text-center text-xs text-[#AAA4B7]">
            No page visits recorded in this time window yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium tracking-[0.14em] text-[#AAA4B7] uppercase">
                  <th className="py-3 px-5">When</th>
                  <th className="py-3 px-4">Page</th>
                  <th className="py-3 px-4">Device</th>
                  <th className="py-3 px-4">Browser</th>
                  <th className="py-3 px-4">OS</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-5 text-right">Screen / Region</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {recentEvents.map((ev) => (
                  <tr
                    key={ev.id}
                    className="transition-colors hover:bg-white/[0.02]"
                  >
                    <td className="py-3 px-5 font-mono text-[11px] text-[#AAA4B7] whitespace-nowrap">
                      {formatRelativeTime(ev.timestamp, now)}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-white whitespace-nowrap">
                      {ev.page}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 text-white/90">
                        <DeviceIcon type={ev.deviceType} />
                        <span>{ev.deviceModel}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-white/85 whitespace-nowrap">
                      {ev.browser}
                    </td>
                    <td className="py-3 px-4 text-[#AAA4B7] whitespace-nowrap">
                      {ev.os}
                    </td>
                    <td className="py-3 px-4 text-[#C34CFF] whitespace-nowrap">
                      {ev.referrer}
                    </td>
                    <td className="py-3 px-5 text-right text-[#AAA4B7] whitespace-nowrap">
                      <span className="font-mono text-[11px]">{ev.screen}</span>
                      <span className="mx-1.5 text-white/20">·</span>
                      <span>{ev.timezone}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Reset Analytics Confirmation Modal */}
      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-analytics-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#0D0818] p-6 shadow-2xl">
            <h2 id="clear-analytics-title" className="text-lg font-medium text-white">
              Reset all web analytics data?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#AAA4B7]">
              This will permanently remove all recorded pageviews and live session logs from
              Firebase Realtime Database. Export a CSV first if you want a backup.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={clearing}
                onClick={() => setConfirmClearOpen(false)}
                className="rounded-lg border border-white/[0.12] px-4 py-2 text-xs font-medium text-[#AAA4B7] transition-colors hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={handleConfirmClear}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-500 disabled:opacity-50"
              >
                {clearing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Reset Analytics</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
