'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Globe2, MapPin, ArrowRight, Star, Users } from 'lucide-react';
import { vctService } from '@/services/vctService';
import { useAtlasStore } from '@/store/useAtlasStore';
import { TeamBadge } from '@/components/ui/TeamBadge';
import {
  formatDateRange,
  formatUsd,
  STATUS_STYLES,
  TERRITORY_COLORS,
  TERRITORY_SUBREGIONS,
  TIER_STYLES,
} from '@/lib/formatters';
import { SubRegion, Territory } from '@/types/vct';

const TERRITORIES: (Territory | 'All')[] = ['All', 'Americas', 'EMEA', 'Pacific', 'China', 'Global'];

export function TerritoryExplorer() {
  const [selectedTerritory, setSelectedTerritory] = useState<Territory | 'All'>('All');
  const [selectedSubRegion, setSelectedSubRegion] = useState<string>('All');
  const timezone = useAtlasStore((s) => s.timezone);
  const favoriteSubRegions = useAtlasStore((s) => s.favoriteSubRegions);
  const toggleFavoriteSubRegion = useAtlasStore((s) => s.toggleFavoriteSubRegion);

  const subRegions = useMemo(() => {
    if (selectedTerritory === 'All') return [];
    return TERRITORY_SUBREGIONS[selectedTerritory];
  }, [selectedTerritory]);

  const tournaments = useMemo(() => {
    return vctService.getTournaments({
      territory: selectedTerritory,
      subRegion: selectedSubRegion as SubRegion | 'All',
    });
  }, [selectedTerritory, selectedSubRegion]);

  const localTeams = useMemo(() => {
    return vctService.getTeams(selectedTerritory).filter((team) => {
      if (selectedSubRegion !== 'All' && team.subRegion !== selectedSubRegion) return false;
      return true;
    });
  }, [selectedTerritory, selectedSubRegion]);

  return (
    <section className="rounded-xl bg-[#121620] border border-[#232938] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#232938] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Globe2 className="w-4 h-4 text-sky-400" />
          <h2 className="text-sm font-semibold text-slate-100">
            Interactive Territory &amp; Sub-Region Explorer
          </h2>
        </div>

        {/* Territory Tabs */}
        <div className="flex flex-wrap items-center gap-1 bg-[#0B0E14] border border-[#232938] rounded-lg p-1">
          {TERRITORIES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setSelectedTerritory(t);
                setSelectedSubRegion('All');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                selectedTerritory === t
                  ? 'bg-[#1A2130] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t === 'All' ? 'Global Overview' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-Region Drilldown Strip */}
      {selectedTerritory !== 'All' && (
        <div className="px-4 sm:px-5 py-2.5 bg-[#0E121A] border-b border-[#232938] flex flex-wrap items-center gap-2">
          <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold mr-1">
            Sub-Regions:
          </span>
          <button
            type="button"
            onClick={() => setSelectedSubRegion('All')}
            className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer ${
              selectedSubRegion === 'All'
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                : 'bg-[#121620] text-slate-400 border border-[#232938] hover:text-slate-200'
            }`}
          >
            All {selectedTerritory}
          </button>
          {subRegions.map((sr) => {
            const isFav = favoriteSubRegions.includes(sr as SubRegion);
            return (
              <div key={sr} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => setSelectedSubRegion(sr)}
                  className={`px-2.5 py-1 rounded-l-md text-xs transition-colors cursor-pointer border-y border-l ${
                    selectedSubRegion === sr
                      ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                      : 'bg-[#121620] text-slate-300 border-[#232938] hover:text-white'
                  }`}
                >
                  {sr}
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavoriteSubRegion(sr as SubRegion)}
                  title={isFav ? 'Remove from My Feed' : 'Follow Sub-Region'}
                  className="px-1.5 py-1 rounded-r-md bg-[#121620] border border-[#232938] hover:bg-[#1B2130] cursor-pointer"
                >
                  <Star
                    className={`w-3 h-3 ${
                      isFav ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Tournaments List */}
      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {tournaments.map((t) => {
          const statusMeta = STATUS_STYLES[t.status];
          const territoryMeta = TERRITORY_COLORS[t.territory];
          return (
            <Link
              key={t.id}
              href={`/tournaments/${t.slug}`}
              className="group rounded-lg bg-[#0E121A] border border-[#232938] hover:border-[#36415A] p-4 flex flex-col justify-between gap-3 transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-medium px-2 py-0.5 rounded border ${TIER_STYLES[t.tier]}`}
                  >
                    {t.tier}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border ${statusMeta.className}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                <h3 className="text-sm font-semibold text-slate-100 group-hover:text-white leading-snug">
                  {t.name}
                </h3>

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

      {/* Local Teams in Selected Territory / Sub-Region */}
      {selectedTerritory !== 'All' && localTeams.length > 0 && (
        <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-1 border-t border-[#1D2332] space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold pt-2">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            Teams in {selectedSubRegion === 'All' ? selectedTerritory : selectedSubRegion} ({localTeams.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {localTeams.map((team) => (
              <Link
                key={team.id}
                href={`/teams/${team.slug}`}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0E121A] border border-[#232938] hover:border-[#36415A] text-xs transition-colors"
              >
                <TeamBadge team={team} size="sm" />
                <span className="font-medium text-slate-100">{team.name}</span>
                <span className="text-[10px] font-mono text-slate-500">{team.tierStatus}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
