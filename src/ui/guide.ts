import type { Phase } from '../engine/types';

/** Tooltip texts for resources and board elements (player-facing, Polish). */
export const TIP = {
  deputies:
    'Posłowie — głosy w sejmie. Wszyscy posłowie rodu głosują razem: ZA albo PRZECIW. W starciu 5 posłów = 1 siły (rokoszanie: 3 = 1).',
  banners:
    'Chorągwie jawne — wojsko. Liczą się tylko w starciu (rokosz / zamach): 1 chorągiew = 1 siły. Nie dają punktów, a po sejmach 2 i 4 trzeba płacić żołd (1 d za każde 2). Odstraszają króla od zamachu.',
  hiddenBanners:
    'Chorągwie ukryte — wojsko z zagranych kart korzyści (zakryte przed innymi, bez żołdu). Liczą się w starciu tylko wtedy, gdy zaangażujesz kartę. Zapis „3+2” oznacza 3 chorągwie zawsze i 2 tylko w określonym starciu: w rokoszu albo w obronie przed zamachem (patrz karta).',
  ducats:
    'Dukaty — ukryte za zasłonką. Płacisz nimi za weto, zaciąg i żołd. Niewydane na koniec gry stają się fundacjami: 4 d = 1 Estymy.',
  esteem:
    'Estyma — wynik magnata: 3 + znaczniki + Estyma z kart i nadań + fundacje (4 d = 1). Na koniec gry najwyższa Estyma musi przewyższyć pole króla na torze.',
  hand: 'Karty korzyści w ręce — gdy odrzucasz ofertę króla (choć raz PRZECIW), zagrywasz jedną z nich; gdy przyjmujesz, jedną odrzucasz. Jako inicjator rokoszu możesz użyć kart obcych dworów prosto z ręki. Niezagrane przepadają na koniec epoki.',
  court:
    'Stronnik dworu — ma przynajmniej jedno nadanie od króla. Tylko stronnicy dworu mogą bronić króla w rokoszu.',
  grant: 'Im więcej masz nadań, tym niżej jesteś przy remisie z innym magnatem.',
  kingTrack:
    'Tor absolutyzmu — wynik króla. Rośnie za każdą przyjętą ustawę, a przy 4 graczach także o 1 za każdy sejm, który coś uchwalił. Po 6. sejmie musi być WYŻSZY niż najwyższa Estyma magnata.',
  kingDeputies:
    'Stronnictwo dworskie — posłowie króla zawsze głosują ZA. Rośnie, gdy ustawy upadają, sejm zostaje zerwany albo magnat zablokuje ustawę (oddaje królowi 1 posła). Progi 22 / 28 / 34 dają po 3 chorągwie.',
  kingBanners:
    'Chorągwie królewskie — siła w zamachu i w obronie przed rokoszem. Z nich pochodzą też chorągwie w nadaniach. Żołd po sejmach 2 i 4: 1 d za każde 3. Po ustawie I.3 zaciągiem dojdziesz najwyżej do 12, dopóki nie przejdzie I.4.',
  kingDucats:
    'Skarb — 4 d dochodu co sejm (6 d przy 4 graczach). Wypłacasz z niego czeki magnatom, którzy poprą wszystkie ustawy na obradach. Czek bez pokrycia = tracisz cały zysk toru z tego sejmu i jeszcze 3 pola.',
  kingGrants:
    'Nadania w ręce — urzędy i dobra do rozdania w ofertach. Co sejm dobierasz 2 i po 1 za każde złote pole toru (co 5), a za każdą przyjętą ustawę jeszcze 1. Talia ma 30 kart i nie jest tasowana ponownie.',
  thresholds:
    'Progi stronnictwa: gdy posłowie króla osiągną 22, 28 i 34, król jednorazowo dostaje +3 chorągwie.',
  track:
    'Pozycja korony (żółta) kontra Estyma magnatów (kropki w kolorach rodów). Złote pola co 5: król dobiera +1 nadanie co sejm. W starciu tor daje królowi siłę: pole ÷ 3.',
  pool: 'Pula szlachty — posłowie niczyi. To z niej bierze się opór ustaw (nie większy niż liczba posłów w puli) i posłowie z nadań. W rokoszu każde 3 żetony w puli dają rokoszanom wspólnie 1 siły.',
  resistance: 'Opór — tylu posłów z puli głosuje PRZECIW tej ustawie. Ustawa przechodzi, gdy ZA > PRZECIW + OPÓR. Zmieniają go poselstwa, Komisja Edukacji Narodowej i łańcuchy ustaw.',
  lawTrack: 'Ile pól toru absolutyzmu zyska król, jeśli ustawa przejdzie.',
  check: 'Czek — dukaty ze skarbu króla. Wypłacany tylko wtedy, gdy magnat ani razu nie zagłosuje PRZECIW.',
  publicEsteem:
    'Jawna Estyma: 3 + znaczniki + nadania. Prawdziwa jest wyższa — karty korzyści i dukaty magnata są ukryte.',
} as const;

