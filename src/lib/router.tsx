import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AppRoute =
  | '/'
  | '/product'
  | '/creators'
  | '/brands'
  | '/about'
  | '/early-access'
  | '/admin'
  | '/privacy'
  | '/terms';

const KNOWN_ROUTES = new Set<AppRoute>([
  '/',
  '/product',
  '/creators',
  '/brands',
  '/about',
  '/early-access',
  '/admin',
  '/privacy',
  '/terms',
]);

function normalizePathname(pathname: string): AppRoute {
  const cleaned = (pathname.replace(/\/+$/, '') || '/') as AppRoute;
  return KNOWN_ROUTES.has(cleaned) ? cleaned : '/';
}

function readSearchParams(): URLSearchParams {
  if (typeof window === 'undefined') return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

interface RouterContextValue {
  route: AppRoute;
  searchParams: URLSearchParams;
  navigate: (to: AppRoute, options?: { query?: Record<string, string> }) => void;
}

const RouterContext = createContext<RouterContextValue>({
  route: '/',
  searchParams: new URLSearchParams(),
  navigate: () => {},
});

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? normalizePathname(window.location.pathname) : '/'
  );
  const [searchParams, setSearchParams] = useState<URLSearchParams>(() =>
    readSearchParams()
  );

  useEffect(() => {
    const handlePopState = () => {
      setRoute(normalizePathname(window.location.pathname));
      setSearchParams(readSearchParams());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback(
    (to: AppRoute, options?: { query?: Record<string, string> }) => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams();
      if (options?.query) {
        for (const [key, value] of Object.entries(options.query)) {
          if (value) params.set(key, value);
        }
      }
      const queryString = params.toString();
      const targetUrl = queryString ? `${to}?${queryString}` : to;

      if (window.location.pathname + window.location.search !== targetUrl) {
        window.history.pushState({}, '', targetUrl);
      }
      setRoute(to);
      setSearchParams(params);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

  return (
    <RouterContext.Provider value={{ route, searchParams, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter(): RouterContextValue {
  return useContext(RouterContext);
}
