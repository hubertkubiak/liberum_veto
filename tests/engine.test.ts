import { describe, expect, it } from 'vitest';
import { botDecide } from '../src/ai/bots';
import { advance, canAdvance, createGame, submit } from '../src/engine/game';
import { magnateScore, sejmBroken } from '../src/engine/rules';
import type { GameState } from '../src/engine/types';
import { totalDeputies } from './helpers';

const GAMES = 200;

/** Plays a full bot game, checking invariants after every phase. */
function playOut(seed: number, players: 4 | 5, onPhase: (s: GameState) => void) {
  let s = createGame({ players, human: null, seed });
  let guard = 0;
  while (s.phase !== 'gameOver' && guard++ < 2000) {
    for (const r of s.waitingFor) {
      const d = botDecide(s, r);
      if (d) s = submit(s, r, d);
    }
    expect(canAdvance(s)).toBe(true);
    s = advance(s);
    expect(totalDeputies(s)).toBe(100);
    for (const p of [s.king, ...s.houses.map((h) => s.magnates[h]!)]) {
      expect(p.ducats).toBeGreaterThanOrEqual(0);
      expect(p.banners).toBeGreaterThanOrEqual(0);
    }
    onPhase(s);
  }
  return s;
}

describe('bot games', () => {
  it(`plays ${GAMES} full games without errors and keeps 100 deputies`, () => {
    const n = { kingPoints: 0, kingZamach: 0, magnatePoints: 0, zamachLost: 0, rokoszWon: 0, rokoszLost: 0, track: 0, laws: 0, votes: 0, broken: 0, accepted: 0, offers: 0, best: 0 };
    for (let seed = 1; seed <= GAMES; seed++) {
      const s = playOut(seed, seed % 2 ? 4 : 5, (g) => {
        if (g.phase === 'settlement') {
          n.votes += g.ballots.length;
          if (sejmBroken(g)) n.broken++;
          for (const h of g.houses) {
            if (g.magnates[h]!.eliminated) continue;
            n.offers++;
            if (!sejmBroken(g) && g.ballots.every((b) => b.votes[h])) n.accepted++;
          }
        }
        if (g.phase === 'conflictResult' && g.conflict!.type === 'rokosz' && !g.conflict!.attackerWon) n.rokoszLost++;
      });
      expect(s.phase).toBe('gameOver');
      const r = s.result!;
      if (r.reason === 'freedom') n[r.winner === 'king' ? 'kingPoints' : 'magnatePoints']++;
      if (r.reason === 'zamachWon') n.kingZamach++;
      if (r.reason === 'zamachLost') n.zamachLost++;
      if (r.reason === 'rokoszWon') n.rokoszWon++;
      n.track += s.king.track / GAMES;
      n.laws += s.directives.length / GAMES;
      n.best += Math.max(...s.houses.map((h) => magnateScore(s.magnates[h]!).total)) / GAMES;
    }
    const pct = (x: number) => `${Math.round((x / GAMES) * 100)}%`;
    console.log(
      [
        `król: na punkty ${pct(n.kingPoints)}, zamachem ${pct(n.kingZamach)}`,
        `magnaci: na punkty ${pct(n.magnatePoints)}, po przegranym zamachu ${pct(n.zamachLost)}, rokoszem ${pct(n.rokoszWon)}`,
        `przegrane rokosze ${pct(n.rokoszLost)}`,
        `średni tor ${n.track.toFixed(1)}, najlepsza Estyma ${n.best.toFixed(1)}`,
        `ustawy przyjęte na grę ${n.laws.toFixed(1)} z ${(n.votes / GAMES).toFixed(1)}, zerwane sejmy na grę ${(n.broken / GAMES).toFixed(2)}`,
        `przyjęte oferty ${Math.round((n.accepted / n.offers) * 100)}%`,
      ].join('\n'),
    );
    const king = (n.kingPoints + n.kingZamach) / GAMES;
    expect(king).toBeGreaterThan(0.1);
    expect(king).toBeLessThan(0.9);
  }, 120_000);
});
