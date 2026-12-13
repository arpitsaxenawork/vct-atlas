import {
  MapVetoStep,
  MatchMapData,
  Player,
  PlayerMatchStatLine,
} from '@/types/vct';
import { toSlug } from '@/lib/slug';
import { getAgentMeta } from '@/lib/agents';

export interface ParsedVlrMatchDetail {
  vetoes: MapVetoStep[];
  maps: MatchMapData[];
  discoveredPlayers: Player[];
  bestOf?: 1 | 3 | 5;
  sourceUrl: string;
}

function extractColBoth(block: string, colName: string): number {
  const re = new RegExp(
    `data-col="${colName}"[^>]*>[\\s\\S]*?<span class="side mod-both">([^<]+)<\\/span>`
  );
  const m = block.match(re);
  if (!m?.[1]) return 0;
  const cleaned = m[1].replace('%', '').trim();
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function parseVetoes(html: string, teamAId: string, teamBId: string): MapVetoStep[] {
  const noteMatch = html.match(/class="match-header-note"[^>]*>([\s\S]*?)<\/div>/);
  if (!noteMatch?.[1]) return [];
  const text = noteMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text.includes('ban') && !text.includes('pick') && !text.includes('remains')) return [];

  const parts = text.split(';').map((s) => s.trim()).filter(Boolean);
  const vetoes: MapVetoStep[] = [];
  let firstTag = '';

  parts.forEach((part, idx) => {
    const remainsMatch = part.match(/^([A-Za-z0-9]+)\s+remains$/i);
    if (remainsMatch) {
      vetoes.push({
        order: idx + 1,
        teamId: 'Decider',
        action: 'Decider',
        map: remainsMatch[1],
      });
      return;
    }

    const stepMatch = part.match(/^(\S+)\s+(ban|pick)\s+([A-Za-z0-9]+)$/i);
    if (stepMatch) {
      const tag = stepMatch[1];
      if (!firstTag) firstTag = tag;
      const action = stepMatch[2].toLowerCase() === 'ban' ? 'Ban' : 'Pick';
      vetoes.push({
        order: idx + 1,
        teamId: tag === firstTag ? teamAId : teamBId,
        action,
        map: stepMatch[3],
      });
    }
  });

  return vetoes;
}

