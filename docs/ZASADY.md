# Liberum Veto — zasady (wersja 0.4.4, eksport dla aplikacji, 14.12.2026)

Ten plik jest źródłem prawdy dla aplikacji. Karty: `docs/komponenty.json`.

## Idea gry

Jeden gracz jest królem, pozostali (3–4) to magnaci. Gra trwa 6 sejmów podzielonych na 3 epoki. Głównym narzędziem jest negocjacja: zawsze jawna, przy całym stole; tajne są tylko oferty króla i głosy do chwili odkrycia.

| Strona | Czego chce | Jak może wygrać |
| --- | --- | --- |
| Król | wzmocnić władzę reformami | zamach albo pozycja na torze absolutyzmu wyższa niż Estyma najlepszego magnata |
| Magnat | zachować wpływy i pokonać rywali | udany rokosz albo najwyższa Estyma przy złotej wolności |

Magnaci rywalizują także między sobą. Współpraca z królem jest możliwa do końca, ale żaden magnat nie wygrywa razem z królem.

## Komponenty

Gra ma trzy zasoby: **żetony posłów** (głosy), **dukaty** (pieniądze) i **chorągwie** (wojsko). Dukaty nigdy nie zamieniają się na posłów, ale można za nie zaciągać chorągwie.

| Komponent | Ilość | Jawność | Do czego służy |
| --- | --- | --- | --- |
| Żetony posłów | 100 (nominały 1, 5, 10) | jawne | głosowanie; suma stała przez całą grę |
| Żetony dukatów | nominały 1, 2, 5 | ukryte za zasłonką | wypłaty czeków, weto, zaciąg i żołd |
| Chorągwie | ok. 60 | jawne na stole, ukryte na kartach korzyści | siła w rokoszu i zamachu; nie działają na sejmie |
| Karty ustaw | 17: 5 w epoce I, po 6 w epokach II i III | jawne | 2 ustawy na sejm, trwałe dyrektywy |
| Karty nadań | talia 30 | zakryte do rozliczenia | posłowie z puli, chorągwie, dochód i/lub tytuł ze zdolnością |
| Czeki króla | komplet 0–10 + 4 „brak nadania” | zakryte | obietnica wypłaty po sejmie; czek 0 i „brak nadania” udają ofertę |
| Karty korzyści | 36 (12 wzorów × 3) | ukryte (draft między magnatami) | konkurują z ofertą króla; obce dwory i szlachta: ukryte chorągwie, Estyma i rezerwa dukatów |
| Karty poselstw | 8 (w grze 6) | jawne | wydarzenie na początek każdego sejmu |
| Karty rodów | 4 | jawne | zdolność i parametry startowe rodu |
| Znaczniki Estymy | żetony | ukryte (zakryte stosy) | punkty magnata przy złotej wolności |
| Tor absolutyzmu | 1 plansza | jawny | punkty króla, bonus w starciu, dodatkowe karty nadań |
| Karty głosowania | Za, Przeciw, Weto i Brak weta dla każdego magnata (Za i Przeciw służą też do ogłaszania rokoszu) (król głosuje zawsze za) | ukryte | głosowanie po kolei nad każdą ustawą (odkrycie naraz); jednoczesne decyzje o wecie i o rokoszu |
| Kości | 2 × k6 | jawne | rozstrzyganie rokoszu i zamachu |

Żetony z puli (drobna szlachta) leżą na środku stołu i należą do nikogo.

## Przygotowanie

Król zawsze dostaje 15 żetonów, pula 25, magnaci dzielą resztę.

| Gracze | Król | Pula | Każdy magnat |
| --- | --- | --- | --- |
| 4 (3 rody) | 15 | 25 | 20 |
| 5 (4 rody) | 15 | 25 | 15 |

1. Każdy magnat wybiera ród: Radziwiłłowie, Potoccy, Czartoryscy lub Lubomirscy.
2. Dukaty i chorągwie startowe: król 15 dukatów i 6 chorągwi, magnaci według karty rodu.
3. Król dobiera 4 karty nadań, bierze 4 karty „brak nadania” i komplet czeków 0–10. Znacznik na torze absolutyzmu stoi na polu 0.
4. Każdy magnat zaczyna z 3 zakrytymi znacznikami Estymy (poważania wśród szlachty).
5. Ustawy dzieli się na 3 zestawy epok (I, II, III), wykładane odkryte; poselstwa tasuje osobno.

**Rody (robocze):**

| Ród | Dukaty | Chorągwie | Zdolność |
| --- | --- | --- | --- |
| Radziwiłłowie | 10 | 4 | zaciąg: 3 dukaty = 2 chorągwie |
| Potoccy | 8 | 3 | +3 głosy przy ustawach wojskowych (za lub przeciw) |
| Czartoryscy | 7 | 1 | raz na sejm podgląda jedną ofertę króla dla innego magnata (po wyłożeniu ofert, przed negocjacjami) |
| Lubomirscy | 6 | 2 | koszt weta −2 |

