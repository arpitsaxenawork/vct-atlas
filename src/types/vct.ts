export type Territory = 'Americas' | 'EMEA' | 'Pacific' | 'China' | 'Global';

export type SubRegion =
  | 'North America'
  | 'Brazil'
  | 'LATAM North'
  | 'LATAM South'
  | 'Europe'
  | 'Türkiye'
  | 'MENA'
  | 'South Korea'
  | 'Japan'
  | 'Southeast Asia'
  | 'South Asia'
  | 'Oceania'
  | 'China National'
  | 'China Regional'
  | 'International'
  | 'Game Changers'
  | 'Premier'
  | 'Collegiate'
  | 'Off-Season';

export type CompetitiveTier =
  | 'Open Qualifiers'
  | 'VCT Open Play-Ins'
  | 'VCT Open Playoffs'
  | 'Last Chance Qualifiers'
  | 'Kickoff & Territory Cups'
  | 'Masters'
  | 'Champions';

export type TournamentStatus = 'live' | 'upcoming' | 'completed';

export type BracketFormat =
  | 'Triple-Elimination'
  | 'Double-Elimination'
  | 'Single-Elimination'
  | 'Swiss Stage'
  | 'GSL Groups';

export type TeamTierStatus = 'Partner' | 'Open Circuit' | 'Guest' | 'Game Changers';

export type AgentRole = 'Duelist' | 'Controller' | 'Initiator' | 'Sentinel';
export type PlayerRole = AgentRole | 'Flex' | 'IGL';

export interface PayoutRow {
  placement: string;
  prizeUsd: number;
  championshipPoints?: number;
  qualificationNote?: string;
}

export interface ParticipatingTeamEntry {
  teamId: string;
  seed: number;
  qualificationSource: string; // e.g. "Partner Team", "NA Open Qualifier #1", "LCQ Winner", "Masters Seed"
  sourceTournamentId?: string;
  finalPlacement?: string;
}

export interface BracketNodeMatch {
  id: string;
  matchId?: string; // Links to detailed Match if available
  roundLabel: string; // e.g., "UB Quarterfinals", "MB Round 1", "LB Final"
  bracketSection: 'Upper' | 'Middle' | 'Lower' | 'Grand Final' | 'Single' | 'Group A' | 'Group B' | 'Group C' | 'Group D';
  roundIndex: number;
  slotIndex: number;
  teamAId?: string;
  teamBId?: string;
  teamASeedLabel?: string;
  teamBSeedLabel?: string;
  scoreA?: number;
  scoreB?: number;
  winnerId?: string;
  status: TournamentStatus;
  bestOf: 1 | 3 | 5;
  nextWinMatchId?: string;
  nextLossMatchId?: string;
}

export interface SwissRecordRow {
  teamId: string;
  wins: number;
  losses: number;
  roundDiff: number;
  status: 'Qualified' | 'Eliminated' | 'Active';
  rounds: {
    round: number;
    opponentId: string;
    result: 'W' | 'L' | 'TBD';
    score?: string;
  }[];
}

export interface GslGroup {
  name: string; // "Group A", "Group B", etc.
  teams: {
    teamId: string;
    wins: number;
    losses: number;
    mapDiff: string;
    status: 'Advanced' | 'Eliminated' | 'Active';
  }[];
  matches: BracketNodeMatch[];
}

export interface Tournament {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  tier: CompetitiveTier;
  territory: Territory;
  subRegion: SubRegion;
  cycle?: string; // e.g. "Cycle 1 (Nov-Dec 2026)", "Cycle 2 (Jan-Feb 2027)"
  startDate: string; // ISO string
  endDate: string; // ISO string
  status: TournamentStatus;
  isLan: boolean;
  venue: string; // e.g. "Ginásio do Ibirapuera, São Paulo" or "Online"
  prizePoolUsd: number;
  logoUrl?: string;
  payouts: PayoutRow[];
  format: BracketFormat;
  matchFormatSummary: string; // e.g., "Bo3 / Bo5 Finals"
  seedingRules: string;
  description: string;
  participatingTeams: ParticipatingTeamEntry[];
  bracketMatches?: BracketNodeMatch[];
  swissTable?: SwissRecordRow[];
  gslGroups?: GslGroup[];
  dagPosition?: { x: number; y: number };
}

export type TournamentLinkType = 'advance' | 'drop' | 'invite' | 'points';

