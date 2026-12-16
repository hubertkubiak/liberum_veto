import { describe, expect, it } from 'vitest';
import { grant, holdSejm, newGame, step, totalDeputies, until } from './helpers';

const BLOCK = { radziwill: [0, 1], potocki: [0, 1], czartoryski: [0, 1] };

describe('settlement', () => {
  it('pays the blockade bonus once per era but takes a deputy every time', () => {
    const start = newGame();
    const first = holdSejm(start, { laws: ['I.1', 'I.2'], against: BLOCK });
    const second = holdSejm(first, { laws: ['I.4', 'I.5'], against: BLOCK });
    expect(first.magnates.potocki!.esteemTokens).toBe(1);
    expect(second.magnates.potocki!.esteemTokens).toBe(1);
    expect(second.magnates.potocki!.deputies).toBe(start.magnates.potocki!.deputies - 2);
    expect(totalDeputies(second)).toBe(100);
  });

  it('renews the bonus in the next era', () => {
    let s = newGame();
    s.magnates.potocki!.blockBonusThisEra = true;
    s = until(s, 'eraEnd');
    expect(s.magnates.potocki!.blockBonusThisEra).toBe(false);
  });

  it('moves the track by the laws passed, plus 1 for a successful sejm with four players only', () => {
    expect(holdSejm(newGame(), { laws: ['I.1', 'I.2'], against: BLOCK }).king.track).toBe(0);
    const one = holdSejm(newGame(), { laws: ['I.1', 'I.2'], against: { radziwill: [0], potocki: [0], czartoryski: [0] } });
    expect(one.king.track).toBe(2);
    expect(holdSejm(newGame(), { laws: ['I.1', 'I.2'] }).king.track).toBe(4 + 2);
    const four = newGame(1, 4);
    const block = Object.fromEntries(four.houses.map((h) => [h, [0, 1]]));
    expect(holdSejm(four, { laws: ['I.1', 'I.2'], against: block }).king.track).toBe(0);
    expect(holdSejm(four, { laws: ['I.1', 'I.2'] }).king.track).toBe(4 + 2 + 1);
  });

  it('takes granted banners from the king and deputies from the pool', () => {
    const start = newGame();
    start.pool = 2;
    start.king.deputies += 23;
    const s = holdSejm(start, {
      laws: ['II.4', 'II.5'],
      offers: { potocki: { grant: grant('Buława wielka'), check: 5 }, lubomirski: { grant: grant('Województwo'), check: 0 } },
    });
    expect(s.king.banners).toBe(start.king.banners - 3 + 9); // three court thresholds reached
    expect(s.magnates.potocki).toMatchObject({ banners: 6, deputies: 16, ducats: 13 });
    expect(s.magnates.lubomirski!.deputies).toBe(16);
    expect(s.pool).toBe(0);
  });

  it('does not let the king promise more banners than he has', () => {
    let s = until(newGame(), 'offers');
    s.king.banners = 3;
    s.king.grantHand = [grant('Buława polna', 0), grant('Buława polna', 1)];
    const [a, b] = s.king.grantHand;
    s = step(s, { king: { kind: 'offers', offers: { radziwill: { grantId: a.id, check: 1 }, potocki: { grantId: b.id, check: 2 } } } });
    expect(s.offers.radziwill!.grant!.id).toBe(a.id);
    expect(s.offers.potocki!.grant).toBeNull();
  });

  it('punishes a bad check with the track gained and three more', () => {
    const start = newGame();
    start.king.ducats = 0;
    start.king.track = 10;
    const s = holdSejm(start, { laws: ['II.3', 'II.5'], offers: { potocki: { grant: null, check: 5 } } });
    expect(s.king.track).toBe(7);
    expect(s.magnates.potocki!.esteemTokens).toBe(2);
  });
});
