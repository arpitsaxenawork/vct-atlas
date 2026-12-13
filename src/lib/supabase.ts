export interface SupabaseQueryOptions {
  revalidate?: number;
  tags?: string[];
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

function getSupabaseBase(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error('Supabase environment variables are not configured');
  }
  return { url: url.replace(/\/$/, ''), key };
}

export async function supabaseSelect<T>(
  table: string,
  query = 'select=*',
  options: SupabaseQueryOptions = {}
): Promise<T[]> {
  const { url, key } = getSupabaseBase();
  const endpoint = `${url}/rest/v1/${table}?${query}`;
  const res = await fetch(endpoint, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Accept: 'application/json',
    },
    next: {
      revalidate: options.revalidate ?? 60,
      tags: options.tags ?? [table],
    },
  });

  if (!res.ok) {
    throw new Error(`Supabase SELECT ${table} failed: ${res.status}`);
  }

  return (await res.json()) as T[];
}

export async function supabaseUpsert<T extends Record<string, unknown>>(
  table: string,
  rows: T[],
  onConflict = 'id'
): Promise<void> {
  if (rows.length === 0) return;
  const { url, key } = getSupabaseBase();
  const endpoint = `${url}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase UPSERT ${table} failed (${res.status}): ${text}`);
  }
}

export async function supabaseInsert<T extends Record<string, unknown>>(
  table: string,
  rows: T[]
): Promise<T[]> {
  if (rows.length === 0) return [];
  const { url, key } = getSupabaseBase();
  const endpoint = `${url}/rest/v1/${table}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(rows),
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase INSERT ${table} failed (${res.status}): ${text}`);
  }

  return (await res.json()) as T[];
}
