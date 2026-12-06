import { SITE_CONFIG } from '../config/site';

interface CollabLogoMarkProps {
  /** Visual size preset. Uses the original supplied COLLAB PNG without altering or redrawing it. */
  size?: 'nav' | 'footer' | 'splash' | 'hero';
  glow?: boolean;
  priority?: boolean;
  className?: string;
}

/**
 * Renders the original supplied COLLAB logo PNG directly.
 * Because the supplied transparent PNG (1312x1199) includes generous transparent
 * outer padding around the centered mark, small lockup presets gently crop the
 * empty transparent margin so the mark aligns cleanly beside the wordmark without
 * distorting its 1312:1199 proportions.
 */
export function CollabLogoMark({
  size = 'nav',
  glow = true,
  priority = false,
  className = '',
}: CollabLogoMarkProps) {
  if (size === 'nav' || size === 'footer') {
    const boxSize = size === 'nav' ? 'w-8 h-8' : 'w-7 h-7';
    return (
      <span
        className={`relative inline-flex items-center justify-center shrink-0 overflow-visible ${boxSize} ${className}`}
      >
        <img
          src={SITE_CONFIG.logoUrl}
          alt="COLLAB logo"
          width={1312}
          height={1199}
          decoding="async"
          loading={priority ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-contain scale-[1.85] pointer-events-none select-none ${
            glow ? 'collab-logo-glow-subtle' : ''
          }`}
        />
      </span>
    );
  }

  if (size === 'splash') {
    return (
      <div
        className={`relative flex items-center justify-center w-[270px] h-[246px] sm:w-[320px] sm:h-[292px] ${className}`}
      >
        {/* Soft radial ambient halo behind the original mark */}
        <div
          aria-hidden="true"
          className="absolute inset-8 rounded-full bg-[radial-gradient(circle,rgba(121,40,232,0.42)_0%,rgba(163,72,245,0.16)_46%,transparent_72%)] blur-2xl pointer-events-none"
        />
        <img
          src={SITE_CONFIG.logoUrl}
          alt="COLLAB glowing logo"
          width={1312}
          height={1199}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          loading="eager"
          referrerPolicy="no-referrer"
          className={`relative z-10 w-full h-full object-contain select-none ${
            glow ? 'collab-logo-glow' : ''
          }`}
        />
      </div>
    );
  }

  // Hero fallback preset (desktop static glowing presentation)
  return (
    <div
      className={`relative flex items-center justify-center w-[380px] h-[347px] xl:w-[460px] xl:h-[420px] ${className}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-10 rounded-full bg-[radial-gradient(circle,rgba(121,40,232,0.38)_0%,rgba(195,76,255,0.14)_48%,transparent_72%)] blur-3xl pointer-events-none"
      />
      <img
        src={SITE_CONFIG.logoUrl}
        alt="COLLAB glowing logo"
        width={1312}
        height={1199}
        decoding="async"
        loading="eager"
        referrerPolicy="no-referrer"
        className={`relative z-10 w-full h-full object-contain select-none ${
          glow ? 'collab-logo-glow' : ''
        }`}
      />
    </div>
  );
}
