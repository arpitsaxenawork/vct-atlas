import * as cheerio from 'cheerio';
import { classifyTournamentMeta } from '@/lib/connectors/normalizer';
import { normalizeMediaUrl } from '@/lib/media';
import { toSlug } from '@/lib/slug';
import { SubRegion, Territory, Tournament, TournamentStatus } from '@/types/vct';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
};

const FLAG_REGION_MAP: Record<string, { territory: Territory; subRegion: SubRegion }> = {
  us: { territory: 'Americas', subRegion: 'North America' },
  ca: { territory: 'Americas', subRegion: 'North America' },
  br: { territory: 'Americas', subRegion: 'Brazil' },
  mx: { territory: 'Americas', subRegion: 'LATAM North' },
  co: { territory: 'Americas', subRegion: 'LATAM North' },
  cl: { territory: 'Americas', subRegion: 'LATAM South' },
  ar: { territory: 'Americas', subRegion: 'LATAM South' },
  pe: { territory: 'Americas', subRegion: 'LATAM South' },
  eu: { territory: 'EMEA', subRegion: 'Europe' },
  gb: { territory: 'EMEA', subRegion: 'Europe' },
  de: { territory: 'EMEA', subRegion: 'Europe' },
  fr: { territory: 'EMEA', subRegion: 'Europe' },
  es: { territory: 'EMEA', subRegion: 'Europe' },
  se: { territory: 'EMEA', subRegion: 'Europe' },
  pl: { territory: 'EMEA', subRegion: 'Europe' },
  tr: { territory: 'EMEA', subRegion: 'Türkiye' },
  sa: { territory: 'EMEA', subRegion: 'MENA' },
  ae: { territory: 'EMEA', subRegion: 'MENA' },
  eg: { territory: 'EMEA', subRegion: 'MENA' },
  dz: { territory: 'EMEA', subRegion: 'MENA' },
  ma: { territory: 'EMEA', subRegion: 'MENA' },
  kr: { territory: 'Pacific', subRegion: 'South Korea' },
  jp: { territory: 'Pacific', subRegion: 'Japan' },
  id: { territory: 'Pacific', subRegion: 'Southeast Asia' },
  th: { territory: 'Pacific', subRegion: 'Southeast Asia' },
  vn: { territory: 'Pacific', subRegion: 'Southeast Asia' },
  sg: { territory: 'Pacific', subRegion: 'Southeast Asia' },
  ph: { territory: 'Pacific', subRegion: 'Southeast Asia' },
  my: { territory: 'Pacific', subRegion: 'Southeast Asia' },
  in: { territory: 'Pacific', subRegion: 'South Asia' },
  au: { territory: 'Pacific', subRegion: 'Oceania' },
  cn: { territory: 'China', subRegion: 'China National' },
  hk: { territory: 'China', subRegion: 'China National' },
  tw: { territory: 'Pacific', subRegion: 'Southeast Asia' },
};

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function parseVlrEventDates(raw: string, status: TournamentStatus): { startDate: string; endDate: string } {
  // Examples: "Dec 8—14 Dates", "Sep 12—Dec 25 Dates", "Jan 15—Feb 2", "TBD"
  const cleaned = raw.replace(/\s*Dates\s*$/i, '').trim();
  const baseYear = status === 'upcoming' ? 2027 : 2026;
  const fallbackStart = status === 'upcoming' ? '2027-01-15T12:00:00Z' : '2026-12-01T12:00:00Z';
  const fallbackEnd = status === 'upcoming' ? '2027-01-22T23:59:59Z' : '2026-12-10T23:59:59Z';

  if (!cleaned || /tbd/i.test(cleaned)) {
    return { startDate: fallbackStart, endDate: fallbackEnd };
  }

  const parts = cleaned.split(/[—–-]/).map((p) => p.trim()).filter(Boolean);
  const startPart = parts[0];
  const endPart = parts[1] ?? parts[0];

  const startMatch = startPart.match(/([A-Za-z]{3})\s+(\d{1,2})(?:,\s*(\d{4}))?/);
  if (!startMatch) {
    return { startDate: fallbackStart, endDate: fallbackEnd };
  }

  const startMonth = MONTH_INDEX[startMatch[1].toLowerCase()] ?? 11;
  const startDay = Number(startMatch[2]) || 1;
  let startYear = startMatch[3] ? Number(startMatch[3]) : baseYear;
  // If an ongoing/live event started in Dec/Nov, it's 2026; if Jan/Feb and upcoming, 2027
  if (!startMatch[3]) {
    if (status === 'live' && startMonth >= 8) startYear = 2026;
    else if (status === 'upcoming' && startMonth >= 10) startYear = 2026;
    else if (status === 'upcoming' && startMonth <= 7) startYear = 2027;
  }

  const startDt = new Date(Date.UTC(startYear, startMonth, startDay, 12, 0, 0));

  let endMonth = startMonth;
  let endDay = startDay;
  let endYear = startYear;

  const endFullMatch = endPart.match(/([A-Za-z]{3})\s+(\d{1,2})(?:,\s*(\d{4}))?/);
  if (endFullMatch) {
    endMonth = MONTH_INDEX[endFullMatch[1].toLowerCase()] ?? startMonth;
    endDay = Number(endFullMatch[2]) || startDay;
    endYear = endFullMatch[3] ? Number(endFullMatch[3]) : endMonth < startMonth ? startYear + 1 : startYear;
  } else {
    const endDayMatch = endPart.match(/^(\d{1,2})(?:,\s*(\d{4}))?$/);
    if (endDayMatch) {
      endDay = Number(endDayMatch[1]) || startDay;
      if (endDayMatch[2]) endYear = Number(endDayMatch[2]);
    }
  }

  const endDt = new Date(Date.UTC(endYear, endMonth, endDay, 23, 59, 59));
  return {
    startDate: Number.isNaN(startDt.getTime()) ? fallbackStart : startDt.toISOString(),
    endDate: Number.isNaN(endDt.getTime()) ? fallbackEnd : endDt.toISOString(),
  };
}

