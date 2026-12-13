import * as cheerio from 'cheerio';
import { Match, Player, PlayerRole, RosterTransfer } from '@/types/vct';
import { toSlug } from '@/lib/slug';
import { fetchVlrMatchDetail } from './vlrMatchDetail';
import { pandascoreConnector } from './pandascore';

const KNOWN_VLR_TEAM_IDS: Record<string, string> = {
  sentinels: '2',
  fnatic: '2593',
  'paper-rex': '624',
  'edward-gaming': '1120',
  'gen-g': '17',
  'g2-esports': '11058',
  leviatan: '2359',
  nrg: '1034',
  'team-heretics': '1001',
  'team-vitality': '2059',
  drx: '8185',
  t1: '14',
  loud: '6961',
  'kru-esports': '2355',
  'global-esports': '918',
  'zeta-division': '5448',
  furia: '2406',
  'fut-esports': '1184',
  'funplus-phoenix': '11328',
  'bilibili-gaming': '12010',
  'trace-esports': '12685',
};

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
};

function normalizeImgUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes('ph/')) return undefined;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (trimmed.startsWith('/')) return `https://www.vlr.gg${trimmed}`;
  if (trimmed.startsWith('http')) return trimmed;
  return undefined;
}

async function resolveVlrTeamId(teamId: string, teamName: string, teamSlug: string): Promise<string | null> {
  if (teamId.startsWith('vlr-team-')) {
    return teamId.replace('vlr-team-', '');
  }
  const slugKey = toSlug(teamName) || teamSlug;
  if (KNOWN_VLR_TEAM_IDS[slugKey]) {
    return KNOWN_VLR_TEAM_IDS[slugKey];
  }

  try {
    const res = await fetch(
      `https://www.vlr.gg/search/?q=${encodeURIComponent(teamName)}&type=teams`,
      { headers: HEADERS, next: { revalidate: 3600 } }
    );
    if (!res.ok) return null;
    const html = await res.text();
    const $ = cheerio.load(html);
    const firstHref = $('a[href^="/team/"]').first().attr('href');
    const match = firstHref?.match(/^\/team\/(\d+)\//);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export interface TeamRosterResult {
  roster: Player[];
  transfers: RosterTransfer[];
  coachName?: string;
  logoUrl?: string;
  sourceLabel: 'vlr' | 'pandascore' | 'recent_matches' | 'none';
}

export async function fetchMultiLayerTeamRoster(
  teamId: string,
  teamName: string,
  teamSlug: string,
  teamMatches: Match[]
): Promise<TeamRosterResult> {
  // Layer 1: Direct VLR Team Page + Transactions Page
  const vlrTeamId = await resolveVlrTeamId(teamId, teamName, teamSlug);

  if (vlrTeamId) {
    try {
      const [teamRes, txRes] = await Promise.all([
        fetch(`https://www.vlr.gg/team/${vlrTeamId}/${teamSlug}`, {
          headers: HEADERS,
          next: { revalidate: 3600 },
        }),
        fetch(`https://www.vlr.gg/team/transactions/${vlrTeamId}/${teamSlug}/`, {
          headers: HEADERS,
          next: { revalidate: 3600 },
        }).catch(() => null),
      ]);

      if (teamRes.ok) {
        const html = await teamRes.text();
        const $ = cheerio.load(html);

        const logoUrl = normalizeImgUrl($('.team-header-logo img').attr('src'));
        const roster: Player[] = [];
        let coachName: string | undefined;

        $('.team-roster-item').each((_, el) => {
          const item = $(el);
          const href = item.find('a[href*="/player/"]').attr('href') || '';
          const pidMatch = href.match(/\/player\/(\d+)\//);
          const vlrPid = pidMatch?.[1];
          const ign = item
            .find('.team-roster-item-name-alias')
            .clone()
            .children()
            .remove()
            .end()
            .text()
            .trim();

          if (!ign) return;

          const realName = item.find('.team-roster-item-name-real').text().trim() || ign;
          const avatarUrl = normalizeImgUrl(item.find('.team-roster-item-img img').attr('src'));
          const flagClass = item.find('.flag').attr('class') || '';
          const ccMatch = flagClass.match(/mod-([a-z]{2})/i);
          const countryCode = ccMatch ? ccMatch[1].toUpperCase() : 'INT';
          const isCaptain = item.find('[title="Team Captain"]').length > 0;
          const roleText = item.find('.team-roster-item-name-role').text().trim().toLowerCase();

          if (roleText.includes('coach')) {
            if (!coachName) coachName = ign;
            return; // Keep head coach in coachName; active players in roster
          }
          if (roleText.includes('manager') || roleText.includes('staff') || roleText.includes('analyst')) {
            return;
          }

          const roles: PlayerRole[] = [];
          if (isCaptain) roles.push('IGL');
          roles.push('Flex');

          const pid = vlrPid ? `p-${vlrPid}` : `p-${toSlug(ign)}`;
          const slug = vlrPid ? toSlug(`${ign}-${vlrPid}`) : toSlug(ign);

          roster.push({
            id: pid,
            slug,
            ign,
            realName,
            avatarUrl,
            nationality: countryCode,
            countryCode,
            age: 21,
            currentTeamId: teamId,
            roles,
            rating: 1.05,
            acs: 205,
            kd: 1.05,
            kast: 72,
            adr: 135,
            hsPct: 26,
            fkpr: 0.11,
            fdpr: 0.1,
            clutchPct: 16,
            agentPool: [],
            teamHistory: [
              {
                teamId,
                teamName,
                startDate: '2026',
                endDate: 'Present',
                achievements: [],
              },
            ],
          });
        });

        // Parse Transactions
        const transfers: RosterTransfer[] = [];
        if (txRes && txRes.ok) {
          const txHtml = await txRes.text();
          const $tx = cheerio.load(txHtml);
          $tx('tr.txn-item')
            .slice(0, 12)
            .each((_, row) => {
              const r = $tx(row);
              const tds = r.find('td');
              const date = tds.eq(0).text().trim().replace(/\//g, '-');
              const rawAction = r.find('.txn-item-action').text().trim().toLowerCase();
              const action: RosterTransfer['action'] =
                rawAction.includes('join')
                  ? 'Joined'
                  : rawAction.includes('leave')
                  ? 'Departed'
                  : rawAction.includes('inactive')
                  ? 'Benched'
                  : 'Promoted';

              const playerLink = r.find('a[href*="/player/"]').first();
              const playerIgn = playerLink.text().trim();
              const pidMatch = (playerLink.attr('href') || '').match(/\/player\/(\d+)\//);
              const roleLabel = tds.eq(4).text().trim();

              if (playerIgn) {
                transfers.push({
                  date: date || '2026',
                  playerId: pidMatch?.[1] ? `p-${pidMatch[1]}` : toSlug(playerIgn),
                  playerIgn,
                  action,
                  fromOrToTeam: teamName,
                  note: roleLabel || undefined,
                });
              }
            });
        }

        if (roster.length > 0) {
          return {
            roster,
            transfers,
            coachName,
            logoUrl,
            sourceLabel: 'vlr',
          };
        }
      }
    } catch {
      // Proceed to Layer 2 fallback
    }
  }

  // Layer 2: PandaScore Roster API (if PANDASCORE_API_KEY is configured)
  if (pandascoreConnector.isConfigured()) {
    try {
      const psTeams = await pandascoreConnector.fetchTeams();
      const matched = psTeams.find((pt) => toSlug(pt.name) === toSlug(teamName));
      if (matched?.players && matched.players.length > 0) {
        const psRoster: Player[] = matched.players.map((pp) => ({
          id: `ps-p-${pp.id}`,
          slug: toSlug(`${pp.name}-${pp.id}`),
          ign: pp.name,
          realName: [pp.first_name, pp.last_name].filter(Boolean).join(' ') || pp.name,
          nationality: pp.nationality || 'International',
          countryCode: (pp.nationality || 'INT').slice(0, 2).toUpperCase(),
          age: pp.age ?? 21,
          currentTeamId: teamId,
          roles: ['Flex'],
          rating: 1.0,
          acs: 200,
          kd: 1.0,
          kast: 70,
          adr: 130,
          hsPct: 25,
          fkpr: 0.1,
          fdpr: 0.1,
          clutchPct: 15,
          agentPool: [],
          teamHistory: [{ teamId, teamName, startDate: '2026', endDate: 'Present', achievements: [] }],
        }));
        return {
          roster: psRoster,
          transfers: [],
          sourceLabel: 'pandascore',
        };
      }
    } catch {
      // Proceed to Layer 3 fallback
    }
  }

  // Layer 3: Match Scoreboard Aggregation (Guaranteed Fallback)
  const detectedMap = new Map<string, Player>();
  for (const m of teamMatches.slice(0, 3)) {
    const detail = await fetchVlrMatchDetail(m.id, m.teamAId, m.teamBId, teamName);
    if (!detail) continue;
    for (const dp of detail.discoveredPlayers) {
      if (dp.currentTeamId === teamId && !detectedMap.has(dp.id)) {
        detectedMap.set(dp.id, dp);
      }
    }
    if (detectedMap.size >= 5) break;
  }

  if (detectedMap.size > 0) {
    return {
      roster: Array.from(detectedMap.values()).slice(0, 5),
      transfers: [],
      sourceLabel: 'recent_matches',
    };
  }

  return {
    roster: [],
    transfers: [],
    sourceLabel: 'none',
  };
}
