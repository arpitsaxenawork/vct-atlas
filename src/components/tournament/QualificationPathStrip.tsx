import React from 'react';
import Link from 'next/link';
import { ArrowRight, GitCommitHorizontal } from 'lucide-react';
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
    <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <GitCommitHorizontal className="w-4 h-4 text-[#FF4655]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Qualification Pathway
          </h2>
        </div>
        <Link href="/roadmap" className="text-xs text-[#FF4655] hover:underline">
          View Ecosystem DAG →
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-4 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-3 space-y-2">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] font-semibold">
            Upstream · Qualified From
          </div>
          {upstream.length === 0 ? (
            <div className="text-xs text-[var(--text-secondary)] py-1">
              Open Registration / Direct Regional Seeding
            </div>
          ) : (
            <div className="space-y-1.5">
              {upstream.map(({ link, tournament }) => (
                <Link
                  key={link.id}
                  href={`/tournaments/${tournament.slug}`}
                  className="block rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--text-secondary)] p-2 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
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
                  <div className="text-[11px] text-sky-600 dark:text-sky-400 mt-1 flex items-center gap-1">
                    <ArrowRight className="w-3 h-3" />
                    {link.label}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded bg-[var(--bg-elevated)] border border-[#FF4655]/40 p-3 flex flex-col justify-center items-center text-center gap-1.5">
          <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${TIER_STYLES[currentTournament.tier]}`}>
            {currentTournament.tier}
          </span>
          <div className="text-sm font-bold text-[var(--text-primary)]">
            {currentTournament.shortName}
          </div>
          <div className="text-xs text-[var(--text-secondary)] tabular-nums">
            {currentTournament.format} · {currentTournament.participatingTeams.length || 'TBD'} Teams
          </div>
        </div>

        <div className="lg:col-span-4 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-3 space-y-2">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] font-semibold">
            Downstream · Qualifies To
          </div>
          {downstream.length === 0 ? (
            <div className="text-xs text-[var(--text-secondary)] py-1">
              Regional / International Championship Title
            </div>
          ) : (
            <div className="space-y-1.5">
              {downstream.map(({ link, tournament }) => (
                <Link
                  key={link.id}
                  href={`/tournaments/${tournament.slug}`}
                  className="block rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--text-secondary)] p-2 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {tournament.shortName}
                    </span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded border ${TIER_STYLES[tournament.tier]}`}>
                      {tournament.tier}
                    </span>
                  </div>
                  <div
                    className={`text-[11px] mt-1 flex items-center gap-1 ${
                      link.type === 'drop'
                        ? 'text-amber-600 dark:text-amber-400'
                        : link.type === 'points'
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-emerald-600 dark:text-emerald-400'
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