export type RoleKind = 'king' | 'magnate';

/** Strategic advice per phase for the human's role. */
export const TIPS: Record<RoleKind, Partial<Record<Phase, string>>> = {
  king: {
    agenda:
      'Ustawy z wysokim torem dają dużo punktów, ale z wysokim oporem trudno je przegłosować. Pod każdą kartą widzisz, ilu posłów magnatów musisz przekupić. Masz na epokę 2 sejmy, więc niewybrana ustawa może poczekać na drugi. Przyjęta działa od następnego sejmu, więc łańcuchy planuj z wyprzedzeniem: III.3 obniża opór III.5, a I.1 i III.5 obniżają opór III.6. Upadłą ustawę możesz zgłosić ponownie, ale tylko jedną naraz, dopóki są nowe. Uwaga: za zerwanie sejmu przed ustawą z oporem ≥ 12 zrywacz dostaje +1 Estymy, a za inne traci 1.',
    offers:
      'Kupujesz głosy. Nie musisz przekupić wszystkich: wystarczy tylu magnatów, by ich posłowie przeważyli („Rachunek głosów” poniżej). Najdrożej jest w pierwszym sejmie epoki, gdy magnaci mogą jeszcze wziąć premię za blokadę. Liderowi Estymy dawaj mało: każdy dukat (4 d = 1) i każde nadanie z Estymą podnosi jego wynik. Nie trzymaj nadań w ręce, ale chorągwie z nich oddajesz ze swoich.',
    plague: 'Chorągiew kosztuje 2 dukaty, więc zapłata się opłaca, o ile wojsko jest Ci jeszcze potrzebne.',
    negotiation:
      'Obietnice nie wiążą. Możesz grozić tym, którzy planują weto, albo sugerować hojność, by skłonić niezdecydowanych do głosowania ZA.',
    muster:
      'Chorągwie nie dają punktów, ale odstraszają rokosz (po sejmach 4 i 5) i są potrzebne do zamachu. Starcia są przed zaciągiem, więc kupione teraz wojsko zadziała dopiero w następnym sejmie. Zostaw dukaty na czeki i na żołd po sejmach 2 i 4 (1 d za 3 chorągwie).',
    zamachDeclare:
      'Zamach to rzut na wszystko: wygrana kończy grę Twoim zwycięstwem, przegrana ostatnim miejscem. Bronią się wszyscy magnaci naraz, więc potrzebujesz wyraźnej przewagi. Pomagają ustawy I.1 (+3), II.3 (+2) i III.6 (+4). Jeśli i tak jesteś ostatni na punkty, nic nie ryzykujesz.',
    conflictCommit:
      'W zamachu nie ma czego oszczędzać: i tak kończy grę. W obronie przed rokoszem stracisz połowę zaangażowanych chorągwi i wydane dukaty. Tor i ustawy dają Ci siłę automatycznie.',
  },
  magnate: {
    plague: 'Dwa dukaty to pół punktu Estymy na koniec gry, a chorągiew wymaga żołdu. Rozpuść ją, jeśli nie planujesz starcia.',
    marshal: 'Zdejmij ustawę, która najbardziej pomaga królowi. W drugim sejmie epoki odpada ona z gry na dobre.',
    draft1:
      'Szlachta podnosi Estymę (punkty). Obcy dwór daje wojsko albo dukaty kosztem Estymy, a inicjatorowi rokoszu pomaga prosto z ręki. Karty z rezerwą dają dukaty, które na koniec zamienią się w fundacje.',
    draft2: 'Po tym wyborze będziesz mieć 2 karty na 2 sejmy tej epoki. Kartę zagrywasz, gdy odrzucisz ofertę króla, a odrzucasz, gdy ją przyjmiesz. Karta z ujemną Estymą to dobry powód, by ofertę przyjąć.',
    negotiation:
      'Zobacz swoją zakrytą ofertę. Duży czek, stały dochód albo nadanie z Estymą bywają warte więcej niż karta korzyści. Pamiętaj jednak, że przyjęcie oznacza ZA dla każdej ustawy na obradach.',
    voting:
      'Najlepiej dla Ciebie, gdy bierzesz ofertę, a ustawa i tak upada. Sprawdź, czy Twoje głosy przeważą: jeśli król dzięki nim wyjdzie na prowadzenie, lepiej zagłosuj PRZECIW. Premia za blokadę (+1 Estymy) jest raz na epokę. Pierwszy głos PRZECIW przekreśla ofertę, drugi decyduje już tylko o ustawie.',
    tieBreak: 'Decydujesz sam. Pomyśl, czy król nie wyprzedzi Cię na torze.',
    veto:
      'Porównaj obie kolumny. Weto ma sens, gdy przechodzące ustawy dałyby królowi prowadzenie albo rywal bierze dużą ofertę. Jeśli komuś zależy na tym bardziej, może zapłacić za Ciebie, ale możecie też wszyscy na to liczyć.',
    cards: 'Estyma i rezerwa dukatów z zagranej karty liczą się do końca gry. Pozbywaj się kart z ujemną Estymą, chyba że w 5. sejmie trzymasz obcy dwór na rokosz.',
    muster:
      'Starcia są przed zaciągiem, więc zbroisz się na następny sejm, a wszyscy to widzą. Wojsko ma sens, gdy planujesz rokosz albo boisz się zamachu. Inaczej zachowaj dukaty: na koniec dają fundacje (4 d = 1 Estymy), a za chorągwie płacisz żołd po sejmach 2 i 4.',
    rokoszDeclare:
      'Rokosz opłaca się, gdy masz silne wojsko, ale przegrywasz na punkty. Wygrana kończy grę i zwycięża najsilniejszy rokoszanin; inicjator dolicza w tym porównaniu siłę z puli. Przegrana: odpadasz. Ktoś inny może ogłosić rokosz razem z Tobą i wtedy obaj ryzykujecie wszystko. Twoi posłowie liczą się mocniej (3 = 1).',
    rokoszSides:
      'Przyłączenie nie daje premii: po wygranej jesteś liczony razem z neutralnymi według Estymy, a wygrać bez siły z puli jest bardzo trudno. Przyłącz się, gdy zależy Ci na zwycięstwie rokoszu. Po przegranym rokoszu tracisz zaangażowane siły i 2 Estymy. Obrona króla to zakład: kosztuje 1 Estymy, a po zwycięstwie rokoszan spadasz za neutralnych. Lider punktów zwykle zostaje neutralny albo broni.',
    conflictCommit:
      'Inicjator rokoszu stawia wszystko na jedną kartę, bo po przegranej odpada. Przyłączony traci po przegranej to, co dołożył, więc niech dokłada ostrożnie. W obronie przed zamachem chorągwie i posłowie walczą sami, Ty dokładasz karty i dukaty. Karty z ujemną Estymą nic Cię nie kosztują. Kto poświęci najwięcej Estymy i dukatów, po udanej obronie dostaje +3 Estymy.',
  },
};

