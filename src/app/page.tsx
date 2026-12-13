import Link from 'next/link';
import { ArrowRight, GitFork, Trophy, Radio } from 'lucide-react';
import { MatchTicker } from '@/components/dashboard/MatchTicker';
import { TerritoryExplorer } from '@/components/dashboard/TerritoryExplorer';
import { SeasonalTimeline } from '@/components/dashboard/SeasonalTimeline';
import { vctService } from '@/services/vctService';

export default function HomePage() {
  const allTournaments = vctService.getTournaments();
  const liveCount = allTournaments.filter((t) => t.status === 'live').length;
  const totalMatches = vctService.getMatches().length;
  const linksCount = vctService.getAllTournamentLinks().length;

  return (
    <div className="space-y-6">
      {/* Compact Editorial Hero */}
      <section className="rounded-xl bg-gradient-to-br from-[#131824] via-[#10141E] to-[#0D1018] border border-[#232938] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#FF4655]/10 border border-[#FF4655]/30 text-[11px] font-mono font-semibold text-[#FF4655]">
            <Radio className="w-3 h-3" />
            {liveCount} LIVE EVENTS · 2027 OPEN CIRCUIT
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
            Every Qualifier, Play-In, Cup &amp; Path to Champions Austin
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Trace how Open Circuit rosters and Partner teams qualify across Americas, EMEA, Pacific, and China — from sub-regional Open Qualifiers through Triple-Elimination Kickoffs, Territory Cups, and Masters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-4 px-4 py-2.5 rounded-lg bg-[#0B0E14]/80 border border-[#232938] text-xs">
            <div>
              <div className="text-slate-500">Tracked Events</div>
              <div className="font-mono font-bold text-slate-100 text-sm">
                {allTournaments.length}
              </div>
            </div>
            <div className="w-px h-7 bg-[#232938]" />
            <div>
              <div className="text-slate-500">DAG Pathways</div>
              <div className="font-mono font-bold text-sky-400 text-sm">
                {linksCount}
              </div>
            </div>
            <div className="w-px h-7 bg-[#232938]" />
            <div>
              <div className="text-slate-500">Matches</div>
              <div className="font-mono font-bold text-slate-100 text-sm">
                {totalMatches}
              </div>
            </div>
          </div>

          <Link
            href="/roadmap"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF4655] hover:bg-[#E63948] text-white text-xs font-semibold transition-colors shadow-[0_0_20px_rgba(255,70,85,0.25)]"
          >
            <GitFork className="w-3.5 h-3.5" />
            Explore Path to Champions
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/standings"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#161C29] hover:bg-[#1D2434] border border-[#2A3347] text-slate-200 text-xs font-semibold transition-colors"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            Championship Points
          </Link>
        </div>
      </section>

      {/* Live & Upcoming Match Ticker */}
      <MatchTicker />

      {/* Territory & Sub-Region Explorer */}
      <TerritoryExplorer />

      {/* Seasonal Timeline */}
      <SeasonalTimeline />
    </div>
  );
}
