import { SEED_MATCHES } from '@/data/seed-matches';
import {
  SEED_CHAMPIONSHIP_POINTS,
  SEED_PLAYERS,
  SEED_TEAMS,
} from '@/data/seed-teams-players';
import { SEED_TOURNAMENTS, SEED_TOURNAMENT_LINKS } from '@/data/seed-tournaments';
import {
  ChampionshipPointsEntry,
  CompetitiveTier,
  Match,
  Player,
  SubRegion,
  Team,
  Territory,
  Tournament,
  TournamentLink,
  TournamentStatus,
} from '@/types/vct';

export interface TournamentFilter {
  territory?: Territory | 'All';
  subRegion?: SubRegion | 'All';
  tier?: CompetitiveTier | 'All';
  status?: TournamentStatus | 'All';
}

export const vctService = {
  getTournaments(filter?: TournamentFilter): Tournament[] {
    return SEED_TOURNAMENTS.filter((t) => {
      if (filter?.territory && filter.territory !== 'All' && t.territory !== filter.territory) return false;
      if (filter?.subRegion && filter.subRegion !== 'All' && t.subRegion !== filter.subRegion) return false;
      if (filter?.tier && filter.tier !== 'All' && t.tier !== filter.tier) return false;
      if (filter?.status && filter.status !== 'All' && t.status !== filter.status) return false;
      return true;
    });
  },

  getTournamentBySlug(slug: string): Tournament | undefined {
    return SEED_TOURNAMENTS.find((t) => t.slug === slug);
  },

  getTournamentById(id: string): Tournament | undefined {
    return SEED_TOURNAMENTS.find((t) => t.id === id);
  },

  getAllTournamentLinks(): TournamentLink[] {
    return SEED_TOURNAMENT_LINKS;
  },

  getUpstreamLinks(tournamentId: string): { link: TournamentLink; tournament: Tournament }[] {
    return SEED_TOURNAMENT_LINKS.filter((l) => l.toTournamentId === tournamentId)
      .map((link) => {
        const tournament = SEED_TOURNAMENTS.find((t) => t.id === link.fromTournamentId);
        return tournament ? { link, tournament } : null;
      })
      .filter((x): x is { link: TournamentLink; tournament: Tournament } => x !== null);
  },

  getDownstreamLinks(tournamentId: string): { link: TournamentLink; tournament: Tournament }[] {
    return SEED_TOURNAMENT_LINKS.filter((l) => l.fromTournamentId === tournamentId)
      .map((link) => {
        const tournament = SEED_TOURNAMENTS.find((t) => t.id === link.toTournamentId);
        return tournament ? { link, tournament } : null;
      })
      .filter((x): x is { link: TournamentLink; tournament: Tournament } => x !== null);
  },

  getTeams(territory?: Territory | 'All'): Team[] {
    if (!territory || territory === 'All') return SEED_TEAMS;
    return SEED_TEAMS.filter((t) => t.territory === territory);
  },

  getTeamBySlug(slug: string): Team | undefined {
    return SEED_TEAMS.find((t) => t.slug === slug);
  },

  getTeamById(id: string): Team | undefined {
    return SEED_TEAMS.find((t) => t.id === id);
  },

  getPlayers(): Player[] {
    return SEED_PLAYERS;
  },

  getPlayerBySlug(slug: string): Player | undefined {
    return SEED_PLAYERS.find((p) => p.slug === slug);
  },

  getPlayerById(id: string): Player | undefined {
    return SEED_PLAYERS.find((p) => p.id === id);
  },

  getPlayersByTeam(teamId: string): Player[] {
    return SEED_PLAYERS.filter((p) => p.currentTeamId === teamId);
  },

  getMatches(): Match[] {
    return SEED_MATCHES;
  },

  getMatchById(id: string): Match | undefined {
    return SEED_MATCHES.find((m) => m.id === id);
  },

  getMatchesByTournament(tournamentId: string): Match[] {
    return SEED_MATCHES.filter((m) => m.tournamentId === tournamentId);
  },

  getMatchesByTeam(teamId: string): Match[] {
    return SEED_MATCHES.filter((m) => m.teamAId === teamId || m.teamBId === teamId);
  },

  getHeadToHeadMatches(teamAId: string, teamBId: string): Match[] {
    return SEED_MATCHES.filter(
      (m) =>
        (m.teamAId === teamAId && m.teamBId === teamBId) ||
        (m.teamAId === teamBId && m.teamBId === teamAId)
    );
  },

  getTeamTournaments(teamId: string): Tournament[] {
    return SEED_TOURNAMENTS.filter((t) =>
      t.participatingTeams.some((p) => p.teamId === teamId)
    ).sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  },

  getChampionshipPoints(territory?: Territory | 'All'): ChampionshipPointsEntry[] {
    const list =
      !territory || territory === 'All'
        ? SEED_CHAMPIONSHIP_POINTS
        : SEED_CHAMPIONSHIP_POINTS.filter((c) => c.territory === territory);
    return [...list].sort((a, b) => b.points - a.points);
  },

  searchAll(query: string) {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        tournaments: SEED_TOURNAMENTS.slice(0, 4),
        teams: SEED_TEAMS.slice(0, 4),
        players: SEED_PLAYERS.slice(0, 4),
        matches: SEED_MATCHES.slice(0, 3),
      };
    }

    return {
      tournaments: SEED_TOURNAMENTS.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.shortName.toLowerCase().includes(q) ||
          t.subRegion.toLowerCase().includes(q) ||
          t.territory.toLowerCase().includes(q)
      ).slice(0, 6),
      teams: SEED_TEAMS.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.tag.toLowerCase().includes(q) ||
          t.subRegion.toLowerCase().includes(q)
      ).slice(0, 6),
      players: SEED_PLAYERS.filter(
        (p) =>
          p.ign.toLowerCase().includes(q) ||
          p.realName.toLowerCase().includes(q) ||
          p.nationality.toLowerCase().includes(q)
      ).slice(0, 6),
      matches: SEED_MATCHES.filter((m) => {
        const teamA = SEED_TEAMS.find((t) => t.id === m.teamAId);
        const teamB = SEED_TEAMS.find((t) => t.id === m.teamBId);
        const tourney = SEED_TOURNAMENTS.find((t) => t.id === m.tournamentId);
        return (
          teamA?.name.toLowerCase().includes(q) ||
          teamB?.name.toLowerCase().includes(q) ||
          tourney?.shortName.toLowerCase().includes(q)
        );
      }).slice(0, 5),
    };
  },
};
