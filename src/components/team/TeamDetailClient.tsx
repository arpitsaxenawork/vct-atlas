'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  AlertTriangle,
  Star,
  Trophy,
  Users,
  ArrowRight,
  BarChart3,
  History,
  Swords,
} from 'lucide-react';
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
import { formatDateRange, formatUsd, TERRITORY_COLORS, useIsClient } from '@/lib/formatters';
import { TeamLogo } from '@/components/ui/TeamLogo';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { SpoilerMask } from '@/components/layout/SpoilerMask';
import { toSlug } from '@/lib/slug';

interface TeamDetailClientProps {
  team: Team;
  roster: Player[];
  rosterSourceLabel?: string;
  tournaments: Tournament[];
  matches: Match[];
  teams: Team[];
}

export function TeamDetailClient({
  team,
  roster,
  rosterSourceLabel,
  tournaments,
  matches,
  teams,
}: TeamDetailClientProps) {
  const isClient = useIsClient();
  const favoriteTeamIds = useAtlasStore((s) => s.favoriteTeamIds);
  const toggleFavoriteTeam = useAtlasStore((s) => s.toggleFavoriteTeam);
  const timezone = useAtlasStore((s) => s.timezone);
  const isFollowed = favoriteTeamIds.includes(team.id);
  const territoryMeta = TERRITORY_COLORS[team.territory];

  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const mapChartData = team.mapStats.map((m) => ({
    map: m.map,
    atk: m.atkWinPct,
    def: m.defWinPct,
  }));

  const transferBadgeClass = (action: string) => {
    switch (action) {
      case 'Joined':
      case 'Promoted':
        return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
      case 'Departed':
        return 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30';
      default:
        return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30';
    }
  };

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* 1. Team Header */}
      <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <TeamLogo team={team} size="xl" />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[var(--text-primary)]">
                  {team.name}
                </h1>
                <span className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border ${territoryMeta.badge}`}>
                  {team.territory} · {team.subRegion}
                </span>
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-hairline)]">
                  {team.tierStatus}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)] tabular-nums">
                <span>
                  Rank: <strong className="text-[var(--text-primary)] font-mono">#{team.territoryRank}</strong>
                </span>
                <span>
                  Earnings: <strong className="text-[var(--text-primary)] font-mono">{formatUsd(team.totalEarningsUsd)}</strong>
                </span>
                <span>
                  Points: <strong className="text-[var(--text-primary)] font-mono">{team.championshipPoints} pts</strong>
                </span>
                {team.recentForm.length > 0 && (
                  <span className="flex items-center gap-1">
                    Form:
                    <SpoilerMask spoilerKey={`team-form-${team.id}`} placeholder="•••••">
                      <span className="inline-flex items-center gap-1">
                        {team.recentForm.map((res, idx) => (
                          <span
                            key={idx}
                            className={`w-4 h-4 rounded text-[10px] font-mono font-bold inline-flex items-center justify-center ${
                              res === 'W'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                : 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {res}
                          </span>
                        ))}
                      </span>
                    </SpoilerMask>
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleFavoriteTeam(team.id)}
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

        <div
          className={`rounded border p-3 flex items-center justify-between gap-2 text-xs ${
            team.coreRetentionEligible
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {team.coreRetentionEligible ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>
              <strong>3-of-5 Core Roster Retention:</strong> {team.coreRetentionCount}/5 retained
            </span>
          </div>
          <Link href="/standings" className="font-semibold hover:underline shrink-0">
            Standings →
          </Link>
        </div>
      </section>

      {/* 2. Active Roster & Coaching Staff */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <div className="flex items-center justify-between mb-5 sm:mb-6">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[var(--text-secondary)]" />
            Active Roster &amp; Staff ({roster.length})
            {rosterSourceLabel === 'recent_matches' && (
              <span className="text-[10px] font-mono font-normal px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                From recent matches
              </span>
            )}
          </h2>
          {team.coachName && team.coachName !== '—' && (
            <span className="text-xs text-[var(--text-secondary)]">
              Head Coach: <strong className="text-[var(--text-primary)]">{team.coachName}</strong>
            </span>
          )}
        </div>

        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {roster.length === 0 ? (
            <div className="p-5 text-xs text-[var(--text-secondary)]">
              No active player stat lines linked in the 30-day VLR stats window.
            </div>
          ) : (
            roster.map((p) => (
              <Link
                key={p.id}
                href={`/players/${p.slug}`}
                className="group tactical-row flex items-center justify-between p-4 sm:p-5 hover:bg-[var(--bg-elevated)]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PlayerAvatar player={p} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--text-primary)]">{p.ign}</div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {p.realName} · {p.nationality} · {p.roles.join(', ')}
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums text-xs shrink-0">
                  <div className="font-bold text-emerald-600 dark:text-emerald-400">
                    {p.rating.toFixed(2)} R
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{p.acs} ACS</div>
                </div>
              </Link>
            ))
          )}
        </div>
      </section>

      {/* 3. Upcoming & Recent Matches */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] flex items-center gap-2.5 mb-5 sm:mb-6">
          <Swords className="w-5 h-5 text-[var(--text-secondary)]" />
          Upcoming &amp; Recent Matches ({matches.length})
        </h2>
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {matches.length === 0 ? (
            <div className="p-5 text-xs text-[var(--text-secondary)]">
              No recent or upcoming matches logged in the current VLR window.
            </div>
          ) : (
            matches.map((m) => {
              const isTeamA = m.teamAId === team.id;
              const oppId = isTeamA ? m.teamBId : m.teamAId;
              const opp = teamById.get(oppId);
              const myScore = isTeamA ? m.scoreA : m.scoreB;
              const oppScore = isTeamA ? m.scoreB : m.scoreA;
              const won = m.status === 'completed' && myScore > oppScore;
              const lost = m.status === 'completed' && myScore < oppScore;
              return (
                <Link
                  key={m.id}
                  href={`/matches/${m.id}`}
                  className="group tactical-row flex items-center justify-between py-4 px-4 sm:px-5 hover:bg-[var(--bg-elevated)] text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TeamLogo team={opp} fallbackLabel={oppId} size="sm" />
                    <span className="font-semibold text-[var(--text-primary)] truncate">
                      vs {opp?.name ?? oppId}
                    </span>
                    <span className="text-[var(--text-secondary)] truncate hidden sm:inline">
                      · {m.roundLabel}
                    </span>
                  </div>
                  <SpoilerMask spoilerKey={`tm-m-${m.id}`} placeholder="•-•">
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

      {/* 4. Season Tournament Journey */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] flex items-center gap-2.5 mb-5 sm:mb-6">
          <Trophy className="w-5 h-5 text-[var(--text-secondary)]" />
          Season Tournament Journey ({tournaments.length})
        </h2>
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {tournaments.length === 0 ? (
            <div className="p-5 text-xs text-[var(--text-secondary)]">
              No tournaments logged yet.
            </div>
          ) : (
            tournaments.map((t) => {
              const entry = t.participatingTeams.find((p) => p.teamId === team.id);
              return (
                <Link
                  key={t.id}
                  href={`/tournaments/${t.slug}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-[var(--bg-elevated)] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate">
                      {t.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] tabular-nums mt-0.5">
                      {formatDateRange(t.startDate, t.endDate, timezone, isClient)} ·{' '}
                      {entry?.qualificationSource ?? t.subRegion}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {entry?.finalPlacement && (
                      <SpoilerMask spoilerKey={`team-place-${team.id}-${t.id}`} placeholder="••">
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300">
                          {entry.finalPlacement}
                        </span>
                      </SpoilerMask>
                    )}
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {/* 5. Full Roster History & Transfer Log */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] flex items-center gap-2.5 mb-5 sm:mb-6">
          <History className="w-5 h-5 text-[var(--text-secondary)]" />
          Roster History &amp; Transfer Log ({team.transfers.length})
        </h2>
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {team.transfers.length === 0 ? (
            <div className="p-5 text-xs text-[var(--text-secondary)]">
              No roster transactions recorded in the current cycle.
            </div>
          ) : (
            team.transfers.map((tr, i) => (
              <div
                key={i}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 text-xs"
              >
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className={`text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded border ${transferBadgeClass(
                      tr.action
                    )}`}
                  >
                    {tr.action}
                  </span>
                  <Link
                    href={`/players/${toSlug(tr.playerIgn)}`}
                    className="font-semibold text-[var(--text-primary)] hover:text-[#FF4655]"
                  >
                    {tr.playerIgn}
                  </Link>
                  <span className="text-[var(--text-secondary)]">
                    {tr.action === 'Departed' ? 'to' : 'from'} <strong>{tr.fromOrToTeam}</strong>
                  </span>
                  {tr.note && (
                    <span className="text-[11px] text-[var(--text-secondary)]">· {tr.note}</span>
                  )}
                </div>
                <span className="font-mono tabular-nums text-[11px] text-[var(--text-secondary)] shrink-0">
                  {tr.date}
                </span>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 6. Map Pool & Performance Stats */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] flex items-center gap-2.5 mb-5 sm:mb-6">
          <BarChart3 className="w-5 h-5 text-[var(--text-secondary)]" />
          Map Pool &amp; Side Win Rates (%)
        </h2>
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          {mapChartData.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
              Detailed map stats are not available in the current VLR ranking snapshot.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mapChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                  <XAxis dataKey="map" stroke="var(--text-secondary)" fontSize={11} />
                  <YAxis stroke="var(--text-secondary)" fontSize={11} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-hairline)',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Bar dataKey="atk" name="Attack Win %" fill="#FF4655" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="def" name="Defense Win %" fill="#0284C7" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
