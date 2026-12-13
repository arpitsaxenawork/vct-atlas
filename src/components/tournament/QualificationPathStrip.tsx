import React from 'react';
import Link from 'next/link';
import { ArrowRight, GitCommitHorizontal, Sparkles } from 'lucide-react';
import { Tournament, TournamentLink } from '@/types/vct';
import { TERRITORY_COLORS, TIER_STYLES } from '@/lib/formatters';

interface QualificationPathStripProps {
  upstream: { link: TournamentLink; tournament: Tournament }[];
  downstream: { link: TournamentLink; tournament: Tournament }[];
  currentTournament: Tournament;
}

export function QualificationPathStrip({
  upstream,
  downstream,
  currentTournament,
}: QualificationPathStripProps) {
  return (
    <section className="rounded-xl bg-[#121620] border border-[#232938] p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <GitCommitHorizontal className="w-4 h-4 text-[#FF4655]" />
          <h2 className="text-sm font-semibold text-slate-100">
            Qualification Pathway
          </h2>
        </div>
        <Link
          href="/roadmap"
          className="text-xs text-sky-400 hover:text-sky-300 transition-colors"
        >
          View in Ecosystem DAG →
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Upstream ("How teams got here") */}
        <div className="lg:col-span-4 rounded-lg bg-[#0E121A] border border-[#232938] p-3.5 flex flex-col gap-2.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
            Upstream · How Teams Got Here
          </div>
          {upstream.length === 0 ? (
            <div className="text-xs text-slate-500 py-2">
              Open Registration / Partner Team Invites
            </div>
          ) : (
            <div className="space-y-2">
              {upstream.map(({ link, tournament }) => (
                <Link
                  key={link.id}
                  href={`/tournaments/${tournament.slug}`}
                  className="block rounded-md bg-[#121620] border border-[#232938] hover:border-sky-500/50 p-2.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">
                      {tournament.shortName}
                    </span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded border ${
                        TERRITORY_COLORS[tournament.territory].badge
                      }`}
                    >
                      {tournament.subRegion}
                    </span>
                  </div>
                  <div className="text-[11px] text-sky-400 mt-1 flex items-center gap-1">
                    <ArrowRight className="w-3 h-3" />
                    {link.label}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Current Event Node */}
        <div className="lg:col-span-4 rounded-lg bg-[#161C29] border border-[#FF4655]/45 p-4 flex flex-col justify-center items-center text-center gap-2">
          <span
            className={`text-[10px] font-medium px-2 py-0.5 rounded border ${
              TIER_STYLES[currentTournament.tier]
            }`}
          >
            {currentTournament.tier}
          </span>
          <div className="text-sm font-bold text-white">
            {currentTournament.shortName}
          </div>
          <div className="text-xs text-slate-400">
            {currentTournament.format} · {currentTournament.participatingTeams.length || 'TBD'} Teams
          </div>
        </div>

        {/* Downstream ("What's at stake") */}
        <div className="lg:col-span-4 rounded-lg bg-[#0E121A] border border-[#232938] p-3.5 flex flex-col gap-2.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-semibold flex items-center gap-1.5">
            <Sparkles className="w-3 h-3" />
            Downstream · What&apos;s at Stake
          </div>
          {downstream.length === 0 ? (
            <div className="text-xs text-slate-500 py-2">
              Season Finale — World Championship Title
            </div>
          ) : (
            <div className="space-y-2">
              {downstream.map(({ link, tournament }) => (
                <Link
                  key={link.id}
                  href={`/tournaments/${tournament.slug}`}
                  className="block rounded-md bg-[#121620] border border-[#232938] hover:border-[#FF4655]/50 p-2.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">
                      {tournament.shortName}
                    </span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded border ${
                        TIER_STYLES[tournament.tier]
                      }`}
                    >
                      {tournament.tier}
                    </span>
                  </div>
                  <div
                    className={`text-[11px] mt-1 flex items-center gap-1 ${
                      link.type === 'drop'
                        ? 'text-amber-400'
                        : link.type === 'points'
                        ? 'text-sky-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    <ArrowRight className="w-3 h-3" />
                    {link.label}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
