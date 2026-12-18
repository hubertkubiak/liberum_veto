import { IMPORTANT_RESISTANCE, KING_UPKEEP_PER, MAGNATE_UPKEEP_PER, TRACK_STRENGTH_DIV } from './data';
import type {
  Ballot,
  BenefitCard,
  Commitment,
  GameState,
  GrantCard,
  HouseId,
  LawCard,
  LawDirective,
  MagnateState,
  Role,
} from './types';

export function activeHouses(s: GameState): HouseId[] {
  return s.houses.filter((h) => !s.magnates[h]!.eliminated);
}

export function mag(s: GameState, h: HouseId): MagnateState {
  return s.magnates[h]!;
}

export function isCourtier(m: MagnateState): boolean {
  return m.grants.length > 0;
}

function directiveSum(s: GameState, key: keyof LawDirective): number {
  return s.directives.reduce((acc, l) => acc + ((l.directive[key] as number | undefined) ?? 0), 0);
}

function directiveFlag(s: GameState, key: keyof LawDirective): boolean {
  return s.directives.some((l) => Boolean(l.directive[key]));
}

/** Four players: the king alone at the table with three houses. */
export function fourPlayers(s: GameState): boolean {
  return s.houses.length === 3;
}

/** With fewer houses holding crown lands the king earns 6 ducats instead of 4. */
export function kingIncome(s: GameState): number {
  return (fourPlayers(s) ? 6 : 4) + directiveSum(s, 'kingIncomePerSejm');
}

/** Track bonus for a sejm that passed a law; with five players the success belongs to the magnates who backed it. */
export function trackPerSuccessfulSejm(s: GameState): number {
  return fourPlayers(s) ? 1 : 0;
}

/** Ducats a magnate takes from the bank at the start of each sejm. */
export function magnateIncome(m: MagnateState): number {
  return m.grants.reduce((a, g) => a + (g.incomePerSejm ?? 0), 0);
}

/** Ducats every magnate owes the king at the start of each sejm (law II.2). */
export function magnateTax(s: GameState): number {
  return directiveSum(s, 'magnatesPayKingPerSejm');
}

export function grantsToDraw(s: GameState): number {
  return 2 + Math.floor(s.king.track / 5) + directiveSum(s, 'extraGrantsPerSejm') + (s.envoy?.kingExtraGrants ?? 0);
}

export function vetoBanned(s: GameState): boolean {
  if (directiveFlag(s, 'vetoAbolished')) return true;
  return Boolean(s.envoy?.noVetoIfMilitaryOnAgenda) && s.agenda.some((l) => l.tag === 'military');
}

/** Law II.1 switches off the abilities of both maces (but not the Potocki house ability). */
export function militaryTitlesActive(s: GameState): boolean {
  return !directiveFlag(s, 'disableMilitaryTitles');
}

/** A law that failed or was vetoed earlier in this era (one taken off by the marshal's staff does not count). */
export function isReturning(s: GameState, law: LawCard): boolean {
  return s.returningLawIds.includes(law.id);
}

/** At most one returning law may be proposed, unless no new law is left among the options. */
export function agendaAllowed(s: GameState, laws: LawCard[]): boolean {
  const fresh = s.agendaOptions.some((l) => !isReturning(s, l) && !laws.includes(l));
  return laws.filter((l) => isReturning(s, l)).length <= 1 || !fresh;
}

/** Ducats owed for the visible army at the end of eras I and II. */
export function upkeep(role: Role, banners: number): number {
  return Math.ceil(banners / (role === 'king' ? KING_UPKEEP_PER : MAGNATE_UPKEEP_PER));
}

/** Laws join `directives` at settlement, so a law voted through earlier in the same sejm does not count yet. */
export function lawPassed(s: GameState, code: string): boolean {
  return s.directives.some((l) => l.code === code);
}

/** A law with an unmet hard requirement cannot be put on the agenda. */
export function lawAvailable(s: GameState, law: LawCard): boolean {
  return !law.requires || lawPassed(s, law.requires);
}

/** Resistance actually applied this sejm (capped by the pool). */
export function effectiveResistance(s: GameState, law: LawCard): number {
  let r = law.resistance + (s.envoy?.resistanceMod ?? 0) + directiveSum(s, 'resistanceMod');
  if (law.tag === 'military') r += s.envoy?.militaryResistanceMod ?? 0;
  for (const c of law.chain ?? []) if (lawPassed(s, c.ifPassed)) r += c.resistance;
  return Math.max(0, Math.min(r, s.pool));
}

export function voteWeight(s: GameState, h: HouseId, law: LawCard): number {
  const m = mag(s, h);
  let w = m.deputies;
  if (law.tag === 'military') {
    if (h === 'potocki') w += 3;
    if (militaryTitlesActive(s)) w += m.grants.reduce((a, g) => a + (g.militaryVoteBonus ?? 0), 0);
  }
  return w;
}

