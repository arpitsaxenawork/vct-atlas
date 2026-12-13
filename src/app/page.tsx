import { Suspense } from 'react';
import { getLiveEcosystem } from '@/lib/data';
import { HomeSectionsClient } from '@/components/dashboard/HomeSectionsClient';
import { TerritoryExplorer } from '@/components/dashboard/TerritoryExplorer';
import { SeasonalTimeline } from '@/components/dashboard/SeasonalTimeline';

async function HubContent() {
  const eco = await getLiveEcosystem();

  return (
    <div className="max-w-5xl mx-auto space-y-10">
      {/* 1. Live Matches & Ongoing Events, 2. Upcoming Matches, 3. Recent Results */}
      <HomeSectionsClient
        matches={eco.matches}
        tournaments={eco.tournaments}
        teams={eco.teams}
        error={eco.error}
      />

      {/* 4. Territory & Sub-Region Explorer */}
      <div className="pt-2 border-t border-[var(--border-hairline)]">
        <TerritoryExplorer tournaments={eco.tournaments} teams={eco.teams} />
      </div>

      {/* 5. 2026-2027 Season Timeline */}
      <div className="pt-2 border-t border-[var(--border-hairline)]">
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
