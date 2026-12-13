'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Star } from 'lucide-react';
import { useAtlasStore } from '@/store/useAtlasStore';
import {
  STATUS_STYLES,
  TERRITORY_COLORS,
  TERRITORY_SUBREGIONS,
  TIER_STYLES,
} from '@/lib/formatters';
import { SubRegion, Team, Territory, Tournament } from '@/types/vct';
import { TeamBadge } from '@/components/ui/TeamBadge';

interface TerritoryExplorerProps {
  tournaments: Tournament[];
  teams: Team[];
}

const TERRITORIES: (Territory | 'All')[] = ['All', 'Americas', 'EMEA', 'Pacific', 'China', 'Global'];

export function TerritoryExplorer({ tournaments, teams }: TerritoryExplorerProps) {
  const [selectedTerritory, setSelectedTerritory] = useState<Territory | 'All'>('All');
  const [selectedSubRegion, setSelectedSubRegion] = useState<string>('All');
  const favoriteSubRegions = useAtlasStore((s) => s.favoriteSubRegions);
  const toggleFavoriteSubRegion = useAtlasStore((s) => s.toggleFavoriteSubRegion);

  const subRegions = useMemo(() => {
    if (selectedTerritory === 'All') return [];
    return TERRITORY_SUBREGIONS[selectedTerritory];
  }, [selectedTerritory]);

  const filteredTournaments = useMemo(() => {
    return tournaments.filter((t) => {
      if (selectedTerritory !== 'All' && t.territory !== selectedTerritory) return false;
      if (selectedSubRegion !== 'All' && t.subRegion !== selectedSubRegion) return false;
      return true;
    });
  }, [tournaments, selectedTerritory, selectedSubRegion]);

  const localTeams = useMemo(() => {
    if (selectedTerritory === 'All') return [];
    return teams
      .filter((tm) => {
        if (tm.territory !== selectedTerritory) return false;
        if (selectedSubRegion !== 'All' && tm.subRegion !== selectedSubRegion) return false;
        return true;
      })
      .slice(0, 10);
  }, [teams, selectedTerritory, selectedSubRegion]);

  return (
    <section>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[var(--text-primary)]">
          Territory &amp; Sub-Region Explorer ({filteredTournaments.length})
        </h2>

        <div className="flex flex-wrap items-center gap-0.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded p-0.5">
          {TERRITORIES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setSelectedTerritory(t);
                setSelectedSubRegion('All');
              }}
              className={`px-2 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                selectedTerritory === t
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">

      {selectedTerritory !== 'All' && (
        <div className="px-3.5 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedSubRegion('All')}
            className={`px-2 py-1 rounded text-xs transition-colors cursor-pointer ${
              selectedSubRegion === 'All'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                  className={`px-2 py-1 rounded-l text-xs border-y border-l cursor-pointer ${
                    selectedSubRegion === sr
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] font-semibold'
                      : 'bg-transparent text-[var(--text-secondary)] border-[var(--border-hairline)]'
                  }`}
                >
                  {sr}
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavoriteSubRegion(sr as SubRegion)}
                  title={isFav ? 'Unfollow Sub-Region' : 'Follow Sub-Region'}
                  className="px-1.5 py-1 rounded-r border border-[var(--border-hairline)] bg-[var(--bg-surface)] cursor-pointer"
                >
                  <Star
                    className={`w-3 h-3 ${
                      isFav ? 'text-amber-500 fill-amber-500' : 'text-[var(--text-secondary)]'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Dense Events List */}
      <div className="divide-y divide-[var(--border-hairline)]">
        {filteredTournaments.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
            No active events in this filter.
          </div>
        ) : (
          filteredTournaments.slice(0, 12).map((t) => {
            const statusMeta = STATUS_STYLES[t.status];
            const territoryMeta = TERRITORY_COLORS[t.territory];
            return (
              <Link
                key={t.id}
                href={`/tournaments/${t.slug}`}
                className="group flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[var(--bg-elevated)] transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-[#FF4655] transition-colors">
                    {t.name}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className={`px-1.5 py-0.5 rounded border ${TIER_STYLES[t.tier]}`}>
                      {t.tier}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded border ${territoryMeta.badge}`}>
                      {t.territory} · {t.subRegion}
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      {t.participatingTeams.length} teams
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border ${statusMeta.className}`}
                  >
                    {statusMeta.label}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                </div>
              </Link>
            );
          })
        )}
      </div>

      {localTeams.length > 0 && (
        <div className="px-3.5 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-2">
          <div className="text-[10px] font-mono uppercase tracking-wider font-semibold text-[var(--text-secondary)]">
            Top Teams in {selectedSubRegion === 'All' ? selectedTerritory : selectedSubRegion}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {localTeams.map((team) => (
              <Link
                key={team.id}
                href={`/teams/${team.slug}`}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[#FF4655]/50 text-xs"
              >
                <TeamBadge team={team} size="sm" />
                <span className="font-medium text-[var(--text-primary)]">{team.name}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
      </div>
    </section>
  );
}
