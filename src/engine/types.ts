export type HouseId = 'radziwill' | 'potocki' | 'czartoryski' | 'lubomirski';
export type Role = 'king' | HouseId;
export type Era = 1 | 2 | 3;
export type LawTag = 'military' | 'tax';

export interface LawImmediate {
  kingBanners?: number;
  kingDucats?: number;
  magnatesPayKing?: number;
  magnatesPayKingPerFullDeputies?: { per: number; ducats: number };
  /** Each magnate holding a military title gives the king this many banners. */
  militaryTitleHoldersGiveKingBanners?: number;
  magnatesReturnDeputiesToPool?: { fraction: number; round: 'down' };
  /** Esteem for every magnate who voted against this law. */
  esteemForAgainstVoters?: number;
}

export interface LawDirective {
  kingMusterRate?: [ducats: number, banners: number];
  kingIncomePerSejm?: number;
  /** Banner count the king may reach by mustering; other sources are not limited. */
  kingMusterCap?: number;
  removeKingMusterCap?: boolean;
  kingConflictStrength?: number;
  disableMilitaryTitles?: boolean;
  magnatesPayKingPerSejm?: number;
  extraGrantsPerSejm?: number;
  vetoAbolished?: boolean;
  resistanceMod?: number;
}

export interface LawCard {
  id: string;
  code: string;
  era: Era;
  year?: number;
  name: string;
  tag?: LawTag;
  /** Printed resistance. */
  resistance: number;
  track: number;
  immediateText: string;
  directiveText: string;
  immediate: LawImmediate;
  directive: LawDirective;
  /** Resistance changes, each applied once its named law has been passed (they add up). */
  chain?: { ifPassed: string; resistance: number }[];
  /** Code of a law that must be passed before this one can be put on the agenda. */
  requires?: string;
  art: string;
}

export interface EnvoyCard {
  id: string;
  name: string;
  text: string;
  art: string;
  resistanceMod?: number;
  militaryResistanceMod?: number;
  noMuster?: boolean;
  musterRateAll?: [ducats: number, banners: number];
  vetoCostMod?: number;
  noVetoIfMilitaryOnAgenda?: boolean;
  kingExtraGrants?: number;
  everyonePaysDucatsOrDisbands?: { ducats: number; banners: number };
}

export interface GrantCard {
  id: string;
  name: string;
  text: string;
  /** Deputies taken from the pool. */
  deputies: number;
  /** Banners handed over by the king. */
  banners: number;
  esteem: number;
  incomePerSejm?: number;
  militaryVoteBonus?: number;
  militaryTitle?: boolean;
  office?: boolean;
  decidesVoteTies?: boolean;
  removeLawFromAgendaOncePerSejm?: boolean;
  takesKingDucatsPerSejm?: number;
  cancelVetoCostOnce?: boolean;
  conflictStrength?: number;
  /** Set once a one-time ability has been used. */
  spent?: boolean;
  art: string;
}

export type Faction = 'foreign' | 'nobility' | 'mixed';

export interface BenefitCard {
  id: string;
  /** Pattern code from the component list, e.g. O1. */
  code: string;
  name: string;
  faction: Faction;
  court?: string;
  banners: number;
  /** Where the banners count; undefined means in every conflict. */
  bannersOnly?: 'rokosz' | 'zamachDefense';
  /** Foreign courts may back a rokosz straight from the hand of its initiators. */
  committableFromHandInRokosz?: 'initiatorsOnly';
  /** After the conflict such a card lies among the played ones, with its Esteem. */
  countsAsPlayedWhenCommittedFromHand?: boolean;
  esteem: number;
  reserve: number;
  art: string;
}

export interface MagnateState {
  id: HouseId;
  deputies: number;
  ducats: number;
  banners: number;
  /** Esteem tokens earned during the game (the base 3 is added at scoring). */
  esteemTokens: number;
  hand: BenefitCard[];
  played: BenefitCard[];
  grants: GrantCard[];
  /** The Esteem bonus for blocking a law is paid at most once per era. */
  blockBonusThisEra: boolean;
  eliminated: boolean;
}

export interface KingState {
  deputies: number;
  ducats: number;
  banners: number;
  track: number;
  grantHand: GrantCard[];
  thresholdsReached: number[];
}

export interface Offer {
  grant: GrantCard | null;
  check: number;
}

/** What happens to a benefit card after the sejm. */
export interface CardChoice {
  cardId: string | null;
  /** Only a magnate whose accepted offer was vetoed may choose between discarding and playing. */
  discard: boolean;
}

export interface Commitment {
  banners: number;
  cardIds: string[];
  ducats: number;
}

export type RokoszSide = 'join' | 'defend' | 'neutral';

