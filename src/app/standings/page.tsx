import { Suspense } from 'react';
import { getStandingsData } from '@/lib/data';
import { StandingsClient } from '@/components/standings/StandingsClient';

async function StandingsLoader() {
  const data = await getStandingsData();
  return <StandingsClient teams={data.teams} entries={data.entries} />;
}

export default function StandingsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
          Loading live regional standings...
        </div>
      }
    >
      <StandingsLoader />
    </Suspense>
  );
}
