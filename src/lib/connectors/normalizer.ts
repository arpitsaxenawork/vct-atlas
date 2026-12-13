import {
  CompetitiveTier,
  Match,
  SubRegion,
  Team,
  Territory,
  Tournament,
  TournamentStatus,
} from '@/types/vct';
import {
  PandaScoreMatchRaw,
  PandaScoreTeamRaw,
  PandaScoreTournamentRaw,
} from './pandascore';
import { VlrMatchRaw } from './vlr';

export function classifyTournamentMeta(name: string): {
  territory: Territory;
  subRegion: SubRegion;
  tier: CompetitiveTier;
} {
  const n = name.toLowerCase();

  let territory: Territory = 'Global';
  let subRegion: SubRegion = 'International';

  if (n.includes('north america') || n.includes('na ') || n.includes('americas')) {
    territory = 'Americas';
    subRegion = n.includes('brazil') || n.includes('br ') ? 'Brazil' : n.includes('latam') ? 'LATAM South' : 'North America';
  } else if (n.includes('brazil') || n.includes('br ')) {
    territory = 'Americas';
    subRegion = 'Brazil';
  } else if (n.includes('emea') || n.includes('europe') || n.includes('türkiye') || n.includes('turkey') || n.includes('mena')) {
    territory = 'EMEA';
    subRegion = n.includes('mena') ? 'MENA' : n.includes('türkiye') || n.includes('turkey') ? 'Türkiye' : 'Europe';
  } else if (n.includes('pacific') || n.includes('korea') || n.includes('japan') || n.includes('south asia') || n.includes('sea') || n.includes('oceania')) {
    territory = 'Pacific';
    if (n.includes('south asia') || n.includes('india')) subRegion = 'South Asia';
    else if (n.includes('korea') || n.includes('kr')) subRegion = 'South Korea';
    else if (n.includes('japan') || n.includes('jp')) subRegion = 'Japan';
    else if (n.includes('oceania')) subRegion = 'Oceania';
    else subRegion = 'Southeast Asia';
  } else if (n.includes('china') || n.includes('cn ')) {
    territory = 'China';
    subRegion = n.includes('regional') ? 'China Regional' : 'China National';
  } else if (n.includes('game changers')) {
    territory = 'Global';
    subRegion = 'Game Changers';
  } else if (n.includes('premier')) {
    territory = 'Global';
    subRegion = 'Premier';
  }

  let tier: CompetitiveTier = 'Open Qualifiers';
  if (n.includes('champions')) tier = 'Champions';
  else if (n.includes('masters')) tier = 'Masters';
  else if (n.includes('kickoff') || n.includes('cup')) tier = 'Kickoff & Territory Cups';
  else if (n.includes('lcq') || n.includes('last chance')) tier = 'Last Chance Qualifiers';
  else if (n.includes('open playoff')) tier = 'VCT Open Playoffs';
  else if (n.includes('play-in') || n.includes('playin')) tier = 'VCT Open Play-Ins';

  return { territory, subRegion, tier };
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parsePrizePool(raw: string | null): number {
  if (!raw) return 0;
  const num = Number(raw.replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) ? Math.round(num) : 0;
}

export function normalizePandaScoreTournament(raw: PandaScoreTournamentRaw): Tournament & { externalId: string; source: string } {
  const fullName = raw.serie?.full_name ? `${raw.serie.full_name} — ${raw.name}` : raw.name;
  const { territory, subRegion, tier } = classifyTournamentMeta(fullName);
  const now = Date.now();
  const startMs = raw.begin_at ? new Date(raw.begin_at).getTime() : now;
  const endMs = raw.end_at ? new Date(raw.end_at).getTime() : startMs + 7 * 86400000;

  const status: TournamentStatus =
    now >= startMs && now <= endMs ? 'live' : now < startMs ? 'upcoming' : 'completed';

  return {
    id: `ps-t-${raw.id}`,
    externalId: `pandascore:tournament:${raw.id}`,
    source: 'pandascore',
    slug: slugify(raw.slug || fullName),
    name: fullName,
    shortName: raw.name.slice(0, 28),
    tier,
    territory,
    subRegion,
    startDate: raw.begin_at ?? new Date(startMs).toISOString(),
    endDate: raw.end_at ?? new Date(endMs).toISOString(),
    status,
    isLan: tier === 'Masters' || tier === 'Champions' || tier === 'Kickoff & Territory Cups',
    venue: tier === 'Masters' || tier === 'Champions' ? 'International LAN' : 'Online / Regional',
    prizePoolUsd: parsePrizePool(raw.prizepool),
    payouts: [],
    format: tier === 'Kickoff & Territory Cups' ? 'Triple-Elimination' : tier === 'Masters' ? 'Swiss Stage' : 'Double-Elimination',
    matchFormatSummary: 'Bo3 / Bo5 Finals',
    seedingRules: 'Synced from PandaScore',
    description: `${fullName} tracked via PandaScore live connector.`,
    participatingTeams: [],
  };
}

export function normalizePandaScoreTeam(raw: PandaScoreTeamRaw): Team & { externalId: string; source: string } {
  return {
    id: `ps-team-${raw.id}`,
    externalId: `pandascore:team:${raw.id}`,
    source: 'pandascore',
    slug: slugify(raw.slug || raw.name),
    name: raw.name,
    tag: raw.acronym || raw.name.slice(0, 4).toUpperCase(),
    color: '#38BDF8',
    territory: 'Global',
    subRegion: 'International',
    tierStatus: 'Open Circuit',
    worldRank: 99,
    territoryRank: 99,
    totalEarningsUsd: 0,
    championshipPoints: 0,
    coreRetentionCount: 5,
    coreRetentionEligible: true,
    rosterIds: (raw.players ?? []).map((p) => `ps-p-${p.id}`),
    coachName: 'TBD',
    recentForm: [],
    mapStats: [],
    transfers: [],
  };
}

export function normalizePandaScoreMatch(raw: PandaScoreMatchRaw): Match & { externalId: string; source: string } {
  const teamA = raw.opponents?.[0]?.opponent;
  const teamB = raw.opponents?.[1]?.opponent;
  const scoreA = raw.results?.find((r) => r.team_id === teamA?.id)?.score ?? 0;
  const scoreB = raw.results?.find((r) => r.team_id === teamB?.id)?.score ?? 0;
  const status: TournamentStatus =
    raw.status === 'running' ? 'live' : raw.status === 'finished' ? 'completed' : 'upcoming';

  const bestOf: 1 | 3 | 5 =
    raw.number_of_games === 5 ? 5 : raw.number_of_games === 1 ? 1 : 3;

  return {
    id: `ps-m-${raw.id}`,
    externalId: `pandascore:match:${raw.id}`,
    source: 'pandascore',
    tournamentId: `ps-t-${raw.tournament_id}`,
    roundLabel: raw.name || 'Series',
    teamAId: teamA ? `ps-team-${teamA.id}` : 'tbd',
    teamBId: teamB ? `ps-team-${teamB.id}` : 'tbd',
    scoreA,
    scoreB,
    bestOf,
    status,
    scheduledAt: raw.scheduled_at ?? new Date().toISOString(),
    streamUrl: raw.streams_list?.find((s) => s.main)?.raw_url ?? raw.streams_list?.[0]?.raw_url,
    vetoes: [],
    maps: [],
  };
}

export function normalizeVlrMatch(
  raw: VlrMatchRaw,
  status: TournamentStatus
): Match & { externalId: string; source: string } {
  const idSeed = raw.match_id || slugify(`${raw.team1}-${raw.team2}-${raw.match_event}`);
  const scheduledAt = raw.unix_timestamp
    ? new Date(Number(raw.unix_timestamp) * 1000).toISOString()
    : new Date().toISOString();

  return {
    id: `vlr-m-${idSeed}`,
    externalId: `vlr:match:${idSeed}`,
    source: 'vlr',
    tournamentId: `vlr-t-${slugify(raw.match_event)}`,
    roundLabel: raw.match_series || 'Series',
    teamAId: slugify(raw.team1),
    teamBId: slugify(raw.team2),
    scoreA: Number(raw.score1 ?? 0) || 0,
    scoreB: Number(raw.score2 ?? 0) || 0,
    bestOf: 3,
    status,
    scheduledAt,
    vetoes: [],
    maps: [],
  };
}
