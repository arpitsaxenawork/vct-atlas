import { classifyTournamentMeta } from '@/lib/connectors/normalizer';
import { fetchVlrEventsBatch } from '@/lib/connectors/vlrEvents';
import { getAgentMeta } from '@/lib/agents';
import { toSlug } from '@/lib/slug';
import { normalizeVlrImageUrl, resolveCanonicalTeam, resolveTeamTag } from '@/lib/teams';
import {
  Match,
  Player,
  SubRegion,
  Team,
  Territory,
  Tournament,
  TournamentStatus,
} from '@/types/vct';

const VLR_BASE = (process.env.VLR_API_BASE_URL || 'https://vlrggapi.vercel.app').replace(
  /\/$/,
  ''
);

interface VlrLiveOrUpcomingSegment {
  team1: string;
  team2: string;
  score1?: string;
  score2?: string;
  flag1?: string;
  flag2?: string;
  time_until_match?: string;
  unix_timestamp?: string;
  match_event: string;
  match_series: string;
  match_page?: string;
}

interface VlrResultSegment {
  team1: string;
  team2: string;
  score1?: string;
  score2?: string;
  flag1?: string;
  flag2?: string;
  time_completed?: string;
  round_info?: string;
  tournament_name?: string;
  match_page?: string;
  tournament_icon?: string;
}

interface VlrRankingRow {
  id: string;
  rank: string;
  team: string;
  country: string;
  last_played?: string;
  last_played_team?: string;
  record?: string;
  earnings?: string;
  logo?: string;
}

interface VlrStatRow {
  id: string;
  player: string;
  org: string;
  agents: string[];
  rounds_played: string;
  rating: string; // NOTE: vlrggapi maps rounds->rating, rating->average_combat_score, acs->kill_deaths
  average_combat_score: string;
  kill_deaths: string;
  kill_assists_survived_traded: string;
  average_damage_per_round: string;
  kills_per_round: string;
  assists_per_round: string;
  first_kills_per_round: string;
  first_deaths_per_round: string;
  headshot_percentage: string;
  clutch_success_percentage: string;
}

export interface LiveEcosystemPayload {
  tournaments: Tournament[];
  matches: Match[];
  teams: Team[];
  players: Player[];
  fetchedAt: string;
  error?: string;
}

