export interface FetchRetryOptions {
  headers?: Record<string, string>;
  retries?: number;
  timeoutMs?: number;
}

export async function fetchJsonWithRetry<T>(
  url: string,
  options: FetchRetryOptions = {}
): Promise<T> {
  const { headers = {}, retries = 2, timeoutMs = 10000 } = options;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, {
        headers,
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timer);

      if (res.status === 429 && attempt < retries) {
        const retryAfter = Number(res.headers.get('retry-after') ?? '2');
        await new Promise((r) => setTimeout(r, Math.min(retryAfter, 10) * 1000));
        continue;
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} from ${url}`);
      }

      return (await res.json()) as T;
    } catch (err) {
      clearTimeout(timer);
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
      }
    }
  }

  throw lastError ?? new Error(`Failed to fetch ${url}`);
}