## Przebieg sejmu

Każdy sejm ma 8 kroków. Ukryte są oferty króla, głosy do chwili odkrycia i karty korzyści; skutki ofert są jawne.

1. **Poselstwo.** Król bierze z banku 4 dukaty dochodu (królewszczyzny, cła, mennica); w grze czteroosobowej 6 dukatów, bo mniej rodów dzierży królewszczyzny. Odkryj kartę poselstwa; jej efekt obowiązuje w tym sejmie.
2. **Porządek obrad.** Król wybiera 2 dowolne nierozpatrzone ustawy bieżącej epoki (propozycje od tronu) i ustala kolejność głosowania. Ustawa odrzucona lub zerwana wraca między nierozpatrzone, ale w drugim sejmie epoki król może zaproponować ponownie najwyżej jedną taką ustawę; druga musi być nowa, chyba że nowych już nie ma.
3. **Draft korzyści.** Tylko w pierwszym sejmie epoki. Każdy magnat dobiera w tajemnicy 3 karty korzyści, zatrzymuje 1, a 2 podaje zakryte w lewo (z pominięciem króla). Z 2 otrzymanych kart zatrzymuje 1, drugą odrzuca zakrytą. Zatrzymane 2 karty magnat trzyma w ręce na 2 sejmy epoki; nikt nie wie, którą z podanych kart zatrzymał sąsiad.
4. **Oferty króla.** Król dobiera 2 karty nadań, +1 za każde pełne 5 pól na torze absolutyzmu. Przed każdym magnatem kładzie zawsze dwie zakryte karty: nadanie albo „brak nadania” oraz czek (0–10).
   - Nadanie daje posłów, chorągwie, stały dochód i/lub tytuł ze zdolnością; jednorazowe pieniądze idą wyłącznie przez czeki.
   - Posłów z nadania magnat bierze z puli (klientela drobnej szlachty), ale nie więcej, niż w niej jest. Chorągwie z nadania król oddaje ze swoich zasobów i nie może nadać więcej, niż ma. Dochód z nadania magnat bierze z banku na początku każdego sejmu. Czek może przekraczać stan skarbu.
   - Oferta jest jedna i nie można jej poprawić. Gdy talia nadań się wyczerpie, król nie dobiera.
5. **Negocjacje.** Czas ograniczony (np. 5 minut). Wszystkie rozmowy są jawne, przy całym stole; nie ma rozmów na osobności. Obietnice, także warunki króla, nie są wiążące. Gracze nie mogą przekazywać sobie dukatów, posłów, chorągwi ani kart; jedyne przepływy zasobów między graczami to oferty króla i skutki zasad.
6. **Głosowanie** (następna sekcja).
7. **Rozliczenie ofert.** O ofercie rozstrzyga głos. Magnat, który nie zagłosował przeciw żadnej ustawie na obradach, przyjmuje ofertę i odrzuca zakrytą jedną kartę korzyści z ręki. Pozostali oddają ofertę królowi zakrytą i zagrywają jedną kartę korzyści z ręki zakrytą przed siebie. Zagrane karty zostają do końca gry: dają ukryte chorągwie, Estymę i rezerwę dukatów. Magnat, który nie ma karty w ręce (np. zaangażował ją w rokosz), nic nie zagrywa ani nie odrzuca.
   - Przyjęta oferta: nadanie trafia jawnie przed magnata, a król wypłaca kwotę czeku żetonami dukatów.
   - Czek bez pokrycia: król oddaje cały skarb, a magnat dostaje brakującą kwotę jako Estymę (4 dukaty = 1, w górę), jakby ufundował za nią fundację. Król, skompromitowany niewypłacalnością, cofa się na torze absolutyzmu o wszystkie pola zdobyte w tym sejmie i o 3 kolejne. Fałszywy czek nigdy się więc nie opłaca.
   - Odrzucona oferta wraca do króla zakryta; nikt poza królem nie wie, co zawierała.
8. **Zaciąg.** Każdy gracz może kupić chorągwie za dukaty ze skarbca: 2 dukaty = 1 chorągiew. Chorągwie na stole są jawne. Każda chorągiew daje w starciu 1 siłę.

Po każdych 2 sejmach zaczyna się nowa epoka: nowy stos ustaw i poselstw oraz nowy draft korzyści. Karty korzyści, które zostały w ręce, przepadają. **Żołd:** na koniec epok I i II (po zaciągu w 2. i 4. sejmie) każdy magnat płaci 1 dukat za każde 2 jawne chorągwie, a król 1 dukat za każde 3 (skarb koronny i podatki; zawsze w górę), albo rozpuszcza chorągwie, na które go nie stać. Chorągwie ukryte na kartach korzyści utrzymuje obcy patron, więc żołd ich nie dotyczy.

## Głosowanie, opór szlachty i weto

Ustawa przechodzi, gdy żetony „za” przewyższają żetony „przeciw” plus opór szlachty.

