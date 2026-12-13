'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, Star } from 'lucide-react';
import { Player, Team } from '@/types/vct';
import { useAtlasStore } from '@/store/useAtlasStore';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';

interface PlayersDirectoryClientProps {
  players: Player[];
  teams: Team[];
}

export function PlayersDirectoryClient({ players, teams }: PlayersDirectoryClientProps) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'rating' | 'acs' | 'kd' | 'adr'>('rating');

  const favoritePlayerIds = useAtlasStore((s) => s.favoritePlayerIds);
  const toggleFavoritePlayer = useAtlasStore((s) => s.toggleFavoritePlayer);

  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return players
      .filter((p) => {
        if (!q) return true;
        return (
          p.ign.toLowerCase().includes(q) ||
          p.realName.toLowerCase().includes(q) ||
          p.nationality.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b[sortBy] - a[sortBy]);
  }, [players, query, sortBy]);

  return (
    <div className="space-y-4">
      <div className="border-b border-[var(--border-hairline)] pb-3">
        <h1 className="text-lg font-bold text-[var(--text-primary)]">
          Players &amp; Stat Leaders ({filtered.length})
        </h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          30-day VLR performance leaders across North America, Europe, and Asia-Pacific.
        </p>
      </div>

      <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 flex flex-wrap items-center gap-2 text-xs">
        <div className="flex items-center gap-2 flex-1 min-w-[200px] h-8 px-2.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
          <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player IGN, team, or region..."
            className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="h-8 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-[var(--text-primary)] focus:outline-none cursor-pointer"
        >
          <option value="rating">Sort: Rating</option>
          <option value="acs">Sort: ACS</option>
          <option value="kd">Sort: K/D</option>
          <option value="adr">Sort: ADR</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-10 text-center space-y-2">
          <div className="text-xs text-[var(--text-secondary)]">
            No players match your search.
          </div>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="px-3 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            Reset Search
          </button>
        </div>
      ) : (
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
          <table className="w-full text-xs text-left whitespace-nowrap tabular-nums">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[10px] font-mono uppercase text-[var(--text-secondary)]">
                <th className="py-2.5 px-3.5 sticky left-0 bg-[var(--bg-elevated)] z-10">Player</th>
                <th className="py-2.5 px-3">Team</th>
                <th className="py-2.5 px-3">Agents</th>
                <th className="py-2.5 px-2.5 text-right">R</th>
                <th className="py-2.5 px-2.5 text-right">ACS</th>
                <th className="py-2.5 px-2.5 text-right">K/D</th>
                <th className="py-2.5 px-2.5 text-right">KAST</th>
                <th className="py-2.5 px-2.5 text-right">ADR</th>
                <th className="py-2.5 px-3.5 text-right">Follow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((p) => {
                const team = teamById.get(p.currentTeamId);
                const isFav = favoritePlayerIds.includes(p.id);
                return (
                  <tr key={p.id} className="hover:bg-[var(--bg-elevated)] transition-colors">
                    <td className="py-2.5 px-3.5 sticky left-0 bg-[var(--bg-surface)] z-10">
                      <Link href={`/players/${p.slug}`} className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)] hover:text-[#FF4655]">
                        <PlayerAvatar player={p} size="sm" />
                        {p.ign}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3">
                      {team ? (
                        <Link href={`/teams/${team.slug}`} className="inline-flex items-center gap-1.5 hover:text-[#FF4655]">
                          <TeamBadge team={team} size="sm" />
                          <span className="text-[var(--text-secondary)]">{team.name}</span>
                        </Link>
                      ) : (
                        <span className="text-[var(--text-secondary)]">{p.realName}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                      {p.agentPool.map((a) => a.agent).slice(0, 3).join(', ') || '—'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {p.rating.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono">{p.acs}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono">{p.kd.toFixed(2)}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono">{p.kast}%</td>
                    <td className="py-2.5 px-2.5 text-right font-mono">{p.adr}</td>
                    <td className="py-2.5 px-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleFavoritePlayer(p.id)}
                        aria-label={`Follow ${p.ign}`}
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
