import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/alegreya/400.css';
import '@fontsource/alegreya/700.css';
import '@fontsource/alegreya/800.css';
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import '../src/styles.css';
import './style.css';
import { HeroArt } from '../src/art/cardArt';
import { Coat } from '../src/art/heraldry';
import { BannerIcon, CrownIcon, DeputyIcon, DucatIcon, EsteemIcon, HandIcon, ScrollIcon, SwordsIcon, TaxIcon, VetoIcon } from '../src/art/icons';
import { BENEFITS, ENVOYS, FACTION_NAMES, GRANTS, HOUSE_ORDER, HOUSES, LAWS } from '../src/engine/data';
import { attackChance } from '../src/engine/rules';
import type { BenefitCard } from '../src/engine/types';
import { BenefitCardView, CardBack, CheckView, EnvoyCardView, GrantCardView, LawCardView } from '../src/ui/Cards';

// Printable rulebook. Card tables come from the game data, so they always match the app.

const law = (code: string) => LAWS.find((l) => l.code === code)!;
const envoy = (name: string) => ENVOYS.find((e) => e.name === name)!;
const grant = (name: string) => GRANTS.find((g) => g.name === name)!;
const benefit = (code: string) => BENEFITS.find((b) => b.code === code)!;
const minus = (n: number) => String(n).replace('-', '−');

const CHAPTERS = [
  'Najpierw pojęcia',
  'Jak się wygrywa',
  'Przygotowanie',
  'Przebieg gry',
  'Sejm krok po kroku',
  'Rokosz i zamach',
  'Koniec epoki',
  'Liczenie wyników',
  'Przykładowy sejm',
  'Wszystkie karty',
];

function Chapter({ n, children }: { n: number; children?: ReactNode }) {
  return (
    <>
      <h2 id={`r${n}`}>
        {n}. {CHAPTERS[n - 1]}
      </h2>
      {children}
    </>
  );
}

function Term({ icon, name, tag, secret, children }: { icon: ReactNode; name: string; tag: string; secret?: boolean; children: ReactNode }) {
  return (
    <div className="box term">
      <span>{icon}</span>
      <div>
        <h4>
          {name} <span className={`tag ${secret ? 'secret' : ''}`}>{tag}</span>
        </h4>
        <p>{children}</p>
      </div>
    </div>
  );
}

function Step({ n, title, who, children }: { n: number; title: string; who: string; children: ReactNode }) {
  return (
    <section className="rb-step">
      <div className="no">{n}</div>
      <div>
        <h3>
          {title} <span className="tag who">{who}</span>
        </h3>
        {children}
      </div>
    </section>
  );
}

/** Seating and components on the table. */
function TableFigure() {
  const seat = (x: number, y: number, color: string, label: string) => (
    <g transform={`translate(${x} ${y})`}>
      <rect width="112" height="58" rx="6" fill="#fdfaf2" stroke={color} strokeWidth="2" />
      <text x="8" y="16" fontSize="11" fontWeight="700" fill={color}>
        {label}
      </text>
      <text x="8" y="29" fontSize="8.5" fill="#5e504a">
        jawnie: nadania, chorągwie
      </text>
      <rect x="8" y="35" width="96" height="16" rx="3" fill="#eadcbc" />
      <text x="56" y="46" fontSize="8.5" fill="#5e504a" textAnchor="middle">
        zasłonka: dukaty, Estyma
      </text>
    </g>
  );
  const pile = (x: number, color: string, top: string, bottom: string) => (
    <g transform={`translate(${x} 122)`}>
      <rect x="3" y="3" width="30" height="42" rx="3" fill={color} opacity="0.5" />
      <rect width="30" height="42" rx="3" fill={color} stroke="#fff" strokeWidth="1" />
      <text x="16" y="59" fontSize="8.5" textAnchor="middle" fill="#2b2320">
        {top}
      </text>
      <text x="16" y="69" fontSize="8.5" textAnchor="middle" fill="#5e504a">
        {bottom}
      </text>
    </g>
  );
  return (
    <svg className="figure" viewBox="0 0 640 262" width="100%">
      <rect width="640" height="262" rx="10" fill="#f3ead4" />
      {seat(264, 8, HOUSES.potocki.color, 'Magnat')}
      {seat(8, 102, HOUSES.radziwill.color, 'Magnat')}
      {seat(520, 102, HOUSES.czartoryski.color, 'Magnat')}
      <rect x="130" y="74" width="380" height="126" rx="8" fill="#fff" stroke="#8b1a2b" strokeWidth="2" />
      <text x="320" y="89" fontSize="11" fontWeight="700" fill="#8b1a2b" textAnchor="middle">
        Plansza sejmu
      </text>
      {Array.from({ length: 31 }, (_, i) => (
        <rect key={i} x={142 + i * 11.6} y="95" width="10" height="12" rx="2" fill={i && i % 5 === 0 ? '#d4a52a' : '#f3ead4'} stroke="#c8b896" strokeWidth="0.6" />
      ))}
      <circle cx="147" cy="101" r="3.6" fill="#8b1a2b" />
      <text x="142" y="117" fontSize="8.5" fill="#5e504a">
        Tor absolutyzmu, złote pola co 5
      </text>
      {pile(146, '#8b1a2b', 'Ustawy', 'odkryte, 3 epoki')}
      {pile(204, '#8b1a2b', 'Ustawa 1', 'na obradach')}
      {pile(262, '#8b1a2b', 'Ustawa 2', 'na obradach')}
      {pile(320, '#5a6472', 'Poselstwo', 'ten sejm')}
      {pile(378, '#b07d12', 'Nadania', '30 kart')}
      <g transform="translate(466 147)">
        <circle r="26" fill="#dbe8f3" stroke="#1f6aa5" strokeWidth="1.5" />
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={Math.cos(i * 2.4) * (4 + i * 1.4)} cy={Math.sin(i * 2.4) * (4 + i * 1.4)} r="2.8" fill="#1f6aa5" />
        ))}
        <text y="36" fontSize="8.5" textAnchor="middle" fill="#2b2320">
          Pula: 25 posłów
        </text>
      </g>
      <g transform="translate(190 206)">
        <rect width="260" height="50" rx="6" fill="#fdfaf2" stroke="#b07d12" strokeWidth="2" />
        <text x="10" y="19" fontSize="11" fontWeight="700" fill="#7a520a">
          Król
        </text>
        <text x="10" y="34" fontSize="8.5" fill="#5e504a">
          ręka nadań · czeki 0–10 · 4 karty „brak nadania”
        </text>
        <text x="10" y="45" fontSize="8.5" fill="#5e504a">
          skarb · posłowie stronnictwa · chorągwie
        </text>
      </g>
      <text x="566" y="216" fontSize="8.5" textAnchor="middle" fill="#5e504a">
        Obok stołu: bank
      </text>
      <text x="566" y="227" fontSize="8.5" textAnchor="middle" fill="#5e504a">
        dukatów i chorągwi,
      </text>
      <text x="566" y="238" fontSize="8.5" textAnchor="middle" fill="#5e504a">
        talie korzyści i poselstw
      </text>
    </svg>
  );
}

