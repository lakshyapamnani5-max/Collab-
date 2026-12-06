import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { CreatorPhoneMockup } from '../components/CreatorPhoneMockup';
import { PageShell } from '../components/PageShell';
import { useRouter } from '../lib/router';

const CREATOR_BENEFITS = [
  {
    title: 'Curated portfolio presentation',
    body: 'Present campaigns, editorial stills, and UGC reels in a distraction-free mobile and web profile built around your craft.',
  },
  {
    title: 'Discovered by aligned brands',
    body: 'Be found for your visual taste, creative discipline, and body of work—not buried behind algorithmic noise.',
  },
  {
    title: 'Direct collaboration briefs',
    body: 'Receive structured project inquiries with clear creative scope directly inside your COLLAB inbox.',
  },
] as const;

export function CreatorsPage() {
  const { navigate } = useRouter();

  return (
    <PageShell>
      <div className="relative overflow-hidden pt-28 pb-24 lg:pt-36 lg:pb-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(121,40,232,0.18)_0%,transparent_70%)] blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-14 lg:gap-16">
            {/* Realistic Smartphone Creator Profile Mockup */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 order-2 lg:order-1"
            >
              <CreatorPhoneMockup />
            </motion.div>

            {/* Editorial Text */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 order-1 lg:order-2 lg:pl-6"
            >
              <p className="text-[11px] font-medium tracking-[0.24em] text-[#A348F5] uppercase">
                FOR CREATORS
              </p>
              <h1 className="mt-5 text-4xl sm:text-5xl font-medium leading-[1.08] tracking-[-0.03em] text-white text-balance">
                Showcase. Get discovered. Collaborate.
              </h1>
              <p className="mt-6 max-w-md text-base sm:text-[17px] leading-[1.68] text-[#AAA4B7]">
                Build your profile, showcase your work and get opportunities from the
                right brands.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => navigate('/early-access', { query: { role: 'Creator' } })}
                  className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#7928E8] to-[#A348F5] px-7 py-3.5 text-sm font-medium text-white shadow-[0_12px_36px_-10px_rgba(121,40,232,0.72)] transition-all hover:brightness-110 whitespace-nowrap"
                >
                  <span>Join as Creator</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                    strokeWidth={1.8}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/brands')}
                  className="text-sm text-[#AAA4B7] transition-colors hover:text-white whitespace-nowrap"
                >
                  Looking for Brands? →
                </button>
              </div>
            </motion.div>
          </div>

          {/* Minimal Horizontal Highlights */}
          <div className="mt-24 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08] border-t border-white/[0.08] pt-4">
            {CREATOR_BENEFITS.map((item) => (
              <div
                key={item.title}
                className="py-8 md:py-10 md:px-8 first:md:pl-0 last:md:pr-0"
              >
                <h2 className="text-base font-medium text-white">{item.title}</h2>
                <p className="mt-2.5 text-sm leading-[1.7] text-[#AAA4B7]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
