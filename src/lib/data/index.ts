import { SEED_TOURNAMENTS, SEED_TOURNAMENT_LINKS } from '@/data/seed-tournaments';
import { SEED_TEAMS, SEED_PLAYERS } from '@/data/seed-teams-players';
import { TournamentFilter } from '@/services/vctService';
import { isSupabaseConfigured, supabaseSelect } from '@/lib/supabase';
import { fetchLiveVlrEcosystem, LiveEcosystemPayload } from './liveVlr';
import { fetchVlrMatchDetail, fetchVlrPlayerFallback } from '@/lib/connectors/vlrMatchDetail';
import { fetchMultiLayerTeamRoster } from '@/lib/connectors/vlrTeamRoster';
import { fetchVlrPlayerProfileRich, fetchVlrTeamLogo } from '@/lib/media';
import { toSlug } from '@/lib/slug';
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
  const mergedTeams = [...eco.teams];
  for (const st of SEED_TEAMS) {
    if (!mergedTeams.some((t) => t.id === st.id || t.slug === st.slug)) {
      mergedTeams.push(st);
    }
  }
  const mergedPlayers = [...eco.players];
  for (const sp of SEED_PLAYERS) {
    if (!mergedPlayers.some((p) => p.id === sp.id || p.slug === sp.slug)) {
      mergedPlayers.push(sp);
    }
  }

  return {
    tournament,
    upstream,
    downstream,
    matches,
    teams: mergedTeams,
    players: mergedPlayers,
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
  const baseMatch = eco.matches.find((m) => m.id === id);
  if (!baseMatch) {
    return { h2hMatches: [], players: eco.players, error: eco.error };
  }
  const tournament = eco.tournaments.find((t) => t.id === baseMatch.tournamentId);
  const teamA = eco.teams.find((t) => t.id === baseMatch.teamAId);
  const teamB = eco.teams.find((t) => t.id === baseMatch.teamBId);
  const h2hMatches = eco.matches.filter(
    (m) =>
      (m.teamAId === baseMatch.teamAId && m.teamBId === baseMatch.teamBId) ||
      (m.teamAId === baseMatch.teamBId && m.teamBId === baseMatch.teamAId)
  );

  // Enrich match natively with live VLR map vetoes, map scores, and player scoreboards
  const [detail, rosterA, rosterB] = await Promise.all([
    fetchVlrMatchDetail(baseMatch.id, baseMatch.teamAId, baseMatch.teamBId, teamA?.name),
    teamA ? fetchMultiLayerTeamRoster(teamA.id, teamA.name, teamA.slug, []) : Promise.resolve(null),
    teamB ? fetchMultiLayerTeamRoster(teamB.id, teamB.name, teamB.slug, []) : Promise.resolve(null),
  ]);

  const enrichedTeamA = teamA
    ? {
        ...teamA,
        tag: detail?.teamATag ?? teamA.tag,
        logoUrl: teamA.logoUrl ?? detail?.teamALogoUrl ?? rosterA?.logoUrl,
      }
    : undefined;
  const enrichedTeamB = teamB
    ? {
        ...teamB,
        tag: detail?.teamBTag ?? teamB.tag,
        logoUrl: teamB.logoUrl ?? detail?.teamBLogoUrl ?? rosterB?.logoUrl,
      }
    : undefined;

  const enrichedMatch: Match = detail
    ? {
        ...baseMatch,
        vetoes: detail.vetoes.length > 0 ? detail.vetoes : baseMatch.vetoes,
        maps: detail.maps.length > 0 ? detail.maps : baseMatch.maps,
      }
    : baseMatch;

  const avatarByIgn = new Map<string, string>();
  for (const p of [...(rosterA?.roster ?? []), ...(rosterB?.roster ?? [])]) {
    if (p.avatarUrl) avatarByIgn.set(toSlug(p.ign), p.avatarUrl);
  }

  const mergedPlayers = [...eco.players];
  if (detail?.discoveredPlayers) {
    for (const dp of detail.discoveredPlayers) {
      const av = dp.avatarUrl ?? avatarByIgn.get(toSlug(dp.ign));
      const withAvatar = av ? { ...dp, avatarUrl: av } : dp;
      const existingIdx = mergedPlayers.findIndex((p) => p.id === dp.id || p.slug === dp.slug);
      if (existingIdx === -1) {
        mergedPlayers.push(withAvatar);
      } else if (!mergedPlayers[existingIdx].avatarUrl && av) {
        mergedPlayers[existingIdx] = { ...mergedPlayers[existingIdx], avatarUrl: av };
      }
    }
  }

  return {
    match: enrichedMatch,
    tournament,
    teamA: enrichedTeamA,
    teamB: enrichedTeamB,
    h2hMatches,
    players: mergedPlayers,
    error: eco.error,
  };
}