**Głosowanie.** Nad ustawami głosuje się po kolei, w kolejności wybranej przez króla. Przy każdej ustawie każdy magnat zakrywa kartę „za” albo „przeciw” i wszyscy odkrywają naraz. Król zawsze głosuje za swoimi ustawami, bez karty. Liczą się wszystkie żetony gracza przy każdej ustawie. Dodatkowe głosy z różnych źródeł (np. Potoccy i buława polna) sumują się.

**Opór szlachty.** Każda karta ustawy ma liczbę oporu (3–18). Pula dokłada tyle głosów „przeciw”, ale nie więcej, niż ma żetonów: gdy drobna szlachta przeszła do stronnictw, nie ma już kto stawiać oporu.

**Ustawa przyjęta:**

- znacznik króla przesuwa się na torze absolutyzmu o tyle pól, ile punktów ma ustawa,
- dyrektywa z karty działa do końca gry (zmienia jeden parametr),
- król dobiera 1 kartę nadań.

**Ustawa upadła:** król bierze z puli 1 posła do swojego stronnictwa, o ile pula ma żetony. Raz na sejm każdy magnat, który głosował przeciw co najmniej jednej upadłej ustawie, oddaje królowi 1 posła: gdy sejm nic nie uchwala, część drobnej szlachty i klienteli odwraca się od blokujących magnatów. Taki magnat bierze też 1 znacznik Estymy (obrona wolności), ale **najwyżej raz na epokę**; dla pamięci kładzie kostkę-przypominajkę (nie znacznik Estymy) na swojej karcie rodu i zdejmuje go na koniec epoki. Premia i oddanie posła nie dotyczą sejmu zerwanego wetem (posłów z puli król bierze wtedy według zasad weta).

**Stronnictwo dworskie:** gdy król po raz pierwszy ma co najmniej 22, 28 i 34 posłów, za każdy taki próg bierze z banku 3 chorągwie. Każdy próg działa raz, nawet jeśli król później spadnie poniżej.

**Weto (zasada robocza).** Po głosowaniu nad obiema ustawami, gdy wiadomo, które by przeszły, każdy magnat zagrywa zakrytą kartę „weto” albo „brak weta” (obie mają identyczne rewersy), a potem wszyscy odkrywają naraz. Weto może zgłosić każdy magnat, niezależnie od tego, jak głosował. Historycznie protest *Nie pozwalam!* padał często pod koniec obrad, gdy było już wiadomo, co przejdzie (Siciński, 1652).

- Sejm zostaje zerwany: wszystkie ustawy tego sejmu przepadają, oferty króla nie są wypłacane i wracają do jego ręki, a każdy magnat zagrywa kartę korzyści jak przy odrzuconej ofercie. Magnat, który przyjął ofertę (nie głosował przeciw), może zamiast tego odrzucić kartę, jak przy przyjęciu: weto odbiera mu ofertę, ale nie zmusza do zagrania złej karty.
- Zrywacz płaci 5 dukatów (+2 za każdy sejm zerwany wcześniej w tej epoce; podwójne weto to jedno zerwanie) i oddaje 3 żetony do puli.
- Zrywacz dostaje +1 Estymy, jeśli w tym sejmie przeszłaby ustawa z oporem 12 lub więcej (liczy się opór wydrukowany na karcie) (obrona wolności przed ważną reformą). W przeciwnym razie traci 1 Estymy: zerwanie sejmu, na którym nie zapadało nic ważnego, szlachta uznaje za prywatę.
- Każda ustawa zerwanego sejmu liczy się jako upadła, więc król bierze 1 posła z puli za każdą (po tym, jak zrywacz odda swoich 3).
- Jeśli zawetuje kilku magnatów, każdy płaci pełny koszt i każdy dostaje swój skutek dla Estymy.

Weto jest bronią nie tylko przeciw królowi, ale też w rywalizacji między magnatami: zerwany sejm unieważnia oferty przyjęte przez innych magnatów. To zamierzone, bo tworzy napięcie przy każdym przyjęciu oferty.

## Rokosz i zamach

Oba starcia rozstrzyga się tak samo. Strona atakująca to rokoszanin albo król w zamachu. Rokosz i zamach ogłasza się po rozliczeniu ofert (krok 7), przed zaciągiem. Strony walczą tym, co już mają na stole, i szybkim zaciągiem, więc kto chce uderzyć, musi zbroić się jawnie sejm wcześniej. Najpierw magnaci decydują o rokoszu, potem król o zamachu.

1. Każda strona odkrywa zaangażowane zasoby i liczy swoją siłę.
2. Atakujący liczy różnicę: swoja siła minus siła obrońców.
3. Każda strona rzuca 1k6. Do różnicy dodaje się wynik atakującego i odejmuje wynik obrońcy (to samo co 2k6 − 7).

| Wynik | Skutek |
| --- | --- |
| więcej niż 0 | wygrywa atakujący |
| 0 lub mniej | wygrywa obrońca |

**Siła w starciu** to suma:

