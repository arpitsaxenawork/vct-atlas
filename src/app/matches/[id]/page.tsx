import { notFound } from 'next/navigation';
import { vctService } from '@/services/vctService';
import { MatchDetailClient } from '@/components/match/MatchDetailClient';

export function generateStaticParams() {
  return vctService.getMatches().map((m) => ({ id: m.id }));
}

export default async function MatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const match = vctService.getMatchById(id);
  if (!match) notFound();

  const tournament = vctService.getTournamentById(match.tournamentId);
  const teamA = vctService.getTeamById(match.teamAId);
  const teamB = vctService.getTeamById(match.teamBId);
  const h2hMatches = vctService.getHeadToHeadMatches(match.teamAId, match.teamBId);

  return (
    <MatchDetailClient
      match={match}
      tournament={tournament}
      teamA={teamA}
      teamB={teamB}
      h2hMatches={h2hMatches}
    />
  );
}
