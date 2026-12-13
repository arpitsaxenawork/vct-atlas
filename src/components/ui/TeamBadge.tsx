import { Team } from '@/types/vct';

interface TeamBadgeProps {
  team?: Team;
  fallbackLabel?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function TeamBadge({ team, fallbackLabel = 'TBD', size = 'md' }: TeamBadgeProps) {
  const sizeClasses =
    size === 'sm'
      ? 'w-5 h-5 text-[9px]'
      : size === 'lg'
      ? 'w-10 h-10 text-xs'
      : 'w-6 h-6 text-[10px]';

  if (team?.logoUrl) {
    return (
      <div
        className={`${sizeClasses} rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center overflow-hidden shrink-0 p-0.5`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={team.logoUrl}
          alt={team.name}
          className="w-full h-full object-contain"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center font-mono font-bold text-[var(--text-secondary)] shrink-0`}
    >
      {(team?.tag ?? fallbackLabel).slice(0, 3).toUpperCase()}
    </div>
  );
}
