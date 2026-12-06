import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { CollabLogoMark } from '../components/CollabLogoMark';
import { PageShell } from '../components/PageShell';
import { SITE_CONFIG } from '../config/site';
import { useRouter } from '../lib/router';

const PRINCIPLES = [
  {
    index: '01',
    title: 'Craft before volume',
    body: 'Great collaborations begin with genuine creative alignment, not cold outreach lists or noisy marketplaces.',
  },
  {
    index: '02',
    title: 'Built for both sides',
    body: 'Creators deserve a refined showcase for their work; brands deserve clarity when discovering new voices.',
  },
  {
    index: '03',
    title: 'Long-term momentum',
    body: 'COLLAB is designed around lasting creative relationships that compound value over every release.',
  },
] as const;

export function AboutPage() {
  const { navigate } = useRouter();

  return (
    <PageShell>
      <div className="relative overflow-hidden pt-28 pb-24 lg:pt-36 lg:pb-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-[380px] w-[580px] rounded-full bg-[radial-gradient(circle,rgba(121,40,232,0.16)_0%,transparent_70%)] blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-4xl px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="text-[11px] font-medium tracking-[0.24em] text-[#A348F5] uppercase">
              ABOUT COLLAB
            </p>
            <h1 className="mt-5 text-4xl sm:text-5xl font-medium leading-[1.1] tracking-[-0.03em] text-balance">
              <span className="text-white">{SITE_CONFIG.taglineLine1} </span>
              <span className="text-[#A348F5]">{SITE_CONFIG.taglineLine2}</span>
            </h1>
            <p className="mt-8 text-lg sm:text-xl leading-[1.65] font-normal text-white/90">
              {SITE_CONFIG.description}
            </p>
            <p className="mt-5 text-base leading-[1.75] text-[#AAA4B7]">
              We are building a calmer, more intentional standard for creative
              partnerships—where independent creators, visual storytellers, and
              ambitious brands find one another without friction.
            </p>
          </motion.div>

          {/* Principles */}
          <div className="mt-16 border-t border-white/[0.08] divide-y divide-white/[0.08]">
            {PRINCIPLES.map((principle) => (
              <div
                key={principle.index}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 py-8 items-baseline"
              >
                <span className="md:col-span-2 font-mono text-xs text-[#A348F5] tabular-nums">
                  {principle.index}
                </span>
                <h2 className="md:col-span-4 text-base font-medium text-white">
                  {principle.title}
                </h2>
                <p className="md:col-span-6 text-sm leading-[1.7] text-[#AAA4B7]">
                  {principle.body}
                </p>
              </div>
            ))}
          </div>

          {/* Closing Brand Card */}
          <div className="mt-16 rounded-2xl border border-white/[0.08] bg-[#0D0818] p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-8">
            <div className="flex items-center gap-4">
              <CollabLogoMark size="nav" />
              <div>
                <p className="text-base font-medium text-white">
                  Join COLLAB early access
                </p>
                <p className="mt-1 text-sm text-[#AAA4B7]">
                  Be among the first creators and brands invited at launch.
                </p>
              </div>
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
