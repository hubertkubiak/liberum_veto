import { HOUSES, IMPORTANT_RESISTANCE, LAWS, ROKOSZ_SEJMS } from '../engine/data';
import { conflictCtx } from '../engine/game';
import { hashSeed, makeRand } from '../engine/rng';
import {
  activeHouses,
  agendaAllowed,
  attackChance,
  blockedLaw,
  cardBanners,
  committableCards,
  effectiveResistance,
  isCourtier,
  mag,
  magnateScore,
  maxMuster,
  militaryTitlesActive,
  poolStrength,
  protection,
  publicEsteem,
  sejmBroken,
  strength,
  trackPerSuccessfulSejm,
  upkeep,
  vetoBanned,
  vetoCost,
  vetoEsteem,
  votedForAll,
  voteWeight,
  type StrengthCtx,
} from '../engine/rules';
import type { BenefitCard, Commitment, Decision, GameState, GrantCard, HouseId, LawCard, MagnateState, Role, RokoszSide } from '../engine/types';

// Bots use their own full state, but only public information about everybody else:
// tokens, grants, banners, deputies, the king's treasury and the number of face-down cards.

const SEJMS = 6;
const DUCATS_PER_ESTEEM = 4;

/** Chance that a magnate supports a law, as seen by somebody who cannot read his mind. */
const SUPPORT_GUESS = 0.35;

/** Value of a benefit card for its owner, in Esteem. Banners give no points, only options. */
export function cardValue(c: BenefitCard): number {
  return c.esteem + c.reserve / DUCATS_PER_ESTEEM + c.banners * (c.bannersOnly ? 0.05 : 0.12);
}

/** Value of a grant for a magnate, in Esteem; steady income counts for the sejms still to come. */
export function grantValue(g: GrantCard, sejmsLeft: number): number {
  return (
    g.esteem +
    (((g.incomePerSejm ?? 0) + (g.takesKingDucatsPerSejm ?? 0)) * sejmsLeft) / DUCATS_PER_ESTEEM +
    g.deputies * 0.1 +
    g.banners * 0.15 +
    (g.conflictStrength ?? 0) * 0.15 +
    (g.militaryVoteBonus || g.decidesVoteTies || g.removeLawFromAgendaOncePerSejm ? 0.3 : 0) +
    (g.cancelVetoCostOnce ? 0.6 : 0)
  );
}

function pick<T>(arr: T[], r: () => number): T {
  return arr[Math.floor(r() * arr.length)];
}

/** Public estimate of a rival's Esteem: tokens, grants and half a point per face-down card. */
function guessEsteem(m: MagnateState): number {
  return publicEsteem(m) + m.played.length * 0.5;
}

function bestRivalEsteem(s: GameState, exclude?: HouseId): number {
  const vals = activeHouses(s)
    .filter((h) => h !== exclude)
    .map((h) => guessEsteem(mag(s, h)));
  return vals.length ? Math.max(...vals) : 0;
}

export function botDecide(s: GameState, role: Role): Decision | null {
  const r = makeRand(hashSeed(s.seed, s.sejm, s.phase, role, s.log.length));
  switch (s.phase) {
    case 'plague':
      return { kind: 'plague', pay: plaguePays(s, role) };
    case 'agenda':
      return kingAgenda(s, r);
    case 'marshal':
      return marshal(s, role as HouseId);
    case 'draft1':
    case 'draft2':
      return draft(s, role as HouseId, r);
    case 'offers':
      return kingOffers(s, r);
    case 'negotiation':
      return negotiate(s, role, r);
    case 'voting':
      return { kind: 'vote', yes: magnatePlan(s, role as HouseId).accept };
    case 'tieBreak':
      return tieBreak(s, role as HouseId);
    case 'veto':
      return veto(s, role as HouseId, r);
    case 'cards':
      return chooseCard(s, role as HouseId);
    case 'rokoszDeclare':
      return { kind: 'declare', declare: declaresRokosz(s, role as HouseId, r) };
    case 'zamachDeclare':
      return { kind: 'declare', declare: declaresZamach(s) };
    case 'rokoszSides':
      return side(s, role as HouseId);
    case 'conflictCommit':
      return commit(s, role);
    case 'muster':
      return muster(s, role, r);
    default:
      return null;
  }
}

