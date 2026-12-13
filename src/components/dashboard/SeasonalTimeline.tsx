import React from 'react';
import Link from 'next/link';
import { CalendarDays } from 'lucide-react';

interface CycleBlock {
  cycle: string;
  months: string;
  label: string;
  events: { title: string; slug?: string; tag: string; active?: boolean }[];
}

const SEASONAL_CYCLES: CycleBlock[] = [
  {
    cycle: 'Cycle 1',
    months: 'Nov – Dec 2026',
    label: 'Open Qualifiers #1 & Play-Ins',
    events: [
      { title: 'NA / BR / EU / SA Open Quals', slug: 'na-open-qualifier-1-2026', tag: 'Open Quals' },
      { title: 'Americas & Pacific Open Play-Ins', slug: 'americas-open-play-ins-2026', tag: 'Play-Ins', active: true },
    ],
  },
  {
    cycle: 'Cycle 2',
    months: 'Dec 2026 – Feb 2027',
    label: 'Kickoff LANs & Open Playoffs',
    events: [
      { title: 'Kickoff (São Paulo, Berlin, Bangkok, Hangzhou)', slug: 'americas-kickoff-2027', tag: 'Triple-Elim LAN', active: true },
      { title: 'VCT Open Playoffs ($100K Bonus)', slug: 'americas-open-playoffs-2027', tag: 'Open Playoffs' },
      { title: 'VALORANT Masters Seoul', slug: 'masters-seoul-2027', tag: 'Masters', active: true },
    ],
  },
  {
    cycle: 'Cycle 3',
    months: 'Mar – Apr 2027',
    label: 'Territory Cups & Open Quals #3',
    events: [
      { title: '12-Team Territory Cups (AM / EMEA / PAC / CN)', slug: 'americas-cup-2027', tag: 'Double-Elim' },
    ],
  },
  {
    cycle: 'Cycle 4',
    months: 'May 2027',
    label: 'Open Quals #4 & Masters Valencia',
    events: [
      { title: 'VALORANT Masters Valencia', slug: 'masters-valencia-2027', tag: 'Masters' },
    ],
  },
  {
    cycle: 'Cycle 5',
    months: 'Jun – Aug 2027',
    label: 'Open Quals #5, LCQ & Champions',
    events: [
      { title: 'Last Chance Qualifiers (4 Territories)', slug: 'americas-lcq-2027', tag: 'LCQ' },
      { title: 'VALORANT Champions Austin', slug: 'champions-austin-2027', tag: 'Champions' },
    ],
  },
];

export function SeasonalTimeline() {
  return (
    <section className="rounded-xl bg-[#121620] border border-[#232938] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#232938] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-semibold text-slate-100">
            2026–2027 Seasonal Circuit Timeline
          </h2>
        </div>
        <Link
          href="/roadmap"
          className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors"
        >
          Open Full Qualification DAG →
        </Link>
      </div>

      <div className="p-4 sm:p-5 overflow-x-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 min-w-[680px] lg:min-w-0">
          {SEASONAL_CYCLES.map((c) => (
            <div
              key={c.cycle}
              className="rounded-lg bg-[#0E121A] border border-[#232938] p-3.5 flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase text-amber-400">
                  {c.cycle}
                </span>
                <span className="text-[11px] text-slate-500">{c.months}</span>
              </div>
              <div className="text-xs font-semibold text-slate-200">{c.label}</div>
              <div className="space-y-1.5 pt-1">
                {c.events.map((ev) => (
                  <Link
                    key={ev.title}
                    href={ev.slug ? `/tournaments/${ev.slug}` : '/roadmap'}
                    className={`block rounded px-2.5 py-1.5 border text-xs transition-colors ${
                      ev.active
                        ? 'bg-[#FF4655]/10 border-[#FF4655]/35 text-slate-100 hover:bg-[#FF4655]/15'
                        : 'bg-[#121620] border-[#232938] text-slate-300 hover:border-[#36415A]'
                    }`}
                  >
                    <div className="font-medium leading-tight">{ev.title}</div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5 flex items-center justify-between">
                      <span>{ev.tag}</span>
                      {ev.active && <span className="text-[#FF4655] font-bold">ACTIVE</span>}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
