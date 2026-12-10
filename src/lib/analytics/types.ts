export type DeviceType = 'Phone' | 'Tablet' | 'Desktop';

export type AnalyticsTimeRange = '1h' | '24h' | '7d' | '30d' | 'all';

export interface VisitorEnvironment {
  deviceType: DeviceType;
  deviceModel: string;
  browser: string;
  os: string;
  screen: string;
  referrer: string;
  utmSource: string;
  timezone: string;
  language: string;
}

export interface ActiveVisitorSession extends VisitorEnvironment {
  sessionId: string;
  visitorId: string;
  page: string;
  startedAt: number;
  lastSeen: number;
  pageViews: number;
}

export interface PageViewEvent extends VisitorEnvironment {
  id: string;
  visitorId: string;
  sessionId: string;
  page: string;
  timestamp: number;
}

export interface AnalyticsBreakdownRow {
  label: string;
  count: number;
  uniqueVisitors: number;
  percent: number;
}
