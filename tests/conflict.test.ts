import { describe, expect, it } from 'vitest';
import { standings } from '../src/engine/game';
import { magnateScore, poolStrength, strength } from '../src/engine/rules';
import type { Commitment, GameState, HouseId, Phase, Role } from '../src/engine/types';
import { all, benefit, grant, holdSejm, law, newGame, step, totalDeputies, type Moves } from './helpers';

const commit = (banners = 0, cardIds: string[] = [], ducats = 0): Commitment => ({ banners, cardIds, ducats });

/** Game right before declarations in the given sejm, with equal empty-handed magnates. */
function ready(phase: Phase = 'rokoszDeclare', sejm = 4): GameState {
  const s = newGame();
  s.sejm = sejm;
  s.era = 2;
  s.phase = phase;
  s.waitingFor = phase === 'rokoszDeclare' ? [...s.houses] : ['king'];
  return s;
}

function rokosz(s: GameState, initiators: HouseId[], joined: HouseId[], defending: HouseId[], commits: Partial<Record<Role, Commitment>>): GameState {
  let g = step(s, Object.fromEntries(s.houses.map((h) => [h, { kind: 'declare', declare: initiators.includes(h) }])));
  const side = (h: HouseId) => (joined.includes(h) ? 'join' : defending.includes(h) ? 'defend' : 'neutral');
  g = step(g, Object.fromEntries(g.houses.map((h) => [h, { kind: 'side', side: side(h) }])));
  return step(g, commitMoves(g, commits));
}

function zamach(s: GameState, commits: Partial<Record<Role, Commitment>>): GameState {
  const g = step(s, { king: { kind: 'declare', declare: true } });
  return step(g, commitMoves(g, commits));
}

function commitMoves(g: GameState, commits: Partial<Record<Role, Commitment>>): Moves {
  return Object.fromEntries(g.waitingFor.map((r) => [r, { kind: 'commit', commit: commits[r] ?? commit() }]));
}

describe('order of declarations', () => {
  it('comes after settlement and before mustering: a rokosz in sejms 4 and 5, a zamach from sejm 3 on', () => {
    const at = (sejm: number) => {
      const s = newGame();
      s.sejm = sejm;
      return step(holdSejm(s, { laws: ['II.2', 'II.3'] })).phase;
    };
    expect([1, 2, 3, 4, 5, 6].map(at)).toEqual(['muster', 'muster', 'zamachDeclare', 'rokoszDeclare', 'rokoszDeclare', 'zamachDeclare']);
  });

  it('makes everybody who declares a co-initiator and allows a zamach after a lost rokosz', () => {
    const s = ready();
    s.king.banners = 80;
    let g = step(s, Object.fromEntries(s.houses.map((h) => [h, { kind: 'declare', declare: h === 'potocki' || h === 'lubomirski' }])));
    expect(g.conflict!.initiators).toEqual(['potocki', 'lubomirski']);
    expect(g.phase).toBe('rokoszSides');
    expect(g.waitingFor).toEqual(['radziwill', 'czartoryski']);
    g = step(step(g, all(g, { kind: 'side', side: 'neutral' })), { king: { kind: 'commit', commit: commit(40) } });
    expect(g.phase).toBe('conflictResult');
    expect(g.houses.filter((h) => g.magnates[h]!.eliminated)).toEqual(['potocki', 'lubomirski']);
    g = step(step(g), { king: { kind: 'declare', declare: true } });
    expect(g.conflict!.type).toBe('zamach');
    expect(g.conflict!.defenders).toEqual(['radziwill', 'czartoryski']);
  });

  it('skips the choice of sides when everybody declares, and a defeat leaves the king alone', () => {
    const s = ready();
    s.king.banners = 80;
    let g = step(s, all(s, { kind: 'declare', declare: true }));
    expect(g.phase).toBe('conflictCommit');
    g = step(step(g, commitMoves(g, { king: commit(80) })));
    expect(g.phase).toBe('gameOver');
    expect(g.result).toMatchObject({ winner: 'king', reason: 'noRivals' });
    expect(g.result!.standings.map((x) => x.place)).toEqual([1, 2, 2, 2, 2]);
    expect(totalDeputies(g)).toBe(100);
  });
});

