import { SEED_TOURNAMENTS, SEED_TOURNAMENT_LINKS } from '@/data/seed-tournaments';
import { TournamentFilter } from '@/services/vctService';
import { isSupabaseConfigured, supabaseSelect } from '@/lib/supabase';
import { fetchLiveVlrEcosystem, LiveEcosystemPayload } from './liveVlr';
import {
  ChampionshipPointsEntry,
  Match,
  Player,
  Team,
  Territory,
  Tournament,
  TournamentLink,
} from '@/types/vct';

export interface SyncLogRow {
  id: string;
  started_at: string;
  finished_at: string | null;
  mode: 'live' | 'full' | 'manual_dag';
  source: string;
  status: 'running' | 'success' | 'partial' | 'error';
  records_updated: number;
  errors_json: string[];
}

interface DbTournamentRow {
  id: string;
  slug: string;
  name: string;
  short_name: string;
  tier: Tournament['tier'];
  territory: Tournament['territory'];
  sub_region: Tournament['subRegion'];
  cycle: string | null;
  format: Tournament['format'];
  status: Tournament['status'];
  is_lan: boolean;
  venue: string;
  prize_pool_usd: number;
  start_date: string;
  end_date: string;
  payouts_json: Tournament['payouts'];
  match_format_summary: string;
  seeding_rules: string;
  description: string;
  bracket_matches_json: Tournament['bracketMatches'];
  swiss_table_json: Tournament['swissTable'];
  gsl_groups_json: Tournament['gslGroups'];
  dag_position_json: Tournament['dagPosition'];
}

function mapDbTournament(row: DbTournamentRow): Tournament {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortName: row.short_name,
    tier: row.tier,
    territory: row.territory,
    subRegion: row.sub_region,
    cycle: row.cycle ?? undefined,
    format: row.format,
    status: row.status,
    isLan: row.is_lan,
    venue: row.venue,
    prizePoolUsd: row.prize_pool_usd,
    startDate: row.start_date,
    endDate: row.end_date,
    payouts: row.payouts_json ?? [],
    matchFormatSummary: row.match_format_summary,
    seedingRules: row.seeding_rules,
    description: row.description,
    participatingTeams: [],
    bracketMatches: row.bracket_matches_json ?? [],
    swissTable: row.swiss_table_json ?? [],
    gslGroups: row.gsl_groups_json ?? [],
    dagPosition: row.dag_position_json ?? undefined,
  };
}

export async function getLiveEcosystem(): Promise<LiveEcosystemPayload> {
  if (isSupabaseConfigured()) {
    try {
      const [dbTournaments, dbMatches, dbTeams, dbPlayers] = await Promise.all([
        supabaseSelect<DbTournamentRow>('tournaments', 'select=*&order=start_date.asc', {
          revalidate: 120,
          tags: ['tournaments'],
        }),
        supabaseSelect<Match>('matches', 'select=*&order=scheduled_at.asc', {
          revalidate: 60,
          tags: ['matches'],
        }),
        supabaseSelect<Team>('teams', 'select=*&order=world_rank.asc', {
          revalidate: 300,
          tags: ['teams'],
        }),
        supabaseSelect<Player>('players', 'select=*&order=rating.desc', {
          revalidate: 300,
          tags: ['players'],
        }),
      ]);

      if (dbMatches.length > 0 || dbTeams.length > 0) {
        return {
          tournaments: dbTournaments.map(mapDbTournament),
          matches: dbMatches,
          teams: dbTeams,
          players: dbPlayers,
          fetchedAt: new Date().toISOString(),
        };
      }
    } catch {
      // Fall through to live VLR API if Supabase query fails
    }
  }

  return fetchLiveVlrEcosystem();
}

export async function getTournaments(filter?: TournamentFilter): Promise<Tournament[]> {
  const eco = await getLiveEcosystem();
  return eco.tournaments.filter((t) => {
    if (filter?.territory && filter.territory !== 'All' && t.territory !== filter.territory) return false;
    if (filter?.subRegion && filter.subRegion !== 'All' && t.subRegion !== filter.subRegion) return false;
    if (filter?.tier && filter.tier !== 'All' && t.tier !== filter.tier) return false;
    if (filter?.status && filter.status !== 'All' && t.status !== filter.status) return false;
    return true;
  });
}

export async function getTournamentBySlug(slug: string): Promise<{
  tournament?: Tournament;
  upstream: { link: TournamentLink; tournament: Tournament }[];
  downstream: { link: TournamentLink; tournament: Tournament }[];
  matches: Match[];
  teams: Team[];
  players: Player[];
  error?: string;
}> {
  const eco = await getLiveEcosystem();
  const liveMatch = eco.tournaments.find((t) => t.slug === slug);
  const structuralMatch = SEED_TOURNAMENTS.find((t) => t.slug === slug);
  const tournament = liveMatch ?? structuralMatch;

  if (!tournament) {
    return {
      upstream: [],
      downstream: [],
      matches: [],
      teams: eco.teams,
      players: eco.players,
      error: eco.error,
    };
  }

  const allStructural = [...SEED_TOURNAMENTS];
  const upstream = SEED_TOURNAMENT_LINKS.filter((l) => l.toTournamentId === tournament.id)
    .map((link) => {
      const t = allStructural.find((x) => x.id === link.fromTournamentId);
      return t ? { link, tournament: t } : null;
    })
    .filter((x): x is { link: TournamentLink; tournament: Tournament } => x !== null);

  const downstream = SEED_TOURNAMENT_LINKS.filter((l) => l.fromTournamentId === tournament.id)
    .map((link) => {
      const t = allStructural.find((x) => x.id === link.toTournamentId);
      return t ? { link, tournament: t } : null;
    })
    .filter((x): x is { link: TournamentLink; tournament: Tournament } => x !== null);

  const matches = eco.matches.filter((m) => m.tournamentId === tournament.id);

  return {
    tournament,
    upstream,
    downstream,
    matches,
    teams: eco.teams,
    players: eco.players,
    error: eco.error,
  };
}

