import { SITE_CONFIG } from '../config/site';
import { useRouter } from '../lib/router';
import { CollabLogoMark } from './CollabLogoMark';

export function Footer() {
  const { navigate } = useRouter();

  return (
    <footer className="bg-[#080610] border-t border-white/[0.06] py-14 lg:py-16">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-10">
          {/* Brand block */}
          <div>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="inline-flex items-center gap-2.5 text-white whitespace-nowrap"
            >
              <CollabLogoMark size="footer" />
              <span className="text-sm font-semibold tracking-[0.22em]">
                {SITE_CONFIG.brandName}
              </span>
            </a>
            <p className="mt-3 text-sm text-[#AAA4B7]">{SITE_CONFIG.tagline}</p>
          </div>

          {/* Links & contact */}
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3 text-xs text-[#AAA4B7]">
            <a
              href={SITE_CONFIG.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-white whitespace-nowrap"
            >
              Instagram ({SITE_CONFIG.instagramHandle})
            </a>
            <a
              href={`mailto:${SITE_CONFIG.contactEmail}`}
              className="transition-colors hover:text-white whitespace-nowrap"
            >
              {SITE_CONFIG.contactEmail}
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                navigate('/privacy');
              }}
              className="transition-colors hover:text-white whitespace-nowrap"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                navigate('/terms');
              }}
              className="transition-colors hover:text-white whitespace-nowrap"
            >
              Terms &amp; Conditions
            </a>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                navigate('/admin');
              }}
              className="text-[#AAA4B7]/65 transition-colors hover:text-white whitespace-nowrap"
            >
              Admin
            </a>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/[0.05] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-[#AAA4B7]/65">
          <p>
            © {SITE_CONFIG.copyrightYear} {SITE_CONFIG.brandName}. All rights reserved.
          </p>
          <p>Early access · Creator–brand collaboration platform</p>
        </div>
      </div>
    </footer>
  );
}
