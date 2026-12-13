'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, LayoutGrid, List, MapPin, Radio } from 'lucide-react';
import { useAtlasStore } from '@/store/useAtlasStore';
import {
  formatDateRange,
  formatUsd,
  TERRITORY_COLORS,
  TERRITORY_SUBREGIONS,
  TIER_ORDER,
  TIER_STYLES,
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
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');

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

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div>
          <h1 className="text-lg font-bold text-[var(--text-primary)]">
            Events &amp; Tournaments ({filtered.length})
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Live Valorant events mapped to 2027 VCT Territories, Sub-regions, and Competitive Tiers.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded p-0.5 self-start">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded cursor-pointer ${
              viewMode === 'table'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)]'
            }`}
            title="Table View"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)]'
            }`}
            title="Grid View"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>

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

      {filtered.length === 0 ? (
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-10 text-center text-xs text-[var(--text-secondary)]">
          No events match your current filters.
        </div>
      ) : viewMode === 'table' ? (
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
          <table className="w-full text-xs text-left whitespace-nowrap">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[10px] font-mono uppercase text-[var(--text-secondary)]">
                <th className="py-2.5 px-3.5 sticky left-0 bg-[var(--bg-elevated)] z-10">Event</th>
                <th className="py-2.5 px-3">Tier</th>
                <th className="py-2.5 px-3">Territory</th>
                <th className="py-2.5 px-3">Format</th>
                <th className="py-2.5 px-3">Dates</th>
                <th className="py-2.5 px-3 text-right">Prize</th>
                <th className="py-2.5 px-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((t) => {
                const rt = getTournamentRuntimeStatus(t);
                const statusMeta = RUNTIME_STATUS_META[rt];
                const territoryMeta = TERRITORY_COLORS[t.territory];
                return (
                  <tr key={t.id} className="hover:bg-[var(--bg-elevated)] transition-colors">
                    <td className="py-2.5 px-3.5 font-semibold text-[var(--text-primary)] sticky left-0 bg-[var(--bg-surface)] z-10 max-w-[260px] truncate">
                      <Link href={`/tournaments/${t.slug}`} className="hover:text-[#FF4655]">
                        {t.name}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${TIER_STYLES[t.tier]}`}>
                        {t.tier}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${territoryMeta.badge}`}>
                        {t.territory} · {t.subRegion}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[var(--text-secondary)]">{t.format}</td>
                    <td className="py-2.5 px-3 tabular-nums text-[var(--text-secondary)]">
                      {formatDateRange(t.startDate, t.endDate, timezone)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-primary)]">
                      {formatUsd(t.prizePoolUsd)}
                    </td>
                    <td className="py-2.5 px-3.5 text-right">
                      <span
                        className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((t) => {
            const rt = getTournamentRuntimeStatus(t);
            const statusMeta = RUNTIME_STATUS_META[rt];
            const territoryMeta = TERRITORY_COLORS[t.territory];
            return (
              <Link
                key={t.id}
                href={`/tournaments/${t.slug}`}
                className="group rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] p-3.5 flex flex-col justify-between gap-2.5 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border ${TIER_STYLES[t.tier]}`}>
                      {t.tier}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border flex items-center gap-1 ${statusMeta.className}`}
                    >
                      {t.status === 'live' && <Radio className="w-2.5 h-2.5" />}
                      {statusMeta.label}
                    </span>
                  </div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                    {t.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] border ${territoryMeta.badge}`}>
                      {t.territory} · {t.subRegion}
                    </span>
                    <span className="flex items-center gap-1 text-[11px]">
                      <MapPin className="w-3 h-3" />
                      {t.isLan ? t.venue : 'Online'}
                    </span>
                  </div>
                </div>
                <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs tabular-nums">
                  <span className="text-[var(--text-secondary)]">
                    {formatDateRange(t.startDate, t.endDate, timezone)}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--text-secondary)] group-hover:text-[#FF4655]" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
