import { fetchJsonWithRetry } from './http';

const PANDASCORE_BASE = 'https://api.pandascore.co/valorant';

export interface PandaScoreTournamentRaw {
  id: number;
  name: string;
  slug: string;
  begin_at: string | null;
  end_at: string | null;
  prizepool: string | null;
  tier: string | null;
  region: string | null;
  league?: { id: number; name: string; slug: string };
  serie?: { id: number; full_name: string; year: number };
}

export interface PandaScoreTeamRaw {
  id: number;
  name: string;
  acronym: string | null;
  slug: string;
  location: string | null;
  players?: {
    id: number;
    name: string;
    first_name: string | null;
    last_name: string | null;
    nationality: string | null;
    age: number | null;
    role: string | null;
  }[];
}

export interface PandaScoreMatchRaw {
  id: number;
  name: string;
  status: 'not_started' | 'running' | 'finished' | 'canceled';
  scheduled_at: string | null;
  number_of_games: number;
  tournament_id: number;
  streams_list?: { raw_url: string; main: boolean }[];
  opponents?: { opponent: { id: number; name: string; acronym: string | null; slug: string } }[];
  results?: { team_id: number; score: number }[];
}

function getHeaders(): Record<string, string> {
  const apiKey = process.env.PANDASCORE_API_KEY;
  if (!apiKey) {
    throw new Error('PANDASCORE_API_KEY is not configured');
  }
  return {
    Authorization: `Bearer ${apiKey}`,
    Accept: 'application/json',
  };
}

export const pandascoreConnector = {
  isConfigured(): boolean {
    return Boolean(process.env.PANDASCORE_API_KEY);
  },

  async fetchTournaments(scope: 'running' | 'upcoming' | 'past' = 'running'): Promise<PandaScoreTournamentRaw[]> {
    const url = `${PANDASCORE_BASE}/tournaments/${scope}?per_page=50`;
    return fetchJsonWithRetry<PandaScoreTournamentRaw[]>(url, { headers: getHeaders() });
  },

  async fetchMatches(scope: 'running' | 'upcoming' | 'past' = 'running'): Promise<PandaScoreMatchRaw[]> {
    const url = `${PANDASCORE_BASE}/matches/${scope}?per_page=50`;
    return fetchJsonWithRetry<PandaScoreMatchRaw[]>(url, { headers: getHeaders() });
  },

  async fetchTeams(): Promise<PandaScoreTeamRaw[]> {
    const url = `${PANDASCORE_BASE}/teams?per_page=50`;
    return fetchJsonWithRetry<PandaScoreTeamRaw[]>(url, { headers: getHeaders() });
  },
};