describe('strength', () => {
  it('adds law bonuses to the king', () => {
    const s = newGame();
    s.king.track = 10;
    s.directives = [law('I.1'), law('II.3'), law('III.6')];
    expect(strength(s, 'king', commit(6, [], 4))).toMatchObject({ banners: 6, deputies: 3, ducats: 1, track: 3, special: 9, total: 22 });
  });

  it('counts limited cards only in their own conflict', () => {
    const s = newGame();
    const m = s.magnates.potocki!;
    m.played = [benefit('O5'), benefit('S5'), benefit('O1')];
    const all = commit(0, m.played.map((c) => c.id));
    expect(strength(s, 'potocki', all, { rokoszanin: true }).hidden).toBe(9);
    expect(strength(s, 'potocki', all, { zamachDefense: true }).hidden).toBe(7);
    expect(strength(s, 'potocki', all).hidden).toBe(4);
  });

  it('switches the great mace off after II.1', () => {
    const s = newGame();
    s.magnates.potocki!.grants = [grant('Buława wielka')];
    expect(strength(s, 'potocki', commit()).special).toBe(2);
    s.directives = [law('II.1')];
    expect(strength(s, 'potocki', commit()).special).toBe(0);
  });

  it('gives rebels one shared strength per 3 deputies in the pool', () => {
    const s = ready();
    s.pool = 12;
    s.king.deputies += 13;
    expect(poolStrength(s)).toBe(4);
    const g = rokosz(s, ['radziwill'], [], [], { radziwill: commit(2) });
    expect(g.conflict!.strengths!.radziwill).toBe(2 + 5);
    expect(g.conflict!.attackPower).toBe(2 + 5 + 4);
  });
});

describe('lost rokosz', () => {
  const lost = () => {
    const s = ready();
    s.king.banners = 80;
    s.magnates.potocki!.hand = [benefit('O1')];
    s.magnates.potocki!.played = [benefit('S2')];
    s.magnates.lubomirski!.played = [benefit('M1')];
    s.magnates.lubomirski!.grants = [grant('Kasztelania')];
    return rokosz(s, ['radziwill'], ['potocki'], ['lubomirski'], {
      king: commit(80),
      potocki: commit(3, ['b-O1-0', 'b-S2-0'], 6),
      lubomirski: commit(2, ['b-M1-0']),
    });
  };

  it('eliminates the initiator and keeps those who joined', () => {
    const g = lost();
    expect(g.conflict!.attackerWon).toBe(false);
    expect(g.magnates.radziwill).toMatchObject({ eliminated: true, deputies: 0, ducats: 0 });
    expect(g.magnates.potocki!.eliminated).toBe(false);
    expect(g.result).toBeNull();
    expect(totalDeputies(g)).toBe(100);
  });

  it('charges those who joined and returns the defender his cards with their reserve', () => {
    const g = lost();
    expect(g.magnates.potocki).toMatchObject({ hand: [{ code: 'O1' }], played: [], ducats: 2, banners: 1, esteemTokens: -2 });
    expect(g.magnates.lubomirski!.esteemTokens).toBe(-1);
    expect(g.magnates.lubomirski!.played).toMatchObject([{ code: 'M1', reserve: 3 }]);
  });
});

describe('commitment in a rokosz', () => {
  it('sends all visible banners of those who joined and keeps foreign cards in hand for initiators only', () => {
    const s = ready();
    for (const h of ['radziwill', 'potocki'] as const) Object.assign(s.magnates[h]!, { banners: 6, hand: [benefit('O1')] });
    const g = rokosz(s, ['radziwill'], ['potocki'], [], { radziwill: commit(2, ['b-O1-0']), potocki: commit(0, ['b-O1-0']) });
    expect(g.conflict!.commits.radziwill).toEqual(commit(2, ['b-O1-0']));
    expect(g.conflict!.commits.potocki).toEqual(commit(6));
  });
});

