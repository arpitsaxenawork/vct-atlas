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
import { formatDateRange, formatUsd, TERRITORY_COLORS } from '@/lib/formatters';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { SpoilerMask } from '@/components/layout/SpoilerMask';

interface TeamDetailClientProps {
  team: Team;
  roster: Player[];
  tournaments: Tournament[];
  matches: Match[];
  teams: Team[];
}

export function TeamDetailClient({
  team,
  roster,
  tournaments,
  matches,
  teams,
}: TeamDetailClientProps) {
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

  return (
    <div className="space-y-4">
      {/* Team Header */}
      <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <TeamBadge team={team} size="lg" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">{team.name}</h1>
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
                Earnings:{' '}
                <strong className="text-[var(--text-primary)] font-mono">
                  {formatUsd(team.totalEarningsUsd)}
                </strong>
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

      {/* Championship Points & Map Pool */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[var(--text-secondary)]" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Championship Points
              </h2>
            </div>
            <Link href="/standings" className="text-xs text-[#FF4655] hover:underline">
              Standings →
            </Link>
          </div>

          <div className="rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-3.5 flex items-center justify-between tabular-nums">
            <div>
              <div className="text-[11px] text-[var(--text-secondary)]">Season Total</div>
              <div className="text-2xl font-mono font-bold text-[var(--text-primary)]">
                {team.championshipPoints} <span className="text-xs font-normal text-[var(--text-secondary)]">pts</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-[var(--text-secondary)]">{team.territory}</div>
              <div className="text-base font-mono font-bold text-[var(--text-primary)]">
                #{team.territoryRank}
              </div>
            </div>
          </div>

          <div
            className={`rounded border p-3 flex items-start gap-2 text-xs ${
              team.coreRetentionEligible
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200'
            }`}
          >
            {team.coreRetentionEligible ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-semibold">
                3-of-5 Core Retention: {team.coreRetentionCount}/5
              </div>
              <div className="opacity-80 text-[11px]">
                {team.coreRetentionEligible
                  ? 'Points and Cup/Champions seed eligibility preserved.'
                  : 'Below 3-of-5 threshold.'}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[var(--text-secondary)]" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Map Pool &amp; Side Win Rates (%)
              </h2>
            </div>
          </div>

          {mapChartData.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-[var(--text-secondary)]">
              Detailed map stats are not available in the current VLR ranking snapshot.
            </div>
          ) : (
            <div className="h-52 w-full">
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

      {/* Roster + Recent Matches & Events */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--text-secondary)]" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Tracked Players ({roster.length})
              </h2>
            </div>
          </div>

          {roster.length === 0 ? (
            <div className="text-xs text-[var(--text-secondary)] py-3">
              No individual player stat lines linked in the 30-day VLR stats window.
            </div>
          ) : (
            <div className="space-y-1.5">
              {roster.map((p) => (
                <Link
                  key={p.id}
                  href={`/players/${p.slug}`}
                  className="flex items-center justify-between rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-[var(--text-secondary)] px-3 py-2"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">{p.ign}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{p.roles.join(', ')}</div>
                  </div>
                  <div className="text-right font-mono tabular-nums text-xs">
                    <div className="font-bold text-emerald-600 dark:text-emerald-400">{p.rating.toFixed(2)} R</div>
                    <div className="text-[10px] text-[var(--text-secondary)]">{p.acs} ACS</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Recent Matches &amp; Events
          </h2>
          {matches.length > 0 ? (
            <div className="space-y-1.5">
              {matches.map((m) => {
                const oppId = m.teamAId === team.id ? m.teamBId : m.teamAId;
                const opp = teamById.get(oppId);
                return (
                  <Link
                    key={m.id}
                    href={`/matches/${m.id}`}
                    className="flex items-center justify-between rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-[var(--text-primary)]">
                      vs {opp?.name ?? oppId} · <span className="text-[var(--text-secondary)]">{m.roundLabel}</span>
                    </span>
                    <SpoilerMask spoilerKey={`tm-m-${m.id}`} placeholder="•-•">
                      <span className="font-mono tabular-nums font-bold text-[var(--text-primary)]">
                        {m.status === 'upcoming' ? 'Upcoming' : `${m.scoreA} - ${m.scoreB}`}
                      </span>
                    </SpoilerMask>
                  </Link>
                );
              })}
            </div>
          ) : tournaments.length === 0 ? (
            <div className="text-xs text-[var(--text-secondary)]">No recent matches logged.</div>
          ) : (
            <div className="space-y-1.5">
              {tournaments.map((t) => {
                const entry = t.participatingTeams.find((p) => p.teamId === team.id);
                return (
                  <Link
                    key={t.id}
                    href={`/tournaments/${t.slug}`}
                    className="block rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--text-primary)]">
                      <span>{t.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)] tabular-nums">
                      <span>{formatDateRange(t.startDate, t.endDate, timezone)}</span>
                      {entry?.finalPlacement && (
                        <SpoilerMask spoilerKey={`team-place-${team.id}-${t.id}`} placeholder="••">
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {entry.finalPlacement}
                          </span>
                        </SpoilerMask>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
