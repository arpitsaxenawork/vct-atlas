import { useSyncExternalStore } from 'react';
import { CompetitiveTier, Territory, TournamentStatus } from '@/types/vct';

export function useIsClient(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

export type SupportedTimezone = 'AUTO' | 'IST' | 'CET' | 'EST' | 'KST' | 'UTC';

export const TIMEZONE_OPTIONS: { value: SupportedTimezone; label: string; iana?: string }[] = [
  { value: 'AUTO', label: 'Local (Auto)' },
  { value: 'IST', label: 'IST (UTC+5:30)', iana: 'Asia/Kolkata' },
  { value: 'CET', label: 'CET (UTC+1)', iana: 'Europe/Berlin' },
  { value: 'EST', label: 'EST (UTC-5)', iana: 'America/New_York' },
  { value: 'KST', label: 'KST (UTC+9)', iana: 'Asia/Seoul' },
  { value: 'UTC', label: 'UTC', iana: 'UTC' },
];

export function resolveIanaTimezone(tz: SupportedTimezone): string | undefined {
  const found = TIMEZONE_OPTIONS.find((t) => t.value === tz);
  return found?.iana;
}

export function formatDateInTz(
  isoDate: string,
  tz: SupportedTimezone = 'AUTO',
  options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  },
  isClient = false
): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  // Use UTC during SSR + initial hydration pass, then switch to browser local timezone
  const timeZone = !isClient
    ? 'UTC'
    : tz === 'AUTO'
    ? undefined
    : resolveIanaTimezone(tz);
  try {
    return new Intl.DateTimeFormat('en-US', {
      ...options,
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export function formatDateRange(
  startIso: string,
  endIso: string,
  tz: SupportedTimezone = 'AUTO',
  isClient = false
): string {
  const start = formatDateInTz(startIso, tz, { month: 'short', day: 'numeric' }, isClient);
  const end = formatDateInTz(endIso, tz, { month: 'short', day: 'numeric', year: 'numeric' }, isClient);
  return `${start} – ${end}`;
}

export function formatUsd(amount: number): string {
  if (amount <= 0) return 'TBD';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const TERRITORY_COLORS: Record<
  Territory,
  { badge: string; dot: string; border: string; hex: string }
> = {
  Americas: {
    badge: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/30',
    dot: 'bg-orange-500',
    border: 'border-orange-300 dark:border-orange-500/40',
    hex: '#EA580C',
  },
  EMEA: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30',
    dot: 'bg-emerald-500',
    border: 'border-emerald-300 dark:border-emerald-500/40',
    hex: '#059669',
  },
  Pacific: {
    badge: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/30',
    dot: 'bg-sky-500',
    border: 'border-sky-300 dark:border-sky-500/40',
    hex: '#0284C7',
  },
  China: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/30',
    dot: 'bg-rose-500',
    border: 'border-rose-300 dark:border-rose-500/40',
    hex: '#E11D48',
  },
  Global: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30',
    dot: 'bg-amber-500',
    border: 'border-amber-300 dark:border-amber-500/40',
    hex: '#D97706',
  },
};

export const TIER_ORDER: CompetitiveTier[] = [
  'Open Qualifiers',
  'VCT Open Play-Ins',
  'VCT Open Playoffs',
  'Last Chance Qualifiers',
  'Kickoff & Territory Cups',
  'Masters',
  'Champions',
];

export const TIER_STYLES: Record<CompetitiveTier, string> = {
  'Open Qualifiers': 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
  'VCT Open Play-Ins': 'bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/60',
  'VCT Open Playoffs': 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
  'Last Chance Qualifiers': 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/60',
  'Kickoff & Territory Cups': 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-700/60',
  Masters: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-600/50',
  Champions: 'bg-[#FF4655]/10 text-[#D92D3B] dark:text-[#FF4655] border-[#FF4655]/30',
};

export const STATUS_STYLES: Record<TournamentStatus, { label: string; className: string }> = {
  live: {
    label: 'LIVE',
    className: 'bg-[#FF4655]/10 text-[#D92D3B] dark:text-[#FF4655] border-[#FF4655]/35',
  },
  upcoming: {
    label: 'UPCOMING',
    className: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
  },
  completed: {
    label: 'FINAL',
    className: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
  },
};

export const TERRITORY_SUBREGIONS: Record<Territory, string[]> = {
  Americas: ['North America', 'Brazil', 'LATAM North', 'LATAM South'],
  EMEA: ['Europe', 'Türkiye', 'MENA'],
  Pacific: ['South Korea', 'Japan', 'Southeast Asia', 'South Asia', 'Oceania'],
  China: ['China National', 'China Regional'],
  Global: ['International', 'Game Changers', 'Premier', 'Collegiate', 'Off-Season'],
};
