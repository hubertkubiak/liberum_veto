# Plan zmian: aplikacja → zasady v0.4.1

Cel: dostosować symulację w przeglądarce do aktualnych zasad gry.

- **Źródło prawdy:** `docs/ZASADY.md` (zasady) i `docs/komponenty.json` (wszystkie karty z proponowanymi kluczami efektów).
- **Stan wyjściowy:** commit `5e309a0` („Show the real outcome of a veto in the vote balance”).

Kody w nawiasach (np. `[Z-7]`) odsyłają do sekcji zasad, żeby łatwo było sprawdzić brzmienie:
- Z = `docs/ZASADY.md`,
- K = `docs/komponenty.json`.

## Czego nie ruszać

- Grafiki (`src/art/*`), czcionek, układu ekranów i stylów, chyba że etap wprost tego wymaga.
- Deterministycznego RNG (`src/engine/rng.ts`, ziarno w adresie `?seed=`). Każda losowość idzie przez `rand(s)` / `d6(s)`.
- Niezależności silnika od UI: `src/engine` nie importuje niczego z `src/ui`.
- Przełącznika „Odsłoń tajemnice”, trybu pokazowego i autoodtwarzania.

Gdy zasady są niejasne albo się wykluczają, **zatrzymaj się i zapytaj**. Nie zgaduj i nie dopisuj własnych reguł. Uproszczenie, którego nie da się uniknąć, dopisz do sekcji „Uproszczenia” w `SPEC.md`.

---

## Etap 1. Talie i dane (`src/engine/data.ts`, `src/engine/types.ts`)

Aplikacja ma własne talie z wcześniejszej instrukcji. Zastąp je kartami z `docs/komponenty.json`.

1. **Ustawy (17).** Podmień `LAWS`. Pole `tag`: `military` dla typu W, `tax` dla S, brak dla U. Rozszerz `LawImmediate` i `LawDirective` o klucze z K (`kingConflictStrength`, `kingIncomePerSejm`, `kingMusterCap`, `removeKingMusterCap`, `magnatesPayKing`, `magnatesPayKingPerFullDeputies`, `militaryTitleHoldersGiveKingBanners`, `disableMilitaryTitles`, `magnatesPayKingPerSejm`, `extraGrantsPerSejm`, `failedLawDeputies`, `vetoAbolished`, `resistanceMod`, `magnatesReturnDeputiesToPool`, `esteemForAgainstVoters`). Dodaj pola `chain` (obniżka oporu, jeśli przyjęto wskazaną ustawę) i `requires` (III.6 wymaga III.5).
2. **Stosy ustaw się nie tasują.** W `createGame()` zamień `shuffle(LAWS.filter(...))` na sortowanie po kodzie, najniższy numer na wierzchu [Z: Przygotowanie, Ustawy → „Jak ustawy trafiają na obrady”].
3. **Nadania (30, 12 typów).** Podmień `GRANTS`. Nowe pola w `GrantCard`: `incomePerSejm`, `militaryVoteBonus`, `militaryTitle`, `office`, `decidesVoteTies`, `removeLawFromAgendaOncePerSejm`, `takesKingDucatsPerSejm`, `cancelVetoCostOnce`, `conflictStrength`. Usuń jednorazowe `ducats` z nadań: nadanie daje stały dochód, a jednorazowe pieniądze idą tylko przez czeki.
4. **Poselstwa (8).** Podmień `ENVOYS`. Nowe efekty: `musterRateAll`, `noVetoIfMilitaryOnAgenda`, `everyonePaysDucatsOrDisbands`, `kingExtraGrants`, `vetoCostMod`, `resistanceMod`, `militaryResistanceMod`, `noMuster`.
5. **Karty korzyści (36 = 12 wzorów × 3).** Podmień `BENEFITS`. Pole `defenseOnly` zastąp polem `bannersOnly: 'rokosz' | 'zamachDefense' | null`. Dodaj `committableFromHandInRokosz` (wszystkie karty obcych dworów). Nazwy kart: kod (O1–O5, S1–S5, M1–M2) albo nazwa opisowa. Istniejące nazwy z `data.ts` można przypisać, jeśli pasują do wartości.
6. **Rody:** wartości się zgadzają. Opis zdolności Potockich: „+3 głosy przy ustawach wojskowych (za lub przeciw)”.
7. Usuń dyrektywy, których nie ma w nowych zasadach: `potockiBonusOff`, `trackStrengthDiv`, `kingUpkeepPer`, `vetoCost` (dyrektywa), `vetoBanned` → `vetoAbolished`. Napraw miejsca w `rules.ts`, które z nich korzystały.

