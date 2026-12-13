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
      ? 'w-11 h-11 text-sm'
      : 'w-7 h-7 text-[10px]';

  if (!team) {
    return (
      <div
        className={`${sizeClasses} rounded bg-[#1A202E] border border-[#2B3347] flex items-center justify-center font-mono font-bold text-slate-500 shrink-0`}
      >
        {fallbackLabel.slice(0, 3).toUpperCase()}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} rounded flex items-center justify-center font-mono font-extrabold tracking-tight shrink-0 border`}
      style={{
        backgroundColor: `${team.color}1F`,
        borderColor: `${team.color}55`,
        color: team.color,
      }}
    >
      {team.tag.slice(0, 4)}
    </div>
  );
}
