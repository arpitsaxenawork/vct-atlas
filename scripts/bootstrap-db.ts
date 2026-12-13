import fs from 'node:fs';
import path from 'node:path';
import { SEED_TOURNAMENTS, SEED_TOURNAMENT_LINKS } from '../src/data/seed-tournaments';
import { SEED_TEAMS, SEED_PLAYERS } from '../src/data/seed-teams-players';
import { SEED_MATCHES } from '../src/data/seed-matches';
import { TERRITORY_SUBREGIONS } from '../src/lib/formatters';
import { Territory } from '../src/types/vct';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function upsert(
  baseUrl: string,
  serviceKey: string,
  table: string,
  rows: Record<string, unknown>[],
  onConflict: string
) {
  if (rows.length === 0) return;
  const res = await fetch(
    `${baseUrl}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`,
    {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(rows),
    }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upsert ${table} failed (${res.status}): ${text}`);
  }
  console.log(`✓ Upserted ${rows.length} rows into ${table}`);
}

async function main() {
  loadEnvLocal();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    console.error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local / environment.'
    );
    process.exit(1);
  }

  console.log('Bootstrapping VCT Atlas database...');

  // 1. Territories & Sub-Regions
  const territories = (Object.keys(TERRITORY_SUBREGIONS) as Territory[]).map((t) => ({
    id: t.toLowerCase(),
    name: t,
  }));
  await upsert(url, key, 'territories', territories, 'id');

  const subRegions = (Object.entries(TERRITORY_SUBREGIONS) as [Territory, string[]][]).flatMap(
    ([territory, subs]) =>
      subs.map((name) => ({
        id: `${territory.toLowerCase()}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        name,
        territory_id: territory.toLowerCase(),
        code: name.slice(0, 4).toUpperCase(),
      }))
  );
  await upsert(url, key, 'sub_regions', subRegions, 'territory_id,name');

  // 2. Teams & Players
  await upsert(
    url,
    key,
    'teams',
    SEED_TEAMS.map((tm) => ({
      id: tm.id,
      slug: tm.slug,
      name: tm.name,
      tag: tm.tag,
      color: tm.color,
      territory: tm.territory,
      sub_region: tm.subRegion,
      tier_status: tm.tierStatus,
      world_rank: tm.worldRank,
      territory_rank: tm.territoryRank,
      total_earnings_usd: tm.totalEarningsUsd,
      championship_points: tm.championshipPoints,
      core_retention_count: tm.coreRetentionCount,
      core_roster_retained: tm.coreRetentionEligible,
      coach_name: tm.coachName,
      recent_form_json: tm.recentForm,
      map_stats_json: tm.mapStats,
      transfers_json: tm.transfers,
    })),
    'id'
  );

  await upsert(
    url,
    key,
    'players',
    SEED_PLAYERS.map((p) => ({
      id: p.id,
      slug: p.slug,
      ign: p.ign,
      real_name: p.realName,
      nationality: p.nationality,
      country_code: p.countryCode,
      age: p.age,
      current_team_id: p.currentTeamId,
      roles_json: p.roles,
      rating: p.rating,
      acs: p.acs,
      kd: p.kd,
      kast: p.kast,
      adr: p.adr,
      hs_pct: p.hsPct,
      fkpr: p.fkpr,
      fdpr: p.fdpr,
      clutch_pct: p.clutchPct,
      agent_pool_json: p.agentPool,
      team_history_json: p.teamHistory,
    })),
    'id'
  );

  // 3. Tournaments
  await upsert(
    url,
    key,
    'tournaments',
    SEED_TOURNAMENTS.map((t) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      short_name: t.shortName,
      tier: t.tier,
      territory: t.territory,
      sub_region: t.subRegion,
      cycle: t.cycle ?? null,
      format: t.format,
      status: t.status,
      is_lan: t.isLan,
      venue: t.venue,
      prize_pool_usd: t.prizePoolUsd,
      start_date: t.startDate,
      end_date: t.endDate,
      payouts_json: t.payouts,
      match_format_summary: t.matchFormatSummary,
      seeding_rules: t.seedingRules,
      description: t.description,
      bracket_matches_json: t.bracketMatches ?? [],
      swiss_table_json: t.swissTable ?? [],
      gsl_groups_json: t.gslGroups ?? [],
      dag_position_json: t.dagPosition ?? null,
    })),
    'id'
  );

  // 4. Tournament Teams & DAG Links
  const tournamentTeams = SEED_TOURNAMENTS.flatMap((t) =>
    t.participatingTeams.map((pt) => ({
      tournament_id: t.id,
      team_id: pt.teamId,
      qualification_source: pt.qualificationSource,
      source_tournament_id: pt.sourceTournamentId ?? null,
      seed: pt.seed,
      final_placement: pt.finalPlacement ?? null,
    }))
  );
  await upsert(url, key, 'tournament_teams', tournamentTeams, 'tournament_id,team_id');

  await upsert(
    url,
    key,
    'tournament_links',
    SEED_TOURNAMENT_LINKS.map((l) => ({
      id: l.id,
      from_tournament_id: l.fromTournamentId,
      to_tournament_id: l.toTournamentId,
      type: l.type,
      slots: l.slotsCount,
      label: l.label,
    })),
    'id'
  );

  // 5. Matches
  await upsert(
    url,
    key,
    'matches',
    SEED_MATCHES.map((m) => ({
      id: m.id,
      tournament_id: m.tournamentId,
      round_label: m.roundLabel,
      team_a_id: m.teamAId,
      team_b_id: m.teamBId,
      score_a: m.scoreA,
      score_b: m.scoreB,
      best_of: m.bestOf,
      status: m.status,
      scheduled_at: m.scheduledAt,
      stream_url: m.streamUrl ?? null,
      vod_url: m.vodUrl ?? null,
      vetoes_json: m.vetoes,
    })),
    'id'
  );

  console.log('Database bootstrap complete.');
}

main().catch((err) => {
  console.error('Bootstrap failed:', err);
  process.exit(1);
});
