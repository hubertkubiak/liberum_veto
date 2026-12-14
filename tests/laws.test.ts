import { describe, expect, it } from 'vitest';
import { effectiveResistance } from '../src/engine/rules';
import type { HouseId } from '../src/engine/types';
import { all, grant, holdSejm, law, newGame, step, totalDeputies, until } from './helpers';

describe('agenda', () => {
  it('lets the king propose any unconsidered law of the era, also the last one in the second sejm', () => {
    let s = newGame();
    Object.assign(s, { sejm: 4, era: 2 });
    s = until(s, 'agenda');
    expect(s.agendaOptions.map((l) => l.code)).toEqual(['II.1', 'II.2', 'II.3', 'II.4', 'II.5', 'II.6']);
    s = step(s, { king: { kind: 'agenda', keep: [5, 0] } });
    expect(s.agenda.map((l) => l.code)).toEqual(['II.6', 'II.1']);
    expect(s.lawsLeft[2].map((l) => l.code)).toEqual(['II.2', 'II.3', 'II.4', 'II.5']);
  });

  it('opens III.6 in sejm 6 once III.5 passed in sejm 5', () => {
    const optionsAfter = (against: Partial<Record<HouseId, number[]>>) => {
      const start = newGame();
      Object.assign(start, { sejm: 5, era: 3 });
      start.lawsLeft[3] = start.lawsLeft[3].filter((l) => l.code !== 'III.4' && l.code !== 'III.5');
      const s = until(holdSejm(start, { laws: ['III.4', 'III.5'], against }), 'agenda', (g) => all(g, { kind: 'declare', declare: false }));
      expect(s.sejm).toBe(6);
      return s.agendaOptions.map((l) => l.code);
    };
    expect(optionsAfter({})).toEqual(['III.1', 'III.2', 'III.3', 'III.6']);
    expect(optionsAfter({ radziwill: [1], potocki: [1], czartoryski: [1] })).toEqual(['III.1', 'III.2', 'III.3', 'III.5']);
  });

  it('refuses a law with an unmet requirement', () => {
    let s = newGame();
    s.lawsLeft[1] = [law('III.6'), law('I.2'), law('I.3')];
    s = until(s, 'agenda');
    expect(s.agendaOptions.map((l) => l.code)).toEqual(['I.2', 'I.3']);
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

  it('returns failed laws to the unconsidered ones and drops them at the end of the era', () => {
    const start = newGame();
    start.lawsLeft[1] = start.lawsLeft[1].slice(1);
    const s = holdSejm(start, { laws: ['I.1', 'II.4'], against: { radziwill: [0], potocki: [0], czartoryski: [0] } });
    expect(s.directives.map((l) => l.code)).toEqual(['II.4']);
    expect(s.lawsLeft[1].map((l) => l.code)).toEqual(['I.1', 'I.2', 'I.3', 'I.4', 'I.5']);
    expect(until(s, 'agenda').agendaOptions[0].code).toBe('I.1');
    expect(until(s, 'eraEnd').lawsLeft[1]).toEqual([]);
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
    expect(s.lawsLeft[1].map((l) => l.code)).toEqual(['I.1', 'I.3', 'I.4', 'I.5']);
  });

  it('drops the law for good in the second sejm of an era', () => {
    expect(withStaffs(2).lawsLeft[1].map((l) => l.code)).toEqual(['I.3', 'I.4', 'I.5']);
  });
});