describe('won rokosz', () => {
  /** Radziwiłł leads with 10 + 5 for deputies = 15 strength and a pool worth 4; Potocki joins. */
  const won = (joinerBanners: number, setUp: (s: GameState) => void = () => {}, defending: HouseId[] = []) => {
    const s = ready();
    s.king.banners = 0;
    s.pool = 12;
    s.king.deputies += 13;
    for (const h of s.houses) Object.assign(s.magnates[h]!, { ducats: 0, banners: 0 });
    s.magnates.radziwill!.banners = 10;
    s.magnates.potocki!.banners = joinerBanners;
    setUp(s);
    return rokosz(s, ['radziwill'], ['potocki'], defending, { radziwill: commit(10) });
  };

  it('counts the pool for the initiator when the rebels compare their strength', () => {
    const initiator = won(13);
    expect(initiator.conflict!.strengths).toMatchObject({ radziwill: 15, potocki: 18 });
    expect(initiator.conflict!.poolStrength).toBe(4);
    expect(initiator.result).toMatchObject({ reason: 'rokoszWon', winners: ['radziwill'] });
    expect(won(15).result!.winners).toEqual(['potocki']);
  });

  it('settles a tie by Esteem and shares first place when that is equal too', () => {
    expect(won(14, (s) => (s.magnates.potocki!.esteemTokens = 1)).result!.winners).toEqual(['potocki']);
    const shared = won(14).result!;
    expect(shared.winners).toEqual(['radziwill', 'potocki']);
    expect(shared.standings.map((x) => x.place)).toEqual([1, 1, 3, 3, 5]);
  });

  it('ranks joined and neutral magnates by Esteem alone, then the defenders, then the king', () => {
    const g = won(
      5,
      (s) => {
        s.magnates.potocki!.esteemTokens = 5;
        s.magnates.czartoryski!.esteemTokens = 6;
        Object.assign(s.magnates.lubomirski!, { esteemTokens: 12, grants: [grant('Kasztelania')] });
      },
      ['lubomirski'],
    );
    expect(g.result!.standings.map((x) => [x.role, x.score, x.place])).toEqual([
      ['radziwill', 3, 1],
      ['czartoryski', 9, 2],
      ['potocki', 8, 3],
      ['lubomirski', 15, 4],
      ['king', 0, 5],
    ]);
  });

  it('returns committed cards with the reserve that was not spent on the quick muster', () => {
    const s = ready();
    s.king.banners = 0;
    s.magnates.radziwill!.played = [benefit('O4')];
    s.magnates.potocki!.played = [benefit('O4', 1)];
    s.magnates.potocki!.grants = [grant('Kasztelania')];
    const g = rokosz(s, ['radziwill'], [], ['potocki'], {
      radziwill: commit(4, ['b-O4-0'], 3),
      potocki: commit(0, ['b-O4-1'], 6 + 2),
    });
    expect(g.conflict!.attackerWon).toBe(true);
    expect(g.conflict!.strengths!.potocki).toBe(3 + 2);
    expect(g.magnates.radziwill).toMatchObject({ ducats: 10, played: [{ code: 'O4', reserve: 3 }] });
    expect(g.magnates.potocki).toMatchObject({ ducats: 8 - 2, played: [{ code: 'O4', reserve: 0 }] });
  });

  it('counts a foreign card committed from the hand as played, with its negative Esteem', () => {
    const s = ready();
    s.king.banners = 0;
    s.magnates.radziwill!.hand = [benefit('O1'), benefit('S1')];
    const before = magnateScore(s.magnates.radziwill!).total;
    const g = rokosz(s, ['radziwill'], [], [], { radziwill: commit(4, ['b-O1-0']) });
    expect(g.result!.winners).toEqual(['radziwill']);
    expect(g.magnates.radziwill).toMatchObject({ hand: [{ code: 'S1' }], played: [{ code: 'O1' }] });
    expect(magnateScore(g.magnates.radziwill!).total).toBe(before - 2);
  });
});

describe('zamach', () => {
  it('keeps the negative Esteem of committed cards and rewards the greatest sacrifice', () => {
    const s = ready('zamachDeclare');
    s.king.banners = 0;
    s.magnates.potocki!.played = [benefit('O1')];
    s.magnates.lubomirski!.played = [benefit('S3')];
    s.magnates.radziwill!.ducats = 12;
    for (const h of s.houses) s.magnates[h]!.banners = 10;
    const g = zamach(s, { potocki: commit(0, ['b-O1-0']), lubomirski: commit(0, ['b-S3-0']), radziwill: commit(0, [], 8) });
    expect(g.result!.reason).toBe('zamachLost');
    expect(g.conflict!.commits.potocki!.banners).toBe(10);
    expect(g.magnates.potocki).toMatchObject({ played: [], esteemTokens: -2 });
    expect(g.magnates.lubomirski).toMatchObject({ played: [], esteemTokens: 0 });
    expect(g.conflict!.heroes).toEqual(['radziwill']);
    expect(g.magnates.radziwill!.esteemTokens).toBe(3);
    expect(g.result!.standings.at(-1)!.role).toBe('king');
  });
});

describe('standings', () => {
  it('breaks ties against the king and then by fewer grants, otherwise shares the place', () => {
    const s = newGame();
    s.king.track = 10;
    for (const h of s.houses) Object.assign(s.magnates[h]!, { ducats: 0, esteemTokens: 7 });
    s.magnates.radziwill!.grants = [grant('Dzierżawa królewszczyzny')];
    const places = standings(s, 'freedom').map((x) => [x.role, x.place]);
    expect(places).toEqual([['potocki', 1], ['czartoryski', 1], ['lubomirski', 1], ['radziwill', 4], ['king', 5]]);
  });

  it('puts the leader of a lost rokosz last, except behind a king who lost a zamach', () => {
    const s = newGame();
    s.magnates.radziwill!.eliminated = true;
    expect(standings(s, 'freedom').at(-1)!.role).toBe('radziwill');
    expect(standings(s, 'zamachLost').slice(-2).map((x) => x.role)).toEqual(['radziwill', 'king']);
  });
});
