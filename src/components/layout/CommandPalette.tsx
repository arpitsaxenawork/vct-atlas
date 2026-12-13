'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Trophy, Users, User, Swords, Globe2, X } from 'lucide-react';
import { vctService } from '@/services/vctService';
import { TERRITORY_SUBREGIONS } from '@/lib/formatters';
import { Territory } from '@/types/vct';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface PaletteItem {
  key: string;
  category: 'Tournament' | 'Sub-Region' | 'Team' | 'Player' | 'Match';
  title: string;
  subtitle: string;
  badge: string;
  href: string;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const router = useRouter();

  const items: PaletteItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const res = vctService.searchAll(query);
    const list: PaletteItem[] = [];

    for (const t of res.tournaments) {
      list.push({
        key: `tourney-${t.id}`,
        category: 'Tournament',
        title: t.name,
        subtitle: `${t.tier} · ${t.subRegion}`,
        badge: t.territory,
        href: `/tournaments/${t.slug}`,
      });
    }

    // Sub-regions matching query
    (Object.entries(TERRITORY_SUBREGIONS) as [Territory, string[]][]).forEach(
      ([territory, subs]) => {
        subs.forEach((sr) => {
          if (!q || sr.toLowerCase().includes(q) || territory.toLowerCase().includes(q)) {
            if (list.filter((i) => i.category === 'Sub-Region').length < 4) {
              list.push({
                key: `sub-${sr}`,
                category: 'Sub-Region',
                title: sr,
                subtitle: `${territory} Territory`,
                badge: 'Sub-Region',
                href: `/tournaments?subRegion=${encodeURIComponent(sr)}`,
              });
            }
          }
        });
      }
    );

    for (const team of res.teams) {
      list.push({
        key: `team-${team.id}`,
        category: 'Team',
        title: team.name,
        subtitle: `${team.territory} · ${team.subRegion}`,
        badge: team.tag,
        href: `/teams/${team.slug}`,
      });
    }

    for (const p of res.players) {
      const team = vctService.getTeamById(p.currentTeamId);
      list.push({
        key: `player-${p.id}`,
        category: 'Player',
        title: p.ign,
        subtitle: `${p.realName} · ${p.roles.join(', ')}`,
        badge: team?.tag ?? p.countryCode,
        href: `/players/${p.slug}`,
      });
    }

    for (const m of res.matches) {
      const teamA = vctService.getTeamById(m.teamAId);
      const teamB = vctService.getTeamById(m.teamBId);
      const tourney = vctService.getTournamentById(m.tournamentId);
      list.push({
        key: `match-${m.id}`,
        category: 'Match',
        title: `${teamA?.tag ?? 'TBD'} vs ${teamB?.tag ?? 'TBD'}`,
        subtitle: `${tourney?.shortName ?? ''} · ${m.roundLabel}`,
        badge: m.status.toUpperCase(),
        href: `/matches/${m.id}`,
      });
    }

    return list;
  }, [query]);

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

  const navigate = (href: string) => {
    onClose();
    setQuery('');
    router.push(href);
  };

  const categoryIcon = (cat: PaletteItem['category']) => {
    switch (cat) {
      case 'Tournament':
        return <Trophy className="w-3.5 h-3.5 text-amber-400" />;
      case 'Sub-Region':
        return <Globe2 className="w-3.5 h-3.5 text-sky-400" />;
      case 'Team':
        return <Users className="w-3.5 h-3.5 text-emerald-400" />;
      case 'Player':
        return <User className="w-3.5 h-3.5 text-purple-400" />;
      case 'Match':
        return <Swords className="w-3.5 h-3.5 text-[#FF4655]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/75 backdrop-blur-sm px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-[#121620] border border-[#262E40] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#232938]">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search tournaments, sub-regions, teams, players, or matches..."
            className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-[#1C2230] text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No results found for &ldquo;{query}&rdquo;
            </div>
          ) : (
            items.map((item, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <button
                  key={item.key}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => navigate(item.href)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1C2436] border border-[#2E3A54]'
                      : 'hover:bg-[#171D2B] border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-7 h-7 rounded-md bg-[#0E121A] border border-[#232938] flex items-center justify-center shrink-0">
                      {categoryIcon(item.category)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-100 truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-400 truncate">{item.subtitle}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0E121A] border border-[#232938] text-slate-400">
                      {item.category}
                    </span>
                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-[#161C29] text-slate-200 border border-[#2A3347]">
                      {item.badge}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-[#232938] bg-[#0E121A] flex items-center justify-between text-[11px] text-slate-500">
          <span>↑↓ Navigate · Enter to open</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </div>
  );
}
