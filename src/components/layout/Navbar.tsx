'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  Award,
  Compass,
  Eye,
  EyeOff,
  GitFork,
  Menu,
  Moon,
  Search,
  Sun,
  Swords,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAtlasStore } from '@/store/useAtlasStore';
import { CommandPalette } from './CommandPalette';

const NAV_LINKS = [
  { href: '/', label: 'Hub', icon: Compass },
  { href: '/matches', label: 'Matches', icon: Swords },
  { href: '/tournaments', label: 'Events', icon: Trophy },
  { href: '/teams', label: 'Teams', icon: Users },
  { href: '/players', label: 'Players', icon: User },
  { href: '/roadmap', label: 'Roadmap', icon: GitFork },
  { href: '/standings', label: 'Standings', icon: Award },
];

export function Navbar() {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { resolvedTheme, setTheme } = useTheme();
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const spoilerFreeMode = useAtlasStore((s) => s.spoilerFreeMode);
  const toggleSpoilerFreeMode = useAtlasStore((s) => s.toggleSpoilerFreeMode);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 h-12 flex items-center justify-between gap-3">
          {/* Brand + Nav */}
          <div className="flex items-center gap-5 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0 group">
              <div className="tactical-chamfer w-6 h-6 bg-[#FF4655] flex items-center justify-center font-mono font-bold text-[11px] text-white transition-transform duration-150 group-hover:scale-105">
                VA
              </div>
              <span className="font-bold tracking-tight text-[var(--text-primary)] text-sm">
                VCT Atlas
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-0.5">
              {NAV_LINKS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#FF4655]' : ''}`} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Controls: Search, Spoiler-Free, Light/Dark */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="flex items-center gap-2 px-2.5 h-8 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden lg:inline-block px-1 py-0.5 text-[10px] font-mono bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleSpoilerFreeMode}
              title="Toggle Spoiler-Free Mode"
              className={`flex items-center gap-1.5 px-2.5 h-8 rounded border text-xs font-medium transition-colors cursor-pointer ${
                spoilerFreeMode
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {spoilerFreeMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {spoilerFreeMode ? 'Spoilers Off' : 'Spoiler-Free'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle Light/Dark Mode"
              title="Switch Light / Dark Mode"
              className="flex items-center justify-center w-8 h-8 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {isClient && resolvedTheme === 'dark' ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((p) => !p)}
              className="md:hidden flex items-center justify-center w-9 h-9 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-primary)]"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 space-y-1">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 min-h-[44px] rounded text-sm font-medium ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#FF4655]' : ''}`} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}
      </header>

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
