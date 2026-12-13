import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getMatchById } from '@/lib/data';
import { MatchDetailClient } from '@/components/match/MatchDetailClient';

async function MatchLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getMatchById(id);
  if (!data.match) notFound();

  return (
    <MatchDetailClient
      match={data.match}
      tournament={data.tournament}
      teamA={data.teamA}
      teamB={data.teamB}
      h2hMatches={data.h2hMatches}
      players={data.players}
    />
  );
}

export default function MatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
          Loading match details...
        </div>
      }
    >
      <MatchLoader params={params} />
    </Suspense>
  );
}