- chorągwie jawne (na stole),
- chorągwie ukryte z odkrytych, zagranych kart korzyści (w rokoszu inicjatorzy mogą też zaangażować karty obcych dworów prosto z ręki); obcy dwór utrzymuje chorągwie, które oferuje,
- siła ze zdolności nadań i ustaw,
- 1 za każde pełne 5 żetonów posłów; rokoszanie w rokoszu liczą 1 za każde pełne 3 swoich posłów, a do tego razem 1 za każde pełne 3 żetony w puli (pospolite ruszenie: drobna szlachta idzie za rokoszem; przy wyłanianiu zwycięzcy ta siła liczy się każdemu inicjatorowi, a przyłączonym nie),
- szybki zaciąg: dukaty ze skarbca i z kart korzyści wydane w tajemnicy tuż przed odkryciem (3 dukaty = 1 siła),
- u króla dodatkowo: bonus z toru absolutyzmu (pole toru ÷ 3, w dół).

Po starciu każda strona traci połowę zaangażowanych chorągwi jawnych (w górę).

**Rokosz** (magnat przeciw królowi)

1. Każdy magnat zagrywa zakrytą kartę głosowania: „za” oznacza ogłoszenie rokoszu, „przeciw” jego brak; wszyscy odkrywają naraz. Kto zagrał „za”, jest inicjatorem. Jeśli jest ich kilku, są współinicjatorami i każdy ponosi pełne ryzyko inicjatora (rokosz Zebrzydowskiego miał kilku przywódców). Decyzja zapada po rozliczeniu ofert (krok 7), przed zaciągiem, po 4. albo po 5. sejmie (wcześniej król jest najsłabszy, a gra nie powinna kończyć się w połowie). Jest możliwy **raz na grę** dla całego stołu.
2. Pozostali magnaci w tajemnicy wybierają: przyłączają się do rokoszu, bronią króla albo pozostają neutralni. Króla mogą bronić tylko stronnicy dworu, czyli magnaci, którzy mają przed sobą co najmniej jedno nadanie królewskie. Każdy obrońca traci 1 Estymy, bo staje po stronie dworu przeciw szlacheckiemu prawu oporu.
3. Przyłączeni automatycznie angażują swoje chorągwie jawne i posłów: kto się przyłącza, naprawdę idzie w pole. Każdy uczestnik w tajemnicy decyduje, ile jeszcze angażuje (chorągwie, zagrane karty korzyści, szybki zaciąg). Tylko inicjatorzy mogą dodatkowo zaangażować karty obcych dworów prosto z ręki, bez wcześniejszego zagrywania: obce wsparcie może pozostać ukryte aż do wybuchu rokoszu (jak przy Targowicy w 1792 roku). Rokoszanie atakują razem; stroną broniącą są król i wszyscy obrońcy.
4. Wygrana: król obalony, **wygrywa rokoszanin z największą zaangażowaną siłą**. Do tego porównania każdy inicjator dolicza siłę z puli: szlachta idzie za tym, kto wezwał do rokoszu. Remis rozstrzyga wyższa Estyma (z fundacjami, liczona jak na koniec gry); przy równej Estymie remisujący dzielą pierwsze miejsce. Za nim są pozostali rokoszanie i neutralni razem, według Estymy, potem obrońcy króla według Estymy, a obalony król jest ostatni. Przyłączenie się nie daje premii: opłaca się tylko wtedy, gdy komuś zależy na zwycięstwie rokoszu. Historycznie neutralni zgłaszali akces do zwycięzców (jak przy Targowicy), a najwięcej tracili czynni stronnicy przegranego dworu.
5. Przegrana: **inicjator odpada z gry**. Przy kilku współinicjatorach odpadają wszyscy i dzielą jedno miejsce. Jeśli odpadną wszyscy magnaci, gra kończy się od razu i wygrywa król. Posłowie inicjatora wracają do puli, chorągwie zostają rozwiązane, dukaty i karty przepadają. Przyłączeni rokoszanie dostają amnestię i zostają w grze, ale tracą wszystko, co zaangażowali (karty korzyści razem z dodatnią Estymą, wydane dukaty, połowę zaangażowanych chorągwi jawnych), i dostają −2 Estymy. Historycznie konsekwencje ponosił przywódca rokoszu, a jego stronnicy zwykle dostawali przebaczenie.
6. Zaangażowane karty korzyści odkrywa się. Po starciu wracają do właścicieli razem z niewydaną rezerwą dukatów; przepadają tylko dukaty wydane na szybki zaciąg. Karty obrońców wracają zakryte; karty przyłączonych rokoszan po przegranej przepadają. Karta obcego dworu zaangażowana przez inicjatora prosto z ręki liczy się odtąd jak zagrana, razem ze swoją Estymą, także ujemną: obce wsparcie daje władzę, ale kosztuje reputację (Targowica).

**Zamach** (król przeciw magnatom)