export type Decision =
  | { kind: 'plague'; pay: boolean }
  /** Indices into agendaOptions, in the order the king wants the laws voted on. */
  | { kind: 'agenda'; keep: number[] }
  /** Marshal's staff: id of the law to take off the agenda, or null to leave it alone. */
  | { kind: 'marshal'; removeId: string | null }
  | { kind: 'draft'; keepId: string }
  | { kind: 'offers'; offers: Partial<Record<HouseId, { grantId: string | null; check: number }>> }
  | { kind: 'negotiation'; speech: string; peek?: HouseId }
  /** Vote on the law at `voteIndex`. */
  | { kind: 'vote'; yes: boolean }
  | { kind: 'tieBreak'; pass: boolean }
  | { kind: 'veto'; veto: boolean; useProtection?: boolean }
  | ({ kind: 'card' } & CardChoice)
  | { kind: 'muster'; buy: number }
  | { kind: 'declare'; declare: boolean }
  | { kind: 'side'; side: RokoszSide }
  | { kind: 'commit'; commit: Commitment };

export type Phase =
  | 'income'
  | 'plague'
  | 'agenda'
  | 'marshal'
  | 'draft1'
  | 'draft2'
  | 'offers'
  | 'negotiation'
  | 'voting'
  | 'tieBreak'
  | 'reveal'
  | 'veto'
  | 'vetoReveal'
  | 'cards'
  | 'settlement'
  | 'rokoszDeclare'
  | 'rokoszSides'
  | 'zamachDeclare'
  | 'conflictCommit'
  | 'conflictResult'
  | 'muster'
  | 'eraEnd'
  | 'gameOver';

/** Counted vote on one law. */
export interface Ballot {
  /** true = ZA. */
  votes: Partial<Record<HouseId, boolean>>;
  za: number;
  przeciw: number;
  resistance: number;
  passed: boolean;
  /** Chancellor's seal holder who settled a tie. */
  tieBreaker?: HouseId;
}

export interface VetoResult {
  vetoers: HouseId[];
  /** Vetoers who cancel the ducat cost with royal protection. */
  protectedBy: HouseId[];
}

export interface ConflictInfo {
  type: 'rokosz' | 'zamach';
  /** Rokosz only: every magnate who declared it; all of them share the full risk. */
  initiators: HouseId[];
  sides: Partial<Record<HouseId, RokoszSide>>;
  attackers: Role[];
  defenders: Role[];
  commits: Partial<Record<Role, Commitment>>;
  strengths?: Partial<Record<Role, number>>;
  /**
   * Rokosz only: strength of the petty nobility in the pool. It counts once in the fight,
   * and for every initiator when the rebels compare who wins.
   */
  poolStrength?: number;
  /** Zamach only: magnates who sacrificed the most and earn the defender's bonus. */
  heroes?: HouseId[];
  attackPower?: number;
  defensePower?: number;
  diceAttack?: number;
  diceDefense?: number;
  attackerWon?: boolean;
}

export interface LogEntry {
  sejm: number;
  role?: Role;
  kind: 'info' | 'drama' | 'speech' | 'phase';
  text: string;
}

export interface Speech {
  role: Role;
  text: string;
}

export interface BotTraits {
  greed: number;
  boldness: number;
  honesty: number;
}

export interface Standing {
  role: Role;
  score: number;
  eliminated: boolean;
  place: number;
}

export interface GameResult {
  winner: Role;
  /** Everybody sharing first place (magnates may tie). */
  winners: Role[];
  /** `noRivals`: every magnate led a lost rokosz, so the king is the only player left. */
  reason: 'freedom' | 'zamachWon' | 'zamachLost' | 'rokoszWon' | 'noRivals';
  standings: Standing[];
}

export interface GameOptions {
  players: 4 | 5;
  human: Role | null;
  seed?: number;
}

export interface GameState {
  seed: number;
  rngState: number;
  human: Role | null;
  houses: HouseId[];
  king: KingState;
  magnates: Partial<Record<HouseId, MagnateState>>;
  pool: number;
  sejm: number;
  era: Era;
  phase: Phase;
  waitingFor: Role[];
  pending: Partial<Record<Role, Decision>>;
  /** Laws of each era not on the agenda, passed or dropped yet; everybody sees them. */
  lawsLeft: Record<Era, LawCard[]>;
  /** Laws of this era that failed or were vetoed and came back among the unconsidered ones. */
  returningLawIds: string[];
  grantDeck: GrantCard[];
  benefitDeck: BenefitCard[];
  envoyDeck: EnvoyCard[];
  envoy: EnvoyCard | null;
  /** Laws the king may propose this sejm: unconsidered ones with their requirements met. */
  agendaOptions: LawCard[];
  agenda: LawCard[];
  directives: LawCard[];
  draftDraw: Partial<Record<HouseId, BenefitCard[]>>;
  draftReceived: Partial<Record<HouseId, BenefitCard[]>>;
  offers: Partial<Record<HouseId, Offer>>;
  peeks: Partial<Record<HouseId, HouseId>>;
  speeches: Speech[];
  /** Index of the agenda law being voted on. */
  voteIndex: number;
  /** One entry per law already voted on this sejm. */
  ballots: Ballot[];
  veto: VetoResult | null;
  /** Sejms broken earlier this era (a double veto counts once). */
  vetoesThisEra: number;
  trackAtSejmStart: number;
  rokoszUsed: boolean;
  conflict: ConflictInfo | null;
  traits: Partial<Record<Role, BotTraits>>;
  log: LogEntry[];
  result: GameResult | null;
}
