import {
  BENEFITS,
  COURT_THRESHOLDS,
  DEFENDER_BONUS,
  ENVOYS,
  ERA_NAMES,
  GRANTS,
  HOUSE_ORDER,
  HOUSES,

  KING_UPKEEP_PER,
  LAWS,
  MAGNATE_UPKEEP_PER,
  ROKOSZ_SEJMS,
  TRACK_MAX,
} from './data';
import { hashSeed, makeRand, mulberry32, shuffle } from './rng';
import {
  activeHouses,
  bannersAutoCommitted,
  bannersOf,
  blockedLaw,
  canVeto,
  chancellor,
  committableCards,
  committedReserve,
  countBallot,
  ducatsOf,
  effectiveResistance,
  grantsToDraw,
  agendaAllowed,
  lawAvailable,
  isCourtier,
  kingIncome,
  trackPerSuccessfulSejm,
  treasuryPart,
  mag,
  magnateIncome,
  magnateScore,
  magnateTax,
  maxMuster,
  musterAllowed,
  musterCost,
  poolStrength,
  protection,
  sacrifice,
  sejmBroken,
  strength,
  upkeep,
  vetoBanned,
  vetoCost,
  vetoEsteem,
  votedForAll,
  type StrengthCtx,
} from './rules';
import type {
  BenefitCard,
  Commitment,
  ConflictInfo,
  Decision,
  Era,
  GameOptions,
  GameResult,
  GameState,
  HouseId,
  LawCard,
  LogEntry,
  MagnateState,
  Phase,
  Role,
  Standing,
} from './types';

export function roleName(r: Role): string {
  return r === 'king' ? 'Król' : HOUSES[r].name;
}

function log(s: GameState, text: string, kind: LogEntry['kind'] = 'info', role?: Role) {
  s.log.push({ sejm: s.sejm, text, kind, role });
}

function rand(s: GameState): number {
  const [v, n] = mulberry32(s.rngState);
  s.rngState = n;
  return v;
}

function d6(s: GameState): number {
  return 1 + Math.floor(rand(s) * 6);
}

function clone(s: GameState): GameState {
  return structuredClone(s);
}

// ---------------------------------------------------------------- setup

const byCode = (a: LawCard, b: LawCard) => a.code.localeCompare(b.code);

/** Laws of an era lie face up; their order only matters for display. */
function eraLaws(era: Era) {
  return LAWS.filter((l) => l.era === era).sort(byCode);
}

/** Laws that failed, were vetoed or taken off the agenda may be proposed again in the same era. */
function returnLaws(s: GameState, laws: LawCard[]) {
  s.lawsLeft[s.era] = [...s.lawsLeft[s.era], ...laws].sort(byCode);
}

export function createGame(opts: GameOptions): GameState {
  const seed = opts.seed ?? Math.floor(Math.random() * 2 ** 31);
  const r = makeRand(seed);
  let houses = [...HOUSE_ORDER];
  if (opts.players === 4) {
    const candidates = houses.filter((h) => h !== opts.human);
    const out = candidates[Math.floor(r() * candidates.length)];
    houses = houses.filter((h) => h !== out);
  }
  const magDeputies = opts.players === 4 ? 20 : 15;
  const grantDeck = shuffle(GRANTS, r);
  const magnates: Partial<Record<HouseId, MagnateState>> = {};
  for (const h of houses) {
    magnates[h] = {
      id: h,
      deputies: magDeputies,
      ducats: HOUSES[h].ducats,
      banners: HOUSES[h].banners,
      esteemTokens: 0,
      hand: [],
      played: [],
      grants: [],
      blockBonusThisEra: false,
      eliminated: false,
    };
  }
  const traits: GameState['traits'] = {};
  for (const role of ['king', ...houses] as Role[]) {
    traits[role] = { greed: 0.3 + r() * 0.7, boldness: r(), honesty: 0.3 + r() * 0.6 };
  }
  const s: GameState = {
    seed,
    rngState: hashSeed(seed, 'game'),
    human: opts.human,
    houses,
    king: {
      deputies: 15,
      ducats: 15,
      banners: 6,
      track: 0,
      grantHand: grantDeck.splice(0, 4),
      thresholdsReached: [],
    },
    magnates,
    pool: 100 - 15 - magDeputies * houses.length,
    sejm: 1,
    era: 1,
    phase: 'income',
    waitingFor: [],
    pending: {},
    lawsLeft: { 1: eraLaws(1), 2: eraLaws(2), 3: eraLaws(3) },
    returningLawIds: [],
    grantDeck,
    benefitDeck: [],
    envoyDeck: shuffle(ENVOYS, r),
    envoy: null,
    agendaOptions: [],
    agenda: [],
    directives: [],
    draftDraw: {},
    draftReceived: {},
    offers: {},
    peeks: {},
    speeches: [],
    voteIndex: 0,
    ballots: [],
    veto: null,
    vetoesThisEra: 0,
    trackAtSejmStart: 0,
    rokoszUsed: false,
    conflict: null,
    traits,
    log: [],
    result: null,
  };
  log(s, `Zasiadają: Król, ${houses.map((h) => HOUSES[h].name).join(', ')}.`, 'info');
  enter(s, 'income');
  return s;
}

// ---------------------------------------------------------------- public API

export function canAdvance(s: GameState): boolean {
  return s.phase !== 'gameOver' && s.waitingFor.every((r) => s.pending[r] !== undefined);
}

export function submit(state: GameState, role: Role, d: Decision): GameState {
  if (!state.waitingFor.includes(role)) return state;
  const s = clone(state);
  s.pending[role] = d;
  return s;
}

