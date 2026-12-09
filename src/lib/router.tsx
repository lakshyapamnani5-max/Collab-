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

export type ResolvedRoute = AppRoute | '/404';

const KNOWN_ROUTES = new Set<string>([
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

function resolvePathname(pathname: string): ResolvedRoute {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  return KNOWN_ROUTES.has(cleaned) ? (cleaned as AppRoute) : '/404';
}

function readSearchParams(): URLSearchParams {
  if (typeof window === 'undefined') return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

interface RouterContextValue {
  route: ResolvedRoute;
  pathname: string;
  searchParams: URLSearchParams;
  navigate: (to: AppRoute, options?: { query?: Record<string, string> }) => void;
}

const RouterContext = createContext<RouterContextValue>({
  route: '/',
  pathname: '/',
  searchParams: new URLSearchParams(),
  navigate: () => {},
});

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [route, setRoute] = useState<ResolvedRoute>(() =>
    typeof window !== 'undefined' ? resolvePathname(window.location.pathname) : '/'
  );
  const [searchParams, setSearchParams] = useState<URLSearchParams>(() =>
    readSearchParams()
  );

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
      setRoute(resolvePathname(window.location.pathname));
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
      setPathname(to);
      setRoute(to);
      setSearchParams(params);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

  return (
    <RouterContext.Provider value={{ route, pathname, searchParams, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter(): RouterContextValue {
  return useContext(RouterContext);
}