export async function fetchVlrMatchDetail(
  matchId: string,
  teamAId: string,
  teamBId: string,
  teamAName?: string
): Promise<ParsedVlrMatchDetail | null> {
  if (!/^\d+$/.test(matchId)) return null;
  const sourceUrl = `https://www.vlr.gg/${matchId}`;

  try {
    const res = await fetch(sourceUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      next: { revalidate: 120 },
    });
    if (!res.ok) return null;

    const html = await res.text();
    const vetoes = parseVetoes(html, teamAId, teamBId);

    // Split into vm-stats-game blocks
    const gameChunks = html.split('<div class="vm-stats-game "').slice(1);
    const maps: MatchMapData[] = [];
    const discoveredMap = new Map<string, Player>();

    let mapCounter = 0;
    let firstTeamTag = '';

    for (const chunk of gameChunks) {
      const gameIdMatch = chunk.match(/^[^>]*data-game-id="([^"]+)"/);
      const gameId = gameIdMatch?.[1];
      if (!gameId || gameId === 'all') continue;

      mapCounter++;

      // Map name
      const mapNameMatch = chunk.match(/class="map-name"[\s\S]*?<span[^>]*>\s*([A-Za-z]+)/);
      const mapName = mapNameMatch?.[1]?.trim() || `Map ${mapCounter}`;

      // Scores
      const scores = [...chunk.matchAll(/<div class="score[^"]*">\s*(\d+)\s*<\/div>/g)].map((m) =>
        Number(m[1])
      );
      const scoreA = scores[0] ?? 0;
      const scoreB = scores[1] ?? 0;

      // Half scores
      const ctScores = [...chunk.matchAll(/<span class="mod-ct">(\d+)<\/span>/g)].map((m) =>
        Number(m[1])
      );
      const tScores = [...chunk.matchAll(/<span class="mod-t">(\d+)<\/span>/g)].map((m) =>
        Number(m[1])
      );

      // Parse player rows via ovw-cell mod-player
      const playerBlocks = chunk.split('<div class="ovw-cell mod-player">').slice(1);
      const playerStats: PlayerMatchStatLine[] = [];

      for (const pBlock of playerBlocks) {
        const linkMatch = pBlock.match(/href="\/player\/(\d+)\/([^"]+)"/);
        const nameMatch = pBlock.match(/class="ovw-player-name[^"]*">([^<]+)<\/div>/);
        const tagMatch = pBlock.match(/class="ovw-player-tag[^"]*">([^<]+)<\/div>/);
        const agentMatch = pBlock.match(/class="ovw-cell mod-agents"[\s\S]*?title="([^"]+)"/);

        if (!nameMatch?.[1]) continue;

        const ign = nameMatch[1].trim();
        const vlrPid = linkMatch?.[1] ?? toSlug(ign);
        const pid = `p-${vlrPid}`;
        const playerSlug = toSlug(`${ign}-${vlrPid}`);
        const tag = tagMatch?.[1]?.trim() ?? '';
        if (!firstTeamTag && tag) firstTeamTag = tag;

        const assignedTeamId =
          tag && firstTeamTag && tag === firstTeamTag
            ? teamAId
            : tag && firstTeamTag
            ? teamBId
            : playerStats.length < 5
            ? teamAId
            : teamBId;

        const agent = agentMatch?.[1]?.trim() || 'Flex';
        const rating = extractColBoth(pBlock, 'rating2') || 1.0;
        const acs = Math.round(extractColBoth(pBlock, 'acs')) || 200;
        const kills = Math.round(extractColBoth(pBlock, 'kills'));
        const deaths = Math.round(extractColBoth(pBlock, 'deaths'));
        const assists = Math.round(extractColBoth(pBlock, 'assists'));
        const kast = Math.round(extractColBoth(pBlock, 'kast'));
        const adr = Math.round(extractColBoth(pBlock, 'adr'));
        const hsPct = Math.round(extractColBoth(pBlock, 'hs'));
        const fk = Math.round(extractColBoth(pBlock, 'fk'));
        const fd = Math.round(extractColBoth(pBlock, 'fd'));

        playerStats.push({
          playerId: pid,
          teamId: assignedTeamId,
          agent,
          rating,
          acs,
          kills,
          deaths,
          assists,
          kast,
          adr,
          hsPct,
          fk,
          fd,
        });

        if (!discoveredMap.has(pid)) {
          discoveredMap.set(pid, {
            id: pid,
            slug: playerSlug,
            ign,
            realName: tag || teamAName || 'Pro Player',
            nationality: 'International',
            countryCode: 'INT',
            age: 21,
            currentTeamId: assignedTeamId,
            roles: [getAgentMeta(agent).role],
            rating,
            acs,
            kd: deaths > 0 ? Number((kills / deaths).toFixed(2)) : kills,
            kast: kast || 70,
            adr: adr || 130,
            hsPct: hsPct || 25,
            fkpr: 0.12,
            fdpr: 0.1,
            clutchPct: 15,
            agentPool: [
              {
                agent,
                role: getAgentMeta(agent).role,
                games: 1,
                wins: scoreA > scoreB ? 1 : 0,
                acs,
                kd: deaths > 0 ? Number((kills / deaths).toFixed(2)) : kills,
                adr,
              },
            ],
            teamHistory: [],
          });
        }
      }

      maps.push({
        mapNumber: mapCounter,
        mapName,
        scoreA,
        scoreB,
        halfScores: {
          teamAHalf1: ctScores[0] ?? 0,
          teamBHalf1: tScores[0] ?? 0,
          teamAHalf2: tScores[1] ?? 0,
          teamBHalf2: ctScores[1] ?? 0,
        },
        playerStats,
        rounds: [],
      });
    }

    return {
      vetoes,
      maps,
      discoveredPlayers: Array.from(discoveredMap.values()),
      sourceUrl,
    };
  } catch {
    return null;
  }
}

export async function fetchVlrPlayerFallback(
  vlrPid: string,
  fallbackSlug: string
): Promise<Player | null> {
  if (!/^\d+$/.test(vlrPid)) return null;
  try {
    const res = await fetch(`https://www.vlr.gg/player/${vlrPid}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const html = await res.text();
    const ignMatch = html.match(/<h1 class="wf-title"[^>]*>([\s\S]*?)<\/h1>/);
    const realMatch = html.match(/<h2 class="player-real-name[^"]*">([\s\S]*?)<\/h2>/);
    const avatarMatch = html.match(/class="wf-avatar[^"]*"[\s\S]*?<img[^>]*src="([^"]+)"/);
    const teamMatch = html.match(/class="wf-module-item[^"]*"[\s\S]*?href="\/team\/\d+\/[^"]+"[\s\S]*?<div[^>]*style="font-weight: 500;"[^>]*>([\s\S]*?)<\/div>/);

    const ign = ignMatch?.[1]?.trim() || fallbackSlug.replace(/-\d+$/, '');
    const rawAvatar = avatarMatch?.[1];
    const avatarUrl = rawAvatar
      ? rawAvatar.startsWith('//')
        ? `https:${rawAvatar}`
        : rawAvatar.startsWith('/')
        ? `https://www.vlr.gg${rawAvatar}`
        : rawAvatar
      : undefined;
    const teamName = teamMatch?.[1]?.replace(/<[^>]+>/g, '').trim() || '';

    return {
      id: `p-${vlrPid}`,
      slug: toSlug(`${ign}-${vlrPid}`),
      ign,
      realName: realMatch?.[1]?.trim() || ign,
      avatarUrl: avatarUrl && !avatarUrl.includes('ph/') ? avatarUrl : undefined,
      nationality: 'International',
      countryCode: 'INT',
      age: 21,
      currentTeamId: teamName ? toSlug(teamName) : 'free-agent',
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
      teamHistory: teamName
        ? [{ teamId: toSlug(teamName), teamName, startDate: '2026', endDate: 'Present', achievements: [] }]
        : [],
    };
  } catch {
    return null;
  }
}
