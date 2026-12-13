'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, Star } from 'lucide-react';
import { Team, Territory } from '@/types/vct';
import { TERRITORY_COLORS, TERRITORY_SUBREGIONS, formatUsd } from '@/lib/formatters';
import { useAtlasStore } from '@/store/useAtlasStore';
import { TeamLogo } from '@/components/ui/TeamLogo';

interface TeamsDirectoryClientProps {
  teams: Team[];
}

export function TeamsDirectoryClient({ teams }: TeamsDirectoryClientProps) {
  const [query, setQuery] = useState('');
  const [territory, setTerritory] = useState<Territory | 'All'>('All');
  const [subRegion, setSubRegion] = useState<string>('All');

  const favoriteTeamIds = useAtlasStore((s) => s.favoriteTeamIds);
  const toggleFavoriteTeam = useAtlasStore((s) => s.toggleFavoriteTeam);

  const subRegionOptions = useMemo(() => {
    if (territory === 'All') return Object.values(TERRITORY_SUBREGIONS).flat();
    return TERRITORY_SUBREGIONS[territory];
  }, [territory]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teams
      .filter((t) => {
        if (territory !== 'All' && t.territory !== territory) return false;
        if (subRegion !== 'All' && t.subRegion !== subRegion) return false;
        if (
          q &&
          !t.name.toLowerCase().includes(q) &&
          !t.tag.toLowerCase().includes(q) &&
          !t.subRegion.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.worldRank - b.worldRank || a.name.localeCompare(b.name));
  }, [teams, query, territory, subRegion]);

  return (
    <div className="space-y-10">
      <header className="space-y-2 pb-6 border-b border-[var(--border-hairline)]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
          Organizations &amp; Rosters
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[var(--text-primary)]">
          Teams Directory ({filtered.length})
        </h1>
        <p className="text-sm font-normal leading-relaxed text-[var(--text-secondary)] max-w-2xl">
          All tracked Valorant organizations across Americas, EMEA, Pacific, China, and Global events.
        </p>
      </header>

      {/* Filters */}
      <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 flex flex-wrap items-center gap-2 text-xs">
        <div className="flex items-center gap-2 flex-1 min-w-[200px] h-8 px-2.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
          <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search team name, tag, or sub-region..."
            className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
        </div>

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
      </div>

      {filtered.length === 0 ? (
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-10 text-center space-y-2">
          <div className="text-xs text-[var(--text-secondary)]">
            No teams match your current filters.
          </div>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTerritory('All');
              setSubRegion('All');
            }}
            className="px-3 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
          {filtered.map((tm) => {
            const isFav = favoriteTeamIds.includes(tm.id);
            const territoryMeta = TERRITORY_COLORS[tm.territory];
            return (
              <div
                key={tm.id}
                className="tactical-row flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--bg-elevated)] tabular-nums"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-[var(--text-secondary)] w-7 shrink-0">
                    {tm.territoryRank < 99 ? `#${tm.territoryRank}` : '—'}
                  </span>
                  <Link href={`/teams/${tm.slug}`} className="flex items-center gap-2.5 min-w-0 group">
                    <TeamLogo team={tm} size="md" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[#FF4655] truncate">
                        {tm.name}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                        <span className={`text-[10px] px-1.5 py-0.2 rounded border ${territoryMeta.badge}`}>
                          {tm.territory}
                        </span>
                        <span>{tm.subRegion}</span>
                      </div>
                    </div>
                  </Link>
                </div>

                <div className="flex items-center gap-4 shrink-0 text-xs">
                  {tm.recentForm.length > 0 && (
                    <div className="hidden sm:flex items-center gap-1">
                      {tm.recentForm.map((res, idx) => (
                        <span
                          key={idx}
                          className={`w-4 h-4 rounded text-[10px] font-mono font-bold inline-flex items-center justify-center ${
                            res === 'W'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {res}
                        </span>
                      ))}
                    </div>
                  )}
                  <span className="hidden md:inline font-mono text-[var(--text-secondary)]">
                    {formatUsd(tm.totalEarningsUsd)}
                  </span>
                  <span className="font-mono font-semibold text-[var(--text-primary)] w-14 text-right">
                    {tm.championshipPoints} pts
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteTeam(tm.id)}
                    aria-label={`Follow ${tm.name}`}
                    className="p-1.5 rounded hover:bg-[var(--bg-canvas)] cursor-pointer"
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        isFav ? 'text-[#FF4655] fill-[#FF4655]' : 'text-[var(--text-secondary)]'
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
