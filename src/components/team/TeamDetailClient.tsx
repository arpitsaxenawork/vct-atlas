'use client';

import React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  AlertTriangle,
  Star,
  Trophy,
  Users,
  ArrowRight,
  BarChart3,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Player, Team, Tournament } from '@/types/vct';
import { useAtlasStore } from '@/store/useAtlasStore';
import { formatDateRange, formatUsd, TERRITORY_COLORS } from '@/lib/formatters';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { SpoilerMask } from '@/components/layout/SpoilerMask';

interface TeamDetailClientProps {
  team: Team;
  roster: Player[];
  tournaments: Tournament[];
}

export function TeamDetailClient({
  team,
  roster,
  tournaments,
}: TeamDetailClientProps) {
  const favoriteTeamIds = useAtlasStore((s) => s.favoriteTeamIds);
  const toggleFavoriteTeam = useAtlasStore((s) => s.toggleFavoriteTeam);
  const timezone = useAtlasStore((s) => s.timezone);
  const isFollowed = favoriteTeamIds.includes(team.id);
  const territoryMeta = TERRITORY_COLORS[team.territory];

  const mapChartData = team.mapStats.map((m) => ({
    map: m.map,
    winPct: m.played > 0 ? Math.round((m.wins / m.played) * 100) : 0,
    atk: m.atkWinPct,
    def: m.defWinPct,
  }));

  return (
    <div className="space-y-6">
      {/* Team Header */}
      <section className="rounded-xl bg-[#121620] border border-[#232938] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <TeamBadge team={team} size="lg" />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-100">{team.name}</h1>
              <span
                className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${territoryMeta.badge}`}
              >
                {team.territory} · {team.subRegion}
              </span>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#1A2130] text-slate-300 border border-[#2A3347]">
                {team.tierStatus}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span>
                World Rank: <strong className="text-slate-200 font-mono">#{team.worldRank}</strong>
              </span>
              <span>
                Territory Rank:{' '}
                <strong className="text-slate-200 font-mono">#{team.territoryRank}</strong>
              </span>
              <span>
                Earnings:{' '}
                <strong className="text-amber-300 font-mono">
                  {formatUsd(team.totalEarningsUsd)}
                </strong>
              </span>
              <span className="flex items-center gap-1">
                Form:
                <SpoilerMask spoilerKey={`team-form-${team.id}`} placeholder="•••••">
                  <span className="inline-flex items-center gap-1">
                    {team.recentForm.map((res, idx) => (
                      <span
                        key={idx}
                        className={`w-4 h-4 rounded text-[10px] font-mono font-bold inline-flex items-center justify-center ${
                          res === 'W'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-rose-500/20 text-rose-400'
                        }`}
                      >
                        {res}
                      </span>
                    ))}
                  </span>
                </SpoilerMask>
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleFavoriteTeam(team.id)}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer self-start lg:self-auto ${
            isFollowed
              ? 'bg-[#FF4655]/15 border-[#FF4655]/40 text-[#FF4655]'
              : 'bg-[#0E121A] border-[#232938] text-slate-200 hover:border-slate-500'
          }`}
        >
          <Star className={`w-4 h-4 ${isFollowed ? 'fill-[#FF4655]' : ''}`} />
          {isFollowed ? 'Following' : 'Follow Team'}
        </button>
      </section>

      {/* Championship Points & Core Retention + Map Pool */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 rounded-xl bg-[#121620] border border-[#232938] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-semibold text-slate-100">Championship Points</h2>
            </div>
            <Link href="/standings" className="text-xs text-sky-400 hover:underline">
              Leaderboard →
            </Link>
          </div>

          <div className="rounded-lg bg-[#0E121A] border border-[#232938] p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">2027 Season Total</div>
              <div className="text-3xl font-mono font-black text-white mt-0.5">
                {team.championshipPoints} <span className="text-xs font-normal text-slate-400">pts</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">{team.territory} Standing</div>
              <div className="text-lg font-mono font-bold text-amber-300">
                #{team.territoryRank}
              </div>
            </div>
          </div>

          {/* 3-of-5 Core Roster Retention */}
          <div
            className={`rounded-lg border p-3.5 flex items-start gap-2.5 text-xs ${
              team.coreRetentionEligible
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
            }`}
          >
            {team.coreRetentionEligible ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-semibold">
                3-of-5 Core Roster Retention: {team.coreRetentionCount}/5 Retained
              </div>
              <div className="opacity-80 mt-0.5">
                {team.coreRetentionEligible
                  ? 'Points and Cup/Champions seed eligibility preserved.'
                  : 'Below 3-of-5 threshold — points carryover restricted.'}
              </div>
            </div>
          </div>
        </div>

        {/* Map Pool Analytics (Recharts) */}
        <div className="lg:col-span-8 rounded-xl bg-[#121620] border border-[#232938] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                Map Pool &amp; Side Win Rates (%)
              </h2>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#FF4655]" /> Attack %
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" /> Defense %
              </span>
            </div>
          </div>

          {mapChartData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-500">
              No map sample recorded yet.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mapChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2536" vertical={false} />
                  <XAxis dataKey="map" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0E121A',
                      border: '1px solid #232938',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="atk" name="Attack Win %" fill="#FF4655" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="def" name="Defense Win %" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Active Roster & Transfers + Season Journey */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 rounded-xl bg-[#121620] border border-[#232938] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-slate-100">Active Roster</h2>
            </div>
            <span className="text-xs text-slate-400">Coach: {team.coachName}</span>
          </div>

          <div className="space-y-2">
            {roster.length === 0 ? (
              <div className="text-xs text-slate-500 py-4">
                Roster IDs: {team.rosterIds.join(', ')}
              </div>
            ) : (
              roster.map((p) => (
                <Link
                  key={p.id}
                  href={`/players/${p.slug}`}
                  className="flex items-center justify-between rounded-lg bg-[#0E121A] border border-[#232938] hover:border-[#36415A] px-3.5 py-2.5 transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-100">{p.ign}</div>
                    <div className="text-[11px] text-slate-400">
                      {p.realName} · {p.roles.join(', ')}
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs">
                    <div className="text-emerald-400 font-bold">{p.rating.toFixed(2)} R</div>
                    <div className="text-[10px] text-slate-500">{p.acs} ACS</div>
                  </div>
                </Link>
              ))
            )}
          </div>

          {team.transfers.length > 0 && (
            <div className="pt-3 border-t border-[#1D2332] space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                Recent Roster Transactions
              </div>
              {team.transfers.map((tr, i) => (
                <div
                  key={i}
                  className="text-xs flex items-center justify-between text-slate-300 bg-[#0E121A] px-3 py-2 rounded border border-[#1E2433]"
                >
                  <span>
                    <strong className="text-white">{tr.playerIgn}</strong> {tr.action.toLowerCase()}{' '}
                    from {tr.fromOrToTeam}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">{tr.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Season Journey Timeline */}
        <div className="lg:col-span-6 rounded-xl bg-[#121620] border border-[#232938] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-100">2027 Season Journey</h2>
          <div className="space-y-3">
            {tournaments.length === 0 ? (
              <div className="text-xs text-slate-500">No tournaments logged yet.</div>
            ) : (
              tournaments.map((t) => {
                const entry = t.participatingTeams.find((p) => p.teamId === team.id);
                return (
                  <Link
                    key={t.id}
                    href={`/tournaments/${t.slug}`}
                    className="block rounded-lg bg-[#0E121A] border border-[#232938] hover:border-[#36415A] p-3.5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-100">{t.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span>{formatDateRange(t.startDate, t.endDate, timezone)}</span>
                      <span>·</span>
                      <span className="text-sky-400">
                        Entered via: {entry?.qualificationSource ?? 'Direct'}
                      </span>
                      {entry?.finalPlacement && (
                        <>
                          <span>·</span>
                          <SpoilerMask spoilerKey={`team-place-${team.id}-${t.id}`} placeholder="•••">
                            <span className="text-emerald-400 font-semibold">
                              {entry.finalPlacement}
                            </span>
                          </SpoilerMask>
                        </>
                      )}
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
