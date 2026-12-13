import { NextResponse } from 'next/server';
import { isSupabaseConfigured, supabaseSelect } from '@/lib/supabase';
import { SyncLogRow } from '@/lib/data';

async function pingUrl(url: string, headers: Record<string, string> = {}): Promise<'reachable' | 'unreachable'> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(url, { headers, signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);
    return res.ok ? 'reachable' : 'unreachable';
  } catch {
    clearTimeout(timer);
    return 'unreachable';
  }
}

export async function GET() {
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    SUPABASE_SERVICE_ROLE_KEY: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    PANDASCORE_API_KEY: Boolean(process.env.PANDASCORE_API_KEY),
    VLR_API_BASE_URL: Boolean(process.env.VLR_API_BASE_URL),
    CRON_SECRET: Boolean(process.env.CRON_SECRET),
  };

  let supabaseStatus: 'connected' | 'fallback' | 'error' = 'fallback';
  let lastSyncTimestamp: string | null = null;

  if (isSupabaseConfigured()) {
    try {
      await supabaseSelect('territories', 'select=id&limit=1', { revalidate: 0 });
      supabaseStatus = 'connected';

      const logs = await supabaseSelect<SyncLogRow>(
        'sync_logs',
        'select=finished_at,status&status=in.(success,partial)&order=finished_at.desc&limit=1',
        { revalidate: 0 }
      );
      lastSyncTimestamp = logs[0]?.finished_at ?? null;
    } catch {
      supabaseStatus = 'error';
    }
  }

  const [pandascore, vlr] = await Promise.all([
    process.env.PANDASCORE_API_KEY
      ? pingUrl('https://api.pandascore.co/valorant/tournaments/running?per_page=1', {
          Authorization: `Bearer ${process.env.PANDASCORE_API_KEY}`,
        })
      : Promise.resolve<'unconfigured'>('unconfigured'),
    process.env.VLR_API_BASE_URL
      ? pingUrl(`${process.env.VLR_API_BASE_URL.replace(/\/$/, '')}/match?q=live_score`)
      : Promise.resolve<'unconfigured'>('unconfigured'),
  ]);

  const healthy = supabaseStatus !== 'error';

  return NextResponse.json(
    {
      status: healthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      supabase: supabaseStatus,
      env,
      externalApis: {
        pandascore,
        vlr,
      },
      lastSyncTimestamp,
    },
    { status: healthy ? 200 : 503 }
  );
}