export const KING_GUIDE = {
  goal: 'Po 6. sejmie Twoje pole na torze absolutyzmu musi być wyższe niż najwyższa Estyma któregokolwiek magnata (remis wygrywa magnat). Albo — od 3. sejmu — wygrany zamach.',
  how: [
    'Tor rośnie za przyjęte ustawy (liczba na karcie), a przy 4 graczach także o 1 za każdy sejm, który coś uchwalił.',
    'Sam ustaw nie przegłosujesz — Twoi posłowie zawsze głosują ZA, ale magnaci mają ich więcej. Ustawa przechodzi, gdy ZA > PRZECIW + OPÓR.',
    'Głosy kupujesz ofertami: przed każdym magnatem kładziesz nadanie i czek. Magnat dostaje je tylko, jeśli zagłosuje ZA dla wszystkich ustaw na obradach i nikt nie zerwie sejmu.',
  ],
  dilemma:
    'Wszystko, co dajesz magnatom, podnosi ich Estymę: nadania wprost, dukaty przez fundacje (4 d = 1). Płacisz punktami przeciwników za swoje punkty. Dlatego płać tym, których głosy są niezbędne i którzy są w tyle — a liderowi Estymy dawaj mało, nawet jeśli wtedy zagłosuje przeciw.',
  tips: [
    'Policz posłów — w ofertach widzisz, ile głosów magnatów potrzebujesz. Przekup tylu, ilu trzeba, nie wszystkich.',
    'Duże czeki dla rodów z wieloma posłami, zero dla tych, których głos niczego nie zmieni.',
    'Nie wystawiaj czeków ponad skarb — czek bez pokrycia kosztuje cały zysk toru z sejmu i 3 pola.',
    'Porażka też coś daje: za każdą upadłą ustawę bierzesz posła z puli, a blokujący oddają Ci po jednym swoim. Progi 22 / 28 / 34 dają chorągwie.',
    'Weto pada po obu głosowaniach, gdy wynik jest znany. Nikt nie musi go zgłaszać sam: liczy na innych. Biedni magnaci są bezpieczniejsi, bo weto kosztuje 5 d i drożeje o 2 z każdym zerwanym sejmem epoki.',
    'Chorągwie trzymaj w takiej liczbie, by rokosz był zbyt ryzykowny. Każda przyjęta ustawa i każde złote pole toru (co 5) dają dodatkowe nadania.',
  ],
};

