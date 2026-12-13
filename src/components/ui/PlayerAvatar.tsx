'use client';

import React, { useState } from 'react';
import { User } from 'lucide-react';
import { Player } from '@/types/vct';

interface PlayerAvatarProps {
  player?: Pick<Player, 'ign' | 'avatarUrl'>;
  size?: 'sm' | 'md' | 'lg';
}

export function PlayerAvatar({ player, size = 'md' }: PlayerAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const sizeClasses =
    size === 'sm'
      ? 'w-6 h-6 text-[10px]'
      : size === 'lg'
      ? 'w-16 h-16 text-base'
      : 'w-9 h-9 text-xs';

  if (player?.avatarUrl && !imgError) {
    return (
      <div
        className={`${sizeClasses} rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] overflow-hidden shrink-0`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={player.avatarUrl}
          alt={player.ign}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-top transition-transform duration-150 group-hover:scale-105"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center font-mono font-semibold text-[var(--text-secondary)] shrink-0`}
    >
      {player?.ign ? (
        player.ign.slice(0, 2).toUpperCase()
      ) : (
        <User className="w-3.5 h-3.5" />
      )}
    </div>
  );
}