/** A banner costs 2 ducats, so paying keeps the army; poor or overarmed players disband instead. */
function plaguePays(s: GameState, role: Role): boolean {
  if (role === 'king') return s.king.ducats >= 10 || s.king.banners <= 6;
  const m = mag(s, role);
  return s.traits[role]!.boldness > 0.6 && m.ducats >= 4;
}

/** Chance that a law passes, given the chance of support for some magnates and a guess for the rest. */
function passChance(s: GameState, law: LawCard, support: Partial<Record<HouseId, number>> = {}): number {
  const act = activeHouses(s);
  const need = effectiveResistance(s, law) - s.king.deputies;
  let chance = 0;
  for (let mask = 0; mask < 1 << act.length; mask++) {
    let p = 1;
    let margin = -need;
    act.forEach((h, i) => {
      const yes = Boolean(mask & (1 << i));
      const za = support[h] ?? SUPPORT_GUESS;
      p *= yes ? za : 1 - za;
      margin += yes ? voteWeight(s, h, law) : -voteWeight(s, h, law);
    });
    if (margin > 0) chance += p;
  }
  return chance;
}

// ---------------------------------------------------------------- king

/** What a passed law opens up in later sejms: unlocked or cheaper laws, lower resistance, no more vetoes. */
function futureValue(s: GameState, law: LawCard): number {
  const left = SEJMS - s.sejm;
  if (!left) return 0;
  const later = LAWS.filter((l) => l.era > s.era || (l.era === s.era && s.sejm % 2 === 1 && l.code !== law.code));
  const chains = later.filter((l) => l.chain?.some((c) => c.ifPassed === law.code)).length * 0.8;
  const unlocks = later.filter((l) => l.requires === law.code).length * 1.2;
  return chains + unlocks + (law.directive.vetoAbolished ? 1.5 : 0) + ((law.directive.resistanceMod ?? 0) / -2) * 0.4 * left;
}

/** Ducats and Esteem a law brings the king, in Esteem (4 ducats = 1); laws work from the next sejm on. */
function moneyValue(s: GameState, law: LawCard): number {
  const left = SEJMS - s.sejm;
  const n = activeHouses(s).length;
  const { immediate: i, directive: d } = law;
  const ducats =
    (i.kingDucats ?? 0) +
    (i.magnatesPayKing ?? 0) * n +
    (i.magnatesPayKingPerFullDeputies ? 3 * n : 0) +
    ((d.kingIncomePerSejm ?? 0) + (d.magnatesPayKingPerSejm ?? 0) * n) * left;
  // Every magnate voting against I.1 takes an Esteem token, so the law also costs the king points.
  return ducats / DUCATS_PER_ESTEEM - (i.esteemForAgainstVoters ? 0.25 * n : 0);
}

/**
 * Picks the pair of laws with the best expected gain. An important reform tempts vetoers, unless
 * the sejm cannot be broken: a military law gives that protection during a war at the border.
 */
function kingAgenda(s: GameState, r: () => number): Decision {
  const cheapVeto = activeHouses(s).some((h) => vetoCost(s, h) <= 5 && mag(s, h).deputies > 0);
  const scored = s.agendaOptions.map((l, i) => {
    const chance = passChance(s, l);
    const army = (l.immediate.kingBanners ?? 0) * 0.15 + (l.directive.kingConflictStrength ?? 0) * 0.1;
    const value = l.track + trackPerSuccessfulSejm(s) + army + moneyValue(s, l) + futureValue(s, l);
    return { l, i, chance, v: value * (0.35 + chance) + r() * 0.5 };
  });
  let best = { v: -Infinity, laws: scored.slice(0, 2) };
  scored.forEach((a, i) => {
    for (const b of scored.slice(i + 1)) {
      // At most one failed law may come back while a new one is left.
      if (!agendaAllowed(s, [a.l, b.l])) continue;
      const safe = vetoBanned({ ...s, agenda: [a.l, b.l] });
      const praise = [a, b].filter((x) => x.l.resistance >= IMPORTANT_RESISTANCE).length;
      const v = (a.v + b.v) * (safe ? 1.3 : 1) - (safe || !cheapVeto ? 0 : praise * 2.4);
      if (v > best.v) best = { v, laws: [a, b] };
    }
  });
  // The easier law goes first: a won vote keeps the supporters' offers alive for the second one.
  const keep = best.laws.sort((a, b) => b.chance - a.chance).map((x) => x.i);
  return { kind: 'agenda', keep };
}

