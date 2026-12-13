'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, MapPin, Radio, Trophy } from 'lucide-react';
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

  const isClient = useIsClient();
  const timezone = useAtlasStore((s) => s.timezone);

  const subRegionOptions = useMemo(() => {
    if (territory === 'All') return Object.values(TERRITORY_SUBREGIONS).flat();
    return TERRITORY_SUBREGIONS[territory];
  }, [territory]);

  const filtered = useMemo(() => {
    return tournaments.filter((t) => {
      if (territory !== 'All' && t.territory !== territory) return false;
      if (subRegion !== 'All' && t.subRegion !== subRegion) return false;
      if (tier !== 'All' && t.tier !== tier) return false;
      if (format !== 'All' && t.format !== format) return false;
      if (status !== 'All' && t.status !== status) return false;
      return true;
    });
  }, [tournaments, territory, subRegion, tier, format, status]);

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

    return [
      { key: 'ongoing', label: 'Ongoing Now', items: ongoing },
      { key: 'upcoming', label: 'Upcoming Events', items: upcoming },
      { key: 'completed', label: 'Completed', items: completed },
    ].filter((g) => g.items.length > 0);
  }, [filtered]);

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
          onChange={(e) => setSubRegion(e.target.value)}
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
          onChange={(e) => setTier(e.target.value as CompetitiveTier | 'All')}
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
          onChange={(e) => setFormat(e.target.value as BracketFormat | 'All')}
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
          onChange={(e) => setStatus(e.target.value as TournamentStatus | 'All')}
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
        grouped.map((group) => (
          <section key={group.key} className="mt-8">
            <div className="flex items-center gap-2 mb-3">
              {group.key === 'ongoing' && <span className="radar-dot" />}
              <h3 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                {group.label} <span className="text-sm font-normal text-[var(--text-secondary)]">({group.items.length})</span>
              </h3>
            </div>

            <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
              {group.items.map((t) => {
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
          </section>
        ))
      )}
    </div>
  );
}
