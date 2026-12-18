import { describe, expect, it } from 'vitest';
import { effectiveResistance } from '../src/engine/rules';
import { grant, holdSejm, law, newGame, step, totalDeputies, until } from './helpers';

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

  /** Sejm 2 at the agenda step after I.1 and I.2 failed in sejm 1. */
  const secondSejm = () => {
    const blocked = holdSejm(newGame(), { laws: ['I.1', 'I.2'], against: { radziwill: [0, 1], potocki: [0, 1], czartoryski: [0, 1] } });
    return until(blocked, 'agenda');
  };
  const pick = (s: ReturnType<typeof secondSejm>, codes: string[]) =>
    step(s, { king: { kind: 'agenda', keep: codes.map((c) => s.agendaOptions.findIndex((l) => l.code === c)) } }).agenda.map((l) => l.code);

  it('allows at most one returning law while a new one is left', () => {
    const s = secondSejm();
    expect(s.sejm).toBe(2);
    expect(s.returningLawIds).toEqual(['I1', 'I2']);
    expect(pick(s, ['I.1', 'I.2'])).toEqual(['I.1', 'I.4']);
    expect(pick(s, ['I.2', 'I.5'])).toEqual(['I.2', 'I.5']);
    const noNew = structuredClone(s);
    noNew.agendaOptions = noNew.agendaOptions.filter((l) => noNew.returningLawIds.includes(l.id));
    noNew.lawsLeft[1] = [...noNew.agendaOptions];
    expect(pick(noNew, ['I.2', 'I.1'])).toEqual(['I.2', 'I.1']);
  });

  it('lets the king propose III.6 without III.5 and makes it cheaper after I.1 and III.5', () => {
    const s = newGame();
    Object.assign(s, { sejm: 5, era: 3 });
    expect(until(s, 'agenda').agendaOptions.map((l) => l.code)).toEqual(['III.1', 'III.2', 'III.3', 'III.5', 'III.6']);
    expect(effectiveResistance(s, law('III.6'))).toBe(16);
    s.directives = [law('I.1'), law('III.5')];
    expect(effectiveResistance(s, law('III.6'))).toBe(8);
  });

  it('refuses a law with an unmet requirement', () => {
    let s = newGame();
    s.lawsLeft[1] = [{ ...law('I.2'), requires: 'I.1' }, law('I.3'), law('I.4')];
    s = until(s, 'agenda');
    expect(s.agendaOptions.map((l) => l.code)).toEqual(['I.3', 'I.4']);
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

  it('removes one law per sejm, the holder closest to the king first, and does not make it a returning law', () => {
    const s = withStaffs(1);
    expect(s.returningLawIds).toEqual([]);
    expect(s.agenda.map((l) => l.code)).toEqual(['I.2']);
    expect(s.lawsLeft[1].map((l) => l.code)).toEqual(['I.1', 'I.3', 'I.4', 'I.5']);
  });

  it('drops the law for good in the second sejm of an era', () => {
    expect(withStaffs(2).lawsLeft[1].map((l) => l.code)).toEqual(['I.3', 'I.4', 'I.5']);
  });
});
