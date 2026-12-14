# Liberum Veto — specyfikacja aplikacji

Przeglądarkowa symulacja gry planszowej *Liberum veto* według zasad **v0.4.1**.
Źródło prawdy: [docs/ZASADY.md](docs/ZASADY.md) (zasady) i [docs/komponenty.json](docs/komponenty.json) (karty).
Cel: **pokazać grę osobie postronnej** — użytkownik wybiera rolę (król albo jeden z rodów magnackich), pozostałe
miejsca zajmują boty, a rozgrywka toczy się krok po kroku z czytelną kroniką wydarzeń i atrakcyjną oprawą.

## 1. Technologia

| Warstwa | Wybór | Dlaczego |
|---|---|---|
| Aplikacja | **React 19 + TypeScript + Vite** | Jedna osoba gra z botami — cały stan żyje w przeglądarce, backend nic nie wnosi. Statyczny build (`dist/`) można wrzucić na GitHub Pages / Netlify i wysłać link. |
| Silnik gry | czysty TypeScript (`src/engine`) | Niezależny od UI, deterministyczny (ziarno RNG), testowalny. Łatwo go później przenieść na serwer, gdyby powstał tryb wieloosobowy. |
| Testy | **Vitest** | Symulacje setek pełnych gier bot-vs-bot (brak wyjątków, zachowanie 100 posłów, rozkład zwycięzców). |
| Grafika | ręcznie rysowane **SVG** jako komponenty React | Herby rodów, emblematy na kartach (korona, buława, chorągiew, dukat, orły obcych dworów...). Skalują się, nie wymagają zewnętrznych plików. |
| Czcionki | Alegreya / Alegreya Sans (`@fontsource`) | Ten sam krój co w instrukcji, polskie znaki, działa offline. |

Brak backendu. Jeśli kiedyś potrzebny będzie tryb sieciowy — silnik da się uruchomić w Node.js (Express + WebSocket) bez zmian.

## 2. Tryby i role

- Liczba graczy: **4** (król + 3 rody, losowy ród odpada) lub **5** (król + 4 rody).
- Rola człowieka: Król, Radziwiłłowie, Potoccy, Czartoryscy, Lubomirscy — albo **Tryb pokazowy** (same boty, człowiek tylko ogląda).
- Przełącznik **„Odsłoń tajemnice”**: pokazuje ukryte informacje (ręce, oferty, dukaty, Estymę) — przydatne przy prezentacji.
- Tempo: przycisk **Dalej** po każdym kroku albo **autoodtwarzanie**.

## 3. Zasady zaimplementowane (skrót)

- **Przygotowanie:** 100 posłów: król 15, magnaci po 20 (4 graczy) albo 15 (5 graczy), pula 25. Suma zawsze wynosi 100 (test).
  Król: 15 dukatów, 6 chorągwi, 4 nadania, czeki 0–10, tor 0. Każdy magnat zaczyna z 3 Estymy.
- **Rody:** Radziwiłłowie 10 d / 4 ch (zaciąg 3 d = 2 ch), Potoccy 8 d / 3 ch (+3 głosy przy ustawach wojskowych),
  Czartoryscy 7 d / 1 ch (podgląd jednej cudzej oferty na sejm), Lubomirscy 6 d / 2 ch (weto −2 d).
- **Przebieg sejmu** (6 sejmów w 3 epokach):
  1. Dochód króla (4 d + I.3), dochód magnatów z nadań, cło II.2, podskarbiostwo, poselstwo (Morowe powietrze: 2 d albo 1 chorągiew).
  2. Porządek obrad: król ogląda 3 wierzchnie ustawy epoki, wybiera 2 i kolejność głosowania; trzecia wraca na wierzch.
     Laska marszałkowska może zdjąć jedną ustawę.
  3. Draft kart korzyści (pierwszy sejm epoki).
  4. Oferty: nadanie albo „brak nadania” i czek. Suma chorągwi w nadaniach nie przekracza chorągwi króla.
  5. Negocjacje.
  6. Głosowanie po kolei nad każdą ustawą, wynik po każdej; remis rozstrzyga pieczęć kanclerska. Potem jednoczesna decyzja o wecie.
  7. Karta korzyści i rozliczenie. Od 3. sejmu: rokosz, a potem zamach.
  8. Zaciąg; po sejmach 2 i 4 żołd (magnat 1 d za 2 ch, król 1 d za 3 ch, w górę).
