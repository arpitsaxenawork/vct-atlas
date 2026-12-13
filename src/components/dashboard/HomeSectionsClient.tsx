'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown, ChevronUp, Loader2, Radio, Star } from 'lucide-react';
import { Match, Team, Territory, Tournament } from '@/types/vct';
import { useAtlasStore } from '@/store/useAtlasStore';
import { formatDateInTz, formatDateRange, formatUsd, TERRITORY_COLORS, useIsClient } from '@/lib/formatters';
import { getTournamentRuntimeStatus, RUNTIME_STATUS_META } from '@/lib/status';
import { TeamLogo } from '@/components/ui/TeamLogo';
import { SpoilerMask } from '@/components/layout/SpoilerMask';

interface HomeSectionsClientProps {
  matches: Match[];
  tournaments: Tournament[];
  teams: Team[];
  error?: string;
}

export function HomeSectionsClient({
  matches,
  tournaments,
  teams,
  error,
}: HomeSectionsClientProps) {
  const [territory, setTerritory] = useState<Territory | 'All'>('All');
  const [myFeedOnly, setMyFeedOnly] = useState(false);
  const [upcomingEventsLimit, setUpcomingEventsLimit] = useState(5);
  const [pastEventsLimit, setPastEventsLimit] = useState(5);
  const [extraPastEvents, setExtraPastEvents] = useState<Tournament[]>([]);
  const [pastPage, setPastPage] = useState(2);
  const [hasMorePastApi, setHasMorePastApi] = useState(true);
  const [loadingPast, setLoadingPast] = useState(false);

  const isClient = useIsClient();
  const timezone = useAtlasStore((s) => s.timezone);
  const spoilerFreeMode = useAtlasStore((s) => s.spoilerFreeMode);
  const favoriteTeamIds = useAtlasStore((s) => s.favoriteTeamIds);
  const favoriteSubRegions = useAtlasStore((s) => s.favoriteSubRegions);

  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const tourneyById = useMemo(() => new Map(tournaments.map((t) => [t.id, t])), [tournaments]);

  const filterMatch = (m: Match) => {
    const t = tourneyById.get(m.tournamentId);
    if (territory !== 'All' && t?.territory !== territory) return false;
    if (myFeedOnly) {
      const teamHit = favoriteTeamIds.includes(m.teamAId) || favoriteTeamIds.includes(m.teamBId);
      const subHit = t ? favoriteSubRegions.includes(t.subRegion) : false;
      if (!teamHit && !subHit) return false;
    }
    return true;
  };

  const liveMatches = useMemo(
    () => matches.filter((m) => m.status === 'live' && filterMatch(m)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [matches, territory, myFeedOnly, favoriteTeamIds, favoriteSubRegions]
  );

  const upcomingMatches = useMemo(
    () => matches.filter((m) => m.status === 'upcoming' && filterMatch(m)).slice(0, 10),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [matches, territory, myFeedOnly, favoriteTeamIds, favoriteSubRegions]
  );

  const recentResults = useMemo(
    () => matches.filter((m) => m.status === 'completed' && filterMatch(m)).slice(0, 12),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [matches, territory, myFeedOnly, favoriteTeamIds, favoriteSubRegions]
  );

  const allTournaments = useMemo(() => {
    const map = new Map<string, Tournament>();
    for (const t of tournaments) map.set(t.id, t);
    for (const t of extraPastEvents) {
      if (!map.has(t.id)) map.set(t.id, t);
    }
    return Array.from(map.values());
  }, [tournaments, extraPastEvents]);

  const ongoingEvents = useMemo(() => {
    return allTournaments.filter((t) => {
      if (territory !== 'All' && t.territory !== territory) return false;
      const hasLiveMatch = matches.some((m) => m.tournamentId === t.id && m.status === 'live');
      const rt = getTournamentRuntimeStatus(t, hasLiveMatch);
      return rt === 'live_now' || rt === 'ongoing';
    });
  }, [allTournaments, matches, territory]);

  const upcomingEvents = useMemo(() => {
    return allTournaments
      .filter((t) => {
        if (territory !== 'All' && t.territory !== territory) return false;
        const hasLiveMatch = matches.some((m) => m.tournamentId === t.id && m.status === 'live');
        return getTournamentRuntimeStatus(t, hasLiveMatch) === 'upcoming';
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [allTournaments, matches, territory]);

  const pastEvents = useMemo(() => {
    return allTournaments
      .filter((t) => {
        if (territory !== 'All' && t.territory !== territory) return false;
        const hasLiveMatch = matches.some((m) => m.tournamentId === t.id && m.status === 'live');
        return getTournamentRuntimeStatus(t, hasLiveMatch) === 'completed';
      })
      .sort((a, b) => b.endDate.localeCompare(a.endDate));
  }, [allTournaments, matches, territory]);

  const handleLoadMorePastEvents = async () => {
    const nextLimit = pastEventsLimit + 10;
    setPastEventsLimit(nextLimit);
    if (nextLimit > pastEvents.length && hasMorePastApi && !loadingPast) {
      setLoadingPast(true);
      try {
        const nextPage = pastPage + 1;
        const res = await fetch(`/api/events?type=completed&page=${nextPage}`);
        if (res.ok) {
          const data = (await res.json()) as { events?: Tournament[]; hasMore?: boolean };
          if (data.events && data.events.length > 0) {
            setExtraPastEvents((prev) => [...prev, ...data.events!]);
          }
          setPastPage(nextPage);
          setHasMorePastApi(Boolean(data.hasMore));
        }
      } finally {
        setLoadingPast(false);
      }
    }
  };

  const renderMatchRow = (m: Match) => {
    const teamA = teamById.get(m.teamAId);
    const teamB = teamById.get(m.teamBId);
    const tourney = tourneyById.get(m.tournamentId);
    const aWon = m.status === 'completed' && m.scoreA > m.scoreB;
    const bWon = m.status === 'completed' && m.scoreB > m.scoreA;
    const maskNames = spoilerFreeMode && m.status === 'completed';

    return (
      <Link
        key={m.id}
        href={`/matches/${m.id}`}
        className="group tactical-row flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 px-4 sm:px-5 hover:bg-[var(--bg-elevated)]"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {m.status === 'live' ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#FF4655]/15 text-[#FF4655] border border-[#FF4655]/40 shrink-0">
              <Radio className="w-2.5 h-2.5 animate-pulse" /> LIVE NOW
            </span>
          ) : (
            <span className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)] w-28 shrink-0">
              {m.status === 'upcoming' ? formatDateInTz(m.scheduledAt, timezone, undefined, isClient) : 'FINAL'}
            </span>
          )}

          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <TeamLogo team={teamA} fallbackLabel={m.teamAId} size="sm" />
              <span
                className={`text-sm truncate ${
                  !maskNames && aWon
                    ? 'font-bold text-[var(--text-primary)]'
                    : !maskNames && bWon
                    ? 'font-medium text-[var(--text-secondary)] opacity-75'
                    : 'font-semibold text-[var(--text-primary)]'
                }`}
              >
                {teamA?.name ?? m.teamAId}
              </span>
            </div>

            <SpoilerMask spoilerKey={`home-m-${m.id}`} placeholder="• - •">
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

            <div className="flex items-center gap-2 min-w-0">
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
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-[var(--text-secondary)] shrink-0">
          <span className="truncate max-w-[240px]">
            {tourney?.shortName ?? 'Valorant'} · {m.roundLabel}
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </div>
      </Link>
    );
  };

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Global Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Americas', 'EMEA', 'Pacific', 'China', 'Global'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTerritory(t);
                setUpcomingEventsLimit(5);
                setPastEventsLimit(5);
              }}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                territory === t
                  ? 'bg-[#FF4655] text-white'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t === 'All' ? 'All Regions' : t}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setMyFeedOnly((p) => !p)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-medium transition-colors cursor-pointer ${
            myFeedOnly
              ? 'bg-[#FF4655]/10 border-[#FF4655]/40 text-[#FF4655]'
              : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${myFeedOnly ? 'fill-[#FF4655]' : ''}`} />
          My Feed
        </button>
      </div>

      {error && (
        <div className="rounded border border-rose-300 dark:border-rose-500/30 bg-[var(--bg-surface)] p-4 text-xs text-rose-600 dark:text-rose-400">
          Live VLR feed error: {error}
        </div>
      )}

      {/* Section 1: Live Matches & Ongoing Events */}
      <section>
        <div className="flex items-center justify-between mb-5 sm:mb-6">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)] flex items-center gap-2.5">
            <span className="radar-dot" />
            Live Matches &amp; Ongoing Events
          </h2>
          <Link href="/tournaments" className="text-xs font-medium text-[#FF4655] hover:underline">
            All Events →
          </Link>
        </div>

        <div className="tactical-corners rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {liveMatches.map(renderMatchRow)}

          {ongoingEvents.length > 0 ? (
            ongoingEvents.map((ev) => {
              const hasLive = matches.some((m) => m.tournamentId === ev.id && m.status === 'live');
              const rt = getTournamentRuntimeStatus(ev, hasLive);
              const meta = RUNTIME_STATUS_META[rt];
              return (
                <Link
                  key={ev.id}
                  href={`/tournaments/${ev.slug}`}
                  className="group tactical-row flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-4 px-4 sm:px-5 hover:bg-[var(--bg-elevated)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${meta.className}`}
                    >
                      {meta.pulse && <Radio className="w-2.5 h-2.5 animate-pulse" />}
                      {meta.label}
                    </span>
                    <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {ev.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs shrink-0">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border ${TERRITORY_COLORS[ev.territory].badge}`}>
                      {ev.territory} · {ev.subRegion}
                    </span>
                    <span className="text-[var(--text-secondary)] tabular-nums">
                      {ev.participatingTeams.length} teams
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                  </div>
                </Link>
              );
            })
          ) : liveMatches.length === 0 ? (
            <div className="px-4 py-5 text-xs text-[var(--text-secondary)]">
              No matches actively in progress right now. Check upcoming matches below.
            </div>
          ) : null}
        </div>
      </section>

      {/* Section 2: Upcoming Matches */}
      <section>
        <div className="flex items-center justify-between mb-5 sm:mb-6">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)]">
            Upcoming Matches ({upcomingMatches.length})
          </h2>
          <Link href="/matches" className="text-xs font-medium text-[#FF4655] hover:underline">
            Full Schedule →
          </Link>
        </div>

        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {upcomingMatches.length === 0 ? (
            <div className="px-4 py-6 text-xs text-[var(--text-secondary)]">
              No upcoming matches scheduled for these filters.
            </div>
          ) : (
            upcomingMatches.map(renderMatchRow)
          )}
        </div>
      </section>

      {/* Section 3: Recent Results */}
      <section>
        <div className="flex items-center justify-between mb-5 sm:mb-6">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)]">
            Recent Results ({recentResults.length})
          </h2>
          <Link href="/matches" className="text-xs font-medium text-[#FF4655] hover:underline">
            All Results →
          </Link>
        </div>

        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {recentResults.length === 0 ? (
            <div className="px-4 py-6 text-xs text-[var(--text-secondary)]">
              No recent results for these filters.
            </div>
          ) : (
            recentResults.map(renderMatchRow)
          )}
        </div>
      </section>

      {/* Section 4: Upcoming (Future) Events */}
      {upcomingEvents.length > 0 && (
        <section className="pt-8 border-t border-[var(--border-hairline)]">
          <div className="flex items-center justify-between gap-2 mb-5 sm:mb-6">
            <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)]">
              Upcoming Events
            </h2>
            <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
              Showing {Math.min(upcomingEventsLimit, upcomingEvents.length)} of {upcomingEvents.length}
            </span>
          </div>

          <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
            {upcomingEvents.slice(0, upcomingEventsLimit).map((ev) => (
              <Link
                key={ev.id}
                href={`/tournaments/${ev.slug}`}
                className="group tactical-row flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-4 px-4 sm:px-5 hover:bg-[var(--bg-elevated)]"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[#FF4655] truncate">
                    {ev.name}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border ${TERRITORY_COLORS[ev.territory].badge}`}>
                      {ev.territory} · {ev.subRegion}
                    </span>
                    <span className="tabular-nums">
                      {formatDateRange(ev.startDate, ev.endDate, timezone, isClient)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs shrink-0">
                  {ev.prizePoolUsd > 0 && (
                    <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatUsd(ev.prizePoolUsd)}
                    </span>
                  )}
                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                </div>
              </Link>
            ))}
          </div>

          {(upcomingEvents.length > upcomingEventsLimit || upcomingEventsLimit > 5) && (
            <div className="mt-4 mb-10 flex flex-wrap items-center gap-2">
              {upcomingEvents.length > upcomingEventsLimit && (
                <button
                  type="button"
                  onClick={() => setUpcomingEventsLimit((l) => l + 10)}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] hover:border-[#FF4655]/50 text-xs font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ChevronDown className="w-3.5 h-3.5 text-[#FF4655]" />
                  Show more future events (+{Math.min(10, upcomingEvents.length - upcomingEventsLimit)})
                  <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                    ({upcomingEvents.length - upcomingEventsLimit} left)
                  </span>
                </button>
              )}
              {upcomingEvents.length > upcomingEventsLimit && (
                <button
                  type="button"
                  onClick={() => setUpcomingEventsLimit(upcomingEvents.length)}
                  className="min-h-[44px] px-4 py-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  Show all ({upcomingEvents.length})
                </button>
              )}
              {upcomingEventsLimit > 5 && (
                <button
                  type="button"
                  onClick={() => setUpcomingEventsLimit(5)}
                  className="min-h-[44px] px-4 py-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  Collapse
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {/* Section 5: Past / Completed Events */}
      {pastEvents.length > 0 && (
        <section className="pt-8 border-t border-[var(--border-hairline)]">
          <div className="flex items-center justify-between gap-2 mb-5 sm:mb-6">
            <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)]">
              Past Events
            </h2>
            <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
              Showing {Math.min(pastEventsLimit, pastEvents.length)} of {pastEvents.length}
              {hasMorePastApi ? '+' : ''}
            </span>
          </div>

          <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
            {pastEvents.slice(0, pastEventsLimit).map((ev) => (
              <Link
                key={ev.id}
                href={`/tournaments/${ev.slug}`}
                className="group tactical-row flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-4 px-4 sm:px-5 hover:bg-[var(--bg-elevated)]"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[#FF4655] truncate">
                    {ev.name}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border ${TERRITORY_COLORS[ev.territory].badge}`}>
                      {ev.territory} · {ev.subRegion}
                    </span>
                    <span className="tabular-nums">
                      {formatDateRange(ev.startDate, ev.endDate, timezone, isClient)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs shrink-0">
                  {ev.prizePoolUsd > 0 && (
                    <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatUsd(ev.prizePoolUsd)}
                    </span>
                  )}
                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                </div>
              </Link>
            ))}
          </div>

          {(pastEvents.length > pastEventsLimit || hasMorePastApi || pastEventsLimit > 5) && (
            <div className="mt-4 mb-10 flex flex-wrap items-center gap-2">
              {(pastEvents.length > pastEventsLimit || hasMorePastApi) && (
                <button
                  type="button"
                  disabled={loadingPast}
                  onClick={() => void handleLoadMorePastEvents()}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] hover:border-[#FF4655]/50 text-xs font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loadingPast ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF4655]" />
                      Loading past events...
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5 text-[#FF4655]" />
                      Show more past events (+10)
                      {pastEvents.length > pastEventsLimit && (
                        <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                          ({pastEvents.length - pastEventsLimit}
                          {hasMorePastApi ? '+' : ''} left)
                        </span>
                      )}
                    </>
                  )}
                </button>
              )}
              {pastEventsLimit > 5 && (
                <button
                  type="button"
                  onClick={() => setPastEventsLimit(5)}
                  className="min-h-[44px] px-4 py-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  Collapse
                </button>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
