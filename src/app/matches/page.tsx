import { Suspense } from 'react';
import { getLiveEcosystem } from '@/lib/data';
import { MatchTicker } from '@/components/dashboard/MatchTicker';

async function MatchesContent() {
  const eco = await getLiveEcosystem();
  return (
    <div className="space-y-4">
      <div className="border-b border-[var(--border-hairline)] pb-3">
        <h1 className="text-lg font-bold text-[var(--text-primary)]">Match Center</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Live, upcoming, and completed Valorant series from VLR.gg.
        </p>
      </div>
      <MatchTicker
        matches={eco.matches}
        tournaments={eco.tournaments}
        teams={eco.teams}
        error={eco.error}
      />
    </div>
  );
}

export default function MatchesIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
          Loading live matches...
        </div>
      }
    >
      <MatchesContent />
    </Suspense>
  );
}