/** Counts one law; a tie fails unless a chancellor later decides otherwise. */
export function countBallot(s: GameState, law: LawCard, votes: Partial<Record<HouseId, boolean>>): Ballot {
  let za = s.king.deputies;
  let przeciw = 0;
  for (const h of activeHouses(s)) {
    const w = voteWeight(s, h, law);
    if (votes[h]) za += w;
    else przeciw += w;
  }
  const resistance = effectiveResistance(s, law);
  return { votes, za, przeciw, resistance, passed: za > przeciw + resistance };
}

/** The seal holder closest to the king's left decides ties. */
export function chancellor(s: GameState): HouseId | undefined {
  return activeHouses(s).find((h) => mag(s, h).grants.some((g) => g.decidesVoteTies));
}

/**
 * Minimum magnate vote weight that must vote ZA for the law to pass,
 * together with the total magnate weight available. `need > total` means impossible.
 */
export function supportNeeded(s: GameState, law: LawCard): { need: number; total: number } {
  const total = activeHouses(s).reduce((a, h) => a + voteWeight(s, h, law), 0);
  const res = effectiveResistance(s, law);
  const need = Math.max(0, Math.floor((total + res - s.king.deputies) / 2) + 1);
  return { need, total };
}

/** Esteem everyone can see: base + tokens + grants (cards and ducats are hidden). */
export function publicEsteem(m: MagnateState): number {
  return 3 + m.esteemTokens + m.grants.reduce((a, g) => a + g.esteem, 0);
}

/** A magnate who has not voted against any law accepts the king's offer. */
export function votedForAll(s: GameState, h: HouseId): boolean {
  return s.ballots.every((b) => b.votes[h]);
}

export function sejmBroken(s: GameState): boolean {
  return Boolean(s.veto?.vetoers.length);
}

/** Voted against at least one law that failed (counts only in a sejm that was not broken). */
export function blockedLaw(s: GameState, h: HouseId): boolean {
  return s.ballots.some((b) => !b.votes[h] && !b.passed);
}

/** Ducat cost of a veto; every vetoer of the same sejm pays the same escalation. */
export function vetoCost(s: GameState, h: HouseId): number {
  let c = 5 + 2 * s.vetoesThisEra + (s.envoy?.vetoCostMod ?? 0);
  if (h === 'lubomirski') c -= 2;
  return Math.max(0, c);
}

/** Unused royal protection, which cancels the ducat cost of one veto. */
export function protection(m: MagnateState): GrantCard | undefined {
  return m.grants.find((g) => g.cancelVetoCostOnce && !g.spent);
}

export function canVeto(s: GameState, h: HouseId): boolean {
  const m = mag(s, h);
  return !vetoBanned(s) && (m.ducats >= vetoCost(s, h) || Boolean(protection(m)));
}

/** Esteem change for breaking the sejm: praise for stopping an important reform, blame otherwise. */
export function vetoEsteem(s: GameState): 1 | -1 {
  return s.agenda.some((l, i) => s.ballots[i]?.passed && l.resistance >= IMPORTANT_RESISTANCE) ? 1 : -1;
}

export function musterAllowed(s: GameState): boolean {
  return !s.envoy?.noMuster;
}

/** Exchange rates [ducats, banners] available to a role. */
export function musterRates(s: GameState, role: Role): [number, number][] {
  const rates: [number, number][] = [[2, 1]];
  if (role === 'radziwill') rates.push([3, 2]);
  if (s.envoy?.musterRateAll) rates.push(s.envoy.musterRateAll);
  if (role === 'king') {
    for (const l of s.directives) if (l.directive.kingMusterRate) rates.push(l.directive.kingMusterRate);
  }
  return rates;
}

/** Cheapest ducat cost of buying n banners using the available rates. */
export function musterCost(s: GameState, role: Role, n: number): number {
  const rates = musterRates(s, role);
  const best = new Array(n + 1).fill(Infinity);
  best[0] = 0;
  for (let i = 1; i <= n; i++) {
    for (const [d, b] of rates) {
      const prev = Math.max(0, i - b);
      best[i] = Math.min(best[i], best[prev] + d);
    }
  }
  return best[n];
}

/** Banners a role may still buy: law I.3 caps the king's mustering until I.4 lifts the cap. */
export function musterLimit(s: GameState, role: Role): number {
  if (role !== 'king' || directiveFlag(s, 'removeKingMusterCap')) return Infinity;
  const caps = s.directives.flatMap((l) => l.directive.kingMusterCap ?? []);
  return caps.length ? Math.max(0, Math.min(...caps) - s.king.banners) : Infinity;
}

export function maxMuster(s: GameState, role: Role, ducats: number): number {
  const limit = Math.min(40, musterLimit(s, role));
  let n = 0;
  while (n < limit && musterCost(s, role, n + 1) <= ducats) n++;
  return n;
}

export function ducatsOf(s: GameState, role: Role): number {
  return role === 'king' ? s.king.ducats : mag(s, role).ducats;
}

export function bannersOf(s: GameState, role: Role): number {
  return role === 'king' ? s.king.banners : mag(s, role).banners;
}

