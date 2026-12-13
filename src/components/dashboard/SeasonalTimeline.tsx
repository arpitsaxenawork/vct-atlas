import React from 'react';
import Link from 'next/link';
import { CalendarDays } from 'lucide-react';

const SEASONAL_CYCLES = [
  {
    cycle: 'Cycle 1',
    months: 'Nov–Dec 2026',
    label: 'Open Qualifiers #1 & Play-Ins',
    slug: 'na-open-qualifier-1-2026',
  },
  {
    cycle: 'Cycle 2',
    months: 'Jan–Feb 2027',
    label: 'Kickoffs (SP/BER/BKK/HGH) & Masters Seoul',
    slug: 'americas-kickoff-2027',
  },
  {
    cycle: 'Cycle 3',
    months: 'Mar–Apr 2027',
    label: '12-Team Territory Cups',
    slug: 'americas-cup-2027',
  },
  {
    cycle: 'Cycle 4',
    months: 'May 2027',
    label: 'Open Quals #4 & Masters Valencia',
    slug: 'masters-valencia-2027',
  },
  {
    cycle: 'Cycle 5',
    months: 'Jun–Aug 2027',
    label: 'LCQ & Champions Austin',
    slug: 'champions-austin-2027',
  },
];

export function SeasonalTimeline() {
  return (
    <section>
      <div className="flex items-center justify-between mb-5 sm:mb-6">
        <div className="flex items-center gap-2.5">
          <CalendarDays className="w-5 h-5 text-[var(--text-secondary)]" />
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)]">
            2026–2027 VCT Circuit
          </h2>
        </div>
        <Link href="/roadmap" className="text-xs font-medium text-[#FF4655] hover:underline">
          Qualification DAG →
        </Link>
      </div>

      <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        {SEASONAL_CYCLES.map((c) => (
          <Link
            key={c.cycle}
            href={`/tournaments/${c.slug}`}
            className="p-3 hover:bg-[var(--bg-elevated)] transition-colors block"
          >
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className="font-bold text-[var(--text-primary)]">{c.cycle}</span>
              <span className="text-[var(--text-secondary)]">{c.months}</span>
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-1 leading-snug">
              {c.label}
            </div>
          </Link>
        ))}
        </div>
      </div>
    </section>
  );
}
