import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getTeamBySlug } from '@/lib/data';
import { TeamDetailClient } from '@/components/team/TeamDetailClient';

async function TeamLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getTeamBySlug(slug);
  if (!data.team) notFound();

  return (
    <TeamDetailClient
      team={data.team}
      roster={data.roster}
      rosterSourceLabel={data.rosterSourceLabel}
      tournaments={data.tournaments}
      matches={data.matches}
      teams={data.teams}
    />
  );
}

export default function TeamPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
          Loading team profile...
        </div>
      }
    >
      <TeamLoader params={params} />
    </Suspense>
  );
}
