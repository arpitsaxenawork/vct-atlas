'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown, ChevronUp, Loader2, MapPin, Radio, Trophy } from 'lucide-react';
import { useAtlasStore } from '@/store/useAtlasStore';
import {
  formatDateRange,
  formatUsd,
  TERRITORY_COLORS,
  TERRITORY_SUBREGIONS,
  TIER_ORDER,
  TIER_STYLES,
  useIsClient,
} from '@/lib/formatters';
import { getTournamentRuntimeStatus, RUNTIME_STATUS_META } from '@/lib/status';
import {
  BracketFormat,
  CompetitiveTier,
  Territory,
  Tournament,
  TournamentStatus,
} from '@/types/vct';

interface TournamentsDirectoryClientProps {
  tournaments: Tournament[];
}

const FORMATS: (BracketFormat | 'All')[] = [
  'All',
  'Triple-Elimination',
  'Double-Elimination',
  'Single-Elimination',
  'Swiss Stage',
  'GSL Groups',
];

export function TournamentsDirectoryClient({ tournaments }: TournamentsDirectoryClientProps) {
  const [territory, setTerritory] = useState<Territory | 'All'>('All');
  const [subRegion, setSubRegion] = useState<string>('All');
  const [tier, setTier] = useState<CompetitiveTier | 'All'>('All');
  const [format, setFormat] = useState<BracketFormat | 'All'>('All');
  const [status, setStatus] = useState<TournamentStatus | 'All'>('All');
  const [upcomingLimit, setUpcomingLimit] = useState(5);
  const [pastLimit, setPastLimit] = useState(5);
  const [extraPastEvents, setExtraPastEvents] = useState<Tournament[]>([]);
  const [pastPage, setPastPage] = useState(2);
  const [hasMorePastApi, setHasMorePastApi] = useState(true);
  const [loadingPast, setLoadingPast] = useState(false);

  const isClient = useIsClient();
  const timezone = useAtlasStore((s) => s.timezone);

  const resetSlices = () => {
    setUpcomingLimit(5);
    setPastLimit(5);
  };

  const allTournaments = useMemo(() => {
    const map = new Map<string, Tournament>();
    for (const t of tournaments) map.set(t.id, t);
    for (const t of extraPastEvents) {
      if (!map.has(t.id)) map.set(t.id, t);
    }
    return Array.from(map.values());
  }, [tournaments, extraPastEvents]);

  const subRegionOptions = useMemo(() => {
    if (territory === 'All') return Object.values(TERRITORY_SUBREGIONS).flat();
    return TERRITORY_SUBREGIONS[territory];
  }, [territory]);

  const filtered = useMemo(() => {
    return allTournaments.filter((t) => {
      if (territory !== 'All' && t.territory !== territory) return false;
      if (subRegion !== 'All' && t.subRegion !== subRegion) return false;
      if (tier !== 'All' && t.tier !== tier) return false;
      if (format !== 'All' && t.format !== format) return false;
      if (status !== 'All' && t.status !== status) return false;
      return true;
    });
  }, [allTournaments, territory, subRegion, tier, format, status]);

  const grouped = useMemo(() => {
    const ongoing: Tournament[] = [];
    const upcoming: Tournament[] = [];
    const completed: Tournament[] = [];

    for (const t of filtered) {
      const rt = getTournamentRuntimeStatus(t);
      if (rt === 'live_now' || rt === 'ongoing') ongoing.push(t);
      else if (rt === 'upcoming') upcoming.push(t);
      else completed.push(t);
    }

    upcoming.sort((a, b) => a.startDate.localeCompare(b.startDate));
    completed.sort((a, b) => b.endDate.localeCompare(a.endDate));

    return [
      { key: 'ongoing' as const, label: 'Ongoing Now', items: ongoing },
      { key: 'upcoming' as const, label: 'Upcoming Events', items: upcoming },
      { key: 'completed' as const, label: 'Past Events', items: completed },
    ].filter((g) => g.items.length > 0);
  }, [filtered]);

  const handleLoadMorePast = async (totalLoaded: number) => {
    const nextLimit = pastLimit + 10;
    setPastLimit(nextLimit);
    if (nextLimit > totalLoaded && hasMorePastApi && !loadingPast) {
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

  return (
    <div className="space-y-10">
      <header className="space-y-2 pb-6 border-b border-[var(--border-hairline)]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
          2026–2027 Circuit
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[var(--text-primary)]">
          Events &amp; Tournaments ({filtered.length})
        </h1>
        <p className="text-sm font-normal leading-relaxed text-[var(--text-secondary)] max-w-2xl">
          Live Valorant events mapped to 2027 VCT Territories, Sub-regions, and Competitive Tiers.
        </p>
      </header>

      {/* Filters */}
      <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 flex flex-wrap items-center gap-2 text-xs">
        <select
          value={territory}
          onChange={(e) => {
            setTerritory(e.target.value as Territory | 'All');
            setSubRegion('All');
            resetSlices();
          }}
          className="h-8 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-[var(--text-primary)] focus:outline-none cursor-pointer"
        >
          <option value="All">All Territories</option>
          <option value="Americas">Americas</option>
          <option value="EMEA">EMEA</option>
          <option value="Pacific">Pacific</option>
          <option value="China">China</option>
          <option value="Global">Global</option>
        </select>

        <select
          value={subRegion}
          onChange={(e) => {
            setSubRegion(e.target.value);
            resetSlices();
          }}
          className="h-8 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-[var(--text-primary)] focus:outline-none cursor-pointer"
        >
          <option value="All">All Sub-regions</option>
          {subRegionOptions.map((sr) => (
            <option key={sr} value={sr}>
              {sr}
            </option>
          ))}
        </select>

        <select
          value={tier}
          onChange={(e) => {
            setTier(e.target.value as CompetitiveTier | 'All');
            resetSlices();
          }}
          className="h-8 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-[var(--text-primary)] focus:outline-none cursor-pointer"
        >
          <option value="All">All Tiers</option>
          {TIER_ORDER.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={format}
          onChange={(e) => {
            setFormat(e.target.value as BracketFormat | 'All');
            resetSlices();
          }}
          className="h-8 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-[var(--text-primary)] focus:outline-none cursor-pointer"
        >
          {FORMATS.map((f) => (
            <option key={f} value={f}>
              {f === 'All' ? 'All Formats' : f}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as TournamentStatus | 'All');
            resetSlices();
          }}
          className="h-8 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-[var(--text-primary)] focus:outline-none cursor-pointer"
        >
          <option value="All">All Statuses</option>
          <option value="live">Live</option>
          <option value="upcoming">Upcoming</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* Grouped Stacked Rows */}
      {grouped.length === 0 ? (
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-10 text-center text-xs text-[var(--text-secondary)]">
          No events match your current filters.
        </div>
      ) : (
        grouped.map((group) => {
          const limit =
            group.key === 'ongoing'
              ? group.items.length
              : group.key === 'upcoming'
              ? upcomingLimit
              : pastLimit;
          const visibleItems = group.items.slice(0, limit);
          const remaining = Math.max(0, group.items.length - visibleItems.length);
          const hasMore =
            group.key === 'upcoming'
              ? remaining > 0
              : group.key === 'completed'
              ? remaining > 0 || hasMorePastApi
              : false;
          const isExpanded = group.key !== 'ongoing' && limit > 5;

          return (
          <section key={group.key} className="mt-8">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                {group.key === 'ongoing' && <span className="radar-dot" />}
                <h3 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                  {group.label}
                </h3>
              </div>
              <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                {group.key === 'ongoing'
                  ? `${group.items.length} active`
                  : `Showing ${visibleItems.length} of ${group.items.length}${
                      group.key === 'completed' && hasMorePastApi ? '+' : ''
                    }`}
              </span>
            </div>

            <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
              {visibleItems.map((t) => {
                const rt = getTournamentRuntimeStatus(t);
                const statusMeta = RUNTIME_STATUS_META[rt];
                const territoryMeta = TERRITORY_COLORS[t.territory];

                return (
                  <Link
                    key={t.id}
                    href={`/tournaments/${t.slug}`}
                    className="group tactical-row flex flex-col md:flex-row md:items-center justify-between gap-2.5 px-4 py-3.5 hover:bg-[var(--bg-elevated)]"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0 mt-0.5">
                        <Trophy className="w-4 h-4 text-[#F5A623]" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[#FF4655] leading-snug">
                          {t.name}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className={`px-1.5 py-0.5 rounded border ${TIER_STYLES[t.tier]}`}>
                            {t.tier}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded border ${territoryMeta.badge}`}>
                            {t.territory} · {t.subRegion}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                            <MapPin className="w-3 h-3" />
                            {t.isLan ? t.venue : 'Online'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0 text-xs tabular-nums pl-11 md:pl-0">
                      <span className="text-[var(--text-secondary)]">
                        {formatDateRange(t.startDate, t.endDate, timezone, isClient)}
                      </span>
                      <span className="font-mono font-semibold text-[var(--text-primary)] w-20 text-right">
                        {formatUsd(t.prizePoolUsd)}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border flex items-center gap-1 ${statusMeta.className}`}
                      >
                        {statusMeta.pulse && <Radio className="w-2.5 h-2.5 animate-pulse" />}
                        {statusMeta.label}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-secondary)] hidden sm:block" />
                    </div>
                  </Link>
                );
              })}
            </div>

            {(hasMore || isExpanded) && (
              <div className="mt-4 mb-10 flex flex-wrap items-center gap-2">
                {hasMore && (
                  <button
                    type="button"
                    disabled={group.key === 'completed' && loadingPast}
                    onClick={() => {
                      if (group.key === 'upcoming') {
                        setUpcomingLimit((l) => l + 10);
                      } else {
                        void handleLoadMorePast(group.items.length);
                      }
                    }}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] hover:border-[#FF4655]/50 text-xs font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {group.key === 'completed' && loadingPast ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF4655]" />
                        Loading past events...
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5 text-[#FF4655]" />
                        {group.key === 'upcoming'
                          ? `Show more future events (+${Math.min(10, remaining)})`
                          : 'Show more past events (+10)'}
                        {remaining > 0 && (
                          <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                            ({remaining}
                            {group.key === 'completed' && hasMorePastApi ? '+' : ''} left)
                          </span>
                        )}
                      </>
                    )}
                  </button>
                )}

                {group.key === 'upcoming' && remaining > 0 && (
                  <button
                    type="button"
                    onClick={() => setUpcomingLimit(group.items.length)}
                    className="min-h-[44px] px-4 py-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    Show all ({group.items.length})
                  </button>
                )}

                {isExpanded && (
                  <button
                    type="button"
                    onClick={() =>
                      group.key === 'upcoming' ? setUpcomingLimit(5) : setPastLimit(5)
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
