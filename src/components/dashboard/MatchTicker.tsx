'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Radio, Star, ArrowUpRight, AlertTriangle, RefreshCw } from 'lucide-react';
import { useAtlasStore } from '@/store/useAtlasStore';
import {
  formatDateInTz,
  STATUS_STYLES,
  TERRITORY_COLORS,
  TIER_ORDER,
} from '@/lib/formatters';
import { CompetitiveTier, Match, Team, Territory, Tournament, TournamentStatus } from '@/types/vct';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { SpoilerMask } from '@/components/layout/SpoilerMask';

interface MatchTickerProps {
  matches: Match[];
  tournaments: Tournament[];
  teams: Team[];
  error?: string;
}

export function MatchTicker({ matches, tournaments, teams, error }: MatchTickerProps) {
  const [territory, setTerritory] = useState<Territory | 'All'>('All');
  const [tier, setTier] = useState<CompetitiveTier | 'All'>('All');
  const [status, setStatus] = useState<TournamentStatus | 'All'>('All');
  const [myFeedOnly, setMyFeedOnly] = useState(false);

  const timezone = useAtlasStore((s) => s.timezone);
  const favoriteTeamIds = useAtlasStore((s) => s.favoriteTeamIds);
  const favoriteSubRegions = useAtlasStore((s) => s.favoriteSubRegions);

  const tournamentById = useMemo(
    () => new Map(tournaments.map((t) => [t.id, t])),
    [tournaments]
  );
  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const filteredMatches = useMemo(() => {
    return matches
      .filter((m) => {
        const tourney = tournamentById.get(m.tournamentId);
        if (territory !== 'All' && tourney?.territory !== territory) return false;
        if (tier !== 'All' && tourney?.tier !== tier) return false;
        if (status !== 'All' && m.status !== status) return false;
        if (myFeedOnly) {
          const teamMatch =
            favoriteTeamIds.includes(m.teamAId) || favoriteTeamIds.includes(m.teamBId);
          const subMatch = tourney ? favoriteSubRegions.includes(tourney.subRegion) : false;
          if (!teamMatch && !subMatch) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rank = { live: 0, upcoming: 1, completed: 2 };
        return rank[a.status] - rank[b.status];
      });
  }, [
    matches,
    tournamentById,
    territory,
    tier,
    status,
    myFeedOnly,
    favoriteTeamIds,
    favoriteSubRegions,
  ]);

  if (error) {
    return (
      <section className="rounded border border-rose-300 dark:border-rose-500/30 bg-[var(--bg-surface)] p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Live Match Feed Unavailable
            </div>
            <div className="text-xs text-[var(--text-secondary)]">{error}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </section>
    );
  }

  return (
    <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
      {/* Compact Header & Filter Strip */}
      <div className="px-3.5 py-2.5 border-b border-[var(--border-hairline)] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#FF4655]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Matches
          </h2>
          <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
            ({filteredMatches.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMyFeedOnly((p) => !p)}
            className={`flex items-center gap-1 px-2.5 h-7 rounded border text-xs font-medium transition-colors cursor-pointer ${
              myFeedOnly
                ? 'bg-[#FF4655]/10 border-[#FF4655]/40 text-[#FF4655]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Star className={`w-3 h-3 ${myFeedOnly ? 'fill-[#FF4655]' : ''}`} />
            My Feed
          </button>

          <div className="flex items-center rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-0.5 text-xs">
            {(['All', 'live', 'upcoming', 'completed'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`px-2 py-0.5 rounded capitalize transition-colors cursor-pointer ${
                  status === s
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {s === 'completed' ? 'Results' : s}
              </button>
            ))}
          </div>

          <select
            value={territory}
            onChange={(e) => setTerritory(e.target.value as Territory | 'All')}
            aria-label="Filter by territory"
            className="h-7 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-xs text-[var(--text-primary)] focus:outline-none cursor-pointer"
          >
            <option value="All">All Regions</option>
            <option value="Americas">Americas</option>
            <option value="EMEA">EMEA</option>
            <option value="Pacific">Pacific</option>
            <option value="China">China</option>
            <option value="Global">Global</option>
          </select>

          <select
            value={tier}
            onChange={(e) => setTier(e.target.value as CompetitiveTier | 'All')}
            aria-label="Filter by tier"
            className="h-7 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-xs text-[var(--text-primary)] focus:outline-none cursor-pointer"
          >
            <option value="All">All Tiers</option>
            {TIER_ORDER.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dense Match Grid */}
      {filteredMatches.length === 0 ? (
        <div className="py-8 text-center space-y-2">
          <div className="text-xs text-[var(--text-secondary)]">
            No matches right now for these filters — view upcoming or recent results.
          </div>
          <button
            type="button"
            onClick={() => {
              setTerritory('All');
              setTier('All');
              setStatus('All');
              setMyFeedOnly(false);
            }}
            className="px-3 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 divide-y sm:divide-y-0 sm:gap-px bg-[var(--border-hairline)]">
          {filteredMatches.slice(0, 16).map((m) => {
            const teamA = teamById.get(m.teamAId);
            const teamB = teamById.get(m.teamBId);
            const tourney = tournamentById.get(m.tournamentId);
            const statusMeta = STATUS_STYLES[m.status];

            return (
              <Link
                key={m.id}
                href={`/matches/${m.id}`}
                className="group bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] p-3 flex flex-col justify-between gap-2.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {tourney && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          TERRITORY_COLORS[tourney.territory].dot
                        }`}
                      />
                    )}
                    <span className="text-[11px] text-[var(--text-secondary)] truncate">
                      {tourney?.shortName ?? 'Valorant'}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border flex items-center gap-1 ${statusMeta.className}`}
                  >
                    {m.status === 'live' && <Radio className="w-2.5 h-2.5" />}
                    {statusMeta.label}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <TeamBadge team={teamA} fallbackLabel={m.teamAId} size="sm" />
                      <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {teamA?.name ?? m.teamAId}
                      </span>
                    </div>
                    <SpoilerMask spoilerKey={`match-${m.id}-a`} placeholder="-">
                      <span
                        className={`font-mono tabular-nums text-xs font-bold ${
                          m.status === 'completed' && m.scoreA > m.scoreB
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {m.status === 'upcoming' ? '-' : m.scoreA}
                      </span>
                    </SpoilerMask>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <TeamBadge team={teamB} fallbackLabel={m.teamBId} size="sm" />
                      <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {teamB?.name ?? m.teamBId}
                      </span>
                    </div>
                    <SpoilerMask spoilerKey={`match-${m.id}-b`} placeholder="-">
                      <span
                        className={`font-mono tabular-nums text-xs font-bold ${
                          m.status === 'completed' && m.scoreB > m.scoreA
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {m.status === 'upcoming' ? '-' : m.scoreB}
                      </span>
                    </SpoilerMask>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)] text-[11px] text-[var(--text-secondary)] tabular-nums">
                  <span className="truncate">{m.roundLabel}</span>
                  <span className="flex items-center gap-1 font-mono shrink-0">
                    {m.status === 'upcoming' ? formatDateInTz(m.scheduledAt, timezone) : `Bo${m.bestOf}`}
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
