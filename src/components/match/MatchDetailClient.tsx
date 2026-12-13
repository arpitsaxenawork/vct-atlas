'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, ExternalLink, Flame, Radio, Shield, Swords, Video } from 'lucide-react';
import { Match, Player, PlayerMatchStatLine, Team, Tournament } from '@/types/vct';
import { useAtlasStore } from '@/store/useAtlasStore';
import { formatDateInTz, STATUS_STYLES, useIsClient } from '@/lib/formatters';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { AgentIcon } from '@/components/ui/AgentIcon';
import { SpoilerMask } from '@/components/layout/SpoilerMask';

type ScoreboardSortKey =
  | 'rating'
  | 'acs'
  | 'kills'
  | 'deaths'
  | 'assists'
  | 'kdDiff'
  | 'kast'
  | 'adr'
  | 'hsPct'
  | 'fk'
  | 'fd'
  | 'fkDiff';

type SortDirection = 'desc' | 'asc';

function getStatValue(row: PlayerMatchStatLine, key: ScoreboardSortKey): number {
  switch (key) {
    case 'rating':
      return row.rating;
    case 'acs':
      return row.acs;
    case 'kills':
      return row.kills;
    case 'deaths':
      return row.deaths;
    case 'assists':
      return row.assists;
    case 'kdDiff':
      return row.kills - row.deaths;
    case 'kast':
      return row.kast;
    case 'adr':
      return row.adr;
    case 'hsPct':
      return row.hsPct;
    case 'fk':
      return row.fk;
    case 'fd':
      return row.fd;
    case 'fkDiff':
      return row.fk - row.fd;
  }
}

interface MatchDetailClientProps {
  match: Match;
  tournament?: Tournament;
  teamA?: Team;
  teamB?: Team;
  h2hMatches: Match[];
  players: Player[];
}

