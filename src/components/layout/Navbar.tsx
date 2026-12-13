'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  Eye,
  EyeOff,
  GitFork,
  Globe,
  Menu,
  Search,
  Swords,
  Trophy,
  Award,
  X,
} from 'lucide-react';
import { useAtlasStore } from '@/store/useAtlasStore';
import { SupportedTimezone, TIMEZONE_OPTIONS } from '@/lib/formatters';
import { CommandPalette } from './CommandPalette';

const NAV_LINKS = [
  { href: '/', label: 'Hub', icon: Compass },
  { href: '/roadmap', label: 'Roadmap', icon: GitFork },
  { href: '/tournaments', label: 'Tournaments', icon: Trophy },
  { href: '/matches', label: 'Matches', icon: Swords },
  { href: '/standings', label: 'Standings', icon: Award },
];

export function Navbar() {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const detectedTz = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
        return resolved ? resolved.split('/').pop()?.replace(/_/g, ' ') ?? 'Local' : 'Local';
      } catch {
        return 'Local';
      }
    },
    () => 'Local'
  );

  const spoilerFreeMode = useAtlasStore((s) => s.spoilerFreeMode);
  const toggleSpoilerFreeMode = useAtlasStore((s) => s.toggleSpoilerFreeMode);
  const timezone = useAtlasStore((s) => s.timezone);
  const setTimezone = useAtlasStore((s) => s.setTimezone);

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
      <header className="sticky top-0 z-40 border-b border-[#232938] bg-[#0B0E14]/90 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Brand + Nav */}
          <div className="flex items-center gap-5">
            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-7 h-7 rounded-md bg-[#FF4655] flex items-center justify-center font-mono font-black text-xs text-white shadow-[0_0_15px_rgba(255,70,85,0.35)]">
                VA
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-bold tracking-tight text-slate-100 text-sm sm:text-base">
                  VCT Atlas
                </span>
                <span className="hidden lg:inline-block text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#161B26] text-slate-400 border border-[#232938]">
                  2027 Circuit
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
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
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#171D2B] text-slate-100 border border-[#2A3347]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-[#131823]'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#FF4655]' : ''}`} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Utilities */}
          <div className="flex items-center gap-2">
            {/* Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#121620] border border-[#232938] hover:border-[#333D54] text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search...</span>
              <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-[#0B0E14] border border-[#232938] rounded text-slate-500">
                Ctrl K
              </kbd>
            </button>

            {/* Spoiler-Free Toggle */}
            <button
              type="button"
              onClick={toggleSpoilerFreeMode}
              title="Toggle Spoiler-Free Mode"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                spoilerFreeMode
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-[#121620] border-[#232938] text-slate-400 hover:text-slate-200'
              }`}
            >
              {spoilerFreeMode ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {spoilerFreeMode ? 'Spoilers Hidden' : 'Spoiler-Free'}
              </span>
            </button>

            {/* Timezone Switcher */}
            <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg bg-[#121620] border border-[#232938]">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value as SupportedTimezone)}
                aria-label="Timezone"
                title={`Active timezone: ${timezone === 'AUTO' ? detectedTz : timezone}`}
                className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
              >
                {TIMEZONE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#121620] text-slate-100">
                    {opt.value === 'AUTO' ? `Auto (${detectedTz})` : opt.value}
                  </option>
                ))}
              </select>
            </div>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((p) => !p)}
              className="md:hidden p-1.5 rounded-lg bg-[#121620] border border-[#232938] text-slate-300"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[#232938] bg-[#0F131C] px-4 py-3 space-y-2">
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
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium ${
                    active
                      ? 'bg-[#171D2B] text-slate-100 border border-[#2A3347]'
                      : 'text-slate-400'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#FF4655]' : ''}`} />
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-2 border-t border-[#232938] flex items-center justify-between text-xs text-slate-400">
              <span>Timezone</span>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value as SupportedTimezone)}
                className="bg-[#121620] border border-[#232938] rounded px-2 py-1 text-slate-200"
              >
                {TIMEZONE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value === 'AUTO' ? `Local (${detectedTz})` : opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </header>

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
