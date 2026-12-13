import { Suspense } from 'react';
import { getLiveEcosystem } from '@/lib/data';
import { TeamsDirectoryClient } from '@/components/team/TeamsDirectoryClient';

async function TeamsLoader() {
  const eco = await getLiveEcosystem();
  return <TeamsDirectoryClient teams={eco.teams} />;
}

export default function TeamsIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
          Loading live teams...
        </div>
      }
    >
      <TeamsLoader />
    </Suspense>
  );
}