export function advance(state: GameState): GameState {
  if (!canAdvance(state)) return state;
  const s = clone(state);
  switch (s.phase) {
    case 'income':
      enter(s, s.envoy?.everyonePaysDucatsOrDisbands ? 'plague' : 'agenda');
      break;
    case 'plague':
      resolvePlague(s);
      enter(s, 'agenda');
      break;
    case 'agenda':
      resolveAgenda(s);
      if (marshals(s).length && s.agenda.length > 1) enter(s, 'marshal');
      else enter(s, s.sejm % 2 === 1 ? 'draft1' : 'offers');
      break;
    case 'marshal':
      resolveMarshal(s);
      enter(s, s.sejm % 2 === 1 ? 'draft1' : 'offers');
      break;
    case 'draft1':
      resolveDraft1(s);
      enter(s, 'draft2');
      break;
    case 'draft2':
      resolveDraft2(s);
      enter(s, 'offers');
      break;
    case 'offers':
      resolveOffers(s);
      enter(s, 'negotiation');
      break;
    case 'negotiation':
      resolveNegotiation(s);
      enter(s, 'voting');
      break;
    case 'voting': {
      countVotes(s);
      const b = s.ballots[s.voteIndex];
      enter(s, b.za === b.przeciw + b.resistance && chancellor(s) ? 'tieBreak' : 'reveal');
      break;
    }
    case 'tieBreak':
      resolveTie(s);
      enter(s, 'reveal');
      break;
    case 'reveal':
      if (s.voteIndex + 1 < s.agenda.length) {
        s.voteIndex++;
        enter(s, 'voting');
      } else if (vetoBanned(s)) {
        log(s, 'Tego sejmu nie można zerwać.');
        enterCards(s);
      } else enter(s, 'veto');
      break;
    case 'veto':
      resolveVeto(s);
      if (sejmBroken(s)) enter(s, 'vetoReveal');
      else enterCards(s);
      break;
    case 'vetoReveal':
      enterCards(s);
      break;
    case 'cards':
      enter(s, 'settlement');
      break;
    case 'settlement':
      if (s.sejm >= 3) enterDeclarations(s);
      else enterMuster(s);
      break;
    case 'rokoszDeclare':
      resolveRokoszDeclare(s);
      break;
    case 'rokoszSides':
      resolveSides(s);
      enter(s, 'conflictCommit');
      break;
    case 'zamachDeclare':
      resolveZamachDeclare(s);
      break;
    case 'conflictCommit':
      enter(s, 'conflictResult');
      break;
    case 'conflictResult':
      // Only a lost rokosz leaves the game running; the king may still strike in the same sejm.
      if (s.result) enter(s, 'gameOver');
      else enter(s, 'zamachDeclare');
      break;
    case 'muster':
      resolveMuster(s);
      afterSejm(s);
      break;
    case 'eraEnd':
      nextSejm(s);
      break;
  }
  return s;
}

// ---------------------------------------------------------------- phase entry

/** Conflicts are declared after settlement and before mustering: first a rokosz, then a zamach. */
function enterDeclarations(s: GameState) {
  enter(s, !s.rokoszUsed && ROKOSZ_SEJMS.includes(s.sejm) ? 'rokoszDeclare' : 'zamachDeclare');
}

function enterMuster(s: GameState) {
  if (musterAllowed(s)) {
    enter(s, 'muster');
    return;
  }
  log(s, 'Traktat pokojowy: w tym sejmie nikt się nie zbroi.');
  afterSejm(s);
}

/** Skips the card step when nobody has anything to choose. */
function enterCards(s: GameState) {
  enter(s, cardChoosers(s).length ? 'cards' : 'settlement');
}

/** Magnates with a real choice: several cards, or play/discard after a vetoed offer. */
function cardChoosers(s: GameState): HouseId[] {
  return activeHouses(s).filter((h) => {
    const n = mag(s, h).hand.length;
    return n > 1 || (n === 1 && sejmBroken(s) && votedForAll(s, h));
  });
}

