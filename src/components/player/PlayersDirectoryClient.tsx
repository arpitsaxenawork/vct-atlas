'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, Star, ArrowUpDown } from 'lucide-react';
import { AgentRole, Player, Team, Territory } from '@/types/vct';
import { useAtlasStore } from '@/store/useAtlasStore';
import { AGENTS } from '@/lib/agents';
import { TeamLogo } from '@/components/ui/TeamLogo';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { AgentIcon } from '@/components/ui/AgentIcon';

interface PlayersDirectoryClientProps {
  players: Player[];
  teams: Team[];
}

type SortKey = 'rating' | 'acs' | 'kd' | 'kast' | 'adr' | 'hsPct' | 'fkpr' | 'roundsPlayed';

export function PlayersDirectoryClient({ players, teams }: PlayersDirectoryClientProps) {
  const [query, setQuery] = useState('');
  const [territory, setTerritory] = useState<Territory | 'All'>('All');
  const [roleFilter, setRoleFilter] = useState<AgentRole | 'All'>('All');
  const [agentFilter, setAgentFilter] = useState<string>('All');
  const [minRounds, setMinRounds] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortKey>('rating');

  const favoritePlayerIds = useAtlasStore((s) => s.favoritePlayerIds);
  const toggleFavoritePlayer = useAtlasStore((s) => s.toggleFavoritePlayer);

  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return players
      .filter((p) => {
        const tm = teamById.get(p.currentTeamId);
        if (territory !== 'All' && tm?.territory !== territory) return false;
        if (roleFilter !== 'All' && !p.agentPool.some((a) => a.role === roleFilter) && !p.roles.includes(roleFilter)) {
          return false;
        }
        if (agentFilter !== 'All' && !p.agentPool.some((a) => a.agent.toLowerCase() === agentFilter.toLowerCase())) {
          return false;
        }
        const rnd = p.roundsPlayed ?? p.agentPool.reduce((s, a) => s + a.games, 0);
        if (rnd < minRounds) return false;

        if (!q) return true;
        return (
          p.ign.toLowerCase().includes(q) ||
          p.realName.toLowerCase().includes(q) ||
          p.nationality.toLowerCase().includes(q) ||
          (tm?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => (b[sortBy] ?? 0) - (a[sortBy] ?? 0));
  }, [players, teamById, query, territory, roleFilter, agentFilter, minRounds, sortBy]);

  const sortHeader = (label: string, key: SortKey) => (
    <button
      type="button"
      onClick={() => setSortBy(key)}
      className={`inline-flex items-center gap-0.5 cursor-pointer hover:text-[var(--text-primary)] ${
        sortBy === key ? 'text-[#FF4655] font-bold' : ''
      }`}
    >
      {label}
      <ArrowUpDown className="w-2.5 h-2.5 opacity-60" />
    </button>
  );

  return (
    <div className="space-y-10">
      <header className="space-y-2 pb-6 border-b border-[var(--border-hairline)]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
          Player Analytics
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[var(--text-primary)]">
          Players &amp; Stat Leaders ({filtered.length})
        </h1>
        <p className="text-sm font-normal leading-relaxed text-[var(--text-secondary)] max-w-2xl">
          Live Valorant player performance metrics, agent pools, and tactical splits.
        </p>
      </header>

      {/* Filters */}
      <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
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
            value={territory}
            onChange={(e) => setTerritory(e.target.value as Territory | 'All')}
            className="h-8 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-[var(--text-primary)] cursor-pointer"
          >
            <option value="All">All Regions</option>
            <option value="Americas">Americas</option>
            <option value="EMEA">EMEA</option>
            <option value="Pacific">Pacific</option>
            <option value="China">China</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as AgentRole | 'All')}
            className="h-8 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-[var(--text-primary)] cursor-pointer"
          >
            <option value="All">All Roles</option>
            <option value="Duelist">Duelist</option>
            <option value="Controller">Controller</option>
            <option value="Initiator">Initiator</option>
            <option value="Sentinel">Sentinel</option>
          </select>

          <select
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            className="h-8 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-[var(--text-primary)] cursor-pointer"
          >
            <option value="All">All Agents</option>
            {Object.keys(AGENTS).sort().map((ag) => (
              <option key={ag} value={ag}>
                {ag}
              </option>
            ))}
          </select>

          <select
            value={minRounds}
            onChange={(e) => setMinRounds(Number(e.target.value))}
            className="h-8 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded px-2 text-[var(--text-primary)] cursor-pointer"
          >
            <option value={0}>Min Rounds: Any</option>
            <option value={50}>50+ Rounds</option>
            <option value={100}>100+ Rounds</option>
            <option value={150}>150+ Rounds</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-10 text-center space-y-2">
          <div className="text-xs text-[var(--text-secondary)]">
            No players match your active filters.
          </div>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTerritory('All');
              setRoleFilter('All');
              setAgentFilter('All');
              setMinRounds(0);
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
                <th className="py-2.5 px-3.5 sticky left-0 bg-[var(--bg-elevated)] z-10">Player</th>
                <th className="py-2.5 px-2.5">Agents</th>
                <th className="py-2.5 px-2 text-right">{sortHeader('RND', 'roundsPlayed')}</th>
                <th className="py-2.5 px-2 text-right">{sortHeader('R2.0', 'rating')}</th>
                <th className="py-2.5 px-2 text-right">{sortHeader('ACS', 'acs')}</th>
                <th className="py-2.5 px-2 text-right">{sortHeader('K:D', 'kd')}</th>
                <th className="py-2.5 px-2 text-right">{sortHeader('KAST', 'kast')}</th>
                <th className="py-2.5 px-2 text-right">{sortHeader('ADR', 'adr')}</th>
                <th className="py-2.5 px-2 text-right">{sortHeader('HS%', 'hsPct')}</th>
                <th className="py-2.5 px-2 text-right">KPR</th>
                <th className="py-2.5 px-2 text-right">APR</th>
                <th className="py-2.5 px-2 text-right">{sortHeader('FKPR', 'fkpr')}</th>
                <th className="py-2.5 px-2 text-right">FDPR</th>
                <th className="py-2.5 px-2 text-right">CL%</th>
                <th className="py-2.5 px-3 text-right">★</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((p) => {
                const team = teamById.get(p.currentTeamId);
                const isFav = favoritePlayerIds.includes(p.id);
                const rnd = p.roundsPlayed ?? p.agentPool.reduce((s, a) => s + a.games, 0);
                const topAgents = p.agentPool.slice(0, 3);
                const extraAgents = Math.max(0, p.agentPool.length - 3);
                const ratingClass =
                  p.rating >= 1.15
                    ? 'text-[#0D9488] dark:text-[#18E0B9]'
                    : p.rating < 0.85
                    ? 'text-[#FF4655]'
                    : 'text-[var(--text-primary)]';

                return (
                  <tr key={p.id} className="tactical-row hover:bg-[var(--bg-elevated)]">
                    <td className="py-2 px-3.5 sticky left-0 bg-[var(--bg-surface)] z-10">
                      <div className="flex items-center gap-2.5">
                        <PlayerAvatar player={p} size="sm" />
                        <div className="min-w-0">
                          <Link
                            href={`/players/${p.slug}`}
                            className="font-semibold text-[var(--text-primary)] hover:text-[#FF4655] block leading-tight"
                          >
                            {p.ign}
                          </Link>
                          <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-secondary)]">
                            {team ? (
                              <Link href={`/teams/${team.slug}`} className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]">
                                <TeamLogo team={team} size="sm" />
                                <span>{team.tag}</span>
                              </Link>
                            ) : (
                              <span>{p.realName}</span>
                            )}
                            <span>·</span>
                            <span>{p.countryCode}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-2 px-2.5">
                      <div className="flex items-center gap-1">
                        {topAgents.map((a) => (
                          <AgentIcon
                            key={a.agent}
                            name={a.agent}
                            size="sm"
                            subtitle={`${a.games} rnds`}
                          />
                        ))}
                        {extraAgents > 0 && (
                          <span className="text-[10px] font-mono px-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                            +{extraAgents}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-2 px-2 text-right font-mono text-[var(--text-secondary)]">{rnd}</td>
                    <td className={`py-2 px-2 text-right font-mono font-bold ${ratingClass}`}>
                      {p.rating.toFixed(2)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-semibold text-[var(--text-primary)]">{p.acs}</td>
                    <td className="py-2 px-2 text-right font-mono">{p.kd.toFixed(2)}</td>
                    <td className="py-2 px-2 text-right font-mono">{p.kast}%</td>
                    <td className="py-2 px-2 text-right font-mono">{p.adr}</td>
                    <td className="py-2 px-2 text-right font-mono">{p.hsPct}%</td>
                    <td className="py-2 px-2 text-right font-mono text-[var(--text-secondary)]">
                      {(p.kpr ?? 0.72).toFixed(2)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-[var(--text-secondary)]">
                      {(p.apr ?? 0.25).toFixed(2)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono">{p.fkpr.toFixed(2)}</td>
                    <td className="py-2 px-2 text-right font-mono text-[var(--text-secondary)]">{p.fdpr.toFixed(2)}</td>
                    <td className="py-2 px-2 text-right font-mono text-[var(--text-secondary)]">{p.clutchPct}%</td>
                    <td className="py-2 px-3 text-right">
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
