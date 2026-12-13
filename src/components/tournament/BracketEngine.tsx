'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { BracketNodeMatch, Team, Tournament } from '@/types/vct';
import { useAtlasStore } from '@/store/useAtlasStore';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { SpoilerMask } from '@/components/layout/SpoilerMask';

interface BracketEngineProps {
  tournament: Tournament;
  teams: Team[];
}

const EMPTY_PICKEMS: Record<string, string> = {};

export function BracketEngine({ tournament, teams }: BracketEngineProps) {
  const [pickemMode, setPickemMode] = useState(false);
  const spoilerFreeMode = useAtlasStore((s) => s.spoilerFreeMode);
  const revealedSpoilers = useAtlasStore((s) => s.revealedSpoilers);
  const allPickems = useAtlasStore((s) => s.pickems);
  const pickems = allPickems[tournament.id] ?? EMPTY_PICKEMS;
  const setPickemWinner = useAtlasStore((s) => s.setPickemWinner);
  const clearTournamentPickems = useAtlasStore((s) => s.clearTournamentPickems);

  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const renderMatchCard = (m: BracketNodeMatch) => {
    const teamA = m.teamAId ? teamById.get(m.teamAId) : undefined;
    const teamB = m.teamBId ? teamById.get(m.teamBId) : undefined;
    const pickedWinnerId = pickems[m.id];
    const isScoreRevealed =
      !spoilerFreeMode ||
      (!!revealedSpoilers[`br-${m.id}-a`] && !!revealedSpoilers[`br-${m.id}-b`]);

    const handlePick = (teamId?: string) => {
      if (!pickemMode || !teamId) return;
      setPickemWinner(tournament.id, m.id, teamId);
    };

    const rowClass = (teamId?: string, isActualWinner?: boolean) => {
      const isPicked = pickemMode && teamId && pickedWinnerId === teamId;
      if (isPicked) {
        return 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-200';
      }
      if (!pickemMode && isActualWinner && isScoreRevealed) {
        return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200';
      }
      return 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-primary)]';
    };

    return (
      <div
        key={m.id}
        className="w-[252px] rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-2 space-y-1.5 shrink-0"
      >
        <div className="flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
          <span className="font-medium truncate">{m.roundLabel}</span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono tabular-nums">Bo{m.bestOf}</span>
            {m.matchId && (
              <Link href={`/matches/${m.matchId}`} className="text-[#FF4655] hover:underline font-medium">
                Stats
              </Link>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={!pickemMode || !teamA}
          onClick={() => handlePick(teamA?.id)}
          className={`w-full flex items-center justify-between px-2 py-1.5 rounded border text-xs transition-colors ${rowClass(
            teamA?.id,
            m.winnerId === teamA?.id
          )} ${pickemMode && teamA ? 'cursor-pointer hover:border-amber-500' : 'cursor-default'}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <TeamBadge team={teamA} fallbackLabel={m.teamASeedLabel ?? 'TBD'} size="sm" />
            <span className="truncate font-medium">
              {teamA?.name ?? m.teamASeedLabel ?? 'TBD'}
            </span>
          </div>
          <SpoilerMask spoilerKey={`br-${m.id}-a`} placeholder="-">
            <span
              className={`font-mono tabular-nums font-bold ${
                m.status === 'completed' && m.winnerId
                  ? m.winnerId === teamA?.id
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                  : ''
              }`}
            >
              {m.status === 'upcoming' ? '-' : m.scoreA ?? 0}
            </span>
          </SpoilerMask>
        </button>

        <button
          type="button"
          disabled={!pickemMode || !teamB}
          onClick={() => handlePick(teamB?.id)}
          className={`w-full flex items-center justify-between px-2 py-1.5 rounded border text-xs transition-colors ${rowClass(
            teamB?.id,
            m.winnerId === teamB?.id
          )} ${pickemMode && teamB ? 'cursor-pointer hover:border-amber-500' : 'cursor-default'}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <TeamBadge team={teamB} fallbackLabel={m.teamBSeedLabel ?? 'TBD'} size="sm" />
            <span className="truncate font-medium">
              {teamB?.name ?? m.teamBSeedLabel ?? 'TBD'}
            </span>
          </div>
          <SpoilerMask spoilerKey={`br-${m.id}-b`} placeholder="-">
            <span
              className={`font-mono tabular-nums font-bold ${
                m.status === 'completed' && m.winnerId
                  ? m.winnerId === teamB?.id
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                  : ''
              }`}
            >
              {m.status === 'upcoming' ? '-' : m.scoreB ?? 0}
            </span>
          </SpoilerMask>
        </button>
      </div>
    );
  };

  const renderBracketSections = (matches: BracketNodeMatch[]) => {
    const sections = Array.from(new Set(matches.map((m) => m.bracketSection)));
    return (
      <div className="space-y-5">
        {sections.map((section) => {
          const sectionMatches = matches.filter((m) => m.bracketSection === section);
          const rounds = Array.from(new Set(sectionMatches.map((m) => m.roundIndex))).sort(
            (a, b) => a - b
          );

          return (
            <div key={section} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    section === 'Upper'
                      ? 'bg-emerald-500'
                      : section === 'Middle'
                      ? 'bg-amber-500'
                      : section === 'Lower'
                      ? 'bg-rose-500'
                      : 'bg-sky-500'
                  }`}
                />
                <h4 className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--text-secondary)]">
                  {section} Bracket
                </h4>
              </div>

              <div className="flex gap-5 overflow-x-auto pb-2">
                {rounds.map((rIdx) => (
                  <div key={rIdx} className="space-y-2.5 shrink-0">
                    {sectionMatches
                      .filter((m) => m.roundIndex === rIdx)
                      .sort((a, b) => a.slotIndex - b.slotIndex)
                      .map((m) => renderMatchCard(m))}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3.5 py-2">
        <span className="text-xs text-[var(--text-secondary)]">
          {pickemMode
            ? 'Pick’ems Mode: Click any team in a match to save your prediction.'
            : 'Bracket & Standings'}
        </span>
        <div className="flex items-center gap-2">
          {Object.keys(pickems).length > 0 && (
            <button
              type="button"
              onClick={() => clearTournamentPickems(tournament.id)}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset ({Object.keys(pickems).length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setPickemMode((p) => !p)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold border transition-colors cursor-pointer ${
              pickemMode
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-primary)]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {pickemMode ? 'Done' : 'Pick’ems'}
          </button>
        </div>
      </div>

      {tournament.swissTable && tournament.swissTable.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {[
            { label: '2-0 (Qualified)', filter: (w: number, l: number) => w === 2 && l === 0 },
            { label: '2-1 (Qualified)', filter: (w: number, l: number) => w === 2 && l === 1 },
            { label: '1-1 (Active)', filter: (w: number, l: number) => w === 1 && l === 1 },
            { label: '1-2 (Eliminated)', filter: (w: number, l: number) => w === 1 && l === 2 },
            { label: '0-2 (Eliminated)', filter: (w: number, l: number) => w === 0 && l === 2 },
          ].map((bucket) => {
            const rows = tournament.swissTable!.filter((r) => bucket.filter(r.wins, r.losses));
            return (
              <div
                key={bucket.label}
                className="rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-2.5 space-y-1.5"
              >
                <div className="text-[10px] font-mono font-semibold uppercase pb-1 border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                  {bucket.label}
                </div>
                {rows.length === 0 ? (
                  <div className="text-xs text-[var(--text-secondary)]">None</div>
                ) : (
                  rows.map((r) => {
                    const team = teamById.get(r.teamId);
                    const content = (
                      <>
                        <div className="flex items-center gap-1.5">
                          <TeamBadge team={team} size="sm" />
                          <SpoilerMask spoilerKey={`swiss-${tournament.id}-${r.teamId}`} placeholder="TBD">
                            <span className="font-medium text-[var(--text-primary)]">{team?.name ?? r.teamId}</span>
                          </SpoilerMask>
                        </div>
                        <SpoilerMask spoilerKey={`swiss-rd-${tournament.id}-${r.teamId}`} placeholder="±">
                          <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                            {r.roundDiff > 0 ? `+${r.roundDiff}` : r.roundDiff}
                          </span>
                        </SpoilerMask>
                      </>
                    );
                    return team ? (
                      <Link
                        key={r.teamId}
                        href={`/teams/${team.slug}`}
                        className="flex items-center justify-between text-xs p-1 rounded hover:bg-[var(--bg-surface)]"
                      >
                        {content}
                      </Link>
                    ) : (
                      <div key={r.teamId} className="flex items-center justify-between text-xs p-1 rounded">
                        {content}
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      )}

      {tournament.gslGroups && tournament.gslGroups.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {tournament.gslGroups.map((group) => (
            <div
              key={group.name}
              className="rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-3 space-y-2.5"
            >
              <div className="text-xs font-mono uppercase tracking-wider font-bold text-[var(--text-primary)]">
                {group.name}
              </div>
              <div className="space-y-1">
                {group.teams.map((gt) => {
                  const team = teamById.get(gt.teamId);
                  return (
                    <div
                      key={gt.teamId}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <TeamBadge team={team} size="sm" />
                        <span className="font-medium text-[var(--text-primary)]">{team?.name ?? gt.teamId}</span>
                      </div>
                      <SpoilerMask spoilerKey={`gsl-${tournament.id}-${gt.teamId}`} placeholder="•-•">
                        <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                          {gt.wins}-{gt.losses} ({gt.mapDiff})
                        </span>
                      </SpoilerMask>
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {group.matches.map((m) => renderMatchCard(m))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tournament.bracketMatches && tournament.bracketMatches.length > 0 ? (
        renderBracketSections(tournament.bracketMatches)
      ) : !tournament.swissTable && !tournament.gslGroups ? (
        <div className="rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-6 text-center text-xs text-[var(--text-secondary)]">
          Bracket matchups will populate as the tournament progresses.
        </div>
      ) : null}
    </div>
  );
}
