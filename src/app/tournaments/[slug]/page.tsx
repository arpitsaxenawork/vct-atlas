import { notFound } from 'next/navigation';
import { vctService } from '@/services/vctService';
import { TournamentDetailClient } from '@/components/tournament/TournamentDetailClient';

export function generateStaticParams() {
  return vctService.getTournaments().map((t) => ({ slug: t.slug }));
}

export default async function TournamentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tournament = vctService.getTournamentBySlug(slug);
  if (!tournament) notFound();

  const upstream = vctService.getUpstreamLinks(tournament.id);
  const downstream = vctService.getDownstreamLinks(tournament.id);

  return (
    <TournamentDetailClient
      tournament={tournament}
      upstream={upstream}
      downstream={downstream}
    />
  );
}
