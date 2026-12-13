'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SupportedTimezone } from '@/lib/formatters';
import { SubRegion } from '@/types/vct';

interface AtlasState {
  spoilerFreeMode: boolean;
  timezone: SupportedTimezone;
  favoriteTeamIds: string[];
  favoritePlayerIds: string[];
  favoriteSubRegions: SubRegion[];
  pickems: Record<string, Record<string, string>>; // tournamentId -> bracketNodeId -> teamId
  revealedSpoilers: Record<string, boolean>; // session-only click-to-reveal

  toggleSpoilerFreeMode: () => void;
  setTimezone: (tz: SupportedTimezone) => void;
  toggleFavoriteTeam: (teamId: string) => void;
  toggleFavoritePlayer: (playerId: string) => void;
  toggleFavoriteSubRegion: (subRegion: SubRegion) => void;
  setPickemWinner: (tournamentId: string, nodeId: string, teamId: string) => void;
  clearTournamentPickems: (tournamentId: string) => void;
  revealSpoiler: (key: string) => void;
}

export const useAtlasStore = create<AtlasState>()(
  persist(
    (set) => ({
      spoilerFreeMode: false,
      timezone: 'AUTO',
      favoriteTeamIds: ['sen', 'geng', 'fnc', 'ge'],
      favoritePlayerIds: ['zekken', 't3xture', 'alfajer'],
      favoriteSubRegions: ['North America', 'South Asia'],
      pickems: {},
      revealedSpoilers: {},

      toggleSpoilerFreeMode: () =>
        set((s) => ({
          spoilerFreeMode: !s.spoilerFreeMode,
          revealedSpoilers: {},
        })),

      setTimezone: (timezone) => set({ timezone }),

      toggleFavoriteTeam: (teamId) =>
        set((s) => ({
          favoriteTeamIds: s.favoriteTeamIds.includes(teamId)
            ? s.favoriteTeamIds.filter((id) => id !== teamId)
            : [...s.favoriteTeamIds, teamId],
        })),

      toggleFavoritePlayer: (playerId) =>
        set((s) => ({
          favoritePlayerIds: s.favoritePlayerIds.includes(playerId)
            ? s.favoritePlayerIds.filter((id) => id !== playerId)
            : [...s.favoritePlayerIds, playerId],
        })),

      toggleFavoriteSubRegion: (subRegion) =>
        set((s) => ({
          favoriteSubRegions: s.favoriteSubRegions.includes(subRegion)
            ? s.favoriteSubRegions.filter((r) => r !== subRegion)
            : [...s.favoriteSubRegions, subRegion],
        })),

      setPickemWinner: (tournamentId, nodeId, teamId) =>
        set((s) => ({
          pickems: {
            ...s.pickems,
            [tournamentId]: {
              ...(s.pickems[tournamentId] ?? {}),
              [nodeId]: teamId,
            },
          },
        })),

      clearTournamentPickems: (tournamentId) =>
        set((s) => {
          const next = { ...s.pickems };
          delete next[tournamentId];
          return { pickems: next };
        }),

      revealSpoiler: (key) =>
        set((s) => ({
          revealedSpoilers: { ...s.revealedSpoilers, [key]: true },
        })),
    }),
    {
      name: 'vct-atlas-preferences-v1',
      partialize: (state) => ({
        spoilerFreeMode: state.spoilerFreeMode,
        timezone: state.timezone,
        favoriteTeamIds: state.favoriteTeamIds,
        favoritePlayerIds: state.favoritePlayerIds,
        favoriteSubRegions: state.favoriteSubRegions,
        pickems: state.pickems,
      }),
    }
  )
);
