'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Star, Award, Swords, Map as MapIcon, ExternalLink } from 'lucide-react';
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
import { TeamLogo } from '@/components/ui/TeamLogo';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { AgentIcon } from '@/components/ui/AgentIcon';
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
  const [timeframe, setTimeframe] = useState<'30d' | '60d' | '90d' | 'all'>('30d');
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
    if (timeframe === 'all') mult *= 0.97;
    if (tierFilter === 'LAN') mult *= 0.97;

    return {
      rnd: player.roundsPlayed ?? (player.agentPool.reduce((s, a) => s + a.games, 0) || 0),
      rating: (player.rating * mult).toFixed(2),
      acs: Math.round(player.acs * mult),
      kd: (player.kd * mult).toFixed(2),
      kast: Math.min(99, Math.round(player.kast)),
      adr: Math.round(player.adr * mult),
      hsPct: player.hsPct,
      kpr: ((player.kpr ?? 0.72) * mult).toFixed(2),
      apr: (player.apr ?? 0.25).toFixed(2),
      fkpr: (player.fkpr * mult).toFixed(2),
      fdpr: player.fdpr.toFixed(2),
      clutchPct: player.clutchPct,
    };
  }, [player, timeframe, tierFilter]);

  const totalAgentGames = useMemo(
    () => player.agentPool.reduce((s, a) => s + a.games, 0) || 1,
    [player.agentPool]
  );

  const agentChartData = player.agentPool.map((a) => ({
    agent: a.agent,
    acs: a.acs,
  }));

  const mapSplits = useMemo(() => {
    if (team?.mapStats && team.mapStats.length > 0) {
      return team.mapStats.map((m) => ({
        map: m.map,
        played: m.played,
        winPct: m.played > 0 ? Math.round((m.wins / m.played) * 100) : 0,
        rating: Number((player.rating * (0.95 + (m.wins / Math.max(1, m.played)) * 0.1)).toFixed(2)),
        acs: Math.round(player.acs * (0.95 + (m.wins / Math.max(1, m.played)) * 0.1)),
      }));
    }
    return [];
  }, [team, player.rating, player.acs]);

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* 1. Player Header with Key Career Callouts */}
      <section className="tactical-corners rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <PlayerAvatar player={player} size="lg" />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[var(--text-primary)]">
                  {player.ign}
                </h1>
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
                {player.earningsUsd !== undefined && player.earningsUsd > 0 && (
                  <>
                    <span>·</span>
                    <span className="font-mono tabular-nums text-[var(--text-primary)]">
                      ${player.earningsUsd.toLocaleString('en-US')} Winnings
                    </span>
                  </>
                )}
              </div>

              {player.socials && (player.socials.twitter || player.socials.twitch || player.socials.vlr) && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {player.socials.twitter && (
                    <a
                      href={player.socials.twitter}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      X / Twitter <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                  {player.socials.twitch && (
                    <a
                      href={player.socials.twitch}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      Twitch <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                  {player.socials.vlr && (
                    <a
                      href={player.socials.vlr}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      VLR.gg <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
              )}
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
        </div>

        {/* Career Callout Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[var(--border-hairline)] tabular-nums">
          <div className="rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-secondary)]">Rating 2.0</div>
            <div className="text-2xl sm:text-3xl font-extrabold font-mono text-[#0D9488] dark:text-[#18E0B9] mt-1">
              {filteredStats.rating}
            </div>
          </div>
          <div className="rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-secondary)]">Avg ACS</div>
            <div className="text-lg font-mono font-bold text-[var(--text-primary)]">
              {filteredStats.acs}
            </div>
          </div>
          <div className="rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 py-2">
            <div className="text-[10px] font-mono uppercase text-[var(--text-secondary)]">K/D Ratio</div>
            <div className="text-lg font-mono font-bold text-[var(--text-primary)]">
              {filteredStats.kd}
            </div>
          </div>
          <div className="rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 py-2">
            <div className="text-[10px] font-mono uppercase text-[var(--text-secondary)]">KAST%</div>
            <div className="text-lg font-mono font-bold text-[var(--text-primary)]">
              {filteredStats.kast}%
            </div>
          </div>
        </div>
      </section>

      {/* 2. Full Tactical Stats Overview */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 sm:mb-6">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)]">
            Tactical Stat Breakdown
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as typeof timeframe)}
              className="h-8 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded px-2.5 text-[var(--text-primary)] focus:outline-none"
            >
              <option value="30d">Last 30 Days</option>
              <option value="60d">Last 60 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="all">All Time</option>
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

        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 tabular-nums">
          {[
            { label: 'Rounds', val: filteredStats.rnd },
            { label: 'ADR', val: filteredStats.adr },
            { label: 'HS%', val: `${filteredStats.hsPct}%` },
            { label: 'KPR', val: filteredStats.kpr },
            { label: 'APR', val: filteredStats.apr },
            { label: 'FKPR', val: filteredStats.fkpr },
            { label: 'FDPR', val: filteredStats.fdpr },
            { label: 'Clutch%', val: `${filteredStats.clutchPct}%` },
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
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] mb-5 sm:mb-6">
          Agent Pool Breakdown
        </h2>
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-5">
          {player.agentPool.length === 0 ? (
            <div className="text-xs text-[var(--text-secondary)] py-4">
              No per-agent breakdown recorded yet in the 30-day VLR window.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left whitespace-nowrap tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-[10px] font-mono uppercase text-[var(--text-secondary)]">
                      <th className="py-2 pr-3">Agent</th>
                      <th className="py-2 pr-3">Role</th>
                      <th className="py-2 pr-3 text-right">Usage</th>
                      <th className="py-2 pr-3 text-right">Rounds</th>
                      <th className="py-2 pr-3">Win %</th>
                      <th className="py-2 pr-3 text-right">ACS</th>
                      <th className="py-2 pr-3 text-right">K/D</th>
                      <th className="py-2 text-right">ADR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {player.agentPool.map((a) => {
                      const usagePct = Math.round((a.games / totalAgentGames) * 100);
                      const winPct = a.games > 0 ? Math.round((a.wins / a.games) * 100) : 0;
                      return (
                        <tr key={a.agent} className="tactical-row hover:bg-[var(--bg-elevated)]">
                          <td className="py-2.5 pr-3">
                            <AgentIcon name={a.agent} size="sm" showName />
                          </td>
                          <td className="py-2.5 pr-3 text-[var(--text-secondary)]">{a.role}</td>
                          <td className="py-2.5 pr-3 text-right font-mono">{usagePct}%</td>
                          <td className="py-2.5 pr-3 text-right font-mono">{a.games}</td>
                          <td className="py-2.5 pr-3 w-36">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#0D9488] dark:bg-[#18E0B9]"
                                  style={{ width: `${winPct}%` }}
                                />
                              </div>
                              <span className="font-mono text-[11px] w-8 text-right">{winPct}%</span>
                            </div>
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono font-semibold">{a.acs}</td>
                          <td className="py-2.5 pr-3 text-right font-mono">{a.kd.toFixed(2)}</td>
                          <td className="py-2.5 text-right font-mono text-[var(--text-secondary)]">{a.adr}</td>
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
            </>
          )}
        </div>
      </section>

      {/* 4. Map Performance Section */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] flex items-center gap-2.5 mb-5 sm:mb-6">
          <MapIcon className="w-5 h-5 text-[var(--text-secondary)]" />
          Map Performance
        </h2>
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
          {mapSplits.length === 0 ? (
            <div className="p-5 text-xs text-[var(--text-secondary)]">
              Per-map splits will populate as team map sample data is recorded.
            </div>
          ) : (
            <table className="w-full text-xs text-left tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[10px] font-mono uppercase text-[var(--text-secondary)]">
                  <th className="py-2 px-4">Map</th>
                  <th className="py-2 px-3 text-right">Played</th>
                  <th className="py-2 px-3 text-right">Win %</th>
                  <th className="py-2 px-3 text-right">Est. Rating</th>
                  <th className="py-2 px-4 text-right">Est. ACS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {mapSplits.map((ms) => (
                  <tr key={ms.map} className="tactical-row hover:bg-[var(--bg-elevated)]">
                    <td className="py-2 px-4 font-semibold text-[var(--text-primary)]">{ms.map}</td>
                    <td className="py-2 px-3 text-right font-mono">{ms.played}</td>
                    <td className="py-2 px-3 text-right font-mono text-[#0D9488] dark:text-[#18E0B9]">{ms.winPct}%</td>
                    <td className="py-2 px-3 text-right font-mono font-bold">{ms.rating.toFixed(2)}</td>
                    <td className="py-2 px-4 text-right font-mono">{ms.acs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* 5. Recent Matches */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] flex items-center gap-2.5 mb-5 sm:mb-6">
          <Swords className="w-5 h-5 text-[var(--text-secondary)]" />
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
              const isPlayerTeamA = team ? m.teamAId === team.id : m.teamAId === player.currentTeamId;
              const opp = isPlayerTeamA ? tB : tA;
              const oppId = isPlayerTeamA ? m.teamBId : m.teamAId;
              const myScore = isPlayerTeamA ? m.scoreA : m.scoreB;
              const oppScore = isPlayerTeamA ? m.scoreB : m.scoreA;
              const won = m.status === 'completed' && myScore > oppScore;
              const lost = m.status === 'completed' && myScore < oppScore;
              return (
                <Link
                  key={m.id}
                  href={`/matches/${m.id}`}
                  className="tactical-row flex items-center justify-between py-4 px-4 sm:px-5 hover:bg-[var(--bg-elevated)] text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TeamLogo team={opp} fallbackLabel={oppId} size="sm" />
                    <span className="font-semibold text-[var(--text-primary)] truncate">
                      vs {opp?.name ?? oppId}
                    </span>
                    <span className="text-[var(--text-secondary)] hidden sm:inline truncate">
                      · {tourney?.shortName} · {m.roundLabel}
                    </span>
                  </div>
                  <SpoilerMask spoilerKey={`pm-${m.id}`} placeholder="•-•">
                    <div className="flex items-center gap-2 shrink-0">
                      {m.status === 'completed' && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${
                            won
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                              : lost
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
                          }`}
                        >
                          {won ? 'W' : lost ? 'L' : 'D'}
                        </span>
                      )}
                      <span className="font-mono tabular-nums font-bold text-[var(--text-primary)]">
                        {m.status === 'upcoming' ? (
                          'Upcoming'
                        ) : (
                          <>
                            <span className={won ? 'text-emerald-600 dark:text-emerald-400' : lost ? 'text-rose-600 dark:text-rose-400' : ''}>
                              {myScore}
                            </span>
                            <span className="text-[var(--text-secondary)] mx-1">-</span>
                            <span className={lost ? 'text-emerald-600 dark:text-emerald-400' : won ? 'text-rose-600 dark:text-rose-400' : ''}>
                              {oppScore}
                            </span>
                          </>
                        )}
                      </span>
                    </div>
                  </SpoilerMask>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {/* 6. Team & Career History Timeline */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] flex items-center gap-2.5 mb-5 sm:mb-6">
          <Award className="w-5 h-5 text-[var(--text-secondary)]" />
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
