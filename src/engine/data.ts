import type { BenefitCard, EnvoyCard, GrantCard, HouseId, LawCard } from './types';

export interface HouseInfo {
  id: HouseId;
  name: string;
  short: string;
  banners: number;
  ducats: number;
  ability: string;
  abilityText: string;
  color: string;
  coat: string;
}

export const HOUSES: Record<HouseId, HouseInfo> = {
  radziwill: {
    id: 'radziwill',
    name: 'Radziwiłłowie',
    short: 'R',
    banners: 4,
    ducats: 10,
    ability: 'Prywatna armia',
    abilityText: 'Zaciąg: 3 dukaty = 2 chorągwie.',
    color: '#8b1a2b',
    coat: 'Trąby',
  },
  potocki: {
    id: 'potocki',
    name: 'Potoccy',
    short: 'P',
    banners: 3,
    ducats: 8,
    ability: 'Hetmani',
    abilityText: '+3 głosy przy ustawach wojskowych ⚔ (za lub przeciw).',
    color: '#1f4e8c',
    coat: 'Pilawa',
  },
  czartoryski: {
    id: 'czartoryski',
    name: 'Czartoryscy',
    short: 'C',
    banners: 1,
    ducats: 7,
    ability: 'Familia, dostęp do dworu',
    abilityText: 'Raz na sejm podgląda jedną cudzą ofertę króla.',
    color: '#2e6b3f',
    coat: 'Pogoń Litewska',
  },
  lubomirski: {
    id: 'lubomirski',
    name: 'Lubomirscy',
    short: 'L',
    banners: 2,
    ducats: 6,
    ability: 'Tradycja rokoszu',
    abilityText: 'Weto kosztuje ich 2 dukaty mniej.',
    color: '#b5651d',
    coat: 'Szreniawa',
  },
};

export const HOUSE_ORDER: HouseId[] = ['radziwill', 'potocki', 'czartoryski', 'lubomirski'];

export const KING_INFO = {
  name: 'Król',
  color: '#b07d12',
  coat: 'Orzeł Biały',
};

export const ERA_NAMES: Record<number, string> = {
  1: 'Wiek wet',
  2: 'Reformy Familii',
  3: 'Sejm Wielki',
};