export async function getTeamBySlug(slug: string): Promise<{
  team?: Team;
  roster: Player[];
  rosterSourceLabel?: string;
  tournaments: Tournament[];
  matches: Match[];
  teams: Team[];
  error?: string;
}> {
  const eco = await getLiveEcosystem();
  const clean = toSlug(decodeURIComponent(slug));

  const allTeams = [...eco.teams];
  for (const st of SEED_TEAMS) {
    if (!allTeams.some((t) => t.id === st.id || t.slug === st.slug)) {
      allTeams.push(st);
    }
  }

  const team = allTeams.find(
    (t) =>
      t.slug === clean ||
      toSlug(t.name) === clean ||
      t.id === slug ||
      toSlug(t.tag) === clean
  );

  if (!team) {
    return { roster: [], tournaments: [], matches: [], teams: allTeams, error: eco.error };
  }

  const matches = eco.matches.filter((m) => m.teamAId === team.id || m.teamBId === team.id);

  // Multi-layer live roster + transactions extraction (VLR Team Page -> PandaScore -> Recent Match Scoreboards)
  const liveRoster = await fetchMultiLayerTeamRoster(team.id, team.name, team.slug, matches);

  const statsPlayers = eco.players.filter(
    (p) => p.currentTeamId === team.id || toSlug(p.realName) === toSlug(team.name)
  );

  // Merge live roster with any 30-day VLR stat lines we already fetched
  const roster: Player[] = liveRoster.roster.map((rp) => {
    const statMatch = statsPlayers.find((sp) => toSlug(sp.ign) === toSlug(rp.ign));
    return statMatch
      ? {
          ...rp,
          rating: statMatch.rating,
          acs: statMatch.acs,
          kd: statMatch.kd,
          kast: statMatch.kast,
          adr: statMatch.adr,
          agentPool: statMatch.agentPool,
        }
      : rp;
  });

  if (roster.length === 0 && statsPlayers.length > 0) {
    roster.push(...statsPlayers);
  }

  // Dynamically compute W/L recent form from completed matches if empty
  const computedForm =
    team.recentForm.length > 0
      ? team.recentForm
      : matches
          .filter((m) => m.status === 'completed')
          .slice(0, 5)
          .map((m) => {
            const isA = m.teamAId === team.id;
            return (isA ? m.scoreA > m.scoreB : m.scoreB > m.scoreA) ? ('W' as const) : ('L' as const);
          });

  const matchTourneyIds = new Set(matches.map((m) => m.tournamentId));
  const tournaments = [...eco.tournaments, ...SEED_TOURNAMENTS].filter(
    (t, idx, arr) =>
      arr.findIndex((x) => x.id === t.id) === idx &&
      (t.participatingTeams.some((p) => p.teamId === team.id) || matchTourneyIds.has(t.id))
  );

  const resolvedLogo =
    team.logoUrl ??
    liveRoster.logoUrl ??
    (await fetchVlrTeamLogo(team.id.startsWith('vlr-') ? team.id.replace('vlr-', '') : '', team.slug));

  return {
    team: {
      ...team,
      logoUrl: resolvedLogo,
      coachName: liveRoster.coachName ?? team.coachName,
      transfers: liveRoster.transfers.length > 0 ? liveRoster.transfers : team.transfers,
      recentForm: computedForm,
    },
    roster,
    rosterSourceLabel: liveRoster.sourceLabel,
    tournaments,
    matches,
    teams: allTeams,
    error: eco.error,
  };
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
  const clean = toSlug(decodeURIComponent(slug));

  const allPlayers = [...eco.players];
  for (const sp of SEED_PLAYERS) {
    if (!allPlayers.some((p) => p.id === sp.id || p.slug === sp.slug)) {
      allPlayers.push(sp);
    }
  }

  let player = allPlayers.find(
    (p) =>
      p.slug === clean ||
      toSlug(p.ign) === clean ||
      p.id === slug ||
      p.slug.startsWith(`${clean}-`)
  );

  const KNOWN_VLR_PIDS: Record<string, string> = {
    zekken: '4004',
    tenz: '9',
    aspas: '8480',
    derke: '5022',
    f0rsaken: '9801',
    something: '17086',
    jinggg: '7378',
    chronicle: '458',
    alfajer: '9810',
    alfa: '9810',
    yay: '881',
    zmjjkk: '3520',
    kangkang: '3520',
    t3xture: '9196',
    meteor: '13039',
    mako: '4462',
    buzz: '804',
    narrate: '36245',
    jawgemo: '3993',
    valyn: '3885',
    trent: '15500',
    leaf: '7873',
    jonahp: '4581',
    johnqt: '1265',
    bang: '3880',
    cryocells: '4147',
    eeiu: '796',
    boostio: '604',
    asuna: '601',
    zellsis: '729',
    miniboo: '18350',
    benjyfishy: '29873',
    riens: '10971',
    wo0t: '21328',
    boo: '1144',
    crashies: '4',
    kaajak: '9554',
    boaster: '438',
    leo: '1380',
    less: '8447',
    pancada: '683',
    saadhak: '727',
    keznit: '2462',
    oxy: '18796',
    demon1: '26171',
    ethan: '11225',
    s0m: '4164',
    fns: '817',
    mada: '5132',
    brawk: '2172',
  };

  const idMatch = clean.match(/-(\d+)$/);
  const playerIdPid = player?.id.match(/^p-(\d+)$/)?.[1];
  const vlrPid = idMatch?.[1] || playerIdPid || KNOWN_VLR_PIDS[clean];

  if (!player && vlrPid) {
    player = (await fetchVlrPlayerFallback(vlrPid, clean)) ?? undefined;
  }

  if (player && vlrPid) {
    const rich = await fetchVlrPlayerProfileRich(vlrPid, clean);
    if (rich) {
      player = {
        ...player,
        ign: rich.ign || player.ign,
        realName: rich.realName || player.realName,
        avatarUrl: rich.avatarUrl || player.avatarUrl,
        countryCode: rich.countryCode || player.countryCode,
        nationality: rich.nationality || player.nationality,
        socials: rich.socials ?? player.socials,
        teamHistory: rich.teamHistory && rich.teamHistory.length > 0 ? rich.teamHistory : player.teamHistory,
        agentPool:
          player.agentPool.length > 0
            ? player.agentPool
            : rich.agentPool ?? [],
      };
    }
  }

  if (!player) {
    return { recentMatches: [], tournaments: [], teams: eco.teams, error: eco.error };
  }

  const allTeams = [...eco.teams, ...SEED_TEAMS];
  const team = allTeams.find(
    (t) => t.id === player.currentTeamId || toSlug(t.name) === toSlug(player.realName)
  );
  const recentMatches = team
    ? eco.matches.filter((m) => m.teamAId === team.id || m.teamBId === team.id)
    : [];
  return {
    player,
    team,
    recentMatches,
    tournaments: eco.tournaments,
    teams: allTeams,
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
