'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  MapPin,
  Trophy,
  Layers,
  Users,
  Swords,
  Radio,
  ArrowUpRight,
} from 'lucide-react';
import { Tournament, TournamentLink } from '@/types/vct';
import { vctService } from '@/services/vctService';
import { useAtlasStore } from '@/store/useAtlasStore';
import {
  formatDateInTz,
  formatDateRange,
  formatUsd,
  STATUS_STYLES,
  TERRITORY_COLORS,
  TIER_STYLES,
} from '@/lib/formatters';
import { QualificationPathStrip } from './QualificationPathStrip';
import { BracketEngine } from './BracketEngine';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { SpoilerMask } from '@/components/layout/SpoilerMask';

interface TournamentDetailClientProps {
  tournament: Tournament;
  upstream: { link: TournamentLink; tournament: Tournament }[];
  downstream: { link: TournamentLink; tournament: Tournament }[];
}

export function TournamentDetailClient({
  tournament,
  upstream,
  downstream,
}: TournamentDetailClientProps) {
  const [activeTab, setActiveTab] = useState<'brackets' | 'teams' | 'matches'>('brackets');
  const timezone = useAtlasStore((s) => s.timezone);

  const statusMeta = STATUS_STYLES[tournament.status];
  const territoryMeta = TERRITORY_COLORS[tournament.territory];
  const matches = useMemo(
    () => vctService.getMatchesByTournament(tournament.id),
    [tournament.id]
  );

  const topPlayers = useMemo(() => {
    const teamIds = new Set(tournament.participatingTeams.map((p) => p.teamId));
    return vctService
      .getPlayers()
      .filter((p) => teamIds.has(p.currentTeamId))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 5);
  }, [tournament.participatingTeams]);

  const eventMeta = useMemo(() => {
    const agentCounts = new Map<string, number>();
    const mapStats = new Map<string, { picks: number; teamAWins: number }>();

    for (const m of matches) {
      for (const mp of m.maps) {
        const prevMap = mapStats.get(mp.mapName) ?? { picks: 0, teamAWins: 0 };
        prevMap.picks += 1;
        if (mp.scoreA > mp.scoreB) prevMap.teamAWins += 1;
        mapStats.set(mp.mapName, prevMap);

        for (const ps of mp.playerStats) {
          agentCounts.set(ps.agent, (agentCounts.get(ps.agent) ?? 0) + 1);
        }
      }
    }

    // Fallback to participating teams' top agents/maps if no detailed map data yet
    if (agentCounts.size === 0) {
      topPlayers.forEach((p) => {
        p.agentPool.slice(0, 2).forEach((a) => {
          agentCounts.set(a.agent, (agentCounts.get(a.agent) ?? 0) + a.games);
        });
      });
    }

    const totalAgentPicks = Array.from(agentCounts.values()).reduce((s, c) => s + c, 0) || 1;
    const topAgents = Array.from(agentCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([agent, count]) => ({
        agent,
        pickPct: Math.round((count / totalAgentPicks) * 100),
      }));

    const topMaps = Array.from(mapStats.entries())
      .sort((a, b) => b[1].picks - a[1].picks)
      .slice(0, 5)
      .map(([map, info]) => ({
        map,
        picks: info.picks,
        atkWinPct: Math.round((info.teamAWins / info.picks) * 100),
      }));

    return { topAgents, topMaps };
  }, [matches, topPlayers]);

  return (
    <div className="space-y-6">
      {/* Overview Header */}
      <section className="rounded-xl bg-[#121620] border border-[#232938] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`text-[11px] font-medium px-2.5 py-0.5 rounded border ${
              TIER_STYLES[tournament.tier]
            }`}
          >
            {tournament.tier}
          </span>
          <span
            className={`text-[11px] font-medium px-2.5 py-0.5 rounded border ${territoryMeta.badge}`}
          >
            {tournament.territory} · {tournament.subRegion}
          </span>
          <span
            className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded border flex items-center gap-1 ${statusMeta.className}`}
          >
            {tournament.status === 'live' && <Radio className="w-3 h-3" />}
            {statusMeta.label}
          </span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
              {tournament.name}
            </h1>
            <p className="text-sm text-slate-400 max-w-3xl">{tournament.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-lg bg-[#0B0E14] border border-[#232938] px-4 py-3 shrink-0 text-xs">
            <div>
              <div className="text-slate-500 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Dates
              </div>
              <div className="font-medium text-slate-200 mt-0.5">
                {formatDateRange(tournament.startDate, tournament.endDate, timezone)}
              </div>
            </div>
            <div className="w-px h-8 bg-[#232938]" />
            <div>
              <div className="text-slate-500 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Venue
              </div>
              <div className="font-medium text-slate-200 mt-0.5">{tournament.venue}</div>
            </div>
            <div className="w-px h-8 bg-[#232938]" />
            <div>
              <div className="text-slate-500 flex items-center gap-1">
                <Trophy className="w-3 h-3 text-amber-400" /> Prize Pool
              </div>
              <div className="font-mono font-bold text-amber-300 mt-0.5">
                {formatUsd(tournament.prizePoolUsd)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Qualification Path Strip */}
      <QualificationPathStrip
        upstream={upstream}
        downstream={downstream}
        currentTournament={tournament}
      />

      {/* Structure & Format + Prize Payouts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-xl bg-[#121620] border border-[#232938] p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-100">Structure &amp; Format</h2>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-[#1D2332]">
              <span className="text-slate-400">Bracket Format</span>
              <span className="font-semibold text-slate-100">{tournament.format}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#1D2332]">
              <span className="text-slate-400">Match Series</span>
              <span className="font-medium text-slate-200">{tournament.matchFormatSummary}</span>
            </div>
            <div className="pt-1">
              <div className="text-slate-400 mb-1">Seeding &amp; Rules</div>
              <p className="text-slate-300 leading-relaxed">{tournament.seedingRules}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl bg-[#121620] border border-[#232938] p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Prize Distribution &amp; Stakes
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#232938] text-slate-500 font-mono uppercase">
                  <th className="py-2 pr-3">Place</th>
                  <th className="py-2 pr-3">Prize</th>
                  <th className="py-2 pr-3">Pts</th>
                  <th className="py-2">Qualification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C2230]">
                {tournament.payouts.map((row) => (
                  <tr key={row.placement}>
                    <td className="py-2 pr-3 font-semibold text-slate-200">{row.placement}</td>
                    <td className="py-2 pr-3 font-mono text-amber-300">
                      {formatUsd(row.prizeUsd)}
                    </td>
                    <td className="py-2 pr-3 font-mono text-sky-400">
                      {row.championshipPoints ? `+${row.championshipPoints}` : '-'}
                    </td>
                    <td className="py-2 text-slate-300">{row.qualificationNote ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Main Content Tabs */}
      <section className="rounded-xl bg-[#121620] border border-[#232938] overflow-hidden">
        <div className="px-4 sm:px-5 border-b border-[#232938] flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('brackets')}
            className={`px-3 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'brackets'
                ? 'border-[#FF4655] text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Brackets &amp; Standings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('teams')}
            className={`px-3 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'teams'
                ? 'border-[#FF4655] text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Participating Teams ({tournament.participatingTeams.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('matches')}
            className={`px-3 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'matches'
                ? 'border-[#FF4655] text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            Matches &amp; Event Meta ({matches.length})
          </button>
        </div>

        <div className="p-4 sm:p-5">
          {activeTab === 'brackets' && <BracketEngine tournament={tournament} />}

          {activeTab === 'teams' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {tournament.participatingTeams.length === 0 ? (
                <div className="col-span-full py-8 text-center text-sm text-slate-500">
                  Participating teams will be locked after upstream qualifiers conclude.
                </div>
              ) : (
                tournament.participatingTeams.map((entry) => {
                  const team = vctService.getTeamById(entry.teamId);
                  const srcTourney = entry.sourceTournamentId
                    ? vctService.getTournamentById(entry.sourceTournamentId)
                    : undefined;
                  if (!team) return null;

                  return (
                    <div
                      key={entry.teamId}
                      className="rounded-lg bg-[#0E121A] border border-[#232938] p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/teams/${team.slug}`}
                          className="flex items-center gap-2.5 group"
                        >
                          <TeamBadge team={team} size="md" />
                          <div>
                            <div className="text-sm font-semibold text-slate-100 group-hover:text-[#FF4655] transition-colors">
                              {team.name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Seed #{entry.seed} · {team.subRegion}
                            </div>
                          </div>
                        </Link>
                        {entry.finalPlacement && (
                          <SpoilerMask spoilerKey={`place-${tournament.id}-${team.id}`} placeholder="•••">
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                              {entry.finalPlacement}
                            </span>
                          </SpoilerMask>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[#1C2230] flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Qualified via:</span>
                        {srcTourney ? (
                          <Link
                            href={`/tournaments/${srcTourney.slug}`}
                            className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/30 hover:bg-sky-500/20 font-medium"
                          >
                            {entry.qualificationSource}
                          </Link>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-[#161C29] text-slate-300 border border-[#232938]">
                            {entry.qualificationSource}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'matches' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Matches List */}
              <div className="lg:col-span-7 space-y-2.5">
                <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                  Tournament Matches
                </h3>
                {matches.length === 0 ? (
                  <div className="py-8 text-sm text-slate-500">
                    No detailed matches recorded yet for this event.
                  </div>
                ) : (
                  matches.map((m) => {
                    const teamA = vctService.getTeamById(m.teamAId);
                    const teamB = vctService.getTeamById(m.teamBId);
                    return (
                      <Link
                        key={m.id}
                        href={`/matches/${m.id}`}
                        className="flex items-center justify-between rounded-lg bg-[#0E121A] border border-[#232938] hover:border-[#36415A] px-4 py-3 transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="text-[11px] text-slate-500">
                            {m.roundLabel} · {formatDateInTz(m.scheduledAt, timezone)}
                          </div>
                          <div className="flex items-center gap-3 text-sm font-semibold text-slate-100">
                            <span>{teamA?.name}</span>
                            <SpoilerMask spoilerKey={`tm-${m.id}`} placeholder="vs">
                              <span className="font-mono text-amber-300">
                                {m.status === 'upcoming' ? 'vs' : `${m.scoreA} - ${m.scoreB}`}
                              </span>
                            </SpoilerMask>
                            <span>{teamB?.name}</span>
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-slate-500" />
                      </Link>
                    );
                  })
                )}
              </div>

              {/* Event Meta: Top Rated Players + Agents + Maps */}
              <div className="lg:col-span-5 space-y-4">
                <div className="space-y-2.5">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                    Top Rated Players in Event
                  </h3>
                  <div className="rounded-lg bg-[#0E121A] border border-[#232938] divide-y divide-[#1C2230]">
                    {topPlayers.map((p) => {
                      const team = vctService.getTeamById(p.currentTeamId);
                      return (
                        <Link
                          key={p.id}
                          href={`/players/${p.slug}`}
                          className="flex items-center justify-between px-3.5 py-2.5 hover:bg-[#141A26] transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <TeamBadge team={team} size="sm" />
                            <div>
                              <div className="text-xs font-semibold text-slate-100">{p.ign}</div>
                              <div className="text-[10px] text-slate-400">
                                {p.roles.join(', ')}
                              </div>
                            </div>
                          </div>
                          <div className="text-right font-mono">
                            <div className="text-xs font-bold text-emerald-400">
                              {p.rating.toFixed(2)} R
                            </div>
                            <div className="text-[10px] text-slate-500">{p.acs} ACS</div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Most Picked Agents */}
                {eventMeta.topAgents.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                      Most Picked Agents
                    </h3>
                    <div className="rounded-lg bg-[#0E121A] border border-[#232938] p-3 space-y-2">
                      {eventMeta.topAgents.map((a) => (
                        <div key={a.agent} className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-200">{a.agent}</span>
                          <div className="flex items-center gap-2 w-1/2">
                            <div className="flex-1 h-1.5 rounded-full bg-[#1A2130] overflow-hidden">
                              <div
                                className="h-full bg-[#FF4655] rounded-full"
                                style={{ width: `${Math.min(100, a.pickPct * 2)}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] text-slate-400 w-9 text-right">
                              {a.pickPct}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Map Pick / Win Rates */}
                {eventMeta.topMaps.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                      Map Pick &amp; Win Rates
                    </h3>
                    <div className="rounded-lg bg-[#0E121A] border border-[#232938] divide-y divide-[#1C2230]">
                      {eventMeta.topMaps.map((mp) => (
                        <div
                          key={mp.map}
                          className="flex items-center justify-between px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-slate-200">{mp.map}</span>
                          <span className="font-mono text-slate-400">
                            {mp.picks} {mp.picks === 1 ? 'map' : 'maps'} · {mp.atkWinPct}% Team A Win
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