export function deputiesOf(s: GameState, role: Role): number {
  return role === 'king' ? s.king.deputies : mag(s, role).deputies;
}

export interface StrengthCtx {
  /** Fights on the rebels' side in a rokosz. */
  rokoszanin?: boolean;
  /** One of the magnates who declared the rokosz. */
  initiator?: boolean;
  /** Defends against the king's zamach. */
  zamachDefense?: boolean;
}

/** Hidden banners a benefit card adds in the given conflict. */
export function cardBanners(c: BenefitCard, ctx: StrengthCtx): number {
  if (c.bannersOnly === 'rokosz' && !ctx.rokoszanin) return 0;
  if (c.bannersOnly === 'zamachDefense' && !ctx.zamachDefense) return 0;
  return c.banners;
}

/** Played cards, plus foreign-court cards straight from the hand of a rokosz initiator. */
export function committableCards(m: MagnateState, ctx: StrengthCtx): BenefitCard[] {
  return ctx.initiator ? [...m.played, ...m.hand.filter((c) => c.committableFromHandInRokosz)] : m.played;
}

/** Visible banners fight automatically against a zamach and for those who join a rokosz. */
export function bannersAutoCommitted(ctx: StrengthCtx): boolean {
  return Boolean(ctx.zamachDefense || (ctx.rokoszanin && !ctx.initiator));
}

/** The petty nobility follows a rokosz: one strength shared by all rebels per 3 deputies in the pool. */
export function poolStrength(s: GameState): number {
  return Math.floor(s.pool / 3);
}

/** Ducat reserve on the cards a magnate commits; quick muster spends it before the treasury. */
export function committedReserve(m: MagnateState, c: Commitment, ctx: StrengthCtx = {}): number {
  return committableCards(m, ctx)
    .filter((p) => c.cardIds.includes(p.id))
    .reduce((a, p) => a + p.reserve, 0);
}

/** Part of the quick muster paid from the treasury, after the reserves of committed cards. */
export function treasuryPart(m: MagnateState, c: Commitment, ctx: StrengthCtx = {}): number {
  return Math.max(0, c.ducats - committedReserve(m, c, ctx));
}

/** Esteem a magnate gives up against a zamach: committed cards are lost with their whole reserve. */
export function sacrifice(m: MagnateState, c: Commitment): number {
  const ctx = { zamachDefense: true };
  const cards = m.played.filter((p) => c.cardIds.includes(p.id));
  return cards.reduce((a, p) => a + Math.max(0, p.esteem) + p.reserve / 4, treasuryPart(m, c, ctx) / 4);
}

export interface StrengthBreakdown {
  banners: number;
  hidden: number;
  deputies: number;
  ducats: number;
  track: number;
  /** Strength from grants and laws. */
  special: number;
  total: number;
}

export function strength(s: GameState, role: Role, c: Commitment, ctx: StrengthCtx = {}): StrengthBreakdown {
  if (role === 'king') {
    const b = {
      banners: c.banners,
      hidden: 0,
      deputies: Math.floor(s.king.deputies / 5),
      ducats: Math.floor(c.ducats / 3),
      track: Math.floor(s.king.track / TRACK_STRENGTH_DIV),
      special: directiveSum(s, 'kingConflictStrength'),
    };
    return { ...b, total: b.banners + b.deputies + b.ducats + b.track + b.special };
  }
  const cards = committableCards(mag(s, role), ctx).filter((p) => c.cardIds.includes(p.id));
  const m = mag(s, role);
  const hidden = cards.reduce((a, p) => a + cardBanners(p, ctx), 0);
  const b = {
    banners: c.banners,
    hidden,
    deputies: Math.floor(m.deputies / (ctx.rokoszanin ? 3 : 5)),
    ducats: Math.floor(c.ducats / 3),
    track: 0,
    special: militaryTitlesActive(s) ? m.grants.reduce((a, g) => a + (g.conflictStrength ?? 0), 0) : 0,
  };
  return { ...b, total: b.banners + b.hidden + b.deputies + b.ducats + b.special };
}

export interface ScoreBreakdown {
  base: number;
  tokens: number;
  cards: number;
  grants: number;
  foundations: number;
  total: number;
}

export function magnateScore(m: MagnateState): ScoreBreakdown {
  const cards = m.played.reduce((a, p) => a + p.esteem, 0);
  const grants = m.grants.reduce((a, g) => a + g.esteem, 0);
  const reserve = m.played.reduce((a, p) => a + p.reserve, 0);
  const foundations = Math.floor((m.ducats + reserve) / 4);
  const r = { base: 3, tokens: m.esteemTokens, cards, grants, foundations };
  return { ...r, total: r.base + r.tokens + r.cards + r.grants + r.foundations };
}

/** Probability that the attacker wins given strength difference (diff + d6 - d6 > 0). */
export function attackChance(diff: number): number {
  let wins = 0;
  for (let a = 1; a <= 6; a++) for (let d = 1; d <= 6; d++) if (diff + a - d > 0) wins++;
  return wins / 36;
}
