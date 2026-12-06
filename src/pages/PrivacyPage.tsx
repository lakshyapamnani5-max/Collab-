import { ArrowLeft } from 'lucide-react';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { SITE_CONFIG } from '../config/site';
import { useRouter } from '../lib/router';

export function PrivacyPage() {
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
          Privacy Policy
        </h1>
        <p className="mt-3 text-xs text-[#AAA4B7]">Last updated: December 2026</p>

        <div className="mt-10 space-y-8 border-t border-white/[0.08] pt-8 text-sm leading-[1.8] text-[#AAA4B7]">
          <section>
            <h2 className="text-base font-medium text-white">1. Overview</h2>
            <p className="mt-2.5">
              COLLAB respects your privacy. This policy explains what information is
              collected when you submit an early-access registration on this preview
              website and how it is handled.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-white">
              2. Local Storage Preview Architecture
            </h2>
            <p className="mt-2.5">
              During this initial release, early-access submissions (your optional name,
              email address, selected account type, and registration timestamp) are
              stored exclusively inside your own browser’s Local Storage under the key{' '}
              <code className="font-mono text-white/85">collab_early_access</code>. No
              registration data is transmitted to a remote server or cloud database in
              this preview version.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-white">
              3. Control Over Your Data
            </h2>
            <p className="mt-2.5">
              Because registrations live locally in your browser, you can remove your
              stored entries at any time by clearing site data in your browser settings
              or using the local owner utility on the same browser.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-white">4. Future Updates</h2>
            <p className="mt-2.5">
              When COLLAB transitions to a hosted cloud database and authenticated
              early-access onboarding in a future phase, this Privacy Policy will be
              updated before any personal information is synced off-device.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-white">5. Contact</h2>
            <p className="mt-2.5">
              Questions regarding privacy can be directed to{' '}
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
