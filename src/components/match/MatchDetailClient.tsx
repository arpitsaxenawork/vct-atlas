'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  ExternalLink,
  Flame,
  Radio,
  Shield,
  Swords,
  Video,
} from 'lucide-react';
import { Match, PlayerMatchStatLine, Team, Tournament } from '@/types/vct';
import { vctService } from '@/services/vctService';
import { useAtlasStore } from '@/store/useAtlasStore';
import { formatDateInTz, STATUS_STYLES } from '@/lib/formatters';
import { getAgentMeta } from '@/lib/agents';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { SpoilerMask } from '@/components/layout/SpoilerMask';

interface MatchDetailClientProps {
  match: Match;
  tournament?: Tournament;
  teamA?: Team;
  teamB?: Team;
  h2hMatches: Match[];
}

export function MatchDetailClient({
  match,
  tournament,
  teamA,
  teamB,
  h2hMatches,
}: MatchDetailClientProps) {
  const [selectedMapIdx, setSelectedMapIdx] = useState<number | 'overall'>(
    match.maps.length > 0 ? 0 : 'overall'
  );
  const timezone = useAtlasStore((s) => s.timezone);
  const statusMeta = STATUS_STYLES[match.status];

  const activeMap =
    typeof selectedMapIdx === 'number' ? match.maps[selectedMapIdx] : undefined;

  // Aggregate overall stats across maps if 'overall' is selected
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

  const renderScoreboardTable = (team: Team | undefined, rows: PlayerMatchStatLine[]) => {
    const teamRows = rows
      .filter((r) => r.teamId === team?.id)
      .sort((a, b) => b.acs - a.acs);

    if (teamRows.length === 0) return null;

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <TeamBadge team={team} size="sm" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            {team?.name ?? 'Team'}
          </h3>
        </div>
        <div className="overflow-x-auto rounded-lg border border-[#232938] bg-[#0E121A]">
          <table className="w-full text-xs text-left whitespace-nowrap">
            <thead>
              <tr className="border-b border-[#232938] text-[10px] font-mono uppercase text-slate-500">
                <th className="py-2.5 px-3 sticky left-0 bg-[#0E121A] z-10">Player</th>
                <th className="py-2.5 px-2">Agent</th>
                <th className="py-2.5 px-2 text-right">R</th>
                <th className="py-2.5 px-2 text-right">ACS</th>
                <th className="py-2.5 px-2 text-right">K / D / A</th>
                <th className="py-2.5 px-2 text-right">+/-</th>
                <th className="py-2.5 px-2 text-right">KAST</th>
                <th className="py-2.5 px-2 text-right">ADR</th>
                <th className="py-2.5 px-2 text-right">HS%</th>
                <th className="py-2.5 px-2 text-right">FK</th>
                <th className="py-2.5 px-2 text-right">FD</th>
                <th className="py-2.5 px-3 text-right">FK/FD</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A202E]">
              {teamRows.map((row) => {
                const player = vctService.getPlayerById(row.playerId);
                const agentMeta = getAgentMeta(row.agent);
                const kdDiff = row.kills - row.deaths;
                const fkDiff = row.fk - row.fd;

                return (
                  <tr key={`${row.teamId}-${row.playerId}`} className="hover:bg-[#141A26]">
                    <td className="py-2 px-3 font-semibold text-slate-100 sticky left-0 bg-[#0E121A] z-10">
                      {player ? (
                        <Link
                          href={`/players/${player.slug}`}
                          className="hover:text-[#FF4655] transition-colors"
                        >
                          {player.ign}
                        </Link>
                      ) : (
                        row.playerId
                      )}
                    </td>
                    <td className="py-2 px-2">
                      <span
                        className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border"
                        style={{
                          backgroundColor: `${agentMeta.accent}18`,
                          borderColor: `${agentMeta.accent}44`,
                          color: agentMeta.accent,
                        }}
                      >
                        {row.agent}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-semibold text-emerald-400">
                      {row.rating.toFixed(2)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-slate-200">{row.acs}</td>
                    <td className="py-2 px-2 text-right font-mono text-slate-300">
                      {row.kills} / {row.deaths} / {row.assists}
                    </td>
                    <td
                      className={`py-2 px-2 text-right font-mono ${
                        kdDiff > 0
                          ? 'text-emerald-400'
                          : kdDiff < 0
                          ? 'text-rose-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {kdDiff > 0 ? `+${kdDiff}` : kdDiff}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-slate-300">{row.kast}%</td>
                    <td className="py-2 px-2 text-right font-mono text-slate-300">{row.adr}</td>
                    <td className="py-2 px-2 text-right font-mono text-slate-300">{row.hsPct}%</td>
                    <td className="py-2 px-2 text-right font-mono text-slate-300">{row.fk}</td>
                    <td className="py-2 px-2 text-right font-mono text-slate-300">{row.fd}</td>
                    <td
                      className={`py-2 px-3 text-right font-mono font-semibold ${
                        fkDiff > 0
                          ? 'text-emerald-400'
                          : fkDiff < 0
                          ? 'text-rose-400'
                          : 'text-slate-400'
                      }`}
                    >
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
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
        <Link href="/" className="hover:text-slate-200">
          Hub
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        {tournament && (
          <>
            <Link href={`/tournaments/${tournament.slug}`} className="hover:text-slate-200">
              {tournament.name}
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
          </>
        )}
        <span className="text-slate-200 font-medium">{match.roundLabel}</span>
      </div>

      {/* Match Header */}
      <section className="rounded-xl bg-[#121620] border border-[#232938] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#1E2433] text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`font-mono font-semibold px-2 py-0.5 rounded border flex items-center gap-1 ${statusMeta.className}`}
            >
              {match.status === 'live' && <Radio className="w-3 h-3" />}
              {statusMeta.label}
            </span>
            <span className="text-slate-400">
              {formatDateInTz(match.scheduledAt, timezone)} · Best of {match.bestOf}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {match.streamUrl && (
              <a
                href={match.streamUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#FF4655]/15 border border-[#FF4655]/40 text-[#FF4655] hover:bg-[#FF4655]/25 font-medium"
              >
                <ExternalLink className="w-3 h-3" /> Watch Stream
              </a>
            )}
            {match.vodUrl && (
              <a
                href={match.vodUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#161C29] border border-[#2A3347] text-slate-200 hover:border-slate-400 font-medium"
              >
                <Video className="w-3 h-3" /> VOD
              </a>
            )}
          </div>
        </div>

        {/* Scoreboard Banner */}
        <div className="py-6 grid grid-cols-1 md:grid-cols-3 items-center gap-6">
          <Link
            href={teamA ? `/teams/${teamA.slug}` : '#'}
            className="flex items-center justify-center md:justify-end gap-3.5 group"
          >
            <div className="text-right">
              <div className="text-lg sm:text-xl font-bold text-slate-100 group-hover:text-[#FF4655] transition-colors">
                {teamA?.name ?? 'TBD'}
              </div>
              <div className="text-xs text-slate-400">{teamA?.subRegion}</div>
            </div>
            <TeamBadge team={teamA} size="lg" />
          </Link>

          <div className="flex flex-col items-center justify-center">
            <SpoilerMask spoilerKey={`match-hero-${match.id}`} placeholder="• : •">
              <div className="text-3xl sm:text-4xl font-mono font-black tracking-wider text-white">
                {match.status === 'upcoming' ? 'VS' : `${match.scoreA} : ${match.scoreB}`}
              </div>
            </SpoilerMask>
            <div className="text-[11px] font-mono uppercase text-slate-500 mt-1">
              {match.roundLabel}
            </div>
          </div>

          <Link
            href={teamB ? `/teams/${teamB.slug}` : '#'}
            className="flex items-center justify-center md:justify-start gap-3.5 group"
          >
            <TeamBadge team={teamB} size="lg" />
            <div>
              <div className="text-lg sm:text-xl font-bold text-slate-100 group-hover:text-[#FF4655] transition-colors">
                {teamB?.name ?? 'TBD'}
              </div>
              <div className="text-xs text-slate-400">{teamB?.subRegion}</div>
            </div>
          </Link>
        </div>

        {/* Map Veto Timeline */}
        {match.vetoes.length > 0 && (
          <div className="pt-4 border-t border-[#1E2433]">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2.5">
              Map Veto Sequence
            </div>
            <div className="flex flex-wrap gap-2">
              {match.vetoes.map((v) => {
                const t = v.teamId === 'Decider' ? undefined : vctService.getTeamById(v.teamId);
                return (
                  <div
                    key={v.order}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 ${
                      v.action === 'Ban'
                        ? 'bg-[#0E121A] border-[#232938] text-slate-400'
                        : v.action === 'Pick'
                        ? 'bg-sky-500/10 border-sky-500/30 text-sky-200'
                        : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-70">{v.order}.</span>
                    <span className="font-semibold">{t ? t.tag : 'Decider'}</span>
                    <span className="text-[10px] uppercase opacity-75">{v.action}</span>
                    <span className="font-semibold text-white">{v.map}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Map Selector + Scoreboard + Round Timeline */}
      {match.maps.length > 0 && (
        <section className="rounded-xl bg-[#121620] border border-[#232938] overflow-hidden">
          <div className="px-4 sm:px-5 py-3 border-b border-[#232938] flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedMapIdx('overall')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                selectedMapIdx === 'overall'
                  ? 'bg-[#FF4655] text-white'
                  : 'bg-[#0E121A] text-slate-300 border border-[#232938] hover:border-slate-500'
              }`}
            >
              Overall Series
            </button>
            {match.maps.map((m, idx) => (
              <button
                key={m.mapNumber}
                type="button"
                onClick={() => setSelectedMapIdx(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
                  selectedMapIdx === idx
                    ? 'bg-[#FF4655] text-white'
                    : 'bg-[#0E121A] text-slate-300 border border-[#232938] hover:border-slate-500'
                }`}
              >
                <span>
                  Map {m.mapNumber}: {m.mapName}
                </span>
                <SpoilerMask spoilerKey={`map-btn-${match.id}-${m.mapNumber}`} placeholder="-">
                  <span className="font-mono text-[11px] opacity-90">
                    ({m.scoreA}-{m.scoreB})
                  </span>
                </SpoilerMask>
              </button>
            ))}
          </div>

          <div className="p-4 sm:p-5 space-y-6">
            {/* Active Map Half Scores & Round-by-Round Timeline */}
            {activeMap && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#0E121A] border border-[#232938] px-4 py-3 text-xs">
                  <div className="flex items-center gap-4">
                    <span className="font-bold text-slate-100 text-sm">{activeMap.mapName}</span>
                    <SpoilerMask spoilerKey={`map-hs-${match.id}-${activeMap.mapNumber}`} placeholder="•• - ••">
                      <span className="font-mono text-slate-300">
                        {teamA?.tag} {activeMap.scoreA} – {activeMap.scoreB} {teamB?.tag}
                      </span>
                    </SpoilerMask>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-slate-400">
                    <span>
                      1st Half: {activeMap.halfScores.teamAHalf1}-{activeMap.halfScores.teamBHalf1}
                    </span>
                    <span>·</span>
                    <span>
                      2nd Half: {activeMap.halfScores.teamAHalf2}-{activeMap.halfScores.teamBHalf2}
                    </span>
                  </div>
                </div>

                {/* Round-by-Round Strip */}
                {activeMap.rounds.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                      Round-by-Round Timeline (Half 1 | Half 2)
                    </div>
                    <div className="flex items-center gap-1 overflow-x-auto pb-2">
                      {activeMap.rounds.map((r) => {
                        const isTeamA = r.winnerTeamId === teamA?.id;
                        return (
                          <React.Fragment key={r.roundNumber}>
                            {r.roundNumber === 13 && (
                              <div className="w-px h-9 bg-amber-500/60 mx-1 shrink-0" />
                            )}
                            <div
                              title={`Round ${r.roundNumber}: ${
                                isTeamA ? teamA?.tag : teamB?.tag
                              } (${r.winnerSide} · ${r.condition})${
                                r.highlight ? ` — ${r.highlight}` : ''
                              }`}
                              className={`w-7 h-9 rounded border flex flex-col items-center justify-center shrink-0 text-[9px] font-mono ${
                                isTeamA
                                  ? 'bg-[#FF4655]/15 border-[#FF4655]/40 text-[#FF4655]'
                                  : 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                              }`}
                            >
                              <span className="font-bold">{r.roundNumber}</span>
                              {r.highlight ? (
                                <Flame className="w-2.5 h-2.5 text-amber-400" />
                              ) : r.winnerSide === 'Attack' ? (
                                <Swords className="w-2.5 h-2.5 opacity-75" />
                              ) : (
                                <Shield className="w-2.5 h-2.5 opacity-75" />
                              )}
                            </div>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Player Scoreboards */}
            {scoreboardRows.length > 0 ? (
              <div className="space-y-5">
                {renderScoreboardTable(teamA, scoreboardRows)}
                {renderScoreboardTable(teamB, scoreboardRows)}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">
                Detailed player stat lines for this map are pending ingestion.
              </div>
            )}
          </div>
        </section>
      )}

      {/* Head-to-Head History */}
      <section className="rounded-xl bg-[#121620] border border-[#232938] p-4 sm:p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-100">
          Head-to-Head History ({teamA?.tag} vs {teamB?.tag})
        </h2>
        {h2hMatches.length <= 1 ? (
          <div className="text-xs text-slate-500">
            This is the first recorded 2027 circuit meeting between {teamA?.name} and {teamB?.name}.
          </div>
        ) : (
          <div className="space-y-2">
            {h2hMatches.map((h) => {
              const tA = vctService.getTeamById(h.teamAId);
              const tB = vctService.getTeamById(h.teamBId);
              const tourney = vctService.getTournamentById(h.tournamentId);
              return (
                <Link
                  key={h.id}
                  href={`/matches/${h.id}`}
                  className="flex items-center justify-between rounded-lg bg-[#0E121A] border border-[#232938] hover:border-[#36415A] px-3.5 py-2.5 text-xs"
                >
                  <span className="text-slate-400">
                    {tourney?.shortName} · {h.roundLabel}
                  </span>
                  <SpoilerMask spoilerKey={`h2h-${h.id}`} placeholder="• - •">
                    <span className="font-mono font-semibold text-slate-100">
                      {tA?.tag} {h.scoreA} - {h.scoreB} {tB?.tag}
                    </span>
                  </SpoilerMask>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