function enter(s: GameState, phase: Phase) {
  s.phase = phase;
  // Decisions of the previous phase are still needed by phases that resolve on entry.
  const prevPending = s.pending;
  s.pending = {};
  s.waitingFor = [];
  const act = activeHouses(s);
  switch (phase) {
    case 'income': {
      s.trackAtSejmStart = s.king.track;
      s.agenda = [];
      s.offers = {};
      s.peeks = {};
      s.speeches = [];
      s.voteIndex = 0;
      s.ballots = [];
      s.veto = null;
      s.conflict = null;
      log(s, `Sejm ${s.sejm} · Epoka ${roman(s.era)}: ${ERA_NAMES[s.era]}`, 'phase');
      s.envoy = s.envoyDeck.shift()!;
      const inc = kingIncome(s);
      s.king.ducats += inc;
      log(s, `Dochód króla: ${inc} d.`, 'info', 'king');
      collectIncome(s);
      log(s, `Przybywa: ${s.envoy.name} — ${s.envoy.text}.`, 'drama');
      break;
    }
    case 'plague': {
      // Only players able to choose are asked; the rest is settled automatically.
      const { ducats, banners } = s.envoy!.everyonePaysDucatsOrDisbands!;
      s.waitingFor = (['king', ...act] as Role[]).filter((r) => ducatsOf(s, r) >= ducats && bannersOf(s, r) >= banners);
      break;
    }
    case 'agenda':
      s.agendaOptions = s.lawsLeft[s.era].filter((l) => lawAvailable(s, l));
      s.waitingFor = ['king'];
      break;
    case 'marshal':
      s.waitingFor = marshals(s);
      break;
    case 'draft1': {
      const inUse = new Set(act.flatMap((h) => mag(s, h).played.map((c) => c.id)));
      s.benefitDeck = shuffle(
        BENEFITS.filter((b) => !inUse.has(b.id)),
        () => rand(s),
      );
      s.draftDraw = {};
      s.draftReceived = {};
      for (const h of act) s.draftDraw[h] = s.benefitDeck.splice(0, 3);
      s.waitingFor = [...act];
      log(s, 'Początek epoki: magnaci w tajemnicy wybierają karty korzyści.');
      break;
    }
    case 'draft2':
      s.waitingFor = [...act];
      break;
    case 'offers': {
      const n = drawGrants(s, grantsToDraw(s));
      log(s, n ? `Król dobiera nadania (${n}) i przygotowuje zakryte oferty.` : 'Talia nadań jest pusta. Król przygotowuje oferty z tego, co ma w ręce.', 'info', 'king');
      s.waitingFor = ['king'];
      break;
    }
    case 'negotiation':
      s.waitingFor = ['king', ...act];
      break;
    case 'voting':
      s.waitingFor = [...act];
      break;
    case 'tieBreak':
      s.waitingFor = [chancellor(s)!];
      break;
    case 'reveal':
      logBallot(s);
      break;
    case 'veto':
      s.waitingFor = act.filter((h) => canVeto(s, h));
      break;
    case 'vetoReveal':
      break;
    case 'cards':
      s.waitingFor = cardChoosers(s);
      break;
    case 'settlement':
      s.pending = prevPending;
      settle(s);
      s.pending = {};
      break;
    case 'muster':
      s.waitingFor = ['king', ...act];
      break;
    case 'rokoszDeclare':
      s.waitingFor = [...act];
      break;
    case 'zamachDeclare':
      s.waitingFor = ['king'];
      break;
    case 'rokoszSides':
      s.waitingFor = act.filter((h) => !s.conflict!.initiators.includes(h));
      break;
    case 'conflictCommit':
      s.waitingFor = [...s.conflict!.attackers, ...s.conflict!.defenders];
      break;
    case 'conflictResult':
      s.pending = prevPending;
      resolveConflict(s);
      s.pending = {};
      break;
    case 'eraEnd':
      endEra(s);
      break;
    case 'gameOver':
      break;
  }
}

function roman(e: number) {
  return ['', 'I', 'II', 'III'][e];
}

/** Moves up to n grants to the king's hand; an exhausted deck is never reshuffled. */
function drawGrants(s: GameState, n: number): number {
  const drawn = s.grantDeck.splice(0, n);
  s.king.grantHand.push(...drawn);
  return drawn.length;
}

/** Moves up to n ducats from a magnate to the king. */
function payKing(s: GameState, h: HouseId, n: number): number {
  const m = mag(s, h);
  const paid = Math.min(m.ducats, n);
  m.ducats -= paid;
  s.king.ducats += paid;
  return paid;
}

/** Start-of-sejm money other than the king's own income: leases, the customs duty, the treasurer. */
function collectIncome(s: GameState) {
  const tax = magnateTax(s);
  for (const h of activeHouses(s)) {
    const m = mag(s, h);
    const inc = magnateIncome(m);
    if (inc) {
      m.ducats += inc;
      log(s, `${HOUSES[h].name}: stały dochód z nadań ${inc} d.`, 'info', h);
    }
    if (tax) {
      const paid = payKing(s, h, tax);
      if (paid) log(s, `${HOUSES[h].name}: cło generalne, ${paid} d dla króla.`, 'info', h);
    }
  }
  for (const h of activeHouses(s)) {
    const m = mag(s, h);
    const taken = Math.min(s.king.ducats, m.grants.reduce((a, g) => a + (g.takesKingDucatsPerSejm ?? 0), 0));
    if (!taken) continue;
    s.king.ducats -= taken;
    m.ducats += taken;
    log(s, `${HOUSES[h].name}: podskarbiostwo bierze ${taken} d ze skarbu króla.`, 'info', h);
  }
}

function resolvePlague(s: GameState) {
  const { ducats, banners } = s.envoy!.everyonePaysDucatsOrDisbands!;
  for (const r of ['king', ...activeHouses(s)] as Role[]) {
    const p = r === 'king' ? s.king : mag(s, r);
    const canDisband = p.banners >= banners;
    const pay = p.ducats >= ducats ? !canDisband || (decision(s, r, 'plague')?.pay ?? true) : !canDisband;
    if (pay) {
      const paid = Math.min(p.ducats, ducats);
      p.ducats -= paid;
      log(s, `${roleName(r)}: zaraza kosztuje ${paid} d.`, 'info', r);
    } else {
      p.banners -= banners;
      log(s, `${roleName(r)}: zaraza, rozpuszczona chorągiew (${banners}).`, 'info', r);
    }
  }
}

// ---------------------------------------------------------------- resolvers

function decision<K extends Decision['kind']>(s: GameState, r: Role, kind: K) {
  const d = s.pending[r];
  return d && d.kind === kind ? (d as Extract<Decision, { kind: K }>) : undefined;
}

function resolveAgenda(s: GameState) {
  const opts = s.agendaOptions;
  const wanted = [...new Set((decision(s, 'king', 'agenda')?.keep ?? []).map((i) => opts[i]).filter(Boolean))];
  // Fill up with the most valuable law, but propose a second returning law only when no new one is left.
  const byValue = [...opts].sort((a, b) => b.track - a.track);
  const agenda: LawCard[] = [];
  for (const l of [...wanted, ...byValue]) {
    if (agenda.length < 2 && !agenda.includes(l) && agendaAllowed(s, [...agenda, l])) agenda.push(l);
  }
  s.agenda = agenda;
  const chosen = new Set(s.agenda.map((l) => l.id));
  s.lawsLeft[s.era] = s.lawsLeft[s.era].filter((l) => !chosen.has(l.id));
  log(s, `Propozycje od tronu: ${s.agenda.map((l) => `${l.code} ${l.name} (opór ${effectiveResistance(s, l)}, tor +${l.track})`).join(' oraz ')}.`, 'info', 'king');
}