- **Głosowanie:** `ZA > PRZECIW + OPÓR`. Opór = wydrukowany + poselstwo + KEN + łańcuch, w granicach od 0 do liczby żetonów w puli.
- **Ustawa przyjęta:** tor, skutek, dyrektywa, 1 karta nadań dla króla. Sejm, który coś uchwalił: tor +1.
- **Ustawa upadła:** król +1 poseł z puli; każdy blokujący oddaje królowi 1 posła (raz na sejm) i bierze +1 Estymy (raz na epokę).
  Upadłe i zerwane ustawy idą na spód stosu epoki.
- **Weto:** 5 d + 2 za każdy sejm zerwany wcześniej w epoce i 3 posłów do puli. +1 Estymy, gdy przeszłaby ustawa z wydrukowanym oporem ≥ 12,
  w przeciwnym razie −1. Oferty przepadają; kto przyjął ofertę, może kartę odrzucić zamiast zagrać.
- **Czek bez pokrycia:** cały skarb dla magnata, brakująca kwota jako Estyma (4 d = 1, w górę), król traci zysk toru z sejmu i 3 pola.
- **Siła w starciu:** chorągwie jawne i ukryte, posłowie ÷ 5 (rokoszanie ÷ 3), dukaty ÷ 3, buława wielka +2; król: tor ÷ 3 i ustawy
  I.1 (+3), II.3 (+2), III.6 (+4); rokoszanie wspólnie: pula ÷ 3. Potem po 1k6 na stronę.
- **Rokosz** (sejmy 3–5, raz na grę): po wygranej rokoszanie zajmują pierwsze miejsca według siły (inicjator +3 tylko w tym porównaniu).
  Po przegranej odpada inicjator, a przyłączeni tracą zaangażowane siły i 2 Estymy.
- **Zamach** (od 3. sejmu, raz na grę, także po upadłym rokoszu): kończy grę. Po obronie +3 Estymy dla magnata, który poświęcił najwięcej.
- **Wynik:** magnat = 3 + znaczniki + Estyma kart i nadań + fundacje (dukaty i rezerwy ÷ 4, w dół); król = tor.
  Remis: magnat przed królem, między magnatami mniej nadań, a potem wspólne miejsce.

### Rozstrzygnięcia ustalone z autorem

1. Ustawa, która wygrała głosowanie, działa dopiero od rozliczenia: łańcuchy i KEN obniżają opór od następnego sejmu.
2. Gdy w grze są dwie laski marszałkowskie, z obrad schodzi najwyżej jedna ustawa na sejm; pierwszeństwo ma magnat bliżej lewej strony króla.
3. Gdy dwaj magnaci mają pieczęć kanclerską, remis rozstrzyga ten bliżej lewej strony króla.

### Uproszczenia

1. Negocjacje są deklaratywne: gracze wybierają niewiążące wypowiedzi z listy; boty też blefują.
2. Skarb króla jest w aplikacji jawny.
3. Morowe powietrze: kto nie ma ani 2 dukatów, ani chorągwi, płaci tyle, ile ma.
4. Rezerwa z karty obrońcy króla użyta w rokoszu jest wydana: karta wraca do niego bez dukatów.
5. Poświęcenie w zamachu liczy się bez zaokrąglania; gdy nikt nic nie poświęcił, premii nie ma.
6. Remis sił wśród przyłączonych rokoszan rozstrzyga kolejność przy stole.
7. Na początku epoki tasuje się wszystkie karty korzyści, które nie leżą przed magnatami, także wcześniej odrzucone.