export const LAWS: LawCard[] = [
  {
    id: 'I1', code: 'I.1', era: 1, year: 1665, name: 'Elekcja vivente rege', resistance: 15, track: 4,
    immediateText: 'Każdy magnat, który głosował „przeciw”, bierze 1 znacznik Estymy',
    directiveText: 'Król ma +3 siły w zamachu i w obronie przed rokoszem',
    immediate: { esteemForAgainstVoters: 1 }, directive: { kingConflictStrength: 3 },
    art: 'election',
  },
  {
    id: 'I2', code: 'I.2', era: 1, year: 1715, name: 'Wojska saskie w Koronie', tag: 'military', resistance: 10, track: 2,
    immediateText: 'Król bierze z banku 4 chorągwie',
    directiveText: 'Zaciąg króla: 1 dukat = 1 chorągiew',
    immediate: { kingBanners: 4 }, directive: { kingMusterRate: [1, 1] },
    art: 'saxon',
  },
  {
    id: 'I3', code: 'I.3', era: 1, year: 1717, name: 'Stały komput wojska', tag: 'military', resistance: 6, track: 2,
    immediateText: 'Każdy magnat płaci 2 dukaty do skarbu króla',
    directiveText: 'Król dostaje 2 dukaty na początku każdego sejmu. Zaciągiem za dukaty dochodzi najwyżej do 12 chorągwi; chorągwie ze stronnictwa i z ustaw nie podlegają limitowi',
    immediate: { magnatesPayKing: 2 }, directive: { kingIncomePerSejm: 2, kingMusterCap: 12 },
    art: 'komput',
  },
  {
    id: 'I4', code: 'I.4', era: 1, year: 1744, name: 'Aukcja wojska', tag: 'military', resistance: 9, track: 3,
    immediateText: 'Król bierze z banku 3 chorągwie',
    directiveText: 'Znosi limit chorągwi króla z ustawy I.3',
    immediate: { kingBanners: 3 }, directive: { removeKingMusterCap: true },
    chain: { ifPassed: 'I.3', resistance: -3 }, art: 'army',
  },
  {
    id: 'I5', code: 'I.5', era: 1, name: 'Pogłówne generalne', tag: 'tax', resistance: 7, track: 2,
    immediateText: 'Każdy magnat płaci do skarbu króla 1 dukat za każde pełne 10 posłów',
    directiveText: '—',
    immediate: { magnatesPayKingPerFullDeputies: { per: 10, ducats: 1 } }, directive: {},
    art: 'hearth',
  },
  {
    id: 'II1', code: 'II.1', era: 2, year: 1764, name: 'Komisje Skarbu i Wojska', resistance: 9, track: 3,
    immediateText: 'Każdy magnat z tytułem wojskowym (buławą) oddaje królowi 1 chorągiew',
    directiveText: 'Zdolności buław przestają działać',
    immediate: { militaryTitleHoldersGiveKingBanners: 1 }, directive: { disableMilitaryTitles: true },
    art: 'commission',
  },
  {
    id: 'II2', code: 'II.2', era: 2, year: 1764, name: 'Cło generalne', tag: 'tax', resistance: 8, track: 2,
    immediateText: '—',
    directiveText: 'Na początku każdego sejmu każdy magnat płaci 1 dukat do skarbu króla',
    immediate: {}, directive: { magnatesPayKingPerSejm: 1 },
    art: 'customs',
  },
  {
    id: 'II3', code: 'II.3', era: 2, year: 1765, name: 'Szkoła Rycerska', tag: 'military', resistance: 3, track: 1,
    immediateText: '—',
    directiveText: 'Król ma +2 siły w zamachu i w obronie przed rokoszem',
    immediate: {}, directive: { kingConflictStrength: 2 },
    art: 'school',
  },
  {
    id: 'II4', code: 'II.4', era: 2, year: 1766, name: 'Reforma monetarna', tag: 'tax', resistance: 4, track: 2,
    immediateText: 'Król bierze z banku 4 dukaty',
    directiveText: '—',
    immediate: { kingDucats: 4 }, directive: {},
    art: 'treasury',
  },
  {
    id: 'II5', code: 'II.5', era: 2, year: 1773, name: 'Komisja Edukacji Narodowej', resistance: 6, track: 2,
    immediateText: '—',
    directiveText: 'Opór wszystkich kolejnych ustaw −2',
    immediate: {}, directive: { resistanceMod: -2 },
    art: 'memoir',
  },
  {
    id: 'II6', code: 'II.6', era: 2, year: 1775, name: 'Rada Nieustająca', resistance: 7, track: 3,
    immediateText: '—',
    directiveText: 'Król dobiera 1 dodatkową kartę nadań na każdy sejm',
    immediate: {}, directive: { extraGrantsPerSejm: 1 },
    art: 'guard',
  },
  {
    id: 'III1', code: 'III.1', era: 3, year: 1788, name: 'Aukcja wojska do 100 tysięcy', tag: 'military', resistance: 8, track: 4,
    immediateText: 'Król bierze z banku 5 chorągwi',
    directiveText: '—',
    immediate: { kingBanners: 5 }, directive: {},
    chain: { ifPassed: 'II.1', resistance: -3 }, art: 'army',
  },
  {
    id: 'III2', code: 'III.2', era: 3, year: 1789, name: 'Ofiara dziesiątego grosza', tag: 'tax', resistance: 10, track: 3,
    immediateText: 'Każdy magnat płaci do skarbu króla 1 dukat za każde pełne 5 posłów',
    directiveText: '—',
    immediate: { magnatesPayKingPerFullDeputies: { per: 5, ducats: 1 } }, directive: {},
    chain: { ifPassed: 'II.2', resistance: -3 }, art: 'tithe',
  },
  {
    id: 'III3', code: 'III.3', era: 3, year: 1791, name: 'Prawo o sejmikach', resistance: 9, track: 3,
    immediateText: 'Każdy magnat oddaje do puli 1/4 swoich posłów (w dół)',
    directiveText: '—',
    immediate: { magnatesReturnDeputiesToPool: { fraction: 0.25, round: 'down' } }, directive: {},
    art: 'sejmiki',
  },
  {
    id: 'III4', code: 'III.4', era: 3, year: 1791, name: 'Prawo o miastach', resistance: 6, track: 2,
    immediateText: '—',
    directiveText: 'Upadła ustawa daje królowi 2 posłów z puli zamiast 1',
    immediate: {}, directive: { failedLawDeputies: 2 },
    art: 'cities',
  },
  {
    id: 'III5', code: 'III.5', era: 3, year: 1791, name: 'Zniesienie liberum veto', resistance: 14, track: 5,
    immediateText: '—',
    directiveText: 'Weto znika: sejmu nie można już zerwać',
    immediate: {}, directive: { vetoAbolished: true },
    chain: { ifPassed: 'III.3', resistance: -4 }, art: 'constitution',
  },
  {
    id: 'III6', code: 'III.6', era: 3, year: 1791, name: 'Dziedziczność tronu', resistance: 16, track: 5,
    immediateText: '—',
    directiveText: 'Król ma +4 siły w zamachu i w obronie przed rokoszem',
    immediate: {}, directive: { kingConflictStrength: 4 },
    chain: { ifPassed: 'I.1', resistance: -4 }, requires: 'III.5', art: 'succession',
  },
];