**Kryteria:** testy przechodzą. Nowy test sprawdza: 17 ustaw (5/6/6), 30 nadań, 8 poselstw, 36 kart korzyści, a stos epoki I zaczyna się od I.1.

---

## Etap 2. Dochód, oferty i rozliczenie (`game.ts → income, settle()`; `rules.ts`)

1. **Dochód na początku sejmu** [Z: Przebieg sejmu, krok 1; K: grants, laws]:
   - król +4, +2 po ustawie I.3;
   - każdy magnat +1 za każdą dzierżawę i każde starostwo;
   - podskarbiostwo zabiera królowi 1 dukat, o ile król go ma;
   - po II.2 każdy magnat płaci królowi 1 dukat.
2. **Nadania z talii.** Gdy talia nadań się wyczerpie, król już nie dobiera. Usuń przetasowanie w `drawGrant()`. Liczba dobieranych: `2 + floor(tor/5) + II.6 + poselstwo francuskie`.
3. **Przyjęte nadanie:**
   - posłowie z puli, najwyżej tylu, ilu w niej jest;
   - chorągwie od króla, który musi je mieć: przy wyborze ofert nie można nadać więcej, niż król ma;
   - Estyma z nadania liczy się do wyniku (już działa).
4. **Premia za blokadę** (`settle()`, krok „3. blockade bonus”):
   - oddanie 1 posła królowi: bez zmian, raz na sejm;
   - **+1 Estymy najwyżej raz na epokę**: dodaj `m.blockBonusThisEra`, zerowane w `endEra()` [Z: „Ustawa upadła”].
5. **Tor +1 tylko wtedy, gdy przeszła co najmniej jedna ustawa.** Teraz `moveTrack(1)` działa za każdy sejm, którego nie zerwano [Z: „Punkty króla”].
6. **Skutki natychmiastowe nowych ustaw:**
   - I.1: +1 Estymy dla każdego magnata, który głosował przeciw I.1;
   - I.3: każdy magnat płaci królowi 2 dukaty;
   - I.5 i III.2: płatności zależne od liczby posłów magnata;
   - II.1: posiadacz buławy oddaje królowi 1 chorągiew;
   - III.3: każdy magnat oddaje do puli 1/4 posłów, w dół.
7. **Opór:** `effectiveResistance()` = wydrukowany opór + poselstwo + KEN (II.5) + obniżka z łańcucha, jeśli przyjęto wskazaną ustawę; nie mniej niż 0 i nie więcej niż liczba żetonów w puli. Ustawy z niespełnionym wymaganiem nie można wybrać (`resolveAgenda`, bot `kingAgenda`).
8. **Zaciąg** (`resolveMuster()`, `musterRates()`):
   - kursy: bazowy 2:1, Radziwiłłowie 3:2, poselstwo pruskie 3:2 dla wszystkich, król po I.2 1:1; zawsze obowiązuje najkorzystniejszy;
   - po I.3 król może zaciągiem dojść najwyżej do 12 chorągwi. Chorągwie z progów stronnictwa i z ustaw nie podlegają limitowi. I.4 znosi limit;
   - poselstwo „Morowe powietrze”: każdy gracz płaci 2 dukaty albo rozpuszcza 1 chorągiew (decyzja gracza lub bota).
