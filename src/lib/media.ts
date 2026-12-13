import * as cheerio from 'cheerio';
import { Player, PlayerAgentStat, PlayerTeamHistory } from '@/types/vct';
import { toSlug } from './slug';
import { getAgentMeta } from './agents';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
};

/**
 * Normalizes external image URLs (protocol-relative -> https://)
 * and strips known VLR default placeholder images.
 */
export function normalizeMediaUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (
    !trimmed ||
    trimmed.includes('ph/') ||
    trimmed.includes('ph/sil') ||
    trimmed.includes('/tmp/vlr.png') ||
    trimmed.includes('ow_default') ||
    trimmed.includes('default-avatar')
  ) {
    return undefined;
  }
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (trimmed.startsWith('/')) return `https://www.vlr.gg${trimmed}`;
  if (trimmed.startsWith('http')) return trimmed;
  return undefined;
}

export async function fetchVlrPlayerProfileRich(
  vlrPid: string,
  fallbackSlug?: string
): Promise<Partial<Player> | null> {
  if (!/^\d+$/.test(vlrPid)) return null;
  const vlrUrl = `https://www.vlr.gg/player/${vlrPid}`;

  try {
    const res = await fetch(vlrUrl, {
      headers: HEADERS,
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;

    const html = await res.text();
    const $ = cheerio.load(html);

    const ign =
      $('h1.wf-title').first().text().trim() ||
      (fallbackSlug ? fallbackSlug.replace(/-\d+$/, '') : '');
    const realName = $('h2.player-real-name').first().text().trim() || undefined;
    const avatarUrl = normalizeMediaUrl(
      $('.player-header .wf-avatar img, .wf-avatar img').first().attr('src')
    );

    const flagClass = $('.player-header .flag').first().attr('class') || '';
    const ccMatch = flagClass.match(/mod-([a-z]{2})/i);
    const countryCode = ccMatch ? ccMatch[1].toUpperCase() : undefined;

    const countryText = $('.player-header .ge-text-light')
      .last()
      .clone()
      .children()
      .remove()
      .end()
      .text()
      .replace(/\s+/g, ' ')
      .trim();

    const twitter = $('.player-header a[href*="twitter.com"], .player-header a[href*="x.com"]')
      .first()
      .attr('href');
    const twitch = $('.player-header a[href*="twitch.tv"]').first().attr('href');

    // Current team
    const currentTeamLink = $('h2:contains("Current Teams"), .wf-label:contains("Current Teams")')
      .next()
      .find('a[href^="/team/"]')
      .first();
    const currentTeamName = currentTeamLink
      .find('div[style*="font-weight: 500"]')
      .first()
      .text()
      .trim();

    // Past teams
    const teamHistory: PlayerTeamHistory[] = [];
    if (currentTeamName) {
      teamHistory.push({
        teamId: toSlug(currentTeamName),
        teamName: currentTeamName,
        startDate: 'Current',
        endDate: 'Present',
        achievements: [],
      });
    }

    $('h2:contains("Past Teams"), .wf-label:contains("Past Teams")')
      .next()
      .find('.wf-module-item')
      .each((_, el) => {
        const item = $(el);
        const name = item.find('div[style*="font-weight: 500"]').first().text().trim();
        const dateText = item.find('.ge-text-light').first().text().replace(/\s+/g, ' ').trim();
        if (name) {
          teamHistory.push({
            teamId: toSlug(name),
            teamName: name,
            startDate: dateText || 'Past',
            endDate: '',
            achievements: [],
          });
        }
      });

    // Agent pool from player page table if present
    const agentPool: PlayerAgentStat[] = [];
    $('table.wf-table tbody tr').each((_, tr) => {
      const row = $(tr);
      const agentImg = row.find('img[src*="/agents/"]').first();
      const agentName = agentImg.attr('alt')?.trim() || agentImg.attr('title')?.trim();
      if (!agentName) return;
      const tds = row.find('td');
      const rounds = parseInt(tds.eq(2).text().replace(/[^0-9]/g, ''), 10) || 10;
      const rating = parseFloat(tds.eq(3).text().trim()) || 1.0;
      const acs = Math.round(parseFloat(tds.eq(4).text().trim()) || 200);
      const kd = parseFloat(tds.eq(5).text().trim()) || 1.0;
      const adr = Math.round(parseFloat(tds.eq(7).text().trim()) || 130);
      const capName = agentName.charAt(0).toUpperCase() + agentName.slice(1);
      agentPool.push({
        agent: capName,
        role: getAgentMeta(capName).role,
        games: rounds,
        wins: Math.round(rounds * (rating >= 1.0 ? 0.55 : 0.45)),
        acs,
        kd,
        adr,
      });
    });

    return {
      ign: ign || undefined,
      realName,
      avatarUrl,
      countryCode,
      nationality: countryText || undefined,
      currentTeamId: currentTeamName ? toSlug(currentTeamName) : undefined,
      socials: {
        twitter: twitter || undefined,
        twitch: twitch || undefined,
        vlr: vlrUrl,
      },
      teamHistory: teamHistory.length > 0 ? teamHistory : undefined,
      agentPool: agentPool.length > 0 ? agentPool : undefined,
    };
  } catch {
    return null;
  }
}

export async function fetchVlrTeamLogo(
  vlrTeamId: string,
  teamSlug: string
): Promise<string | undefined> {
  if (!/^\d+$/.test(vlrTeamId)) return undefined;
  try {
    const res = await fetch(`https://www.vlr.gg/team/${vlrTeamId}/${teamSlug}`, {
      headers: HEADERS,
      next: { revalidate: 86400 },
    });
    if (!res.ok) return undefined;
    const html = await res.text();
    const $ = cheerio.load(html);
    return normalizeMediaUrl($('.team-header-logo img').first().attr('src'));
  } catch {
    return undefined;
  }
}
