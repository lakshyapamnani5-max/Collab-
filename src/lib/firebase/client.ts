import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, User, getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import rawConfig from './firebase-config.json';

const resolvedDatabaseUrl =
  (import.meta.env.VITE_FIREBASE_DATABASE_URL as string | undefined)?.trim() ||
  rawConfig.databaseURL;

const firebaseConfig = {
  ...rawConfig,
  databaseURL: resolvedDatabaseUrl,
};

export const firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const firebaseAuth = getAuth(firebaseApp);

export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({
  prompt: 'select_account',
});

export const realtimeDb = getDatabase(firebaseApp, resolvedDatabaseUrl);

// Initialize Analytics only in supported browser environments so SSR/strict privacy browsers never fail
if (typeof window !== 'undefined') {
  isAnalyticsSupported()
    .then((supported) => {
      if (supported) {
        getAnalytics(firebaseApp);
      }
    })
    .catch(() => {
      // Analytics is optional; ignore if blocked by browser privacy settings
    });
}

export const ADMIN_ALLOWLIST = [
  'lakshaypamnani2@gmail.com',
  'diyaartani003@gmail.com',
] as const;

const ADMIN_ALLOWLIST_SET = new Set<string>(
  ADMIN_ALLOWLIST.map((email) => email.toLowerCase())
);

export function isAuthorizedAdmin(user: User | null): boolean {
  if (!user || !user.email || !user.emailVerified) {
    return false;
  }
  return ADMIN_ALLOWLIST_SET.has(user.email.trim().toLowerCase());
}
