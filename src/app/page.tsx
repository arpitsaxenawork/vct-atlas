import { Suspense } from 'react';
import Link from 'next/link';
import { GitFork, Trophy } from 'lucide-react';
import { getLiveEcosystem } from '@/lib/data';
import { MatchTicker } from '@/components/dashboard/MatchTicker';
import { TerritoryExplorer } from '@/components/dashboard/TerritoryExplorer';
import { SeasonalTimeline } from '@/components/dashboard/SeasonalTimeline';
import { TeamBadge } from '@/components/ui/TeamBadge';

async function HubContent() {
  const eco = await getLiveEcosystem();

  const topRankedTeams = eco.teams
    .filter((t) => t.worldRank <= 5)
    .sort((a, b) => a.worldRank - b.worldRank)
    .slice(0, 12);

  return (
    <div className="space-y-4">
      {/* Compact Data Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-3 tabular-nums">
          <span>
            <strong className="text-[var(--text-primary)]">{eco.matches.length}</strong> live/recent matches
          </span>
          <span>·</span>
          <span>
            <strong className="text-[var(--text-primary)]">{eco.tournaments.length}</strong> active events
          </span>
          <span>·</span>
          <span>
            <strong className="text-[var(--text-primary)]">{eco.teams.length}</strong> ranked teams
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/roadmap"
            className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] hover:text-[#FF4655]"
          >
            <GitFork className="w-3.5 h-3.5" /> 2027 Qualification DAG
          </Link>
          <Link
            href="/standings"
            className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] hover:text-[#FF4655]"
          >
            <Trophy className="w-3.5 h-3.5" /> Rankings
          </Link>
        </div>
      </div>

      {/* Live & Upcoming Matches */}
      <MatchTicker
        matches={eco.matches}
        tournaments={eco.tournaments}
        teams={eco.teams}
        error={eco.error}
      />

      {/* 2-Column Editorial Layout: Events + Top Ranked Teams Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 space-y-4">
          <TerritoryExplorer tournaments={eco.tournaments} teams={eco.teams} />
          <SeasonalTimeline />
        </div>

        <aside className="lg:col-span-4 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Top Regional Teams
            </h2>
            <Link href="/standings" className="text-xs text-[#FF4655] hover:underline">
              All →
            </Link>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {topRankedTeams.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--text-secondary)]">
                No ranking data available.
              </div>
            ) : (
              topRankedTeams.map((tm) => (
                <Link
                  key={tm.id}
                  href={`/teams/${tm.slug}`}
                  className="flex items-center justify-between px-3.5 py-2 hover:bg-[var(--bg-elevated)] transition-colors text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono tabular-nums text-[11px] text-[var(--text-secondary)] w-5">
                      #{tm.territoryRank}
                    </span>
                    <TeamBadge team={tm} size="sm" />
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--text-primary)] truncate">
                        {tm.name}
                      </div>
                      <div className="text-[10px] text-[var(--text-secondary)]">
                        {tm.territory} · {tm.subRegion}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-[11px] text-[var(--text-secondary)] shrink-0">
                    {tm.championshipPoints} pts
                  </span>
                </Link>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
          Fetching live Valorant data...
        </div>
      }
    >
      <HubContent />
    </Suspense>
  );
}