export const ENVOYS: EnvoyCard[] = [
  { id: 'e-ru', name: 'Poselstwo rosyjskie', text: 'Opór wszystkich ustaw +3', art: 'russia', resistanceMod: 3 },
  { id: 'e-pr', name: 'Poselstwo pruskie', text: 'Zaciąg dla wszystkich: 3 dukaty = 2 chorągwie', art: 'prussia', musterRateAll: [3, 2] },
  { id: 'e-at', name: 'Poselstwo austriackie', text: 'Koszt weta −2', art: 'austria', vetoCostMod: -2 },
  { id: 'e-fr', name: 'Poselstwo francuskie', text: 'Król dobiera 1 dodatkowe nadanie', art: 'france', kingExtraGrants: 1 },
  { id: 'e-war', name: 'Wojna na granicy', text: 'Opór ustaw wojskowych −3. Jeśli na obradach jest ustawa wojskowa, sejmu nie można zerwać', art: 'tatar', militaryResistanceMod: -3, noVetoIfMilitaryOnAgenda: true },
  { id: 'e-plague', name: 'Morowe powietrze', text: 'Każdy gracz płaci 2 dukaty albo rozpuszcza 1 chorągiew', art: 'famine', everyonePaysDucatsOrDisbands: { ducats: 2, banners: 1 } },
  { id: 'e-sejmiki', name: 'Burzliwe sejmiki', text: 'Opór wszystkich ustaw +2. Koszt weta −1', art: 'sejmikiAngry', resistanceMod: 2, vetoCostMod: -1 },
  { id: 'e-peace', name: 'Traktat pokojowy', text: 'Zaciąg niedozwolony', art: 'peace', noMuster: true },
];

function grants(name: string, n: number, g: Partial<GrantCard> & { art: string; text: string }, key: string): GrantCard[] {
  return Array.from({ length: n }, (_, i) => ({ id: `g-${key}-${i}`, name, deputies: 0, banners: 0, esteem: 0, ...g }));
}

