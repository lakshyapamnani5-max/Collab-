import { useState } from 'react';
import { Bookmark, Check, Search } from 'lucide-react';

type MarketplaceCategory = 'All' | 'Editorial' | 'UGC' | 'Direction';

interface PreviewCreator {
  id: string;
  name: string;
  handle: string;
  discipline: string;
  city: string;
  category: Exclude<MarketplaceCategory, 'All'>;
  initials: string;
  swatch: string;
}

const MARKETPLACE_CREATORS: PreviewCreator[] = [
  {
    id: 'maya',
    name: 'Maya Lin',
    handle: '@mayalin.studio',
    discipline: 'Editorial Photography · Short Film',
    city: 'London',
    category: 'Editorial',
    initials: 'ML',
    swatch: 'from-[#7928E8]/55 to-[#22123E]',
  },
  {
    id: 'soren',
    name: 'Soren Halvorsen',
    handle: '@sorenh',
    discipline: 'Creative Direction · Launch Reels',
    city: 'Copenhagen',
    category: 'Direction',
    initials: 'SH',
    swatch: 'from-[#A348F5]/45 to-[#180E2D]',
  },
  {
    id: 'nadia',
    name: 'Nadia Okafor',
    handle: '@nadia.creates',
    discipline: 'Product UGC · Beauty & Design',
    city: 'New York',
    category: 'UGC',
    initials: 'NO',
    swatch: 'from-[#C34CFF]/40 to-[#1D1034]',
  },
  {
    id: 'ren',
    name: 'Ren Takahashi',
    handle: '@rentakahashi',
    discipline: 'Visual Essays · Brand Campaigns',
    city: 'Tokyo',
    category: 'Editorial',
    initials: 'RT',
    swatch: 'from-[#7928E8]/45 to-[#140B26]',
  },
];

const CATEGORIES: MarketplaceCategory[] = ['All', 'Editorial', 'UGC', 'Direction'];

export function BrandMarketplacePreview() {
  const [selectedCategory, setSelectedCategory] = useState<MarketplaceCategory>('All');
  const [savedIds, setSavedIds] = useState<string[]>(['maya']);

  const visibleCreators =
    selectedCategory === 'All'
      ? MARKETPLACE_CREATORS
      : MARKETPLACE_CREATORS.filter((c) => c.category === selectedCategory);

  const toggleSaved = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="relative w-full">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-3xl bg-[radial-gradient(circle_at_70%_30%,rgba(163,72,245,0.16),transparent_65%)] blur-2xl"
      />

      <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0D0818]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] px-5 py-4">
          <div className="flex items-center gap-2.5 text-xs text-[#AAA4B7]">
            <Search className="w-3.5 h-3.5 text-[#A348F5]" strokeWidth={1.6} />
            <span>Creator Discovery</span>
          </div>

          <div
            role="tablist"
            aria-label="Filter preview creators by discipline"
            className="flex items-center gap-1 rounded-lg bg-white/[0.04] p-1"
          >
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-md px-2.5 py-1 text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#7928E8]/85 text-white font-medium'
                      : 'text-[#AAA4B7] hover:text-white'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {visibleCreators.map((creator) => {
            const isSaved = savedIds.includes(creator.id);
            return (
              <div
                key={creator.id}
                className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.1] bg-gradient-to-br ${creator.swatch} text-xs font-medium tracking-wider text-white`}
                  >
                    {creator.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-white truncate">
                        {creator.name}
                      </p>
                      <span className="hidden sm:inline text-xs text-[#AAA4B7]/65 truncate">
                        {creator.handle}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#AAA4B7] truncate">
                      {creator.discipline} <span aria-hidden="true">·</span> {creator.city}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleSaved(creator.id)}
                  aria-pressed={isSaved}
                  aria-label={
                    isSaved
                      ? `Remove ${creator.name} from shortlist`
                      : `Shortlist ${creator.name}`
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                    isSaved
                      ? 'border-[#A348F5]/60 bg-[#7928E8]/20 text-white'
                      : 'border-white/[0.1] text-[#AAA4B7] hover:border-white/25 hover:text-white'
                  }`}
                >
                  {isSaved ? (
                    <>
                      <Check className="w-3 h-3 text-[#C34CFF]" strokeWidth={2} />
                      <span>Shortlisted</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-3 h-3" strokeWidth={1.6} />
                      <span>Shortlist</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.06] bg-[#080610]/55 px-5 py-3 text-[11px] text-[#AAA4B7]">
          <span>Curated portfolios · Direct briefs</span>
          <span className="tabular-nums text-white/80">
            {savedIds.length} shortlisted
          </span>
        </div>
      </div>
    </div>
  );
}
