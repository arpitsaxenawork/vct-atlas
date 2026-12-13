import { Suspense } from 'react';
import { getLiveEcosystem } from '@/lib/data';
import { HomeSectionsClient } from '@/components/dashboard/HomeSectionsClient';
import { TerritoryExplorer } from '@/components/dashboard/TerritoryExplorer';
import { SeasonalTimeline } from '@/components/dashboard/SeasonalTimeline';

async function HubContent() {
  const eco = await getLiveEcosystem();

  return (
    <div className="space-y-12 sm:space-y-16">
      <header className="space-y-2 pb-6 border-b border-[var(--border-hairline)]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
          2026–2027 Open Circuit
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[var(--text-primary)]">
          VCT Atlas Hub
        </h1>
        <p className="text-sm font-normal leading-relaxed text-[var(--text-secondary)] max-w-2xl">
          Live Valorant matches, ongoing regional events, and the qualification pathway to Champions.
        </p>
      </header>

      {/* 1. Live Matches & Ongoing Events, 2. Upcoming Matches, 3. Recent Results */}
      <HomeSectionsClient
        matches={eco.matches}
        tournaments={eco.tournaments}
        teams={eco.teams}
        error={eco.error}
      />

      {/* 4. Territory & Sub-Region Explorer */}
      <div className="pt-8 border-t border-[var(--border-hairline)]">
        <TerritoryExplorer tournaments={eco.tournaments} teams={eco.teams} />
      </div>

      {/* 5. 2026-2027 Season Timeline */}
      <div className="pt-8 border-t border-[var(--border-hairline)]">
        <SeasonalTimeline />
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto py-12 text-center text-xs text-[var(--text-secondary)]">
          Fetching live Valorant data...
        </div>
      }
    >
      <HubContent />
    </Suspense>
  );
}
