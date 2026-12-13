import { Match, RoundOutcome } from '@/types/vct';

function makeRounds(
  teamAId: string,
  teamBId: string,
  scoreA: number,
  scoreB: number,
  highlights: Record<number, string> = {}
): RoundOutcome[] {
  const total = scoreA + scoreB;
  const rounds: RoundOutcome[] = [];
  let aLeft = scoreA;
  let bLeft = scoreB;

  for (let i = 1; i <= total; i++) {
    // Alternate realistically while hitting exact final counts
    const preferA = (i % 2 === 1 && aLeft > 0) || bLeft === 0;
    const winnerTeamId = preferA ? teamAId : teamBId;
    if (preferA) aLeft--;
    else bLeft--;

    const isFirstHalf = i <= 12;
    const winnerSide: 'Attack' | 'Defense' =
      winnerTeamId === teamAId
        ? isFirstHalf
          ? 'Attack'
          : 'Defense'
        : isFirstHalf
        ? 'Defense'
        : 'Attack';

    const conditions = ['Elimination', 'Spike Detonated', 'Spike Defused', 'Time Expired'] as const;
    const condition =
      winnerSide === 'Attack'
        ? i % 3 === 0
          ? 'Spike Detonated'
          : 'Elimination'
        : i % 4 === 0
        ? 'Spike Defused'
        : i % 7 === 0
        ? 'Time Expired'
        : 'Elimination';

    rounds.push({
      roundNumber: i,
      winnerTeamId,
      winnerSide,
      condition: condition ?? conditions[0],
      highlight: highlights[i],
    });
  }
  return rounds;
}