function parsePrizePool(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, '');
  return digits ? Number(digits) : 0;
}

export interface VlrEventsPageResult {
  upcoming: Tournament[];
  completed: Tournament[];
  hasMoreCompleted: boolean;
}

export async function fetchVlrEventsPage(page = 1): Promise<VlrEventsPageResult> {
  try {
    const res = await fetch(`https://www.vlr.gg/events/?page=${page}`, {
      headers: HEADERS,
      next: { revalidate: 900 },
    });
    if (!res.ok) {
      return { upcoming: [], completed: [], hasMoreCompleted: false };
    }

    const html = await res.text();
    const $ = cheerio.load(html);
    const upcoming: Tournament[] = [];
    const completed: Tournament[] = [];

    const parseItem = (a: ReturnType<typeof $>, defaultStatus: TournamentStatus): Tournament | null => {
      const href = a.attr('href') || '';
      const idMatch = href.match(/\/event\/(\d+)\/([^/?#]+)/);
      if (!idMatch) return null;

      const vlrEventId = idMatch[1];
      const vlrSlugPart = idMatch[2];
      const name = a.find('.event-item-title').first().text().trim();
      if (!name) return null;

      const rawStatus = a.find('.event-item-desc-item-status').first().text().trim().toLowerCase();
      const status: TournamentStatus =
        rawStatus === 'ongoing'
          ? 'live'
          : rawStatus === 'upcoming'
          ? 'upcoming'
          : rawStatus === 'completed'
          ? 'completed'
          : defaultStatus;

      const prizeRaw = a.find('.event-item-desc-item.mod-prize').first().text();
      const datesRaw = a.find('.event-item-desc-item.mod-dates').first().text();
      const flagClass = a.find('.event-item-desc-item.mod-location i').first().attr('class') || '';
      const ccMatch = flagClass.match(/mod-([a-z]{2})/i);
      const cc = ccMatch ? ccMatch[1].toLowerCase() : '';

      const logoUrl = normalizeMediaUrl(a.find('.event-item-thumb img').first().attr('src'));
      const meta = classifyTournamentMeta(name);
      const flagRegion = FLAG_REGION_MAP[cc];

      const territory = meta.territory !== 'Global' ? meta.territory : flagRegion?.territory ?? 'Global';
      const subRegion = meta.subRegion !== 'International' ? meta.subRegion : flagRegion?.subRegion ?? 'International';
      const { startDate, endDate } = parseVlrEventDates(datesRaw, status);

      const format =
        meta.tier === 'Kickoff & Territory Cups'
          ? 'Triple-Elimination'
          : meta.tier === 'Masters'
          ? 'Swiss Stage'
          : meta.tier === 'Champions'
          ? 'GSL Groups'
          : 'Double-Elimination';

      return {
        id: `ev-${vlrEventId}`,
        slug: toSlug(`${vlrSlugPart}-${vlrEventId}`),
        name,
        shortName: name.length > 34 ? `${name.slice(0, 32)}…` : name,
        territory,
        subRegion,
        tier: meta.tier,
        format,
        status,
        startDate,
        endDate,
        venue: cc ? cc.toUpperCase() : 'Online',
        isLan: /lan|masters|champions|kickoff|lock/i.test(name),
        prizePoolUsd: parsePrizePool(prizeRaw),
        logoUrl,
        description: `Live VLR.gg event · ${territory} (${subRegion}).`,
        matchFormatSummary: meta.tier === 'Masters' || meta.tier === 'Champions' ? 'Bo3 / Bo5 Finals' : 'Bo3 Series',
        seedingRules: 'Official VLR.gg event seeding.',
        participatingTeams: [],
        bracketMatches: [],
        payouts: [],
      };
    };

    $('.events-container-col').each((colIdx, col) => {
      const label = $(col).find('.wf-label').first().text().trim().toLowerCase();
      const isCompletedCol = label.includes('completed') || colIdx === 1;

      $(col)
        .find('.event-item')
        .each((_, el) => {
          const item = parseItem($(el), isCompletedCol ? 'completed' : 'upcoming');
          if (!item) return;
          if (item.status === 'completed' || isCompletedCol) {
            completed.push(item);
          } else {
            upcoming.push(item);
          }
        });
    });

    const hasMoreCompleted = completed.length >= 40;
    return { upcoming, completed, hasMoreCompleted };
  } catch {
    return { upcoming: [], completed: [], hasMoreCompleted: false };
  }
}

export async function fetchVlrEventsBatch(): Promise<Tournament[]> {
  const [p1, p2] = await Promise.all([fetchVlrEventsPage(1), fetchVlrEventsPage(2)]);
  const byId = new Map<string, Tournament>();

  for (const t of [...p1.upcoming, ...p1.completed, ...p2.completed]) {
    if (!byId.has(t.id)) {
      byId.set(t.id, t);
    }
  }

  return Array.from(byId.values());
}
