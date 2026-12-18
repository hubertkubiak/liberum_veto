import type { Phase, Role } from '../engine/types';

export const PHASE_STEP: Partial<Record<Phase, number>> = {
  income: 1,
  plague: 1,
  agenda: 2,
  marshal: 2,
  draft1: 3,
  draft2: 3,
  offers: 4,
  negotiation: 5,
  voting: 6,
  tieBreak: 6,
  reveal: 6,
  veto: 6,
  vetoReveal: 6,
  cards: 7,
  settlement: 7,
  muster: 8,
};

export const STEPS = ['Dochód i poselstwo', 'Porządek obrad', 'Draft', 'Oferty', 'Negocjacje', 'Głosowanie', 'Rozliczenie', 'Zaciąg'];

export const PHASE_TITLE: Record<Phase, string> = {
  income: 'Dochód i poselstwo',
  plague: 'Morowe powietrze',
  agenda: 'Porządek obrad',
  marshal: 'Laska marszałkowska',
  draft1: 'Draft kart korzyści',
  draft2: 'Draft kart korzyści',
  offers: 'Oferty króla',
  negotiation: 'Negocjacje',
  voting: 'Głosowanie',
  tieBreak: 'Remis: pieczęć kanclerska',
  reveal: 'Odkrycie głosów',
  veto: 'Nie pozwalam?',
  vetoReveal: 'Sejm zerwany',
  cards: 'Karta korzyści',
  settlement: 'Rozliczenie',
  muster: 'Zaciąg',
  rokoszDeclare: 'Rokosz?',
  zamachDeclare: 'Zamach?',
  rokoszSides: 'Rokosz: wybór stron',
  conflictCommit: 'Starcie: tajne zaangażowanie',
  conflictResult: 'Wynik starcia',
  eraEnd: 'Koniec epoki',
  gameOver: 'Koniec gry',
};