9. **Żołd** (`endEra()`): magnat 1 dukat za 2 jawne chorągwie, król 1 za 3, zaokrąglone w górę. Żołd tylko po 2. i 4. sejmie. Usuń `kingUpkeepPer`.
10. **Zdolności nadań:**
    - pieczęć kanclerska: przy remisie (za = przeciw + opór) posiadacz decyduje, czy ustawa przechodzi;
    - laska marszałkowska: raz na sejm, po porządku obrad, posiadacz może zdjąć jedną ustawę. Ustawa wraca na wierzch stosu epoki, a w 2. sejmie epoki odpada. Obraduje się wtedy nad jedną ustawą;
    - buława wielka: +2 siły w starciu;
    - buława polna: +3 głosy przy ustawach W i sumuje się z Potockimi. II.1 wyłącza oba tytuły wojskowe, ale nie zdolność Potockich.

**Kryteria (testy jednostkowe):** premia za blokadę 2 razy w jednej epoce daje +1 Estymy, a nie +2; sejm bez przyjętej ustawy nie daje toru; dzierżawa daje dochód w każdym kolejnym sejmie; po wyczerpaniu talii król nie dobiera; suma posłów zawsze wynosi 100.

---

## Etap 3. Głosowanie po kolei i weto po wyniku

Największa zmiana przepływu. Dotyczy `types.ts` (Phase, Decision), `game.ts` (`computeReveal`, `settle`), `rules.ts` (`vetoCost`), UI (`ActionPanel.tsx`, `Stage.tsx`) i botów.

1. **Głosowanie po kolei** [Z: „Głosowanie”]:
   - nad ustawami głosuje się po kolei, w kolejności wybranej przez króla;
   - przy każdej ustawie magnaci zakrywają karty, potem wszyscy odkrywają naraz i pokazuje się wynik;
   - król zawsze głosuje za, bez decyzji;
   - zamiast `VoteDecision.votes: [boolean, boolean]` wprowadź osobną fazę i decyzję dla każdej ustawy (np. `voting` z indeksem ustawy), a wynik odkrywaj po każdej.
2. **Weto jako osobny krok po obu głosowaniach** [Z: „Weto”]:
   - nowa faza (np. `veto`): każdy magnat jednocześnie wybiera „weto” albo „brak weta”, znając wynik obu ustaw;
   - usuń `veto` z decyzji głosowania;
   - weto może zgłosić każdy magnat, także ten, który głosował za;
   - weto jest niedozwolone po III.5 oraz przy poselstwie „Wojna na granicy”, gdy na obradach jest ustawa W.
3. **Koszt weta** (`vetoCost()`):
   - 5 + 2 × liczba sejmów zerwanych wcześniej w tej epoce, a nie liczba zrywających. Licznik `vetoesThisEra` zwiększaj o 1 na zerwany sejm, nie na każdego zrywającego;
   - modyfikatory: Lubomirscy −2, poselstwa;
   - protekcja królewska raz w grze anuluje koszt w dukatach;
   - jeśli zawetuje kilku magnatów, każdy płaci pełny koszt (ten sam dla wszystkich w tym sejmie) i oddaje 3 posłów do puli.
4. **Estyma zrywacza:** +1, jeśli przeszłaby ustawa z **wydrukowanym** oporem ≥ 12, w przeciwnym razie −1. Teraz +1 przyznaje się za samą obecność takiej ustawy na obradach i nigdy nie ma −1.
5. **Zerwany sejm:**
   - król bierze z puli 1 posła za każdą ustawę (już działa);
   - nie ma premii za blokadę ani oddawania posła;
   - nie ma toru;
   - oferty wracają do króla;
   - magnat, który głosował przeciw, zagrywa kartę;
   - magnat, który przyjąłby ofertę, wybiera: zagrać kartę albo ją odrzucić. Teraz `playCard()` zawsze zagrywa najlepszą automatycznie.
6. **Wybór karty:** magnat bez karty w ręce nic nie zagrywa ani nie odrzuca. Wybór karty może zostać połączony z głosowaniem (uproszczenie 1 w SPEC.md), ale po wecie trzeba zapytać o odrzucenie albo zagranie.
7. **UI:**
   - panel głosowania osobno dla każdej ustawy;
   - słupki ZA vs PRZECIW + OPÓR po każdej ustawie;
   - po obu ustawach krok „Nie pozwalam?” z kartami Weto i Brak weta;
   - kronika opisuje kolejno: wynik ustawy 1, wynik ustawy 2, decyzje o wecie.

