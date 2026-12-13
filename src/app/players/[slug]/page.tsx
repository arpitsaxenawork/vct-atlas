import { notFound } from 'next/navigation';
import { vctService } from '@/services/vctService';
import { PlayerDetailClient } from '@/components/player/PlayerDetailClient';

export function generateStaticParams() {
  return vctService.getPlayers().map((p) => ({ slug: p.slug }));
}

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const player = vctService.getPlayerBySlug(slug);
  if (!player) notFound();

  const team = vctService.getTeamById(player.currentTeamId);
  const recentMatches = vctService.getMatchesByTeam(player.currentTeamId);

  return (
    <PlayerDetailClient
      player={player}
      team={team}
      recentMatches={recentMatches}
    />
  );
}
