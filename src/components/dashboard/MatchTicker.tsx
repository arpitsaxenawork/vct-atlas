'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Radio, Star, ArrowUpRight, Filter } from 'lucide-react';
import { vctService } from '@/services/vctService';
import { useAtlasStore } from '@/store/useAtlasStore';
import {
  formatDateInTz,
  STATUS_STYLES,
  TERRITORY_COLORS,
  TERRITORY_SUBREGIONS,
  TIER_ORDER,
} from '@/lib/formatters';
import { CompetitiveTier, Territory, TournamentStatus } from '@/types/vct';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { SpoilerMask } from '@/components/layout/SpoilerMask';

export function MatchTicker() {
  const [territory, setTerritory] = useState<Territory | 'All'>('All');
  const [subRegion, setSubRegion] = useState<string>('All');
  const [tier, setTier] = useState<CompetitiveTier | 'All'>('All');
  const [status, setStatus] = useState<TournamentStatus | 'All'>('All');
  const [myFeedOnly, setMyFeedOnly] = useState(false);

  const timezone = useAtlasStore((s) => s.timezone);
  const favoriteTeamIds = useAtlasStore((s) => s.favoriteTeamIds);
  const favoritePlayerIds = useAtlasStore((s) => s.favoritePlayerIds);
  const favoriteSubRegions = useAtlasStore((s) => s.favoriteSubRegions);

  const favoritePlayerTeamIds = useMemo(() => {
    return new Set(
      favoritePlayerIds
        .map((pid) => vctService.getPlayerById(pid)?.currentTeamId)
        .filter((tid): tid is string => Boolean(tid))
    );
  }, [favoritePlayerIds]);

  const subRegionOptions = useMemo(() => {
    if (territory === 'All') {
      return Object.values(TERRITORY_SUBREGIONS).flat();
    }
    return TERRITORY_SUBREGIONS[territory];
  }, [territory]);

  const filteredMatches = useMemo(() => {
    const all = vctService.getMatches();
    return all
      .filter((m) => {
        const tourney = vctService.getTournamentById(m.tournamentId);
        if (!tourney) return false;
        if (territory !== 'All' && tourney.territory !== territory) return false;
        if (subRegion !== 'All' && tourney.subRegion !== subRegion) return false;
        if (tier !== 'All' && tourney.tier !== tier) return false;
        if (status !== 'All' && m.status !== status) return false;
        if (myFeedOnly) {
          const teamMatch =
            favoriteTeamIds.includes(m.teamAId) ||
            favoriteTeamIds.includes(m.teamBId) ||
            favoritePlayerTeamIds.has(m.teamAId) ||
            favoritePlayerTeamIds.has(m.teamBId);
          const subMatch = favoriteSubRegions.includes(tourney.subRegion);
          if (!teamMatch && !subMatch) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rank = { live: 0, upcoming: 1, completed: 2 };
        return rank[a.status] - rank[b.status];
      });
  }, [
    territory,
    subRegion,
    tier,
    status,
    myFeedOnly,
    favoriteTeamIds,
    favoritePlayerTeamIds,
    favoriteSubRegions,
  ]);

  return (
    <section className="rounded-xl bg-[#121620] border border-[#232938] overflow-hidden">
      {/* Header & Filters */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#232938] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-[#FF4655] animate-pulse" />
          <h2 className="text-sm font-semibold tracking-tight text-slate-100">
            Live &amp; Upcoming Match Ticker
          </h2>
          <span className="text-xs font-mono text-slate-500">
            ({filteredMatches.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* My Feed Toggle */}
          <button
            type="button"
            onClick={() => setMyFeedOnly((p) => !p)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              myFeedOnly
                ? 'bg-[#FF4655]/15 border-[#FF4655]/40 text-[#FF4655]'
                : 'bg-[#0B0E14] border-[#232938] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${myFeedOnly ? 'fill-[#FF4655]' : ''}`} />
            My Feed
          </button>

          {/* Status Pills */}
          <div className="flex items-center rounded-lg bg-[#0B0E14] border border-[#232938] p-0.5 text-xs">
            {(['All', 'live', 'upcoming', 'completed'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`px-2 py-1 rounded-md capitalize transition-colors cursor-pointer ${
                  status === s
                    ? 'bg-[#1A2130] text-slate-100 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Territory Filter */}
          <div className="flex items-center gap-1 bg-[#0B0E14] border border-[#232938] rounded-lg px-2 py-1">
            <Filter className="w-3 h-3 text-slate-500" />
            <select
              value={territory}
              onChange={(e) => {
                setTerritory(e.target.value as Territory | 'All');
                setSubRegion('All');
              }}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="All" className="bg-[#121620]">All Territories</option>
              <option value="Americas" className="bg-[#121620]">Americas</option>
              <option value="EMEA" className="bg-[#121620]">EMEA</option>
              <option value="Pacific" className="bg-[#121620]">Pacific</option>
              <option value="China" className="bg-[#121620]">China</option>
              <option value="Global" className="bg-[#121620]">Global</option>
            </select>
          </div>

          {/* Sub-region Filter */}
          <select
            value={subRegion}
            onChange={(e) => setSubRegion(e.target.value)}
            className="bg-[#0B0E14] border border-[#232938] rounded-lg px-2 py-1 text-xs text-slate-200 focus:outline-none cursor-pointer"
          >
            <option value="All" className="bg-[#121620]">All Sub-regions</option>
            {subRegionOptions.map((sr) => (
              <option key={sr} value={sr} className="bg-[#121620]">
                {sr}
              </option>
            ))}
          </select>

          {/* Tier Filter */}
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value as CompetitiveTier | 'All')}
            className="bg-[#0B0E14] border border-[#232938] rounded-lg px-2 py-1 text-xs text-slate-200 focus:outline-none cursor-pointer"
          >
            <option value="All" className="bg-[#121620]">All Tiers</option>
            {TIER_ORDER.map((t) => (
              <option key={t} value={t} className="bg-[#121620]">
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Match Cards Grid */}
      {filteredMatches.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-500">
          No matches match your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 divide-y md:divide-y-0 md:gap-px bg-[#232938]">
          {filteredMatches.map((m) => {
            const teamA = vctService.getTeamById(m.teamAId);
            const teamB = vctService.getTeamById(m.teamBId);
            const tourney = vctService.getTournamentById(m.tournamentId);
            const statusMeta = STATUS_STYLES[m.status];

            return (
              <Link
                key={m.id}
                href={`/matches/${m.id}`}
                className="group bg-[#121620] hover:bg-[#161B28] p-4 flex flex-col justify-between gap-3 transition-colors"
              >
                {/* Top row: Tournament + Status */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {tourney && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          TERRITORY_COLORS[tourney.territory].dot
                        }`}
                      />
                    )}
                    <span className="text-[11px] text-slate-400 truncate">
                      {tourney?.shortName} · {m.roundLabel}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border flex items-center gap-1 ${statusMeta.className}`}
                  >
                    {m.status === 'live' && <Radio className="w-2.5 h-2.5" />}
                    {statusMeta.label}
                  </span>
                </div>

                {/* Teams & Score */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <TeamBadge team={teamA} size="sm" />
                      <span className="text-sm font-semibold text-slate-100 truncate">
                        {teamA?.name ?? 'TBD'}
                      </span>
                    </div>
                    <SpoilerMask spoilerKey={`match-${m.id}-a`} placeholder="-">
                      <span
                        className={`font-mono text-sm font-bold ${
                          m.status === 'completed' && m.scoreA > m.scoreB
                            ? 'text-emerald-400'
                            : 'text-slate-200'
                        }`}
                      >
                        {m.status === 'upcoming' ? '-' : m.scoreA}
                      </span>
                    </SpoilerMask>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <TeamBadge team={teamB} size="sm" />
                      <span className="text-sm font-semibold text-slate-100 truncate">
                        {teamB?.name ?? 'TBD'}
                      </span>
                    </div>
                    <SpoilerMask spoilerKey={`match-${m.id}-b`} placeholder="-">
                      <span
                        className={`font-mono text-sm font-bold ${
                          m.status === 'completed' && m.scoreB > m.scoreA
                            ? 'text-emerald-400'
                            : 'text-slate-200'
                        }`}
                      >
                        {m.status === 'upcoming' ? '-' : m.scoreB}
                      </span>
                    </SpoilerMask>
                  </div>
                </div>

                {/* Bottom row: Time & Bo */}
                <div className="flex items-center justify-between pt-2 border-t border-[#1D2332] text-[11px] text-slate-500">
                  <span>{formatDateInTz(m.scheduledAt, timezone)}</span>
                  <span className="flex items-center gap-1 font-mono text-slate-400 group-hover:text-slate-200">
                    Bo{m.bestOf}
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