1. Król może go ogłosić po rozliczeniu ofert (krok 7), przed zaciągiem, najwcześniej w 3. sejmie, raz na grę.
2. Wszyscy magnaci bronią się automatycznie swoimi chorągwiami jawnymi i posłami. W tajemnicy każdy decyduje tylko, ile kart korzyści i dukatów angażuje. Zaangażowane karty korzyści i dukaty przepadają, razem z dodatnią Estymą z kart i fundacjami z dukatów. Ujemna Estyma zaangażowanej karty zostaje: obcy dwór pamięta, komu pomagał.
3. Król atakuje; stroną broniącą są wszyscy magnaci.
4. Wygrana króla: absolutyzm, **król wygrywa grę**.
5. Przegrana króla: **gra się kończy i wygrywa magnat z najwyższą Estymą** (z fundacjami). Magnat, który poświęcił w obronie najwięcej, dolicza +3 Estymy (obrońca wolności). Poświęcenie to utracona Estyma: dodatnia Estyma zaangażowanych kart plus fundacje z zaangażowanych dukatów, także z rezerw kart (4 dukaty = 1). Chorągwie jawne i posłowie nic nie kosztują, więc się nie liczą. Przy remisie premię dostaje każdy z remisujących.

## Koniec gry i zwycięstwo

Gra kończy się udanym rokoszem, każdym zamachem albo po 6. sejmie. Sprawdza się po kolei:

| Kolejność | Sytuacja | Kto wygrywa | Jak się liczy |
| --- | --- | --- | --- |
| 1 | Zamach | król, jeśli wygra; jeśli przegra, magnat z najwyższą Estymą (z fundacjami; główny obrońca +3) | natychmiast |
| 2 | Udany rokosz | rokoszanin z największą zaangażowaną siłą (inicjatorzy doliczają siłę z puli; remis: Estyma) | natychmiast |
| 3 | Po 6. sejmie → złota wolność | król albo magnat | pozycja króla na torze absolutyzmu porównana z najwyższą Estymą magnata |

**Punkty króla:** to pozycja na torze absolutyzmu. Znacznik idzie naprzód o punkty każdej przyjętej ustawy, a w grze czteroosobowej także o 1 pole za każdy sejm, na którym przeszła co najmniej jedna ustawa (w rozliczeniu). W grze pięcioosobowej tej premii nie ma: przy większej liczbie rodów sukces sejmu przypisuje się koalicji magnatów, która go poparła. Sejm, który nic nie uchwalił, nie wzmacnia władzy króla.

**Estyma magnata:** odkryte znaczniki Estymy. Zagrane karty korzyści mają wpływ na Estymę (obce dwory zwykle ujemny, szlachta dodatni). Na koniec gry każdy magnat zamienia niewydane dukaty (ze skarbca i z rezerwy zagranych kart korzyści) na Estymę przez fundacje: 4 dukaty = 1 Estymy. Remis między magnatami wygrywa ten, kto ma przed sobą mniej nadań królewskich (mniej związany z dworem); jeśli i to nie rozstrzyga, magnaci dzielą miejsce. Przy remisie króla z magnatem wyżej jest magnat (obrońca wolności).

Inicjator przegranego rokoszu odpada z gry i nie bierze udziału w podliczeniu.

**Miejsca:** po zakończeniu gry gracze są układani według wyniku: tor króla i Estyma magnatów (z fundacjami) na jednej skali. Król, który przegrał zamach, zajmuje ostatnie miejsce. Inicjatorzy przegranego rokoszu zajmują wspólnie jedno miejsce za wszystkimi pozostałymi graczami (poza takim królem). Po wygranym rokoszu pierwszy jest zwycięski rokoszanin, za nim pozostali rokoszanie i neutralni według Estymy, potem obrońcy króla według Estymy, a obalony król jest ostatni.

## Pytania otwarte (nie implementować)



- [ ] Czy obcy dwór może wspierać króla (np. jako efekt poselstwa)?
- [ ] Czy chorągwie z urzędów wojskowych częściowo zostają przy królu w rokoszu?

## Ustawy króla

16 ustaw w trzech epokach, ułożonych chronologicznie. Każda daje królowi punkty, a wiele zmienia zasoby lub zasady do końca gry.

### Jak ustawy trafiają na obrady

Ustawy bieżącej epoki leżą odkryte obok planszy; wszyscy je widzą.

1. W kroku „Porządek obrad” król wybiera 2 dowolne nierozpatrzone ustawy bieżącej epoki (propozycje od tronu) i ustala kolejność głosowania.
2. Odrzucona lub zerwana ustawa wraca między nierozpatrzone. W drugim sejmie epoki król może zaproponować ponownie najwyżej jedną taką ustawę; druga ustawa w porządku obrad musi być nowa, chyba że nowych już nie ma. Upór dworu przy jednej sztandarowej reformie był regułą (aukcję wojska zgłaszano przez dziesięciolecia), ale resztę obrad wypełniały nowe sprawy.
3. Na koniec epoki nierozpatrzone ustawy odpadają z gry.