### Problemy w zasadach do rozwiązania

- **II.6 (Rada Nieustająca) i III.6 (Dziedziczność tronu) nigdy nie trafiają na obrady.** W pierwszym sejmie epoki król widzi ustawy nr 1–3,
  w drugim odłożoną trzecią oraz nr 4–5. III.6 wymaga też III.5, która pojawia się dopiero w ostatnim sejmie.
- **Dyrektywy ustaw III.4 i III.5 nie zdążą zadziałać**, bo obie pojawiają się najwcześniej w 6. sejmie.
- **Zamach prawie się nie opłaca:** wszyscy magnaci bronią się naraz, a ich jawna siła zwykle dorównuje sile króla.
- **Rokosz całego stołu jest bardzo silny**, bo przyłączeni niewiele ryzykują, a szlachta z puli dokłada zwykle 5–8 siły.

## 4. Zawartość talii

Test `tests/decks.test.ts` pilnuje zgodności `src/engine/data.ts` z `docs/komponenty.json`.

### Ustawy (17, w kolejności numerów)

Typy: W — wojskowa, S — skarbowa, U — ustrojowa.

| Kod | Nazwa | Typ | Opór | Tor | Od razu | Dyrektywa | Łańcuch |
|---|---|---|---|---|---|---|---|
| I.1 | Elekcja vivente rege | U | 15 | +4 | Każdy magnat, który głosował „przeciw”, bierze 1 znacznik Estymy | Król ma +3 siły w zamachu i w obronie przed rokoszem | — |
| I.2 | Wojska saskie w Koronie | W | 10 | +2 | Król bierze z banku 4 chorągwie | Zaciąg króla: 1 dukat = 1 chorągiew | — |
| I.3 | Stały komput wojska | W | 6 | +2 | Każdy magnat płaci 2 dukaty do skarbu króla | Król dostaje 2 dukaty na początku każdego sejmu. Zaciągiem za dukaty dochodzi najwyżej do 12 chorągwi; chorągwie ze stronnictwa i z ustaw nie podlegają limitowi | — |
| I.4 | Aukcja wojska | W | 9 | +3 | Król bierze z banku 3 chorągwie | Znosi limit chorągwi króla z ustawy I.3 | −3 po I.3 |
| I.5 | Pogłówne generalne | S | 7 | +2 | Każdy magnat płaci do skarbu króla 1 dukat za każde pełne 10 posłów | — | — |
| II.1 | Komisje Skarbu i Wojska | U | 9 | +3 | Każdy magnat z tytułem wojskowym (buławą) oddaje królowi 1 chorągiew | Zdolności buław przestają działać | — |
| II.2 | Cło generalne | S | 8 | +2 | — | Na początku każdego sejmu każdy magnat płaci 1 dukat do skarbu króla | — |
| II.3 | Szkoła Rycerska | W | 3 | +1 | — | Król ma +2 siły w zamachu i w obronie przed rokoszem | — |
| II.4 | Reforma monetarna | S | 4 | +2 | Król bierze z banku 4 dukaty | — | — |
| II.5 | Komisja Edukacji Narodowej | U | 6 | +2 | — | Opór wszystkich kolejnych ustaw −2 | — |
| II.6 | Rada Nieustająca | U | 7 | +3 | — | Król dobiera 1 dodatkową kartę nadań na każdy sejm | — |
| III.1 | Aukcja wojska do 100 tysięcy | W | 8 | +4 | Król bierze z banku 5 chorągwi | — | −3 po II.1 |
| III.2 | Ofiara dziesiątego grosza | S | 10 | +3 | Każdy magnat płaci do skarbu króla 1 dukat za każde pełne 5 posłów | — | −3 po II.2 |
| III.3 | Prawo o sejmikach | U | 9 | +3 | Każdy magnat oddaje do puli 1/4 swoich posłów (w dół) | — | — |
| III.4 | Prawo o miastach | U | 6 | +2 | — | Upadła ustawa daje królowi 2 posłów z puli zamiast 1 | — |
| III.5 | Zniesienie liberum veto | U | 14 | +5 | — | Weto znika: sejmu nie można już zerwać | −4 po III.3 |
| III.6 | Dziedziczność tronu | U | 16 | +5 | — | Król ma +4 siły w zamachu i w obronie przed rokoszem | −4 po I.1; wymaga III.5 |

