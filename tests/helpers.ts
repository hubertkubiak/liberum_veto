import { botDecide } from '../src/ai/bots';
import { BENEFITS, GRANTS, LAWS } from '../src/engine/data';
import { advance, createGame, submit } from '../src/engine/game';
import type { BenefitCard, Decision, EnvoyCard, GameState, GrantCard, HouseId, LawCard, Phase, Role } from '../src/engine/types';

export const law = (code: string): LawCard => structuredClone(LAWS.find((l) => l.code === code)!);

export const grant = (name: string, copy = 0): GrantCard => structuredClone(GRANTS.filter((g) => g.name === name)[copy]);

export const benefit = (code: string, copy = 0): BenefitCard => structuredClone(BENEFITS.filter((b) => b.code === code)[copy]);

/** An envoy without any effect, so scenarios stay predictable. */
const CALM: EnvoyCard = { id: 'e-calm', name: 'Spokój', text: 'Bez efektu', art: 'peace' };

export type Moves = Partial<Record<Role, Decision>>;

/** Five-player game without random envoys. */
export function newGame(seed = 1): GameState {
  const s = createGame({ players: 5, human: null, seed });
  s.envoy = CALM;
  s.envoyDeck = s.envoyDeck.map(() => CALM);
  return s;
}

/** Submits the given moves, lets bots decide for everybody else, and advances one phase. */
export function step(state: GameState, moves: Moves = {}): GameState {
  let s = state;
  for (const r of s.waitingFor) {
    const d = moves[r] ?? botDecide(s, r);
    if (d) s = submit(s, r, d);
  }
  return advance(s);
}

/** Plays on until the given phase is reached (at least one step). */
export function until(state: GameState, phase: Phase, moves: (s: GameState) => Moves = () => ({})): GameState {
  let s = state;
  for (let i = 0; i < 400; i++) {
    s = step(s, moves(s));
    if (s.phase === phase) return s;
    if (s.phase === 'gameOver') break;
  }
  throw new Error(`Phase ${phase} not reached, stopped at ${s.phase}`);
}

export const all = (s: GameState, d: Decision): Moves => Object.fromEntries(s.houses.map((h: HouseId) => [h, d]));

export function totalDeputies(s: GameState): number {
  return s.king.deputies + s.pool + s.houses.reduce((a, h) => a + s.magnates[h]!.deputies, 0);
}

export interface SejmSetup {
  laws: string[];
  /** Indices of laws each house votes against; everybody else votes ZA. */
  against?: Partial<Record<HouseId, number[]>>;
  offers?: GameState['offers'];
}

/** Votes on the given laws and stops right after settlement. */
export function holdSejm(state: GameState, { laws, against = {}, offers = {} }: SejmSetup): GameState {
  let s = structuredClone(state);
  s.agenda = laws.map(law);
  s.offers = Object.fromEntries(s.houses.map((h) => [h, offers[h] ?? { grant: null, check: 0 }]));
  s.phase = 'voting';
  s.waitingFor = [...s.houses];
  s.pending = {};
  const moves: Moves = {};
  for (const h of s.houses) {
    const votes = [0, 1].map((i) => !against[h]?.includes(i)) as [boolean, boolean];
    moves[h] = { kind: 'vote', vote: { votes, veto: false, cardId: null } };
  }
  s = step(s, moves);
  return step(s);
}
