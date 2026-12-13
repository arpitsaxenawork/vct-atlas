import { vctService, TournamentFilter } from '@/services/vctService';
import { isSupabaseConfigured, supabaseSelect } from '@/lib/supabase';
import {
  Match,
  Player,
  Team,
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

export async function getTournaments(filter?: TournamentFilter): Promise<Tournament[]> {
  if (!isSupabaseConfigured()) {
    return vctService.getTournaments(filter);
  }
  try {
    const rows = await supabaseSelect<DbTournamentRow>('tournaments', 'select=*&order=start_date.asc', {
      revalidate: 300,
      tags: ['tournaments'],
    });
    if (rows.length === 0) return vctService.getTournaments(filter);
    return rows.map(mapDbTournament).filter((t) => {
      if (filter?.territory && filter.territory !== 'All' && t.territory !== filter.territory) return false;
      if (filter?.subRegion && filter.subRegion !== 'All' && t.subRegion !== filter.subRegion) return false;
      if (filter?.tier && filter.tier !== 'All' && t.tier !== filter.tier) return false;
      if (filter?.status && filter.status !== 'All' && t.status !== filter.status) return false;
      return true;
    });
  } catch {
    return vctService.getTournaments(filter);
  }
}

export async function getTournamentBySlug(slug: string): Promise<Tournament | undefined> {
  if (!isSupabaseConfigured()) {
    return vctService.getTournamentBySlug(slug);
  }
  try {
    const rows = await supabaseSelect<DbTournamentRow>(
      'tournaments',
      `select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      { revalidate: 120, tags: ['tournaments', `tournament:${slug}`] }
    );
    if (rows.length === 0) return vctService.getTournamentBySlug(slug);
    return mapDbTournament(rows[0]);
  } catch {
    return vctService.getTournamentBySlug(slug);
  }
}

export async function getMatches(): Promise<Match[]> {
  if (!isSupabaseConfigured()) {
    return vctService.getMatches();
  }
  try {
    const rows = await supabaseSelect<Match>('matches', 'select=*&order=scheduled_at.asc', {
      revalidate: 60,
      tags: ['matches'],
    });
    return rows.length > 0 ? rows : vctService.getMatches();
  } catch {
    return vctService.getMatches();
  }
}

export async function getMatchById(id: string): Promise<Match | undefined> {
  if (!isSupabaseConfigured()) {
    return vctService.getMatchById(id);
  }
  try {
    const rows = await supabaseSelect<Match>(
      'matches',
      `select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
      { revalidate: 60, tags: ['matches', `match:${id}`] }
    );
    return rows[0] ?? vctService.getMatchById(id);
  } catch {
    return vctService.getMatchById(id);
  }
}

export async function getTeamBySlug(slug: string): Promise<Team | undefined> {
  if (!isSupabaseConfigured()) {
    return vctService.getTeamBySlug(slug);
  }
  try {
    const rows = await supabaseSelect<Team>(
      'teams',
      `select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      { revalidate: 300, tags: ['teams', `team:${slug}`] }
    );
    return rows[0] ?? vctService.getTeamBySlug(slug);
  } catch {
    return vctService.getTeamBySlug(slug);
  }
}

export async function getPlayerBySlug(slug: string): Promise<Player | undefined> {
  if (!isSupabaseConfigured()) {
    return vctService.getPlayerBySlug(slug);
  }
  try {
    const rows = await supabaseSelect<Player>(
      'players',
      `select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      { revalidate: 300, tags: ['players', `player:${slug}`] }
    );
    return rows[0] ?? vctService.getPlayerBySlug(slug);
  } catch {
    return vctService.getPlayerBySlug(slug);
  }
}

export async function getRoadmapGraph(): Promise<{
  tournaments: Tournament[];
  links: TournamentLink[];
}> {
  if (!isSupabaseConfigured()) {
    return {
      tournaments: vctService.getTournaments(),
      links: vctService.getAllTournamentLinks(),
    };
  }
  try {
    const [tournaments, links] = await Promise.all([
      getTournaments(),
      supabaseSelect<TournamentLink>('tournament_links', 'select=*', {
        revalidate: 300,
        tags: ['tournament_links'],
      }),
    ]);
    return {
      tournaments,
      links: links.length > 0 ? links : vctService.getAllTournamentLinks(),
    };
  } catch {
    return {
      tournaments: vctService.getTournaments(),
      links: vctService.getAllTournamentLinks(),
    };
  }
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