/** Holders of a marshal's staff, starting from the king's left. */
function marshals(s: GameState): HouseId[] {
  return activeHouses(s).filter((h) => mag(s, h).grants.some((g) => g.removeLawFromAgendaOncePerSejm));
}

/** At most one law leaves the agenda per sejm; the holder closest to the king's left goes first. */
function resolveMarshal(s: GameState) {
  for (const h of marshals(s)) {
    const id = decision(s, h, 'marshal')?.removeId;
    const law = s.agenda.find((l) => l.id === id);
    if (!law) continue;
    s.agenda = s.agenda.filter((l) => l !== law);
    const returns = s.sejm % 2 === 1;
    if (returns) returnLaws(s, [law]);
    log(s, `${HOUSES[h].name}: laska marszałkowska zdejmuje z obrad ${law.code} ${law.name}. ${returns ? 'Ustawa wraca między nierozpatrzone.' : 'Ustawa odpada z gry.'}`, 'drama', h);
    return;
  }
}

function leftNeighbor(s: GameState, h: HouseId): HouseId {
  const act = activeHouses(s);
  return act[(act.indexOf(h) + 1) % act.length];
}

function resolveDraft1(s: GameState) {
  for (const h of activeHouses(s)) {
    const draw = s.draftDraw[h]!;
    const keepId = decision(s, h, 'draft')?.keepId ?? draw[0].id;
    const kept = draw.find((c) => c.id === keepId) ?? draw[0];
    mag(s, h).hand = [kept];
    s.draftReceived[leftNeighbor(s, h)] = draw.filter((c) => c.id !== kept.id);
  }
}

function resolveDraft2(s: GameState) {
  for (const h of activeHouses(s)) {
    const got = s.draftReceived[h] ?? [];
    if (!got.length) continue;
    const keepId = decision(s, h, 'draft')?.keepId ?? got[0].id;
    const kept = got.find((c) => c.id === keepId) ?? got[0];
    mag(s, h).hand.push(kept);
  }
  log(s, 'Każdy magnat ma w ręce 2 karty korzyści na tę epokę.');
}

function resolveOffers(s: GameState) {
  const d = decision(s, 'king', 'offers');
  const usedChecks = new Set<number>();
  // The king hands over his own banners, so he cannot promise more than he has.
  let banners = s.king.banners;
  for (const h of activeHouses(s)) {
    const o = d?.offers[h];
    let check = o?.check ?? 0;
    if (usedChecks.has(check) || check < 0 || check > 10) {
      check = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find((c) => !usedChecks.has(c))!;
    }
    usedChecks.add(check);
    let grant = null;
    if (o?.grantId) {
      const idx = s.king.grantHand.findIndex((g) => g.id === o.grantId && g.banners <= banners);
      if (idx >= 0) {
        grant = s.king.grantHand.splice(idx, 1)[0];
        banners -= grant.banners;
      }
    }
    s.offers[h] = { grant, check };
  }
  log(s, 'Przed każdym magnatem leży zakryty stosik: nadanie albo „brak nadania” i czek.', 'info', 'king');
}

function resolveNegotiation(s: GameState) {
  const order: Role[] = ['king', ...activeHouses(s)];
  for (const r of order) {
    const d = decision(s, r, 'negotiation');
    if (d?.speech) {
      s.speeches.push({ role: r, text: d.speech });
      log(s, `„${d.speech}”`, 'speech', r);
    }
    if (r === 'czartoryski' && d?.peek && d.peek !== 'czartoryski' && s.offers[d.peek]) {
      s.peeks.czartoryski = d.peek;
      log(s, `Czartoryscy zaglądają dyskretnie do oferty dla: ${HOUSES[d.peek].name}.`, 'info', 'czartoryski');
    }
  }
}

function countVotes(s: GameState) {
  const votes: Partial<Record<HouseId, boolean>> = {};
  for (const h of activeHouses(s)) votes[h] = decision(s, h, 'vote')?.yes ?? false;
  s.ballots[s.voteIndex] = countBallot(s, s.agenda[s.voteIndex], votes);
}

function resolveTie(s: GameState) {
  const h = chancellor(s)!;
  const b = s.ballots[s.voteIndex];
  b.tieBreaker = h;
  b.passed = decision(s, h, 'tieBreak')?.pass ?? false;
}

function logBallot(s: GameState) {
  const l = s.agenda[s.voteIndex];
  const b = s.ballots[s.voteIndex];
  const tie = b.tieBreaker ? ` Remis rozstrzyga pieczęć kanclerska (${HOUSES[b.tieBreaker].name}).` : '';
  log(s, `${l.code} ${l.name}: ZA ${b.za}, PRZECIW ${b.przeciw} + opór ${b.resistance}.${tie} Ustawa ${b.passed ? 'ma większość' : 'upada'}.`, 'drama');
}

function resolveVeto(s: GameState) {
  const vetoers = activeHouses(s).filter((h) => canVeto(s, h) && decision(s, h, 'veto')?.veto);
  const protectedBy = vetoers.filter((h) => {
    const m = mag(s, h);
    const wanted = decision(s, h, 'veto')?.useProtection || m.ducats < vetoCost(s, h);
    return wanted && protection(m);
  });
  s.veto = { vetoers, protectedBy };
  log(
    s,
    vetoers.length ? `Nie pozwalam! Sejm zrywają: ${vetoers.map((h) => HOUSES[h].name).join(', ')}.` : 'Nikt nie zgłasza weta. Uchwały sejmu są ważne.',
    vetoers.length ? 'drama' : 'info',
  );
}

function takeFromPool(s: GameState, n: number): number {
  const t = Math.min(n, s.pool);
  s.pool -= t;
  return t;
}

