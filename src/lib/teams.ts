import { toSlug } from './slug';

export interface CanonicalTeamMeta {
  tag: string;
  vlrId?: string;
  logoUrl?: string;
}

export const CANONICAL_TEAMS: Record<string, CanonicalTeamMeta> = {
  'g2-esports': { tag: 'G2', vlrId: '11058', logoUrl: 'https://owcdn.net/img/633822848a741.png' },
  g2: { tag: 'G2', vlrId: '11058', logoUrl: 'https://owcdn.net/img/633822848a741.png' },
  sentinels: { tag: 'SEN', vlrId: '2', logoUrl: 'https://owcdn.net/img/62875027c8e06.png' },
  'global-esports': { tag: 'GE', vlrId: '918' },
  'paper-rex': { tag: 'PRX', vlrId: '624' },
  fnatic: { tag: 'FNC', vlrId: '2593' },
  loud: { tag: 'LOUD', vlrId: '6961' },
  'edward-gaming': { tag: 'EDG', vlrId: '1120' },
  'gen-g': { tag: 'GEN', vlrId: '17' },
  drx: { tag: 'DRX', vlrId: '8185' },
  'team-heretics': { tag: 'TH', vlrId: '1001' },
  nrg: { tag: 'NRG', vlrId: '1034' },
  'nrg-esports': { tag: 'NRG', vlrId: '1034' },
  '100-thieves': { tag: '100T', vlrId: '120' },
  cloud9: { tag: 'C9', vlrId: '188' },
  leviatan: { tag: 'LEV', vlrId: '2359' },
  'kru-esports': { tag: 'KRU', vlrId: '2355' },
  mibr: { tag: 'MIBR', vlrId: '7386' },
  'evil-geniuses': { tag: 'EG', vlrId: '5248' },
  furia: { tag: 'FUR', vlrId: '2406' },
  t1: { tag: 'T1', vlrId: '14' },
  'zeta-division': { tag: 'ZETA', vlrId: '5448' },
  'team-secret': { tag: 'TS', vlrId: '6199' },
  'rex-regum-qeon': { tag: 'RRQ', vlrId: '878' },
  'talon-esports': { tag: 'TLN', vlrId: '8304' },
  'detonation-focusme': { tag: 'DFM', vlrId: '278' },
  navi: { tag: 'NAVI', vlrId: '4915' },
  'natus-vincere': { tag: 'NAVI', vlrId: '4915' },
  'team-liquid': { tag: 'TL', vlrId: '474' },
  'team-vitality': { tag: 'VIT', vlrId: '2059' },
  'karmine-corp': { tag: 'KC', vlrId: '8877' },
  'fut-esports': { tag: 'FUT', vlrId: '1184' },
  'bbl-esports': { tag: 'BBL', vlrId: '397' },
  giantx: { tag: 'GX', vlrId: '14419' },
  'gentle-mates': { tag: 'M8', vlrId: '12694' },
  'bilibili-gaming': { tag: 'BLG', vlrId: '12010' },
  'funplus-phoenix': { tag: 'FPX', vlrId: '11328' },
  'trace-esports': { tag: 'TE', vlrId: '12685' },
  'wolves-esports': { tag: 'WOL', vlrId: '13790' },
  'jdg-esports': { tag: 'JDG', vlrId: '13576' },
  'nova-esports': { tag: 'NOVA', vlrId: '12064' },
  'titan-esports-club': { tag: 'TEC', vlrId: '14137' },
  'all-gamers': { tag: 'AG', vlrId: '1119' },
  'dragon-ranger-gaming': { tag: 'DRG', vlrId: '11981' },
  tyloo: { tag: 'TYL', vlrId: '731' },
  'shopify-rebellion': { tag: 'SR', vlrId: '9353' },
  'moist-x-shopify': { tag: 'MxS', vlrId: '13188' },
  'xipto-esports': { tag: 'XIP' },
  'sharper-esports': { tag: 'SP' },
  'nongshim-redforce': { tag: 'NS', vlrId: '11060' },
};

export function resolveCanonicalTeam(name: string): CanonicalTeamMeta | undefined {
  return CANONICAL_TEAMS[toSlug(name)];
}

export function resolveTeamTag(name: string): string {
  const canonical = resolveCanonicalTeam(name);
  if (canonical) return canonical.tag;

  const trimmed = name.trim();
  if (!trimmed) return 'TBD';
  const words = trimmed.split(/\s+/);
  // If first token is already a short esports tag like "G2", "T1", "SKT", keep it
  if (words.length >= 2 && words[0].length <= 3 && /^[A-Za-z0-9]+$/.test(words[0])) {
    return words[0].toUpperCase();
  }
  return trimmed.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'TBD';
}

export function normalizeVlrImageUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (
    !trimmed ||
    trimmed.includes('ph/') ||
    trimmed.includes('/tmp/vlr.png') ||
    trimmed.includes('default-avatar')
  ) {
    return undefined;
  }
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (trimmed.startsWith('/')) return `https://www.vlr.gg${trimmed}`;
  if (trimmed.startsWith('http')) return trimmed;
  return undefined;
}