export async function getMatches(): Promise<Match[]> {
  const eco = await getLiveEcosystem();
  return eco.matches;
}

export async function getMatchById(id: string): Promise<{
  match?: Match;
  tournament?: Tournament;
  teamA?: Team;
  teamB?: Team;
  h2hMatches: Match[];
  players: Player[];
  error?: string;
}> {
  const eco = await getLiveEcosystem();
  const match = eco.matches.find((m) => m.id === id);
  if (!match) {
    return { h2hMatches: [], players: eco.players, error: eco.error };
  }
  const tournament = eco.tournaments.find((t) => t.id === match.tournamentId);
  const teamA = eco.teams.find((t) => t.id === match.teamAId);
  const teamB = eco.teams.find((t) => t.id === match.teamBId);
  const h2hMatches = eco.matches.filter(
    (m) =>
      (m.teamAId === match.teamAId && m.teamBId === match.teamBId) ||
      (m.teamAId === match.teamBId && m.teamBId === match.teamAId)
  );
  return { match, tournament, teamA, teamB, h2hMatches, players: eco.players, error: eco.error };
}

export async function getTeamBySlug(slug: string): Promise<{
  team?: Team;
  roster: Player[];
  tournaments: Tournament[];
  matches: Match[];
  teams: Team[];
  error?: string;
}> {
  const eco = await getLiveEcosystem();
  const team = eco.teams.find((t) => t.slug === slug);
  if (!team) {
    return { roster: [], tournaments: [], matches: [], teams: eco.teams, error: eco.error };
  }
  const roster = eco.players.filter((p) => p.currentTeamId === team.id);
  const tournaments = eco.tournaments.filter((t) =>
    t.participatingTeams.some((p) => p.teamId === team.id)
  );
  const matches = eco.matches.filter((m) => m.teamAId === team.id || m.teamBId === team.id);
  return { team, roster, tournaments, matches, teams: eco.teams, error: eco.error };
}

export async function getPlayerBySlug(slug: string): Promise<{
  player?: Player;
  team?: Team;
  recentMatches: Match[];
  tournaments: Tournament[];
  teams: Team[];
  error?: string;
}> {
  const eco = await getLiveEcosystem();
  const player = eco.players.find((p) => p.slug === slug);
  if (!player) {
    return { recentMatches: [], tournaments: [], teams: eco.teams, error: eco.error };
  }
  const team = eco.teams.find((t) => t.id === player.currentTeamId);
  const recentMatches = team
    ? eco.matches.filter((m) => m.teamAId === team.id || m.teamBId === team.id)
    : [];
  return {
    player,
    team,
    recentMatches,
    tournaments: eco.tournaments,
    teams: eco.teams,
    error: eco.error,
  };
}

export async function getStandingsData(): Promise<{
  teams: Team[];
  entries: ChampionshipPointsEntry[];
  error?: string;
}> {
  const eco = await getLiveEcosystem();
  const territories: Territory[] = ['Americas', 'EMEA', 'Pacific', 'China'];
  const entries: ChampionshipPointsEntry[] = [];

  for (const territory of territories) {
    const tTeams = eco.teams
      .filter((t) => t.territory === territory)
      .sort((a, b) => a.territoryRank - b.territoryRank)
      .slice(0, 12);

    tTeams.forEach((tm, idx) => {
      entries.push({
        teamId: tm.id,
        territory,
        points: tm.championshipPoints,
        kickoffPoints: Math.round(tm.championshipPoints * 0.35),
        cupPoints: Math.round(tm.championshipPoints * 0.45),
        mastersPoints: Math.max(0, tm.championshipPoints - Math.round(tm.championshipPoints * 0.8)),
        qualificationProjection:
          idx < 2
            ? 'Cup Direct Seed'
            : idx === 2
            ? 'Points Leader'
            : idx < 5
            ? 'On the Bubble'
            : 'LCQ Bound',
      });
    });
  }

  return { teams: eco.teams, entries, error: eco.error };
}

export async function getRoadmapGraph(): Promise<{
  tournaments: Tournament[];
  links: TournamentLink[];
}> {
  if (isSupabaseConfigured()) {
    try {
      const [tournaments, links] = await Promise.all([
        getTournaments(),
        supabaseSelect<TournamentLink>('tournament_links', 'select=*', {
          revalidate: 300,
          tags: ['tournament_links'],
        }),
      ]);
      if (tournaments.length > 0 && links.length > 0) {
        return { tournaments, links };
      }
    } catch {
      // Fallback to structural 2027 DAG skeleton
    }
  }
  return {
    tournaments: SEED_TOURNAMENTS,
    links: SEED_TOURNAMENT_LINKS,
  };
}

export async function getSyncLogs(): Promise<SyncLogRow[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }
  try {
    return await supabaseSelect<SyncLogRow>(
      'sync_logs',
      'select=*&order=started_at.desc&limit=20',
      { revalidate: 0, tags: ['sync_logs'] }
    );
  } catch {
    return [];
  }
}
