import { ArrowLeft } from 'lucide-react';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { SITE_CONFIG } from '../config/site';
import { useRouter } from '../lib/router';

export function TermsPage() {
  const { navigate } = useRouter();

  return (
    <div className="min-h-[100svh] flex flex-col bg-[#080610] text-white">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-6 lg:px-8 pt-28 pb-24">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-xs text-[#AAA4B7] transition-colors hover:text-white mb-10"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.7} />
          <span>Back to COLLAB</span>
        </button>

        <p className="text-[11px] font-medium tracking-[0.24em] text-[#A348F5] uppercase">
          LEGAL
        </p>
        <h1 className="mt-3 text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-white">
          Terms &amp; Conditions
        </h1>
        <p className="mt-3 text-xs text-[#AAA4B7]">Last updated: December 2026</p>

        <div className="mt-10 space-y-8 border-t border-white/[0.08] pt-8 text-sm leading-[1.8] text-[#AAA4B7]">
          <section>
            <h2 className="text-base font-medium text-white">1. Early Access Preview</h2>
            <p className="mt-2.5">
              This website introduces COLLAB and collects early-access interest from
              creators, influencers, UGC creators, and brands. Submitting the form does
              not create a binding service agreement or guarantee immediate platform
              access.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-white">
              2. Intellectual Property
            </h2>
            <p className="mt-2.5">
              The COLLAB name, original COLLAB emblem, typography, layouts, and visual
              presentation on this site are proprietary to COLLAB and may not be copied,
              recoloured, distorted, or redistributed without prior written consent.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-white">3. Local Storage Notice</h2>
            <p className="mt-2.5">
              In this initial release, early-access registrations are stored locally in
              your browser’s Local Storage for preview purposes and are not synced
              across devices. Features and technical infrastructure remain subject to
              change prior to general launch.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-white">4. Contact</h2>
            <p className="mt-2.5">
              For inquiries regarding these terms, contact{' '}
              <a
                href={`mailto:${SITE_CONFIG.contactEmail}`}
                className="text-white underline decoration-white/25 underline-offset-4 hover:decoration-[#A348F5]"
              >
                {SITE_CONFIG.contactEmail}
              </a>
              .
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