### Poselstwa (8, w grze 6)

| Poselstwo | Efekt w tym sejmie |
|---|---|
| Poselstwo rosyjskie | Opór wszystkich ustaw +3 |
| Poselstwo pruskie | Zaciąg dla wszystkich: 3 dukaty = 2 chorągwie |
| Poselstwo austriackie | Koszt weta −2 |
| Poselstwo francuskie | Król dobiera 1 dodatkowe nadanie |
| Wojna na granicy | Opór ustaw wojskowych −3. Jeśli na obradach jest ustawa wojskowa, sejmu nie można zerwać |
| Morowe powietrze | Każdy gracz płaci 2 dukaty albo rozpuszcza 1 chorągiew |
| Burzliwe sejmiki | Opór wszystkich ustaw +2. Koszt weta −1 |
| Traktat pokojowy | Zaciąg niedozwolony |

### Nadania (30)

| Nadanie | Szt. | Posłowie z puli | Chorągwie od króla | Zdolność |
|---|---|---|---|---|
| Dzierżawa królewszczyzny | 5 | — | — | Stały dochód: +1 dukat z banku na początku każdego sejmu |
| Starostwo grodowe | 4 | 2 | — | Stały dochód: +1 dukat z banku na początku każdego sejmu |
| Województwo | 3 | 3 | — | +1 Estymy (godność senatorska) |
| Kasztelania | 4 | 1 | — | +1 Estymy (godność senatorska) |
| Chorągiew pancerna | 2 | — | 2 | Bez zdolności |
| Buława polna | 2 | — | 2 | +3 głosy przy ustawach wojskowych (W) |
| Buława wielka | 1 | 1 | 3 | +2 siły w starciu |
| Pieczęć kanclerska | 2 | 2 | — | Rozstrzyga remis w głosowaniu |
| Laska marszałkowska | 2 | 1 | — | Raz na sejm, po porządku obrad, zdejmuje jedną ustawę z obrad: wraca na wierzch stosu epoki, a w 2. sejmie epoki odpada |
| Podskarbiostwo | 1 | 1 | — | Na początku każdego sejmu bierze 1 dukat ze skarbu króla |
| Order Orła Białego | 2 | 1 | — | +2 Estymy |
| Protekcja królewska | 2 | — | — | Raz w grze anuluje koszt weta |

### Karty korzyści (36 = 12 wzorów × 3)

| Kod | Grupa | Chorągwie | Estyma | Dukaty | Warunek |
|---|---|---|---|---|---|
| O1 | Obcy dwór | 4 | −2 | 0 | w rokoszu prosto z ręki |
| O2 | Obcy dwór | 3 | −1 | 0 | w rokoszu prosto z ręki |
| O3 | Obcy dwór | 2 | −2 | 4 | w rokoszu prosto z ręki |
| O4 | Obcy dwór | 0 | −1 | 6 | w rokoszu prosto z ręki |
| O5 | Obcy dwór | 5 | −3 | 0 | chorągwie tylko w rokoszu; w rokoszu prosto z ręki |
| S1 | Szlachta | 0 | 2 | 0 | — |
| S2 | Szlachta | 1 | 1 | 0 | — |
| S3 | Szlachta | 2 | 1 | 0 | chorągwie tylko w obronie przed zamachem |
| S4 | Szlachta | 0 | 1 | 2 | — |
| S5 | Szlachta | 3 | 0 | 0 | chorągwie tylko w obronie przed zamachem |
| M1 | Mieszana | 1 | 0 | 3 | — |
| M2 | Mieszana | 2 | −1 | 2 | — |