function slugify(input: string): string {
  return toSlug(input);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function normalizeLogoUrl(raw?: string): string | undefined {
  return normalizeVlrImageUrl(raw);
}

function extractMatchId(matchPage?: string, fallback?: string): string {
  if (matchPage) {
    const m = matchPage.match(/\/(\d+)\//);
    if (m?.[1]) return m[1];
  }
  return slugify(fallback || `${Date.now()}`);
}

function parseTimestamp(unixTs?: string): string {
  const FALLBACK_ISO = '2026-12-13T00:00:00Z';
  if (!unixTs) return FALLBACK_ISO;
  // vlrggapi returns either unix seconds or "2026-12-14 01:00:00" UTC string
  if (/^\d+$/.test(unixTs.trim())) {
    return new Date(Number(unixTs.trim()) * 1000).toISOString();
  }
  const isoCandidate = unixTs.trim().replace(' ', 'T') + 'Z';
  const d = new Date(isoCandidate);
  return Number.isNaN(d.getTime()) ? FALLBACK_ISO : d.toISOString();
}

function parseEarnings(raw?: string): number {
  if (!raw) return 0;
  const n = Number(raw.replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function makeTag(name: string): string {
  return resolveTeamTag(name);
}

function mapRegionCodeToTerritory(code: string): { territory: Territory; subRegion: SubRegion } {
  switch (code) {
    case 'na':
      return { territory: 'Americas', subRegion: 'North America' };
    case 'br':
      return { territory: 'Americas', subRegion: 'Brazil' };
    case 'la-s':
      return { territory: 'Americas', subRegion: 'LATAM South' };
    case 'la-n':
      return { territory: 'Americas', subRegion: 'LATAM North' };
    case 'eu':
      return { territory: 'EMEA', subRegion: 'Europe' };
    case 'ap':
      return { territory: 'Pacific', subRegion: 'Southeast Asia' };
    case 'kr':
      return { territory: 'Pacific', subRegion: 'South Korea' };
    case 'jp':
      return { territory: 'Pacific', subRegion: 'Japan' };
    case 'cn':
      return { territory: 'China', subRegion: 'China National' };
    default:
      return { territory: 'Global', subRegion: 'International' };
  }
}

async function fetchJson<T>(url: string, revalidate = 120): Promise<T> {
  const res = await fetch(url, {
    next: { revalidate },
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`VLR API HTTP ${res.status} for ${url}`);
  }
  return (await res.json()) as T;
}

export async function fetchLiveVlrEcosystem(): Promise<LiveEcosystemPayload> {
  try {
    const [
      liveRes,
      upcomingRes,
      resultsRes,
      naRankRes,
      euRankRes,
      apRankRes,
      cnRankRes,
      krRankRes,
      jpRankRes,
      brRankRes,
      naStatsRes,
      euStatsRes,
      apStatsRes,
      vlrEventsBatch,
    ] = await Promise.all([
      fetchJson<{ data?: { segments?: VlrLiveOrUpcomingSegment[] } }>(`${VLR_BASE}/match?q=live_score`, 60),
      fetchJson<{ data?: { segments?: VlrLiveOrUpcomingSegment[] } }>(`${VLR_BASE}/match?q=upcoming`, 120),
      fetchJson<{ data?: { segments?: VlrResultSegment[] } }>(`${VLR_BASE}/match?q=results`, 120),
      fetchJson<{ data?: VlrRankingRow[] }>(`${VLR_BASE}/rankings?region=na`, 300),
      fetchJson<{ data?: VlrRankingRow[] }>(`${VLR_BASE}/rankings?region=eu`, 300),
      fetchJson<{ data?: VlrRankingRow[] }>(`${VLR_BASE}/rankings?region=ap`, 300),
      fetchJson<{ data?: VlrRankingRow[] }>(`${VLR_BASE}/rankings?region=cn`, 300),
      fetchJson<{ data?: VlrRankingRow[] }>(`${VLR_BASE}/rankings?region=kr`, 300),
      fetchJson<{ data?: VlrRankingRow[] }>(`${VLR_BASE}/rankings?region=jp`, 300),
      fetchJson<{ data?: VlrRankingRow[] }>(`${VLR_BASE}/rankings?region=br`, 300),
      fetchJson<{ data?: { segments?: VlrStatRow[] } }>(`${VLR_BASE}/stats?region=na&timespan=30`, 300),
      fetchJson<{ data?: { segments?: VlrStatRow[] } }>(`${VLR_BASE}/stats?region=eu&timespan=30`, 300),
      fetchJson<{ data?: { segments?: VlrStatRow[] } }>(`${VLR_BASE}/stats?region=ap&timespan=30`, 300),
      fetchVlrEventsBatch().catch(() => [] as Tournament[]),
    ]);

    const teamMap = new Map<string, Team>();
    const teamNameToId = new Map<string, string>();
    const tournamentMap = new Map<string, Tournament>();
    const matches: Match[] = [];

    // 1. Build real Teams & full logo lookup from ALL regional rankings
    const regionPairs: [string, VlrRankingRow[]][] = [
      ['na', naRankRes.data ?? []],
      ['eu', euRankRes.data ?? []],
      ['ap', apRankRes.data ?? []],
      ['cn', cnRankRes.data ?? []],
      ['kr', krRankRes.data ?? []],
      ['jp', jpRankRes.data ?? []],
      ['br', brRankRes.data ?? []],
    ];

    const fullLogoLookup = new Map<string, string>();
    for (const [regCode, rows] of regionPairs) {
      const { territory, subRegion } = mapRegionCodeToTerritory(regCode);
      rows.forEach((r, idx) => {
        const logo = normalizeLogoUrl(r.logo);
        if (logo) fullLogoLookup.set(r.team.toLowerCase(), logo);
        if (idx >= 40) return; // Keep top 40 per region in primary directory; all logos indexed
        const slug = slugify(r.team);
        const id = r.id ? `vlr-team-${r.id}` : slug;
        if (!teamMap.has(id)) {
          const team: Team = {
            id,
            slug,
            name: r.team,
            tag: makeTag(r.team),
            logoUrl: logo,
            color: '#64748B',
            territory,
            subRegion,
            tierStatus: 'Open Circuit',
            worldRank: Number(r.rank) || 99,
            territoryRank: Number(r.rank) || 99,
            totalEarningsUsd: parseEarnings(r.earnings),
            championshipPoints: Math.max(0, 22 - (Number(r.rank) || 22)),
            coreRetentionCount: 5,
            coreRetentionEligible: true,
            rosterIds: [],
            coachName: '—',
            recentForm: [],
            mapStats: [],
            transfers: [],
          };
          teamMap.set(id, team);
          teamNameToId.set(r.team.toLowerCase(), id);
        }
      });
    }

    const ensureTeam = (name: string, territory: Territory, subRegion: SubRegion): string => {
      const cleanName = decodeHtmlEntities(name || 'TBD');
      const existingId = teamNameToId.get(cleanName.toLowerCase());
      if (existingId) return existingId;
      const slug = slugify(cleanName);
      const id = `team-${slug}`;
      if (!teamMap.has(id)) {
        const canonical = resolveCanonicalTeam(cleanName);
        teamMap.set(id, {
          id,
          slug,
          name: cleanName,
          tag: makeTag(cleanName),
          logoUrl: fullLogoLookup.get(cleanName.toLowerCase()) ?? canonical?.logoUrl,
          color: '#64748B',
          territory,
          subRegion,
          tierStatus: 'Open Circuit',
          worldRank: 99,
          territoryRank: 99,
          totalEarningsUsd: 0,
          championshipPoints: 0,
          coreRetentionCount: 5,
          coreRetentionEligible: true,
          rosterIds: [],
          coachName: '—',
          recentForm: [],
          mapStats: [],
          transfers: [],
        });
        teamNameToId.set(cleanName.toLowerCase(), id);
      }
      return id;
    };

    const ensureTournament = (
      eventName: string,
      status: TournamentStatus,
      scheduledAt: string
    ): Tournament => {
      const slug = slugify(eventName || 'valorant-event');
      const id = `t-${slug}`;
      const existing = tournamentMap.get(id);
      if (existing) {
        if (status === 'live') existing.status = 'live';
        if (scheduledAt < existing.startDate) existing.startDate = scheduledAt;
        if (scheduledAt > existing.endDate) existing.endDate = scheduledAt;
        // If an event has both completed results and upcoming matches, it is actively ongoing
        if (existing.status !== 'live' && existing.status !== status) {
          existing.status = 'upcoming';
          if (existing.startDate > '2026-12-13T00:00:00Z') {
            existing.startDate = '2026-12-12T00:00:00Z';
          }
          if (existing.endDate < '2026-12-14T23:59:59Z') {
            existing.endDate = '2026-12-14T23:59:59Z';
          }
        }
        return existing;
      }
      const meta = classifyTournamentMeta(eventName);
      const t: Tournament = {
        id,
        slug,
        name: eventName,
        shortName: eventName.length > 34 ? `${eventName.slice(0, 32)}…` : eventName,
        tier: meta.tier,
        territory: meta.territory,
        subRegion: meta.subRegion,
        startDate: scheduledAt,
        endDate: scheduledAt,
        status,
        isLan: eventName.toLowerCase().includes('home ground') || meta.tier === 'Masters' || meta.tier === 'Champions',
        venue: eventName.toLowerCase().includes('home ground') ? 'LAN Arena' : 'Online / Regional',
        prizePoolUsd: 0,
        payouts: [],
        format: meta.tier === 'Kickoff & Territory Cups' ? 'Triple-Elimination' : 'Double-Elimination',
        matchFormatSummary: 'Bo3 / Bo5',
        seedingRules: 'Live VLR event feed',
        description: `${eventName} — live schedule and results from VLR.gg.`,
        participatingTeams: [],
      };
      tournamentMap.set(id, t);
      return t;
    };

    const pushMatch = (
      id: string,
      eventName: string,
      roundLabel: string,
      team1: string,
      team2: string,
      score1: number,
      score2: number,
      status: TournamentStatus,
      scheduledAt: string,
      matchPage?: string
    ) => {
      const tourney = ensureTournament(eventName, status, scheduledAt);
      const teamAId = ensureTeam(team1, tourney.territory, tourney.subRegion);
      const teamBId = ensureTeam(team2, tourney.territory, tourney.subRegion);

      if (!tourney.participatingTeams.some((p) => p.teamId === teamAId)) {
        tourney.participatingTeams.push({
          teamId: teamAId,
          seed: tourney.participatingTeams.length + 1,
          qualificationSource: tourney.subRegion,
        });
      }
      if (!tourney.participatingTeams.some((p) => p.teamId === teamBId)) {
        tourney.participatingTeams.push({
          teamId: teamBId,
          seed: tourney.participatingTeams.length + 1,
          qualificationSource: tourney.subRegion,
        });
      }

      const streamUrl = matchPage
        ? matchPage.startsWith('http')
          ? matchPage
          : `https://www.vlr.gg${matchPage}`
        : undefined;

      const maxScore = Math.max(score1, score2);
      const bestOf: 1 | 3 | 5 =
        maxScore >= 10
          ? 1
          : roundLabel.toLowerCase().includes('grand final') || maxScore === 3
          ? 5
          : 3;

      matches.push({
        id,
        tournamentId: tourney.id,
        roundLabel: roundLabel || 'Match',
        teamAId,
        teamBId,
        scoreA: score1,
        scoreB: score2,
        bestOf,
        status,
        scheduledAt,
        streamUrl,
        vetoes: [],
        maps: [],
      });
    };

    // 2. Live matches
    for (const seg of liveRes.data?.segments ?? []) {
      const id = extractMatchId(seg.match_page, `${seg.team1}-${seg.team2}-${seg.match_event}`);
      pushMatch(
        id,
        seg.match_event,
        seg.match_series,
        seg.team1,
        seg.team2,
        Number(seg.score1 ?? 0) || 0,
        Number(seg.score2 ?? 0) || 0,
        'live',
        parseTimestamp(seg.unix_timestamp),
        seg.match_page
      );
    }

    // 3. Upcoming matches
    for (const seg of upcomingRes.data?.segments ?? []) {
      const id = extractMatchId(seg.match_page, `${seg.team1}-${seg.team2}-${seg.match_event}`);
      pushMatch(
        id,
        seg.match_event,
        seg.match_series,
        seg.team1,
        seg.team2,
        0,
        0,
        'upcoming',
        parseTimestamp(seg.unix_timestamp),
        seg.match_page
      );
    }

    // 4. Completed results
    for (const seg of resultsRes.data?.segments ?? []) {
      const eventName = seg.tournament_name || 'VCT / Open Circuit';
      const id = extractMatchId(seg.match_page, `${seg.team1}-${seg.team2}-${eventName}`);
      pushMatch(
        id,
        eventName,
        seg.round_info || 'Completed',
        seg.team1,
        seg.team2,
        Number(seg.score1 ?? 0) || 0,
        Number(seg.score2 ?? 0) || 0,
        'completed',
        '2026-12-13T00:00:00Z',
        seg.match_page
      );
    }

    // 5. Real Players from stats endpoint
    const players: Player[] = [];
    const seenPlayers = new Set<string>();
    const statGroups: [string, VlrStatRow[]][] = [
      ['North America', (naStatsRes.data?.segments ?? []).slice(0, 15)],
      ['Europe', (euStatsRes.data?.segments ?? []).slice(0, 15)],
      ['Southeast Asia', (apStatsRes.data?.segments ?? []).slice(0, 15)],
    ];

    for (const [countryLabel, rows] of statGroups) {
      for (const s of rows) {
        const pid = s.id ? `p-${s.id}` : slugify(s.player);
        if (seenPlayers.has(pid)) continue;
        seenPlayers.add(pid);

        // Remember vlrggapi stats field mapping quirk observed in live payload
        const parsedRounds = Number(s.rating) || Number(s.rounds_played) || 100;
        const parsedRating = Number(s.average_combat_score) || 1.0;
        const parsedAcs = Math.round(Number(s.kill_deaths) || 200);
        const parsedKd = Number(s.kill_assists_survived_traded) || 1.0;
        const parsedKast = parseInt(String(s.average_damage_per_round).replace('%', ''), 10) || 70;
        const parsedAdr = Math.round(Number(s.kills_per_round) || 130);
        const parsedKpr = Number(s.assists_per_round) || 0.72;
        const parsedApr = Number(s.first_kills_per_round) || 0.25;
        const parsedFkpr = Number(s.first_deaths_per_round) || 0.1;
        const parsedFdpr = Number(s.headshot_percentage) || 0.1;
        const parsedHs = parseInt(String(s.clutch_success_percentage || '25').replace('%', ''), 10) || 25;

        const teamId =
          (s.org && s.org !== 'N/A' && teamNameToId.get(s.org.toLowerCase())) ||
          (s.org && s.org !== 'N/A' ? ensureTeam(s.org, 'Global', 'International') : 'free-agent');

        const teamObj = teamMap.get(teamId);
        if (teamObj && !teamObj.rosterIds.includes(pid)) {
          teamObj.rosterIds.push(pid);
        }

        players.push({
          id: pid,
          slug: slugify(`${s.player}-${s.id || ''}`),
          ign: s.player,
          realName: s.org && s.org !== 'N/A' ? s.org : 'Free Agent',
          nationality: countryLabel,
          countryCode: countryLabel === 'North America' ? 'NA' : countryLabel === 'Europe' ? 'EU' : 'AP',
          age: 21,
          currentTeamId: teamId,
          roles: ['Flex'],
          rating: parsedRating,
          acs: parsedAcs,
          kd: parsedKd,
          kast: parsedKast,
          adr: parsedAdr,
          hsPct: parsedHs,
          fkpr: parsedFkpr,
          fdpr: parsedFdpr,
          kpr: parsedKpr,
          apr: parsedApr,
          roundsPlayed: parsedRounds,
          clutchPct: 16,
          agentPool: (s.agents ?? []).map((ag) => {
            const name = ag.charAt(0).toUpperCase() + ag.slice(1);
            return {
              agent: name,
              role: getAgentMeta(name).role,
              games: Number(s.rounds_played) || 10,
              wins: Math.round((Number(s.rounds_played) || 10) * 0.55),
              acs: parsedAcs,
              kd: parsedKd,
              adr: parsedAdr,
            };
          }),
          teamHistory:
            s.org && s.org !== 'N/A'
              ? [
                  {
                    teamId,
                    teamName: s.org,
                    startDate: '2026',
                    endDate: 'Present',
                    achievements: [],
                  },
                ]
              : [],
        });
      }
    }

    // Merge multi-page VLR Events (enriching existing match-derived tournaments or adding new ones)
    const byNameLower = new Map<string, Tournament>();
    for (const existing of tournamentMap.values()) {
      byNameLower.set(existing.name.toLowerCase(), existing);
    }
    for (const ev of vlrEventsBatch) {
      const matched = byNameLower.get(ev.name.toLowerCase());
      if (matched) {
        if (!matched.logoUrl && ev.logoUrl) matched.logoUrl = ev.logoUrl;
        if (!matched.prizePoolUsd && ev.prizePoolUsd) matched.prizePoolUsd = ev.prizePoolUsd;
        if (ev.status === 'live') matched.status = 'live';
        if (ev.venue && ev.venue !== 'Online') matched.venue = ev.venue;
      } else if (!tournamentMap.has(ev.id)) {
        tournamentMap.set(ev.id, ev);
        byNameLower.set(ev.name.toLowerCase(), ev);
      }
    }

    return {
      tournaments: Array.from(tournamentMap.values()),
      matches,
      teams: Array.from(teamMap.values()),
      players,
      fetchedAt: 'live',
    };
  } catch (err) {
    return {
      tournaments: [],
      matches: [],
      teams: [],
      players: [],
      fetchedAt: 'error',
      error: err instanceof Error ? err.message : 'Failed to fetch live VLR data',
    };
  }
}
