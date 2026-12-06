/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { MotionConfig } from 'motion/react';
import { AppRoute, RouterProvider, useRouter } from './lib/router';
import { AboutPage } from './pages/AboutPage';
import { AdminInboxPage } from './pages/AdminInboxPage';
import { BrandsPage } from './pages/BrandsPage';
import { CreatorsPage } from './pages/CreatorsPage';
import { EarlyAccessPage } from './pages/EarlyAccessPage';
import { HomePage } from './pages/HomePage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ProductPage } from './pages/ProductPage';
import { TermsPage } from './pages/TermsPage';

const PAGE_TITLES: Record<AppRoute, string> = {
  '/': 'COLLAB — Create together. Grow together.',
  '/product': 'Product — COLLAB',
  '/creators': 'For Creators — COLLAB',
  '/brands': 'For Brands — COLLAB',
  '/about': 'About — COLLAB',
  '/early-access': 'Join Early Access — COLLAB',
  '/admin': 'Local Inbox — COLLAB',
  '/privacy': 'Privacy Policy — COLLAB',
  '/terms': 'Terms & Conditions — COLLAB',
};

function AppRoutes() {
  const { route } = useRouter();

  useEffect(() => {
    document.title = PAGE_TITLES[route];
  }, [route]);

  switch (route) {
    case '/product':
      return <ProductPage />;
    case '/creators':
      return <CreatorsPage />;
    case '/brands':
      return <BrandsPage />;
    case '/about':
      return <AboutPage />;
    case '/early-access':
      return <EarlyAccessPage />;
    case '/admin':
      return <AdminInboxPage />;
    case '/privacy':
      return <PrivacyPage />;
    case '/terms':
      return <TermsPage />;
    default:
      return <HomePage />;
  }
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider>
        <AppRoutes />
      </RouterProvider>
    </MotionConfig>
  );
}
