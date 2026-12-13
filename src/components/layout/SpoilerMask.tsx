'use client';

import React from 'react';
import { Eye } from 'lucide-react';
import { useAtlasStore } from '@/store/useAtlasStore';

interface SpoilerMaskProps {
  spoilerKey: string;
  children: React.ReactNode;
  placeholder?: string;
  className?: string;
}

export function SpoilerMask({
  spoilerKey,
  children,
  placeholder = '••',
  className = '',
}: SpoilerMaskProps) {
  const spoilerFreeMode = useAtlasStore((s) => s.spoilerFreeMode);
  const revealed = useAtlasStore((s) => !!s.revealedSpoilers[spoilerKey]);
  const revealSpoiler = useAtlasStore((s) => s.revealSpoiler);

  if (!spoilerFreeMode || revealed) {
    return <span className="transition-opacity duration-200">{children}</span>;
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        revealSpoiler(spoilerKey);
      }}
      title="Spoiler-Free Mode — click to reveal"
      className={`inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-xs font-mono tabular-nums text-[var(--text-secondary)] border border-[var(--border-hairline)] hover:text-[var(--text-primary)] cursor-pointer select-none transition-all duration-150 ${className}`}
    >
      <Eye className="w-3 h-3" />
      <span className="blur-[3px] hover:blur-[1px] transition-all duration-150">{placeholder}</span>
    </button>
  );
}
