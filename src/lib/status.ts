import { Tournament } from '@/types/vct';

export type TournamentRuntimeStatus = 'live_now' | 'ongoing' | 'upcoming' | 'completed';

/**
 * Determines whether a tournament is actively live, ongoing within its
 * active date window, upcoming, or completed.
 */
export function getTournamentRuntimeStatus(
  tournament: Pick<Tournament, 'status' | 'startDate' | 'endDate'>,
  hasActiveMatch = false,
  nowMs?: number
): TournamentRuntimeStatus {
  if (tournament.status === 'live' || hasActiveMatch) {
    return 'live_now';
  }
  if (tournament.status === 'completed') {
    return 'completed';
  }

  const refNow = nowMs ?? Date.parse('2026-12-13T15:00:00Z');
  const start = Date.parse(tournament.startDate);
  const end = Date.parse(tournament.endDate);

  if (!Number.isNaN(start) && !Number.isNaN(end) && refNow >= start && refNow <= end) {
    return 'ongoing';
  }
  if (!Number.isNaN(end) && refNow > end) {
    return 'completed';
  }
  return 'upcoming';
}

export const RUNTIME_STATUS_META: Record<
  TournamentRuntimeStatus,
  { label: string; className: string; pulse?: boolean }
> = {
  live_now: {
    label: 'LIVE NOW',
    className: 'bg-[#FF4655]/15 text-[#D92D3B] dark:text-[#FF4655] border-[#FF4655]/40',
    pulse: true,
  },
  ongoing: {
    label: 'ONGOING EVENT',
    className: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/40',
  },
  upcoming: {
    label: 'UPCOMING',
    className: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
  },
  completed: {
    label: 'COMPLETED',
    className: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
  },
};