**Typy:** W — wojskowa (dotyczy zdolności Potockich), S — skarbowa, U — ustrojowa.

**Kolumny w tabelach:** opór = głosy „przeciw” od puli szlachty; pkt = o tyle pól przesuwa się znacznik króla na torze absolutyzmu (każda przyjęta ustawa daje też 1 kartę nadań). Dyrektywa obowiązuje do końca gry.

### Epoka I: Wiek wet (1652–1763)

Król walczy o armię i pieniądze, ale szlachta jest nieufna i opór wysoki.

| Nr | Ustawa | Typ | Opór | Pkt | Skutek natychmiastowy | Dyrektywa |
| --- | --- | --- | --- | --- | --- | --- |
| I.1 | Elekcja vivente rege | U | 15 | 4 | każdy magnat, który głosował „przeciw”, bierze 1 znacznik Estymy | król ma +3 siły w zamachu i w obronie przed rokoszem |
| I.2 | Wojska saskie w Koronie | W | 10 | 2 | król bierze 4 chorągwie z banku | zaciąg króla: 1 dukat = 1 chorągiew |
| I.3 | Stały komput wojska | W | 6 | 2 | każdy magnat płaci 2 dukaty do skarbu króla | król dostaje 2 dukaty na początku każdego sejmu, ale zaciągiem za dukaty może dojść najwyżej do 12 chorągwi; chorągwie ze stronnictwa dworskiego i z ustaw nie podlegają limitowi |
| I.4 | Aukcja wojska | W | 9 | 3 | król bierze 3 chorągwie z banku | znosi limit chorągwi króla |
| I.5 | Pogłówne generalne | S | 7 | 2 | każdy magnat płaci do skarbu króla 1 dukat za każde pełne 10 posłów | brak (podatek jednorazowy) |

**Tło historyczne:**

1. **Elekcja vivente rege** — dwór Jana Kazimierza i Ludwiki Marii dążył do wyboru następcy za życia króla. Opór szlachty doprowadził do rokoszu Lubomirskiego (1665–1666).
2. **Wojska saskie** — August II trzymał w Rzeczypospolitej wojska saskie; szlachta odpowiedziała konfederacją tarnogrodzką (1715).
3. **Stały komput** — sejm niemy (1717) ustalił stałą liczebność armii i podatki na jej utrzymanie, ale ograniczył ją do 24 tys.
4. **Aukcja wojska** — powiększenia armii domagano się na wielu sejmach saskich; sprawa upadała m.in. przez zerwanie sejmu grodzieńskiego (1744).
5. **Pogłówne generalne** — podatek od głowy uchwalany doraźnie na potrzeby wojska w XVII i XVIII wieku.

### Epoka II: Reformy Familii (1764–1780)

Król buduje instytucje: skarb, szkoły, organ wykonawczy. Opór jest niższy, ale reformy uderzają w urzędy magnatów.

| Nr | Ustawa | Typ | Opór | Pkt | Skutek natychmiastowy | Dyrektywa |
| --- | --- | --- | --- | --- | --- | --- |
| II.1 | Komisje Skarbu i Wojska | U | 9 | 3 | każdy magnat z tytułem wojskowym oddaje królowi 1 chorągiew | zdolności tytułów wojskowych (buław) przestają działać |
| II.2 | Cło generalne | S | 8 | 2 | brak | na początku każdego sejmu każdy magnat płaci 1 dukat do skarbu króla |
| II.3 | Szkoła Rycerska | W | 3 | 2 | brak | król ma +2 siły w zamachu i w obronie przed rokoszem (wyszkoleni oficerowie) |
| II.4 | Reforma monetarna | S | 4 | 2 | król bierze 4 dukaty z banku | brak |
| II.5 | Komisja Edukacji Narodowej | U | 6 | 2 | brak | opór wszystkich kolejnych ustaw −2 |
| II.6 | Rada Nieustająca | U | 7 | 3 | brak | król dobiera 1 dodatkową kartę nadań na każdy sejm |

**Tło historyczne:**

1. **Komisje Skarbu i Wojska** — sejm konwokacyjny (1764) powołał kolegialne komisje decydujące większością głosów, odbierając część władzy podskarbim i hetmanom.
2. **Cło generalne** — wprowadzone w 1764 roku, płacone przez wszystkie stany, także szlachtę.
3. **Szkoła Rycerska** — założona przez Stanisława Augusta (1765) do kształcenia oficerów i urzędników.
4. **Reforma monetarna** — nowa stopa menniczna (1766) uporządkowała pieniądz i przyniosła dochód mennicy.
5. **Komisja Edukacji Narodowej** — powołana w 1773 roku, finansowana z majątku pojezuickiego; długofalowo zmieniała wychowanie szlachty.
6. **Rada Nieustająca** — stały organ wykonawczy przy królu (1775), powołany pod gwarancją Rosji.

### Epoka III: Sejm Wielki (1788–1791)

Stawka jest najwyższa: ustawy mogą znieść weto i uczynić tron dziedzicznym.