function benefitValue(c: BenefitCard) {
  return c.esteem * 1.5 + c.banners * 0.3 + c.reserve * 0.25;
}

function applyImmediate(s: GameState, law: LawCard, against: HouseId[]) {
  const im = law.immediate;
  if (im.kingBanners) s.king.banners += im.kingBanners;
  if (im.kingDucats) s.king.ducats += im.kingDucats;
  for (const h of activeHouses(s)) {
    const m = mag(s, h);
    if (im.magnatesPayKing) payKing(s, h, im.magnatesPayKing);
    if (im.magnatesPayKingPerFullDeputies) {
      const { per, ducats } = im.magnatesPayKingPerFullDeputies;
      payKing(s, h, Math.floor(m.deputies / per) * ducats);
    }
    if (im.militaryTitleHoldersGiveKingBanners && m.grants.some((g) => g.militaryTitle)) {
      const given = Math.min(m.banners, im.militaryTitleHoldersGiveKingBanners);
      m.banners -= given;
      s.king.banners += given;
    }
    if (im.magnatesReturnDeputiesToPool) {
      const back = Math.floor(m.deputies * im.magnatesReturnDeputiesToPool.fraction);
      m.deputies -= back;
      s.pool += back;
    }
    if (im.esteemForAgainstVoters && against.includes(h)) m.esteemTokens += im.esteemForAgainstVoters;
  }
}

/** A broken sejm: no laws, no offers, no track, no blockade bonus. */
function settleBroken(s: GameState) {
  const { vetoers, protectedBy } = s.veto!;
  const esteem = vetoEsteem(s);
  for (const h of vetoers) {
    const m = mag(s, h);
    const cover = protectedBy.includes(h) ? protection(m) : undefined;
    const cost = cover ? 0 : vetoCost(s, h);
    if (cover) cover.spent = true;
    m.ducats -= cost;
    const back = Math.min(3, m.deputies);
    m.deputies -= back;
    s.pool += back;
    m.esteemTokens += esteem;
    const paid = cover ? 'protekcja królewska anuluje koszt weta' : `weto kosztuje ${cost} d`;
    const why = esteem > 0 ? '+1 Estymy za obronę przed ważną reformą' : '−1 Estymy za zerwanie sejmu dla prywaty';
    log(s, `${HOUSES[h].name}: ${paid}, posłowie do puli: ${back}, ${why}.`, 'info', h);
  }
  s.vetoesThisEra += 1;
  const took = takeFromPool(s, s.agenda.length);
  s.king.deputies += took;
  log(s, `Zerwane ustawy przepadają, król bierze z puli posłów: ${took}. Oferty wracają do króla.`, 'info', 'king');
  for (const h of activeHouses(s)) {
    const o = s.offers[h];
    if (o?.grant) s.king.grantHand.push(o.grant);
    const choice = decision(s, h, 'card');
    if (votedForAll(s, h) && choice?.discard) discardCard(s, h, choice.cardId);
    else playCard(s, h, choice?.cardId ?? null);
  }
}

function settle(s: GameState) {
  const act = activeHouses(s);
  let trackGained = 0;
  const moveTrack = (n: number) => {
    const before = s.king.track;
    s.king.track = Math.max(0, Math.min(TRACK_MAX, s.king.track + n));
    trackGained += s.king.track - before;
  };

  if (sejmBroken(s)) settleBroken(s);
  else {
    // 1. passed laws
    s.agenda.forEach((law, i) => {
      if (!s.ballots[i].passed) return;
      s.directives.push(law);
      moveTrack(law.track);
      log(s, `${law.code} ${law.name} przyjęta: król +${law.track} na torze i 1 karta nadań. ${law.immediateText !== '—' ? law.immediateText + '.' : ''}`, 'drama', 'king');
      drawGrants(s, 1);
      applyImmediate(s, law, act.filter((h) => !s.ballots[i].votes[h]));
    });
    // 2. failed laws
    const failed = s.ballots.filter((b) => !b.passed).length;
    if (failed) {
      const took = takeFromPool(s, failed);
      s.king.deputies += took;
      log(s, `Upadłe ustawy zniechęcają drobną szlachtę: król bierze z puli posłów: ${took}.`, 'info', 'king');
    }
    // 3. blockade bonus
    for (const h of act) {
      if (blockedLaw(s, h)) {
        const m = mag(s, h);
        const bonus = !m.blockBonusThisEra;
        if (bonus) {
          m.blockBonusThisEra = true;
          m.esteemTokens += 1;
        }
        if (m.deputies > 0) {
          m.deputies -= 1;
          s.king.deputies += 1;
        }
        log(s, `${HOUSES[h].name}: ${bonus ? 'premia za blokadę +1 Estymy' : 'premia za blokadę była już w tej epoce'}, 1 poseł przechodzi do króla.`, 'info', h);
      }
    }
    // 4. offers
    let badCheck = false;
    for (const h of act) {
      const o = s.offers[h]!;
      const m = mag(s, h);
      const cardId = decision(s, h, 'card')?.cardId ?? null;
      if (votedForAll(s, h)) {
        if (o.grant) {
          m.grants.push(o.grant);
          m.deputies += takeFromPool(s, o.grant.deputies);
          const banners = Math.min(s.king.banners, o.grant.banners);
          s.king.banners -= banners;
          m.banners += banners;
        }
        let paid = o.check;
        if (s.king.ducats < o.check) {
          paid = s.king.ducats;
          const missing = o.check - paid;
          m.esteemTokens += Math.ceil(missing / 4);
          badCheck = true;
          log(s, `Czek bez pokrycia! Król oddaje cały skarb, ${HOUSES[h].name} dostają ${Math.ceil(missing / 4)} Estymy.`, 'drama', 'king');
        }
        s.king.ducats -= paid;
        m.ducats += paid;
        log(s, `${HOUSES[h].name} przyjmują ofertę: ${o.grant ? o.grant.name : 'brak nadania'} i czek na ${o.check} d.`, 'drama', h);
        discardCard(s, h, cardId);
      } else {
        if (o.grant) s.king.grantHand.push(o.grant);
        playCard(s, h, cardId);
      }
    }
    // 5. a sejm that passed something strengthens the king
    const bonus = trackPerSuccessfulSejm(s);
    if (s.ballots.some((b) => b.passed)) {
      if (bonus) {
        moveTrack(bonus);
        log(s, `Sejm uchwalił ustawę: król +${bonus} na torze.`, 'info', 'king');
      }
    } else log(s, 'Sejm niczego nie uchwalił: znacznik króla stoi w miejscu.', 'info', 'king');
    if (badCheck) {
      const lose = trackGained + 3;
      s.king.track = Math.max(0, s.king.track - lose);
      log(s, `Kara za czek bez pokrycia: król traci ${lose} pól toru.`, 'drama', 'king');
    }
  }
  const back = s.agenda.filter((l) => !s.directives.includes(l));
  s.returningLawIds.push(...back.map((l) => l.id));
  returnLaws(s, back);
  // 6. court party thresholds
  for (const t of COURT_THRESHOLDS) {
    if (s.king.deputies >= t && !s.king.thresholdsReached.includes(t)) {
      s.king.thresholdsReached.push(t);
      s.king.banners += 3;
      log(s, `Stronnictwo dworskie rośnie (${t} posłów): król bierze 3 chorągwie.`, 'info', 'king');
    }
  }
}

