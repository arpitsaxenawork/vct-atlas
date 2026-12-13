'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Calendar, MapPin, Trophy, Layers, Users, Swords, Radio, ArrowUpRight } from 'lucide-react';
import { Match, Player, Team, Tournament, TournamentLink } from '@/types/vct';
import { useAtlasStore } from '@/store/useAtlasStore';
import {
  formatDateInTz,
  formatDateRange,
  formatUsd,
  STATUS_STYLES,
  TERRITORY_COLORS,
  TIER_STYLES,
} from '@/lib/formatters';
import { QualificationPathStrip } from './QualificationPathStrip';
import { BracketEngine } from './BracketEngine';
import { TeamBadge } from '@/components/ui/TeamBadge';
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
  const [activeTab, setActiveTab] = useState<'matches' | 'brackets' | 'teams'>('matches');
  const timezone = useAtlasStore((s) => s.timezone);

  const statusMeta = STATUS_STYLES[tournament.status];
  const territoryMeta = TERRITORY_COLORS[tournament.territory];
  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const topPlayers = useMemo(() => {
    const teamIds = new Set(tournament.participatingTeams.map((p) => p.teamId));
    return players
      .filter((p) => teamIds.has(p.currentTeamId))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 5);
  }, [tournament.participatingTeams, players]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-3">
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
            {tournament.status === 'live' && <Radio className="w-2.5 h-2.5" />}
            {statusMeta.label}
          </span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
              {tournament.name}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] max-w-3xl">{tournament.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3.5 py-2.5 shrink-0 text-xs tabular-nums">
            <div>
              <div className="text-[10px] text-[var(--text-secondary)] flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Dates
              </div>
              <div className="font-medium text-[var(--text-primary)] mt-0.5">
                {formatDateRange(tournament.startDate, tournament.endDate, timezone)}
              </div>
            </div>
            <div className="w-px h-7 bg-[var(--border-hairline)]" />
            <div>
              <div className="text-[10px] text-[var(--text-secondary)] flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Venue
              </div>
              <div className="font-medium text-[var(--text-primary)] mt-0.5">{tournament.venue}</div>
            </div>
            <div className="w-px h-7 bg-[var(--border-hairline)]" />
            <div>
              <div className="text-[10px] text-[var(--text-secondary)] flex items-center gap-1">
                <Trophy className="w-3 h-3" /> Prize Pool
              </div>
              <div className="font-mono font-bold text-[var(--text-primary)] mt-0.5">
                {formatUsd(tournament.prizePoolUsd)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <QualificationPathStrip
        upstream={upstream}
        downstream={downstream}
        currentTournament={tournament}
      />

      {/* Structure + Payouts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--text-secondary)]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Structure &amp; Format
            </h2>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between py-1.5 border-b border-[var(--border-hairline)]">
              <span className="text-[var(--text-secondary)]">Bracket Format</span>
              <span className="font-semibold text-[var(--text-primary)]">{tournament.format}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[var(--border-hairline)]">
              <span className="text-[var(--text-secondary)]">Match Series</span>
              <span className="font-medium text-[var(--text-primary)]">{tournament.matchFormatSummary}</span>
            </div>
            <p className="text-[var(--text-secondary)] pt-1">{tournament.seedingRules}</p>
          </div>
        </div>

        <div className="lg:col-span-7 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[var(--text-secondary)]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Prize Distribution
            </h2>
          </div>
          {tournament.payouts.length === 0 ? (
            <div className="text-xs text-[var(--text-secondary)] py-4">
              Prize breakdown not yet published.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left tabular-nums">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[10px] font-mono uppercase text-[var(--text-secondary)]">
                    <th className="py-1.5 pr-3">Place</th>
                    <th className="py-1.5 pr-3">Prize</th>
                    <th className="py-1.5 pr-3">Pts</th>
                    <th className="py-1.5">Qualification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {tournament.payouts.map((row) => (
                    <tr key={row.placement}>
                      <td className="py-1.5 pr-3 font-semibold text-[var(--text-primary)]">{row.placement}</td>
                      <td className="py-1.5 pr-3 font-mono text-[var(--text-primary)]">{formatUsd(row.prizeUsd)}</td>
                      <td className="py-1.5 pr-3 font-mono text-[var(--text-secondary)]">
                        {row.championshipPoints ? `+${row.championshipPoints}` : '-'}
                      </td>
                      <td className="py-1.5 text-[var(--text-secondary)]">{row.qualificationNote ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Tabs */}
      <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-4 border-b border-[var(--border-hairline)] flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('matches')}
            className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'matches'
                ? 'border-[#FF4655] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)]'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            Matches ({matches.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('brackets')}
            className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'brackets'
                ? 'border-[#FF4655] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)]'
            }`}
          >
            Brackets &amp; Standings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('teams')}
            className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'teams'
                ? 'border-[#FF4655] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Teams ({tournament.participatingTeams.length})
          </button>
        </div>

        <div className="p-4">
          {activeTab === 'matches' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 space-y-2">
                {matches.length === 0 ? (
                  <div className="py-6 text-xs text-[var(--text-secondary)]">
                    No live or recent matches recorded for this event yet.
                  </div>
                ) : (
                  matches.map((m) => {
                    const teamA = teamById.get(m.teamAId);
                    const teamB = teamById.get(m.teamBId);
                    return (
                      <Link
                        key={m.id}
                        href={`/matches/${m.id}`}
                        className="flex items-center justify-between rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-[var(--text-secondary)] px-3.5 py-2.5 transition-colors"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                            {m.roundLabel} · {formatDateInTz(m.scheduledAt, timezone)}
                          </div>
                          <div className="flex items-center gap-2.5 text-xs font-semibold text-[var(--text-primary)]">
                            <span>{teamA?.name ?? m.teamAId}</span>
                            <SpoilerMask spoilerKey={`tm-${m.id}`} placeholder="vs">
                              <span className="font-mono tabular-nums">
                                {m.status === 'upcoming' ? 'vs' : `${m.scoreA} - ${m.scoreB}`}
                              </span>
                            </SpoilerMask>
                            <span>{teamB?.name ?? m.teamBId}</span>
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                      </Link>
                    );
                  })
                )}
              </div>

              <div className="lg:col-span-4 space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)] font-semibold">
                  Top Rated Players
                </div>
                <div className="rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                  {topPlayers.length === 0 ? (
                    <div className="p-3 text-xs text-[var(--text-secondary)]">
                      No player stats linked yet.
                    </div>
                  ) : (
                    topPlayers.map((p) => {
                      const team = teamById.get(p.currentTeamId);
                      return (
                        <Link
                          key={p.id}
                          href={`/players/${p.slug}`}
                          className="flex items-center justify-between px-3 py-2 hover:bg-[var(--bg-surface)]"
                        >
                          <div className="flex items-center gap-2">
                            <TeamBadge team={team} size="sm" />
                            <span className="text-xs font-semibold text-[var(--text-primary)]">{p.ign}</span>
                          </div>
                          <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                            {p.rating.toFixed(2)} R · {p.acs} ACS
                          </span>
                        </Link>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'brackets' && <BracketEngine tournament={tournament} teams={teams} />}

          {activeTab === 'teams' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {tournament.participatingTeams.length === 0 ? (
                <div className="col-span-full py-6 text-center text-xs text-[var(--text-secondary)]">
                  Participating teams will appear once seeded.
                </div>
              ) : (
                tournament.participatingTeams.map((entry) => {
                  const team = teamById.get(entry.teamId);
                  if (!team) return null;
                  return (
                    <div
                      key={entry.teamId}
                      className="rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-3 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link href={`/teams/${team.slug}`} className="flex items-center gap-2 group">
                          <TeamBadge team={team} size="md" />
                          <div>
                            <div className="text-xs font-semibold text-[var(--text-primary)] group-hover:text-[#FF4655]">
                              {team.name}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                              Seed #{entry.seed} · {team.subRegion}
                            </div>
                          </div>
                        </Link>
                        {entry.finalPlacement && (
                          <SpoilerMask spoilerKey={`place-${tournament.id}-${team.id}`} placeholder="••">
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)]">
                              {entry.finalPlacement}
                            </span>
                          </SpoilerMask>
                        )}
                      </div>
                      <div className="pt-1.5 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px]">
                        <span className="text-[var(--text-secondary)]">Source:</span>
                        <span className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)]">
                          {entry.qualificationSource}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
