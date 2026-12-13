'use client';

import React, { useState } from 'react';
import {
  Download,
  GitFork,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Upload,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { vctService } from '@/services/vctService';
import { SyncLogRow } from '@/lib/data';
import { Tournament, TournamentLink, TournamentLinkType } from '@/types/vct';

interface HealthReport {
  status: 'ok' | 'degraded';
  supabase: 'connected' | 'fallback' | 'error';
  env: Record<string, boolean>;
  externalApis: {
    pandascore: 'reachable' | 'unreachable' | 'unconfigured';
    vlr: 'reachable' | 'unreachable' | 'unconfigured';
  };
  lastSyncTimestamp: string | null;
}

interface AdminSyncClientProps {
  initialTournaments: Tournament[];
  initialLinks: TournamentLink[];
  initialLogs: SyncLogRow[];
  supabaseConfigured: boolean;
}

export function AdminSyncClient({
  initialTournaments,
  initialLinks,
  initialLogs,
  supabaseConfigured,
}: AdminSyncClientProps) {
  const [secret, setSecret] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [syncingMode, setSyncingMode] = useState<'live' | 'full' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [tournaments, setTournaments] = useState<Tournament[]>(initialTournaments);
  const [links, setLinks] = useState<TournamentLink[]>(initialLinks);
  const [logs, setLogs] = useState<SyncLogRow[]>(initialLogs);
  const [health, setHealth] = useState<HealthReport | null>(null);

  // DAG Link Form
  const [fromId, setFromId] = useState(initialTournaments[0]?.id ?? '');
  const [toId, setToId] = useState(initialTournaments[1]?.id ?? '');
  const [linkType, setLinkType] = useState<TournamentLinkType>('advance');
  const [slots, setSlots] = useState(2);
  const [linkLabel, setLinkLabel] = useState('Top 2 advance');

  // Qualification Source Form
  const [qualTourneyId, setQualTourneyId] = useState(initialTournaments[0]?.id ?? '');
  const [qualTeamId, setQualTeamId] = useState(vctService.getTeams()[0]?.id ?? '');
  const [qualSource, setQualSource] = useState('Open Qualifier #1');
  const [qualSourceTourneyId, setQualSourceTourneyId] = useState('');

  // Bulk JSON
  const [bulkJson, setBulkJson] = useState('');

  const teams = vctService.getTeams();

  const authHeaders = (): Record<string, string> =>
    secret.trim() ? { Authorization: `Bearer ${secret.trim()}` } : {};

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    try {
      const res = await fetch('/api/admin/dag', { headers: authHeaders() });
      if (res.status === 401) {
        setErrorMessage('Invalid CRON_SECRET.');
        return;
      }
      const data = await res.json();
      if (data.tournaments) setTournaments(data.tournaments);
      if (data.links) setLinks(data.links);
      if (data.logs) setLogs(data.logs);
      try {
        const healthRes = await fetch('/api/health');
        if (healthRes.ok) {
          setHealth((await healthRes.json()) as HealthReport);
        }
      } catch {
        // Ignore health fetch error
      }
      setUnlocked(true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to authenticate');
    }
  };

  const triggerSync = async (mode: 'live' | 'full') => {
    setSyncingMode(mode);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/sync?mode=${mode}`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Sync failed');
      } else {
        setStatusMessage(
          `${mode.toUpperCase()} sync finished: ${data.recordsUpdated} records processed (Supabase: ${
            data.supabaseConfigured ? 'connected' : 'local fallback'
          }).`
        );
        const refresh = await fetch('/api/admin/dag', { headers: authHeaders() });
        if (refresh.ok) {
          const refreshed = await refresh.json();
          if (refreshed.logs) setLogs(refreshed.logs);
        }
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Sync request error');
    } finally {
      setSyncingMode(null);
    }
  };

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);
    const res = await fetch('/api/admin/dag', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({
        action: 'create_link',
        fromTournamentId: fromId,
        toTournamentId: toId,
        type: linkType,
        slots,
        label: linkLabel,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMessage(data.error || 'Failed to create DAG link');
      return;
    }
    setLinks((prev) => [
      ...prev,
      {
        id: `lnk-${Date.now()}`,
        fromTournamentId: fromId,
        toTournamentId: toId,
        type: linkType,
        slotsCount: slots,
        label: linkLabel,
      },
    ]);
    setStatusMessage(
      data.persisted
        ? 'DAG link saved to Supabase.'
        : 'DAG link preview added (configure Supabase env vars to persist).'
    );
  };

  const handleAssignQualification = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);
    const res = await fetch('/api/admin/dag', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({
        action: 'assign_qualification_source',
        tournamentId: qualTourneyId,
        teamId: qualTeamId,
        qualificationSource: qualSource,
        sourceTournamentId: qualSourceTourneyId || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMessage(data.error || 'Failed to assign qualification source');
      return;
    }
    setStatusMessage(
      data.persisted
        ? 'Qualification source saved to Supabase.'
        : 'Qualification source validated (configure Supabase env vars to persist).'
    );
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(tournaments, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vct-atlas-tournaments.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async () => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const parsed = JSON.parse(bulkJson) as Tournament[];
      if (!Array.isArray(parsed)) {
        setErrorMessage('JSON must be an array of Tournament objects.');
        return;
      }
      const res = await fetch('/api/admin/dag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ action: 'import_tournaments', tournaments: parsed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Import failed');
        return;
      }
      setStatusMessage(`Imported ${data.imported} tournaments.`);
      setBulkJson('');
    } catch {
      setErrorMessage('Invalid JSON syntax.');
    }
  };

  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto mt-12 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-5 h-5 text-[#FF4655]" />
          <h1 className="text-lg font-bold text-[var(--text-primary)]">Admin Sync &amp; DAG Editor</h1>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Enter your <code className="text-[var(--text-primary)]">CRON_SECRET</code> to unlock manual sync controls, DAG edge editing, and bulk import/export. (In local dev without CRON_SECRET set, click Unlock directly.)
        </p>
        {errorMessage && (
          <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
            {errorMessage}
          </div>
        )}
        <form onSubmit={handleUnlock} className="space-y-3">
          <input
            type="password"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="CRON_SECRET..."
            className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#FF4655]"
          />
          <button
            type="submit"
            className="w-full py-2 rounded-lg bg-[#FF4655] hover:bg-[#E63948] text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            Unlock Admin Panel
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#FF4655] mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Internal Operations
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            Live Sync &amp; Qualification DAG Editor
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Supabase status:{' '}
            <span className={supabaseConfigured ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
              {supabaseConfigured ? 'Connected' : 'Local Seed Fallback (set NEXT_PUBLIC_SUPABASE_URL)'}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={syncingMode !== null}
            onClick={() => triggerSync('live')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-sky-500/50 text-xs font-semibold text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-sky-400 ${syncingMode === 'live' ? 'animate-spin' : ''}`} />
            Trigger Live Sync
          </button>
          <button
            type="button"
            disabled={syncingMode !== null}
            onClick={() => triggerSync('full')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FF4655] hover:bg-[#E63948] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingMode === 'full' ? 'animate-spin' : ''}`} />
            Trigger Full Sync
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="flex items-center gap-2 rounded-lg bg-rose-500/10 border border-rose-500/30 px-4 py-2.5 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {errorMessage}
        </div>
      )}

      {/* Pre-Flight Health Status */}
      {health && (
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono uppercase text-[10px] text-[var(--text-secondary)] font-semibold">
              Pre-Flight Health
            </span>
            <span
              className={`px-2 py-0.5 rounded border font-mono text-[10px] ${
                health.supabase === 'connected'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : health.supabase === 'fallback'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
              }`}
            >
              DB: {health.supabase}
            </span>
            <span className="px-2 py-0.5 rounded border bg-[var(--bg-elevated)] border-[var(--border-hairline)] font-mono text-[10px] text-[var(--text-primary)]">
              PandaScore: {health.externalApis.pandascore}
            </span>
            <span className="px-2 py-0.5 rounded border bg-[var(--bg-elevated)] border-[var(--border-hairline)] font-mono text-[10px] text-[var(--text-primary)]">
              VLR API: {health.externalApis.vlr}
            </span>
            <span className="px-2 py-0.5 rounded border bg-[var(--bg-elevated)] border-[var(--border-hairline)] font-mono text-[10px] text-[var(--text-primary)]">
              Env Keys: {Object.values(health.env).filter(Boolean).length}/
              {Object.keys(health.env).length}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[var(--text-secondary)]">
            Last Sync: {health.lastSyncTimestamp ?? 'Never'}
          </span>
        </div>
      )}

      {/* DAG Edge Editor & Qualification Source */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={handleCreateLink}
          className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <GitFork className="w-4 h-4 text-[#FF4655]" />
            Link Two Tournaments (DAG Edge)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">From Tournament</label>
              <select
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2.5 py-2 text-[var(--text-primary)]"
              >
                {tournaments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.shortName} ({t.territory})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">To Tournament</label>
              <select
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2.5 py-2 text-[var(--text-primary)]"
              >
                {tournaments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.shortName} ({t.territory})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">Link Type</label>
              <select
                value={linkType}
                onChange={(e) => setLinkType(e.target.value as TournamentLinkType)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2.5 py-2 text-[var(--text-primary)]"
              >
                <option value="advance">Advance</option>
                <option value="drop">Drop / LCQ</option>
                <option value="points">Points</option>
                <option value="invite">Invite</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">Slots</label>
              <input
                type="number"
                min={1}
                value={slots}
                onChange={(e) => setSlots(Number(e.target.value))}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2.5 py-2 text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">Label</label>
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2.5 py-2 text-[var(--text-primary)]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-300 hover:bg-sky-500/30 text-xs font-semibold cursor-pointer"
          >
            Save DAG Link ({links.length} total)
          </button>
        </form>

        {/* Assign Qualification Source Badge */}
        <form
          onSubmit={handleAssignQualification}
          className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3"
        >
          <div className="text-sm font-semibold text-[var(--text-primary)]">
            Assign Team Qualification Source Badge
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">Tournament</label>
              <select
                value={qualTourneyId}
                onChange={(e) => setQualTourneyId(e.target.value)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2.5 py-2 text-[var(--text-primary)]"
              >
                {tournaments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">Team</label>
              <select
                value={qualTeamId}
                onChange={(e) => setQualTeamId(e.target.value)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2.5 py-2 text-[var(--text-primary)]"
              >
                {teams.map((tm) => (
                  <option key={tm.id} value={tm.id}>
                    {tm.name} ({tm.tag})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">Qualification Badge</label>
              <input
                type="text"
                value={qualSource}
                onChange={(e) => setQualSource(e.target.value)}
                placeholder="e.g., SA Open Qualifier #1"
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2.5 py-2 text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">Feeder Event (Optional)</label>
              <select
                value={qualSourceTourneyId}
                onChange={(e) => setQualSourceTourneyId(e.target.value)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2.5 py-2 text-[var(--text-primary)]"
              >
                <option value="">None (Partner / Direct)</option>
                {tournaments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.shortName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 text-xs font-semibold cursor-pointer"
          >
            Assign Qualification Badge
          </button>
        </form>
      </div>

      {/* Bulk JSON Import/Export + Sync Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Bulk Tournament JSON</h2>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-xs text-[var(--text-primary)] hover:border-slate-500 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON
            </button>
          </div>
          <textarea
            rows={5}
            value={bulkJson}
            onChange={(e) => setBulkJson(e.target.value)}
            placeholder="Paste Tournament[] JSON array to bulk import..."
            className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-3 text-xs font-mono text-[var(--text-primary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleImportJson}
            disabled={!bulkJson.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Import JSON
          </button>
        </div>

        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Recent Sync Logs</h2>
          {logs.length === 0 ? (
            <div className="text-xs text-[var(--text-secondary)] py-6 text-center">
              No sync_logs recorded yet. Trigger a Live or Full sync above.
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 py-2 text-xs flex items-center justify-between"
                >
                  <div>
                    <div className="font-mono font-semibold text-[var(--text-primary)]">
                      {log.mode.toUpperCase()} · {log.source}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{log.started_at}</div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-emerald-400">{log.records_updated} rows</div>
                    <div className="text-[10px] uppercase text-[var(--text-secondary)]">{log.status}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
