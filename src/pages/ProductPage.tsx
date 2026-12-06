import { ArrowRight, ArrowUpRight, Compass, Link2 } from 'lucide-react';
import { motion } from 'motion/react';
import { PageShell } from '../components/PageShell';
import { useRouter } from '../lib/router';

const PILLARS = [
  {
    index: '01',
    title: 'DISCOVER',
    headline: 'Find the right creators.',
    detail:
      'Explore structured creator portfolios curated by creative discipline, medium, location, and aesthetic direction—without noisy feeds or opaque middlemen.',
    icon: Compass,
  },
  {
    index: '02',
    title: 'CONNECT',
    headline: 'Start real collaborations.',
    detail:
      'Move cleanly from initial discovery to structured briefs, clear deliverables, and direct creator-to-brand dialogue built for creative work.',
    icon: Link2,
  },
  {
    index: '03',
    title: 'GROW',
    headline: 'Build lasting brand value.',
    detail:
      'Turn one-off campaigns into enduring creative partnerships. Both creators and brands grow their body of work in a shared, elevated home.',
    icon: ArrowUpRight,
  },
] as const;

export function ProductPage() {
  const { navigate } = useRouter();

  return (
    <PageShell>
      <div className="relative overflow-hidden pt-28 pb-24 lg:pt-36 lg:pb-32">
        {/* Subtle violet ambient lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(121,40,232,0.18)_0%,transparent_70%)] blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <p className="text-[11px] font-medium tracking-[0.24em] text-[#A348F5] uppercase">
              PRODUCT
            </p>
            <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[54px] font-medium leading-[1.08] tracking-[-0.03em] text-white text-balance">
              One quiet workspace for creator–brand collaboration.
            </h1>
            <p className="mt-6 text-base sm:text-[17px] leading-[1.68] text-[#AAA4B7]">
              COLLAB brings discovery, visual portfolios, and direct brand opportunities
              into a single focused platform built for modern creative teams.
            </p>
          </motion.div>

          {/* Horizontal Pillars Architecture */}
          <div className="mt-16 lg:mt-20 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08] border-y border-white/[0.08]">
            {PILLARS.map((pillar, i) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.title}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.55,
                    delay: 0.1 + i * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="py-10 md:py-12 md:px-9 first:md:pl-0 last:md:pr-0 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <Icon className="w-5 h-5 text-[#A348F5]" strokeWidth={1.5} />
                    <span className="font-mono text-xs text-[#AAA4B7]/55 tabular-nums">
                      {pillar.index}
                    </span>
                  </div>
                  <div className="mt-8">
                    <p className="text-xs font-medium tracking-[0.22em] text-white">
                      {pillar.title}
                    </p>
                    <h2 className="mt-3 text-xl font-medium tracking-[-0.015em] text-white">
                      {pillar.headline}
                    </h2>
                    <p className="mt-3 text-sm leading-[1.7] text-[#AAA4B7]">
                      {pillar.detail}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Two Dedicated Pathways into Creators & Brands Pages */}
          <div className="mt-16 lg:mt-20 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-white/[0.08] bg-[#0D0818] p-8 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-medium tracking-[0.22em] text-[#A348F5] uppercase">
                  FOR CREATORS
                </p>
                <h2 className="mt-4 text-2xl font-medium tracking-[-0.02em] text-white">
                  Showcase. Get discovered. Collaborate.
                </h2>
                <p className="mt-3 text-sm leading-[1.7] text-[#AAA4B7]">
                  See how creator profiles present visual portfolios and inbound brand
                  opportunities on mobile and web.
                </p>
              </div>
              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => navigate('/creators')}
                  className="group inline-flex items-center gap-2 text-sm font-medium text-white border-b border-white/25 pb-1.5 transition-colors hover:border-[#A348F5] hover:text-[#C34CFF]"
                >
                  <span>Explore Creators</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                    strokeWidth={1.7}
                  />
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#0D0818] p-8 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-medium tracking-[0.22em] text-[#A348F5] uppercase">
                  FOR BRANDS
                </p>
                <h2 className="mt-4 text-2xl font-medium tracking-[-0.02em] text-white">
                  Find the right creators for your brand.
                </h2>
                <p className="mt-3 text-sm leading-[1.7] text-[#AAA4B7]">
                  Preview the curated creator marketplace built for editorial campaigns,
                  UGC, and creative direction.
                </p>
              </div>
              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => navigate('/brands')}
                  className="group inline-flex items-center gap-2 text-sm font-medium text-white border-b border-white/25 pb-1.5 transition-colors hover:border-[#A348F5] hover:text-[#C34CFF]"
                >
                  <span>Explore Brands</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                    strokeWidth={1.7}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Quiet CTA Bar */}
          <div className="mt-16 pt-12 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <p className="text-lg font-medium text-white">
                Ready for early access?
              </p>
              <p className="mt-1 text-sm text-[#AAA4B7]">
                Reserve your place ahead of launch as a Creator or Brand.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/early-access')}
              className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#7928E8] to-[#A348F5] px-7 py-3.5 text-sm font-medium text-white shadow-[0_12px_36px_-10px_rgba(121,40,232,0.72)] transition-all hover:brightness-110 whitespace-nowrap shrink-0"
            >
              <span>Join Early Access</span>
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                strokeWidth={1.8}
              />
            </button>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