/** Where deputies come from and go to. */
function DeputyFlow() {
  const node = (x: number, y: number, fill: string, stroke: string, a: string, b: string) => (
    <g>
      <circle cx={x} cy={y} r="40" fill={fill} stroke={stroke} strokeWidth="2" />
      <text x={x} y={y - 1} fontSize="13" fontWeight="700" textAnchor="middle" fill="#2b2320">
        {a}
      </text>
      <text x={x} y={y + 12} fontSize="9" textAnchor="middle" fill="#5e504a">
        {b}
      </text>
    </g>
  );
  const note = (x: number, y: number, lines: string[], anchor: 'start' | 'middle' | 'end' = 'start') =>
    lines.map((l, i) => (
      <text key={l} x={x} y={y + i * 11.5} fontSize="9.6" textAnchor={anchor} fill="#2b2320">
        {l}
      </text>
    ));
  const arrow = { fill: 'none', stroke: '#5e504a', strokeWidth: 1.8, markerEnd: 'url(#arr)' };
  return (
    <svg className="figure" viewBox="0 0 560 218" width="92%">
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="#5e504a" />
        </marker>
      </defs>
      {node(280, 46, '#dbe8f3', '#1f6aa5', 'Pula', 'drobna szlachta')}
      {node(90, 168, '#f6e6c0', '#b07d12', 'Król', 'stronnictwo')}
      {node(470, 168, '#ece6e0', '#5e504a', 'Magnaci', 'klientela')}
      <path d="M240 56C170 66 120 92 104 127" {...arrow} />
      <path d="M321 48C400 56 448 88 462 126" {...arrow} />
      <path d="M432 154C380 136 340 112 311 76" {...arrow} />
      <path d="M429 178L133 178" {...arrow} />
      {note(150, 46, ['każda upadła albo', 'zerwana ustawa: 1'], 'end')}
      {note(424, 56, ['nadania króla'])}
      {note(330, 136, ['weto: 3', 'inicjatorzy rokoszu: wszyscy', 'Prawo o sejmikach: 1/4'], 'end')}
      {note(281, 194, ['zablokowana ustawa: po 1 od każdego, kto był przeciw'], 'middle')}
    </svg>
  );
}

function DraftFigure() {
  const card = (x: number, y: number, c: string, dashed = false) => (
    <rect x={x} y={y} width="24" height="34" rx="3" fill={dashed ? '#fff' : c} stroke={dashed ? c : '#fff'} strokeWidth="1.4" strokeDasharray={dashed ? '3 2' : undefined} />
  );
  const [f, n, m] = ['#4b3a8c', '#1f6aa5', '#13807a'];
  const cell = (x: number, title: string, body: ReactNode, sub: string, sub2?: string) => (
    <g transform={`translate(${x} 0)`}>
      <text x="0" y="12" fontSize="10.5" fontWeight="700" fill="#2b2320">
        {title}
      </text>
      {body}
      <text x="0" y="69" fontSize="9" fill="#5e504a">
        {sub}
      </text>
      <text x="44" y="69" fontSize="9" fill="#5e504a">
        {sub2}
      </text>
    </g>
  );
  return (
    <svg className="figure" viewBox="0 0 560 74" width="100%">
      {cell(0, '1. Dobierz 3', <>{card(0, 20, f)}{card(28, 20, n)}{card(56, 20, m)}</>, 'w tajemnicy')}
      {cell(120, '2. Zatrzymaj 1, podaj 2', <>{card(0, 20, n)}{card(44, 20, f)}{card(72, 20, m)}</>, 'zostaje', 'w lewo, zakryte')}
      {cell(270, '3. Z otrzymanych 2 zatrzymaj 1', <>{card(0, 20, f)}{card(44, 20, n, true)}</>, 'zostaje', 'odrzuć zakrytą')}
      {cell(444, '4. Ręka na epokę', <>{card(0, 20, n)}{card(28, 20, f)}</>, '2 karty na 2 sejmy')}
    </svg>
  );
}

