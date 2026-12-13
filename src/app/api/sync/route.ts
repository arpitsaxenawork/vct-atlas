import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { pandascoreConnector } from '@/lib/connectors/pandascore';
import { vlrConnector } from '@/lib/connectors/vlr';
import {
  normalizePandaScoreMatch,
  normalizePandaScoreTeam,
  normalizePandaScoreTournament,
  normalizeVlrMatch,
} from '@/lib/connectors/normalizer';
import { isSupabaseConfigured, supabaseInsert, supabaseUpsert } from '@/lib/supabase';

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    // Allow local dev testing when CRON_SECRET is unset
    return process.env.NODE_ENV !== 'production';
  }
  const authHeader = req.headers.get('authorization');
  if (authHeader === `Bearer ${secret}`) return true;
  // Vercel Cron requests include x-vercel-cron when invoked by Vercel Scheduler
  if (req.headers.get('x-vercel-cron') === '1' && process.env.VERCEL === '1') {
    return true;
  }
  return false;
}

async function runSync(mode: 'live' | 'full') {
  const startedAt = new Date().toISOString();
  const errors: string[] = [];
  let recordsUpdated = 0;
  const sourcesUsed: string[] = [];

  const dbReady = isSupabaseConfigured();

  // 1. VLR Live & Upcoming Match Sync (both 'live' and 'full' modes)
  if (vlrConnector.isConfigured()) {
    sourcesUsed.push('vlr');
    try {
      const [liveRaw, upcomingRaw] = await Promise.all([
        vlrConnector.fetchMatches('live_score'),
        vlrConnector.fetchMatches('upcoming'),
      ]);
      const normalizedMatches = [
        ...liveRaw.map((m) => normalizeVlrMatch(m, 'live')),
        ...upcomingRaw.map((m) => normalizeVlrMatch(m, 'upcoming')),
      ];

      if (dbReady && normalizedMatches.length > 0) {
        await supabaseUpsert(
          'matches',
          normalizedMatches.map((m) => ({
            id: m.id,
            external_id: m.externalId,
            source: m.source,
            tournament_id: m.tournamentId,
            round_label: m.roundLabel,
            score_a: m.scoreA,
            score_b: m.scoreB,
            best_of: m.bestOf,
            status: m.status,
            scheduled_at: m.scheduledAt,
            updated_at: new Date().toISOString(),
          })),
          'external_id'
        );
      }
      recordsUpdated += normalizedMatches.length;
    } catch (err) {
      errors.push(`VLR sync error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // 2. PandaScore Sync
  if (pandascoreConnector.isConfigured()) {
    sourcesUsed.push('pandascore');
    try {
      if (mode === 'full') {
        const [runningT, upcomingT, teamsRaw] = await Promise.all([
          pandascoreConnector.fetchTournaments('running'),
          pandascoreConnector.fetchTournaments('upcoming'),
          pandascoreConnector.fetchTeams(),
        ]);

        const tournaments = [...runningT, ...upcomingT].map(normalizePandaScoreTournament);
        const teams = teamsRaw.map(normalizePandaScoreTeam);

        if (dbReady) {
          await supabaseUpsert(
            'tournaments',
            tournaments.map((t) => ({
              id: t.id,
              external_id: t.externalId,
              source: t.source,
              slug: t.slug,
              name: t.name,
              short_name: t.shortName,
              tier: t.tier,
              territory: t.territory,
              sub_region: t.subRegion,
              format: t.format,
              status: t.status,
              is_lan: t.isLan,
              venue: t.venue,
              prize_pool_usd: t.prizePoolUsd,
              start_date: t.startDate,
              end_date: t.endDate,
              description: t.description,
              updated_at: new Date().toISOString(),
            })),
            'external_id'
          );

          await supabaseUpsert(
            'teams',
            teams.map((tm) => ({
              id: tm.id,
              external_id: tm.externalId,
              source: tm.source,
              slug: tm.slug,
              name: tm.name,
              tag: tm.tag,
              color: tm.color,
              territory: tm.territory,
              sub_region: tm.subRegion,
              tier_status: tm.tierStatus,
              updated_at: new Date().toISOString(),
            })),
            'external_id'
          );
        }

        recordsUpdated += tournaments.length + teams.length;
      }

      const [runningM, upcomingM] = await Promise.all([
        pandascoreConnector.fetchMatches('running'),
        pandascoreConnector.fetchMatches('upcoming'),
      ]);
      const matches = [...runningM, ...upcomingM].map(normalizePandaScoreMatch);

      if (dbReady && matches.length > 0) {
        await supabaseUpsert(
          'matches',
          matches.map((m) => ({
            id: m.id,
            external_id: m.externalId,
            source: m.source,
            tournament_id: m.tournamentId,
            round_label: m.roundLabel,
            score_a: m.scoreA,
            score_b: m.scoreB,
            best_of: m.bestOf,
            status: m.status,
            scheduled_at: m.scheduledAt,
            stream_url: m.streamUrl ?? null,
            updated_at: new Date().toISOString(),
          })),
          'external_id'
        );
      }

      recordsUpdated += matches.length;
    } catch (err) {
      errors.push(`PandaScore sync error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const finishedAt = new Date().toISOString();
  const status = errors.length === 0 ? 'success' : recordsUpdated > 0 ? 'partial' : 'error';

  if (dbReady) {
    try {
      await supabaseInsert('sync_logs', [
        {
          started_at: startedAt,
          finished_at: finishedAt,
          mode,
          source: sourcesUsed.length > 0 ? sourcesUsed.join('+') : 'none',
          status,
          records_updated: recordsUpdated,
          errors_json: errors,
        },
      ]);
    } catch (logErr) {
      errors.push(`Failed to write sync_logs: ${logErr instanceof Error ? logErr.message : String(logErr)}`);
    }

    revalidateTag('matches', 'max');
    if (mode === 'full') {
      revalidateTag('tournaments', 'max');
      revalidateTag('teams', 'max');
    }
  }

  return {
    ok: errors.length === 0,
    mode,
    supabaseConfigured: dbReady,
    sourcesConfigured: sourcesUsed,
    recordsUpdated,
    errors,
    startedAt,
    finishedAt,
  };
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const modeParam = req.nextUrl.searchParams.get('mode');
  const mode = modeParam === 'full' ? 'full' : 'live';
  const result = await runSync(mode);
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const modeParam = req.nextUrl.searchParams.get('mode');
  const mode = modeParam === 'full' ? 'full' : 'live';
  const result = await runSync(mode);
  return NextResponse.json(result);
}