export const SEED_MATCHES: Match[] = [
  {
    id: 'match-sen-g2-kickoff',
    tournamentId: 'americas-kickoff-2027',
    roundLabel: 'Upper Bracket Final',
    teamAId: 'sen',
    teamBId: 'g2',
    scoreA: 1,
    scoreB: 1,
    bestOf: 5,
    status: 'live',
    scheduledAt: '2026-12-13T18:00:00Z',
    streamUrl: 'https://twitch.tv/valorant_americas',
    vetoes: [
      { order: 1, teamId: 'sen', action: 'Ban', map: 'Bind' },
      { order: 2, teamId: 'g2', action: 'Ban', map: 'Lotus' },
      { order: 3, teamId: 'sen', action: 'Pick', map: 'Haven' },
      { order: 4, teamId: 'g2', action: 'Pick', map: 'Ascent' },
      { order: 5, teamId: 'sen', action: 'Pick', map: 'Abyss' },
      { order: 6, teamId: 'g2', action: 'Pick', map: 'Pearl' },
      { order: 7, teamId: 'Decider', action: 'Decider', map: 'Split' },
    ],
    maps: [
      {
        mapNumber: 1,
        mapName: 'Haven',
        pickedByTeamId: 'sen',
        scoreA: 13,
        scoreB: 9,
        halfScores: { teamAHalf1: 7, teamBHalf1: 5, teamAHalf2: 6, teamBHalf2: 4 },
        rounds: makeRounds('sen', 'g2', 13, 9, {
          4: '1v2 Clutch by johnqt',
          13: '4K Pistol by zekken',
          19: '3K Hold by N4RRATE',
        }),
        playerStats: [
          { playerId: 'zekken', teamId: 'sen', agent: 'Neon', rating: 1.34, acs: 278, kills: 23, deaths: 14, assists: 5, kast: 82, adr: 179, hsPct: 29, fk: 5, fd: 2 },
          { playerId: 'narrate', teamId: 'sen', agent: 'Sova', rating: 1.22, acs: 234, kills: 19, deaths: 13, assists: 8, kast: 86, adr: 151, hsPct: 26, fk: 2, fd: 1 },
          { playerId: 'bang', teamId: 'sen', agent: 'Omen', rating: 1.14, acs: 205, kills: 16, deaths: 13, assists: 11, kast: 77, adr: 132, hsPct: 31, fk: 1, fd: 2 },
          { playerId: 'johnqt', teamId: 'sen', agent: 'Cypher', rating: 1.11, acs: 196, kills: 15, deaths: 12, assists: 6, kast: 77, adr: 128, hsPct: 27, fk: 2, fd: 1 },
          { playerId: 'zellsis', teamId: 'sen', agent: 'Breach', rating: 1.03, acs: 181, kills: 13, deaths: 14, assists: 12, kast: 73, adr: 119, hsPct: 24, fk: 1, fd: 2 },
          { playerId: 'jawgemo', teamId: 'g2', agent: 'Yoru', rating: 1.16, acs: 241, kills: 18, deaths: 17, assists: 4, kast: 68, adr: 155, hsPct: 25, fk: 4, fd: 3 },
          { playerId: 'trent', teamId: 'g2', agent: 'Sova', rating: 1.08, acs: 204, kills: 15, deaths: 16, assists: 7, kast: 73, adr: 139, hsPct: 28, fk: 1, fd: 2 },
          { playerId: 'leaf', teamId: 'g2', agent: 'Cypher', rating: 1.01, acs: 192, kills: 14, deaths: 17, assists: 3, kast: 68, adr: 129, hsPct: 26, fk: 2, fd: 2 },
          { playerId: 'valyn', teamId: 'g2', agent: 'Omen', rating: 0.96, acs: 179, kills: 12, deaths: 18, assists: 9, kast: 68, adr: 116, hsPct: 24, fk: 1, fd: 2 },
          { playerId: 'jonahp', teamId: 'g2', agent: 'Breach', rating: 0.89, acs: 154, kills: 10, deaths: 18, assists: 10, kast: 64, adr: 104, hsPct: 22, fk: 0, fd: 2 },
        ],
      },
      {
        mapNumber: 2,
        mapName: 'Ascent',
        pickedByTeamId: 'g2',
        scoreA: 10,
        scoreB: 13,
        halfScores: { teamAHalf1: 5, teamBHalf1: 7, teamAHalf2: 5, teamBHalf2: 6 },
        rounds: makeRounds('sen', 'g2', 10, 13, {
          7: 'Ace by jawgemo',
          16: '1v2 Post-plant by valyn',
        }),
        playerStats: [
          { playerId: 'jawgemo', teamId: 'g2', agent: 'Jett', rating: 1.38, acs: 286, kills: 25, deaths: 15, assists: 3, kast: 78, adr: 184, hsPct: 28, fk: 6, fd: 2 },
          { playerId: 'trent', teamId: 'g2', agent: 'Sova', rating: 1.24, acs: 238, kills: 19, deaths: 13, assists: 9, kast: 83, adr: 156, hsPct: 30, fk: 2, fd: 1 },
          { playerId: 'leaf', teamId: 'g2', agent: 'Killjoy', rating: 1.18, acs: 221, kills: 18, deaths: 14, assists: 4, kast: 78, adr: 144, hsPct: 27, fk: 2, fd: 2 },
          { playerId: 'valyn', teamId: 'g2', agent: 'Omen', rating: 1.12, acs: 198, kills: 15, deaths: 14, assists: 11, kast: 78, adr: 129, hsPct: 25, fk: 1, fd: 1 },
          { playerId: 'jonahp', teamId: 'g2', agent: 'KAY/O', rating: 1.05, acs: 184, kills: 13, deaths: 15, assists: 13, kast: 74, adr: 121, hsPct: 24, fk: 1, fd: 2 },
          { playerId: 'zekken', teamId: 'sen', agent: 'Jett', rating: 1.14, acs: 239, kills: 19, deaths: 18, assists: 4, kast: 70, adr: 153, hsPct: 26, fk: 4, fd: 4 },
          { playerId: 'narrate', teamId: 'sen', agent: 'Sova', rating: 1.06, acs: 201, kills: 15, deaths: 17, assists: 6, kast: 74, adr: 135, hsPct: 24, fk: 1, fd: 2 },
          { playerId: 'bang', teamId: 'sen', agent: 'Omen', rating: 1.01, acs: 187, kills: 14, deaths: 17, assists: 8, kast: 70, adr: 124, hsPct: 28, fk: 1, fd: 2 },
          { playerId: 'johnqt', teamId: 'sen', agent: 'Killjoy', rating: 0.98, acs: 176, kills: 13, deaths: 18, assists: 5, kast: 70, adr: 118, hsPct: 25, fk: 1, fd: 2 },
          { playerId: 'zellsis', teamId: 'sen', agent: 'KAY/O', rating: 0.91, acs: 159, kills: 10, deaths: 20, assists: 11, kast: 65, adr: 109, hsPct: 22, fk: 1, fd: 2 },
        ],
      },
    ],
  },
  {
    id: 'match-sen-loud-kickoff',
    tournamentId: 'americas-kickoff-2027',
    roundLabel: 'Upper Bracket Semifinal',
    teamAId: 'sen',
    teamBId: 'loud',
    scoreA: 2,
    scoreB: 1,
    bestOf: 3,
    status: 'completed',
    scheduledAt: '2026-12-11T20:00:00Z',
    vodUrl: 'https://youtube.com/@valorantesports',
    vetoes: [
      { order: 1, teamId: 'sen', action: 'Ban', map: 'Ascent' },
      { order: 2, teamId: 'loud', action: 'Ban', map: 'Abyss' },
      { order: 3, teamId: 'sen', action: 'Pick', map: 'Lotus' },
      { order: 4, teamId: 'loud', action: 'Pick', map: 'Bind' },
      { order: 5, teamId: 'Decider', action: 'Decider', map: 'Haven' },
    ],
    maps: [
      {
        mapNumber: 1,
        mapName: 'Lotus',
        pickedByTeamId: 'sen',
        scoreA: 13,
        scoreB: 7,
        halfScores: { teamAHalf1: 8, teamBHalf1: 4, teamAHalf2: 5, teamBHalf2: 3 },
        rounds: makeRounds('sen', 'loud', 13, 7),
        playerStats: [
          { playerId: 'zekken', teamId: 'sen', agent: 'Raze', rating: 1.31, acs: 268, kills: 21, deaths: 12, assists: 4, kast: 80, adr: 171, hsPct: 28, fk: 5, fd: 2 },
          { playerId: 'narrate', teamId: 'sen', agent: 'Fade', rating: 1.20, acs: 229, kills: 17, deaths: 11, assists: 9, kast: 85, adr: 147, hsPct: 25, fk: 2, fd: 1 },
        ],
      },
      {
        mapNumber: 2,
        mapName: 'Bind',
        pickedByTeamId: 'loud',
        scoreA: 9,
        scoreB: 13,
        halfScores: { teamAHalf1: 5, teamBHalf1: 7, teamAHalf2: 4, teamBHalf2: 6 },
        rounds: makeRounds('sen', 'loud', 9, 13),
        playerStats: [],
      },
      {
        mapNumber: 3,
        mapName: 'Haven',
        scoreA: 13,
        scoreB: 10,
        halfScores: { teamAHalf1: 6, teamBHalf1: 6, teamAHalf2: 7, teamBHalf2: 4 },
        rounds: makeRounds('sen', 'loud', 13, 10),
        playerStats: [],
      },
    ],
  },
  {
    id: 'match-fnc-th-emea',
    tournamentId: 'emea-kickoff-2027',
    roundLabel: 'Upper Bracket Final',
    teamAId: 'fnc',
    teamBId: 'th',
    scoreA: 1,
    scoreB: 0,
    bestOf: 5,
    status: 'live',
    scheduledAt: '2026-12-13T16:30:00Z',
    streamUrl: 'https://twitch.tv/valorant_emea',
    vetoes: [
      { order: 1, teamId: 'fnc', action: 'Ban', map: 'Sunset' },
      { order: 2, teamId: 'th', action: 'Ban', map: 'Haven' },
      { order: 3, teamId: 'fnc', action: 'Pick', map: 'Lotus' },
      { order: 4, teamId: 'th', action: 'Pick', map: 'Abyss' },
      { order: 5, teamId: 'Decider', action: 'Decider', map: 'Bind' },
    ],
    maps: [
      {
        mapNumber: 1,
        mapName: 'Lotus',
        pickedByTeamId: 'fnc',
        scoreA: 13,
        scoreB: 8,
        halfScores: { teamAHalf1: 8, teamBHalf1: 4, teamAHalf2: 5, teamBHalf2: 4 },
        rounds: makeRounds('fnc', 'th', 13, 8, {
          9: '1v3 Clutch by Alfajer',
          15: '4K by kaajak',
        }),
        playerStats: [
          { playerId: 'alfajer', teamId: 'fnc', agent: 'Killjoy', rating: 1.36, acs: 274, kills: 22, deaths: 12, assists: 3, kast: 81, adr: 175, hsPct: 33, fk: 3, fd: 1 },
          { playerId: 'kaajak', teamId: 'fnc', agent: 'Raze', rating: 1.25, acs: 258, kills: 20, deaths: 14, assists: 5, kast: 76, adr: 164, hsPct: 29, fk: 5, fd: 2 },
          { playerId: 'chronicle', teamId: 'fnc', agent: 'Viper', rating: 1.19, acs: 218, kills: 16, deaths: 12, assists: 10, kast: 86, adr: 144, hsPct: 28, fk: 2, fd: 1 },
          { playerId: 'crashies', teamId: 'fnc', agent: 'Fade', rating: 1.09, acs: 192, kills: 14, deaths: 13, assists: 11, kast: 81, adr: 129, hsPct: 26, fk: 1, fd: 2 },
          { playerId: 'boaster', teamId: 'fnc', agent: 'Omen', rating: 1.04, acs: 176, kills: 12, deaths: 13, assists: 13, kast: 76, adr: 114, hsPct: 24, fk: 1, fd: 2 },
        ],
      },
    ],
  },
  {
    id: 'match-geng-prx-pacific',
    tournamentId: 'pacific-kickoff-2027',
    roundLabel: 'Upper Bracket Final',
    teamAId: 'geng',
    teamBId: 'prx',
    scoreA: 3,
    scoreB: 1,
    bestOf: 5,
    status: 'completed',
    scheduledAt: '2026-12-09T10:00:00Z',
    vodUrl: 'https://youtube.com/@valorantpacific',
    vetoes: [
      { order: 1, teamId: 'geng', action: 'Ban', map: 'Bind' },
      { order: 2, teamId: 'prx', action: 'Ban', map: 'Abyss' },
      { order: 3, teamId: 'geng', action: 'Pick', map: 'Lotus' },
      { order: 4, teamId: 'prx', action: 'Pick', map: 'Split' },
    ],
    maps: [
      {
        mapNumber: 1,
        mapName: 'Lotus',
        pickedByTeamId: 'geng',
        scoreA: 13,
        scoreB: 6,
        halfScores: { teamAHalf1: 9, teamBHalf1: 3, teamAHalf2: 4, teamBHalf2: 3 },
        rounds: makeRounds('geng', 'prx', 13, 6, { 5: '4K Operator by t3xture' }),
        playerStats: [
          { playerId: 't3xture', teamId: 'geng', agent: 'Jett', rating: 1.42, acs: 294, kills: 23, deaths: 10, assists: 3, kast: 84, adr: 186, hsPct: 30, fk: 6, fd: 1 },
          { playerId: 'karon', teamId: 'geng', agent: 'Omen', rating: 1.24, acs: 226, kills: 17, deaths: 11, assists: 9, kast: 89, adr: 148, hsPct: 32, fk: 1, fd: 1 },
          { playerId: 'forsaken', teamId: 'prx', agent: 'Breach', rating: 1.05, acs: 211, kills: 14, deaths: 15, assists: 6, kast: 68, adr: 139, hsPct: 28, fk: 2, fd: 2 },
          { playerId: 'jinggg', teamId: 'prx', agent: 'Raze', rating: 0.98, acs: 204, kills: 13, deaths: 16, assists: 3, kast: 63, adr: 134, hsPct: 25, fk: 3, fd: 4 },
        ],
      },
      {
        mapNumber: 2,
        mapName: 'Split',
        pickedByTeamId: 'prx',
        scoreA: 11,
        scoreB: 13,
        halfScores: { teamAHalf1: 5, teamBHalf1: 7, teamAHalf2: 6, teamBHalf2: 6 },
        rounds: makeRounds('geng', 'prx', 11, 13),
        playerStats: [],
      },
      {
        mapNumber: 3,
        mapName: 'Ascent',
        scoreA: 13,
        scoreB: 8,
        halfScores: { teamAHalf1: 8, teamBHalf1: 4, teamAHalf2: 5, teamBHalf2: 4 },
        rounds: makeRounds('geng', 'prx', 13, 8),
        playerStats: [],
      },
      {
        mapNumber: 4,
        mapName: 'Haven',
        scoreA: 13,
        scoreB: 10,
        halfScores: { teamAHalf1: 7, teamBHalf1: 5, teamAHalf2: 6, teamBHalf2: 5 },
        rounds: makeRounds('geng', 'prx', 13, 10),
        playerStats: [],
      },
    ],
  },
  {
    id: 'match-edg-fpx-china',
    tournamentId: 'china-kickoff-2027',
    roundLabel: 'Upper Bracket Final',
    teamAId: 'edg',
    teamBId: 'fpx',
    scoreA: 3,
    scoreB: 1,
    bestOf: 5,
    status: 'completed',
    scheduledAt: '2026-12-10T11:00:00Z',
    vetoes: [],
    maps: [
      {
        mapNumber: 1,
        mapName: 'Sunset',
        scoreA: 13,
        scoreB: 9,
        halfScores: { teamAHalf1: 7, teamBHalf1: 5, teamAHalf2: 6, teamBHalf2: 4 },
        rounds: makeRounds('edg', 'fpx', 13, 9, { 14: '1v3 Clutch by CHICHOO' }),
        playerStats: [
          { playerId: 'zmjjkk', teamId: 'edg', agent: 'Neon', rating: 1.37, acs: 284, kills: 24, deaths: 14, assists: 4, kast: 77, adr: 179, hsPct: 28, fk: 6, fd: 2 },
          { playerId: 'chichoo', teamId: 'edg', agent: 'Viper', rating: 1.26, acs: 232, kills: 19, deaths: 11, assists: 8, kast: 86, adr: 151, hsPct: 31, fk: 2, fd: 1 },
        ],
      },
    ],
  },
  {
    id: 'match-mxs-sr-pi',
    tournamentId: 'americas-playins-1',
    roundLabel: 'UB Semifinal',
    teamAId: 'mxs',
    teamBId: 'sr',
    scoreA: 2,
    scoreB: 1,
    bestOf: 3,
    status: 'completed',
    scheduledAt: '2026-12-12T21:00:00Z',
    vetoes: [],
    maps: [
      {
        mapNumber: 1,
        mapName: 'Haven',
        scoreA: 13,
        scoreB: 11,
        halfScores: { teamAHalf1: 6, teamBHalf1: 6, teamAHalf2: 7, teamBHalf2: 5 },
        rounds: makeRounds('mxs', 'sr', 13, 11),
        playerStats: [
          { playerId: 'florescent', teamId: 'sr', agent: 'Jett', rating: 1.33, acs: 281, kills: 25, deaths: 17, assists: 3, kast: 75, adr: 182, hsPct: 32, fk: 6, fd: 3 },
        ],
      },
    ],
  },
  {
    id: 'match-ge-zeta-pi',
    tournamentId: 'pacific-playins-1',
    roundLabel: 'UB Final',
    teamAId: 'ge',
    teamBId: 'zeta',
    scoreA: 0,
    scoreB: 0,
    bestOf: 3,
    status: 'upcoming',
    scheduledAt: '2026-12-14T11:30:00Z',
    streamUrl: 'https://twitch.tv/valorant_pacific',
    vetoes: [],
    maps: [],
  },
  {
    id: 'match-prx-th-seoul',
    tournamentId: 'masters-seoul-2027',
    roundLabel: 'Swiss Round 2 (1-0)',
    teamAId: 'prx',
    teamBId: 'th',
    scoreA: 2,
    scoreB: 1,
    bestOf: 3,
    status: 'completed',
    scheduledAt: '2027-02-20T09:00:00Z',
    vetoes: [],
    maps: [],
  },
];
