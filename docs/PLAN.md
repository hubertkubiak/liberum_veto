# Plan zmian: aplikacja → zasady v0.4.2

Cel: dostosować symulację w przeglądarce do aktualnych zasad gry.

- **Źródło prawdy:** `docs/ZASADY.md` (zasady) i `docs/komponenty.json` (wszystkie karty z proponowanymi kluczami efektów).
- **Stan wyjściowy:** etapy 1–6 są zrobione (commit `b114c48`, zasady 0.4.1). **Do zrobienia jest etap 7** na końcu pliku: zmiany 0.4.1 → 0.4.2.
- **Sposób pracy:** jeden etap = jedna sesja = jeden commit. Po każdym etapie `npm test` przechodzi, a gra w trybie pokazowym dochodzi do końca bez wyjątków. Nie przechodź do następnego etapu bez zgody.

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

---

## Etap 7. Zmiany zasad 0.4.1 → 0.4.2

Wszystkie zmiany są już w `docs/ZASADY.md` (sekcje „Przebieg sejmu”, „Rokosz i zamach”, „Miejsca” oraz zakładka „Ustawy króla”) i w `docs/komponenty.json` (`setup.lawAgenda`, `setup.rokosz`). Numery linii odnoszą się do commitu `b114c48`.

### 7.1 Propozycje od tronu (porządek obrad)

- **Król wybiera 2 dowolne nierozpatrzone ustawy bieżącej epoki** (z ich wymaganiami) i ustala kolejność głosowania. Nie ma już stosu ani trzech wierzchnich kart.
  - `game.ts:352–353`: `agendaOptions` to wszystkie nierozpatrzone ustawy epoki spełniające wymagania (`lawAvailable`), a nie `splice(0, 3)`.
  - `resolveAgenda()` (ok. 504–511): niewybrane ustawy zostają w puli epoki. Kolejność w `lawDecks` przestaje mieć znaczenie (można zamienić stos na zbiór, np. `lawsLeft`).
- Ustawa odrzucona albo zerwana wraca między nierozpatrzone i może być zaproponowana ponownie w kolejnym sejmie tej epoki (`game.ts:788`). Na koniec epoki nierozpatrzone ustawy odpadają.
- **Laska marszałkowska:** zdjęta ustawa wraca między nierozpatrzone, a w 2. sejmie epoki odpada (`game.ts:529`).
- **UI:** wszystkie ustawy bieżącej epoki widoczne odkryte; panel wyboru króla pokazuje je wszystkie.
- **Bot króla** (`kingAgenda`, `bots.ts:145`): wybór z całej puli. Warto, żeby celował w łańcuchy (III.3 → III.5 → III.6) i w ustawy W przy poselstwie „Wojna na granicy”.

### 7.2 Okno rokoszu

- Rokosz tylko **po 4. albo po 5. sejmie**: `game.ts:293`, warunek `s.sejm >= 4 && s.sejm <= 5`. Zamach bez zmian (od 3. sejmu).

### 7.3 Ogłaszanie rokoszu: jednocześnie, zakrytą kartą

- Faza `rokoszDeclare`: **wszyscy aktywni magnaci decydują jednocześnie** (decyzja tak/nie). W UI są to karty „Za” (rokosz) i „Przeciw”, odkrywane naraz.
- Każdy, kto wybrał „za”, jest inicjatorem. Zamień `ConflictInfo.initiator` na `initiators: HouseId[]` i popraw wszystkie użycia (`game.ts:845`, `970`, `standings()`, UI, kronika, boty).
- Faza `rokoszSides` dotyczy tylko magnatów, którzy nie ogłosili rokoszu: przyłączyć się, bronić (tylko z nadaniem, −1 Estymy) albo zostać neutralnym.

### 7.4 Zaangażowanie

- **Przyłączeni automatycznie angażują chorągwie jawne i posłów.** W tajemnicy decydują tylko o kartach i dukatach, tak jak obrona przed zamachem.
- **Karty obcych dworów prosto z ręki** (`committableCards()`, `rules.ts:240`) może angażować tylko inicjator, a nie każdy rokoszanin.

### 7.5 Zwycięzca rokoszu

