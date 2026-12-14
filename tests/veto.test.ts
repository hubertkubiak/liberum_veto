import { describe, expect, it } from 'vitest';
import { canVeto, vetoBanned, vetoCost } from '../src/engine/rules';
import { benefit, grant, holdSejm, law, newGame, step, totalDeputies, voteOn } from './helpers';

describe('voting law by law', () => {
  it('reveals the first result before the second vote', () => {
    const start = newGame();
    start.phase = 'negotiation';
    start.waitingFor = [];
    start.agenda = [law('I.1'), law('II.4')];
    let s = step(start);
    expect(s.phase).toBe('voting');
    s = step(s, { potocki: { kind: 'vote', yes: false } });
    expect(s.phase).toBe('reveal');
    expect(s.ballots).toHaveLength(1);
    expect(s.ballots[0].votes.potocki).toBe(false);
    s = step(s);
    expect([s.phase, s.voteIndex]).toEqual(['voting', 1]);
  });

  it('does not apply a law to the second vote of the same sejm', () => {
    const s = voteOn(newGame(), { laws: ['I.3', 'I.4'] });
    expect(s.ballots.map((b) => b.resistance)).toEqual([6, 9]);
  });

  it('lets the chancellor settle a tie', () => {
    const start = newGame();
    start.king.deputies = 15;
    for (const h of start.houses) start.magnates[h]!.deputies = 15;
    start.magnates.lubomirski!.grants = [grant('Pieczęć kanclerska')];
    start.envoy = { ...start.envoy!, resistanceMod: 11 };
    const setup = { laws: ['II.4', 'II.3'], against: { radziwill: [0], czartoryski: [0] } };
    expect(voteOn(start, { ...setup, moves: { lubomirski: { kind: 'tieBreak', pass: true } } }).ballots[0]).toMatchObject({
      za: 45,
      przeciw: 30,
      resistance: 15,
      passed: true,
      tieBreaker: 'lubomirski',
    });
    expect(voteOn(start, { ...setup, moves: { lubomirski: { kind: 'tieBreak', pass: false } } }).ballots[0].passed).toBe(false);
    start.magnates.lubomirski!.grants = [];
    expect(voteOn(start, setup).ballots[0]).toMatchObject({ passed: false });
  });
});

describe('veto', () => {
  it('charges both vetoers 5 and the next veto of the era 7', () => {
    const start = newGame();
    const s = holdSejm(start, { laws: ['I.1', 'I.2'], vetoers: ['radziwill', 'potocki'] });
    expect(s.magnates.radziwill!.ducats).toBe(start.magnates.radziwill!.ducats - 5);
    expect(s.magnates.potocki!.ducats).toBe(start.magnates.potocki!.ducats - 5);
    expect(vetoCost(s, 'radziwill')).toBe(7);
    expect(vetoCost(s, 'lubomirski')).toBe(5);
  });

  it('gives +1 Esteem for stopping an important law and -1 otherwise', () => {
    const tokens = (laws: string[], against = {}) =>
      holdSejm(newGame(), { laws, against, vetoers: ['radziwill'] }).magnates.radziwill!.esteemTokens;
    expect(tokens(['I.1', 'I.2'])).toBe(1);
    expect(tokens(['I.2', 'I.3'])).toBe(-1);
    // I.1 is on the agenda but would have failed.
    expect(tokens(['I.1', 'I.2'], { radziwill: [0], potocki: [0], czartoryski: [0] })).toBe(-1);
  });

  it('cancels laws, offers, track and blockade effects', () => {
    const start = newGame();
    const s = holdSejm(start, {
      laws: ['I.1', 'I.2'],
      against: { potocki: [0] },
      offers: { lubomirski: { grant: grant('Order Orła Białego'), check: 6 } },
      vetoers: ['radziwill'],
    });
    expect(s.king.track).toBe(0);
    expect(s.directives).toEqual([]);
    expect(s.king.deputies).toBe(start.king.deputies + 2);
    expect(s.pool).toBe(start.pool + 3 - 2);
    expect(s.magnates.potocki).toMatchObject({ deputies: 15, esteemTokens: 0 });
    expect(s.magnates.lubomirski!.grants).toEqual([]);
    expect(s.king.grantHand).toHaveLength(start.king.grantHand.length + 1);
    expect(totalDeputies(s)).toBe(100);
  });

  it('is unavailable after III.5 and during a border war with a military law', () => {
    const s = newGame();
    expect(canVeto(s, 'radziwill')).toBe(true);
    s.directives = [law('III.5')];
    expect(canVeto(s, 'radziwill')).toBe(false);
    expect(voteOn(s, { laws: ['I.1', 'I.2'] }).phase).toBe('settlement');
    s.directives = [];
    s.envoy = { ...s.envoy!, noVetoIfMilitaryOnAgenda: true };
    s.agenda = [law('I.1'), law('I.5')];
    expect(vetoBanned(s)).toBe(false);
    s.agenda = [law('I.1'), law('I.2')];
    expect(vetoBanned(s)).toBe(true);
  });

  it('lets royal protection cancel the ducat cost once', () => {
    const start = newGame();
    Object.assign(start.magnates.lubomirski!, { ducats: 0, grants: [grant('Protekcja królewska')] });
    const s = holdSejm(start, { laws: ['I.1', 'I.2'], vetoers: ['lubomirski'] });
    expect(s.magnates.lubomirski).toMatchObject({ ducats: 0, deputies: 12, esteemTokens: 1 });
    expect(canVeto(s, 'lubomirski')).toBe(false);
  });

  it('lets a magnate who lost an accepted offer discard the card, but not one who voted against', () => {
    const start = newGame();
    start.magnates.potocki!.hand = [benefit('O1')];
    start.magnates.czartoryski!.hand = [benefit('O5')];
    const s = holdSejm(start, {
      laws: ['I.1', 'I.2'],
      against: { czartoryski: [1] },
      vetoers: ['radziwill'],
      moves: { potocki: { kind: 'card', cardId: 'b-O1-0', discard: true }, czartoryski: { kind: 'card', cardId: 'b-O5-0', discard: true } },
    });
    expect(s.magnates.potocki).toMatchObject({ hand: [], played: [] });
    expect(s.magnates.czartoryski!.played.map((c) => c.code)).toEqual(['O5']);
  });
});
