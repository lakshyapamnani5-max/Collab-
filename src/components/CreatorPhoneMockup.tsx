import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { CollabLogoMark } from './CollabLogoMark';

const PORTFOLIO_PIECES = [
  {
    id: 'monolith',
    title: 'Monolith Fragrance',
    format: 'Campaign Film',
    surface:
      'bg-[radial-gradient(circle_at_30%_25%,rgba(163,72,245,0.42),rgba(20,12,38,0.96)_68%)]',
    accentLine: 'from-white/50 via-[#C34CFF]/40 to-transparent',
  },
  {
    id: 'atelier',
    title: 'Atelier N°4',
    format: 'Editorial Stills',
    surface:
      'bg-[linear-gradient(145deg,rgba(35,20,64,0.95)_0%,rgba(13,8,24,0.98)_65%,rgba(121,40,232,0.32)_100%)]',
    accentLine: 'from-[#A348F5]/60 via-white/25 to-transparent',
  },
  {
    id: 'kinetik',
    title: 'Kinetik Audio',
    format: 'Product Story',
    surface:
      'bg-[radial-gradient(circle_at_75%_75%,rgba(121,40,232,0.45),rgba(13,8,24,0.98)_70%)]',
    accentLine: 'from-white/40 via-white/10 to-transparent',
  },
  {
    id: 'solis',
    title: 'Solis Skincare',
    format: 'UGC Series',
    surface:
      'bg-[linear-gradient(160deg,rgba(195,76,255,0.22)_0%,rgba(17,11,31,0.98)_55%,rgba(8,6,16,1)_100%)]',
    accentLine: 'from-[#C34CFF]/50 via-white/20 to-transparent',
  },
] as const;

export function CreatorPhoneMockup() {
  const [activeTab, setActiveTab] = useState<'work' | 'briefs'>('work');

  return (
    <div className="relative mx-auto w-full max-w-[324px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-8 rounded-[48px] bg-[radial-gradient(circle_at_50%_40%,rgba(121,40,232,0.22),transparent_68%)] blur-2xl"
      />

      <div className="relative rounded-[44px] border border-white/[0.14] bg-[#0D0818] p-[10px] shadow-[0_32px_80px_-24px_rgba(0,0,0,0.9)]">
        <div className="relative overflow-hidden rounded-[34px] border border-white/[0.06] bg-[#080610]">
          {/* Minimal status strip */}
          <div className="flex items-center justify-between px-6 pt-3.5 pb-2">
            <span className="text-[11px] font-medium text-white/75 tabular-nums">9:41</span>
            <div className="h-[18px] w-[76px] rounded-full bg-black border border-white/[0.06]" />
            <div className="flex items-center gap-1.5">
              <span className="block h-[5px] w-[14px] rounded-sm bg-white/70" />
            </div>
          </div>

          {/* COLLAB app top header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <CollabLogoMark size="footer" glow={false} className="!w-5 !h-5" />
              <span className="text-[10px] font-semibold tracking-[0.22em] text-white/90">
                COLLAB
              </span>
            </div>
            <span className="text-[11px] text-[#AAA4B7]">Profile</span>
          </div>

          {/* Creator identity block */}
          <div className="px-5 pt-5 pb-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#A348F5]/35 bg-gradient-to-br from-[#7928E8]/45 to-[#160D2A] text-sm font-medium tracking-wider text-white">
                ML
              </div>
              <div className="min-w-0">
                <p className="text-[15px] font-medium text-white truncate">Maya Lin</p>
                <p className="text-xs text-[#AAA4B7] truncate">
                  Editorial &amp; Visual Direction
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#AAA4B7]/75">
                  <MapPin className="w-3 h-3 text-[#A348F5]" strokeWidth={1.6} />
                  <span>London · Open for collaborations</span>
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 border-b border-white/[0.08] text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('work')}
                className={`pb-2.5 text-center transition-colors ${
                  activeTab === 'work'
                    ? 'text-white border-b border-[#A348F5] font-medium'
                    : 'text-[#AAA4B7] hover:text-white'
                }`}
              >
                Portfolio
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('briefs')}
                className={`pb-2.5 text-center transition-colors ${
                  activeTab === 'briefs'
                    ? 'text-white border-b border-[#A348F5] font-medium'
                    : 'text-[#AAA4B7] hover:text-white'
                }`}
              >
                Opportunities
              </button>
            </div>
          </div>

          <div className="px-5 pb-6 min-h-[258px]">
            {activeTab === 'work' ? (
              <div className="grid grid-cols-2 gap-2.5">
                {PORTFOLIO_PIECES.map((piece) => (
                  <div
                    key={piece.id}
                    className={`relative aspect-[4/5] overflow-hidden rounded-xl border border-white/[0.08] p-3 flex flex-col justify-between ${piece.surface}`}
                  >
                    <div
                      aria-hidden="true"
                      className={`h-px w-10 bg-gradient-to-r ${piece.accentLine}`}
                    />
                    <div>
                      <p className="text-[11px] font-medium text-white leading-tight">
                        {piece.title}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#AAA4B7]">{piece.format}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="rounded-xl border border-white/[0.08] bg-[#0D0818] p-3.5">
                  <p className="text-[11px] text-[#A348F5]">Direct Invite</p>
                  <p className="mt-1 text-xs font-medium text-white">
                    Autumn Lookbook &amp; Motion Series
                  </p>
                  <p className="mt-1 text-[11px] text-[#AAA4B7]">
                    Nordic Object · Editorial Direction
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0D0818] p-3.5">
                  <p className="text-[11px] text-[#AAA4B7]">Brand Inquiry</p>
                  <p className="mt-1 text-xs font-medium text-white">
                    Launch Film &amp; Stills Package
                  </p>
                  <p className="mt-1 text-[11px] text-[#AAA4B7]">
                    Vela Acoustics · Visual Storytelling
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-center pb-2.5">
            <div className="h-1 w-24 rounded-full bg-white/20" />
          </div>
        </div>
      </div>
    </div>
  );
}
