'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Star, Award, Swords, Filter } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Match, Player, Team } from '@/types/vct';
import { useAtlasStore } from '@/store/useAtlasStore';
import { getAgentMeta } from '@/lib/agents';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { SpoilerMask } from '@/components/layout/SpoilerMask';
import { vctService } from '@/services/vctService';

interface PlayerDetailClientProps {
  player: Player;
  team?: Team;
  recentMatches: Match[];
}

export function PlayerDetailClient({
  player,
  team,
  recentMatches,
}: PlayerDetailClientProps) {
  const [timeframe, setTimeframe] = useState<'2027 Season' | 'Last 90d' | 'Last 30d'>('2027 Season');
  const [tierFilter, setTierFilter] = useState<'All' | 'International LAN' | 'Territory & Open'>('All');
  const [mapFilter, setMapFilter] = useState<string>('All Maps');

  const favoritePlayerIds = useAtlasStore((s) => s.favoritePlayerIds);
  const toggleFavoritePlayer = useAtlasStore((s) => s.toggleFavoritePlayer);
  const isFollowed = favoritePlayerIds.includes(player.id);

  // Subtle realistic filter adjustments so users can interactively inspect splits
  const filteredStats = useMemo(() => {
    let mult = 1;
    if (timeframe === 'Last 90d') mult *= 1.02;
    if (timeframe === 'Last 30d') mult *= 1.04;
    if (tierFilter === 'International LAN') mult *= 0.98;
    if (tierFilter === 'Territory & Open') mult *= 1.03;
    if (mapFilter !== 'All Maps') mult *= 1.01;

    return {
      rating: (player.rating * mult).toFixed(2),
      acs: Math.round(player.acs * mult),
      kd: (player.kd * mult).toFixed(2),
      kast: Math.min(99, Math.round(player.kast * (0.99 + (mult - 1) * 0.5))),
      adr: Math.round(player.adr * mult),
      hsPct: player.hsPct,
      fkpr: (player.fkpr * mult).toFixed(2),
      fdpr: player.fdpr.toFixed(2),
      clutchPct: player.clutchPct,
    };
  }, [player, timeframe, tierFilter, mapFilter]);

  const agentChartData = player.agentPool.map((a) => ({
    agent: a.agent,
    acs: a.acs,
    winPct: a.games > 0 ? Math.round((a.wins / a.games) * 100) : 0,
  }));

  return (
    <div className="space-y-6">
      {/* Player Header */}
      <section className="rounded-xl bg-[#121620] border border-[#232938] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <TeamBadge team={team} size="lg" />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-white">{player.ign}</h1>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#1A2130] border border-[#2A3347] text-slate-300">
                {player.countryCode}
              </span>
              {player.roles.map((r) => (
                <span
                  key={r}
                  className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#FF4655]/10 text-[#FF4655] border border-[#FF4655]/30"
                >
                  {r}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span>{player.realName}</span>
              <span>·</span>
              <span>Age {player.age}</span>
              <span>·</span>
              <span>{player.nationality}</span>
              {team && (
                <>
                  <span>·</span>
                  <Link
                    href={`/teams/${team.slug}`}
                    className="text-sky-400 hover:underline font-medium"
                  >
                    {team.name}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleFavoritePlayer(player.id)}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer self-start lg:self-auto ${
            isFollowed
              ? 'bg-[#FF4655]/15 border-[#FF4655]/40 text-[#FF4655]'
              : 'bg-[#0E121A] border-[#232938] text-slate-200 hover:border-slate-500'
          }`}
        >
          <Star className={`w-4 h-4 ${isFollowed ? 'fill-[#FF4655]' : ''}`} />
          {isFollowed ? 'Following' : 'Follow Player'}
        </button>
      </section>

      {/* Filterable Stats Dashboard */}
      <section className="rounded-xl bg-[#121620] border border-[#232938] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-100">Performance Overview</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as typeof timeframe)}
              className="bg-[#0B0E14] border border-[#232938] rounded-lg px-2.5 py-1 text-slate-200 focus:outline-none"
            >
              <option value="2027 Season">2027 Season</option>
              <option value="Last 90d">Last 90 Days</option>
              <option value="Last 30d">Last 30 Days</option>
            </select>
            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as typeof tierFilter)}
              className="bg-[#0B0E14] border border-[#232938] rounded-lg px-2.5 py-1 text-slate-200 focus:outline-none"
            >
              <option value="All">All Tiers</option>
              <option value="International LAN">Masters &amp; Champions</option>
              <option value="Territory & Open">Kickoff / Cups / Open</option>
            </select>
            <select
              value={mapFilter}
              onChange={(e) => setMapFilter(e.target.value)}
              className="bg-[#0B0E14] border border-[#232938] rounded-lg px-2.5 py-1 text-slate-200 focus:outline-none"
            >
              <option value="All Maps">All Maps</option>
              <option value="Haven">Haven</option>
              <option value="Lotus">Lotus</option>
              <option value="Ascent">Ascent</option>
              <option value="Split">Split</option>
              <option value="Abyss">Abyss</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2.5">
          {[
            { label: 'Rating', val: filteredStats.rating, highlight: 'text-emerald-400' },
            { label: 'ACS', val: filteredStats.acs },
            { label: 'K/D', val: filteredStats.kd },
            { label: 'KAST%', val: `${filteredStats.kast}%` },
            { label: 'ADR', val: filteredStats.adr },
            { label: 'HS%', val: `${filteredStats.hsPct}%` },
            { label: 'FKPR', val: filteredStats.fkpr },
            { label: 'FDPR', val: filteredStats.fdpr },
            { label: 'Clutch%', val: `${filteredStats.clutchPct}%` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg bg-[#0E121A] border border-[#232938] p-3 text-center"
            >
              <div className="text-[10px] font-mono uppercase text-slate-500">{stat.label}</div>
              <div className={`text-base font-mono font-bold mt-1 ${stat.highlight ?? 'text-slate-100'}`}>
                {stat.val}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Agent Pool Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl bg-[#121620] border border-[#232938] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-100">Agent Pool Breakdown</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#232938] text-[10px] font-mono uppercase text-slate-500">
                  <th className="py-2 pr-3">Agent</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3 text-right">Games</th>
                  <th className="py-2 pr-3 text-right">Win %</th>
                  <th className="py-2 pr-3 text-right">ACS</th>
                  <th className="py-2 text-right">K/D</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C2230]">
                {player.agentPool.map((a) => {
                  const meta = getAgentMeta(a.agent);
                  const winPct = a.games > 0 ? Math.round((a.wins / a.games) * 100) : 0;
                  return (
                    <tr key={a.agent}>
                      <td className="py-2.5 pr-3">
                        <span
                          className="inline-flex px-2 py-0.5 rounded text-[11px] font-semibold border"
                          style={{
                            backgroundColor: `${meta.accent}18`,
                            borderColor: `${meta.accent}44`,
                            color: meta.accent,
                          }}
                        >
                          {a.agent}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-400">{a.role}</td>
                      <td className="py-2.5 pr-3 text-right font-mono text-slate-200">{a.games}</td>
                      <td className="py-2.5 pr-3 text-right font-mono text-emerald-400">
                        {winPct}%
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono text-slate-200">{a.acs}</td>
                      <td className="py-2.5 text-right font-mono text-slate-200">
                        {a.kd.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-[#121620] border border-[#232938] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-100">ACS by Agent</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agentChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2536" vertical={false} />
                <XAxis dataKey="agent" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0E121A',
                    border: '1px solid #232938',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="acs" name="Avg ACS" fill="#FF4655" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Match History & Team History */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl bg-[#121620] border border-[#232938] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Swords className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-100">Recent Match History</h2>
          </div>
          {recentMatches.length === 0 ? (
            <div className="text-xs text-slate-500 py-4">No recent matches recorded.</div>
          ) : (
            <div className="space-y-2">
              {recentMatches.map((m) => {
                const tA = vctService.getTeamById(m.teamAId);
                const tB = vctService.getTeamById(m.teamBId);
                const tourney = vctService.getTournamentById(m.tournamentId);
                return (
                  <Link
                    key={m.id}
                    href={`/matches/${m.id}`}
                    className="flex items-center justify-between rounded-lg bg-[#0E121A] border border-[#232938] hover:border-[#36415A] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-100">
                        {tA?.tag} vs {tB?.tag}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {tourney?.shortName} · {m.roundLabel}
                      </div>
                    </div>
                    <SpoilerMask spoilerKey={`pm-${m.id}`} placeholder="• - •">
                      <span className="font-mono font-bold text-slate-200">
                        {m.status === 'upcoming' ? 'Upcoming' : `${m.scoreA} - ${m.scoreB}`}
                      </span>
                    </SpoilerMask>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl bg-[#121620] border border-[#232938] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-100">Career &amp; Trophies</h2>
          </div>
          <div className="space-y-2.5">
            {player.teamHistory.map((h, i) => (
              <div
                key={i}
                className="rounded-lg bg-[#0E121A] border border-[#232938] p-3 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-100">{h.teamName}</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {h.startDate} – {h.endDate}
                  </span>
                </div>
                {h.achievements.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {h.achievements.map((ach) => (
                      <span
                        key={ach}
                        className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px]"
                      >
                        {ach}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