export function MatchDetailClient({
  match,
  tournament,
  teamA,
  teamB,
  h2hMatches,
  players,
}: MatchDetailClientProps) {
  const [selectedMapIdx, setSelectedMapIdx] = useState<number | 'overall'>(
    match.maps.length > 0 ? 0 : 'overall'
  );
  const [sortKey, setSortKey] = useState<ScoreboardSortKey>('rating');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [viewMode, setViewMode] = useState<'by_team' | 'all_players'>('by_team');
  const isClient = useIsClient();
  const timezone = useAtlasStore((s) => s.timezone);
  const spoilerFreeMode = useAtlasStore((s) => s.spoilerFreeMode);
  const statusMeta = STATUS_STYLES[match.status];
  const aWon = match.status === 'completed' && match.scoreA > match.scoreB;
  const bWon = match.status === 'completed' && match.scoreB > match.scoreA;
  const maskNames = spoilerFreeMode && match.status === 'completed';

  const playerById = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const activeMap = typeof selectedMapIdx === 'number' ? match.maps[selectedMapIdx] : undefined;

  const overallStats = useMemo(() => {
    const map = new Map<string, PlayerMatchStatLine & { count: number }>();
    for (const m of match.maps) {
      for (const s of m.playerStats) {
        const existing = map.get(s.playerId);
        if (!existing) {
          map.set(s.playerId, { ...s, count: 1 });
        } else {
          existing.rating += s.rating;
          existing.acs += s.acs;
          existing.kills += s.kills;
          existing.deaths += s.deaths;
          existing.assists += s.assists;
          existing.kast += s.kast;
          existing.adr += s.adr;
          existing.hsPct += s.hsPct;
          existing.fk += s.fk;
          existing.fd += s.fd;
          existing.count += 1;
        }
      }
    }
    return Array.from(map.values()).map((x) => ({
      ...x,
      rating: x.rating / x.count,
      acs: Math.round(x.acs / x.count),
      kast: Math.round(x.kast / x.count),
      adr: Math.round(x.adr / x.count),
      hsPct: Math.round(x.hsPct / x.count),
    }));
  }, [match.maps]);

  const scoreboardRows = activeMap ? activeMap.playerStats : overallStats;

  const handleSort = (key: ScoreboardSortKey) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir('desc');
    } else if (sortDir === 'desc') {
      setSortDir('asc');
    } else {
      setSortKey('rating');
      setSortDir('desc');
    }
  };

  const sortRows = (rows: PlayerMatchStatLine[]) => {
    return [...rows].sort((a, b) => {
      const valA = getStatValue(a, sortKey);
      const valB = getStatValue(b, sortKey);
      if (valA !== valB) {
        return sortDir === 'desc' ? valB - valA : valA - valB;
      }
      return b.rating - a.rating;
    });
  };

  const renderSortHeader = (label: string, key: ScoreboardSortKey, extraClass = '') => {
    const active = sortKey === key;
    return (
      <th className={`py-2.5 px-2 text-right ${extraClass}`}>
        <button
          type="button"
          onClick={() => handleSort(key)}
          className={`inline-flex items-center justify-end gap-0.5 uppercase tracking-wider cursor-pointer transition-colors ${
            active
              ? 'text-[#FF4655] font-bold'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <span>{label}</span>
          <span className="w-3 inline-block text-center text-[9px]">
            {active ? (sortDir === 'desc' ? '▼' : '▲') : ''}
          </span>
        </button>
      </th>
    );
  };

  const colTint = (key: ScoreboardSortKey | ScoreboardSortKey[]) => {
    const keys = Array.isArray(key) ? key : [key];
    return keys.includes(sortKey) ? 'bg-black/[0.02] dark:bg-white/[0.02]' : '';
  };

  const renderScoreboardTable = (
    rows: PlayerMatchStatLine[],
    options: { team?: Team; showAllMode?: boolean }
  ) => {
    const { team, showAllMode = false } = options;
    const filtered = showAllMode ? rows : rows.filter((r) => r.teamId === team?.id);
    const sorted = sortRows(filtered);
    if (sorted.length === 0) return null;

    const kdaActive = sortKey === 'kills' || sortKey === 'deaths' || sortKey === 'assists';

    return (
      <div className="space-y-2.5">
        {!showAllMode && (
          <div className="flex items-center gap-2">
            <TeamBadge team={team} size="sm" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              {team?.name ?? 'Team'}
            </h3>
          </div>
        )}
        <div className="overflow-x-auto rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full text-xs text-left whitespace-nowrap tabular-nums">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[10px] font-mono uppercase text-[var(--text-secondary)]">
                {showAllMode && <th className="py-2.5 px-2.5 text-center w-9">#</th>}
                <th className="py-2.5 px-3 sticky left-0 bg-[var(--bg-elevated)] z-10">Player</th>
                <th className="py-2.5 px-2">Agent</th>
                {renderSortHeader('R', 'rating')}
                {renderSortHeader('ACS', 'acs')}
                <th className="py-2.5 px-2 text-right">
                  <span className="inline-flex items-center justify-end gap-0.5">
                    {(
                      [
                        ['K', 'kills'],
                        ['D', 'deaths'],
                        ['A', 'assists'],
                      ] as const
                    ).map(([lbl, k], i) => {
                      const active = sortKey === k;
                      return (
                        <React.Fragment key={k}>
                          {i > 0 && <span className="opacity-40">/</span>}
                          <button
                            type="button"
                            onClick={() => handleSort(k)}
                            className={`cursor-pointer transition-colors ${
                              active
                                ? 'text-[#FF4655] font-bold'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {lbl}
                            {active ? (sortDir === 'desc' ? '▼' : '▲') : ''}
                          </button>
                        </React.Fragment>
                      );
                    })}
                    {!kdaActive && <span className="w-2 inline-block" />}
                  </span>
                </th>
                {renderSortHeader('+/-', 'kdDiff')}
                {renderSortHeader('KAST', 'kast')}
                {renderSortHeader('ADR', 'adr')}
                {renderSortHeader('HS%', 'hsPct')}
                {renderSortHeader('FK', 'fk')}
                {renderSortHeader('FD', 'fd')}
                {renderSortHeader('FK/FD', 'fkDiff', 'pr-3')}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {sorted.map((row, idx) => {
                const player = playerById.get(row.playerId);
                const rowTeam = row.teamId === teamA?.id ? teamA : row.teamId === teamB?.id ? teamB : undefined;
                const kdDiff = row.kills - row.deaths;
                const fkDiff = row.fk - row.fd;
                const rank = idx + 1;
                const isBest = showAllMode && !maskNames && rank === 1;
                const isWorst = showAllMode && !maskNames && rank === sorted.length && sorted.length >= 6;
                const ratingClass =
                  maskNames
                    ? 'text-[var(--text-primary)]'
                    : row.rating >= 1.15
                    ? 'text-[#0D9488] dark:text-[#18E0B9]'
                    : row.rating < 0.85
                    ? 'text-[#FF4655]'
                    : 'text-[var(--text-primary)]';

                return (
                  <tr
                    key={`${row.teamId}-${row.playerId}`}
                    className={`tactical-row hover:bg-[var(--bg-elevated)] ${
                      isBest ? 'bg-emerald-500/[0.04]' : isWorst ? 'bg-rose-500/[0.03]' : ''
                    }`}
                  >
                    {showAllMode && (
                      <td className="py-3.5 px-2.5 text-center font-mono">
                        <span
                          className={
                            isBest
                              ? 'text-[#0D9488] dark:text-[#18E0B9] font-bold'
                              : isWorst
                              ? 'text-rose-600 dark:text-rose-400 opacity-80'
                              : 'text-[var(--text-secondary)]'
                          }
                        >
                          #{rank}
                        </span>
                      </td>
                    )}
                    <td className="py-3.5 px-3 font-semibold text-[var(--text-primary)] sticky left-0 bg-[var(--bg-surface)] z-10">
                      <div className="inline-flex items-center gap-2">
                        {showAllMode && <TeamBadge team={rowTeam} size="sm" />}
                        {player ? (
                          <Link href={`/players/${player.slug}`} className="inline-flex items-center gap-2 hover:text-[#FF4655]">
                            <PlayerAvatar player={player} size="sm" />
                            <span>{player.ign}</span>
                          </Link>
                        ) : (
                          <span>{row.playerId}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-2">
                      <AgentIcon name={row.agent} size="sm" showName />
                    </td>
                    <td className={`py-3.5 px-2 text-right font-mono font-bold ${ratingClass} ${colTint('rating')}`}>
                      {row.rating.toFixed(2)}
                    </td>
                    <td className={`py-3.5 px-2 text-right font-mono text-[var(--text-primary)] ${colTint('acs')}`}>
                      {row.acs}
                    </td>
                    <td className={`py-3.5 px-2 text-right font-mono text-[var(--text-secondary)] ${colTint(['kills', 'deaths', 'assists'])}`}>
                      {row.kills}/{row.deaths}/{row.assists}
                    </td>
                    <td className={`py-3.5 px-2 text-right font-mono ${colTint('kdDiff')}`}>
                      {kdDiff > 0 ? `+${kdDiff}` : kdDiff}
                    </td>
                    <td className={`py-3.5 px-2 text-right font-mono ${colTint('kast')}`}>{row.kast}%</td>
                    <td className={`py-3.5 px-2 text-right font-mono ${colTint('adr')}`}>{row.adr}</td>
                    <td className={`py-3.5 px-2 text-right font-mono ${colTint('hsPct')}`}>{row.hsPct}%</td>
                    <td className={`py-3.5 px-2 text-right font-mono ${colTint('fk')}`}>{row.fk}</td>
                    <td className={`py-3.5 px-2 text-right font-mono ${colTint('fd')}`}>{row.fd}</td>
                    <td className={`py-3.5 px-3 text-right font-mono font-semibold ${colTint('fkDiff')}`}>
                      {fkDiff > 0 ? `+${fkDiff}` : fkDiff}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-12 sm:space-y-16">
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
        <Link href="/" className="hover:text-[var(--text-primary)]">
          Matches
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        {tournament && (
          <>
            <Link href={`/tournaments/${tournament.slug}`} className="hover:text-[var(--text-primary)]">
              {tournament.name}
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
          </>
        )}
        <span className="text-[var(--text-primary)] font-medium">{match.roundLabel}</span>
      </div>

      {/* Match Header */}
      <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)] text-xs">
          <div className="flex items-center gap-2 tabular-nums">
            <span
              className={`font-mono font-semibold px-2 py-0.5 rounded border flex items-center gap-1 ${statusMeta.className}`}
            >
              {match.status === 'live' && <Radio className="w-3 h-3" />}
              {statusMeta.label}
            </span>
            <span className="text-[var(--text-secondary)]">
              {formatDateInTz(match.scheduledAt, timezone, undefined, isClient)} · Best of {match.bestOf}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {match.vodUrl && (
              <a
                href={match.vodUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)]"
              >
                <Video className="w-3 h-3" /> VOD
              </a>
            )}
            {match.streamUrl && (
              <a
                href={match.streamUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Source: VLR.gg <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        <div className="py-5 grid grid-cols-1 md:grid-cols-3 items-center gap-4">
          {teamA ? (
            <Link
              href={`/teams/${teamA.slug}`}
              className="flex items-center justify-center md:justify-end gap-3 group"
            >
              <div className="text-right">
                <div
                  className={`text-base sm:text-lg group-hover:text-[#FF4655] ${
                    !maskNames && aWon
                      ? 'font-bold text-[var(--text-primary)]'
                      : !maskNames && bWon
                      ? 'font-medium text-[var(--text-secondary)] opacity-75'
                      : 'font-bold text-[var(--text-primary)]'
                  }`}
                >
                  {teamA.name}
                </div>
                <div className="text-xs text-[var(--text-secondary)]">{teamA.subRegion}</div>
              </div>
              <TeamBadge team={teamA} size="lg" />
            </Link>
          ) : (
            <div className="flex items-center justify-center md:justify-end gap-3">
              <div className="text-right">
                <div className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  {match.teamAId}
                </div>
                <div className="text-xs text-[var(--text-secondary)]">Team A</div>
              </div>
              <TeamBadge fallbackLabel={match.teamAId} size="lg" />
            </div>
          )}

          <div className="flex flex-col items-center justify-center">
            <SpoilerMask spoilerKey={`match-hero-${match.id}`} placeholder="• : •">
              <div className="text-3xl sm:text-4xl font-mono tabular-nums font-extrabold text-[var(--text-primary)]">
                {match.status === 'upcoming' ? (
                  'VS'
                ) : (
                  <>
                    <span className={aWon ? 'text-emerald-600 dark:text-emerald-400' : bWon ? 'text-rose-600 dark:text-rose-400' : ''}>
                      {match.scoreA}
                    </span>
                    <span className="text-[var(--text-secondary)] mx-1.5">:</span>
                    <span className={bWon ? 'text-emerald-600 dark:text-emerald-400' : aWon ? 'text-rose-600 dark:text-rose-400' : ''}>
                      {match.scoreB}
                    </span>
                  </>
                )}
              </div>
            </SpoilerMask>
            <div className="text-[11px] font-mono uppercase text-[var(--text-secondary)] mt-1">
              {match.roundLabel}
            </div>
          </div>

          {teamB ? (
            <Link
              href={`/teams/${teamB.slug}`}
              className="flex items-center justify-center md:justify-start gap-3 group"
            >
              <TeamBadge team={teamB} size="lg" />
              <div>
                <div
                  className={`text-base sm:text-lg group-hover:text-[#FF4655] ${
                    !maskNames && bWon
                      ? 'font-bold text-[var(--text-primary)]'
                      : !maskNames && aWon
                      ? 'font-medium text-[var(--text-secondary)] opacity-75'
                      : 'font-bold text-[var(--text-primary)]'
                  }`}
                >
                  {teamB.name}
                </div>
                <div className="text-xs text-[var(--text-secondary)]">{teamB.subRegion}</div>
              </div>
            </Link>
          ) : (
            <div className="flex items-center justify-center md:justify-start gap-3">
              <TeamBadge fallbackLabel={match.teamBId} size="lg" />
              <div>
                <div className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  {match.teamBId}
                </div>
                <div className="text-xs text-[var(--text-secondary)]">Team B</div>
              </div>
            </div>
          )}
        </div>

        {/* Map Veto Sequence */}
        {match.vetoes.length > 0 && (
          <div className="pt-3 border-t border-[var(--border-hairline)]">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-2">
              Map Veto
            </div>
            <div className="flex flex-wrap gap-1.5">
              {match.vetoes.map((v) => {
                if (v.action === 'Decider') {
                  return (
                    <span
                      key={v.order}
                      className="px-2 py-1 rounded border text-[11px] flex items-center gap-1 bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30"
                    >
                      <span className="font-mono text-[10px] opacity-70">{v.order}.</span>
                      <span className="uppercase text-[10px] font-semibold">DECIDER</span>
                      <span className="font-semibold">{v.map}</span>
                    </span>
                  );
                }
                const tLabel = v.teamId === teamA?.id ? teamA?.tag ?? 'A' : teamB?.tag ?? 'B';
                return (
                  <span
                    key={v.order}
                    className={`px-2 py-1 rounded border text-[11px] flex items-center gap-1 ${
                      v.action === 'Ban'
                        ? 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                        : 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/30'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-70">{v.order}.</span>
                    <span className="font-semibold">{tLabel}</span>
                    <span className="uppercase text-[10px] opacity-75">{v.action}</span>
                    <span className="font-semibold">{v.map}</span>
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Map Scoreboards (when available) */}
      {match.maps.length > 0 ? (
        <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedMapIdx('overall')}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  selectedMapIdx === 'overall'
                    ? 'bg-[#FF4655] text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
                }`}
              >
                Overall
              </button>
            {match.maps.map((m, idx) => {
              const mapAWon = m.scoreA > m.scoreB;
              const mapBWon = m.scoreB > m.scoreA;
              const isActive = selectedMapIdx === idx;
              return (
                <button
                  key={m.mapNumber}
                  type="button"
                  onClick={() => setSelectedMapIdx(idx)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[#FF4655] text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
                  }`}
                >
                  <span>{m.mapName}</span>
                  <SpoilerMask spoilerKey={`match-maptab-${match.id}-${m.mapNumber}`} placeholder="•-•">
                    <span className="font-mono tabular-nums">
                      (
                      <span
                        className={
                          isActive
                            ? ''
                            : mapAWon
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : mapBWon
                            ? 'text-rose-600 dark:text-rose-400'
                            : ''
                        }
                      >
                        {m.scoreA}
                      </span>
                      -
                      <span
                        className={
                          isActive
                            ? ''
                            : mapBWon
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : mapAWon
                            ? 'text-rose-600 dark:text-rose-400'
                            : ''
                        }
                      >
                        {m.scoreB}
                      </span>
                      )
                    </span>
                  </SpoilerMask>
                </button>
              );
            })}
            </div>

            <div className="flex items-center rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('by_team')}
                className={`px-2.5 py-1 rounded font-medium cursor-pointer transition-colors ${
                  viewMode === 'by_team'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                By Team
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all_players')}
                className={`px-2.5 py-1 rounded font-medium cursor-pointer transition-colors ${
                  viewMode === 'all_players'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                All Players
              </button>
            </div>
          </div>

          <div className="p-4 space-y-5">
            {activeMap && activeMap.rounds.length > 0 && (
              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {activeMap.rounds.map((r) => {
                  const isTeamA = r.winnerTeamId === teamA?.id;
                  return (
                    <React.Fragment key={r.roundNumber}>
                      {r.roundNumber === 13 && (
                        <div className="w-px h-8 bg-[var(--border-hairline)] mx-1 shrink-0" />
                      )}
                      <div
                        className={`w-6 h-8 rounded border flex flex-col items-center justify-center shrink-0 text-[9px] font-mono ${
                          isTeamA
                            ? 'bg-[#FF4655]/10 border-[#FF4655]/40 text-[#FF4655]'
                            : 'bg-sky-500/10 border-sky-500/40 text-sky-600 dark:text-sky-300'
                        }`}
                      >
                        <span className="font-bold">{r.roundNumber}</span>
                        {r.highlight ? (
                          <Flame className="w-2.5 h-2.5" />
                        ) : r.winnerSide === 'Attack' ? (
                          <Swords className="w-2.5 h-2.5" />
                        ) : (
                          <Shield className="w-2.5 h-2.5" />
                        )}
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            <SpoilerMask spoilerKey={`sb-${match.id}`} placeholder="Scoreboard hidden in Spoiler-Free Mode — click to reveal">
              <div className="space-y-6">
                {viewMode === 'all_players' ? (
                  renderScoreboardTable(scoreboardRows, { showAllMode: true })
                ) : (
                  <>
                    {renderScoreboardTable(scoreboardRows, { team: teamA })}
                    {renderScoreboardTable(scoreboardRows, { team: teamB })}
                  </>
                )}
              </div>
            </SpoilerMask>
          </div>
        </section>
      ) : (
        <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-xs text-[var(--text-secondary)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            {match.status === 'upcoming'
              ? 'Series has not started yet — map vetoes and player scoreboards will appear here once live.'
              : 'Some granular map stats are not available yet for this series.'}
          </span>
          {match.streamUrl && (
            <a
              href={match.streamUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
            >
              View raw match on VLR.gg <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </section>
      )}

      {/* Head-to-Head */}
      <section className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Recent Head-to-Head ({h2hMatches.length})
        </h2>
        {h2hMatches.length <= 1 ? (
          <div className="text-xs text-[var(--text-secondary)]">
            No other recent meetings in the current live VLR window.
          </div>
        ) : (
          <div className="space-y-1.5">
            {h2hMatches.map((h) => (
              <Link
                key={h.id}
                href={`/matches/${h.id}`}
                className="flex items-center justify-between rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 py-2 text-xs"
              >
                <span className="text-[var(--text-secondary)]">{h.roundLabel}</span>
                <SpoilerMask spoilerKey={`h2h-${h.id}`} placeholder="• - •">
                  <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
                    {h.scoreA} - {h.scoreB}
                  </span>
                </SpoilerMask>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
