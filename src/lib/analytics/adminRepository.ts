import {
  limitToLast,
  onValue,
  orderByChild,
  query,
  ref,
  remove,
} from 'firebase/database';
import { realtimeDb } from '../firebase/client';
import {
  ActiveVisitorSession,
  AnalyticsBreakdownRow,
  AnalyticsTimeRange,
  PageViewEvent,
} from './types';

const ACTIVE_SESSIONS_PATH = 'web_analytics/active_sessions';
const EVENTS_PATH = 'web_analytics/events';
const MAX_FETCHED_EVENTS = 2500;
export const ACTIVE_SESSION_TTL_MS = 2 * 60 * 1000;

function isPermissionDenied(err: unknown): boolean {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return code.includes('permission_denied') || msg.includes('permission_denied') || msg.includes('permission denied');
}

function normalizeActiveSession(raw: unknown): ActiveVisitorSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.sessionId !== 'string' || typeof r.page !== 'string') return null;
  const deviceType =
    r.deviceType === 'Phone' || r.deviceType === 'Tablet' || r.deviceType === 'Desktop'
      ? r.deviceType
      : 'Desktop';

  return {
    sessionId: r.sessionId,
    visitorId: typeof r.visitorId === 'string' ? r.visitorId : r.sessionId,
    page: r.page,
    deviceType,
    deviceModel: typeof r.deviceModel === 'string' ? r.deviceModel : deviceType,
    browser: typeof r.browser === 'string' ? r.browser : 'Other',
    os: typeof r.os === 'string' ? r.os : 'Other',
    screen: typeof r.screen === 'string' ? r.screen : '—',
    referrer: typeof r.referrer === 'string' ? r.referrer : 'Direct',
    utmSource: typeof r.utmSource === 'string' ? r.utmSource : '',
    timezone: typeof r.timezone === 'string' ? r.timezone : 'UTC',
    language: typeof r.language === 'string' ? r.language : 'en',
    startedAt: typeof r.startedAt === 'number' ? r.startedAt : Date.now(),
    lastSeen: typeof r.lastSeen === 'number' ? r.lastSeen : Date.now(),
    pageViews: typeof r.pageViews === 'number' ? r.pageViews : 1,
  };
}

function normalizeEvent(raw: unknown): PageViewEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.page !== 'string' || typeof r.timestamp !== 'number') {
    return null;
  }
  const deviceType =
    r.deviceType === 'Phone' || r.deviceType === 'Tablet' || r.deviceType === 'Desktop'
      ? r.deviceType
      : 'Desktop';

  return {
    id: r.id,
    visitorId: typeof r.visitorId === 'string' ? r.visitorId : r.id,
    sessionId: typeof r.sessionId === 'string' ? r.sessionId : r.id,
    page: r.page,
    deviceType,
    deviceModel: typeof r.deviceModel === 'string' ? r.deviceModel : deviceType,
    browser: typeof r.browser === 'string' ? r.browser : 'Other',
    os: typeof r.os === 'string' ? r.os : 'Other',
    screen: typeof r.screen === 'string' ? r.screen : '—',
    referrer: typeof r.referrer === 'string' ? r.referrer : 'Direct',
    utmSource: typeof r.utmSource === 'string' ? r.utmSource : '',
    timezone: typeof r.timezone === 'string' ? r.timezone : 'UTC',
    language: typeof r.language === 'string' ? r.language : 'en',
    timestamp: r.timestamp,
  };
}

export function subscribeLiveSessions(
  onUpdate: (sessions: ActiveVisitorSession[]) => void,
  onError: (message: string, permissionDenied: boolean) => void
): () => void {
  const sessionsRef = ref(realtimeDb, ACTIVE_SESSIONS_PATH);
  return onValue(
    sessionsRef,
    (snapshot) => {
      const value = snapshot.val() as Record<string, unknown> | null;
      if (!value || typeof value !== 'object') {
        onUpdate([]);
        return;
      }
      const sessions = Object.values(value)
        .map(normalizeActiveSession)
        .filter((s): s is ActiveVisitorSession => s !== null)
        .sort((a, b) => b.lastSeen - a.lastSeen);
      onUpdate(sessions);
    },
    (err) => {
      const denied = isPermissionDenied(err);
      onError(
        denied
          ? 'Realtime Database rules need to be updated to enable web_analytics.'
          : 'Unable to subscribe to live visitor sessions.',
        denied
      );
    }
  );
}

export function subscribeAnalyticsEvents(
  onUpdate: (events: PageViewEvent[]) => void,
  onError: (message: string, permissionDenied: boolean) => void
): () => void {
  const eventsQuery = query(
    ref(realtimeDb, EVENTS_PATH),
    orderByChild('timestamp'),
    limitToLast(MAX_FETCHED_EVENTS)
  );
  return onValue(
    eventsQuery,
    (snapshot) => {
      const value = snapshot.val() as Record<string, unknown> | null;
      if (!value || typeof value !== 'object') {
        onUpdate([]);
        return;
      }
      const events = Object.values(value)
        .map(normalizeEvent)
        .filter((e): e is PageViewEvent => e !== null)
        .sort((a, b) => b.timestamp - a.timestamp);
      onUpdate(events);
    },
    (err) => {
      const denied = isPermissionDenied(err);
      onError(
        denied
          ? 'Realtime Database rules need to be updated to enable web_analytics.'
          : 'Unable to load web analytics events.',
        denied
      );
    }
  );
}

