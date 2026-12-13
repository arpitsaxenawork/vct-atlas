import { Suspense } from 'react';
import { getRoadmapGraph, getSyncLogs } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/supabase';
import { AdminSyncClient } from '@/components/admin/AdminSyncClient';

async function AdminSyncLoader() {
  const [graph, logs] = await Promise.all([getRoadmapGraph(), getSyncLogs()]);
  return (
    <AdminSyncClient
      initialTournaments={graph.tournaments}
      initialLinks={graph.links}
      initialLogs={logs}
      supabaseConfigured={isSupabaseConfigured()}
    />
  );
}

export default function AdminSyncPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-slate-500">
          Loading Admin Sync &amp; DAG Editor...
        </div>
      }
    >
      <AdminSyncLoader />
    </Suspense>
  );
}