**Kryteria (testy):**
- przy podwójnym wecie obaj płacą 5, a następne weto w epoce kosztuje 7, nie 9;
- weto bez przechodzącej ustawy daje −1 Estymy;
- weto przeciw przechodzącej I.1 daje +1;
- po III.5 weta nie można zgłosić;
- magnat, któremu weto odebrało ofertę, może odrzucić kartę.

---

## Etap 4. Rokosz i zamach (`game.ts → resolveDeclare, resolveSides, resolveConflict, standings`; `rules.ts → strength`)

1. **Kolejność w sejmie** [Z: „Rokosz i zamach”]:
   - ogłoszenie po rozliczeniu, **przed zaciągiem**: przenieś `conflictDeclare` przed `muster`;
   - najpierw rokosz, przy kilku chętnych pierwszeństwo ma magnat najbliżej po lewej stronie króla (zamiast losowania);
   - potem, jeśli gra trwa, król może ogłosić zamach, także w tym samym sejmie. Teraz po rokoszu zamachu nie ma;
   - rokosz po sejmach 3–5, raz na grę; zamach od 3. sejmu, raz na grę.
2. **Siła** (`strength()`):
   - król: chorągwie + posłowie ÷ 5 + szybki zaciąg ÷ 3 + tor ÷ 3 + `kingConflictStrength` z ustaw I.1 (+3), II.3 (+2), III.6 (+4). Ta ostatnia premia działa w zamachu i w obronie przed rokoszem;
   - rokoszanie: posłowie ÷ 3 (już działa) oraz **wspólnie +1 za każde pełne 3 żetony w puli**. Ta siła liczy się do wyniku starcia, ale nie żadnemu rokoszaninowi przy wyłanianiu zwycięzcy;
   - rokoszanie mogą zaangażować karty obcych dworów **prosto z ręki** (`clampCommit()` dopuszcza teraz tylko zagrane);
   - `bannersOnly: 'rokosz'` (O5) liczy się tylko u rokoszan, a `'zamachDefense'` (S3, S5) tylko w obronie przed zamachem, nie w obronie króla przed rokoszem;
   - buława wielka +2, chyba że przeszła II.1.
3. **Przegrany rokosz:**
   - **odpada tylko inicjator**: jego posłowie wracają do puli, a zasoby przepadają;
   - przyłączeni dostają amnestię i zostają w grze, ale tracą zaangażowane karty (dodatnią Estymę kart; ujemna zostaje), wydane dukaty i połowę zaangażowanych chorągwi jawnych, a do tego −2 Estymy;
   - obrońca króla traci 1 Estymy (już działa).
4. **Wygrany rokosz:** wygrywa rokoszanin z największą siłą, inicjator dolicza +3 i wygrywa remisy. Pozostali rokoszanie zajmują kolejne miejsca według siły, przed tymi, którzy się nie przyłączyli. Dalej magnaci według Estymy, a obalony król na końcu.
5. **Zamach:**
   - magnaci bronią się automatycznie wszystkimi chorągwiami jawnymi i posłami; decydują tylko o kartach i dukatach;
   - zaangażowane karty przepadają razem z **dodatnią** Estymą, a **ujemna Estyma zostaje**. Teraz karta znika z `played` razem z ujemną Estymą, co daje magnatom darmowe punkty;
   - przy przegranym zamachu **+3 Estymy dla magnata, który poświęcił najwięcej**. Poświęcenie = dodatnia Estyma zaangażowanych kart + (zaangażowane dukaty, także z rezerw kart) ÷ 4. Przy remisie premię dostaje każdy remisujący. Wygrywa najwyższa Estyma, a król jest ostatni.
6. **Miejsca** (`standings()`):
   - król, który przegrał zamach, jest ostatni;
   - inicjator przegranego rokoszu jest za wszystkimi poza takim królem;
   - remis król–magnat: wyżej magnat;
   - remis między magnatami: wyżej ten, kto ma mniej nadań.
