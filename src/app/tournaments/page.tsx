import { Suspense } from 'react';
import { getLiveEcosystem } from '@/lib/data';
import { TournamentsDirectoryClient } from '@/components/tournament/TournamentsDirectoryClient';

async function TournamentsLoader() {
  const eco = await getLiveEcosystem();
  return <TournamentsDirectoryClient tournaments={eco.tournaments} />;
}

export default function TournamentsIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
          Loading live tournaments...
        </div>
      }
    >
      <TournamentsLoader />
    </Suspense>
  );
}
