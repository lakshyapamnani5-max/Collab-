import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { CollabLogoMark } from '../components/CollabLogoMark';
import { PageShell } from '../components/PageShell';
import { useRouter } from '../lib/router';

export function NotFoundPage() {
  const { navigate, pathname } = useRouter();

  return (
    <PageShell>
      <section
        aria-labelledby="not-found-heading"
        className="relative overflow-hidden min-h-[calc(100svh-11rem)] flex items-center justify-center px-6 py-28 lg:py-36"
      >
        {/* Subtle opposite-corner violet ambient glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-24 h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(121,40,232,0.18)_0%,transparent_70%)] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -right-24 h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,rgba(195,76,255,0.14)_0%,transparent_70%)] blur-3xl"
        />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 mx-auto max-w-lg text-center"
        >
          <div className="flex justify-center mb-6">
            <CollabLogoMark size="nav" />
          </div>

          <p className="font-mono text-xs tracking-[0.26em] text-[#A348F5] uppercase tabular-nums">
            ERROR 404
          </p>

          <h1
            id="not-found-heading"
            className="mt-4 text-4xl sm:text-5xl font-medium leading-[1.1] tracking-[-0.03em] text-white text-balance"
          >
            Page not found.
          </h1>

          <p className="mt-5 text-[15px] leading-[1.7] text-[#AAA4B7]">
            The page{' '}
            <code className="font-mono text-xs text-white/85 break-all">
              {pathname}
            </code>{' '}
            does not exist or may have moved.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#7928E8] to-[#A348F5] px-7 py-3.5 text-sm font-medium text-white shadow-[0_12px_36px_-10px_rgba(121,40,232,0.72)] transition-all hover:brightness-110 whitespace-nowrap"
            >
              <span>Back to Home</span>
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                strokeWidth={1.8}
              />
            </button>

            <button
              type="button"
              onClick={() => navigate('/early-access')}
              className="inline-flex items-center justify-center rounded-full border border-white/12 px-6 py-3.5 text-sm font-normal text-[#AAA4B7] transition-colors hover:border-white/25 hover:text-white whitespace-nowrap"
            >
              Join Early Access
            </button>
          </div>
        </motion.div>
      </section>
    </PageShell>
  );
}