## 5. Boty

Boty znają swój stan i tylko jawne informacje o rywalach: znaczniki, nadania, chorągwie, posłów i średnio +0,5 Estymy za każdą
zakrytą kartę. Pilnuje tego test `tests/bots.test.ts`. Każdy bot ma „charakter” (chciwość, odwaga, prawdomówność).

- **Król** wybiera ustawy według toru i szansy przejścia, unika ważnych reform (opór ≥ 12), gdy weto jest tanie. Przy ofertach sprawdza
  każdą grupę magnatów, szacuje szansę przyjęcia i odejmuje punkty oddane rywalom, zwłaszcza liderowi. Zamach ogłasza tylko przy wysokiej szansie.
- **Magnat** porównuje ofertę z wartością karty i premii za blokadę, liczy, jak jego głosy zmieniają szansę ustawy, i nie koronuje króla
  w pojedynkę. Wetuje, gdy strata rywali jest większa niż koszt, a w ostatnim sejmie liczy, że zrobi to ktoś inny.
- **Rokosz** ogłasza odważny magnat, który przegrywa na punkty i ma szansę na wygraną; przyłączają się inni przegrywający.
- **Obrona przed zamachem:** lider angażuje najwięcej, pozostali tyle, ile potrzeba do bezpiecznej przewagi.

### Balans (200 gier botów, `npm test`)

| Wskaźnik | Aplikacja | Symulacje „na papierze” |
|---|---|---|
| Wygrane króla | 20% (wszystkie na punkty) | ok. 40–60% |
| Wygrane magnatów na punkty | 66% | |
| Udane / przegrane rokosze | 14% / 2% gier | |
| Średni tor króla | 10,7 | 8–16 |
| Przyjęte ustawy na grę | 4,1 z 11,2 głosowanych | 2–4 z 12 |
| Zerwane sejmy na grę | 1,5 | |

Król wygrywa rzadziej niż na papierze głównie przez ostatni sejm: gdy ma objąć prowadzenie, któryś z magnatów zwykle zrywa obrady.

## 6. Interfejs

- **Ekran startowy**: tytuł z ilustracją, wybór liczby graczy, karty ról z herbami i opisem zdolności, tryb pokazowy.
- **Stół**: tor absolutyzmu (złote pola co 5), plansza sejmu (2 ustawy, poselstwo, pula posłów, dyrektywy),
  panele graczy (herb, posłowie, chorągwie, nadania jawnie, zagrane karty zakryte, ukryte zasoby za „zasłonką”),
  panel decyzji (kontekstowy dla bieżącego kroku), kronika po prawej, pasek 8 kroków sejmu.
- **Momenty dramatyczne**: odkrycie głosów po każdej ustawie (słupki ZA vs PRZECIW + OPÓR), krok „Nie pozwalam?”, odkrycie ofert,
  rzut kośćmi w starciu, ekran końcowy z rankingiem.
- **Pomoc**: odprawa na start, pasek celu, rady przy decyzjach, dymki i okno „Zasady i porady” z zakładkami.

## 7. Struktura kodu

```
src/
  engine/   types.ts, data.ts (talie), rng.ts, game.ts (maszyna stanów), rules.ts (głosowanie, weto, siła, wynik)
  ai/       bots.ts
  art/      icons.tsx, heraldry.tsx, cardArt.tsx
  ui/       komponenty ekranów i paneli
  App.tsx, main.tsx, styles.css
tests/      testy zasad (talie, dochód, ustawy, weto, starcia, boty) i engine.test.ts (200 gier botów)
docs/       ZASADY.md, komponenty.json, PLAN.md
```

## 8. Uruchomienie

```
npm install
npm run dev      # http://localhost:5173
npm test         # symulacje silnika
npm run build    # statyczny build w dist/
```