export const GRANTS: GrantCard[] = [
  ...grants('Dzierżawa królewszczyzny', 5, { incomePerSejm: 1, text: 'Stały dochód: +1 dukat z banku na początku każdego sejmu', art: 'grain' }, 'dzi'),
  ...grants('Starostwo grodowe', 4, { deputies: 2, incomePerSejm: 1, text: 'Stały dochód: +1 dukat z banku na początku każdego sejmu', art: 'starost' }, 'sta'),
  ...grants('Województwo', 3, { deputies: 3, esteem: 1, text: '+1 Estymy (godność senatorska)', art: 'voivode' }, 'woj'),
  ...grants('Kasztelania', 4, { deputies: 1, esteem: 1, text: '+1 Estymy (godność senatorska)', art: 'castellan' }, 'kas'),
  ...grants('Chorągiew pancerna', 2, { banners: 2, text: 'Bez zdolności', art: 'retinue' }, 'cho'),
  ...grants('Buława polna', 2, { banners: 2, militaryVoteBonus: 3, militaryTitle: true, text: '+3 głosy przy ustawach wojskowych (W)', art: 'maceField' }, 'bp'),
  ...grants('Buława wielka', 1, { deputies: 1, banners: 3, conflictStrength: 2, militaryTitle: true, text: '+2 siły w starciu', art: 'maceGreat' }, 'bw'),
  ...grants('Pieczęć kanclerska', 2, { deputies: 2, decidesVoteTies: true, office: true, text: 'Rozstrzyga remis w głosowaniu', art: 'seal' }, 'kan'),
  ...grants('Laska marszałkowska', 2, { deputies: 1, removeLawFromAgendaOncePerSejm: true, office: true, text: 'Raz na sejm, po porządku obrad, zdejmuje jedną ustawę z obrad: wraca między nierozpatrzone, a w 2. sejmie epoki odpada', art: 'speech' }, 'las'),
  ...grants('Podskarbiostwo', 1, { deputies: 1, takesKingDucatsPerSejm: 1, office: true, text: 'Na początku każdego sejmu bierze 1 dukat ze skarbu króla', art: 'coffer' }, 'pod'),
  ...grants('Order Orła Białego', 2, { deputies: 1, esteem: 2, text: '+2 Estymy', art: 'order' }, 'ord'),
  ...grants('Protekcja królewska', 2, { cancelVetoCostOnce: true, text: 'Raz w grze anuluje koszt weta', art: 'election' }, 'pro'),
];

type BenefitLook = [name: string, art: string, court?: string];

/** One of the 12 benefit patterns; its 3 copies differ only in name and picture. */
function pattern(code: string, c: Omit<BenefitCard, 'id' | 'code' | 'name' | 'court' | 'art'>, looks: BenefitLook[]): BenefitCard[] {
  return looks.map(([name, art, court], i) => ({ id: `b-${code}-${i}`, code, name, art, court, ...c }));
}

