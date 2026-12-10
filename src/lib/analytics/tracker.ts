import { useEffect, useRef } from 'react';
import { onDisconnect, onValue, push, ref, remove, set } from 'firebase/database';
import { realtimeDb } from '../firebase/client';
import { ResolvedRoute } from '../router';
import { collectVisitorEnvironment } from './deviceDetector';
import { ActiveVisitorSession, PageViewEvent } from './types';

const VISITOR_STORAGE_KEY = 'collab_analytics_visitor_id_v1';
const SESSION_STORAGE_KEY = 'collab_analytics_session_id_v1';
const SESSION_START_KEY = 'collab_analytics_session_start_v1';
const HEARTBEAT_INTERVAL_MS = 30_000;

function generateId(prefix: string): string {
  const bytes = new Uint8Array(10);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`.slice(0, 40);
}

function getOrCreateVisitorId(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && existing.length >= 8 && existing.length <= 64) {
      return existing;
    }
    const next = generateId('v');
    window.localStorage.setItem(VISITOR_STORAGE_KEY, next);
    return next;
  } catch {
    return generateId('v');
  }
}

function getOrCreateSession(): { sessionId: string; startedAt: number } {
  try {
    const existingId = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    const existingStart = Number(window.sessionStorage.getItem(SESSION_START_KEY));
    if (
      existingId &&
      existingId.length >= 8 &&
      existingId.length <= 64 &&
      Number.isFinite(existingStart) &&
      existingStart > 0
    ) {
      return { sessionId: existingId, startedAt: existingStart };
    }
    const sessionId = generateId('s');
    const startedAt = Date.now();
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId);
    window.sessionStorage.setItem(SESSION_START_KEY, String(startedAt));
    return { sessionId, startedAt };
  } catch {
    return { sessionId: generateId('s'), startedAt: Date.now() };
  }
}

function normalizeTrackedPage(route: ResolvedRoute, pathname: string): string {
  if (route === '/404') {
    const cleaned = (pathname || '/404').replace(/[\r\n]/g, '').trim();
    return (cleaned || '/404').slice(0, 120);
  }
  return route;
}

export function useWebAnalyticsTracker(route: ResolvedRoute, pathname: string): void {
  const sessionInfoRef = useRef<{
    visitorId: string;
    sessionId: string;
    startedAt: number;
    pageViews: number;
    lastLoggedPath: string | null;
  } | null>(null);

  const envRef = useRef<ReturnType<typeof collectVisitorEnvironment> | null>(null);
  const currentPageRef = useRef<string>('/');

  const isAdminRoute = route === '/admin';
  const trackedPage = normalizeTrackedPage(route, pathname);
  currentPageRef.current = trackedPage;

  // Initialize session metadata once in browser
  if (typeof window !== 'undefined' && !sessionInfoRef.current) {
    const visitorId = getOrCreateVisitorId();
    const { sessionId, startedAt } = getOrCreateSession();
    sessionInfoRef.current = {
      visitorId,
      sessionId,
      startedAt,
      pageViews: 0,
      lastLoggedPath: null,
    };
  }

  if (typeof window !== 'undefined' && !envRef.current) {
    envRef.current = collectVisitorEnvironment();
  }

  // Real-time presence lifecycle (skipped on /admin so admin monitoring doesn't inflate live counts)
  useEffect(() => {
    if (typeof window === 'undefined' || !sessionInfoRef.current || !envRef.current) {
      return;
    }

    const sessionMeta = sessionInfoRef.current;
    const sessionRef = ref(
      realtimeDb,
      `web_analytics/active_sessions/${sessionMeta.sessionId}`
    );

    if (isAdminRoute) {
      remove(sessionRef).catch(() => {});
      return;
    }

    const writeActivePresence = () => {
      const env = envRef.current!;
      const now = Date.now();
      const payload: ActiveVisitorSession = {
        sessionId: sessionMeta.sessionId,
        visitorId: sessionMeta.visitorId,
        page: currentPageRef.current,
        deviceType: env.deviceType,
        deviceModel: env.deviceModel,
        browser: env.browser,
        os: env.os,
        screen: env.screen,
        referrer: env.referrer,
        utmSource: env.utmSource,
        timezone: env.timezone,
        language: env.language,
        startedAt: sessionMeta.startedAt,
        lastSeen: now,
        pageViews: Math.max(1, sessionMeta.pageViews),
      };
      set(sessionRef, payload).catch(() => {});
    };

    const connectedRef = ref(realtimeDb, '.info/connected');
    const unsubscribeConnected = onValue(connectedRef, (snap) => {
      if (snap.val() !== true) return;
      onDisconnect(sessionRef)
        .remove()
        .then(() => {
          writeActivePresence();
        })
        .catch(() => {});
    });

    const heartbeatTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        writeActivePresence();
      }
    }, HEARTBEAT_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        writeActivePresence();
      }
    };

    const handlePageHide = () => {
      remove(sessionRef).catch(() => {});
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      unsubscribeConnected();
      window.clearInterval(heartbeatTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [isAdminRoute]);

  // Log pageview event + update current page in active session on every route change
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      isAdminRoute ||
      !sessionInfoRef.current ||
      !envRef.current
    ) {
      return;
    }

    const sessionMeta = sessionInfoRef.current;
    const env = envRef.current;

    if (sessionMeta.lastLoggedPath === trackedPage) {
      return;
    }

    sessionMeta.lastLoggedPath = trackedPage;
    sessionMeta.pageViews += 1;

    const now = Date.now();
    const eventsRef = ref(realtimeDb, 'web_analytics/events');
    const newEventRef = push(eventsRef);
    const eventId = newEventRef.key;

    if (eventId) {
      const eventPayload: PageViewEvent = {
        id: eventId,
        visitorId: sessionMeta.visitorId,
        sessionId: sessionMeta.sessionId,
        page: trackedPage,
        deviceType: env.deviceType,
        deviceModel: env.deviceModel,
        browser: env.browser,
        os: env.os,
        screen: env.screen,
        referrer: env.referrer,
        utmSource: env.utmSource,
        timezone: env.timezone,
        language: env.language,
        timestamp: now,
      };
      set(newEventRef, eventPayload).catch(() => {});
    }

    const sessionRef = ref(
      realtimeDb,
      `web_analytics/active_sessions/${sessionMeta.sessionId}`
    );
    const presencePayload: ActiveVisitorSession = {
      sessionId: sessionMeta.sessionId,
      visitorId: sessionMeta.visitorId,
      page: trackedPage,
      deviceType: env.deviceType,
      deviceModel: env.deviceModel,
      browser: env.browser,
      os: env.os,
      screen: env.screen,
      referrer: env.referrer,
      utmSource: env.utmSource,
      timezone: env.timezone,
      language: env.language,
      startedAt: sessionMeta.startedAt,
      lastSeen: now,
      pageViews: sessionMeta.pageViews,
    };
    set(sessionRef, presencePayload).catch(() => {});
  }, [isAdminRoute, trackedPage]);
}
