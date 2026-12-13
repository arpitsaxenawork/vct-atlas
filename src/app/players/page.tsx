import { Suspense } from 'react';
import { getLiveEcosystem } from '@/lib/data';
import { PlayersDirectoryClient } from '@/components/player/PlayersDirectoryClient';

async function PlayersLoader() {
  const eco = await getLiveEcosystem();
  return <PlayersDirectoryClient players={eco.players} teams={eco.teams} />;
}

export default function PlayersIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
          Loading live player stats...
        </div>
      }
    >
      <PlayersLoader />
    </Suspense>
  );
}
