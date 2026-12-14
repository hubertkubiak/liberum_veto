import { describe, expect, it } from 'vitest';
import { ENVOYS } from '../src/engine/data';
import { maxMuster, musterCost, upkeep } from '../src/engine/rules';
import type { Moves } from './helpers';
import { law, newGame, step, until } from './helpers';

describe('muster', () => {
  it('always uses the best available rate', () => {
    const s = newGame();
    expect(musterCost(s, 'potocki', 2)).toBe(4);
    expect(musterCost(s, 'radziwill', 2)).toBe(3);
    expect(musterCost(s, 'king', 4)).toBe(8);
    s.envoy = ENVOYS.find((e) => e.musterRateAll)!;
    expect(musterCost(s, 'potocki', 4)).toBe(6);
    s.directives = [law('I.2')];
    expect(musterCost(s, 'king', 4)).toBe(4);
  });

  it('caps the king at 12 banners after I.3 until I.4 passes', () => {
    const s = newGame();
    s.king.banners = 10;
    s.directives = [law('I.3')];
    expect(maxMuster(s, 'king', 50)).toBe(2);
    s.king.banners = 15;
    expect(maxMuster(s, 'king', 50)).toBe(0);
    expect(maxMuster(s, 'potocki', 20)).toBe(10);
    s.directives.push(law('I.4'));
    expect(maxMuster(s, 'king', 50)).toBe(25);
  });

  it('rounds upkeep up and charges it after sejms 2 and 4 only', () => {
    expect(upkeep('king', 7)).toBe(3);
    expect(upkeep('potocki', 3)).toBe(2);
    const idle: Moves = Object.fromEntries((['king', 'radziwill', 'potocki', 'czartoryski', 'lubomirski'] as const).map((r) => [r, { kind: 'muster', buy: 0 }]));
    let s = until(newGame(), 'eraEnd', (x) => (x.phase === 'muster' ? idle : {}));
    expect(s.sejm).toBe(2);
    s = until(newGame(), 'muster');
    s.sejm = 2;
    const before = { ducats: 10, banners: 3 };
    Object.assign(s.magnates.potocki!, before);
    Object.assign(s.magnates.lubomirski!, { ducats: 1, banners: 5 });
    s = step(s, idle);
    expect(s.phase).toBe('eraEnd');
    expect(s.magnates.potocki).toMatchObject({ ducats: 8, banners: 3 });
    expect(s.magnates.lubomirski).toMatchObject({ ducats: 0, banners: 2 });
  });
});