- Usuń `INITIATOR_BONUS` (`data.ts:289`, `game.ts:10`, `game.ts:970`).
- Porównanie o zwycięstwo: siła zaangażowana przez rokoszanina, a **każdy inicjator dolicza `c.poolStrength`**. Przyłączeni nie doliczają puli. Siła puli nadal liczy się raz do wyniku całego starcia (`game.ts:900–901`).
- Remis: wyższa Estyma liczona jak na koniec gry (`magnateScore().total`, z fundacjami). Przy równej Estymie remisujący **dzielą pierwsze miejsce** (`standings` z tym samym miejscem).

### 7.6 Przegrany rokosz

- Odpadają **wszyscy inicjatorzy**. Przyłączeni bez zmian: amnestia, utrata zaangażowanych zasobów (ujemna Estyma kart zostaje) i −2 Estymy.

### 7.7 Miejsca po wygranym rokoszu (`standings()`, `game.ts:1042`)

1. zwycięzca (zwycięzcy przy dzielonym miejscu),
2. pozostali rokoszanie i **neutralni razem**, według Estymy; przyłączeni doliczają +2 do tego porównania,
3. **obrońcy króla**, według Estymy,
4. obalony król.

Teraz rokoszanie są według siły przed wszystkimi, a pozostali za nimi. To powodowało „rokosz całego stołu”.

### 7.8 Boty (`bots.ts`)

- `declaresRokosz()` (`bots.ts:425`): decyzje są jednoczesne, więc bot musi brać pod uwagę, że ogłosi też ktoś inny. Wtedy obaj ryzykują odpadnięcie. Rokosz opłaca się magnatowi z silną armią, który przegrywa na punkty. Lider w Estymie nie ogłasza.
- `side()` (`bots.ts:436`): przyłączenie daje tylko +2 Estymy wśród pokonanych i chroni przed spadkiem na dół. Wygrać przyłączonemu bardzo trudno (brak puli i kart z ręki). Lider zostaje neutralny albo broni. Obrona jest zakładem: przy wygranym rokoszu obrońca spada za neutralnych.
- **Zamach, poprawka niezależna od zasad** (`declaresZamach()`, `bots.ts:450`): gdy król według jawnych szacunków jest ostatni na punkty, zamach nic go nie kosztuje. Przegrany zamach to też ostatnie miejsce. Bot powinien wtedy ogłosić zamach także przy niskiej szansie. W pomiarze 400 gier na `b114c48` król kończył ostatni w 23% gier, a zamachu nie ogłosił ani razu.

### Kryteria (testy)

- W 2. sejmie epoki król może wybrać ustawę nr 6 tej epoki. III.5 przyjęta w 5. sejmie pozwala wybrać III.6 w 6. sejmie.
- Ustawa odrzucona w 1. sejmie epoki może wrócić w 2.
- Rokosz nie jest możliwy po 3. sejmie.
- Dwóch magnatów ogłaszających jednocześnie zostaje współinicjatorami. Przy przegranej obaj odpadają.
- Przyłączony nie może zaangażować karty obcego dworu z ręki. Inicjator może.
- Zwycięzca: inicjator z 15 siły i pulą 4 wygrywa z przyłączonym z 18. Przyłączony z 20 wygrywa.
- Po wygranym rokoszu neutralny z Estymą 12 jest przed przyłączonym z 9 (9 + 2 = 11), a obrońca z Estymą 15 jest za nimi oboma.
- Pomiar 200 (najlepiej 400) gier: odsetek rokoszy (było 14%, z czego 86% udanych), sejm, po którym wybuchają, liczba przyłączonych, ile razy wystąpił zamach i ile zamachów wygrał król, wygrane króla, odsetek ostatnich sejmów zerwanych (było 44%). Wyniki wpisz do `SPEC.md`.

## Etap 8. Zmiany zasad 0.4.2 → 0.4.3

Zasady (sprawdź z `ZASADY.md`):

