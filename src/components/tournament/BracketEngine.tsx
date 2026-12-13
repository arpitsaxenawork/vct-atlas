'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { BracketNodeMatch, Tournament } from '@/types/vct';
import { vctService } from '@/services/vctService';
import { useAtlasStore } from '@/store/useAtlasStore';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { SpoilerMask } from '@/components/layout/SpoilerMask';

interface BracketEngineProps {
  tournament: Tournament;
}

export function BracketEngine({ tournament }: BracketEngineProps) {
  const [pickemMode, setPickemMode] = useState(false);
  const spoilerFreeMode = useAtlasStore((s) => s.spoilerFreeMode);
  const revealedSpoilers = useAtlasStore((s) => s.revealedSpoilers);
  const pickems = useAtlasStore((s) => s.pickems[tournament.id] ?? {});
  const setPickemWinner = useAtlasStore((s) => s.setPickemWinner);
  const clearTournamentPickems = useAtlasStore((s) => s.clearTournamentPickems);

  const renderMatchCard = (m: BracketNodeMatch) => {
    const teamA = m.teamAId ? vctService.getTeamById(m.teamAId) : undefined;
    const teamB = m.teamBId ? vctService.getTeamById(m.teamBId) : undefined;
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
        return 'bg-amber-500/15 border-amber-500/40 text-amber-200';
      }
      if (!pickemMode && isActualWinner && isScoreRevealed) {
        return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200';
      }
      return 'bg-[#121620] border-[#232938] text-slate-200';
    };

    return (
      <div
        key={m.id}
        className="w-[260px] rounded-lg bg-[#0E121A] border border-[#232938] p-2.5 space-y-1.5 shrink-0"
      >
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span className="font-medium truncate">{m.roundLabel}</span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono">Bo{m.bestOf}</span>
            {m.matchId && (
              <Link
                href={`/matches/${m.matchId}`}
                className="text-sky-400 hover:underline font-medium"
              >
                Stats
              </Link>
            )}
          </div>
        </div>

        {/* Team A */}
        <button
          type="button"
          disabled={!pickemMode || !teamA}
          onClick={() => handlePick(teamA?.id)}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded border text-xs transition-colors ${rowClass(
            teamA?.id,
            m.winnerId === teamA?.id
          )} ${pickemMode && teamA ? 'cursor-pointer hover:border-amber-400/60' : 'cursor-default'}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <TeamBadge team={teamA} fallbackLabel={m.teamASeedLabel ?? 'TBD'} size="sm" />
            <span className="truncate font-medium">
              {teamA?.name ?? m.teamASeedLabel ?? 'TBD'}
            </span>
          </div>
          <SpoilerMask spoilerKey={`br-${m.id}-a`} placeholder="-">
            <span className="font-mono font-bold">
              {m.status === 'upcoming' ? '-' : m.scoreA ?? 0}
            </span>
          </SpoilerMask>
        </button>

        {/* Team B */}
        <button
          type="button"
          disabled={!pickemMode || !teamB}
          onClick={() => handlePick(teamB?.id)}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded border text-xs transition-colors ${rowClass(
            teamB?.id,
            m.winnerId === teamB?.id
          )} ${pickemMode && teamB ? 'cursor-pointer hover:border-amber-400/60' : 'cursor-default'}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <TeamBadge team={teamB} fallbackLabel={m.teamBSeedLabel ?? 'TBD'} size="sm" />
            <span className="truncate font-medium">
              {teamB?.name ?? m.teamBSeedLabel ?? 'TBD'}
            </span>
          </div>
          <SpoilerMask spoilerKey={`br-${m.id}-b`} placeholder="-">
            <span className="font-mono font-bold">
              {m.status === 'upcoming' ? '-' : m.scoreB ?? 0}
            </span>
          </SpoilerMask>
        </button>
      </div>
    );
  };

  // Group bracketMatches by section
  const renderBracketSections = (matches: BracketNodeMatch[]) => {
    const sections = Array.from(new Set(matches.map((m) => m.bracketSection)));
    return (
      <div className="space-y-6">
        {sections.map((section) => {
          const sectionMatches = matches.filter((m) => m.bracketSection === section);
          const rounds = Array.from(new Set(sectionMatches.map((m) => m.roundIndex))).sort(
            (a, b) => a - b
          );

          return (
            <div key={section} className="space-y-3">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    section === 'Upper'
                      ? 'bg-emerald-400'
                      : section === 'Middle'
                      ? 'bg-amber-400'
                      : section === 'Lower'
                      ? 'bg-rose-400'
                      : 'bg-sky-400'
                  }`}
                />
                <h4 className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-300">
                  {section} Bracket
                </h4>
              </div>

              <div className="flex gap-6 overflow-x-auto pb-2">
                {rounds.map((rIdx) => (
                  <div key={rIdx} className="space-y-3 shrink-0">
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
    <div className="space-y-5">
      {/* Pick'ems Simulator Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#0E121A] border border-[#232938] px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>
            {pickemMode
              ? 'Pick’ems Mode Active: Click any team in a bracket match to save your prediction.'
              : 'Interactive Bracket & Standings'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {Object.keys(pickems).length > 0 && (
            <button
              type="button"
              onClick={() => clearTournamentPickems(tournament.id)}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#121620] border border-[#232938] text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Picks ({Object.keys(pickems).length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setPickemMode((p) => !p)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold border transition-colors cursor-pointer ${
              pickemMode
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                : 'bg-[#161C29] border-[#2A3347] text-slate-200 hover:border-amber-500/40'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {pickemMode ? 'Done Predicting' : 'Simulate Pick’ems'}
          </button>
        </div>
      </div>

      {/* Swiss Stage View */}
      {tournament.swissTable && tournament.swissTable.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: '2-0 (Qualified)', filter: (w: number, l: number) => w === 2 && l === 0, color: 'border-emerald-500/40 text-emerald-400' },
              { label: '2-1 (Qualified)', filter: (w: number, l: number) => w === 2 && l === 1, color: 'border-emerald-500/40 text-emerald-300' },
              { label: '1-1 (Active)', filter: (w: number, l: number) => w === 1 && l === 1, color: 'border-sky-500/40 text-sky-400' },
              { label: '1-2 (Eliminated)', filter: (w: number, l: number) => w === 1 && l === 2, color: 'border-rose-500/40 text-rose-300' },
              { label: '0-2 (Eliminated)', filter: (w: number, l: number) => w === 0 && l === 2, color: 'border-rose-500/40 text-rose-400' },
            ].map((bucket) => {
              const rows = tournament.swissTable!.filter((r) => bucket.filter(r.wins, r.losses));
              return (
                <div key={bucket.label} className="rounded-lg bg-[#0E121A] border border-[#232938] p-3 space-y-2">
                  <div className={`text-[11px] font-mono font-semibold uppercase pb-1.5 border-b border-[#1D2332] ${bucket.color}`}>
                    {bucket.label}
                  </div>
                  {rows.length === 0 ? (
                    <div className="text-xs text-slate-500">None yet</div>
                  ) : (
                    <div className="space-y-1.5">
                      {rows.map((r) => {
                        const team = vctService.getTeamById(r.teamId);
                        return (
                          <Link
                            key={r.teamId}
                            href={team ? `/teams/${team.slug}` : '#'}
                            className="flex items-center justify-between text-xs hover:bg-[#161C29] p-1 rounded"
                          >
                            <div className="flex items-center gap-2">
                              <TeamBadge team={team} size="sm" />
                              <SpoilerMask spoilerKey={`swiss-team-${tournament.id}-${r.teamId}`} placeholder="TBD">
                                <span className="text-slate-100 font-medium">{team?.name}</span>
                              </SpoilerMask>
                            </div>
                            <SpoilerMask spoilerKey={`swiss-rd-${tournament.id}-${r.teamId}`} placeholder="±•">
                              <span className="font-mono text-slate-400">
                                {r.roundDiff > 0 ? `+${r.roundDiff}` : r.roundDiff}
                              </span>
                            </SpoilerMask>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* GSL Groups View */}
      {tournament.gslGroups && tournament.gslGroups.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {tournament.gslGroups.map((group) => (
            <div
              key={group.name}
              className="rounded-lg bg-[#0E121A] border border-[#232938] p-4 space-y-3"
            >
              <div className="text-xs font-mono uppercase tracking-wider font-bold text-slate-200">
                {group.name}
              </div>
              <div className="space-y-1.5">
                {group.teams.map((gt) => {
                  const team = vctService.getTeamById(gt.teamId);
                  return (
                    <div
                      key={gt.teamId}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[#121620] border border-[#1E2433] text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <TeamBadge team={team} size="sm" />
                        <span className="font-medium text-slate-100">{team?.name}</span>
                      </div>
                      <SpoilerMask spoilerKey={`gsl-${tournament.id}-${gt.teamId}`} placeholder="•-•">
                        <div className="font-mono text-slate-400">
                          {gt.wins}-{gt.losses} ({gt.mapDiff})
                        </div>
                      </SpoilerMask>
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                {group.matches.map((m) => renderMatchCard(m))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Standard / Triple-Elim / Double-Elim / Single-Elim Brackets */}
      {tournament.bracketMatches && tournament.bracketMatches.length > 0 ? (
        renderBracketSections(tournament.bracketMatches)
      ) : !tournament.swissTable && !tournament.gslGroups ? (
        <div className="rounded-lg bg-[#0E121A] border border-[#232938] p-8 text-center text-sm text-slate-500">
          Bracket matchups will populate once seeding locks for {tournament.shortName}.
        </div>
      ) : null}
    </div>
  );
}
