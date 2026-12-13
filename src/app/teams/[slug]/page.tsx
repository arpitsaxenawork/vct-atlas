import { notFound } from 'next/navigation';
import { vctService } from '@/services/vctService';
import { TeamDetailClient } from '@/components/team/TeamDetailClient';

export function generateStaticParams() {
  return vctService.getTeams().map((t) => ({ slug: t.slug }));
}

export default async function TeamPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const team = vctService.getTeamBySlug(slug);
  if (!team) notFound();

  const roster = vctService.getPlayersByTeam(team.id);
  const tournaments = vctService.getTeamTournaments(team.id);

  return <TeamDetailClient team={team} roster={roster} tournaments={tournaments} />;
}