1. **Dochód króla przy 4 graczach: 6 dukatów** na sejm zamiast 4 (`kingIncome` w `src/engine/rules.ts`; `setup.king.incomePerSejm` = `{"4": 6, "5": 4}`).
2. **Premia +1 na torze za udany sejm tylko przy 4 graczach.** Przy 5 graczach tor rośnie wyłącznie o punkty przyjętych ustaw (`moveTrack(1)` w rozliczeniu, `src/engine/game.ts`; `setup.king.trackPerSuccessfulSejm` = `{"4": 1, "5": 0}`).
3. **Bez premii +2 dla przyłączonych** po wygranym rokoszu: przyłączeni i neutralni są liczeni razem według samej Estymy (`JOINER_BONUS` i `bonus` w `standings`, `src/engine/game.ts`; usuń stałą z `data.ts`).
4. **Przegrany rokosz:** współinicjatorzy dzielą jedno miejsce; gdy odpadną wszyscy magnaci, gra kończy się od razu i wygrywa król (to było już uproszczeniem nr 6 w `SPEC.md`, teraz jest zasadą: przenieś do zasad i usuń z uproszczeń).
5. **Karta obcego dworu zaangażowana przez inicjatora prosto z ręki liczy się jak zagrana**: po starciu trafia do zagranych kart właściciela razem ze swoją Estymą, także ujemną (usuwa uproszczenie nr 6, pierwsze zdanie). Klucz `countsAsPlayedWhenCommittedFromHand` przy kartach obcych dworów.
6. **Rezerwa dukatów kart zaangażowanych w rokosz:** przepadają tylko dukaty wydane na szybki zaciąg; karty wracają do właścicieli z niewydaną rezerwą (usuwa uproszczenie nr 4; dziś `p.reserve = 0` dla wszystkich zaangażowanych kart, `src/engine/game.ts` ok. l. 969). Wyjątki bez zmian: karty przyłączonych po przegranym rokoszu przepadają, a w zamachu zaangażowane karty i dukaty przepadają.

Boty (`src/ai/bots.ts`), żeby lepiej grały jak ludzie:

7. **Ostrożniejsze weto dla wszystkich magnatów.** W symulacjach magnat, który wetuje częściej, wygrywa rzadziej (0 wet: 21%, 1: 19%, 2: 14,5%, 3+: 9%), a ponad połowa wet jest zgłaszana przez kilku naraz. Podnieś próg w `veto()` (np. `need += 1`) i uwzględnij, że przy zerwaniu inni też mogą wetować. Lubomirscy (tańsze weto) nie powinni wetować tylko dlatego, że jest tanie.
8. **Wspólna obrona przed zamachem bez płacenia za innych.** W `muster()` każdy magnat dokupuje chorągwie „na tarczę” (`shield`), choć korzystają z niej wszyscy; Radziwiłłowie robią to najtaniej i tracą na tym najwięcej. Kupuj na tarczę tylko wtedy, gdy zamach realnie grozi (np. król ostatni lub blisko końca gry), a nie z góry od 2. sejmu.
9. Przy przyłączaniu do rokoszu (`side()`): bez premii +2 wartość przyłączenia po wygranej jest taka jak neutralności (`0.4 + crown` zamiast `0.45 + crown`); przyłączenie ma sens, gdy podnosi szansę rokoszu.

Kryteria:

- Test: przy 4 graczach król dostaje 6 dukatów w kroku poselstwa, przy 5 graczach 4.
- Test: przy 5 graczach udany sejm przesuwa tor tylko o punkty ustaw; przy 4 graczach także o +1.
- Test: po wygranym rokoszu przyłączony z Estymą 8 jest za neutralnym z Estymą 9.
- Test: dwóch inicjatorów przegranego rokoszu ma to samo miejsce; jeśli rokosz ogłosili wszyscy magnaci i przegrali, wygrywa król.
- Test: karta obcego dworu z ręki inicjatora wygranego rokoszu zmienia jego Estymę jak zagrana.
- Test: karta z rezerwą 6, z której wydano 3 na szybki zaciąg, wraca z rezerwą 3.
- Na koniec 400 gier botów i aktualizacja tabeli balansu w `SPEC.md`, osobno dla 4 i 5 graczy (wygrane i ostatnie miejsca króla, wygrane każdego rodu, rokosz, zamach, średnie weta na magnata na grę).

## Etap 9. Błąd bota króla: faworyzowanie rodów według kolejności przy stole

Bot króla w `kingOffers()` (`src/ai/bots.ts`) ma dwa błędy zależne od kolejności rodów w `HOUSE_ORDER`:

1. **Lider przy remisie.** `leader` to pierwszy ród po sortowaniu według `guessEsteem`. Na początku gry wszyscy mają tyle samo, więc „liderem” zostają Radziwiłłowie (pierwsi w `HOUSE_ORDER`), a przy 4 graczach bez nich Potoccy. Król płaci liderowi mniej i dostaje on gorsze nadania. W 1. sejmie Radziwiłłowie dostawali średnio 0,9 dukata czeku, pozostali 5–9.
   Poprawka: lider tylko wtedy, gdy jest przed drugim ściśle; przy remisie na górze `leader = undefined`.
