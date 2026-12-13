'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Filter,
  LayoutGrid,
  List,
  MapPin,
  Radio,
  Trophy,
} from 'lucide-react';
import { vctService } from '@/services/vctService';
import { useAtlasStore } from '@/store/useAtlasStore';
import {
  formatDateRange,
  formatUsd,
  STATUS_STYLES,
  TERRITORY_COLORS,
  TERRITORY_SUBREGIONS,
  TIER_ORDER,
  TIER_STYLES,
} from '@/lib/formatters';
import {
  BracketFormat,
  CompetitiveTier,
  Territory,
  TournamentStatus,
} from '@/types/vct';

const FORMATS: (BracketFormat | 'All')[] = [
  'All',
  'Triple-Elimination',
  'Double-Elimination',
  'Single-Elimination',
  'Swiss Stage',
  'GSL Groups',
];

export function TournamentsDirectoryClient() {
  const [territory, setTerritory] = useState<Territory | 'All'>('All');
  const [subRegion, setSubRegion] = useState<string>('All');
  const [tier, setTier] = useState<CompetitiveTier | 'All'>('All');
  const [format, setFormat] = useState<BracketFormat | 'All'>('All');
  const [status, setStatus] = useState<TournamentStatus | 'All'>('All');
  const [minPrize, setMinPrize] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const timezone = useAtlasStore((s) => s.timezone);

  const subRegionOptions = useMemo(() => {
    if (territory === 'All') return Object.values(TERRITORY_SUBREGIONS).flat();
    return TERRITORY_SUBREGIONS[territory];
  }, [territory]);

  const filtered = useMemo(() => {
    return vctService
      .getTournaments({ territory, tier, status })
      .filter((t) => {
        if (subRegion !== 'All' && t.subRegion !== subRegion) return false;
        if (format !== 'All' && t.format !== format) return false;
        if (t.prizePoolUsd < minPrize) return false;
        return true;
      });
  }, [territory, subRegion, tier, format, status, minPrize]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-amber-400 mb-1">
            <Trophy className="w-3.5 h-3.5" />
            2026–2027 Circuit Directory
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
            All Tournaments ({filtered.length})
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Filter every Open Qualifier, Play-In, Open Playoff, Kickoff, Territory Cup, Masters, and Champions event.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[#121620] border border-[#232938] rounded-lg p-1 self-start">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              viewMode === 'grid' ? 'bg-[#1D2434] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Grid View"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              viewMode === 'table' ? 'bg-[#1D2434] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Table View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="rounded-xl bg-[#121620] border border-[#232938] p-3.5 flex flex-wrap items-center gap-2.5 text-xs">
        <div className="flex items-center gap-1.5 text-slate-400 mr-1">
          <Filter className="w-3.5 h-3.5" />
          <span className="font-medium">Filters:</span>
        </div>

        <select
          value={territory}
          onChange={(e) => {
            setTerritory(e.target.value as Territory | 'All');
            setSubRegion('All');
          }}
          className="bg-[#0B0E14] border border-[#232938] rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none cursor-pointer"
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
          className="bg-[#0B0E14] border border-[#232938] rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none cursor-pointer"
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
          className="bg-[#0B0E14] border border-[#232938] rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none cursor-pointer"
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
          className="bg-[#0B0E14] border border-[#232938] rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none cursor-pointer"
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
          className="bg-[#0B0E14] border border-[#232938] rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none cursor-pointer"
        >
          <option value="All">All Statuses</option>
          <option value="live">Live</option>
          <option value="upcoming">Upcoming</option>
          <option value="completed">Completed</option>
        </select>

        <select
          value={minPrize}
          onChange={(e) => setMinPrize(Number(e.target.value))}
          className="bg-[#0B0E14] border border-[#232938] rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none cursor-pointer"
        >
          <option value={0}>Any Prize Pool</option>
          <option value={50000}>$50K+ Prize</option>
          <option value={150000}>$150K+ Prize</option>
          <option value={500000}>$500K+ Prize</option>
          <option value={1000000}>$1M+ Prize</option>
        </select>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-[#121620] border border-[#232938] py-12 text-center text-sm text-slate-500">
          No tournaments match your selected filters.
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((t) => {
            const statusMeta = STATUS_STYLES[t.status];
            const territoryMeta = TERRITORY_COLORS[t.territory];
            return (
              <Link
                key={t.id}
                href={`/tournaments/${t.slug}`}
                className="group rounded-xl bg-[#121620] border border-[#232938] hover:border-[#36415A] p-4 flex flex-col justify-between gap-3 transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded border ${TIER_STYLES[t.tier]}`}
                    >
                      {t.tier}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border flex items-center gap-1 ${statusMeta.className}`}
                    >
                      {t.status === 'live' && <Radio className="w-2.5 h-2.5" />}
                      {statusMeta.label}
                    </span>
                  </div>

                  <h2 className="text-sm font-semibold text-slate-100 group-hover:text-white leading-snug">
                    {t.name}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] border ${territoryMeta.badge}`}>
                      {t.territory} · {t.subRegion}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] text-slate-500">
                      <MapPin className="w-3 h-3" />
                      {t.isLan ? t.venue : 'Online'}
                    </span>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#1C2230] flex items-center justify-between text-xs">
                  <div>
                    <div className="text-[11px] text-slate-500">
                      {formatDateRange(t.startDate, t.endDate, timezone)}
                    </div>
                    <div className="font-mono text-slate-300 font-medium">
                      {formatUsd(t.prizePoolUsd)} · {t.format}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#FF4655] group-hover:translate-x-0.5 transition-all" />
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl bg-[#121620] border border-[#232938] overflow-x-auto">
          <table className="w-full text-xs text-left whitespace-nowrap">
            <thead>
              <tr className="border-b border-[#232938] bg-[#0E121A] text-[10px] font-mono uppercase text-slate-500">
                <th className="py-3 px-4 sticky left-0 bg-[#0E121A] z-10">Tournament</th>
                <th className="py-3 px-3">Tier</th>
                <th className="py-3 px-3">Region</th>
                <th className="py-3 px-3">Format</th>
                <th className="py-3 px-3">Dates</th>
                <th className="py-3 px-3 text-right">Prize Pool</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C2230]">
              {filtered.map((t) => {
                const statusMeta = STATUS_STYLES[t.status];
                const territoryMeta = TERRITORY_COLORS[t.territory];
                return (
                  <tr key={t.id} className="hover:bg-[#161C29] transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-100 sticky left-0 bg-[#121620] z-10">
                      <Link href={`/tournaments/${t.slug}`} className="hover:text-[#FF4655]">
                        {t.name}
                      </Link>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`text-[10px] px-2 py-0.5 rounded border ${TIER_STYLES[t.tier]}`}>
                        {t.tier}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`text-[10px] px-2 py-0.5 rounded border ${territoryMeta.badge}`}>
                        {t.territory} · {t.subRegion}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">{t.format}</td>
                    <td className="py-3 px-3 text-slate-400">
                      {formatDateRange(t.startDate, t.endDate, timezone)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-amber-300">
                      {formatUsd(t.prizePoolUsd)}
                    </td>
                    <td className="py-3 px-4 text-right">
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
      )}
    </div>
  );
}