| Nr | Ustawa | Typ | Opór | Pkt | Skutek natychmiastowy | Dyrektywa |
| --- | --- | --- | --- | --- | --- | --- |
| III.1 | Aukcja wojska do 100 tysięcy | W | 8 | 4 | król bierze 5 chorągwi z banku | brak |
| III.2 | Ofiara dziesiątego grosza | S | 10 | 3 | każdy magnat płaci do skarbu króla 1 dukat za każde pełne 5 posłów | brak |
| III.3 | Prawo o sejmikach | U | 9 | 3 | każdy magnat oddaje do puli 1/4 swoich posłów (w dół) | brak |
| III.5 | Zniesienie liberum veto | U | 14 | 5 | brak | weto znika: sejmu nie można już zerwać |
| III.6 | Dziedziczność tronu | U | 16 | 5 | brak | król ma +4 siły w zamachu i w obronie przed rokoszem |

**Dziedziczność tronu** można wybrać od początku epoki, ale bez wcześniejszych reform jest bardzo trudna: tanieje po przyjęciu I.1 i po przyjęciu III.5 (łańcuchy ustaw niżej).

**Tło historyczne:**

1. **Aukcja wojska** — Sejm Wielki uchwalił w 1788 roku powiększenie armii do 100 tys.
2. **Ofiara dziesiątego grosza** — podatek z 1789 roku od dochodów szlachty i duchowieństwa na wojsko.
3. **Prawo o sejmikach** — ustawa z marca 1791 roku odebrała głos szlachcie nieposesjonatom, czyli zależnej od magnatów klienteli.
4. **Zniesienie liberum veto** — Ustawa Rządowa z 3 maja 1791 roku.
5. **Dziedziczność tronu** — ta sama Ustawa Rządowa wprowadziła tron dziedziczny. W grze to cel dynastyczny króla, choć historycznie tron miał przejść na dynastię saską.

### Łańcuchy ustaw i balans

Wcześniejsze reformy ułatwiają późniejsze, więc magnaci mogą przerwać łańcuch, blokując jego początek.

| Ustawa | Łatwiejsza po przyjęciu | Zmiana oporu |
| --- | --- | --- |
| I.4 Aukcja wojska | I.3 Stały komput | −3 |
| III.1 Aukcja do 100 tysięcy | II.1 Komisje Skarbu i Wojska | −3 |
| III.2 Ofiara dziesiątego grosza | II.2 Cło generalne | −3 |
| III.5 Zniesienie liberum veto | III.3 Prawo o sejmikach | −4 |
| III.6 Dziedziczność tronu | I.1 Elekcja vivente rege lub III.5 Zniesienie liberum veto | −4 za każdą z nich |

**Uwagi do testów:**

- Na obrady trafia 12 z 16 ustaw, więc król nie zbierze wszystkich punktów. Typowy wynik przy 5–6 przyjętych ustawach to 12–16 punktów, a w grze czteroosobowej dodatkowo 1 za każdy sejm, na którym coś uchwalono.
- Komisja Edukacji Narodowej (−2 oporu na stałe) i Rada Nieustająca (dodatkowa karta nadań) są tanie, a działają długo. Mogą być zbyt mocne.
- Komisje Skarbu i Wojska uderzają głównie w magnata z buławą, więc dają królowi sposób na ukaranie sojusznika, który go zdradził.
- Prawo o sejmikach przenosi posłów magnatów do puli. Pula ma wtedy więcej żetonów, ale głosuje najwyżej wartością oporu, więc to osłabia magnatów, a nie wzmacnia szlachty.
- Brakuje ustaw, które wnoszą magnaci (np. gwarancja praw kardynalnych). Można je dodać później jako osobną talię.

## Nadania i czeki króla

Oferta króla to zawsze dwie zakryte karty: nadanie (albo „brak nadania”) i czek 0–10. **Posłów z nadania magnat bierze z puli**, nie od króla: starostwo czy urząd dawały wpływ na sejmik i klientelę drobnej szlachty (sąd grodzki, poddzierżawy, posady). Jeśli w puli jest za mało żetonów, magnat dostaje tylu, ilu jest. Chorągwie z nadania król oddaje ze swoich zasobów. Dochód z nadania magnat bierze z banku na początku każdego sejmu. Czek król wypłaca żetonami dukatów po sejmie.

### Przykładowe nadania

