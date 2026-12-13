import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: 20,
  md: 26,
  lg: 34,
} as const;

export function BrandLogo({
  size = 'md',
  showWordmark = false,
  className = '',
}: BrandLogoProps) {
  const px = SIZE_MAP[size];

  return (
    <span className={`inline-flex items-center gap-2 shrink-0 ${className}`}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-150 group-hover:scale-105"
      >
        {/* Chamfered tactical obsidian base */}
        <polygon
          points="4,1 31,1 31,28 28,31 1,31 1,4"
          fill="#0F1923"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="1.2"
        />
        {/* Angular Valorant-inspired V chevron */}
        <polygon
          points="7,8 12.2,8 16,18.2 19.8,8 25,8 17.6,25.5 14.4,25.5"
          fill="#FF4655"
        />
        {/* Tactical Atlas compass diamond */}
        <polygon points="16,4.5 18.2,8.5 16,12.5 13.8,8.5" fill="#ECE8E1" />
      </svg>

      {showWordmark && (
        <span className="font-bold tracking-tight text-[var(--text-primary)] text-sm leading-none">
          VCT <span className="text-[#FF4655]">Atlas</span>
        </span>
      )}
    </span>
  );
}
