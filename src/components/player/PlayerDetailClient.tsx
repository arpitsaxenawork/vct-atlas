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
import { TeamLogo } from '@/components/ui/TeamLogo';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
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
    <div className="max-w-5xl mx-auto space-y-10">
      {/* 1. Player Header */}
      <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <PlayerAvatar player={player} size="lg" />
          <div className="space-y-1.5">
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
              <span>{player.realName}</span>
              <span>·</span>
              <span>Age {player.age}</span>
              <span>·</span>
              <span>{player.nationality}</span>
              {team && (
                <>
                  <span>·</span>
                  <Link
                    href={`/teams/${team.slug}`}
                    className="inline-flex items-center gap-1.5 text-[var(--text-primary)] hover:text-[#FF4655] font-semibold"
                  >
                    <TeamLogo team={team} size="sm" />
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
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded border text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto ${
            isFollowed
              ? 'bg-[#FF4655]/10 border-[#FF4655]/40 text-[#FF4655]'
              : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-primary)]'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${isFollowed ? 'fill-[#FF4655]' : ''}`} />
          {isFollowed ? 'Following' : 'Follow'}
        </button>
      </section>

      {/* 2. Career & Current Stats Overview */}
      <section className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Performance Stats
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as typeof timeframe)}
              className="h-8 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded px-2.5 text-[var(--text-primary)] focus:outline-none"
            >
              <option value="30d">Last 30d</option>
              <option value="60d">Last 60d</option>
              <option value="90d">Last 90d</option>
            </select>
            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as typeof tierFilter)}
              className="h-8 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded px-2.5 text-[var(--text-primary)] focus:outline-none"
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
              className="rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3 text-center"
            >
              <div className="text-[10px] font-mono uppercase text-[var(--text-secondary)]">{stat.label}</div>
              <div className="text-sm font-mono font-bold text-[var(--text-primary)] mt-1">{stat.val}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Agent Pool Breakdown */}
      <section className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Agent Pool Breakdown
        </h2>
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-5">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[10px] font-mono uppercase text-[var(--text-secondary)]">
                  <th className="py-2 pr-3">Agent</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3 text-right">Rounds</th>
                  <th className="py-2 pr-3 text-right">ACS</th>
                  <th className="py-2 text-right">K/D</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {player.agentPool.map((a) => {
                  const meta = getAgentMeta(a.agent);
                  return (
                    <tr key={a.agent}>
                      <td className="py-2 pr-3">
                        <span
                          className="inline-flex px-2 py-0.5 rounded text-[11px] font-semibold border"
                          style={{
                            backgroundColor: `${meta.accent}18`,
                            borderColor: `${meta.accent}44`,
                            color: meta.accent,
                          }}
                        >
                          {a.agent}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-[var(--text-secondary)]">{a.role}</td>
                      <td className="py-2 pr-3 text-right font-mono">{a.games}</td>
                      <td className="py-2 pr-3 text-right font-mono">{a.acs}</td>
                      <td className="py-2 text-right font-mono">{a.kd.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {agentChartData.length > 0 && (
            <div className="h-44 w-full pt-2 border-t border-[var(--border-hairline)]">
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
          )}
        </div>
      </section>

      {/* 4. Recent Matches */}
      <section className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
          <Swords className="w-4 h-4 text-[var(--text-secondary)]" />
          Recent Matches ({recentMatches.length})
        </h2>
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {recentMatches.length === 0 ? (
            <div className="p-5 text-xs text-[var(--text-secondary)]">No recent team matches.</div>
          ) : (
            recentMatches.map((m) => {
              const tA = teamById.get(m.teamAId);
              const tB = teamById.get(m.teamBId);
              const tourney = tourneyById.get(m.tournamentId);
              return (
                <Link
                  key={m.id}
                  href={`/matches/${m.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-[var(--bg-elevated)] transition-colors text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TeamLogo team={tA} fallbackLabel={m.teamAId} size="sm" />
                    <span className="font-semibold text-[var(--text-primary)] truncate">
                      {tA?.name ?? m.teamAId} vs {tB?.name ?? m.teamBId}
                    </span>
                    <span className="text-[var(--text-secondary)] hidden sm:inline truncate">
                      · {tourney?.shortName} · {m.roundLabel}
                    </span>
                  </div>
                  <SpoilerMask spoilerKey={`pm-${m.id}`} placeholder="•-•">
                    <span className="font-mono tabular-nums font-bold text-[var(--text-primary)] shrink-0">
                      {m.status === 'upcoming' ? 'Upcoming' : `${m.scoreA} - ${m.scoreB}`}
                    </span>
                  </SpoilerMask>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {/* 5. Team & Career History Timeline */}
      <section className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
          <Award className="w-4 h-4 text-[var(--text-secondary)]" />
          Team &amp; Career History
        </h2>
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {player.teamHistory.length === 0 ? (
            <div className="p-5 text-xs text-[var(--text-secondary)]">Free Agent</div>
          ) : (
            player.teamHistory.map((h, i) => {
              const histTeam = teamById.get(h.teamId);
              return (
                <div key={i} className="flex items-center justify-between px-4 py-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <TeamLogo team={histTeam} fallbackLabel={h.teamName} size="sm" />
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">{h.teamName}</div>
                      {h.achievements.length > 0 && (
                        <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          {h.achievements.join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-[var(--text-secondary)] shrink-0">
                    {h.startDate} – {h.endDate}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