export interface TournamentLink {
  id: string;
  fromTournamentId: string;
  toTournamentId: string;
  slotsCount: number;
  label: string; // e.g., "Top 3 qualify", "4th-8th drop to Play-Ins"
  type: TournamentLinkType;
}

export interface RosterTransfer {
  date: string;
  playerId: string;
  playerIgn: string;
  action: 'Joined' | 'Departed' | 'Benched' | 'Promoted';
  fromOrToTeam: string;
  note?: string;
}

export interface TeamMapStat {
  map: string;
  played: number;
  wins: number;
  losses: number;
  atkWinPct: number;
  defWinPct: number;
}

export interface Team {
  id: string;
  slug: string;
  name: string;
  tag: string;
  logoUrl?: string;
  color: string;
  territory: Territory;
  subRegion: SubRegion;
  tierStatus: TeamTierStatus;
  worldRank: number;
  territoryRank: number;
  totalEarningsUsd: number;
  championshipPoints: number;
  coreRetentionCount: number; // out of 5 for 3-of-5 Core Roster Retention rule
  coreRetentionEligible: boolean;
  rosterIds: string[];
  coachName: string;
  recentForm: ('W' | 'L')[];
  mapStats: TeamMapStat[];
  transfers: RosterTransfer[];
}

export interface PlayerAgentStat {
  agent: string;
  role: AgentRole;
  games: number;
  wins: number;
  acs: number;
  kd: number;
  adr: number;
}

export interface PlayerTeamHistory {
  teamId: string;
  teamName: string;
  startDate: string;
  endDate: string; // "Present" if active
  achievements: string[];
}

export interface Player {
  id: string;
  slug: string;
  ign: string;
  realName: string;
  avatarUrl?: string;
  nationality: string;
  countryCode: string;
  age: number;
  currentTeamId: string;
  roles: PlayerRole[];
  socials?: {
    twitter?: string;
    twitch?: string;
    vlr?: string;
  };
  earningsUsd?: number;
  rating: number;
  acs: number;
  kd: number;
  kast: number;
  adr: number;
  hsPct: number;
  fkpr: number;
  fdpr: number;
  kpr?: number;
  apr?: number;
  roundsPlayed?: number;
  clutchPct: number;
  agentPool: PlayerAgentStat[];
  teamHistory: PlayerTeamHistory[];
}

export interface MapVetoStep {
  order: number;
  teamId: string | 'Decider';
  action: 'Ban' | 'Pick' | 'Decider';
  map: string;
}

export type RoundWinCondition = 'Elimination' | 'Spike Detonated' | 'Spike Defused' | 'Time Expired';

export interface RoundOutcome {
  roundNumber: number;
  winnerTeamId: string;
  winnerSide: 'Attack' | 'Defense';
  condition: RoundWinCondition;
  highlight?: string; // e.g., "1v3 Clutch by zmjjkk", "4K by Aspas"
}

export interface PlayerMatchStatLine {
  playerId: string;
  teamId: string;
  agent: string;
  rating: number;
  acs: number;
  kills: number;
  deaths: number;
  assists: number;
  kast: number;
  adr: number;
  hsPct: number;
  fk: number;
  fd: number;
}

export interface MatchMapData {
  mapNumber: number;
  mapName: string;
  pickedByTeamId?: string;
  scoreA: number;
  scoreB: number;
  halfScores: {
    teamAHalf1: number;
    teamBHalf1: number;
    teamAHalf2: number;
    teamBHalf2: number;
    overtimeA?: number;
    overtimeB?: number;
  };
  playerStats: PlayerMatchStatLine[];
  rounds: RoundOutcome[];
}

export interface Match {
  id: string;
  tournamentId: string;
  roundLabel: string;
  teamAId: string;
  teamBId: string;
  scoreA: number;
  scoreB: number;
  bestOf: 1 | 3 | 5;
  status: TournamentStatus;
  scheduledAt: string; // ISO string
  streamUrl?: string;
  vodUrl?: string;
  vetoes: MapVetoStep[];
  maps: MatchMapData[];
}

export interface ChampionshipPointsEntry {
  teamId: string;
  territory: Territory;
  points: number;
  kickoffPoints: number;
  cupPoints: number;
  mastersPoints: number;
  qualificationProjection: 'Cup Direct Seed' | 'Points Leader' | 'On the Bubble' | 'LCQ Bound';
}