export const BENEFITS: BenefitCard[] = [
  ...pattern('O1', { faction: 'foreign', banners: 4, esteem: -2, reserve: 0, committableFromHandInRokosz: 'initiatorsOnly', countsAsPlayedWhenCommittedFromHand: true }, [
    ['Huzarzy pruscy', 'prussia', 'Prusy'], ['Korpus posiłkowy', 'russia', 'Rosja'], ['Regimenty saskie', 'saxonyCourt', 'Saksonia'],
  ]),
  ...pattern('O2', { faction: 'foreign', banners: 3, esteem: -1, reserve: 0, committableFromHandInRokosz: 'initiatorsOnly', countsAsPlayedWhenCommittedFromHand: true }, [
    ['Łaska cesarska', 'austria', 'Austria'], ['Kirasjerzy cesarscy', 'austria', 'Austria'], ['Partia francuska', 'france', 'Francja'],
  ]),
  ...pattern('O3', { faction: 'foreign', banners: 2, esteem: -2, reserve: 4, committableFromHandInRokosz: 'initiatorsOnly', countsAsPlayedWhenCommittedFromHand: true }, [
    ['Ruble ambasadora', 'russia', 'Rosja'], ['Pruskie talary', 'prussia', 'Prusy'], ['Dwór drezdeński', 'saxonyCourt', 'Saksonia'],
  ]),
  ...pattern('O4', { faction: 'foreign', banners: 0, esteem: -1, reserve: 6, committableFromHandInRokosz: 'initiatorsOnly', countsAsPlayedWhenCommittedFromHand: true }, [
    ['Złoto Wersalu', 'france', 'Francja'], ['Pensja z Wiednia', 'austria', 'Austria'], ['Saskie subsydia', 'saxonyCourt', 'Saksonia'],
  ]),
  ...pattern('O5', { faction: 'foreign', banners: 5, esteem: -3, reserve: 0, bannersOnly: 'rokosz', committableFromHandInRokosz: 'initiatorsOnly', countsAsPlayedWhenCommittedFromHand: true }, [
    ['Gwarancja carowej', 'russia', 'Rosja'], ['Ordy chańskie', 'porte', 'Porta'], ['Interwencja pruska', 'prussia', 'Prusy'],
  ]),
  ...pattern('S1', { faction: 'nobility', banners: 0, esteem: 2, reserve: 0 }, [
    ['Sejmik ziemski', 'sejmik'], ['Mowa w obronie wolności', 'speech'], ['Fundacja kościoła', 'church'],
  ]),
  ...pattern('S2', { faction: 'nobility', banners: 1, esteem: 1, reserve: 0 }, [
    ['Konfederacja szlachecka', 'confederation'], ['Herbowi klienci', 'clients'], ['Przyjaźń braci szlachty', 'clients'],
  ]),
  ...pattern('S3', { faction: 'nobility', banners: 2, esteem: 1, reserve: 0, bannersOnly: 'zamachDefense' }, [
    ['Pospolite ruszenie', 'levy'], ['Chorągiew powiatowa', 'levy'], ['Szlachta zagrodowa', 'levy'],
  ]),
  ...pattern('S4', { faction: 'nobility', banners: 0, esteem: 1, reserve: 2 }, [
    ['Trybunał Koronny', 'tribunalCrown'], ['Uniwersał do województw', 'speech'], ['Pamiętnik patrioty', 'memoir'],
  ]),
  ...pattern('S5', { faction: 'nobility', banners: 3, esteem: 0, reserve: 0, bannersOnly: 'zamachDefense' }, [
    ['Twierdza rodowa', 'fortress'], ['Straż ziemska', 'levy'], ['Zjazd zbrojnej szlachty', 'confederation'],
  ]),
  ...pattern('M1', { faction: 'mixed', banners: 1, esteem: 0, reserve: 3 }, [
    ['Spław zboża do Gdańska', 'grain'], ['Żupy solne', 'salt'], ['Dzierżawa ceł', 'barrels'],
  ]),
  ...pattern('M2', { faction: 'mixed', banners: 2, esteem: -1, reserve: 2 }, [
    ['Hajducy nadworni', 'retinue'], ['Kozacy nadworni', 'retinue'], ['Dragonia prywatna', 'retinue'],
  ]),
];

export const FACTION_NAMES = {
  foreign: 'Obcy dwór',
  nobility: 'Szlachta',
  mixed: 'Mieszana',
} as const;

export const CHECK_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const COURT_THRESHOLDS = [22, 28, 34];
export const TRACK_MAX = 40;
/** King's track position adds its value divided by this to his strength. */
export const TRACK_STRENGTH_DIV = 3;
/** Banners covered by one ducat of upkeep. */
export const KING_UPKEEP_PER = 3;
export const MAGNATE_UPKEEP_PER = 2;
/** A rokosz may break out only after these sejms. */
export const ROKOSZ_SEJMS: readonly number[] = [4, 5];
/** Esteem for the magnate who sacrificed the most in a won defence against a zamach. */
export const DEFENDER_BONUS = 3;
/** Printed resistance from which a vetoed law counts as an important reform. */
export const IMPORTANT_RESISTANCE = 12;
