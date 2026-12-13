'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { Calendar, MapPin, Trophy, Layers, Users, Swords, Radio, ArrowUpRight } from 'lucide-react';
import { Match, Player, Team, Tournament, TournamentLink } from '@/types/vct';
import { useAtlasStore } from '@/store/useAtlasStore';
import {
  formatDateInTz,
  formatDateRange,
  formatUsd,
  TERRITORY_COLORS,
  TIER_STYLES,
  useIsClient,
} from '@/lib/formatters';
import { getTournamentRuntimeStatus, RUNTIME_STATUS_META } from '@/lib/status';
import { QualificationPathStrip } from './QualificationPathStrip';
import { BracketEngine } from './BracketEngine';
import { TeamLogo } from '@/components/ui/TeamLogo';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { AgentIcon } from '@/components/ui/AgentIcon';
import { SpoilerMask } from '@/components/layout/SpoilerMask';

interface TournamentDetailClientProps {
  tournament: Tournament;
  upstream: { link: TournamentLink; tournament: Tournament }[];
  downstream: { link: TournamentLink; tournament: Tournament }[];
  matches: Match[];
  teams: Team[];
  players: Player[];
}

export function TournamentDetailClient({
  tournament,
  upstream,
  downstream,
  matches,
  teams,
  players,
}: TournamentDetailClientProps) {
  const isClient = useIsClient();
  const timezone = useAtlasStore((s) => s.timezone);
  const spoilerFreeMode = useAtlasStore((s) => s.spoilerFreeMode);

  const hasLiveMatch = matches.some((m) => m.status === 'live');
  const rtStatus = getTournamentRuntimeStatus(tournament, hasLiveMatch);
  const statusMeta = RUNTIME_STATUS_META[rtStatus];
  const territoryMeta = TERRITORY_COLORS[tournament.territory];
  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const topPlayers = useMemo(() => {
    const teamIds = new Set(tournament.participatingTeams.map((p) => p.teamId));
    return players
      .filter((p) => teamIds.has(p.currentTeamId))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 8);
  }, [tournament.participatingTeams, players]);

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* 1. Event Header */}
      <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${TIER_STYLES[tournament.tier]}`}>
            {tournament.tier}
          </span>
          <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${territoryMeta.badge}`}>
            {tournament.territory} · {tournament.subRegion}
          </span>
          <span
            className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border flex items-center gap-1 ${statusMeta.className}`}
          >
            {statusMeta.pulse && <Radio className="w-2.5 h-2.5 animate-pulse" />}
            {statusMeta.label}
          </span>
        </div>

        <div className="space-y-2.5">
          <h1 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[var(--text-primary)]">
            {tournament.name}
          </h1>
          <p className="text-sm font-normal leading-relaxed text-[var(--text-secondary)] max-w-3xl">
            {tournament.description}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border-hairline)] text-xs tabular-nums">
          <div>
            <div className="text-[10px] text-[var(--text-secondary)] flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Dates
            </div>
            <div className="font-medium text-[var(--text-primary)] mt-0.5">
              {formatDateRange(tournament.startDate, tournament.endDate, timezone, isClient)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[var(--text-secondary)] flex items-center gap-1">
              <MapPin className="w-3 h-3" /> Venue
            </div>
            <div className="font-medium text-[var(--text-primary)] mt-0.5">{tournament.venue}</div>
          </div>
          <div>
            <div className="text-[10px] text-[var(--text-secondary)] flex items-center gap-1">
              <Trophy className="w-3 h-3" /> Prize Pool
            </div>
            <div className="font-mono font-bold text-[var(--text-primary)] mt-0.5">
              {formatUsd(tournament.prizePoolUsd)}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Qualification Path Strip */}
      <QualificationPathStrip
        upstream={upstream}
        downstream={downstream}
        currentTournament={tournament}
      />

      {/* 3. Bracket & Standings */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] mb-5 sm:mb-6">
          Bracket &amp; Standings ({tournament.format})
        </h2>
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-6">
          <BracketEngine tournament={tournament} teams={teams} />
        </div>
      </section>

      {/* 4. Matches List */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] flex items-center gap-2.5 mb-5 sm:mb-6">
          <Swords className="w-5 h-5 text-[var(--text-secondary)]" />
          Matches ({matches.length})
        </h2>
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {matches.length === 0 ? (
            <div className="p-5 text-xs text-[var(--text-secondary)]">
              No live or recent matches recorded for this event yet.
            </div>
          ) : (
            matches.map((m) => {
              const teamA = teamById.get(m.teamAId);
              const teamB = teamById.get(m.teamBId);
              const aWon = m.status === 'completed' && m.scoreA > m.scoreB;
              const bWon = m.status === 'completed' && m.scoreB > m.scoreA;
              const maskNames = spoilerFreeMode && m.status === 'completed';
              return (
                <Link
                  key={m.id}
                  href={`/matches/${m.id}`}
                  className="group tactical-row flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-4 px-4 sm:px-5 hover:bg-[var(--bg-elevated)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)] w-28 shrink-0">
                      {m.status === 'live' ? 'LIVE NOW' : formatDateInTz(m.scheduledAt, timezone, undefined, isClient)}
                    </span>
                    <div className="flex items-center gap-2 min-w-0">
                      <TeamLogo team={teamA} fallbackLabel={m.teamAId} size="sm" />
                      <span
                        className={`text-xs truncate ${
                          !maskNames && aWon
                            ? 'font-bold text-[var(--text-primary)]'
                            : !maskNames && bWon
                            ? 'font-medium text-[var(--text-secondary)] opacity-75'
                            : 'font-semibold text-[var(--text-primary)]'
                        }`}
                      >
                        {teamA?.name ?? m.teamAId}
                      </span>
                      <SpoilerMask spoilerKey={`tm-${m.id}`} placeholder="vs">
                        <span className="font-mono tabular-nums text-xs font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                          {m.status === 'upcoming' ? (
                            'vs'
                          ) : (
                            <>
                              <span className={aWon ? 'text-emerald-600 dark:text-emerald-400' : bWon ? 'text-rose-600 dark:text-rose-400' : ''}>
                                {m.scoreA}
                              </span>
                              <span className="text-[var(--text-secondary)] mx-1">:</span>
                              <span className={bWon ? 'text-emerald-600 dark:text-emerald-400' : aWon ? 'text-rose-600 dark:text-rose-400' : ''}>
                                {m.scoreB}
                              </span>
                            </>
                          )}
                        </span>
                      </SpoilerMask>
                      <TeamLogo team={teamB} fallbackLabel={m.teamBId} size="sm" />
                      <span
                        className={`text-xs truncate ${
                          !maskNames && bWon
                            ? 'font-bold text-[var(--text-primary)]'
                            : !maskNames && aWon
                            ? 'font-medium text-[var(--text-secondary)] opacity-75'
                            : 'font-semibold text-[var(--text-primary)]'
                        }`}
                      >
                        {teamB?.name ?? m.teamBId}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] shrink-0">
                    <span>{m.roundLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {/* 5. Participating Teams */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] flex items-center gap-2.5 mb-5 sm:mb-6">
          <Users className="w-5 h-5 text-[var(--text-secondary)]" />
          Participating Teams ({tournament.participatingTeams.length})
        </h2>
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {tournament.participatingTeams.length === 0 ? (
            <div className="p-5 text-xs text-[var(--text-secondary)]">
              Participating teams will appear once seeded.
            </div>
          ) : (
            tournament.participatingTeams.map((entry) => {
              const team = teamById.get(entry.teamId);
              if (!team) return null;
              return (
                <div
                  key={entry.teamId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3"
                >
                  <Link href={`/teams/${team.slug}`} className="flex items-center gap-3 group">
                    <TeamLogo team={team} size="md" />
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[#FF4655]">
                        {team.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                        Seed #{entry.seed} · {team.subRegion}
                      </div>
                    </div>
                  </Link>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-primary)]">
                      {entry.qualificationSource}
                    </span>
                    {entry.finalPlacement && (
                      <SpoilerMask spoilerKey={`place-${tournament.id}-${team.id}`} placeholder="••">
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300">
                          {entry.finalPlacement}
                        </span>
                      </SpoilerMask>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 6. Structure, Payouts & Top Players */}
      <section className="pt-8 border-t border-[var(--border-hairline)]">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] flex items-center gap-2.5 mb-5 sm:mb-6">
          <Layers className="w-5 h-5 text-[var(--text-secondary)]" />
          Format, Prize Breakdown &amp; Stat Leaders
        </h2>

        <div className="space-y-6">

        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2 text-xs">
          <div className="flex justify-between py-1 border-b border-[var(--border-hairline)]">
            <span className="text-[var(--text-secondary)]">Format</span>
            <span className="font-semibold text-[var(--text-primary)]">{tournament.format}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-[var(--border-hairline)]">
            <span className="text-[var(--text-secondary)]">Series</span>
            <span className="font-medium text-[var(--text-primary)]">{tournament.matchFormatSummary}</span>
          </div>
          <p className="text-[var(--text-secondary)] pt-1">{tournament.seedingRules}</p>
        </div>

        {tournament.payouts.length > 0 && (
          <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
            <table className="w-full text-xs text-left tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[10px] font-mono uppercase text-[var(--text-secondary)]">
                  <th className="py-2 px-4">Place</th>
                  <th className="py-2 px-3">Prize</th>
                  <th className="py-2 px-3">Pts</th>
                  <th className="py-2 px-4">Qualification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {tournament.payouts.map((row) => (
                  <tr key={row.placement}>
                    <td className="py-2 px-4 font-semibold text-[var(--text-primary)]">{row.placement}</td>
                    <td className="py-2 px-3 font-mono text-[var(--text-primary)]">{formatUsd(row.prizeUsd)}</td>
                    <td className="py-2 px-3 font-mono text-[var(--text-secondary)]">
                      {row.championshipPoints ? `+${row.championshipPoints}` : '-'}
                    </td>
                    <td className="py-2 px-4 text-[var(--text-secondary)]">{row.qualificationNote ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {topPlayers.length > 0 && (
          <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
            {topPlayers.map((p) => {
              const team = teamById.get(p.currentTeamId);
              return (
                <Link
                  key={p.id}
                  href={`/players/${p.slug}`}
                  className="tactical-row flex items-center justify-between px-4 py-2.5 hover:bg-[var(--bg-elevated)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <PlayerAvatar player={p} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--text-primary)]">{p.ign}</div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">{team?.name ?? p.realName}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden sm:flex items-center gap-1">
                      {p.agentPool.slice(0, 3).map((a) => (
                        <AgentIcon key={a.agent} name={a.agent} size="sm" />
                      ))}
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                      <strong className="text-[#0D9488] dark:text-[#18E0B9]">{p.rating.toFixed(2)}</strong> R · {p.acs} ACS
                    </span>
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