| Nadanie | Posłowie (z puli) | Chorągwie | Zdolność |
| --- | --- | --- | --- |
| Dzierżawa królewszczyzny |  |  | +1 dukat z banku na początku każdego sejmu |
| Starostwo grodowe | +2 |  | +1 dukat z banku na początku każdego sejmu |
| Województwo | +3 |  | +1 Estymy (godność senatorska) |
| Buława polna |  | +2 | +3 głosy przy ustawach wojskowych |
| Buława wielka | +1 | +3 | +2 siły w starciu |
| Pieczęć kanclerska | +2 |  | rozstrzyga remis w głosowaniu |
| Laska marszałkowska | +1 |  | raz na sejm, po porządku obrad, zdejmuje jedną ustawę z obrad: wraca ona między nierozpatrzone ustawy epoki, a w drugim sejmie epoki odpada z gry |
| Podskarbiostwo | +1 |  | na początku każdego sejmu bierze 1 dukat ze skarbu króla |
| Order Orła Białego | +1 |  | +2 Estymy |
| Protekcja królewska |  |  | raz w grze anuluje koszt weta |
| Kasztelania | +1 |  | +1 Estymy (godność senatorska) |
| Chorągiew pancerna |  | +2 | bez zdolności |

**Skład talii (30 kart):** dzierżawa 5, starostwo 4, województwo 3, kasztelania 4, chorągiew pancerna 2, buława polna 2, buława wielka 1, pieczęć kanclerska 2, laska marszałkowska 2, podskarbiostwo 1, Order Orła Białego 2, protekcja królewska 2.

### Czeki

- Król ma komplet czeków 0–10 i używa ich wielokrotnie; czek wraca do niego po realizacji.
- Czek 0 razem z „brak nadania” to oferta pusta, która wygląda jak każda inna.
- Czek bez pokrycia: król oddaje cały skarb, magnat dostaje brakującą kwotę jako Estymę (4 dukaty = 1, w górę), a król traci wszystkie pola toru zdobyte w tym sejmie i 3 kolejne.

### Uwagi do balansu

- Podskarbiostwo kosztuje króla co sejm, więc jest droższe, niż wygląda.
- Ustawa II.1 (Komisje Skarbu i Wojska) wyłącza zdolności buław.
- Posłowie z nadań pochodzą z puli: król nie traci własnych głosów, ale maleje maksymalny opór szlachty, a magnat dostaje głosy, którymi może handlować. Gdy pula się wyczerpie, nadania przestają dawać posłów.
- Order daje +2 Estymy, więc przyjęcie go poprawia wynik magnata; może być za mocny.

## Poselstwa

Na początku każdego sejmu odkrywa się jedną kartę poselstwa; jej efekt obowiązuje tylko w tym sejmie. Talia ma 8 kart, więc w grze pojawia się 6 z nich.

| Poselstwo | Efekt w tym sejmie |
| --- | --- |
| Rosyjskie | opór wszystkich ustaw +3 |
| Pruskie | zaciąg dla wszystkich: 3 dukaty = 2 chorągwie |
| Austriackie | koszt weta −2 |
| Francuskie | król dobiera 1 dodatkowe nadanie |
| Wojna na granicy | opór ustaw wojskowych −3; jeśli na obradach jest ustawa wojskowa, sejmu nie można zerwać |
| Morowe powietrze | każdy gracz płaci 2 dukaty albo rozpuszcza 1 chorągiew |
| Burzliwe sejmiki | opór wszystkich ustaw +2; koszt weta −1 |
| Traktat pokojowy | zaciąg niedozwolony |

W dotychczasowych symulacjach poselstwa wpływały na opór i zaciąg, ale żadne nie przesądziło o wyniku.

## Karty korzyści

36 kart: 12 wzorów po 3 egzemplarze. Estyma i dukaty liczone przy końcowym podliczeniu; dukaty to rezerwa na karcie (fundacje, szybki zaciąg). Chorągwie są ukryte i nie płaci się za nie żołdu.

| Kod | Grupa | Chorągwie | Estyma | Dukaty | Warunek |
| --- | --- | --- | --- | --- | --- |
| O1 | Obcy dwór | 4 | -2 | 0 | Inicjator rokoszu może zaangażować kartę prosto z ręki (liczy się wtedy jak zagrana). |
| O2 | Obcy dwór | 3 | -1 | 0 | Inicjator rokoszu może zaangażować kartę prosto z ręki (liczy się wtedy jak zagrana). |
| O3 | Obcy dwór | 2 | -2 | 4 | Inicjator rokoszu może zaangażować kartę prosto z ręki (liczy się wtedy jak zagrana). |
| O4 | Obcy dwór | 0 | -1 | 6 | Inicjator rokoszu może zaangażować kartę prosto z ręki (liczy się wtedy jak zagrana). |
| O5 | Obcy dwór | 5 | -3 | 0 | Chorągwie działają tylko w rokoszu. Inicjator rokoszu może zaangażować kartę prosto z ręki (liczy się wtedy jak zagrana). |
| S1 | Szlachta | 0 | 2 | 0 |  |
| S2 | Szlachta | 1 | 1 | 0 |  |
| S3 | Szlachta | 2 | 1 | 0 | Chorągwie działają tylko w obronie przed zamachem. |
| S4 | Szlachta | 0 | 1 | 2 |  |
| S5 | Szlachta | 3 | 0 | 0 | Chorągwie działają tylko w obronie przed zamachem. |
| M1 | Mieszana | 1 | 0 | 3 |  |
| M2 | Mieszana | 2 | -1 | 2 |  |