export async function clearAllAnalyticsData(): Promise<void> {
  await remove(ref(realtimeDb, 'web_analytics'));
}

export function getRangeStartTimestamp(range: AnalyticsTimeRange, now = Date.now()): number {
  switch (range) {
    case '1h':
      return now - 60 * 60 * 1000;
    case '24h':
      return now - 24 * 60 * 60 * 1000;
    case '7d':
      return now - 7 * 24 * 60 * 60 * 1000;
    case '30d':
      return now - 30 * 24 * 60 * 60 * 1000;
    default:
      return 0;
  }
}

export function computeBreakdown(
  events: PageViewEvent[],
  selector: (event: PageViewEvent) => string,
  maxItems = 8
): AnalyticsBreakdownRow[] {
  const total = events.length;
  if (total === 0) return [];

  const buckets = new Map<string, { count: number; visitors: Set<string> }>();
  for (const event of events) {
    const key = selector(event).trim() || 'Unknown';
    const current = buckets.get(key) ?? { count: 0, visitors: new Set<string>() };
    current.count += 1;
    current.visitors.add(event.visitorId);
    buckets.set(key, current);
  }

  return Array.from(buckets.entries())
    .map(([label, data]) => ({
      label,
      count: data.count,
      uniqueVisitors: data.visitors.size,
      percent: Math.round((data.count / total) * 1000) / 10,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, maxItems);
}

export interface TimelineBucket {
  label: string;
  views: number;
  visitors: number;
}

export function buildTrafficTimeline(
  events: PageViewEvent[],
  range: AnalyticsTimeRange,
  now = Date.now()
): TimelineBucket[] {
  let bucketCount = 12;
  let bucketMs = 5 * 60 * 1000; // 1h -> 12 x 5min
  let formatLabel = (ts: number) =>
    new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date(ts));

  if (range === '24h') {
    bucketCount = 24;
    bucketMs = 60 * 60 * 1000;
    formatLabel = (ts: number) =>
      new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).format(new Date(ts));
  } else if (range === '7d') {
    bucketCount = 7;
    bucketMs = 24 * 60 * 60 * 1000;
    formatLabel = (ts: number) =>
      new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(ts));
  } else if (range === '30d') {
    bucketCount = 15;
    bucketMs = 2 * 24 * 60 * 60 * 1000;
    formatLabel = (ts: number) =>
      new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(ts));
  } else if (range === 'all') {
    const oldest = events.length > 0 ? events[events.length - 1].timestamp : now - 7 * 24 * 60 * 60 * 1000;
    const span = Math.max(now - oldest, 24 * 60 * 60 * 1000);
    bucketCount = 12;
    bucketMs = Math.ceil(span / bucketCount);
    formatLabel = (ts: number) =>
      new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(ts));
  }

  const endAligned = now;
  const startAligned = endAligned - bucketCount * bucketMs;

  const buckets: Array<{ label: string; views: number; visitorSet: Set<string> }> = [];
  for (let i = 0; i < bucketCount; i += 1) {
    const bucketStart = startAligned + i * bucketMs;
    buckets.push({
      label: formatLabel(bucketStart),
      views: 0,
      visitorSet: new Set<string>(),
    });
  }

  for (const event of events) {
    if (event.timestamp < startAligned || event.timestamp > endAligned + bucketMs) continue;
    const idx = Math.min(
      bucketCount - 1,
      Math.max(0, Math.floor((event.timestamp - startAligned) / bucketMs))
    );
    buckets[idx].views += 1;
    buckets[idx].visitorSet.add(event.visitorId);
  }

  return buckets.map((b) => ({
    label: b.label,
    views: b.views,
    visitors: b.visitorSet.size,
  }));
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function serializeAnalyticsToCsv(events: PageViewEvent[]): string {
  const headers = [
    'Timestamp',
    'Page',
    'Device Type',
    'Device Model',
    'Browser',
    'OS',
    'Screen',
    'Referrer',
    'UTM Source',
    'Timezone',
    'Language',
    'Visitor ID',
    'Session ID',
  ];
  const rows = events.map((e) => [
    new Date(e.timestamp).toISOString(),
    e.page,
    e.deviceType,
    e.deviceModel,
    e.browser,
    e.os,
    e.screen,
    e.referrer,
    e.utmSource,
    e.timezone,
    e.language,
    e.visitorId,
    e.sessionId,
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

export const ANALYTICS_DATABASE_RULES_JSON = `{
  "rules": {
    ".read": false,
    ".write": false,
    "early_access": {
      ".read": "auth != null && auth.token.email_verified == true && (auth.token.email == 'lakshaypamnani2@gmail.com' || auth.token.email == 'diyaartani003@gmail.com')",
      ".write": "auth != null && auth.token.email_verified == true && (auth.token.email == 'lakshaypamnani2@gmail.com' || auth.token.email == 'diyaartani003@gmail.com')",
      ".indexOn": ["createdAt", "role", "status"],
      "$emailHash": {
        ".write": "(!data.exists() && newData.exists()) || (auth != null && auth.token.email_verified == true && (auth.token.email == 'lakshaypamnani2@gmail.com' || auth.token.email == 'diyaartani003@gmail.com'))",
        ".validate": "!newData.exists() || (newData.hasChildren(['id', 'name', 'email', 'role', 'createdAt', 'status']) && newData.child('id').isString() && newData.child('id').val() == $emailHash && newData.child('name').isString() && newData.child('name').val().length <= 120 && newData.child('email').isString() && newData.child('email').val().length >= 5 && newData.child('email').val().length <= 254 && (newData.child('role').val() == 'Creator' || newData.child('role').val() == 'Brand') && newData.child('createdAt').isString() && newData.child('createdAt').val().length <= 40 && ((!data.exists() && newData.child('status').val() == 'New') || (data.exists() && (newData.child('status').val() == 'New' || newData.child('status').val() == 'Reviewed' || newData.child('status').val() == 'Invited'))))",
        "$other": {
          ".validate": false
        }
      }
    },
    "web_analytics": {
      ".read": "auth != null && auth.token.email_verified == true && (auth.token.email == 'lakshaypamnani2@gmail.com' || auth.token.email == 'diyaartani003@gmail.com')",
      ".write": "auth != null && auth.token.email_verified == true && (auth.token.email == 'lakshaypamnani2@gmail.com' || auth.token.email == 'diyaartani003@gmail.com')",
      "active_sessions": {
        "$sessionId": {
          ".write": "$sessionId.length >= 8 && $sessionId.length <= 64",
          ".validate": "!newData.exists() || (newData.hasChildren(['sessionId', 'visitorId', 'page', 'deviceType', 'deviceModel', 'browser', 'os', 'screen', 'referrer', 'utmSource', 'timezone', 'language', 'startedAt', 'lastSeen', 'pageViews']) && newData.child('sessionId').isString() && newData.child('sessionId').val() == $sessionId && newData.child('visitorId').isString() && newData.child('visitorId').val().length <= 64 && newData.child('page').isString() && newData.child('page').val().length <= 120 && (newData.child('deviceType').val() == 'Phone' || newData.child('deviceType').val() == 'Tablet' || newData.child('deviceType').val() == 'Desktop') && newData.child('deviceModel').isString() && newData.child('deviceModel').val().length <= 48 && newData.child('browser').isString() && newData.child('browser').val().length <= 36 && newData.child('os').isString() && newData.child('os').val().length <= 36 && newData.child('screen').isString() && newData.child('screen').val().length <= 24 && newData.child('referrer').isString() && newData.child('referrer').val().length <= 80 && newData.child('utmSource').isString() && newData.child('utmSource').val().length <= 48 && newData.child('timezone').isString() && newData.child('timezone').val().length <= 64 && newData.child('language').isString() && newData.child('language').val().length <= 24 && newData.child('startedAt').isNumber() && newData.child('lastSeen').isNumber() && newData.child('pageViews').isNumber())",
          "$other": {
            ".validate": false
          }
        }
      },
      "events": {
        ".indexOn": ["timestamp"],
        "$eventId": {
          ".write": "(!data.exists() && newData.exists()) || (auth != null && auth.token.email_verified == true && (auth.token.email == 'lakshaypamnani2@gmail.com' || auth.token.email == 'diyaartani003@gmail.com'))",
          ".validate": "!newData.exists() || (newData.hasChildren(['id', 'visitorId', 'sessionId', 'page', 'deviceType', 'deviceModel', 'browser', 'os', 'screen', 'referrer', 'utmSource', 'timezone', 'language', 'timestamp']) && newData.child('id').isString() && newData.child('id').val() == $eventId && newData.child('visitorId').isString() && newData.child('visitorId').val().length <= 64 && newData.child('sessionId').isString() && newData.child('sessionId').val().length <= 64 && newData.child('page').isString() && newData.child('page').val().length <= 120 && (newData.child('deviceType').val() == 'Phone' || newData.child('deviceType').val() == 'Tablet' || newData.child('deviceType').val() == 'Desktop') && newData.child('deviceModel').isString() && newData.child('deviceModel').val().length <= 48 && newData.child('browser').isString() && newData.child('browser').val().length <= 36 && newData.child('os').isString() && newData.child('os').val().length <= 36 && newData.child('screen').isString() && newData.child('screen').val().length <= 24 && newData.child('referrer').isString() && newData.child('referrer').val().length <= 80 && newData.child('utmSource').isString() && newData.child('utmSource').val().length <= 48 && newData.child('timezone').isString() && newData.child('timezone').val().length <= 64 && newData.child('language').isString() && newData.child('language').val().length <= 24 && newData.child('timestamp').isNumber())",
          "$other": {
            ".validate": false
          }
        }
      }
    }
  }
}`;
