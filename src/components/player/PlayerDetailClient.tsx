'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Star, Award, Swords } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Match, Player, Team, Tournament } from '@/types/vct';
import { useAtlasStore } from '@/store/useAtlasStore';
import { getAgentMeta } from '@/lib/agents';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { SpoilerMask } from '@/components/layout/SpoilerMask';

interface PlayerDetailClientProps {
  player: Player;
  team?: Team;
  recentMatches: Match[];
  tournaments: Tournament[];
  teams: Team[];
}

export function PlayerDetailClient({
  player,
  team,
  recentMatches,
  tournaments,
  teams,
}: PlayerDetailClientProps) {
  const [timeframe, setTimeframe] = useState<'30d' | '60d' | '90d'>('30d');
  const [tierFilter, setTierFilter] = useState<'All' | 'LAN' | 'Regional'>('All');

  const favoritePlayerIds = useAtlasStore((s) => s.favoritePlayerIds);
  const toggleFavoritePlayer = useAtlasStore((s) => s.toggleFavoritePlayer);
  const isFollowed = favoritePlayerIds.includes(player.id);

  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const tourneyById = useMemo(() => new Map(tournaments.map((t) => [t.id, t])), [tournaments]);

  const filteredStats = useMemo(() => {
    let mult = 1;
    if (timeframe === '60d') mult *= 0.99;
    if (timeframe === '90d') mult *= 0.98;
    if (tierFilter === 'LAN') mult *= 0.97;

    return {
      rating: (player.rating * mult).toFixed(2),
      acs: Math.round(player.acs * mult),
      kd: (player.kd * mult).toFixed(2),
      kast: Math.min(99, Math.round(player.kast)),
      adr: Math.round(player.adr * mult),
      hsPct: player.hsPct,
      fkpr: (player.fkpr * mult).toFixed(2),
      fdpr: player.fdpr.toFixed(2),
      clutchPct: player.clutchPct,
    };
  }, [player, timeframe, tierFilter]);

  const agentChartData = player.agentPool.map((a) => ({
    agent: a.agent,
    acs: a.acs,
  }));

  return (
    <div className="space-y-4">
      {/* Header */}
      <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <TeamBadge team={team} size="lg" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-[var(--text-primary)]">{player.ign}</h1>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                {player.countryCode}
              </span>
              {player.roles.map((r) => (
                <span
                  key={r}
                  className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#FF4655]/10 text-[#FF4655] border border-[#FF4655]/30"
                >
                  {r}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--text-secondary)]">
              <span>{player.nationality}</span>
              {team && (
                <>
                  <span>·</span>
                  <Link href={`/teams/${team.slug}`} className="text-[#FF4655] hover:underline font-medium">
                    {team.name}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleFavoritePlayer(player.id)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded border text-xs font-semibold transition-colors cursor-pointer self-start lg:self-auto ${
            isFollowed
              ? 'bg-[#FF4655]/10 border-[#FF4655]/40 text-[#FF4655]'
              : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-primary)]'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${isFollowed ? 'fill-[#FF4655]' : ''}`} />
          {isFollowed ? 'Following' : 'Follow'}
        </button>
      </section>

      {/* Stats Grid */}
      <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Performance Stats
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as typeof timeframe)}
              className="h-7 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-[var(--text-primary)] focus:outline-none"
            >
              <option value="30d">Last 30d</option>
              <option value="60d">Last 60d</option>
              <option value="90d">Last 90d</option>
            </select>
            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as typeof tierFilter)}
              className="h-7 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-[var(--text-primary)] focus:outline-none"
            >
              <option value="All">All Events</option>
              <option value="LAN">LAN Only</option>
              <option value="Regional">Regional</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2 tabular-nums">
          {[
            { label: 'Rating', val: filteredStats.rating },
            { label: 'ACS', val: filteredStats.acs },
            { label: 'K/D', val: filteredStats.kd },
            { label: 'KAST', val: `${filteredStats.kast}%` },
            { label: 'ADR', val: filteredStats.adr },
            { label: 'HS%', val: `${filteredStats.hsPct}%` },
            { label: 'FKPR', val: filteredStats.fkpr },
            { label: 'FDPR', val: filteredStats.fdpr },
            { label: 'Clutch', val: `${filteredStats.clutchPct}%` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-2.5 text-center"
            >
              <div className="text-[10px] font-mono uppercase text-[var(--text-secondary)]">{stat.label}</div>
              <div className="text-sm font-mono font-bold text-[var(--text-primary)] mt-0.5">{stat.val}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Agent Pool */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Agent Pool
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[10px] font-mono uppercase text-[var(--text-secondary)]">
                  <th className="py-1.5 pr-3">Agent</th>
                  <th className="py-1.5 pr-3 text-right">Rounds</th>
                  <th className="py-1.5 pr-3 text-right">ACS</th>
                  <th className="py-1.5 text-right">K/D</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {player.agentPool.map((a) => {
                  const meta = getAgentMeta(a.agent);
                  return (
                    <tr key={a.agent}>
                      <td className="py-2 pr-3">
                        <span
                          className="inline-flex px-1.5 py-0.5 rounded text-[11px] font-semibold border"
                          style={{
                            backgroundColor: `${meta.accent}18`,
                            borderColor: `${meta.accent}44`,
                            color: meta.accent,
                          }}
                        >
                          {a.agent}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-right font-mono">{a.games}</td>
                      <td className="py-2 pr-3 text-right font-mono">{a.acs}</td>
                      <td className="py-2 text-right font-mono">{a.kd.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            ACS by Agent
          </h2>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agentChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis dataKey="agent" stroke="var(--text-secondary)" fontSize={11} />
                <YAxis stroke="var(--text-secondary)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Bar dataKey="acs" name="Avg ACS" fill="#FF4655" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Match History & Team History */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Swords className="w-4 h-4 text-[var(--text-secondary)]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Team Match History
            </h2>
          </div>
          {recentMatches.length === 0 ? (
            <div className="text-xs text-[var(--text-secondary)] py-3">No recent team matches.</div>
          ) : (
            <div className="space-y-1.5">
              {recentMatches.map((m) => {
                const tA = teamById.get(m.teamAId);
                const tB = teamById.get(m.teamBId);
                const tourney = tourneyById.get(m.tournamentId);
                return (
                  <Link
                    key={m.id}
                    href={`/matches/${m.id}`}
                    className="flex items-center justify-between rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">
                        {tA?.name ?? m.teamAId} vs {tB?.name ?? m.teamBId}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {tourney?.shortName} · {m.roundLabel}
                      </div>
                    </div>
                    <SpoilerMask spoilerKey={`pm-${m.id}`} placeholder="•-•">
                      <span className="font-mono tabular-nums font-bold text-[var(--text-primary)]">
                        {m.status === 'upcoming' ? 'Upcoming' : `${m.scoreA} - ${m.scoreB}`}
                      </span>
                    </SpoilerMask>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[var(--text-secondary)]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Team History
            </h2>
          </div>
          <div className="space-y-2">
            {player.teamHistory.length === 0 ? (
              <div className="text-xs text-[var(--text-secondary)]">Free Agent</div>
            ) : (
              player.teamHistory.map((h, i) => (
                <div
                  key={i}
                  className="rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-2.5 text-xs flex items-center justify-between"
                >
                  <span className="font-semibold text-[var(--text-primary)]">{h.teamName}</span>
                  <span className="font-mono tabular-nums text-[11px] text-[var(--text-secondary)]">
                    {h.startDate} – {h.endDate}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
