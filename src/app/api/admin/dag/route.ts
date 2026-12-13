import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { isSupabaseConfigured, supabaseInsert, supabaseUpsert } from '@/lib/supabase';
import { getRoadmapGraph, getSyncLogs } from '@/lib/data';
import { Tournament, TournamentLinkType } from '@/types/vct';

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return process.env.NODE_ENV !== 'production';
  }
  const authHeader = req.headers.get('authorization');
  return authHeader === `Bearer ${secret}`;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const [graph, logs] = await Promise.all([getRoadmapGraph(), getSyncLogs()]);
  return NextResponse.json({
    supabaseConfigured: isSupabaseConfigured(),
    tournaments: graph.tournaments,
    links: graph.links,
    logs,
  });
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json()) as
    | {
        action: 'create_link';
        fromTournamentId: string;
        toTournamentId: string;
        type: TournamentLinkType;
        slots: number;
        label: string;
      }
    | {
        action: 'assign_qualification_source';
        tournamentId: string;
        teamId: string;
        qualificationSource: string;
        sourceTournamentId?: string;
      }
    | {
        action: 'import_tournaments';
        tournaments: Tournament[];
      };

  const dbReady = isSupabaseConfigured();

  if (body.action === 'create_link') {
    if (dbReady) {
      await supabaseUpsert(
        'tournament_links',
        [
          {
            id: `lnk-${body.fromTournamentId}-${body.toTournamentId}`,
            from_tournament_id: body.fromTournamentId,
            to_tournament_id: body.toTournamentId,
            type: body.type,
            slots: body.slots,
            label: body.label,
          },
        ],
        'from_tournament_id,to_tournament_id,type'
      );
      revalidateTag('tournament_links', 'max');
    }
    return NextResponse.json({ ok: true, persisted: dbReady, action: 'create_link' });
  }

  if (body.action === 'assign_qualification_source') {
    if (dbReady) {
      await supabaseUpsert(
        'tournament_teams',
        [
          {
            tournament_id: body.tournamentId,
            team_id: body.teamId,
            qualification_source: body.qualificationSource,
            source_tournament_id: body.sourceTournamentId ?? null,
          },
        ],
        'tournament_id,team_id'
      );
      revalidateTag('tournaments', 'max');
    }
    return NextResponse.json({
      ok: true,
      persisted: dbReady,
      action: 'assign_qualification_source',
    });
  }

  if (body.action === 'import_tournaments') {
    if (dbReady && body.tournaments.length > 0) {
      await supabaseUpsert(
        'tournaments',
        body.tournaments.map((t) => ({
          id: t.id,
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
        })),
        'id'
      );
      await supabaseInsert('sync_logs', [
        {
          mode: 'manual_dag',
          source: 'admin_import',
          status: 'success',
          records_updated: body.tournaments.length,
          finished_at: new Date().toISOString(),
        },
      ]);
      revalidateTag('tournaments', 'max');
    }
    return NextResponse.json({
      ok: true,
      persisted: dbReady,
      imported: body.tournaments.length,
    });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
