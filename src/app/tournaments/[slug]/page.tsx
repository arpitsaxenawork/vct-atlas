import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getTournamentBySlug } from '@/lib/data';
import { TournamentDetailClient } from '@/components/tournament/TournamentDetailClient';

async function TournamentLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getTournamentBySlug(slug);
  if (!data.tournament) notFound();

  return (
    <TournamentDetailClient
      tournament={data.tournament}
      upstream={data.upstream}
      downstream={data.downstream}
      matches={data.matches}
      teams={data.teams}
      players={data.players}
    />
  );
}

export default function TournamentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
          Loading tournament details...
        </div>
      }
    >
      <TournamentLoader params={params} />
    </Suspense>
  );
}