7. **UI:** w zobowiązaniu rokoszanina można wybrać karty obcych dworów z ręki. Zobowiązanie w zamachu obejmuje tylko karty i dukaty. Ekran końcowy pokazuje premię obrońcy.

**Kryteria (testy):**
- po przegranym rokoszu z 2 rokoszanami odpada tylko inicjator;
- karta O1 zaangażowana w zamach zostawia −2 Estymy;
- premię +3 dostaje magnat z największym poświęceniem;
- rokosz i zamach mogą wystąpić w tym samym sejmie, gdy rokosz upadnie;
- pula 12 daje rokoszanom +4.

---

## Etap 5. Boty (`src/ai/bots.ts`)

Wnioski z 13 symulacji zasad, do wykorzystania w heurystykach:

1. **Magnat w głosowaniu:**
   - przyjąć ofertę opłaca się, gdy jej wartość przekracza wartość odrzucanej karty;
   - premia za blokadę liczy się tylko raz na epokę, więc w drugim sejmie epoki po wzięciu premii blokada daje mniej;
   - magnat z kartą o ujemnej Estymie chętnie przyjmuje ofertę, żeby się jej pozbyć, chyba że trzyma kartę obcego dworu na rokosz;
   - wartości: 4 dukaty = 1 Estymy, posłowie i chorągwie nie dają punktów.
2. **Lone defector:** każdy magnat woli przyjąć ofertę sam (nic nie przechodzi, a on bierze ofertę). Bot powinien oceniać, czy jego „za” wystarczy razem z królem do przepchnięcia ustawy. Gdy tak, a król by wtedy wyprzedził najlepszego magnata, nie przyjmować.
3. **Weto:**
   - zrywać, gdy przechodzące ustawy dałyby królowi prowadzenie albo gdy rywal-lider zyskałby dużo na ofercie;
   - nie zrywać, gdy koszt w Estymie (−1, dukaty, utrata premii za blokadę) przewyższa szkodę rywali;
   - w ostatnim sejmie bot, który przyjął ofertę, może liczyć, że zerwie ktoś inny;
   - boty widzą tylko jawną Estymę rywali: znaczniki, nadania, premie oraz średnio +0,5 za każdą zakrytą kartę. Nie wolno im czytać ukrytego stanu (`guessEsteem()`, `bestRivalEsteem()`).
4. **Król:**
   - unika ustaw z wydrukowanym oporem ≥ 12, gdy weto jest tanie;
   - nie przepłaca czekami;
   - gdy jest za liderem na punkty przed końcem gry, rozważa zamach, ale tylko gdy szansa (`attackChance`) jest wysoka, bo przegrany zamach to ostatnie miejsce.
5. **Rokosz:** ogłasza magnat z najsilniejszym wojskiem, który jest z tyłu w Estymie. Przyłącza się ten, kto szacuje, że nie wygra na punkty (dla niego miejsce za inicjatorem jest lepsze).
6. **Obrona przed zamachem:** lider angażuje najwięcej, pozostali tyle, ile potrzeba do bezpiecznej przewagi. Premia za poświęcenie zachęca do zaangażowania.

**Kryteria:** test na 200 grach bez wyjątków. Wypisz rozkład: wygrane króla (punkty, zamach), magnatów, rokosze, średni tor króla, średnia liczba ustaw przyjętych na grę, liczba zerwanych sejmów. Dla porównania wyniki symulacji „na papierze”: tor króla 8–16, przechodzą 2–4 ustawy z 12, wygrane króla ok. 40–60%.

---

## Etap 6. Porządki

1. Zaktualizuj `SPEC.md`:
   - tabele talii według K;
   - sekcja „Zasady zaimplementowane” według Z;
   - lista uproszczeń (usuń te, które przestały obowiązywać, np. nr 2, 5 i 7);
   - nowy wynik balansu z etapu 5.
2. Teksty pomocy (`src/ui/guide.ts`, `text.ts`) i opisy kart według nowych zasad.
3. `README.md`: wersja zasad 0.4.1.
