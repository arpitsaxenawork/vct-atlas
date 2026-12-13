'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Star, ArrowUpRight, AlertTriangle, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import { useAtlasStore } from '@/store/useAtlasStore';
import {
  formatDateInTz,
  TIER_ORDER,
  useIsClient,
} from '@/lib/formatters';
import { CompetitiveTier, Match, Team, Territory, Tournament, TournamentStatus } from '@/types/vct';
import { TeamLogo } from '@/components/ui/TeamLogo';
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
  const [upcomingLimit, setUpcomingLimit] = useState(15);
  const [resultsLimit, setResultsLimit] = useState(15);

  const resetSlices = () => {
    setUpcomingLimit(15);
    setResultsLimit(15);
  };

  const isClient = useIsClient();
  const timezone = useAtlasStore((s) => s.timezone);
  const spoilerFreeMode = useAtlasStore((s) => s.spoilerFreeMode);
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

  const grouped = useMemo(() => {
    return [
      { key: 'live', label: 'Live Now', items: filteredMatches.filter((m) => m.status === 'live') },
      { key: 'upcoming', label: 'Upcoming Matches', items: filteredMatches.filter((m) => m.status === 'upcoming') },
      { key: 'completed', label: 'Recent Results', items: filteredMatches.filter((m) => m.status === 'completed') },
    ].filter((g) => g.items.length > 0);
  }, [filteredMatches]);

  if (error) {
    return (
      <section className="max-w-5xl mx-auto rounded border border-rose-300 dark:border-rose-500/30 bg-[var(--bg-surface)] p-5 flex items-center justify-between gap-4">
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
    <div className="space-y-10">
      {/* Filter Bar */}
      <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMyFeedOnly((p) => !p);
              resetSlices();
            }}
            className={`flex items-center gap-1 px-2.5 h-8 rounded border text-xs font-medium transition-colors cursor-pointer ${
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
                onClick={() => {
                  setStatus(s);
                  resetSlices();
                }}
                className={`px-2.5 py-1 rounded capitalize transition-colors cursor-pointer ${
                  status === s
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {s === 'completed' ? 'Results' : s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={territory}
            onChange={(e) => {
              setTerritory(e.target.value as Territory | 'All');
              resetSlices();
            }}
            aria-label="Filter by territory"
            className="h-8 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2.5 text-xs text-[var(--text-primary)] focus:outline-none cursor-pointer"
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
            onChange={(e) => {
              setTier(e.target.value as CompetitiveTier | 'All');
              resetSlices();
            }}
            aria-label="Filter by tier"
            className="h-8 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2.5 text-xs text-[var(--text-primary)] focus:outline-none cursor-pointer"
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

      {/* Single-Column Stacked Match Groups */}
      {grouped.length === 0 ? (
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-10 text-center space-y-2">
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
        grouped.map((group) => {
          const limit =
            group.key === 'live'
              ? group.items.length
              : group.key === 'upcoming'
              ? upcomingLimit
              : resultsLimit;
          const visibleItems = group.items.slice(0, limit);
          const remaining = Math.max(0, group.items.length - visibleItems.length);
          const isExpanded = group.key !== 'live' && limit > 15;

          return (
          <section key={group.key} className="mt-8">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                {group.key === 'live' && <span className="radar-dot" />}
                <h3 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                  {group.label}
                </h3>
              </div>
              <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                {group.key === 'live'
                  ? `${group.items.length} live`
                  : `Showing ${visibleItems.length} of ${group.items.length}`}
              </span>
            </div>

            <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
              {visibleItems.map((m) => {
                const teamA = teamById.get(m.teamAId);
                const teamB = teamById.get(m.teamBId);
                const tourney = tournamentById.get(m.tournamentId);
                const aWon = m.status === 'completed' && m.scoreA > m.scoreB;
                const bWon = m.status === 'completed' && m.scoreB > m.scoreA;
                const maskNames = spoilerFreeMode && m.status === 'completed';

                return (
                  <Link
                    key={m.id}
                    href={`/matches/${m.id}`}
                    className="group tactical-row flex flex-col md:flex-row md:items-center justify-between gap-3 py-4 px-4 sm:px-5 hover:bg-[var(--bg-elevated)]"
                  >
                    {/* Left: Time / Status */}
                    <div className="flex items-center gap-2 md:w-32 shrink-0">
                      {m.status === 'live' ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#FF4655]">
                          <span className="radar-dot" /> LIVE
                        </span>
                      ) : m.status === 'upcoming' ? (
                        <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                          {formatDateInTz(m.scheduledAt, timezone, undefined, isClient)}
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono uppercase text-[var(--text-secondary)]">
                          FINAL
                        </span>
                      )}
                    </div>

                    {/* Center: [Team A] [Score] [Team B] */}
                    <div className="flex items-center justify-between md:justify-center gap-3 flex-1 min-w-0">
                      <div className="flex items-center justify-end gap-2 flex-1 min-w-0">
                        <span
                          className={`text-sm truncate text-right ${
                            !maskNames && aWon
                              ? 'font-bold text-[var(--text-primary)]'
                              : !maskNames && bWon
                              ? 'font-medium text-[var(--text-secondary)] opacity-75'
                              : 'font-semibold text-[var(--text-primary)]'
                          }`}
                        >
                          {teamA?.name ?? m.teamAId}
                        </span>
                        <TeamLogo team={teamA} fallbackLabel={m.teamAId} size="sm" />
                      </div>

                      <SpoilerMask spoilerKey={`mt-${m.id}`} placeholder="• : •">
                        <span className="px-2.5 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] font-mono tabular-nums text-lg sm:text-xl font-bold text-[var(--text-primary)] shrink-0">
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

                      <div className="flex items-center justify-start gap-2 flex-1 min-w-0">
                        <TeamLogo team={teamB} fallbackLabel={m.teamBId} size="sm" />
                        <span
                          className={`text-sm truncate ${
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

                    {/* Right: Full Event Name + Stage + Format */}
                    <div className="flex items-center justify-between md:justify-end gap-2.5 md:w-72 shrink-0 text-xs text-[var(--text-secondary)]">
                      <span className="md:text-right leading-snug">
                        <span className="text-[var(--text-primary)] font-medium">
                          {tourney?.name ?? 'Valorant'}
                        </span>
                        <span className="mx-1">·</span>
                        <span>{m.roundLabel}</span>
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] shrink-0">
                        Bo{m.bestOf}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
                    </div>
                  </Link>
                );
              })}
            </div>

            {(remaining > 0 || isExpanded) && (
              <div className="mt-4 mb-10 flex flex-wrap items-center gap-2">
                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      group.key === 'upcoming'
                        ? setUpcomingLimit((l) => l + 15)
                        : setResultsLimit((l) => l + 15)
                    }
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] hover:border-[#FF4655]/50 text-xs font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5 text-[#FF4655]" />
                    {group.key === 'upcoming'
                      ? `Show more upcoming matches (+${Math.min(15, remaining)})`
                      : `Show more results (+${Math.min(15, remaining)})`}
                    <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                      ({remaining} left)
                    </span>
                  </button>
                )}
                {isExpanded && (
                  <button
                    type="button"
                    onClick={() =>
                      group.key === 'upcoming' ? setUpcomingLimit(15) : setResultsLimit(15)
                    }
                    className="min-h-[44px] px-4 py-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                    Collapse
                  </button>
                )}
              </div>
            )}
          </section>
          );
        })
      )}
    </div>
  );
}
