import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getPlayerBySlug } from '@/lib/data';
import { PlayerDetailClient } from '@/components/player/PlayerDetailClient';

async function PlayerLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPlayerBySlug(slug);
  if (!data.player) notFound();

  return (
    <PlayerDetailClient
      player={data.player}
      team={data.team}
      recentMatches={data.recentMatches}
      tournaments={data.tournaments}
      teams={data.teams}
    />
  );
}

export default function PlayerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
          Loading player profile...
        </div>
      }
    >
      <PlayerLoader params={params} />
    </Suspense>
  );
}
