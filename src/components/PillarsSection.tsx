import { ArrowRight, ArrowUpRight, Compass, Link2 } from 'lucide-react';
import { motion } from 'motion/react';
import { AppRoute, useRouter } from '../lib/router';

const PILLARS: ReadonlyArray<{
  title: string;
  description: string;
  to: AppRoute;
  cta: string;
  icon: typeof Compass;
}> = [
  {
    title: 'DISCOVER',
    description: 'Find the right creators.',
    to: '/brands',
    cta: 'For Brands',
    icon: Compass,
  },
  {
    title: 'CONNECT',
    description: 'Start real collaborations.',
    to: '/creators',
    cta: 'For Creators',
    icon: Link2,
  },
  {
    title: 'GROW',
    description: 'Build lasting brand value.',
    to: '/product',
    cta: 'Explore Product',
    icon: ArrowUpRight,
  },
];

export function PillarsSection() {
  const { navigate } = useRouter();

  return (
    <section
      aria-label="Core COLLAB pillars"
      className="relative bg-[#080610] py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08] border-y border-white/[0.08]">
          {PILLARS.map((pillar, index) => {
            const Icon = pillar.icon;
            return (
              <motion.a
                key={pillar.title}
                href={pillar.to}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(pillar.to);
                }}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group flex flex-col justify-between py-9 md:py-11 md:px-10 first:md:pl-0 last:md:pr-0 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <Icon
                    className="w-5 h-5 text-[#A348F5]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#AAA4B7]/75 transition-colors group-hover:text-white">
                    <span>{pillar.cta}</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                      strokeWidth={1.6}
                    />
                  </span>
                </div>
                <div className="mt-7">
                  <h2 className="text-xs font-medium tracking-[0.22em] text-white">
                    {pillar.title}
                  </h2>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[#AAA4B7] group-hover:text-white/85 transition-colors">
                    {pillar.description}
                  </p>
                </div>
              </motion.a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
