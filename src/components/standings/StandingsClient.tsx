'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Trophy, CheckCircle2, AlertTriangle } from 'lucide-react';
import { vctService } from '@/services/vctService';
import { TERRITORY_COLORS } from '@/lib/formatters';
import { Territory } from '@/types/vct';
import { TeamBadge } from '@/components/ui/TeamBadge';

const TERRITORIES: Territory[] = ['Americas', 'EMEA', 'Pacific', 'China'];

export function StandingsClient() {
  const [territory, setTerritory] = useState<Territory>('Americas');

  const entries = useMemo(
    () => vctService.getChampionshipPoints(territory),
    [territory]
  );

  const projStyles: Record<string, string> = {
    'Cup Direct Seed': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    'Points Leader': 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    'On the Bubble': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    'LCQ Bound': 'bg-slate-800 text-slate-300 border-slate-700',
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-amber-400 mb-1">
            <Trophy className="w-3.5 h-3.5" />
            Road to Champions Austin 2027
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
            Championship Points Tracker
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track Territory Cup direct seeds, Championship Points leaders, and 3-of-5 Core Roster Retention eligibility.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[#121620] border border-[#232938] rounded-lg p-1 self-start">
          {TERRITORIES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTerritory(t)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                territory === t
                  ? 'bg-[#FF4655] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="rounded-xl bg-[#121620] border border-[#232938] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left whitespace-nowrap">
            <thead>
              <tr className="border-b border-[#232938] bg-[#0E121A] text-[10px] font-mono uppercase text-slate-500">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4 sticky left-0 bg-[#0E121A] z-10">Team</th>
                <th className="py-3 px-3">Sub-Region</th>
                <th className="py-3 px-3 text-right">Kickoff</th>
                <th className="py-3 px-3 text-right">Cups</th>
                <th className="py-3 px-3 text-right">Masters</th>
                <th className="py-3 px-4 text-right">Total Pts</th>
                <th className="py-3 px-4">3/5 Core</th>
                <th className="py-3 px-4">Champions Projection</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C2230]">
              {entries.map((entry, idx) => {
                const team = vctService.getTeamById(entry.teamId);
                if (!team) return null;
                return (
                  <tr key={entry.teamId} className="hover:bg-[#161C29] transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-300">
                      #{idx + 1}
                    </td>
                    <td className="py-3 px-4 sticky left-0 bg-[#121620] z-10">
                      <Link
                        href={`/teams/${team.slug}`}
                        className="flex items-center gap-2.5 group"
                      >
                        <TeamBadge team={team} size="sm" />
                        <div>
                          <div className="font-semibold text-slate-100 group-hover:text-[#FF4655] transition-colors">
                            {team.name}
                          </div>
                          <div className="text-[10px] text-slate-500">{team.tierStatus}</div>
                        </div>
                      </Link>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded border ${
                          TERRITORY_COLORS[team.territory].badge
                        }`}
                      >
                        {team.subRegion}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-300">
                      {entry.kickoffPoints}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-300">
                      {entry.cupPoints}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-300">
                      {entry.mastersPoints}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-amber-300 text-sm">
                      {entry.points}
                    </td>
                    <td className="py-3 px-4">
                      {team.coreRetentionEligible ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {team.coreRetentionCount}/5
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-400">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {team.coreRetentionCount}/5
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded border ${
                          projStyles[entry.qualificationProjection]
                        }`}
                      >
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
