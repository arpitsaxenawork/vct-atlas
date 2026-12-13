'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, Star } from 'lucide-react';
import { Team, Territory } from '@/types/vct';
import { TERRITORY_COLORS, TERRITORY_SUBREGIONS, formatUsd } from '@/lib/formatters';
import { useAtlasStore } from '@/store/useAtlasStore';
import { TeamBadge } from '@/components/ui/TeamBadge';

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
    <div className="space-y-4">
      <div className="border-b border-[var(--border-hairline)] pb-3">
        <h1 className="text-lg font-bold text-[var(--text-primary)]">
          Teams Directory ({filtered.length})
        </h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          All tracked Valorant organizations across Americas, EMEA, Pacific, China, and Global events.
        </p>
      </div>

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
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
          <table className="w-full text-xs text-left whitespace-nowrap tabular-nums">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[10px] font-mono uppercase text-[var(--text-secondary)]">
                <th className="py-2.5 px-3.5">Rank</th>
                <th className="py-2.5 px-3.5 sticky left-0 bg-[var(--bg-elevated)] z-10">Team</th>
                <th className="py-2.5 px-3">Territory</th>
                <th className="py-2.5 px-3">Sub-Region</th>
                <th className="py-2.5 px-3 text-right">Points</th>
                <th className="py-2.5 px-3 text-right">Earnings</th>
                <th className="py-2.5 px-3.5 text-right">Follow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((tm) => {
                const isFav = favoriteTeamIds.includes(tm.id);
                const territoryMeta = TERRITORY_COLORS[tm.territory];
                return (
                  <tr key={tm.id} className="hover:bg-[var(--bg-elevated)] transition-colors">
                    <td className="py-2.5 px-3.5 font-mono text-[var(--text-secondary)]">
                      {tm.territoryRank < 99 ? `#${tm.territoryRank}` : '—'}
                    </td>
                    <td className="py-2.5 px-3.5 sticky left-0 bg-[var(--bg-surface)] z-10">
                      <Link href={`/teams/${tm.slug}`} className="flex items-center gap-2 group">
                        <TeamBadge team={tm} size="sm" />
                        <span className="font-semibold text-[var(--text-primary)] group-hover:text-[#FF4655]">
                          {tm.name}
                        </span>
                      </Link>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${territoryMeta.badge}`}>
                        {tm.territory}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">{tm.subRegion}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-[var(--text-primary)]">
                      {tm.championshipPoints}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[var(--text-secondary)]">
                      {formatUsd(tm.totalEarningsUsd)}
                    </td>
                    <td className="py-2.5 px-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleFavoriteTeam(tm.id)}
                        aria-label={`Follow ${tm.name}`}
                        className="p-1 rounded hover:bg-[var(--bg-canvas)] cursor-pointer"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            isFav ? 'text-[#FF4655] fill-[#FF4655]' : 'text-[var(--text-secondary)]'
                          }`}
                        />
                      </button>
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
