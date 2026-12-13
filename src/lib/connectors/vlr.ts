import { fetchJsonWithRetry } from './http';

export interface VlrMatchRaw {
  match_id?: string;
  team1: string;
  team2: string;
  score1?: string;
  score2?: string;
  flag1?: string;
  flag2?: string;
  time_until_match?: string;
  unix_timestamp?: string;
  match_event: string;
  match_series: string;
  match_page?: string;
}

interface VlrApiResponse<T> {
  data?: {
    status?: number;
    segments?: T[];
  };
}

function getBaseUrl(): string {
  const base = process.env.VLR_API_BASE_URL;
  if (!base) {
    throw new Error('VLR_API_BASE_URL is not configured');
  }
  return base.replace(/\/$/, '');
}

export const vlrConnector = {
  isConfigured(): boolean {
    return Boolean(process.env.VLR_API_BASE_URL);
  },

  async fetchMatches(q: 'live_score' | 'upcoming' | 'results'): Promise<VlrMatchRaw[]> {
    const url = `${getBaseUrl()}/match?q=${q}`;
    const res = await fetchJsonWithRetry<VlrApiResponse<VlrMatchRaw>>(url);
    return res.data?.segments ?? [];
  },
};
