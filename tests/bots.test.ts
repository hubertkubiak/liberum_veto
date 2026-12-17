import { describe, expect, it } from 'vitest';
import { botDecide } from '../src/ai/bots';
import { BENEFITS } from '../src/engine/data';
import { advance, createGame, submit } from '../src/engine/game';
import { until } from './helpers';
import type { GameState, Role } from '../src/engine/types';

/** Copy of the game with everything `viewer` cannot see replaced: rivals' cards, ducats and offers. */
function scramble(s: GameState, viewer: Role): GameState {
  const g = structuredClone(s);
  for (const h of g.houses) {
    if (h === viewer) continue;
    const m = g.magnates[h]!;
    m.ducats = (m.ducats * 7 + 5) % 13;
    m.hand = m.hand.map((c, i) => ({ ...BENEFITS[(i * 11 + 4) % 36], id: c.id }));
    m.played = m.played.map((c, i) => ({ ...BENEFITS[(i * 5 + 17) % 36], id: c.id }));
    const o = g.offers[h];
    const seen = viewer === 'king' || (viewer === 'czartoryski' && g.peeks.czartoryski === h);
    if (o && !seen) g.offers[h] = { grant: null, check: 10 - o.check };
  }
  return g;
}

describe('bots', () => {
  it('decide only from public information and their own state', () => {
    for (let seed = 1; seed <= 25; seed++) {
      let s = createGame({ players: seed % 2 ? 4 : 5, human: null, seed });
      while (s.phase !== 'gameOver') {
        for (const r of s.waitingFor) {
          const d = botDecide(s, r)!;
          expect(botDecide(scramble(s, r), r), `${r} in ${s.phase}, seed ${seed}`).toEqual(d);
          s = submit(s, r, d);
        }
        s = advance(s);
      }
    }
  }, 60_000);

  it('does not favour houses by their seat when everybody is equal', () => {
    const checks: Record<string, number[]> = {};
    for (let seed = 1; seed <= 40; seed++) {
      const s = until(createGame({ players: 5, human: null, seed }), 'negotiation');
      for (const h of s.houses) (checks[h] ??= []).push(s.offers[h]!.check);
    }
    const avg = Object.values(checks).map((xs) => xs.reduce((a, x) => a + x, 0) / xs.length);
    const mean = avg.reduce((a, x) => a + x, 0) / avg.length;
    for (const a of avg) expect(Math.abs(a - mean)).toBeLessThanOrEqual(mean * 0.5);
  });
});