export const MAGNATE_GUIDE = {
  goal: 'Na koniec gry mieć najwyższą Estymę spośród magnatów i wyższą niż pole króla na torze (remis wygrywa magnat). Albo — po 4. lub 5. sejmie — wygrany rokosz.',
  how: [
    'Nad ustawami głosuje się po kolei. Jeśli ani razu nie zagłosujesz PRZECIW, PRZYJMUJESZ ofertę króla. Jeden głos PRZECIW ją ODRZUCA.',
    'Przyjęcie: dostajesz nadanie i czek, odrzucasz kartę korzyści — ale pomagasz królowi na torze.',
    'Odrzucenie: zagrywasz kartę korzyści. Jeśli zablokujesz ustawę, bierzesz +1 Estymy (raz na epokę), ale oddajesz królowi 1 posła.',
    'Po głosowaniach każdy magnat może zgłosić weto i zerwać sejm: przepadają ustawy i wszystkie oferty.',
  ],
  dilemma:
    'Masz dwóch rywali naraz: króla i pozostałych magnatów. Blokowanie króla pomaga wszystkim magnatom, a przyjęcie oferty pomaga tylko Tobie. Obserwuj tor: dopóki król jest daleko za liderem Estymy, opłaca się brać oferty; gdy się zbliża — czas blokować.',
  tips: [
    'Estyma to punkty: znaczniki, karty, nadania i fundacje (niewydane dukaty, 4 d = 1).',
    'Chorągwie nie dają punktów — zbrój się, jeśli planujesz rokosz albo boisz się zamachu.',
    'Weto kosztuje 5 d (+2 za każdy sejm zerwany wcześniej w epoce) i 3 posłów. Daje +1 Estymy, gdy zatrzyma ustawę z oporem ≥ 12, a w innym razie −1. Odbiera też oferty rywalom.',
    'Karty szlachty podnoszą Estymę, karty obcych dworów dają wojsko lub dukaty kosztem Estymy, mieszane trochę wszystkiego.',
    'W rokoszu Twoi posłowie liczą się mocniej (3 = 1 zamiast 5 = 1), a szlachta z puli wspiera rokoszan.',
  ],
};
