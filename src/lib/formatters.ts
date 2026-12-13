import { CompetitiveTier, Territory, TournamentStatus } from '@/types/vct';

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
  tz: SupportedTimezone,
  options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }
): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  const timeZone = resolveIanaTimezone(tz);
  try {
    return new Intl.DateTimeFormat('en-US', {
      ...options,
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export function formatDateRange(startIso: string, endIso: string, tz: SupportedTimezone): string {
  const start = formatDateInTz(startIso, tz, { month: 'short', day: 'numeric' });
  const end = formatDateInTz(endIso, tz, { month: 'short', day: 'numeric', year: 'numeric' });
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
    badge: 'bg-orange-500/10 text-orange-400 border-orange-500/30',
    dot: 'bg-orange-400',
    border: 'border-orange-500/40',
    hex: '#FB923C',
  },
  EMEA: {
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    dot: 'bg-emerald-400',
    border: 'border-emerald-500/40',
    hex: '#34D399',
  },
  Pacific: {
    badge: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
    dot: 'bg-sky-400',
    border: 'border-sky-500/40',
    hex: '#38BDF8',
  },
  China: {
    badge: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
    dot: 'bg-rose-400',
    border: 'border-rose-500/40',
    hex: '#FB7185',
  },
  Global: {
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
    border: 'border-amber-500/40',
    hex: '#FBBF24',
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
  'Open Qualifiers': 'bg-slate-800/80 text-slate-300 border-slate-700',
  'VCT Open Play-Ins': 'bg-cyan-950/70 text-cyan-300 border-cyan-800/60',
  'VCT Open Playoffs': 'bg-indigo-950/70 text-indigo-300 border-indigo-800/60',
  'Last Chance Qualifiers': 'bg-purple-950/70 text-purple-300 border-purple-800/60',
  'Kickoff & Territory Cups': 'bg-blue-950/70 text-blue-300 border-blue-700/60',
  Masters: 'bg-amber-950/70 text-amber-300 border-amber-600/50',
  Champions: 'bg-[#FF4655]/15 text-[#FF4655] border-[#FF4655]/40',
};

export const STATUS_STYLES: Record<TournamentStatus, { label: string; className: string }> = {
  live: {
    label: 'LIVE',
    className: 'bg-[#FF4655]/15 text-[#FF4655] border-[#FF4655]/40',
  },
  upcoming: {
    label: 'UPCOMING',
    className: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30',
  },
  completed: {
    label: 'COMPLETED',
    className: 'bg-slate-800/80 text-slate-400 border-slate-700/80',
  },
};

export const TERRITORY_SUBREGIONS: Record<Territory, string[]> = {
  Americas: ['North America', 'Brazil', 'LATAM North', 'LATAM South'],
  EMEA: ['Europe', 'Türkiye', 'MENA'],
  Pacific: ['South Korea', 'Japan', 'Southeast Asia', 'South Asia', 'Oceania'],
  China: ['China National', 'China Regional'],
  Global: ['International', 'Game Changers', 'Premier', 'Collegiate', 'Off-Season'],
};
