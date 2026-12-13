'use client';

import React, { useState } from 'react';
import { Team } from '@/types/vct';

interface TeamLogoProps {
  team?: Team;
  fallbackLabel?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function TeamLogo({ team, fallbackLabel = 'TBD', size = 'md' }: TeamLogoProps) {
  const [imgError, setImgError] = useState(false);

  const sizeClasses =
    size === 'sm'
      ? 'w-5 h-5 text-[9px]'
      : size === 'lg'
      ? 'w-11 h-11 text-xs'
      : size === 'xl'
      ? 'w-14 h-14 text-sm'
      : 'w-7 h-7 text-[10px]';

  if (team?.logoUrl && !imgError) {
    return (
      <div
        className={`${sizeClasses} rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center overflow-hidden shrink-0 p-0.5`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={team.logoUrl}
          alt={team.name}
          onError={() => setImgError(true)}
          className="w-full h-full object-contain transition-transform duration-150 group-hover:scale-105"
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
