import { describe, expect, it } from 'vitest';
import { effectiveResistance } from '../src/engine/rules';
import { grant, holdSejm, law, newGame, step, totalDeputies, until } from './helpers';

describe('agenda', () => {
  it('keeps the chosen order, returns the third law to the top and puts failed laws at the bottom', () => {
    let s = until(newGame(), 'agenda');
    s = step(s, { king: { kind: 'agenda', keep: [2, 0] } });
    expect(s.agenda.map((l) => l.code)).toEqual(['I.3', 'I.1']);
    expect(s.lawDecks[1].map((l) => l.code)).toEqual(['I.2', 'I.4', 'I.5']);
  });

  it('refuses a law with an unmet requirement', () => {
    let s = newGame();
    s.lawDecks[1] = [law('III.6'), law('I.2'), law('I.3')];
    s = until(s, 'agenda');
    s = step(s, { king: { kind: 'agenda', keep: [0, 1] } });
    expect(s.agenda.map((l) => l.code)).toEqual(['I.2', 'I.3']);
  });
});

describe('resistance', () => {
  it('adds envoy, KEN and chain modifiers and is capped by the pool', () => {
    const s = newGame();
    expect(effectiveResistance(s, law('I.4'))).toBe(9);
    s.directives = [law('I.3')];
    expect(effectiveResistance(s, law('I.4'))).toBe(6);
    s.directives.push(law('II.5'));
    expect(effectiveResistance(s, law('I.4'))).toBe(4);
    expect(effectiveResistance(s, law('II.3'))).toBe(1);
    s.envoy = { ...s.envoy!, resistanceMod: 3, militaryResistanceMod: -3 };
    expect(effectiveResistance(s, law('I.1'))).toBe(16);
    expect(effectiveResistance(s, law('I.4'))).toBe(4);
    s.pool = 2;
    expect(effectiveResistance(s, law('I.1'))).toBe(2);
  });
});

describe('passed laws', () => {
  it('rewards voters against I.1 and gives the king a grant card', () => {
    const before = newGame();
    const s = holdSejm(before, { laws: ['I.1', 'II.4'], against: { czartoryski: [0] } });
    expect(s.directives.map((l) => l.code)).toEqual(['I.1', 'II.4']);
    expect(s.magnates.czartoryski!.esteemTokens).toBe(1);
    expect(s.magnates.potocki!.esteemTokens).toBe(0);
    expect(s.king.ducats).toBe(before.king.ducats + 4);
    expect(s.king.grantHand).toHaveLength(before.king.grantHand.length + 2);
  });

  it('collects taxes by full groups of deputies, limited by the purse', () => {
    const start = newGame();
    start.magnates.lubomirski!.ducats = 1;
    const s = holdSejm(start, { laws: ['III.2', 'I.3'] });
    // 15 deputies: 3 ducats for III.2, then 2 for I.3.
    expect(s.magnates.radziwill!.ducats).toBe(10 - 3 - 2);
    expect(s.magnates.lubomirski!.ducats).toBe(0);
    expect(s.king.ducats).toBe(start.king.ducats + 5 + 5 + 5 + 1);
  });

  it('takes a banner from mace holders and returns a quarter of deputies to the pool', () => {
    const start = newGame();
    start.magnates.potocki!.grants = [grant('Buława polna')];
    const s = holdSejm(start, { laws: ['II.1', 'III.3'] });
    expect(s.magnates.potocki!.banners).toBe(2);
    expect(s.king.banners).toBe(start.king.banners + 1);
    expect(s.magnates.potocki!.deputies).toBe(12);
    expect(s.pool).toBe(start.pool + 4 * 3);
    expect(totalDeputies(s)).toBe(100);
  });

  it('puts failed laws under the deck of the era', () => {
    const start = newGame();
    const s = holdSejm(start, { laws: ['I.1', 'II.4'], against: { radziwill: [0], potocki: [0], czartoryski: [0] } });
    expect(s.directives.map((l) => l.code)).toEqual(['II.4']);
    expect(s.lawDecks[1].at(-1)!.code).toBe('I.1');
  });
});

describe("marshal's staff", () => {
  function withStaffs(sejm: number) {
    let s = until(newGame(), 'agenda');
    s.sejm = sejm;
    s.magnates.potocki!.grants = [grant('Laska marszałkowska', 0)];
    s.magnates.lubomirski!.grants = [grant('Laska marszałkowska', 1)];
    s = step(s, { king: { kind: 'agenda', keep: [0, 1] } });
    expect(s.phase).toBe('marshal');
    expect(s.waitingFor).toEqual(['potocki', 'lubomirski']);
    return step(s, { potocki: { kind: 'marshal', removeId: 'I1' }, lubomirski: { kind: 'marshal', removeId: 'I2' } });
  }

  it('removes one law per sejm, the holder closest to the king first', () => {
    const s = withStaffs(1);
    expect(s.agenda.map((l) => l.code)).toEqual(['I.2']);
    expect(s.lawDecks[1].map((l) => l.code)).toEqual(['I.1', 'I.3', 'I.4', 'I.5']);
  });

  it('drops the law for good in the second sejm of an era', () => {
    expect(withStaffs(2).lawDecks[1].map((l) => l.code)).toEqual(['I.3', 'I.4', 'I.5']);
  });
});