/** Card played automatically when none is chosen, e.g. after a veto. */
export function bestBenefit(hand: BenefitCard[]): BenefitCard | undefined {
  return hand.reduce<BenefitCard | undefined>((best, c) => (!best || benefitValue(c) > benefitValue(best) ? c : best), undefined);
}

function playCard(s: GameState, h: HouseId, cardId: string | null) {
  const m = mag(s, h);
  if (!m.hand.length) return;
  let idx = m.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) idx = m.hand.indexOf(bestBenefit(m.hand)!);
  m.played.push(m.hand.splice(idx, 1)[0]);
}

function discardCard(s: GameState, h: HouseId, cardId: string | null) {
  const m = mag(s, h);
  if (!m.hand.length) return;
  let idx = m.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) {
    idx = m.hand.reduce((worst, c, i) => (benefitValue(c) < benefitValue(m.hand[worst]) ? i : worst), 0);
  }
  m.hand.splice(idx, 1);
}

function resolveMuster(s: GameState) {
  for (const r of s.waitingFor) {
    const wanted = Math.max(0, Math.floor(decision(s, r, 'muster')?.buy ?? 0));
    const buy = Math.min(wanted, maxMuster(s, r, ducatsOf(s, r)));
    if (!buy) continue;
    const cost = musterCost(s, r, buy);
    const p = r === 'king' ? s.king : mag(s, r);
    p.ducats -= cost;
    p.banners += buy;
    log(s, `${roleName(r)}: zaciąg, chorągwie +${buy} za ${cost} d.`, 'info', r);
  }
}

function resolveRokoszDeclare(s: GameState) {
  // Hidden cards are revealed at once: everybody who played "za" is an initiator.
  const initiators = activeHouses(s).filter((h) => decision(s, h, 'declare')?.declare);
  if (!initiators.length) {
    log(s, 'Rokosz? Wszyscy magnaci odkrywają kartę „przeciw”.');
    enter(s, 'zamachDeclare');
    return;
  }
  s.rokoszUsed = true;
  s.conflict = { type: 'rokosz', initiators, sides: {}, attackers: [...initiators], defenders: ['king'], commits: {} };
  log(s, `ROKOSZ! ${initiators.map(roleName).join(' i ')} podnoszą bunt przeciw królowi.`, 'drama', initiators[0]);
  enter(s, initiators.length < activeHouses(s).length ? 'rokoszSides' : 'conflictCommit');
}

function resolveZamachDeclare(s: GameState) {
  if (!decision(s, 'king', 'declare')?.declare) {
    enterMuster(s);
    return;
  }
  s.conflict = { type: 'zamach', initiators: [], sides: {}, attackers: ['king'], defenders: activeHouses(s), commits: {} };
  log(s, 'ZAMACH STANU! Król sięga po absolutum dominium. Wszyscy magnaci stają do obrony.', 'drama', 'king');
  enter(s, 'conflictCommit');
}

function resolveSides(s: GameState) {
  const c = s.conflict!;
  for (const h of s.waitingFor as HouseId[]) {
    let side = decision(s, h, 'side')?.side ?? 'neutral';
    if (side === 'defend' && !isCourtier(mag(s, h))) side = 'neutral';
    c.sides[h] = side;
    if (side === 'join') c.attackers.push(h);
    if (side === 'defend') c.defenders.push(h);
    const label = side === 'join' ? 'przyłączają się do rokoszu' : side === 'defend' ? 'bronią króla' : 'zachowują neutralność';
    log(s, `${HOUSES[h].name} ${label}.`, 'info', h);
  }
}

/** How a role fights in the current conflict. */
export function conflictCtx(c: ConflictInfo, r: Role): StrengthCtx {
  const attacks = c.attackers.includes(r);
  return {
    rokoszanin: c.type === 'rokosz' && attacks,
    initiator: c.initiators.includes(r as HouseId),
    zamachDefense: c.type === 'zamach' && !attacks,
  };
}