export const PHASE_HELP: Record<Phase, string> = {
  income:
    'Król bierze z banku 4 dukaty, przy 4 graczach 6 (plus dyrektywy), a magnaci dochód z dzierżaw i starostw. Odkrywa się poselstwo — wizyta obcego dworu albo wydarzenie, które zmienia jedną zasadę tylko w tym sejmie.',
  plague: 'Każdy gracz płaci 2 dukaty albo rozpuszcza 1 chorągiew. Kto nie ma wyboru, traci to, co ma.',
  agenda:
    'Ustawy bieżącej epoki leżą odkryte. Król wybiera 2 dowolne nierozpatrzone i ustala kolejność głosowania. Upadłą albo zerwaną może zaproponować ponownie w kolejnym sejmie tej epoki, ale najwyżej jedną, dopóki są nowe. Każda ustawa ma opór (posłowie z puli przeciw), punkty toru, skutek natychmiastowy i trwałą dyrektywę.',
  marshal:
    'Posiadacz laski marszałkowskiej może raz na sejm zdjąć z obrad jedną ustawę. Wraca ona między nierozpatrzone ustawy epoki, a w drugim sejmie epoki odpada z gry.',
  draft1:
    'Każdy magnat w tajemnicy dobiera 3 karty korzyści, zatrzymuje 1, a 2 podaje sąsiadowi z lewej. Obcy dwór: dużo wojska, Estyma w dół. Szlachta: mniej wojska, Estyma w górę. Mieszane: wojsko i dukaty.',
  draft2: 'Z 2 kart otrzymanych od sąsiada zatrzymujesz 1, drugą odrzucasz zakrytą. Masz teraz 2 karty na 2 sejmy tej epoki.',
  offers:
    'Król kładzie przed każdym magnatem zakryty stosik: nadanie (albo „brak nadania”) i czek 0–10 dukatów, każda wartość tylko raz. Posłów z nadania magnat bierze z puli, chorągwie oddaje król. Magnat może zajrzeć do swojego stosiku.',
  negotiation:
    'Wszyscy mówią na głos przy całym stole. Można obiecywać, kłamać i blefować — obietnice nie wiążą. Nie wolno przekazywać sobie zasobów.',
  voting:
    'Nad ustawami głosuje się po kolei. Przy każdej magnaci zakrywają kartę ZA albo PRZECIW i odkrywają naraz; król zawsze głosuje ZA. Kto ani razu nie zagłosuje przeciw, przyjmuje ofertę króla.',
  tieBreak: 'ZA = PRZECIW + OPÓR. Posiadacz pieczęci kanclerskiej rozstrzyga, czy ustawa przechodzi.',
  reveal: 'ZA > PRZECIW + OPÓR → ustawa ma większość. Remis: upada, chyba że rozstrzygnie pieczęć kanclerska. Opór nie może być większy niż liczba posłów w puli.',
  veto:
    'Wynik obu głosowań jest już znany. Każdy magnat w tajemnicy wybiera „weto” albo „brak weta”. Jedno weto zrywa cały sejm: ustawy i oferty przepadają.',
  vetoReveal:
    'Zrywacz płaci za weto i oddaje 3 posłów do puli. Dostaje +1 Estymy, jeśli zatrzymał ustawę z wydrukowanym oporem co najmniej 12, a w przeciwnym razie traci 1.',
  cards:
    'Kto przyjął ofertę, odrzuca kartę korzyści. Kto ją odrzucił, zagrywa kartę zakrytą przed siebie. Magnat, któremu weto odebrało przyjętą ofertę, wybiera: zagrać albo odrzucić.',
  settlement:
    'Przyjęte ustawy: skutek, dyrektywa, tor i karta nadań dla króla. Upadłe: król +1 poseł z puli. Blokujący oddają królowi 1 posła i raz na epokę biorą +1 Estymy. Oferty: nadania i czeki. Sejm, który coś uchwalił: przy 4 graczach król +1. Progi 22/28/34 posłów: +3 chorągwie.',
  muster:
    'Każdy może kupić jawne chorągwie: 2 dukaty = 1 chorągiew (Radziwiłłowie 3 = 2). Starcia były przed zaciągiem, więc to wojsko zadziała najwcześniej w następnym sejmie.',
  rokoszDeclare:
    'Po 4. albo 5. sejmie, po rozliczeniu ofert i przed zaciągiem, każdy magnat kładzie zakrytą kartę: ZA rokoszem albo PRZECIW. Wszyscy odkrywają naraz, a każdy, kto położył ZA, jest inicjatorem. Rokosz jest jeden na grę dla całego stołu.',
  zamachDeclare: 'Od 3. sejmu, po rokoszu albo zamiast niego, król może raz w grze ogłosić zamach. Każdy zamach kończy grę.',
  rokoszSides: 'Magnaci, którzy nie ogłosili rokoszu, wybierają w tajemnicy: przyłączam się (wszystkie chorągwie jawne idą w pole), bronię króla (tylko stronnicy dworu, −1 Estymy) albo neutralność.',
  conflictCommit:
    'Każdy w tajemnicy wybiera, ile angażuje: chorągwie jawne, karty korzyści i dukaty (3 = 1 siły). Posłowie liczą się sami: 5 = 1, u rokoszan 3 = 1. Inicjatorzy rokoszu mogą użyć kart obcych dworów prosto z ręki. Rokoszanie mają wspólnie +1 za każdych 3 posłów w puli. Król dodaje tor ÷ 3 i siłę z ustaw. Chorągwie jawne obrońców przed zamachem i przyłączonych do rokoszu walczą automatycznie.',
  conflictResult:
    'Różnica sił + k6 atakującego − k6 obrońcy > 0 → wygrywa atakujący. Każdy traci połowę zaangażowanych chorągwi jawnych i wydane dukaty. Zaangażowane karty przepadają w zamachu i po przegranym rokoszu (ujemna Estyma zostaje); obrońcy króla swoje karty odzyskują.',
  eraEnd: 'Żołd: magnat 1 dukat za każde 2 chorągwie, król 1 za każde 3. Kogo nie stać, rozpuszcza wojsko. Niezagrane karty korzyści przepadają, a premię za blokadę znów można dostać.',
  gameOver: 'Magnat: 3 + znaczniki + Estyma z kart i nadań + fundacje (4 d = 1). Król: pole toru. Remis wygrywa magnat.',
};

export const SPEECHES: Record<'king' | 'magnate', string[]> = {
  king: [
    'Ustawy te wzmocnią Rzeczpospolitą. Lojalni nie pożałują.',
    'Kto poprze tron, nie wyjdzie z pustymi rękami.',
    'Buława czeka na godnego. Wiecie, o kim mówię.',
    'Każdy, kto zerwie ten sejm, będzie miał we mnie wroga.',
  ],
  magnate: [
    'Złota wolność ponad wszystko — przeciw obu ustawom!',
    'Ustawy rozsądne. Poprzemy Jego Królewską Mość.',
    'Jeśli trzeba, zerwiemy ten sejm!',
    'Wstrzymujemy się od deklaracji.',
  ],
};

export const RESULT_REASON: Record<string, string> = {
  freedom: 'Złota wolność — liczenie wyników po 6. sejmie',
  zamachWon: 'Udany zamach — absolutum dominium',
  zamachLost: 'Przegrany zamach — król na ostatnim miejscu',
  rokoszWon: 'Udany rokosz — król obalony',
  noRivals: 'Stłumiony rokosz — król bez rywali',
};

export function roleKind(r: Role): 'king' | 'magnate' {
  return r === 'king' ? 'king' : 'magnate';
}
