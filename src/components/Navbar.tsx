import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SITE_CONFIG } from '../config/site';
import { AppRoute, useRouter } from '../lib/router';
import { CollabLogoMark } from './CollabLogoMark';

const NAV_ITEMS: ReadonlyArray<{ label: string; to: AppRoute }> = [
  { label: 'Product', to: '/product' },
  { label: 'Creators', to: '/creators' },
  { label: 'Brands', to: '/brands' },
  { label: 'About', to: '/about' },
];

export function Navbar() {
  const { route, navigate } = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [route]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, to: AppRoute) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigate(to);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-colors duration-300 ${
        scrolled || mobileMenuOpen || route !== '/'
          ? 'bg-[#080610]/84 backdrop-blur-md border-b border-white/[0.06]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6 lg:px-8">
        {/* Zone 1: Brand mark + wordmark */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="inline-flex items-center gap-2.5 text-white whitespace-nowrap shrink-0"
          aria-label="COLLAB Home"
        >
          <CollabLogoMark size="nav" priority />
          <span className="text-[15px] font-semibold tracking-[0.22em] text-white">
            {SITE_CONFIG.brandName}
          </span>
        </a>

        {/* Zone 2: Desktop Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm"
        >
          {NAV_ITEMS.map((item) => {
            const active = route === item.to;
            return (
              <a
                key={item.to}
                href={item.to}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, item.to)}
                className={`relative whitespace-nowrap shrink-0 py-1 transition-colors duration-200 ${
                  active ? 'text-white font-medium' : 'text-[#AAA4B7] hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-px bg-[#A348F5]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Desktop Primary Action & Mobile Compact Menu Trigger */}
        <div className="flex items-center shrink-0">
          <a
            href="/early-access"
            onClick={(e) => handleLinkClick(e, '/early-access')}
            aria-current={route === '/early-access' ? 'page' : undefined}
            className={`hidden md:inline-flex items-center justify-center rounded-full border px-5 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-all duration-200 ${
              route === '/early-access'
                ? 'border-[#A348F5] bg-[#7928E8]/30'
                : 'border-white/15 bg-white/[0.04] hover:border-[#A348F5]/70 hover:bg-[#7928E8]/20'
            }`}
          >
            Join Early Access
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex md:hidden items-center justify-center w-11 h-11 -mr-2 rounded-full text-white/85 hover:text-white transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" strokeWidth={1.6} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.6} />
            )}
          </button>
        </div>
      </div>

      {/* Minimal Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden border-t border-white/[0.06] bg-[#080610]/96 backdrop-blur-xl"
          >
            <nav
              aria-label="Mobile navigation"
              className="mx-auto flex max-w-6xl flex-col px-6 py-6 gap-1"
            >
              <a
                href="/"
                aria-current={route === '/' ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, '/')}
                className={`py-3 text-base border-b border-white/[0.05] transition-colors ${
                  route === '/' ? 'text-white font-medium' : 'text-[#AAA4B7] hover:text-white'
                }`}
              >
                Home
              </a>
              {NAV_ITEMS.map((item) => {
                const active = route === item.to;
                return (
                  <a
                    key={item.to}
                    href={item.to}
                    aria-current={active ? 'page' : undefined}
                    onClick={(e) => handleLinkClick(e, item.to)}
                    className={`py-3 text-base border-b border-white/[0.05] last:border-b-0 transition-colors ${
                      active ? 'text-white font-medium' : 'text-[#AAA4B7] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
              <div className="pt-5">
                <a
                  href="/early-access"
                  onClick={(e) => handleLinkClick(e, '/early-access')}
                  className="block w-full text-center rounded-full bg-gradient-to-r from-[#7928E8] to-[#A348F5] py-3.5 px-6 text-sm font-medium text-white transition-opacity hover:opacity-95"
                >
                  Join Early Access →
                </a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