function Rulebook() {
  const patterns = [...new Map(BENEFITS.map((b) => [b.code, b])).values()];
  const grantTypes = [...new Map(GRANTS.map((g) => [g.name, g])).values()];
  const condition = (b: BenefitCard) =>
    [
      b.bannersOnly === 'rokosz' && 'chorągwie tylko u rokoszan',
      b.bannersOnly === 'zamachDefense' && 'chorągwie tylko w obronie przed zamachem',
      b.committableFromHandInRokosz && 'prosto z ręki inicjatora rokoszu',
    ]
      .filter(Boolean)
      .join('; ') || '—';

  return (
    <main className="doc">
      <header className="hero">
        <HeroArt />
        <div>
          <h1>Liberum veto</h1>
          <p>Jeden gracz jest królem i chce wzmocnić władzę. Pozostali to magnaci: razem bronią złotej wolności, ale każdy gra o własne zwycięstwo.</p>
          <p>4–5 osób · ok. 90–120 min · 6 sejmów w 3 epokach · zasady 0.4.4</p>
        </div>
      </header>
      <nav className="toc">
        {CHAPTERS.map((c, i) => (
          <a key={c} href={`#r${i + 1}`}>
            <b>{i + 1}</b> {c}
          </a>
        ))}
      </nav>
      <p className="lead">Mówić można wszystko, byle na głos przy całym stole. Tajne są tylko zakryte karty, dukaty magnatów i ich Estyma.</p>
      <TableFigure />

      <Chapter n={1} />
      <p className="lead">Wszystko w grze kręci się wokół kilku rzeczy. Gdy je znasz, reszta instrukcji czyta się po kolei.</p>
      <div className="grid2">
        <Term icon={<DeputyIcon />} name="Posłowie" tag="jawne">
          Głosy w sejmie. Na stole jest ich zawsze dokładnie 100: przechodzą tylko między królem, magnatami i pulą. Nie dają punktów.
        </Term>
        <Term icon={<ScrollIcon />} name="Pula szlachty i opór" tag="jawne">
          Posłowie, którzy nie należą do nikogo (na start 25). Pula głosuje przeciw każdej ustawie z siłą zwaną <b>oporem</b>, wydrukowaną na karcie.
          Opór nie może być większy niż liczba posłów w puli.
        </Term>
        <Term icon={<DucatIcon />} name="Dukaty" tag="u magnatów tajne" secret>
          Pieniądze na czeki, weto, wojsko i żołd. Na koniec gry niewydane dukaty magnata zamieniają się w Estymę (4 = 1).
        </Term>
        <Term icon={<BannerIcon />} name="Chorągwie" tag="jawne i ukryte">
          Wojsko, potrzebne tylko w rokoszu i zamachu. Jawne stoją na stole. Ukryte to wartości na kartach korzyści: utrzymuje je obcy dwór albo szlachta.
        </Term>
        <Term icon={<EsteemIcon />} name="Estyma" tag="tajna" secret>
          Poważanie u szlachty, czyli punkty magnatów. Dają ją karty szlachty, godności od króla, blokowanie ustaw i fundacje. Karty obcych dworów zwykle ją
          odbierają.
        </Term>
        <Term icon={<CrownIcon />} name="Tor absolutyzmu" tag="jawny">
          Wynik króla. Znacznik idzie naprzód za przyjęte ustawy. Wysoki tor daje też królowi więcej nadań i siłę w starciu.
        </Term>
        <Term icon={<HandIcon />} name="Karty korzyści" tag="tajne" secret>
          Prywatne wsparcie magnata: ukryte chorągwie, Estyma i rezerwa dukatów. Każdy ma 2 na epokę i w każdym sejmie jedną zagrywa albo odrzuca.
        </Term>
        <Term icon={<DucatIcon />} name="Oferta króla" tag="tajna" secret>
          Dwie zakryte karty: nadanie (albo „brak nadania”) i czek na dukaty. Magnat przyjmuje ją, gdy nie zagłosuje przeciw żadnej ustawie.
        </Term>
      </div>
      <div className="note">
        <b>Stronnik dworu</b> to magnat, który ma przed sobą co najmniej jedno nadanie od króla. Tylko stronnicy dworu mogą bronić króla w rokoszu.
      </div>

      <Chapter n={2} />
      <p>
        Król mierzy się nie z sumą magnatów, tylko z <b>najlepszym z nich</b>. Dlatego magnaci jednocześnie wspólnie blokują króla i ścigają się między sobą.
      </p>
      <table>
        <thead>
          <tr>
            <th>Zakończenie</th>
            <th>Kiedy</th>
            <th>Kto wygrywa</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <b>Złota wolność</b>
            </td>
            <td>po 6. sejmie</td>
            <td>Wyższy wynik: pole króla na torze albo najwyższa Estyma magnata. Remis wygrywa magnat.</td>
          </tr>
          <tr>
            <td>
              <b>Udany rokosz</b>
            </td>
            <td>sejmy 4 i 5</td>
            <td>Najsilniejszy rokoszanin. Król jest ostatni.</td>
          </tr>
          <tr>
            <td>
              <b>Udany zamach</b>
            </td>
            <td>od 3. sejmu</td>
            <td>Król.</td>
          </tr>
          <tr>
            <td>
              <b>Przegrany zamach</b>
            </td>
            <td>od 3. sejmu</td>
            <td>Magnat z najwyższą Estymą. Król jest ostatni.</td>
          </tr>
        </tbody>
      </table>
      <p>Przegrany rokosz nie kończy gry. Starcia opisuje rozdział 6, a kolejność miejsc rozdział 8.</p>

      <Chapter n={3} />
      <table>
        <thead>
          <tr>
            <th>Podział 100 posłów</th>
            <th className="num">Król</th>
            <th className="num">Każdy magnat</th>
            <th className="num">Pula</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>4 graczy (król i 3 rody)</td>
            <td className="num">15</td>
            <td className="num">20</td>
            <td className="num">25</td>
          </tr>
          <tr>
            <td>5 graczy (król i 4 rody)</td>
            <td className="num">15</td>
            <td className="num">15</td>
            <td className="num">25</td>
          </tr>
        </tbody>
      </table>
      <div className="grid3">
        <div className="box">
          <h4>Król</h4>
          <ul>
            <li>15 dukatów i 6 chorągwi</li>
            <li>czeki 0–10 i 4 karty „brak nadania”</li>
            <li>4 karty z potasowanej talii nadań</li>
            <li>znacznik na polu 0 toru</li>
          </ul>
        </div>
        <div className="box">
          <h4>Każdy magnat</h4>
          <ul>
            <li>karta rodu oraz jej dukaty i chorągwie</li>
            <li>3 zakryte znaczniki Estymy</li>
            <li>zasłonka</li>
            <li>karty: Za, Przeciw, Weto, Brak weta</li>
          </ul>
        </div>
        <div className="box">
          <h4>Środek stołu</h4>
          <ul>
            <li>
              ustawy w 3 zestawach epok; ustawy bieżącej epoki leżą <b>odkryte</b>
            </li>
            <li>potasowane talie korzyści i poselstw</li>
            <li>bank dukatów i chorągwi</li>
            <li>pula 25 posłów</li>
          </ul>
        </div>
      </div>
      <h3>Karty rodów</h3>
      <div className="grid4">
        {HOUSE_ORDER.map((h) => {
          const i = HOUSES[h];
          return (
            <div key={h} className="house" style={{ ['--house' as string]: i.color }}>
              <Coat role={h} size={40} />
              <h4>{i.name}</h4>
              <div className="rb-stats">
                <span>
                  <DucatIcon size={15} /> {i.ducats}
                </span>
                <span>
                  <BannerIcon size={15} color={i.color} /> {i.banners}
                </span>
              </div>
              <b>{i.ability}.</b> {i.abilityText}
            </div>
          );
        })}
      </div>

      <Chapter n={4} />
      <p>Gra trwa 6 sejmów w 3 epokach. Każdy sejm wygląda tak samo, ale ustawy z epoki na epokę są coraz ważniejsze.</p>
      <div className="flow">
        <div>
          <b>Epoka I: Wiek wet</b>sejmy 1 i 2, ustawy I.1–I.5
        </div>
        <i>→</i>
        <div style={{ ['--c' as string]: 'var(--gold)' }}>
          <b>Koniec epoki</b>żołd, karty z ręki przepadają
        </div>
        <i>→</i>
        <div>
          <b>Epoka II: Reformy Familii</b>sejmy 3 i 4, ustawy II.1–II.6
        </div>
        <i>→</i>
        <div style={{ ['--c' as string]: 'var(--gold)' }}>
          <b>Koniec epoki</b>żołd, karty z ręki przepadają
        </div>
        <i>→</i>
        <div>
          <b>Epoka III: Sejm Wielki</b>sejmy 5 i 6, 5 ustaw III
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th className="num">Krok</th>
            <th>Co się dzieje</th>
            <th>Kto</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['1', 'Dochód i poselstwo', 'król, magnaci z dochodem'],
            ['2', 'Porządek obrad: 2 ustawy bieżącej epoki', 'król'],
            ['3', 'Draft kart korzyści, tylko w 1. sejmie epoki', 'magnaci'],
            ['4', 'Oferty: nadanie i czek dla każdego', 'król'],
            ['5', 'Negocjacje', 'wszyscy'],
            ['6', 'Głosowanie po kolei nad ustawami, potem weto', 'magnaci'],
            ['7', 'Rozliczenie', 'wszyscy'],
            ['!', 'Rokosz (sejmy 4 i 5), potem zamach (od 3. sejmu), rozdział 6', 'kto chce'],
            ['8', 'Zaciąg', 'wszyscy'],
          ].map(([n, a, b]) => (
            <tr key={a}>
              <td className="num">
                <b>{n}</b>
              </td>
              <td>{a}</td>
              <td>{b}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <Chapter n={5} />
      <Step n={1} title="Dochód i poselstwo" who="król, potem wszyscy">
        <ol>
          <li>
            Król bierze z banku <b>4 dukaty</b>, a w grze czteroosobowej <b>6</b> (i 2 więcej po ustawie I.3).
          </li>
          <li>Każdy magnat bierze z banku 1 dukat za każdą swoją dzierżawę i każde starostwo. Podskarbi bierze 1 dukat ze skarbu króla.</li>
          <li>Po ustawie II.2 każdy magnat płaci królowi 1 dukat.</li>
          <li>Król odkrywa poselstwo. Jego efekt działa tylko w tym sejmie.</li>
        </ol>
        <div className="cards">
          <EnvoyCardView envoy={envoy('Poselstwo rosyjskie')} size="sm" />
          <EnvoyCardView envoy={envoy('Wojna na granicy')} size="sm" />
          <EnvoyCardView envoy={envoy('Morowe powietrze')} size="sm" />
          <EnvoyCardView envoy={envoy('Traktat pokojowy')} size="sm" />
        </div>
      </Step>

      <Step n={2} title="Porządek obrad" who="król">
        <p>
          Król wybiera <b>2 dowolne</b> nierozpatrzone ustawy bieżącej epoki i ustala, nad którą głosuje się najpierw. Ustawę odrzuconą albo zerwaną może
          zaproponować ponownie w następnym sejmie tej epoki, ale <b>najwyżej jedną</b>: druga musi być nowa, chyba że nowych już nie ma.
        </p>
        <div className="cards">
          <LawCardView law={law('I.2')} size="sm" />
          <LawCardView law={law('I.4')} size="sm" />
          <div style={{ flex: 1 }}>
            <ul>
              <li>
                <b>Opór:</b> ilu posłów z puli głosuje przeciw.
              </li>
              <li>
                <b>Tor:</b> o ile pól przesunie się król, jeśli ustawa przejdzie.
              </li>
              <li>
                <b>Od razu:</b> skutek jednorazowy w rozliczeniu.
              </li>
              <li>
                <b>Dyrektywa:</b> zmiana zasad do końca gry.
              </li>
              <li>
                <b>Łańcuch:</b> opór jest mniejszy, jeśli wcześniej przyjęto wskazaną ustawę.
              </li>
              <li>
                <SwordsIcon size={13} /> to ustawa wojskowa, <TaxIcon size={13} /> skarbowa.
              </li>
            </ul>
          </div>
        </div>
        <p>
          <b>Laska marszałkowska.</b> Jej posiadacz może teraz zdjąć z obrad jedną ustawę. Wraca ona między nierozpatrzone, a w 2. sejmie epoki odpada z gry. Z obrad
          schodzi najwyżej jedna ustawa na sejm; gdy chcą tego dwaj magnaci, decyduje siedzący bliżej lewej strony króla.
        </p>
      </Step>

      <Step n={3} title="Draft kart korzyści" who="magnaci, tylko w 1. sejmie epoki">
        <DraftFigure />
        <p>Każdy wie, jakie karty podał sąsiadowi, ale nie wie, którą z nich sąsiad zatrzymał. Króla draft pomija i nie widzi on żadnej karty.</p>
        <div className="cards">
          <BenefitCardView card={benefit('O1')} size="sm" />
          <BenefitCardView card={benefit('S1')} size="sm" />
          <BenefitCardView card={benefit('M1')} size="sm" />
          <div style={{ flex: 1 }}>
            <ul>
              <li>
                <b>Obcy dwór:</b> dużo wojska albo dukatów, ale ujemna Estyma. Inicjator rokoszu użyje go prosto z ręki.
              </li>
              <li>
                <b>Szlachta:</b> Estyma w górę, wojska mniej.
              </li>
              <li>
                <b>Mieszana:</b> trochę wojska i rezerwa dukatów.
              </li>
            </ul>
          </div>
        </div>
      </Step>

      <Step n={4} title="Oferty króla" who="król">
        <p>
          Król dobiera <b>2 nadania</b> i po 1 za każde pełne 5 pól toru. Gdy talia się wyczerpie, już nie dobiera. Potem przed <b>każdym</b> magnatem kładzie
          zakryty stosik z dwóch kart:
        </p>
        <div className="cards">
          <GrantCardView grant={grant('Buława polna')} size="sm" />
          <GrantCardView grant={null} size="sm" />
          <CheckView value={7} size="sm" />
          <CardBack kind="grant" size="sm" />
          <div style={{ flex: 1 }}>
            <ul>
              <li>
                <b>nadanie</b> z ręki albo „brak nadania”,
              </li>
              <li>
                <b>czek</b> od 0 do 10 dukatów; każdej wartości używa się w sejmie tylko raz.
              </li>
            </ul>
            <p>Wszystkie stosiki wyglądają tak samo. Do swojego magnat może zajrzeć.</p>
          </div>
        </div>
        <ul>
          <li>Posłów z nadania magnat dostaje z puli, najwyżej tylu, ilu w niej jest.</li>
          <li>Chorągwie z nadania oddaje król ze swoich. Nie może nadać ich więcej, niż ma.</li>
          <li>Czek może przekraczać stan skarbu, ale czek bez pokrycia jest karany (krok 7).</li>
        </ul>
        <p>
          <b>Czartoryscy</b> podglądają teraz jedną ofertę dla innego magnata.
        </p>
      </Step>

      <Step n={5} title="Negocjacje" who="wszyscy">
        <p>
          Rozmawiacie <b>wyłącznie na głos, przy całym stole</b>, najlepiej z limitem czasu (np. 5 minut). Nie ma szeptów ani rozmów na osobności. Można
          obiecywać, kłamać i blefować: obietnice nie wiążą nikogo, także króla.
        </p>
        <p>
          Gracze <b>nie mogą przekazywać sobie</b> dukatów, posłów, chorągwi ani kart.
        </p>
      </Step>

      <Step n={6} title="Głosowanie i weto" who="magnaci">
        <p>
          Nad ustawami głosuje się <b>po kolei</b>. Przy każdej magnaci zakrywają kartę Za albo Przeciw i odkrywają je naraz. Każdy głosuje wszystkimi swoimi
          posłami. Król zawsze głosuje za.
        </p>
        <div className="formula">
          <span className="rb-za">ZA</span> &gt; <span className="rb-przeciw">PRZECIW</span> + <span className="rb-opor">OPÓR</span> → ustawa ma większość
          <small>Remis: ustawa upada, chyba że ktoś ma pieczęć kanclerską i zdecyduje inaczej (przy dwóch decyduje magnat bliżej lewej strony króla).</small>
        </div>
        <h3>Twój głos to też decyzja o ofercie</h3>
        <div className="choice">
          <div style={{ ['--c' as string]: 'var(--green)' }}>
            <b className="head">Ani razu przeciw: przyjmujesz ofertę</b>
            <ul>
              <li>kładziesz nadanie jawnie przed sobą,</li>
              <li>dostajesz dukaty z czeku,</li>
              <li>odrzucasz zakrytą 1 kartę korzyści z ręki.</li>
            </ul>
          </div>
          <div style={{ ['--c' as string]: 'var(--red)' }}>
            <b className="head">Choć raz przeciw: odrzucasz ofertę</b>
            <ul>
              <li>oddajesz stosik królowi zakryty,</li>
              <li>zagrywasz zakrytą 1 kartę korzyści przed siebie,</li>
              <li>jeśli ustawa upadła: premia i kara za blokadę (krok 7).</li>
            </ul>
          </div>
        </div>
        <p className="soft">
          Król płaci za głos, a nie za wynik: czek wypłaca się, nawet gdy ustawa mimo to upadła. Każdy liczy więc, że blokadę zrobią inni, a on weźmie
          pieniądze. Jeśli tak pomyśli dwóch, ustawa przechodzi.
        </p>
        <h3>
          <VetoIcon size={18} /> Nie pozwalam!
        </h3>
        <p>
          Gdy znacie wyniki wszystkich głosowań, każdy magnat zakrywa kartę <b>Weto</b> albo <b>Brak weta</b> i odkrywacie je naraz. Zawetować może każdy, także
          ten, kto głosował za. Jedno weto zrywa cały sejm.
        </p>
        <table>
          <tbody>
            <tr>
              <td>
                <b>Koszt</b>
              </td>
              <td>
                5 dukatów i 2 więcej za każdy sejm zerwany wcześniej w tej epoce. Lubomirscy płacą o 2 mniej. Do tego 3 posłów do puli. Protekcja królewska raz
                w grze anuluje koszt w dukatach.
              </td>
            </tr>
            <tr>
              <td>
                <b>Estyma</b>
              </td>
              <td>
                <b>+1</b>, jeśli przeszłaby ustawa z wydrukowanym oporem <b>12 lub więcej</b>. W każdym innym razie <b>−1</b>: szlachta uznaje to za prywatę.
              </td>
            </tr>
            <tr>
              <td>
                <b>Skutek</b>
              </td>
              <td>
                Ustawy przepadają, oferty wracają do króla, tor stoi. Nie ma premii ani kary za blokadę. Każdy zagrywa kartę korzyści, ale kto ani razu nie był
                przeciw, może ją zamiast tego odrzucić.
              </td>
            </tr>
            <tr>
              <td>
                <b>Król</b>
              </td>
              <td>Bierze z puli 1 posła za każdą zerwaną ustawę, już po zwrocie posłów przez zrywacza.</td>
            </tr>
            <tr>
              <td>
                <b>Kilka wet</b>
              </td>
              <td>Każdy zrywacz płaci pełny koszt i ma swój skutek dla Estymy. Liczy się to jako jeden zerwany sejm.</td>
            </tr>
          </tbody>
        </table>
        <p>
          Weta nie ma po przyjęciu ustawy III.5 oraz przy poselstwie „Wojna na granicy”, gdy na obradach jest ustawa wojskowa.
        </p>
      </Step>

      <Step n={7} title="Rozliczenie" who="wszyscy">
        <p>Jeśli sejmu nie zerwano, wykonajcie po kolei:</p>
        <ol>
          <li>
            <b>Przyjęte ustawy.</b> Przesuń króla o punkty ustawy, wykonaj skutek natychmiastowy i połóż kartę jako dyrektywę. Król dobiera 1 nadanie za każdą.
            Ustawa działa dopiero od teraz, więc nie obniża oporu drugiej ustawy z tego samego sejmu.
          </li>
          <li>
            <b>Upadłe ustawy.</b> Za każdą król bierze z puli 1 posła. Karta wraca między nierozpatrzone.
          </li>
          <li>
            <b>Blokada.</b> Każdy, kto głosował przeciw choć jednej upadłej ustawie, oddaje królowi <b>1 posła</b> (raz na sejm) i bierze <b>+1 Estymy</b>{' '}
            (najwyżej <b>raz na epokę</b>).
          </li>
          <li>
            <b>Oferty.</b> Przyjmujący odkrywają nadania i dostają z nich posłów i chorągwie, a król wypłaca czeki. Wszyscy odrzucają albo zagrywają kartę
            korzyści.
          </li>
          <li>
            <b>Sejm, który coś uchwalił:</b> w grze czteroosobowej król idzie o 1 pole dalej.
          </li>
          <li>
            <b>Stronnictwo dworskie.</b> Gdy król pierwszy raz ma co najmniej 22, 28 i 34 posłów, za każdy próg bierze z banku 3 chorągwie. Progi sprawdza się
            także po zerwanym sejmie.
          </li>
        </ol>
        <div className="note red">
          <b>Czek bez pokrycia.</b> Król oddaje cały skarb, a magnat dostaje brakującą kwotę jako Estymę (4 dukaty = 1, w górę). Król cofa się o wszystkie pola
          zdobyte w tym sejmie i jeszcze o 3. Fałszywy czek nigdy się nie opłaca.
        </div>
        <h3>Skąd i dokąd płyną posłowie</h3>
        <DeputyFlow />
        <p>Im dłużej magnaci blokują, tym więcej posłów ma król, a tym mniejsza jest pula i słabszy opór szlachty.</p>
      </Step>

      <Step n={8} title="Zaciąg" who="wszyscy">
        <p>
          Każdy może kupić jawne chorągwie z banku: <b>2 dukaty = 1 chorągiew</b>. Starcia są przed zaciągiem, więc kupione teraz wojsko zadziała najwcześniej w
          następnym sejmie. Wszyscy widzą, kto się zbroi.
        </p>
        <ul>
          <li>Radziwiłłowie oraz wszyscy przy poselstwie pruskim: 3 dukaty = 2 chorągwie.</li>
          <li>Król po Wojskach saskich (I.2): 1 dukat = 1 chorągiew.</li>
          <li>
            Po Stałym kompucie (I.3) król może zaciągiem dojść najwyżej do 12 chorągwi. Limit znosi Aukcja wojska (I.4). Chorągwie z ustaw i z progów
            stronnictwa mu nie podlegają.
          </li>
        </ul>
      </Step>

      <Chapter n={6} />
      <p>
        <b>Po rozliczeniu, a przed zaciągiem</b>, można chwycić za broń. Najpierw magnaci decydują o rokoszu, potem król o zamachu, także w sejmie, w którym
        rokosz upadł.
      </p>
      <div className="grid2">
        <div className="box">
          <h4 style={{ color: 'var(--purple)' }}>Rokosz: magnat przeciw królowi</h4>
          <ul>
            <li>
              Po <b>4. albo 5.</b> sejmie, raz na grę dla całego stołu. Każdy magnat zakrywa kartę Za albo Przeciw i wszyscy odkrywają naraz. Każdy, kto
              zagrał <b>Za</b>, jest inicjatorem.
            </li>
            <li>Pozostali w tajemnicy wybierają: przyłączam się, bronię króla albo neutralność.</li>
            <li>Przyłączeni wysyłają w pole <b>wszystkie</b> chorągwie jawne i posłów. W tajemnicy dokładają karty i dukaty.</li>
            <li>Bronić króla mogą tylko stronnicy dworu. Każdy obrońca traci 1 Estymy.</li>
            <li>
              <b>Wygrana:</b> koniec gry. Wygrywa rokoszanin z największą siłą; każdy inicjator dolicza w tym porównaniu siłę z puli. Remis
              rozstrzyga Estyma, a przy równej zwycięstwo jest wspólne.
            </li>
            <li>
              <b>Przegrana:</b> odpadają <b>wszyscy inicjatorzy</b>. Ich posłowie wracają do puli, reszta przepada. Przyłączeni zostają w grze z −2 Estymy i bez
              zaangażowanych sił.
            </li>
          </ul>
        </div>
        <div className="box">
          <h4 style={{ color: 'var(--red)' }}>Zamach: król przeciw wszystkim</h4>
          <ul>
            <li>
              Od <b>3. sejmu</b>, także w ostatnim. Zawsze kończy grę.
            </li>
            <li>Bronią się wszyscy magnaci. Ich chorągwie jawne i posłowie walczą automatycznie.</li>
            <li>W tajemnicy każdy decyduje tylko, ile kart korzyści i dukatów dokłada.</li>
            <li>
              <b>Wygrana:</b> wygrywa król.
            </li>
            <li>
              <b>Przegrana:</b> wygrywa magnat z najwyższą Estymą, a król jest ostatni. Kto poświęcił najwięcej, dolicza <b>+3 Estymy</b>.
            </li>
          </ul>
          <p className="soft">
            Poświęcenie to dodatnia Estyma zaangażowanych kart i zaangażowane dukaty, także z rezerw (4 = 1). Przy remisie premię dostaje każdy z remisujących.
          </p>
        </div>
      </div>
      <h3>Jak przebiega starcie</h3>
      <div className="flow">
        <div>
          <b>1. Ogłoszenie</b>w rokoszu pozostali wybierają stronę
        </div>
        <i>→</i>
        <div>
          <b>2. Zaangażowanie</b>w tajemnicy: chorągwie, karty, dukaty
        </div>
        <i>→</i>
        <div>
          <b>3. Odkrycie</b>wszyscy naraz, każda strona liczy siłę
        </div>
        <i>→</i>
        <div>
          <b>4. Rzut</b>każda strona rzuca 1k6 i dodaje wynik do siły
        </div>
        <i>→</i>
        <div>
          <b>5. Wynik</b>wygrywa wyższa suma, remis dla obrońcy
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Siła</th>
            <th>Król</th>
            <th>Magnat</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['Chorągwie jawne', '1 = 1', '1 = 1'],
            ['Chorągwie ukryte na zaangażowanych kartach', '—', '1 = 1; inicjatorzy rokoszu mogą użyć kart obcych dworów prosto z ręki'],
            ['Posłowie (pełne grupy)', '5 = 1', '5 = 1, u rokoszan 3 = 1'],
            ['Szybki zaciąg: dukaty, także z rezerwy zaangażowanych kart', '3 = 1', '3 = 1'],
            ['Tor absolutyzmu', 'pole ÷ 3, w dół', '—'],
            ['Ustawy', 'I.1: +3, II.3: +2, III.6: +4', '—'],
            ['Buława wielka', '—', '+2, dopóki nie przyjęto II.1'],
            ['Pospolite ruszenie', '—', 'rokoszanie razem: 1 za każdych 3 posłów w puli (przy wyłanianiu zwycięzcy liczy się każdemu inicjatorowi, przyłączonym nie)'],
          ].map(([a, b, c]) => (
            <tr key={a}>
              <td>{a}</td>
              <td>{b}</td>
              <td>{c}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Straty</h3>
      <ul>
        <li>Każdy traci połowę zaangażowanych chorągwi jawnych (w górę) i wszystkie wydane dukaty.</li>
        <li>
          W zamachu i po przegranym rokoszu zaangażowane karty przepadają razem z dodatnią Estymą. <b>Ujemna Estyma zostaje:</b> obcy dwór pamięta, komu
          pomagał.
        </li>
        <li>
          W rokoszu karty obrońców i zwycięzców wracają do właścicieli z niewydaną rezerwą. Szybki zaciąg bierze dukaty najpierw z rezerw zaangażowanych
          kart.
        </li>
        <li>Karta obcego dworu z ręki inicjatora liczy się po starciu jak zagrana, razem z ujemną Estymą.</li>
      </ul>
      <h3>Szansa atakującego</h3>
      <p className="soft">Różnica = siła atakującego − siła obrońców. Kości rozstrzygają tylko wyrównane starcia.</p>
      <div className="chart">
        {Array.from({ length: 13 }, (_, i) => i - 6).map((d) => {
          const p = Math.round(attackChance(d) * 100);
          return (
            <div key={d}>
              {p}%
              <i style={{ height: `${p * 0.24}mm` }} />
              <small>{d > 0 ? `+${d}` : minus(d)}</small>
            </div>
          );
        })}
      </div>

      <Chapter n={7} />
      <p>Po zaciągu w 2. i 4. sejmie:</p>
      <ol>
        <li>
          <b>Żołd.</b> Magnat płaci 1 dukat za każde 2 jawne chorągwie, król 1 dukat za każde 3, zawsze w górę. Chorągwie, na które nie ma pieniędzy, trzeba
          rozpuścić. Ukrytych żołd nie dotyczy.
        </li>
        <li>
          <b>Karty z ręki przepadają.</b> Karty zagrane przed siebie zostają do końca gry.
        </li>
        <li>
          <b>Nowa epoka.</b> Nierozpatrzone ustawy odpadają, zaczyna się nowy zestaw ustaw i nowy draft. Premię za blokadę znów można dostać, a koszt weta wraca do 5.
        </li>
      </ol>

      <Chapter n={8} />
      <div className="grid2">
        <div className="box">
          <h4>Wynik magnata</h4>
          <table>
            <tbody>
              {[
                ['Start', '3'],
                ['Znaczniki: blokady, weta, obrona', '+ / −'],
                ['Estyma zagranych kart', '+ / −'],
                ['Estyma nadań', '+'],
                ['Fundacje: dukaty i rezerwy z kart', '4 = 1, w dół'],
              ].map(([a, b]) => (
                <tr key={a}>
                  <td>{a}</td>
                  <td className="num">
                    <b>{b}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="box">
          <h4>Wynik króla</h4>
          <p>Jego pole na torze absolutyzmu: punkty przyjętych ustaw, a przy 4 graczach także 1 za każdy sejm, który coś uchwalił.</p>
          <h4>Remisy</h4>
          <p>Król i magnat: wyżej magnat. Dwaj magnaci: wyżej ten z mniejszą liczbą nadań, a potem wspólne miejsce.</p>
        </div>
      </div>
      <div className="rb-track">
        {Array.from({ length: 21 }, (_, i) => (
          <div key={i} className={i && i % 5 === 0 ? 'rb-gold' : ''}>
            {i}
            <small>+{Math.floor(i / 3)}</small>
          </div>
        ))}
      </div>
      <p className="caption">Tor absolutyzmu. Złote pola co 5 dają królowi 1 nadanie więcej na sejm, a mała liczba to jego siła w starciu.</p>
      <h3>Kolejność miejsc</h3>
      <ul>
        <li>Król, który przegrał zamach albo został obalony, jest ostatni. Inicjatorzy przegranego rokoszu dzielą miejsce za resztą graczy. Gdy odpadną wszyscy magnaci, wygrywa król.</li>
        <li>
          Po udanym rokoszu pierwszy jest zwycięzca. Za nim pozostali rokoszanie i neutralni razem, według samej Estymy, potem obrońcy króla
          według Estymy, a na końcu król.
        </li>
      </ul>

      <Chapter n={9} />
      <p className="lead">Czterech graczy: król, Radziwiłłowie (R), Potoccy (P) i Czartoryscy (C). Sejm 1, epoka I.</p>
      <ol>
        <li>
          <b>Dochód i poselstwo.</b> Król ma 15 + 6 = 21 dukatów. Wypada poselstwo rosyjskie: opór wszystkich ustaw +3.
        </li>
        <li>
          <b>Porządek obrad.</b> Król wybiera I.3 (opór 6 + 3 = 9), a po niej I.2 (10 + 3 = 13). Obie są wojskowe: Potoccy mają 23 głosy zamiast 20.
        </li>
        <li>
          <b>Draft.</b> R zostaje z kartami O1 i S2, P z kartami S1 i O2, a C z kartami M1 i S3.
        </li>
        <li>
          <b>Oferty.</b> R: starostwo i czek 3. P: buława polna i czek 2. C: „brak nadania” i czek 0, jako zasłona.
        </li>
        <li>
          <b>Negocjacje.</b> Wszyscy mówią o wspólnej blokadzie. P głośno obiecuje głosować przeciw.
        </li>
        <li>
          <b>Głosowanie.</b> P głosuje jednak za, bo pozbędzie się karty O2 z −1 Estymy. R i C są przeciw.
          <table style={{ margin: '1.5mm 0' }}>
            <thead>
              <tr>
                <th>Ustawa</th>
                <th>Za</th>
                <th>Przeciw + opór</th>
                <th>Wynik</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>I.3 Stały komput wojska</td>
                <td>15 + 23 = 38</td>
                <td>40 + 9 = 49</td>
                <td>upada</td>
              </tr>
              <tr>
                <td>I.2 Wojska saskie w Koronie</td>
                <td>15 + 23 = 38</td>
                <td>40 + 13 = 53</td>
                <td>upada</td>
              </tr>
            </tbody>
          </table>
          <b>Weto.</b> Nikt go nie zgłasza: nic nie przechodzi, a zerwanie kosztuje.
        </li>
        <li>
          <b>Rozliczenie.</b> Król bierze z puli 2 posłów za dwie upadłe ustawy. R i C oddają mu po 1 i biorą po +1 Estymy. P odkrywa buławę polną, dostaje 2
          chorągwie od króla i 2 dukaty, po czym odrzuca O2. R zagrywa S2, a C zagrywa M1. Tor stoi.
        </li>
        <li>
          <b>Zaciąg.</b> Król kupuje 2 chorągwie za 4 dukaty. Magnaci oszczędzają.
        </li>
      </ol>
      <table style={{ marginTop: '1mm' }}>
        <thead>
          <tr>
            <th>Po sejmie</th>
            <th className="num">Posłowie</th>
            <th className="num">Dukaty</th>
            <th className="num">Chorągwie</th>
            <th>Wynik teraz</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Król</td>
            <td className="num">15 + 2 + 2 = 19</td>
            <td className="num">21 − 2 − 4 = 15</td>
            <td className="num">6 − 2 + 2 = 6</td>
            <td>tor 0</td>
          </tr>
          <tr>
            <td>Radziwiłłowie</td>
            <td className="num">19</td>
            <td className="num">10</td>
            <td className="num">4</td>
            <td>3 + 1 blokada + 1 karta + 2 fundacje = 7</td>
          </tr>
          <tr>
            <td>Potoccy</td>
            <td className="num">20</td>
            <td className="num">8 + 2 = 10</td>
            <td className="num">3 + 2 = 5</td>
            <td>3 + 2 fundacje = 5</td>
          </tr>
          <tr>
            <td>Czartoryscy</td>
            <td className="num">19</td>
            <td className="num">7</td>
            <td className="num">1</td>
            <td>3 + 1 blokada + 2 fundacje (7 d i 3 d rezerwy) = 6</td>
          </tr>
          <tr>
            <td>Pula</td>
            <td className="num">25 − 2 = 23</td>
            <td className="num">—</td>
            <td className="num">—</td>
            <td>razem nadal 100 posłów</td>
          </tr>
        </tbody>
      </table>

      <Chapter n={10} />
      <h3>Ustawy (16)</h3>
      <p className="soft">W: wojskowa, S: skarbowa, U: ustrojowa. Łańcuchy sumują się: po I.1 i III.5 opór III.6 to 8.</p>
      <table>
        <thead>
          <tr>
            <th>Nr</th>
            <th>Ustawa</th>
            <th className="num">Typ</th>
            <th className="num">Opór</th>
            <th className="num">Tor</th>
            <th>Od razu</th>
            <th>Dyrektywa</th>
            <th>Łańcuch</th>
          </tr>
        </thead>
        <tbody>
          {LAWS.map((l) => (
            <tr key={l.id}>
              <td className="code">{l.code}</td>
              <td>
                <b>{l.name}</b>
              </td>
              <td className="num">{l.tag === 'military' ? 'W' : l.tag === 'tax' ? 'S' : 'U'}</td>
              <td className="num">{l.resistance}</td>
              <td className="num">+{l.track}</td>
              <td>{l.immediateText}</td>
              <td>{l.directiveText}</td>
              <td>{l.chain?.map((c) => `${minus(c.resistance)} po ${c.ifPassed}`).join(', ') || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Nadania (30)</h3>
      <table>
        <thead>
          <tr>
            <th>Nadanie</th>
            <th className="num">Sztuk</th>
            <th className="num">Posłowie z puli</th>
            <th className="num">Chorągwie od króla</th>
            <th>Zdolność</th>
          </tr>
        </thead>
        <tbody>
          {grantTypes.map((g) => (
            <tr key={g.id}>
              <td>
                <b>{g.name}</b>
              </td>
              <td className="num">{GRANTS.filter((x) => x.name === g.name).length}</td>
              <td className="num">{g.deputies ? `+${g.deputies}` : '—'}</td>
              <td className="num">{g.banners ? `+${g.banners}` : '—'}</td>
              <td>{g.text}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Poselstwa (8, w grze pojawia się 6)</h3>
      <table>
        <tbody>
          {ENVOYS.map((e) => (
            <tr key={e.id}>
              <td className="nowrap">
                <b>{e.name}</b>
              </td>
              <td>{e.text}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Karty korzyści (36: 12 wzorów po 3 sztuki)</h3>
      <table>
        <thead>
          <tr>
            <th>Kod</th>
            <th>Grupa</th>
            <th className="num">Chorągwie</th>
            <th className="num">Estyma</th>
            <th className="num">Rezerwa dukatów</th>
            <th>Warunek</th>
          </tr>
        </thead>
        <tbody>
          {patterns.map((b) => (
            <tr key={b.code}>
              <td className="code">{b.code}</td>
              <td>{FACTION_NAMES[b.faction]}</td>
              <td className="num">{b.banners}</td>
              <td className="num">{b.esteem > 0 ? `+${b.esteem}` : minus(b.esteem)}</td>
              <td className="num">{b.reserve}</td>
              <td>{condition(b)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Rulebook />);
