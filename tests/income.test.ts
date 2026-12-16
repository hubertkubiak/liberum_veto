import { describe, expect, it } from 'vitest';
import { ENVOYS } from '../src/engine/data';
import type { GameState } from '../src/engine/types';
import { grant, law, newGame, step, until } from './helpers';

/** Moves a fresh game to the start of sejm 2 with everybody's purse reset. */
function nextIncome(prepare: (s: GameState) => void, players: 4 | 5 = 5): { before: GameState; after: GameState } {
  let s = until(newGame(1, players), 'muster');
  s.envoy!.noMuster = undefined;
  s = structuredClone(s);
  s.king.ducats = 10;
  for (const h of s.houses) Object.assign(s.magnates[h]!, { ducats: 10, grants: [] });
  s.directives = [];
  prepare(s);
  const idle = Object.fromEntries(s.waitingFor.map((r) => [r, { kind: 'muster' as const, buy: 0 }]));
  return { before: s, after: step(s, idle) };
}

describe('income at the start of a sejm', () => {
  it('gives the king 4 ducats with five players and 6 with four, plus 2 after I.3', () => {
    expect(nextIncome(() => {}).after.king.ducats).toBe(14);
    expect(nextIncome(() => {}, 4).after.king.ducats).toBe(16);
    expect(nextIncome((s) => s.directives.push(law('I.3'))).after.king.ducats).toBe(16);
  });

  it('pays every lease and starosty each sejm', () => {
    const { after } = nextIncome((s) => {
      s.magnates.potocki!.grants = [grant('Dzierżawa królewszczyzny'), grant('Starostwo grodowe')];
    });
    expect(after.sejm).toBe(2);
    expect(after.magnates.potocki!.ducats).toBe(12);
    expect(after.magnates.radziwill!.ducats).toBe(10);
  });

  it('moves the customs duty to the king and the treasurer ducat from him', () => {
    const { after } = nextIncome((s) => {
      s.directives.push(law('II.2'));
      s.magnates.potocki!.grants = [grant('Podskarbiostwo')];
    });
    expect(after.king.ducats).toBe(10 + 4 + 4 - 1);
    expect(after.magnates.potocki!.ducats).toBe(10);
    expect(after.magnates.lubomirski!.ducats).toBe(9);
  });

  it('does not reshuffle an exhausted grant deck', () => {
    let s = newGame();
    s.grantDeck = s.grantDeck.slice(0, 1);
    const hand = s.king.grantHand.length;
    s = until(s, 'offers');
    expect(s.grantDeck).toHaveLength(0);
    expect(s.king.grantHand).toHaveLength(hand + 1);
  });

  it('lets each player pay or disband during the plague', () => {
    let s = newGame();
    s.envoy = ENVOYS.find((e) => e.everyonePaysDucatsOrDisbands)!;
    s.magnates.czartoryski!.ducats = 1;
    s = step(s);
    expect(s.phase).toBe('plague');
    expect(s.waitingFor).not.toContain('czartoryski');
    s = step(s, { king: { kind: 'plague', pay: true }, potocki: { kind: 'plague', pay: false } });
    expect(s.king).toMatchObject({ ducats: 17, banners: 6 });
    expect(s.magnates.potocki).toMatchObject({ ducats: 8, banners: 2 });
    expect(s.magnates.czartoryski).toMatchObject({ ducats: 1, banners: 0 });
  });
});
