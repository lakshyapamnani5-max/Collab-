import React, { Component, Suspense, lazy, useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { SITE_CONFIG } from '../config/site';
import { CollabLogoMark } from './CollabLogoMark';

const LazyCollabLogo3D = lazy(() => import('./CollabLogo3D'));

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface HeroSectionProps {
  onJoinClick: () => void;
  onExploreClick: () => void;
}

export function HeroSection({ onJoinClick, onExploreClick }: HeroSectionProps) {
  // Only mount Three.js bundle on desktop viewports so mobile first screen stays ultra-lightweight
  const [isDesktopViewport, setIsDesktopViewport] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktopViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return (
    <section
      aria-label="COLLAB introduction"
      className="relative overflow-hidden bg-[#080610]"
    >
      {/* Subtle violet ambient lighting in opposite corners (shared atmospheric signature) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 -left-32 h-[380px] w-[380px] lg:h-[560px] lg:w-[560px] rounded-full bg-[radial-gradient(circle,rgba(121,40,232,0.22)_0%,rgba(121,40,232,0.06)_45%,transparent_72%)] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-32 h-[360px] w-[360px] lg:h-[520px] lg:w-[520px] rounded-full bg-[radial-gradient(circle,rgba(195,76,255,0.16)_0%,rgba(163,72,245,0.05)_48%,transparent_72%)] blur-3xl"
      />

      {/* =====================================================================
          MOBILE & COMPACT TABLET SPLASH HERO (< lg) — HIGHEST PRIORITY
          Faithful vertical app-launch screen with generous negative space
      ====================================================================== */}
      <div className="relative z-10 flex lg:hidden min-h-[100svh] flex-col items-center justify-between px-6 pt-24 pb-12 safe-bottom text-center">
        <div className="flex-1 flex flex-col items-center justify-center w-full max-w-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="mb-4"
          >
            <CollabLogoMark size="splash" priority />
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="text-2xl sm:text-[26px] font-semibold tracking-[0.28em] text-white pl-[0.28em]"
          >
            {SITE_CONFIG.brandName}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 text-[28px] sm:text-[32px] font-medium leading-[1.22] tracking-[-0.02em] text-balance"
          >
            <span className="block text-white">{SITE_CONFIG.taglineLine1}</span>
            <span className="block text-[#A348F5]">{SITE_CONFIG.taglineLine2}</span>
          </motion.h1>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[300px] pt-8"
        >
          <button
            type="button"
            onClick={onJoinClick}
            className="group w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#7928E8] via-[#8E36EF] to-[#A348F5] px-7 py-4 text-[15px] font-medium text-white shadow-[0_12px_40px_-10px_rgba(121,40,232,0.75)] transition-all duration-200 hover:brightness-110 active:scale-[0.99] whitespace-nowrap"
          >
            <span>Join Early Access</span>
            <ArrowRight
              className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={1.8}
            />
          </button>
        </motion.div>
      </div>

      {/* =====================================================================
          DESKTOP TWO-COLUMN HERO (>= lg)
      ====================================================================== */}
      <div className="relative z-10 hidden lg:block">
        <div className="mx-auto grid min-h-[min(92vh,880px)] max-w-6xl grid-cols-12 items-center gap-12 px-8 pt-24 pb-20">
          {/* Left Column: Typography & Actions */}
          <div className="col-span-6 xl:col-span-6">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="text-[11px] font-medium tracking-[0.24em] text-[#AAA4B7] uppercase"
            >
              THE CREATOR COLLABORATION PLATFORM
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 text-[54px] xl:text-[64px] font-medium leading-[1.06] tracking-[-0.03em] text-balance"
            >
              <span className="block text-white">{SITE_CONFIG.taglineLine1}</span>
              <span className="block text-[#A348F5]">{SITE_CONFIG.taglineLine2}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mt-7 max-w-[470px] text-[17px] leading-[1.65] font-normal text-[#AAA4B7]"
            >
              Discover creators, connect with brands and turn creative potential into
              meaningful collaborations.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="mt-10 flex items-center gap-4"
            >
              <button
                type="button"
                onClick={onJoinClick}
                className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#7928E8] to-[#A348F5] px-7 py-3.5 text-sm font-medium text-white shadow-[0_12px_36px_-10px_rgba(121,40,232,0.72)] transition-all duration-200 hover:brightness-110 whitespace-nowrap shrink-0"
              >
                <span>Join Early Access</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={1.8}
                />
              </button>

              <button
                type="button"
                onClick={onExploreClick}
                className="inline-flex items-center justify-center rounded-full border border-white/12 px-6 py-3.5 text-sm font-normal text-[#AAA4B7] transition-colors duration-200 hover:border-white/25 hover:text-white whitespace-nowrap shrink-0"
              >
                Explore COLLAB
              </button>
            </motion.div>
          </div>

          {/* Right Column: Subtle 3D Glowing Original COLLAB Logo */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.1 }}
            className="col-span-6 xl:col-span-6 flex items-center justify-center"
          >
            {isDesktopViewport ? (
              <WebGLErrorBoundary fallback={<CollabLogoMark size="hero" priority />}>
                <Suspense fallback={<CollabLogoMark size="hero" priority />}>
                  <LazyCollabLogo3D />
                </Suspense>
              </WebGLErrorBoundary>
            ) : (
              <CollabLogoMark size="hero" priority />
            )}
          </motion.div>
        </div>
      </div>

      {/* Subtle bottom hairline transition */}
      <div
        aria-hidden="true"
        className="mx-auto max-w-6xl px-6 lg:px-8"
      >
        <div className="h-px w-full bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
      </div>
    </section>
  );
}
