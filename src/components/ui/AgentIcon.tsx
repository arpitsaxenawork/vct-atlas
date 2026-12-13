'use client';

import React, { useState } from 'react';
import { getAgentMeta } from '@/lib/agents';

interface AgentIconProps {
  name: string;
  size?: 'sm' | 'md';
  showName?: boolean;
  subtitle?: string;
}

export function AgentIcon({ name, size = 'sm', showName = false, subtitle }: AgentIconProps) {
  const [err, setErr] = useState(false);
  const meta = getAgentMeta(name);

  const dim = size === 'md' ? 'w-6 h-6' : 'w-5 h-5';
  const titleText = subtitle ? `${meta.name} (${meta.role}) · ${subtitle}` : `${meta.name} (${meta.role})`;

  return (
    <span className="inline-flex items-center gap-1.5" title={titleText}>
      <span
        className={`${dim} rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] overflow-hidden flex items-center justify-center shrink-0`}
      >
        {meta.iconUrl && !err ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={meta.iconUrl}
            alt={meta.name}
            onError={() => setErr(true)}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <span className="text-[9px] font-mono font-bold text-[var(--text-secondary)]">
            {meta.name.slice(0, 2).toUpperCase()}
          </span>
        )}
      </span>
      {showName && (
        <span className="text-xs font-medium text-[var(--text-primary)]">{meta.name}</span>
      )}
    </span>
  );
}