function clampCommit(s: GameState, r: Role, c: Commitment = { banners: 0, cardIds: [], ducats: 0 }): Commitment {
  const clamp = (n: number, max: number) => Math.max(0, Math.min(Math.floor(n), max));
  if (r === 'king') return { banners: clamp(c.banners, s.king.banners), cardIds: [], ducats: clamp(c.ducats, s.king.ducats) };
  const m = mag(s, r);
  const ctx = conflictCtx(s.conflict!, r);
  const cardIds = committableCards(m, ctx)
    .map((p) => p.id)
    .filter((id) => c.cardIds.includes(id));
  return {
    banners: bannersAutoCommitted(ctx) ? m.banners : clamp(c.banners, m.banners),
    cardIds,
    ducats: clamp(c.ducats, m.ducats + committedReserve(m, { ...c, cardIds }, ctx)),
  };
}

function resolveConflict(s: GameState) {
  const c = s.conflict!;
  const strengths: Partial<Record<Role, number>> = {};
  const fighters = [...c.attackers, ...c.defenders];
  for (const r of fighters) {
    c.commits[r] = clampCommit(s, r, decision(s, r, 'commit')?.commit);
    strengths[r] = strength(s, r, c.commits[r]!, conflictCtx(c, r)).total;
  }
  const sum = (roles: Role[]) => roles.reduce((a, r) => a + strengths[r]!, 0);
  c.strengths = strengths;
  if (c.type === 'rokosz') c.poolStrength = poolStrength(s);
  const attack = sum(c.attackers) + (c.poolStrength ?? 0);
  const defense = sum(c.defenders);
  c.attackPower = attack;
  c.defensePower = defense;
  c.diceAttack = d6(s);
  c.diceDefense = d6(s);
  c.attackerWon = attack - defense + c.diceAttack - c.diceDefense > 0;
  log(
    s,
    `Starcie: atak ${attack} + k6(${c.diceAttack}) wobec obrony ${defense} + k6(${c.diceDefense}) → ${c.attackerWon ? 'zwycięża atakujący' : 'obrona się utrzymuje'}.`,
    'drama',
  );
  if (c.type === 'zamach') settleZamach(s);
  else settleRokosz(s);
}

/**
 * Half of the committed visible banners (rounded up) and every ducat spent on the quick muster are gone.
 * The muster is paid from the reserves of committed cards first, then from the treasury.
 */
function payForFight(s: GameState, r: Role) {
  const cm = s.conflict!.commits[r]!;
  if (r === 'king') {
    s.king.banners -= Math.ceil(cm.banners / 2);
    s.king.ducats -= cm.ducats;
    return;
  }
  const m = mag(s, r);
  const ctx = conflictCtx(s.conflict!, r);
  m.banners -= Math.ceil(cm.banners / 2);
  m.ducats -= treasuryPart(m, cm, ctx);
  let left = cm.ducats;
  for (const p of committableCards(m, ctx).filter((x) => cm.cardIds.includes(x.id))) {
    const spent = Math.min(left, p.reserve);
    p.reserve -= spent;
    left -= spent;
  }
}

/** Committed cards are lost with their positive Esteem; the shame of a foreign court's help stays. */
function loseCards(m: MagnateState, ids: string[]) {
  const lost = (c: BenefitCard) => ids.includes(c.id);
  m.esteemTokens += [...m.played, ...m.hand].filter(lost).reduce((a, c) => a + Math.min(0, c.esteem), 0);
  m.played = m.played.filter((c) => !lost(c));
  m.hand = m.hand.filter((c) => !lost(c));
}

function settleZamach(s: GameState) {
  const c = s.conflict!;
  const houses = c.defenders as HouseId[];
  const given = houses.map((h) => sacrifice(mag(s, h), c.commits[h]!));
  payForFight(s, 'king');
  for (const h of houses) {
    payForFight(s, h);
    loseCards(mag(s, h), c.commits[h]!.cardIds);
  }
  if (c.attackerWon) {
    log(s, 'Absolutum dominium! Król łamie opór magnatów i wygrywa grę.', 'drama', 'king');
    finish(s, 'zamachWon');
    return;
  }
  log(s, 'Zamach upadł. Złota wolność ocalona, król kończy na ostatnim miejscu.', 'drama', 'king');
  const most = Math.max(...given);
  c.heroes = most > 0 ? houses.filter((_, i) => given[i] === most) : [];
  for (const h of c.heroes) {
    mag(s, h).esteemTokens += DEFENDER_BONUS;
    log(s, `${HOUSES[h].name}: +${DEFENDER_BONUS} Estymy za największe poświęcenie w obronie wolności.`, 'drama', h);
  }
  finish(s, 'zamachLost');
}

function settleRokosz(s: GameState) {
  const c = s.conflict!;
  const rebels = c.attackers as HouseId[];
  for (const r of [...c.attackers, ...c.defenders]) payForFight(s, r);
  for (const h of c.defenders) if (h !== 'king') mag(s, h).esteemTokens -= 1;
  if (c.attackerWon) {
    // Foreign support an initiator brought straight from the hand now counts as played, shame included.
    for (const h of c.initiators) {
      const m = mag(s, h);
      const used = m.hand.filter((p) => c.commits[h]!.cardIds.includes(p.id));
      m.hand = m.hand.filter((p) => !used.includes(p));
      m.played.push(...used);
    }
    const winners = rokoszWinners(s);
    log(s, `Rokosz zwycięski! Król obalony. Wygrywają ${winners.map(roleName).join(' i ')}.`, 'drama', winners[0]);
    finish(s, 'rokoszWon', winners);
    return;
  }
  for (const h of rebels) {
    const m = mag(s, h);
    if (!c.initiators.includes(h)) {
      loseCards(m, c.commits[h]!.cardIds);
      m.esteemTokens -= 2;
      log(s, `${HOUSES[h].name}: amnestia po przegranym rokoszu, −2 Estymy i strata zaangażowanych sił.`, 'drama', h);
      continue;
    }
    s.pool += m.deputies;
    Object.assign(m, { deputies: 0, banners: 0, ducats: 0, hand: [], played: [], grants: [], eliminated: true });
    log(s, `${HOUSES[h].name}: przywódca przegranego rokoszu odpada z gry.`, 'drama', h);
  }
  if (!activeHouses(s).length) {
    log(s, 'Wszyscy magnaci odpadli po przegranym rokoszu. Król nie ma już rywali i wygrywa grę.', 'drama', 'king');
    finish(s, 'noRivals');
  }
}

