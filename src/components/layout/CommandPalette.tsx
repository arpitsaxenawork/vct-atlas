'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Trophy, Users, User, Swords, X } from 'lucide-react';
import { LiveEcosystemPayload } from '@/lib/data/liveVlr';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface PaletteItem {
  key: string;
  category: 'Event' | 'Team' | 'Player' | 'Match';
  title: string;
  subtitle: string;
  badge: string;
  href: string;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [liveData, setLiveData] = useState<LiveEcosystemPayload | null>(null);
  const [fetchError, setFetchError] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!open || liveData) return;
    let cancelled = false;
    fetch('/api/live')
      .then((r) => r.json())
      .then((d: LiveEcosystemPayload) => {
        if (!cancelled) setLiveData(d);
      })
      .catch(() => {
        if (!cancelled) setFetchError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, liveData]);

  const loading = open && !liveData && !fetchError;

  const items: PaletteItem[] = useMemo(() => {
    if (!liveData) return [];
    const q = query.trim().toLowerCase();
    const list: PaletteItem[] = [];

    const matchT = liveData.tournaments
      .filter((t) => !q || t.name.toLowerCase().includes(q) || t.subRegion.toLowerCase().includes(q))
      .slice(0, 5);
    for (const t of matchT) {
      list.push({
        key: `t-${t.id}`,
        category: 'Event',
        title: t.name,
        subtitle: `${t.tier} · ${t.subRegion}`,
        badge: t.territory,
        href: `/tournaments/${t.slug}`,
      });
    }

    const matchTeams = liveData.teams
      .filter((tm) => !q || tm.name.toLowerCase().includes(q) || tm.subRegion.toLowerCase().includes(q))
      .slice(0, 5);
    for (const tm of matchTeams) {
      list.push({
        key: `tm-${tm.id}`,
        category: 'Team',
        title: tm.name,
        subtitle: `${tm.territory} · Rank #${tm.territoryRank}`,
        badge: tm.tag,
        href: `/teams/${tm.slug}`,
      });
    }

    const matchPlayers = liveData.players
      .filter((p) => !q || p.ign.toLowerCase().includes(q) || p.realName.toLowerCase().includes(q))
      .slice(0, 5);
    for (const p of matchPlayers) {
      list.push({
        key: `p-${p.id}`,
        category: 'Player',
        title: p.ign,
        subtitle: `${p.realName} · ${p.rating.toFixed(2)} R`,
        badge: `${p.acs} ACS`,
        href: `/players/${p.slug}`,
      });
    }

    const teamById = new Map(liveData.teams.map((t) => [t.id, t]));
    const matchMatches = liveData.matches
      .filter((m) => {
        if (!q) return true;
        const a = teamById.get(m.teamAId)?.name.toLowerCase() ?? '';
        const b = teamById.get(m.teamBId)?.name.toLowerCase() ?? '';
        return a.includes(q) || b.includes(q);
      })
      .slice(0, 4);
    for (const m of matchMatches) {
      const a = teamById.get(m.teamAId)?.name ?? m.teamAId;
      const b = teamById.get(m.teamBId)?.name ?? m.teamBId;
      list.push({
        key: `m-${m.id}`,
        category: 'Match',
        title: `${a} vs ${b}`,
        subtitle: m.roundLabel,
        badge: m.status.toUpperCase(),
        href: `/matches/${m.id}`,
      });
    }

    return list;
  }, [liveData, query]);

  const safeIndex = activeIndex < items.length ? activeIndex : 0;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length > 0 ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          items.length > 0 ? (prev - 1 + items.length) % items.length : 0
        );
      } else if (e.key === 'Enter' && items[safeIndex]) {
        e.preventDefault();
        const target = items[safeIndex];
        onClose();
        setQuery('');
        router.push(target.href);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, safeIndex, onClose, router]);

  if (!open) return null;

  const iconFor = (cat: PaletteItem['category']) => {
    switch (cat) {
      case 'Event':
        return <Trophy className="w-3.5 h-3.5 text-amber-500" />;
      case 'Team':
        return <Users className="w-3.5 h-3.5 text-sky-500" />;
      case 'Player':
        return <User className="w-3.5 h-3.5 text-emerald-500" />;
      case 'Match':
        return <Swords className="w-3.5 h-3.5 text-[#FF4655]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] bg-black/50 px-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-[var(--border-hairline)]">
          <Search className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search live events, teams, players, matches..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-1.5 space-y-0.5">
          {loading ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
              Loading live VLR index...
            </div>
          ) : items.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
              No matching live results.
            </div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.key}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  onClose();
                  setQuery('');
                  router.push(item.href);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded text-left transition-colors cursor-pointer ${
                  idx === safeIndex
                    ? 'bg-[var(--bg-elevated)] border border-[var(--border-hairline)]'
                    : 'border border-transparent hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {iconFor(item.category)}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-secondary)] shrink-0 ml-2">
                  {item.badge}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