/** King's guess whether a magnate takes an offer worth `value` Esteem instead of playing a card. */
function acceptChance(m: MagnateState, value: number): number {
  const alternative = 1 + (m.blockBonusThisEra ? 0 : 0.8);
  return 1 / (1 + Math.exp(-2 * (value - alternative)));
}

/**
 * Tries every group of magnates to pay well and keeps the one with the best expected result:
 * track gained minus the points handed out, which hurt most in the Esteem leader's hands.
 */
function kingOffers(s: GameState, r: () => number): Decision {
  const act = activeHouses(s);
  const left = SEJMS - s.sejm;
  // A leader only when strictly ahead: with equal Esteem no house may be singled out by its seat.
  const ranked = [...act].sort((a, b) => guessEsteem(mag(s, b)) - guessEsteem(mag(s, a)));
  const tied = ranked.length > 1 && guessEsteem(mag(s, ranked[0])) === guessEsteem(mag(s, ranked[1]));
  const leader = tied ? undefined : ranked[0];
  // Offers are handed out in a random order, so the first house does not always get the best grant and check.
  const shuffled = (xs: HouseId[]) => xs.map((h) => [r(), h] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  // Some offers always come back, so the whole treasury can be on the table; checks stay covered.
  const purse = s.king.ducats;

  let best = { score: -Infinity, offers: {} as Record<string, { grantId: string | null; check: number }> };
  for (let mask = 1; mask < 1 << act.length; mask++) {
    const targets = act.filter((_, i) => mask & (1 << i));
    const order = [...shuffled(targets), ...shuffled(act.filter((h) => !targets.includes(h)))];
    const grants = [...s.king.grantHand];
    const used = new Set<number>();
    let banners = s.king.banners;
    let spent = 0;
    const share = Math.floor(purse / targets.length);
    const offers: typeof best.offers = {};
    const support: Partial<Record<HouseId, number>> = {};
    let price = 0;
    for (const h of order) {
      const target = targets.includes(h);
      // Points cost nothing to give, except to the leader; banners leave the king's own army.
      const worth = (g: GrantCard) => grantValue(g, left) - g.esteem * (h === leader ? 1.5 : 0.5) - g.banners * 0.12;
      const grant = grants.filter((g) => g.banners <= banners).sort((a, b) => worth(b) - worth(a))[0];
      if (grant) {
        grants.splice(grants.indexOf(grant), 1);
        banners -= grant.banners;
      }
      const ideal = target ? Math.min(10, share) : Math.round(r() * 2);
      let check = ideal;
      while (check > 0 && (used.has(check) || spent + check > purse)) check--;
      while (used.has(check)) check++;
      used.add(check);
      spent += check;
      offers[h] = { grantId: grant?.id ?? null, check };
      const value = check / DUCATS_PER_ESTEEM + (grant ? grantValue(grant, left) : 0);
      support[h] = acceptChance(mag(s, h), value);
      price += support[h]! * (check / DUCATS_PER_ESTEEM + (grant?.esteem ?? 0)) * (h === leader ? 0.6 : 0.25);
    }
    const gain = s.agenda.reduce((a, l) => a + passChance(s, l, support) * (l.track + 0.5), 0);
    const score = gain - price + r() * 0.3;
    if (score > best.score) best = { score, offers };
  }
  return { kind: 'offers', offers: best.offers };
}

// ---------------------------------------------------------------- magnates

/** Takes off the stronger law once the king's track gets close to the holder's Esteem. */
function marshal(s: GameState, h: HouseId): Decision {
  const strongest = [...s.agenda].sort((a, b) => b.track - a.track)[0];
  const threat = s.king.track + strongest.track + 3 >= magnateScore(mag(s, h)).total;
  return { kind: 'marshal', removeId: threat ? strongest.id : null };
}

function draft(s: GameState, h: HouseId, r: () => number): Decision {
  const cards = s.phase === 'draft1' ? s.draftDraw[h]! : s.draftReceived[h]!;
  const t = s.traits[h]!;
  // Foreign support matters most to bold magnates while a rokosz is still possible.
  const rebel = !s.rokoszUsed && s.era >= 2 ? t.boldness * 0.35 : t.boldness * 0.1;
  const scored = cards.map((c) => ({ c, v: cardValue(c) + (c.committableFromHandInRokosz ? c.banners * rebel : 0) + r() * 0.5 }));
  scored.sort((a, b) => b.v - a.v);
  return { kind: 'draft', keepId: scored[0].c.id };
}

/** Would a foreign card in hand rather wait for a rokosz than be given up now? */
function savesForRokosz(s: GameState, h: HouseId, c: BenefitCard): boolean {
  // After sejm 4 the hand is empty, so only a card kept through sejm 5 can be used this way.
  return Boolean(c.committableFromHandInRokosz) && c.banners >= 3 && !s.rokoszUsed && s.sejm === 5 && s.traits[h]!.boldness > 0.65;
}

/** The bot's plan for this sejm, deterministic so that speech and votes agree. */
function magnatePlan(s: GameState, h: HouseId) {
  const m = mag(s, h);
  const t = s.traits[h]!;
  const r = makeRand(hashSeed(s.seed, s.sejm, 'plan', h));
  const noise = (r() - 0.5) * 1.2;
  const left = SEJMS - s.sejm;

  const voted = s.ballots.length;
  const open = s.agenda.slice(voted);
  const passedTrack = s.agenda.filter((_, i) => s.ballots[i]?.passed).reduce((a, l) => a + l.track, 0);
  const track = (yes: boolean) => {
    const chances = open.map((l) => passChance(s, l, { [h]: yes ? 1 : 0 }));
    const any = passedTrack ? 1 : 1 - chances.reduce((a, c) => a * (1 - c), 1);
    return { chances, gain: passedTrack + open.reduce((a, l, i) => a + l.track * chances[i], 0) + any };
  };
  const withMe = track(true);
  const without = track(false);

  // How much each point of the king's track hurts. Blocking helps every rival as well,
  // so it is worth its full price only when the king is about to lead.
  const best = Math.max(magnateScore(m).total, bestRivalEsteem(s, h));
  const kingThreat = (s.king.track + withMe.gain + left * 2 - (best + left * 1.3)) / 4;
  const weight = Math.max(0.05, Math.min(0.5, 0.12 + kingThreat * 0.2));

  // Offer already gone: only the law itself matters, and every passed law helps the king.
  if (!votedForAll(s, h)) return { accept: false, kingThreat };

  const offer = s.offers[h];
  const offerValue = offer ? offer.check / DUCATS_PER_ESTEEM + (offer.grant ? grantValue(offer.grant, left) : 0) : 0;
  const hand = [...m.hand].sort((a, b) => cardValue(a) - cardValue(b));
  const worst = hand[0];
  const top = hand[hand.length - 1];
  const discardCost = worst && savesForRokosz(s, h, worst) ? 0.8 : 0;
  // With two cards in hand the better one can still be played next sejm.
  const playGain = top ? cardValue(top) * (hand.length > 1 ? 0.6 : 1) : 0;
  const blockChance = Math.max(0, ...without.chances.map((c) => 1 - c));
  const bonus = m.blockBonusThisEra ? 0 : blockChance;

  const acceptValue = offerValue - discardCost - (withMe.gain - without.gain) * weight + (t.greed - 0.5) * 0.8 + noise;
  const rejectValue = playGain + bonus - blockChance * 0.1;

  // Alone with the king able to pass a law that puts him ahead: never be the one who crowns him.
  const pivotal = open.some((l) => {
    const others = activeHouses(s).filter((x) => x !== h);
    const alone = s.king.deputies + voteWeight(s, h, l) > others.reduce((a, x) => a + voteWeight(s, x, l), 0) + effectiveResistance(s, l);
    return alone && s.king.track + passedTrack + l.track + 1 > best + offerValue;
  });
  return { accept: !pivotal && acceptValue > rejectValue, kingThreat };
}

/** The chancellor lets a tied law pass only while the king is no danger to him. */
function tieBreak(s: GameState, h: HouseId): Decision {
  const law = s.agenda[s.voteIndex];
  return { kind: 'tieBreak', pass: votedForAll(s, h) && s.king.track + law.track + 1 < magnateScore(mag(s, h)).total };
}

/** Esteem from the best card to play; after a vetoed acceptance the card may be discarded instead. */
function bestPlay(hand: BenefitCard[], mayDiscard: boolean): number {
  if (!hand.length) return 0;
  const best = Math.max(...hand.map((c) => c.esteem + c.reserve / DUCATS_PER_ESTEEM));
  return mayDiscard ? Math.max(0, best) : best;
}

/** Own Esteem and the strongest opponent's score after this sejm, with or without a veto. */
function outlook(s: GameState, h: HouseId, vetoed: boolean): { mine: number; top: number } {
  const m = mag(s, h);
  const accepts = votedForAll(s, h);
  let mine = magnateScore(m).total;
  if (vetoed) mine += vetoEsteem(s) - (protection(m) ? 0 : vetoCost(s, h) / DUCATS_PER_ESTEEM) + bestPlay(m.hand, accepts);
  else if (accepts) mine += (s.offers[h]?.grant?.esteem ?? 0) + (s.offers[h]?.check ?? 0) / DUCATS_PER_ESTEEM;
  else mine += bestPlay(m.hand, false) + (blockedLaw(s, h) && !m.blockBonusThisEra ? 1 : 0);

  const rivals = activeHouses(s)
    .filter((x) => x !== h)
    .map((x) => {
      const v = guessEsteem(mag(s, x));
      if (vetoed) return v + 0.4;
      // Offers are secret: assume an average one, unless the Czartoryscy have seen it.
      const seen = h === 'czartoryski' && s.peeks.czartoryski === x ? s.offers[x] : undefined;
      if (votedForAll(s, x)) return v + (seen ? (seen.grant?.esteem ?? 0) + seen.check / DUCATS_PER_ESTEEM : 1.4);
      return v + 0.4 + (blockedLaw(s, x) && !mag(s, x).blockBonusThisEra ? 1 : 0);
    });
  const passed = s.agenda.filter((_, i) => s.ballots[i].passed);
  const gain = vetoed || !passed.length ? 0 : passed.reduce((a, l) => a + l.track, 1);
  return { mine, top: Math.max(s.king.track + gain, ...rivals) };
}

/** Breaks the sejm when the opponents' loss outweighs the cost in ducats, deputies and Esteem. */
function veto(s: GameState, h: HouseId, r: () => number): Decision {
  const now = outlook(s, h, false);
  const broken = outlook(s, h, true);
  // A magnate who stays far behind either way gains little from hurting the leader.
  const relevant = broken.mine >= broken.top - 1.5 ? 1 : 0.35;
  const gain = (broken.mine - broken.top - (now.mine - now.top)) * relevant;
  // Vetoing costs more than it seems: frequent vetoers win less often, and others may break the sejm anyway.
  let need = 2 + (1 - s.traits[h]!.boldness) * 1.3 + r() * 0.5;
  const others = activeHouses(s).filter((x) => x !== h && s.ballots.some((b) => b.passed && !b.votes[x]));
  need += others.length * 0.4;
  // A cheap veto is no reason to use it.
  if (h === 'lubomirski') need += 0.5;
  // A lead that survives the sejm is not worth a fight; losing at the very end is.
  if (now.mine > now.top + 1) need += 1.5;
  if (s.sejm === SEJMS && now.mine < now.top && broken.mine >= broken.top) need -= 0.5;
  // In the last sejm somebody who takes the offer hopes that another magnate will do it.
  if (s.sejm === SEJMS && votedForAll(s, h)) need += 1;
  return { kind: 'veto', veto: gain > need, useProtection: true };
}

function chooseCard(s: GameState, h: HouseId): Decision {
  const hand = [...mag(s, h).hand].sort((a, b) => cardValue(a) - cardValue(b));
  const best = hand[hand.length - 1];
  // Foreign support waiting for a rokosz is the last card to give up.
  const spare = hand.find((c) => !savesForRokosz(s, h, c)) ?? hand[0];
  if (!votedForAll(s, h)) return { kind: 'card', cardId: best.id, discard: false };
  if (!sejmBroken(s) || cardValue(best) <= 0) return { kind: 'card', cardId: spare.id, discard: true };
  return { kind: 'card', cardId: best.id, discard: false };
}

const MAG_LINES_BLOCK = [
  'Nie pozwolimy na absolutum dominium! Głosujemy przeciw.',
  'Złota wolność ponad wszystko — przeciw obu ustawom.',
  'Wiem, co król szykuje. Panowie bracia, blokujmy razem!',
  'Żadne starostwo nie kupi naszych głosów.',
];
const MAG_LINES_SUPPORT = [
  'Ustawy rozsądne, Rzeczpospolita potrzebuje skarbu…',
  'Może warto wysłuchać Jego Królewskiej Mości.',
  'Wstrzymujemy się od deklaracji. Zobaczymy przy urnie.',
];
const MAG_LINES_VETO = ['Jeśli trzeba, zerwiemy ten sejm!', 'Liberum veto jest źrenicą wolności!'];
const KING_LINES = [
  'Ustawy te wzmocnią Rzeczpospolitą. Lojalni nie pożałują.',
  'Kto poprze tron, nie wyjdzie z pustymi rękami.',
  'Buława czeka na godnego. Wiecie, o kim mówię.',
  'Skarb jest pełny, a łaska królewska hojna.',
];

function negotiate(s: GameState, role: Role, r: () => number): Decision {
  if (role === 'king') {
    let line = pick(KING_LINES, r);
    const act = activeHouses(s);
    if (r() < 0.4 && act.length) line = `${HOUSES[pick(act, r)].name}, czeka na was buława, jeśli poprzecie ustawy.`;
    return { kind: 'negotiation', speech: line };
  }
  const h = role as HouseId;
  const p = magnatePlan(s, h);
  const t = s.traits[h]!;
  const truthful = r() < t.honesty;
  // Supporters usually pretend to block (to keep the table blaming others).
  const showsBlock = p.accept ? !truthful : true;
  let speech = showsBlock ? pick(MAG_LINES_BLOCK, r) : pick(MAG_LINES_SUPPORT, r);
  if (p.kingThreat > 0.5 && r() < t.boldness * 0.5) speech = pick(MAG_LINES_VETO, r);
  let peek: HouseId | undefined;
  if (h === 'czartoryski') {
    const others = activeHouses(s).filter((x) => x !== h);
    if (others.length) peek = pick(others, r);
  }
  return { kind: 'negotiation', speech, peek };
}

// ---------------------------------------------------------------- army and conflicts

function fullCommit(s: GameState, role: Role, ctx: StrengthCtx): Commitment {
  if (role === 'king') return { banners: s.king.banners, cardIds: [], ducats: s.king.ducats };
  const m = mag(s, role);
  const cards = committableCards(m, ctx).filter((c) => cardBanners(c, ctx) > 0 || c.reserve > 0);
  return { banners: m.banners, cardIds: cards.map((c) => c.id), ducats: m.ducats + cards.reduce((a, c) => a + c.reserve, 0) };
}

const ownStrength = (s: GameState, role: Role, ctx: StrengthCtx = {}) => strength(s, role, fullCommit(s, role, ctx), ctx).total;

/** Strength everybody can see on the table. */
function openStrength(s: GameState, h: HouseId, deputiesPer: number): number {
  const m = mag(s, h);
  const mace = militaryTitlesActive(s) ? m.grants.reduce((a, g) => a + (g.conflictStrength ?? 0), 0) : 0;
  return m.banners + Math.floor(m.deputies / deputiesPer) + mace;
}

/** Public guess of a magnate's strength: what is visible, face-down cards and a purse of unknown size. */
function guessStrength(s: GameState, h: HouseId, rebel: boolean): number {
  const m = mag(s, h);
  return openStrength(s, h, rebel ? 3 : 5) + m.played.length * 1.5 + (rebel ? m.hand.length : 0) + 2;
}

/** Best result on points a magnate can still expect, compared with the strongest opponent. */
function pointsLead(s: GameState, h: HouseId): number {
  const left = SEJMS - s.sejm;
  return magnateScore(mag(s, h)).total - Math.max(s.king.track + left * 0.7, bestRivalEsteem(s, h));
}

/**
 * A trailing magnate with a strong army revolts; the leader on points never does. Declarations are
 * simultaneous, so a stronger rival who may declare as well makes the risk less worth taking.
 */
function declaresRokosz(s: GameState, h: HouseId, r: () => number): boolean {
  const lead = pointsLead(s, h);
  if (lead >= 0) return false;
  const t = s.traits[h]!;
  const others = activeHouses(s).filter((x) => x !== h);
  const help = others.filter((x) => isCourtier(mag(s, x))).reduce((a, x) => a + guessStrength(s, x, false), 0) * 0.25;
  const mine = ownStrength(s, h, { rokoszanin: true, initiator: true });
  const chance = attackChance(Math.round(mine + poolStrength(s) - ownStrength(s, 'king') - help));
  const stronger = others.filter((x) => guessStrength(s, x, true) > mine).length;
  const need = 0.8 + Math.max(-3, lead) * 0.08 - t.boldness * 0.15 + stronger * 0.05;
  return chance >= need && r() < 0.75;
}

/** Strength a magnate has to beat to win a rokosz he only joined: the best initiator with the pool. */
function initiatorClaim(s: GameState): number {
  return Math.max(...s.conflict!.initiators.map((h) => guessStrength(s, h, true))) + poolStrength(s);
}

/**
 * Compares the expected final place for every side. Behind a winning rebel the others are ranked by
 * Esteem (+2 for joining) with the king's defenders at the end; a lost rokosz leaves the count of points.
 */
function side(s: GameState, h: HouseId): Decision {
  const inits = s.conflict!.initiators;
  const king = ownStrength(s, 'king');
  const rebels = inits.reduce((a, x) => a + guessStrength(s, x, true), 0) + poolStrength(s);
  const mine = ownStrength(s, h, { rokoszanin: true });
  const wins = (diff: number) => attackChance(Math.round(diff));
  const rivals = activeHouses(s).filter((x) => x !== h && !inits.includes(x));
  const lead = magnateScore(mag(s, h)).total - Math.max(s.king.track + (SEJMS - s.sejm) * 0.7, ...rivals.map((x) => guessEsteem(mag(s, x))));
  const onPoints = (change: number) => 0.25 + 0.75 / (1 + Math.exp(-(lead + change)));
  const value = (p: number, won: number, change: number) => p * won + (1 - p) * onPoints(change);

  const crown = mine > initiatorClaim(s) ? 0.5 : 0;
  const options: [RokoszSide, number][] = [['neutral', value(wins(rebels - king), 0.4, 0)]];
  // A leader on points has no reason to help end the game early.
  if (lead < 0) options.push(['join', value(wins(rebels + mine - king), 0.4 + crown, -3)]);
  if (isCourtier(mag(s, h))) options.push(['defend', value(wins(rebels - king - ownStrength(s, h)), 0.1, -1)]);
  options.sort((a, b) => b[1] - a[1]);
  return { kind: 'side', side: options[0][0] };
}

function declaresZamach(s: GameState): boolean {
  const act = activeHouses(s);
  const theirs = act.reduce((a, h) => a + guessStrength(s, h, false), 0);
  const chance = attackChance(Math.round(ownStrength(s, 'king') - theirs));
  // Last on points already, the king risks nothing: a lost zamach is the last place as well.
  const gap = Math.min(...s.houses.map((h) => (mag(s, h).eliminated ? -Infinity : guessEsteem(mag(s, h))))) - s.king.track;
  // He strikes when stronger than what lies on the table and hopes the magnates save their cards and ducats.
  if (gap > 0 && s.sejm === SEJMS) return ownStrength(s, 'king') > act.reduce((a, h) => a + openStrength(s, h, 5), 0);
  if (gap > 3 && s.sejm === SEJMS - 1 && chance >= 0.25) return true;
  // Hidden cards and ducats usually add about two points to what is visible.
  const ahead = s.king.track - bestRivalEsteem(s) - 2;
  const last = s.sejm === SEJMS;
  const need = last ? (ahead > 0 ? 0.97 : 0.5) : ahead > 0 ? 0.95 : 0.75;
  return chance >= need - s.traits.king!.boldness * 0.1;
}

function commit(s: GameState, role: Role): Decision {
  const c = s.conflict!;
  const ctx = conflictCtx(c, role);
  const full = fullCommit(s, role, ctx);
  if (role === 'king' || ctx.initiator) return { kind: 'commit', commit: full };
  // Whoever joined pays the full price only with a real chance to beat the initiators.
  if (ctx.rokoszanin && ownStrength(s, role, ctx) > initiatorClaim(s)) return { kind: 'commit', commit: full };
  const m = mag(s, role);
  if (!ctx.zamachDefense) {
    // A king's defender takes the cards back, unlike the ducats spent from them; a rebel may lose their Esteem.
    const free = m.played.filter((p) => cardBanners(p, ctx) > 0 && !p.reserve && (!ctx.rokoszanin || p.esteem <= 0));
    return { kind: 'commit', commit: { banners: m.banners, cardIds: free.map((p) => p.id), ducats: 0 } };
  }

  // Zamach: the leader has the most to lose, the others only top the defence up to a safe margin.
  const houses = c.defenders as HouseId[];
  const open = houses.reduce((a, h) => a + openStrength(s, h, 5), 0);
  const gap = ownStrength(s, 'king') + 5 - open;
  const leads = magnateScore(m).total >= bestRivalEsteem(s, role);
  let missing = Math.ceil(gap * (leads ? 0.7 : 1 / houses.length));
  // Cheapest strength first; cards with no positive Esteem and no reserve cost nothing.
  const cost = (p: BenefitCard) => Math.max(0, p.esteem) + p.reserve / DUCATS_PER_ESTEEM;
  const cards = m.played.filter((p) => cardBanners(p, ctx) > 0).sort((a, b) => cost(a) / cardBanners(a, ctx) - cost(b) / cardBanners(b, ctx));
  const cardIds: string[] = [];
  // Committed cards are lost with their reserve anyway, so all of it goes to the quick muster.
  let reserve = 0;
  for (const p of cards) {
    if (missing <= 0 && cost(p) > 0) break;
    cardIds.push(p.id);
    reserve += p.reserve;
    missing -= cardBanners(p, ctx);
  }
  missing -= Math.floor(reserve / 3);
  const ducats = reserve + Math.min(Math.floor(m.ducats / 3), Math.max(0, missing)) * 3;
  return { kind: 'commit', commit: { banners: m.banners, cardIds, ducats } };
}

/** Banners mustered now can still fight in a rokosz after the next sejm. */
const rokoszAhead = (s: GameState) => !s.rokoszUsed && ROKOSZ_SEJMS.includes(s.sejm + 1);

function muster(s: GameState, role: Role, r: () => number): Decision {
  // Conflicts come before mustering, so banners bought in the last sejm never fight.
  if (s.sejm === SEJMS) return { kind: 'muster', buy: 0 };
  const t = s.traits[role]!;
  const act = activeHouses(s);
  if (role === 'king') {
    const rebels = rokoszAhead(s) ? act : [];
    const threat = Math.max(0, ...rebels.map((h) => guessStrength(s, h, true) + poolStrength(s)));
    const deficit = threat - ownStrength(s, 'king') + 1;
    const spare = Math.max(0, s.king.ducats - (s.sejm % 2 === 0 ? upkeep('king', s.king.banners) : 0) - 6);
    const behind = s.king.track < bestRivalEsteem(s);
    // Far behind before the last sejm only a zamach is left, so the army gets every spare ducat.
    const desperate = s.sejm === SEJMS - 1 && s.king.track + 6 < bestRivalEsteem(s);
    const ambition = s.sejm >= 4 && behind ? Math.floor(maxMuster(s, 'king', spare) * (desperate ? 1 : 0.3 + t.boldness * 0.5)) : 0;
    return { kind: 'muster', buy: Math.max(0, Math.min(Math.max(deficit, ambition), maxMuster(s, 'king', spare))) };
  }
  const m = mag(s, role);
  // The shield against a zamach protects everybody, so it is bought only when the threat is real:
  // late in the game and with a king who trails on points and may have nothing to lose.
  const gap = ownStrength(s, 'king') - act.reduce((a, h) => a + openStrength(s, h, 5), 0);
  const threat = s.sejm >= SEJMS - 2 && s.king.track < bestRivalEsteem(s);
  const shield = threat && gap > 0 ? Math.ceil(gap / act.length) : 0;
  const rebel = rokoszAhead(s) && t.boldness > 0.6 && pointsLead(s, role) < 0 && r() < 0.6;
  const budget = rebel ? m.ducats - 2 : m.ducats - 4;
  const want = rebel ? 6 : shield;
  return { kind: 'muster', buy: Math.min(want, maxMuster(s, role, Math.max(0, budget))) };
}