/**
 * The strongest rebels; initiators also count the pool, because the nobility follows those who
 * called it to arms. Ties go to the higher Esteem, and equal Esteem shares first place.
 */
export function rokoszWinners(s: GameState): HouseId[] {
  const c = s.conflict!;
  const claim = (h: HouseId) => c.strengths![h]! + (c.initiators.includes(h) ? (c.poolStrength ?? 0) : 0);
  const best = (houses: HouseId[], value: (h: HouseId) => number) => {
    const top = Math.max(...houses.map(value));
    return houses.filter((h) => value(h) === top);
  };
  return best(best(c.attackers as HouseId[], claim), (h) => roleScore(s, h));
}

function afterSejm(s: GameState) {
  if (s.sejm >= 6) {
    finish(s, 'freedom');
    enter(s, 'gameOver');
  } else if (s.sejm % 2 === 0) enter(s, 'eraEnd');
  else nextSejm(s);
}

function endEra(s: GameState) {
  log(s, `Koniec epoki ${roman(s.era)}: żołd dla wojska, przepadają karty z ręki i nierozpatrzone ustawy.`, 'phase');
  s.lawsLeft[s.era] = [];
  s.returningLawIds = [];
  const kUp = upkeep('king', s.king.banners);
  if (s.king.ducats >= kUp) s.king.ducats -= kUp;
  else {
    const keep = s.king.ducats * KING_UPKEEP_PER;
    log(s, `Król nie ma na żołd: traci chorągwie (${s.king.banners - keep}).`, 'info', 'king');
    s.king.banners = keep;
    s.king.ducats = 0;
  }
  for (const h of activeHouses(s)) {
    const m = mag(s, h);
    const up = upkeep(h, m.banners);
    if (m.ducats >= up) m.ducats -= up;
    else {
      const keep = m.ducats * MAGNATE_UPKEEP_PER;
      log(s, `${HOUSES[h].name} nie mają na żołd: tracą chorągwie (${m.banners - keep}).`, 'info', h);
      m.banners = keep;
      m.ducats = 0;
    }
    m.hand = [];
    m.blockBonusThisEra = false;
  }
}

function nextSejm(s: GameState) {
  const prevEra = s.era;
  s.sejm += 1;
  s.era = Math.ceil(s.sejm / 2) as Era;
  if (s.era !== prevEra) s.vetoesThisEra = 0;
  enter(s, 'income');
}

// ---------------------------------------------------------------- scoring

export function roleScore(s: GameState, r: Role): number {
  return r === 'king' ? s.king.track : magnateScore(mag(s, r)).total;
}

/**
 * Final order, built from tiers that never mix. A won rokosz puts its winners first, then the other
 * rebels together with the neutral magnates, then the king's defenders and the deposed king.
 * A king who lost a zamach is last as well, right behind the leaders of a lost rokosz.
 */
export function standings(s: GameState, reason: GameResult['reason'], winners: HouseId[] = []): Standing[] {
  const sides = reason === 'rokoszWon' ? s.conflict!.sides : {};
  const value = (r: Role) => roleScore(s, r);
  const grants = (r: Role) => (r === 'king' ? Infinity : mag(s, r).grants.length);
  const compare = (a: Role, b: Role) => value(b) - value(a) || Number(grants(a) > grants(b)) - Number(grants(a) < grants(b));

  const act = activeHouses(s);
  const out = s.houses.filter((h) => mag(s, h).eliminated);
  const defends = (h: HouseId) => sides[h] === 'defend';
  let tiers: Role[][];
  if (reason === 'rokoszWon') tiers = [act.filter((h) => !winners.includes(h) && !defends(h)), act.filter(defends), ['king']];
  else if (reason === 'zamachWon') tiers = [['king'], act, out];
  else if (reason === 'zamachLost') tiers = [act, out, ['king']];
  else tiers = [['king', ...act], out];

  const list: Standing[] = [];
  const add = (role: Role, shared: boolean) =>
    list.push({
      role,
      score: roleScore(s, role),

      eliminated: out.includes(role as HouseId),
      place: shared ? list[list.length - 1].place : list.length + 1,
    });
  winners.forEach((h, i) => add(h, i > 0));
  for (const tier of tiers) {
    // Leaders of a lost rokosz have nothing left to compare, so they share their place.
    const cmp = tier === out ? () => 0 : compare;
    [...tier].sort(cmp).forEach((r, i, sorted) => add(r, i > 0 && cmp(sorted[i - 1], r) === 0));
  }
  return list;
}

function finish(s: GameState, reason: GameResult['reason'], leaders: HouseId[] = []) {
  const st = standings(s, reason, leaders);
  const winners = st.filter((x) => x.place === 1).map((x) => x.role);
  s.result = { winner: winners[0], winners, reason, standings: st };
  if (reason !== 'freedom') return;
  log(
    s,
    winners[0] === 'king'
      ? `Koniec gry. Tor absolutyzmu (${s.king.track}) przewyższa Estymę magnatów: wygrywa król!`
      : `Koniec gry. Złota wolność! Wygrywają ${winners.map(roleName).join(' i ')}, Estyma ${st[0].score} (król: ${s.king.track}).`,
    'drama',
    winners[0],
  );
}

export { HOUSES };
