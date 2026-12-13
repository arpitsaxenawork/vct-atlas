import * as cheerio from 'cheerio';
import {
  MapVetoStep,
  MatchMapData,
  Player,
  PlayerMatchStatLine,
} from '@/types/vct';
import { toSlug } from '@/lib/slug';
import { getAgentMeta } from '@/lib/agents';
import { normalizeVlrImageUrl, resolveTeamTag } from '@/lib/teams';

export interface ParsedVlrMatchDetail {
  vetoes: MapVetoStep[];
  maps: MatchMapData[];
  discoveredPlayers: Player[];
  teamALogoUrl?: string;
  teamBLogoUrl?: string;
  teamATag?: string;
  teamBTag?: string;
  sourceUrl: string;
}

function normalizeLogoUrl(raw?: string): string | undefined {
  return normalizeVlrImageUrl(raw);
}

function parseStatNumber(raw: string): number {
  const cleaned = raw.replace(/[%+,]/g, '').trim();
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function extractStatCol(
  row: ReturnType<cheerio.CheerioAPI>,
  colName: string
): number {
  const cell = row.find(`[data-col="${colName}"]`).first();
  if (cell.length === 0) return 0;
  const bothText = cell.find('.side.mod-both').first().text().trim();
  const text = bothText || cell.text().trim();
  return parseStatNumber(text);
}

function parseVetoes(
  $: cheerio.CheerioAPI,
  teamAId: string,
  teamBId: string,
  teamATagHint?: string,
  teamBTagHint?: string
): MapVetoStep[] {
  const text = $('.match-header-note').first().text().replace(/\s+/g, ' ').trim();
  if (!text || (!text.includes('ban') && !text.includes('pick') && !text.includes('remains'))) {
    return [];
  }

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
      let mappedTeamId = teamAId;
      if (teamATagHint && tag.toUpperCase() === teamATagHint.toUpperCase()) {
        mappedTeamId = teamAId;
      } else if (teamBTagHint && tag.toUpperCase() === teamBTagHint.toUpperCase()) {
        mappedTeamId = teamBId;
      } else {
        mappedTeamId = tag === firstTag ? teamAId : teamBId;
      }
      vetoes.push({
        order: idx + 1,
        teamId: mappedTeamId,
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
    const $ = cheerio.load(html);

    const headerLogos = $('.match-header-link img')
      .map((_, el) => normalizeLogoUrl($(el).attr('src')))
      .get();
    const teamALogoUrl = headerLogos[0];
    const teamBLogoUrl = headerLogos[1];

    const rawTags = $('.vm-stats-game .ovw-player-tag')
      .map((_, el) => $(el).text().trim())
      .get()
      .filter(Boolean);
    const uniqueTags = Array.from(new Set(rawTags));
    const teamATag = uniqueTags[0] || (teamAName ? resolveTeamTag(teamAName) : undefined);
    const teamBTag = uniqueTags[1];

    const vetoes = parseVetoes($, teamAId, teamBId, teamATag, teamBTag);
    const maps: MatchMapData[] = [];
    const discoveredMap = new Map<string, Player>();

    let mapCounter = 0;
    let firstTeamTag = teamATag || '';

    $('.vm-stats-game')
      .not('[data-game-id="all"]')
      .each((_, gameEl) => {
        const game = $(gameEl);
        const gid = game.attr('data-game-id');
        if (!gid || gid === 'all') return;

        mapCounter++;

        const mapName =
          game
            .find('.vm-stats-game-header .map-name > span')
            .first()
            .clone()
            .children()
            .remove()
            .end()
            .text()
            .trim() || `Map ${mapCounter}`;

        const scoreA = parseStatNumber(
          game.find('.vm-stats-game-header .team').first().find('.score').first().text()
        );
        const scoreB = parseStatNumber(
          game.find('.vm-stats-game-header .team.mod-right .score').first().text()
        );

        const ctScores = game
          .find('.vm-stats-game-header .mod-ct')
          .map((__, el) => parseStatNumber($(el).text()))
          .get();
        const tScores = game
          .find('.vm-stats-game-header .mod-t')
          .map((__, el) => parseStatNumber($(el).text()))
          .get();

        const playerRows = game
          .find('.ovw-row')
          .filter((__, el) => $(el).find('.ovw-player-name').length > 0);

        const seenInMap = new Set<string>();
        const playerStats: PlayerMatchStatLine[] = [];
        let teamACount = 0;
        let teamBCount = 0;

        playerRows.each((rowIdx, rowEl) => {
          const row = $(rowEl);
          const playerLink = row.find('a[href*="/player/"]').first();
          const href = playerLink.attr('href') || '';
          const linkMatch = href.match(/\/player\/(\d+)\//);
          const ign = row.find('.ovw-player-name').first().text().trim();
          if (!ign) return;

          const vlrPid = linkMatch?.[1] ?? toSlug(ign);
          const pid = `p-${vlrPid}`;
          if (seenInMap.has(pid)) return;
          seenInMap.add(pid);

          const tag = row.find('.ovw-player-tag').first().text().trim();
          if (!firstTeamTag && tag) firstTeamTag = tag;

          const isTeamA =
            tag && firstTeamTag
              ? tag === firstTeamTag
              : rowIdx < 5;

          if (isTeamA && teamACount >= 5) return;
          if (!isTeamA && teamBCount >= 5) return;

          const assignedTeamId = isTeamA ? teamAId : teamBId;
          if (isTeamA) teamACount++;
          else teamBCount++;

          const agent =
            row.find('.ovw-cell.mod-agents img').first().attr('title')?.trim() ||
            row.find('.ovw-cell.mod-agents img').first().attr('alt')?.trim() ||
            'Flex';

          const rating = extractStatCol(row, 'rating2') || 1.0;
          const acs = Math.round(extractStatCol(row, 'acs')) || 200;
          const kills = Math.round(extractStatCol(row, 'kills'));
          const deaths = Math.round(extractStatCol(row, 'deaths'));
          const assists = Math.round(extractStatCol(row, 'assists'));
          const kast = Math.round(extractStatCol(row, 'kast'));
          const adr = Math.round(extractStatCol(row, 'adr'));
          const hsPct = Math.round(extractStatCol(row, 'hsp'));
          const fk = Math.round(extractStatCol(row, 'fb'));
          const fd = Math.round(extractStatCol(row, 'fd'));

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
              slug: toSlug(`${ign}-${vlrPid}`),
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
        });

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
      });

    return {
      vetoes,
      maps,
      discoveredPlayers: Array.from(discoveredMap.values()),
      teamALogoUrl,
      teamBLogoUrl,
      teamATag,
      teamBTag,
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
    const $ = cheerio.load(html);
    const ign = $('h1.wf-title').first().text().trim() || fallbackSlug.replace(/-\d+$/, '');
    const realName = $('h2.player-real-name').first().text().trim() || ign;
    const avatarUrl = normalizeLogoUrl($('.wf-avatar img').first().attr('src'));
    const teamName = $('.wf-module-item a[href^="/team/"] div[style*="font-weight: 500"]').first().text().trim();

    return {
      id: `p-${vlrPid}`,
      slug: toSlug(`${ign}-${vlrPid}`),
      ign,
      realName,
      avatarUrl,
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
