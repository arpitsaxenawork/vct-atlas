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
  placeholder = '•••',
  className = '',
}: SpoilerMaskProps) {
  const spoilerFreeMode = useAtlasStore((s) => s.spoilerFreeMode);
  const revealed = useAtlasStore((s) => !!s.revealedSpoilers[spoilerKey]);
  const revealSpoiler = useAtlasStore((s) => s.revealSpoiler);

  if (!spoilerFreeMode || revealed) {
    return <>{children}</>;
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        revealSpoiler(spoilerKey);
      }}
      title="Spoiler-Free Mode active — click to reveal"
      className={`inline-flex items-center gap-1 rounded bg-[#1B2232] px-2 py-0.5 text-xs font-mono text-slate-400 border border-[#2A3347] hover:border-slate-500 hover:text-slate-200 transition-colors cursor-pointer select-none ${className}`}
    >
      <Eye className="w-3 h-3 text-slate-500" />
      <span className="blur-[2px] hover:blur-none transition-all">{placeholder}</span>
    </button>
  );
}
