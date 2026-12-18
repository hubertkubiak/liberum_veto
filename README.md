<div align="center">

# 👑 Liberum veto

**Przeglądarkowa symulacja gry planszowej o sejmie Rzeczypospolitej Obojga Narodów**

Zagraj królem, który przepycha reformy, albo magnatem, który broni złotej wolności i własnych interesów.<br>
Pozostałe miejsca przy stole zajmują boty.

[![Zagraj online](https://img.shields.io/badge/▶_Zagraj_online-8b1a2b?style=for-the-badge)](https://hubertkubiak.github.io/liberum_veto/)

[![Deploy](https://github.com/hubertkubiak/liberum_veto/actions/workflows/deploy.yml/badge.svg)](https://github.com/hubertkubiak/liberum_veto/actions/workflows/deploy.yml)
![Zasady](https://img.shields.io/badge/zasady-v0.4.4-d4a52a)

![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript_7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest_5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![SVG](https://img.shields.io/badge/SVG-FFB13B?style=for-the-badge&logo=svg&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?style=for-the-badge&logo=githubpages&logoColor=white)

![Ekran startowy z wyborem roli](docs/img/start.jpg)

</div>

## O grze

Jeden gracz jest królem, trzech albo czterech pozostałych to magnaci. Gra trwa 6 sejmów w 3 epokach, od wieku wet po Sejm Wielki.

| | 👑 Król | ⚜️ Magnat |
|---|---|---|
| **Cel** | zajść na torze absolutyzmu wyżej niż Estyma najlepszego magnata | mieć najwyższą Estymę, wyższą niż tor króla |
| **Narzędzia** | ustawy, nadania, czeki | głosy, karty korzyści, weto |
| **Droga na skróty** | zamach stanu | rokosz |

W każdym sejmie król wykłada dwie ustawy i kładzie przed każdym magnatem zakrytą ofertę. Magnaci negocjują, głosują nad ustawami po kolei,
a gdy znają już wynik, każdy z nich może powiedzieć *Nie pozwalam!* i zerwać cały sejm.

![Wynik głosowań przed decyzją o wecie](docs/img/glosowanie.jpg)

## Co jest w środku

- 🎭 **5 ról do wyboru:** król i 4 rody, każdy z własną zdolnością, oraz tryb pokazowy, w którym grają same boty.
- 🤖 **Boty, które nie oszukują:** blefują i liczą głosy, ale widzą tylko jawne informacje. Pilnuje tego test.
- 💡 **Pomoc dla nowych graczy:** odprawa na start, pasek celu, rady przy każdej decyzji, dymki i pełne zasady w grze.
- 🎨 **Własne ilustracje:** herby, karty i ikony narysowane jako SVG w kodzie.
- 🎲 **Powtarzalne partie:** ziarno w adresie odtwarza tę samą rozgrywkę.

## Uruchomienie

Potrzebujesz [Node.js](https://nodejs.org/) 22 lub nowszego.

```bash
git clone https://github.com/hubertkubiak/liberum_veto.git
cd liberum_veto
npm install
npm run dev        # http://localhost:5173
```

| Polecenie | Co robi |
|---|---|
| `npm run dev` | serwer deweloperski |
| `npm test` | testy zasad i 200 pełnych gier botów |
| `npm run build` | sprawdzenie typów i statyczna wersja w `dist/` |
| `npm run preview` | podgląd zbudowanej wersji |
| `npm run instrukcja` | generuje PDF z instrukcją (wymaga Chrome albo Edge) |

> **Windows:** uruchamiaj `npm test` z PowerShella w ścieżce zaczynającej się od wielkiego `C:\`. Vitest gubi się, gdy katalog roboczy ma małą
> literę dysku (`c:\`).

Raport balansu botów: `npx vitest run tests/engine.test.ts --silent=false`.

## Jak pokazać grę innym

1. Wybierz **Tryb pokazowy** i włącz **Auto**: gra toczy się sama.
2. Zaznacz **Odsłoń tajemnice**, żeby zobaczyć ręce, oferty i Estymę wszystkich graczy.
3. Dodaj do adresu `?seed=2`, żeby pierwsza partia za każdym razem przebiegała tak samo.

## Budowa

Aplikacja działa w całości w przeglądarce, bez backendu. Silnik nie zależy od interfejsu.

```
src/
├── engine/   zasady: talie, maszyna stanów, głosowanie, starcia, wynik
├── ai/       boty króla i magnatów
├── art/      ilustracje SVG: herby, karty, ikony
└── ui/       komponenty React
tests/        testy zasad i symulacje
docs/         zasady gry i dane kart
instrukcja/   źródło instrukcji PDF; karty bierze z danych gry
```

Każdy push na `main` buduje stronę i publikuje ją na GitHub Pages.

## Dokumentacja

- 📕 [Instrukcja do druku (PDF)](Liberum%20veto%20%E2%80%93%20instrukcja.pdf): 11 stron z przykładami i listą wszystkich kart
- 📜 [Zasady gry](docs/ZASADY.md) w wersji 0.4.4, źródło prawdy dla aplikacji
- 🃏 [Dane wszystkich kart](docs/komponenty.json)
- 🛠️ [Specyfikacja aplikacji](SPEC.md): uproszczenia, boty, balans i otwarte problemy w zasadach
