'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { TERRITORY_COLORS } from '@/lib/formatters';
import { ChampionshipPointsEntry, Team, Territory } from '@/types/vct';
import { TeamBadge } from '@/components/ui/TeamBadge';

interface StandingsClientProps {
  teams: Team[];
  entries: ChampionshipPointsEntry[];
}

const TERRITORIES: Territory[] = ['Americas', 'EMEA', 'Pacific', 'China'];

export function StandingsClient({ teams, entries }: StandingsClientProps) {
  const [territory, setTerritory] = useState<Territory>('Americas');

  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const filtered = useMemo(
    () => entries.filter((e) => e.territory === territory).sort((a, b) => b.points - a.points),
    [entries, territory]
  );

  const projStyles: Record<string, string> = {
    'Cup Direct Seed': 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    'Points Leader': 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    'On the Bubble': 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    'LCQ Bound': 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
  };

  return (
    <div className="space-y-10">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
            Road to Champions Austin
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[var(--text-primary)]">
            Regional Rankings &amp; Points
          </h1>
          <p className="text-sm font-normal leading-relaxed text-[var(--text-secondary)] max-w-2xl">
            Live VLR regional rankings mapped to 2027 Champions Austin qualification projections.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded p-0.5 self-start">
          {TERRITORIES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTerritory(t)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                territory === t
                  ? 'bg-[#FF4655] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </header>

      <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left whitespace-nowrap tabular-nums">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[10px] font-mono uppercase text-[var(--text-secondary)]">
                <th className="py-2.5 px-3.5">Rank</th>
                <th className="py-2.5 px-3.5 sticky left-0 bg-[var(--bg-elevated)] z-10">Team</th>
                <th className="py-2.5 px-3">Sub-Region</th>
                <th className="py-2.5 px-3 text-right">Kickoff</th>
                <th className="py-2.5 px-3 text-right">Cups</th>
                <th className="py-2.5 px-3 text-right">Masters</th>
                <th className="py-2.5 px-3.5 text-right">Pts</th>
                <th className="py-2.5 px-3.5">3/5 Core</th>
                <th className="py-2.5 px-3.5">Projection</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((entry, idx) => {
                const team = teamById.get(entry.teamId);
                if (!team) return null;
                return (
                  <tr key={entry.teamId} className="hover:bg-[var(--bg-elevated)] transition-colors">
                    <td className="py-2.5 px-3.5 font-mono font-bold text-[var(--text-secondary)]">
                      #{idx + 1}
                    </td>
                    <td className="py-2.5 px-3.5 sticky left-0 bg-[var(--bg-surface)] z-10">
                      <Link href={`/teams/${team.slug}`} className="flex items-center gap-2 group">
                        <TeamBadge team={team} size="sm" />
                        <span className="font-semibold text-[var(--text-primary)] group-hover:text-[#FF4655]">
                          {team.name}
                        </span>
                      </Link>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${TERRITORY_COLORS[team.territory].badge}`}>
                        {team.subRegion}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">{entry.kickoffPoints}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{entry.cupPoints}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{entry.mastersPoints}</td>
                    <td className="py-2.5 px-3.5 text-right font-mono font-bold text-[var(--text-primary)]">
                      {entry.points}
                    </td>
                    <td className="py-2.5 px-3.5">
                      {team.coreRetentionEligible ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {team.coreRetentionCount}/5
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {team.coreRetentionCount}/5
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${projStyles[entry.qualificationProjection]}`}>
                        {entry.qualificationProjection}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
