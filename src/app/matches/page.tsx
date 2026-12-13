import { Suspense } from 'react';
import { getLiveEcosystem } from '@/lib/data';
import { MatchTicker } from '@/components/dashboard/MatchTicker';

async function MatchesContent() {
  const eco = await getLiveEcosystem();
  return (
    <div className="space-y-10">
      <header className="space-y-2 pb-6 border-b border-[var(--border-hairline)]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
          Schedule &amp; Results
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[var(--text-primary)]">
          Match Center
        </h1>
        <p className="text-sm font-normal leading-relaxed text-[var(--text-secondary)] max-w-2xl">
          Live, upcoming, and completed Valorant series across all VCT territories and open qualifiers.
        </p>
      </header>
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