2. **Kolejność przydziału ofert.** `order` układa adresatów zawsze w tej samej kolejności, więc pierwszy z nich bierze najlepsze nadanie i najwyższy czek. Poprawka: tasuj kolejność w obu grupach (adresaci i pozostali) za pomocą `r()`.

```ts
const ranked = [...act].sort((a, b) => guessEsteem(mag(s, b)) - guessEsteem(mag(s, a)));
const leader = ranked.length > 1 && guessEsteem(mag(s, ranked[0]!)) === guessEsteem(mag(s, ranked[1]!)) ? undefined : ranked[0];
// …
const shuffle = (xs: HouseId[]) => xs.map((h) => [r(), h] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const order = [...shuffle(targets), ...shuffle(act.filter((h) => !targets.includes(h)))];
```

Sprawdź też inne miejsca, gdzie remis rozstrzyga kolejność rodów (`sort(...)[0]` po wartościach, które mogą być równe).

Kryteria:

- Test: w 1. sejmie (wszyscy magnaci równi) średni czek dla każdego rodu w 40 grach różni się od średniej najwyżej o 50%.
- 400 gier botów i aktualizacja tabeli balansu w `SPEC.md`. Wynik próbny po poprawce (150 gier na każdą liczbę graczy): przy 4 graczach król 25%, rody 21–27%; przy 5 graczach król 27%, rody 15–24%.

## Etap 10. Zmiany zasad 0.4.3 → 0.4.4: ustawy

Zasady (sprawdź z `ZASADY.md`):

1. **Najwyżej jedna powracająca ustawa.** Ustawa odrzucona w głosowaniu albo z zerwanego sejmu wraca między nierozpatrzone (`returnLaws`), ale w drugim sejmie epoki król może zaproponować najwyżej jedną taką ustawę; druga musi być nowa, chyba że nowych już nie ma. Ustawa zdjęta laską marszałkowską nie liczy się jako powracająca. Zapamiętuj w stanie, które ustawy wróciły w tej epoce (np. `returningLawIds`, czyszczone na koniec epoki), pilnuj zasady w `resolveAgenda` i w UI wyboru porządku obrad (przy drugiej powracającej ustawie przycisk nieaktywny z podpowiedzią).
2. **II.3 Szkoła Rycerska: tor 2** zamiast 1.
3. **III.4 Prawo o miastach usunięta z gry.** Epoka III ma 5 ustaw.
4. **III.6 Dziedziczność tronu bez wymogu III.5.** Opór −4 po przyjęciu I.1 i osobno −4 po przyjęciu III.5 (sumują się). W `komponenty.json` pole `chain` jest teraz zawsze listą (`[{ifPassed, resistance}, …]`); w kodzie `LawCard.chain` jako tablica, `effectiveResistance` sumuje wszystkie spełnione. Pole `requires` zostaje w typach, ale żadna ustawa go nie używa.

Bot króla (`kingAgenda` w `src/ai/bots.ts`): wyceniaj także pieniądze i posłów, nie tylko tor i wojsko. Dukaty liczone jako Estyma (4 dukaty = 1): `immediate.kingDucats`, `directive.kingIncomePerSejm × pozostałe sejmy`, `directive.magnatesPayKingPerSejm × liczba magnatów × pozostałe sejmy`, `immediate.magnatesPayKingPerFullDeputies` (około 3 dukaty od magnata); odejmuj koszt `esteemForAgainstVoters` (około 0,25 × liczba magnatów). Pilnuj zasady z punktu 1 przy wyborze pary ustaw.

Kryteria:

- Test: w drugim sejmie epoki porządek obrad z dwiema powracającymi ustawami jest odrzucany (silnik bierze pierwszą powracającą i najlepszą nową); z jedną powracającą i jedną nową przechodzi; gdy nowych nie ma, dwie powracające są dozwolone.
- Test: ustawa zdjęta laską nie liczy się jako powracająca.
- Test: III.6 można wybrać bez III.5; po I.1 i III.5 jej opór to 8.
- 400 gier botów (po 200 na 4 i 5 graczy) i tabela w `SPEC.md`: wygrane króla i rodów, a także odsetek gier, w których każda ustawa trafiła na obrady i została przyjęta. Wynik próbny (300 gier): różnych ustaw na obradach w epokach I/II/III średnio 4,0 / 3,5 / 2,6; król 29% (4 graczy) i 41% (5 graczy) przy bocie, który wycenia pieniądze.
