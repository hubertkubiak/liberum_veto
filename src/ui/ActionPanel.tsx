import { useMemo, useState } from 'react';
import { Coat } from '../art/heraldry';
import { BannerIcon, DucatIcon, VetoIcon } from '../art/icons';
import { CHECK_VALUES, HOUSES, KING_UPKEEP_PER, MAGNATE_UPKEEP_PER } from '../engine/data';
import { bestBenefit, conflictCtx, roleName } from '../engine/game';
import {
  activeHouses,
  agendaAllowed,
  attackChance,
  bannersAutoCommitted,
  bannersOf,
  blockedLaw,
  cardBanners,
  committableCards,
  committedReserve,
  ducatsOf,
  effectiveResistance,
  isCourtier,
  isReturning,
  lawAvailable,
  mag,
  magnateScore,
  maxMuster,
  musterCost,
  musterLimit,
  musterRates,
  poolStrength,
  protection,
  publicEsteem,
  sacrifice,
  sejmBroken,
  strength,
  supportNeeded,
  upkeep,
  vetoCost,
  vetoEsteem,
  votedForAll,
  voteWeight,
} from '../engine/rules';
import type { Decision, GameState, GrantCard, HouseId, LawCard, Role } from '../engine/types';
import { BenefitCardView, CheckView, GrantCardView, LawCardView } from './Cards';
import { TIP, TIPS } from './guide';
import { PHASE_HELP, PHASE_TITLE, SPEECHES, roleKind } from './text';

interface Props {
  s: GameState;
  humanTurn: boolean;
  act: (d: Decision) => void;
  next: () => void;
  canNext: boolean;
  auto: boolean;
}

export function ActionPanel(p: Props) {
  const { s, humanTurn } = p;
  const body = humanTurn ? <Decide s={s} act={p.act} /> : <Status {...p} />;
  return (
    <div className={`action ${humanTurn ? 'is-turn' : ''}`}>
      <div className="action-head">
        <span className="action-title">{PHASE_TITLE[s.phase]}</span>
        {humanTurn && <span className="your-turn">Twoja decyzja</span>}
      </div>
      {humanTurn && <Advice s={s} />}
      {body}
    </div>
  );
}

function Advice({ s }: { s: GameState }) {
  const [open, setOpen] = useState(() => localStorage.getItem('lv-advice') !== 'off');
  const tip = s.human ? TIPS[roleKind(s.human)][s.phase] : undefined;
  if (!tip) return null;
  const toggle = () => {
    localStorage.setItem('lv-advice', open ? 'off' : 'on');
    setOpen(!open);
  };
  return (
    <div className={`advice ${open ? '' : 'is-closed'}`}>
      <button className="advice-head" onClick={toggle}>
        <span className="advice-icon">💡</span> Rada {open ? '▾' : '▸'}
      </button>
      {open && <p>{tip}</p>}
    </div>
  );
}

/** How many magnate deputies the king must win over for a law. */
function SupportLine({ s, law, backed }: { s: GameState; law: LawCard; backed?: number }) {
  const { need, total } = supportNeeded(s, law);
  if (need === 0) return <span className="support ok">przejdzie nawet bez magnatów</span>;
  if (need > total) return <span className="support bad">nie do przegłosowania (opór za duży)</span>;
  return (
    <span
      className={`support ${backed === undefined ? '' : backed >= need ? 'ok' : 'bad'}`}
      data-tip={`Ustawa przejdzie, gdy ZA > PRZECIW + opór. Twoi posłowie (${s.king.deputies}) głosują ZA; potrzebujesz jeszcze magnatów mających łącznie co najmniej ${need} z ${total} posłów.`}
    >
      potrzeba ≥ <b>{need}</b> z {total} posłów magnatów
      {backed !== undefined && (
        <>
          {' '}
          · z ofertą: <b>{backed}</b> {backed >= need ? '✓' : '✗'}
        </>
      )}
    </span>
  );
}

function Status({ s, next, canNext, auto }: Props) {
  const waiting = s.waitingFor.filter((r) => !s.pending[r]);
  return (
    <div className="status">
      <p className="help">{PHASE_HELP[s.phase]}</p>
      <div className="status-foot">
        {waiting.length > 0 && <span className="waiting">Czekamy na: {waiting.map(roleName).join(', ')}</span>}
        {s.phase !== 'gameOver' && (
          <button className="btn btn-primary" onClick={next} disabled={!canNext}>
            {auto ? 'Dalej (auto)' : 'Dalej ▸'}
          </button>
        )}
      </div>
    </div>
  );
}

function Decide({ s, act }: { s: GameState; act: (d: Decision) => void }) {
  const h = s.human!;
  switch (s.phase) {
    case 'plague':
      return <PlagueDecision s={s} h={h} act={act} />;
    case 'agenda':
      return <AgendaDecision s={s} act={act} />;
    case 'marshal':
      return <MarshalDecision s={s} act={act} />;
    case 'draft1':
    case 'draft2':
      return <DraftDecision s={s} h={h as HouseId} act={act} />;
    case 'offers':
      return <OffersDecision s={s} act={act} />;
    case 'negotiation':
      return <NegotiationDecision s={s} h={h} act={act} />;
    case 'voting':
      return <VoteDecisionView key={s.voteIndex} s={s} h={h as HouseId} act={act} />;
    case 'tieBreak':
      return <TieBreakDecision s={s} act={act} />;
    case 'veto':
      return <VetoDecisionView s={s} h={h as HouseId} act={act} />;
    case 'cards':
      return <CardDecision s={s} h={h as HouseId} act={act} />;
    case 'muster':
      return <MusterDecision s={s} h={h} act={act} />;
    case 'rokoszDeclare':
    case 'zamachDeclare':
      return <DeclareDecision s={s} h={h} act={act} />;
    case 'rokoszSides':
      return <SideDecision s={s} h={h as HouseId} act={act} />;
    case 'conflictCommit':
      return <CommitDecision s={s} h={h} act={act} />;
    default:
      return null;
  }
}

function PlagueDecision({ s, h, act }: { s: GameState; h: Role; act: (d: Decision) => void }) {
  return (
    <div className="decide">
      <p className="help">
        Zaraza w kraju: zapłać 2 dukaty (masz {ducatsOf(s, h)} d) albo rozpuść 1 jawną chorągiew (masz {bannersOf(s, h)}).
      </p>
      <div className="row-buttons">
        <button className="btn btn-primary" onClick={() => act({ kind: 'plague', pay: true })}>
          Płacę 2 dukaty
        </button>
        <button className="btn" onClick={() => act({ kind: 'plague', pay: false })}>
          Rozpuszczam chorągiew
        </button>
      </div>
    </div>
  );
}

function AgendaDecision({ s, act }: { s: GameState; act: (d: Decision) => void }) {
  const [sel, setSel] = useState<number[]>([]);
  const toggle = (i: number) => setSel((x) => (x.includes(i) ? x.filter((y) => y !== i) : x.length < 2 ? [...x, i] : [x[1], i]));
  const need = Math.min(2, s.agendaOptions.length);
  const locked = s.lawsLeft[s.era].filter((l) => !lawAvailable(s, l));
  const allowed = agendaAllowed(s, sel.map((i) => s.agendaOptions[i]));
  return (
    <div className="decide">
      <p className="help">Wybierz 2 dowolne ustawy tej epoki w kolejności głosowania. Ustawę upadłą albo zerwaną możesz zaproponować ponownie, ale najwyżej jedną naraz, dopóki są nowe. Opór uwzględnia poselstwo, dyrektywy i łańcuchy ustaw.</p>
      <div className="choice-cards">
        {s.agendaOptions.map((l, i) => (
          <div key={l.id} className="agenda-pick">
            <LawCardView law={l} size="md" resistance={effectiveResistance(s, l)} selected={sel.includes(i)} onClick={() => toggle(i)} />
            {isReturning(s, l) && <span className="support">powraca po upadku albo zerwaniu</span>}
            {sel.includes(i) && <span className="support ok">głosowanie nr {sel.indexOf(i) + 1}</span>}
            <SupportLine s={s} law={l} />
          </div>
        ))}
        {locked.map((l) => (
          <div key={l.id} className="agenda-pick">
            <LawCardView law={l} size="md" resistance={effectiveResistance(s, l)} dim />
            <span className="support bad">wymaga wcześniej przyjętej {l.requires}</span>
          </div>
        ))}
      </div>
      {!allowed && <p className="warn">Dopóki są nowe ustawy, możesz ponownie zaproponować tylko jedną z powracających.</p>}
      <button className="btn btn-primary" disabled={sel.length !== need || !allowed} onClick={() => act({ kind: 'agenda', keep: sel })}>
        Wyłóż na obrady
      </button>
    </div>
  );
}

function MarshalDecision({ s, act }: { s: GameState; act: (d: Decision) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const picked = s.agenda.find((l) => l.id === sel);
  return (
    <div className="decide">
      <p className="help">{PHASE_HELP.marshal}</p>
      <div className="choice-cards">
        {s.agenda.map((l) => (
          <LawCardView key={l.id} law={l} size="md" resistance={effectiveResistance(s, l)} selected={sel === l.id} onClick={() => setSel(sel === l.id ? null : l.id)} />
        ))}
      </div>
      <button className="btn btn-primary" onClick={() => act({ kind: 'marshal', removeId: sel })}>
        {picked ? `Zdejmuję z obrad: ${picked.code}` : 'Zostawiam obie ustawy'}
      </button>
    </div>
  );
}

function DraftDecision({ s, h, act }: { s: GameState; h: HouseId; act: (d: Decision) => void }) {
  const cards = s.phase === 'draft1' ? s.draftDraw[h]! : s.draftReceived[h]!;
  const [sel, setSel] = useState<string | null>(null);
  const first = s.phase === 'draft1';
  return (
    <div className="decide">
      <p className="help">
        {first
          ? 'Dobrałeś 3 karty korzyści. Zatrzymaj 1 — pozostałe 2 trafią zakryte do sąsiada z lewej.'
          : 'Sąsiad podał Ci 2 karty. Zatrzymaj 1, drugą odrzucasz.'}
        {s.phase === 'draft2' && mag(s, h).hand.length > 0 && ` Masz już: ${mag(s, h).hand.map((c) => c.name).join(', ')}.`}
      </p>
      <div className="choice-cards">
        {cards.map((c) => (
          <BenefitCardView key={c.id} card={c} size="md" selected={sel === c.id} onClick={() => setSel(c.id)} />
        ))}
      </div>
      <button className="btn btn-primary" disabled={!sel} onClick={() => sel && act({ kind: 'draft', keepId: sel })}>
        {first ? 'Zatrzymaj i podaj dalej' : 'Zatrzymaj'}
      </button>
    </div>
  );
}

function OffersDecision({ s, act }: { s: GameState; act: (d: Decision) => void }) {
  const act_ = activeHouses(s);
  const [offers, setOffers] = useState<Record<string, { grantId: string | null; check: number | null }>>(() =>
    Object.fromEntries(act_.map((h) => [h, { grantId: null, check: null }])),
  );
  const usedGrants = new Set(Object.values(offers).map((o) => o.grantId).filter(Boolean));
  const usedChecks = new Set(Object.values(offers).map((o) => o.check).filter((c) => c !== null));
  const total = Object.values(offers).reduce((a, o) => a + (o.check ?? 0), 0);
  const ready = Object.values(offers).every((o) => o.check !== null);
  const grantOf = (h: string) => s.king.grantHand.find((g) => g.id === offers[h].grantId);
  const bannersLeft = s.king.banners - act_.reduce((a, h) => a + (grantOf(h)?.banners ?? 0), 0);
  const blocked = (h: HouseId, g: GrantCard) =>
    offers[h].grantId !== g.id && (usedGrants.has(g.id) || g.banners > bannersLeft + (grantOf(h)?.banners ?? 0));
  const set = (h: string, patch: Partial<{ grantId: string | null; check: number | null }>) =>
    setOffers((x) => ({ ...x, [h]: { ...x[h], ...patch } }));

  return (
    <div className="decide">
      <p className="help">
        Przed każdym magnatem połóż nadanie (albo „brak nadania”) i czek — każda wartość czeku tylko raz. Czek wypłaca się tylko, jeśli
        magnat ani razu nie zagłosuje przeciw. Chorągwie z nadań oddajesz ze swoich (zostało {bannersLeft}). Skarb: <b>{s.king.ducats} d</b>
        {total > s.king.ducats && <span className="warn"> · Uwaga: czeki ({total} d) przekraczają skarb — grozi czek bez pokrycia!</span>}
      </p>
      <div className="support-box">
        <div className="support-title" data-tip="Zakładamy, że magnat z niezerową ofertą (czek > 0 albo nadanie) zagłosuje ZA. To tylko szacunek — każdy może odrzucić ofertę.">
          Rachunek głosów ⓘ
        </div>
        {s.agenda.map((l) => {
          const backed = act_.reduce((a, h) => a + (offers[h].grantId || (offers[h].check ?? 0) > 0 ? voteWeight(s, h, l) : 0), 0);
          return (
            <div key={l.id} className="support-law">
              <b>
                {l.code} {l.name}
              </b>{' '}
              <span className="small">(tor +{l.track})</span> <SupportLine s={s} law={l} backed={backed} />
            </div>
          );
        })}
      </div>
      <div className="offer-rows">
        {act_.map((h) => (
          <div key={h} className="offer-row" style={{ ['--house' as string]: HOUSES[h].color }}>
            <div className="offer-who">
              <Coat role={h} size={34} />
              <div>
                <b>{HOUSES[h].name}</b>
                <div className="small">
                  {mag(s, h).deputies} posłów{h === 'potocki' ? ' (+3 przy ⚔)' : ''}
                </div>
                <div className="small" data-tip={TIP.publicEsteem}>
                  Estyma ≥ {publicEsteem(mag(s, h))}
                </div>
              </div>
            </div>
            <div className="offer-grants">
              <GrantCardView grant={null} size="sm" selected={offers[h].grantId === null} onClick={() => set(h, { grantId: null })} />
              {s.king.grantHand.map((g) => (
                <GrantCardView
                  key={g.id}
                  grant={g}
                  size="sm"
                  selected={offers[h].grantId === g.id}
                  dim={blocked(h, g)}
                  onClick={blocked(h, g) ? undefined : () => set(h, { grantId: g.id })}
                />
              ))}
            </div>
            <div className="offer-checks">
              {CHECK_VALUES.map((v) => {
                const taken = usedChecks.has(v) && offers[h].check !== v;
                return (
                  <button
                    key={v}
                    className={`check-btn ${offers[h].check === v ? 'is-on' : ''}`}
                    disabled={taken}
                    onClick={() => set(h, { check: v })}
                  >
                    {v}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <button
        className="btn btn-primary"
        disabled={!ready}
        onClick={() =>
          act({
            kind: 'offers',
            offers: Object.fromEntries(Object.entries(offers).map(([h, o]) => [h, { grantId: o.grantId, check: o.check ?? 0 }])),
          })
        }
      >
        Połóż zakryte oferty
      </button>
    </div>
  );
}

function NegotiationDecision({ s, h, act }: { s: GameState; h: Role; act: (d: Decision) => void }) {
  const others = activeHouses(s).filter((x) => x !== h);
  const [peek, setPeek] = useState<HouseId | undefined>(others[0]);
  const lines = SPEECHES[h === 'king' ? 'king' : 'magnate'];
  return (
    <div className="decide">
      <p className="help">
        Powiedz coś na głos przy całym stole — obietnice nie wiążą, można blefować. Wypowiedzi innych graczy widać w ich panelach.
      </p>
      {h !== 'king' && s.offers[h as HouseId] && (
        <div className="own-offer">
          <span>Twoja zakryta oferta:</span>
          <GrantCardView grant={s.offers[h as HouseId]!.grant} size="sm" />
          <CheckView value={s.offers[h as HouseId]!.check} size="sm" />
        </div>
      )}
      {h === 'czartoryski' && (
        <div className="peek">
          <span>Dostęp do dworu — podejrzyj ofertę:</span>
          {others.map((o) => (
            <button key={o} className={`peek-btn ${peek === o ? 'is-on' : ''}`} onClick={() => setPeek(o)}>
              <Coat role={o} size={22} /> {HOUSES[o].name}
            </button>
          ))}
        </div>
      )}
      <div className="speech-options">
        {lines.map((l) => (
          <button key={l} className="speech-btn" onClick={() => act({ kind: 'negotiation', speech: l, peek })}>
            „{l}”
          </button>
        ))}
        <button className="speech-btn quiet" onClick={() => act({ kind: 'negotiation', speech: '', peek })}>
          (milczę)
        </button>
      </div>
    </div>
  );
}

function VoteDecisionView({ s, h, act }: { s: GameState; h: HouseId; act: (d: Decision) => void }) {
  const [yes, setYes] = useState<boolean | null>(null);
  const law = s.agenda[s.voteIndex];
  const offer = s.offers[h]!;
  const peeked = s.peeks.czartoryski;
  const open = votedForAll(s, h);
  const last = s.voteIndex === s.agenda.length - 1;

  return (
    <div className="decide">
      <p className="help">
        Głosowanie {s.voteIndex + 1} z {s.agenda.length}. Masz {voteWeight(s, h, law)} głosów przy tej ustawie; król ma {s.king.deputies} i głosuje ZA.
      </p>
      <div className="vote-grid">
        <div className="vote-laws">
          <div className="vote-law">
            <LawCardView law={law} size="sm" resistance={effectiveResistance(s, law)} />
            <div className="vote-toggle">
              <button className={`vt za ${yes === true ? 'is-on' : ''}`} onClick={() => setYes(true)}>
                ZA
              </button>
              <button className={`vt przeciw ${yes === false ? 'is-on' : ''}`} onClick={() => setYes(false)}>
                PRZECIW
              </button>
            </div>
          </div>
        </div>
        <div className="vote-side">
          <div className="own-offer">
            <span>Twoja oferta:</span>
            <GrantCardView grant={offer.grant} size="sm" />
            <CheckView value={offer.check} size="sm" />
          </div>
          {h === 'czartoryski' && peeked && s.offers[peeked] && (
            <div className="peek-result">
              Podejrzana oferta dla {HOUSES[peeked].name}: <b>{s.offers[peeked]!.grant?.name ?? 'brak nadania'}</b> + czek{' '}
              <b>{s.offers[peeked]!.check}</b>
            </div>
          )}
          <div className={`verdict ${open && yes !== false ? 'accept' : 'reject'}`}>
            {!open
              ? 'Głosowałeś już przeciw, więc oferta króla przepadła. Ten głos decyduje tylko o ustawie.'
              : yes === false
                ? 'PRZECIW → odrzucasz ofertę króla i zagrywasz kartę korzyści.'
                : last
                  ? 'ZA → przyjmujesz ofertę króla i odrzucasz kartę korzyści.'
                  : 'ZA → oferta króla jest nadal w grze. Rozstrzygnie kolejne głosowanie.'}
          </div>
          <VoteBalance s={s} h={h} accept={open && yes !== false} />
        </div>
      </div>
      <button className="btn btn-primary" disabled={yes === null} onClick={() => act({ kind: 'vote', yes: yes! })}>
        Połóż zakryty głos
      </button>
    </div>
  );
}

function TieBreakDecision({ s, act }: { s: GameState; act: (d: Decision) => void }) {
  const law = s.agenda[s.voteIndex];
  const b = s.ballots[s.voteIndex];
  return (
    <div className="decide">
      <p className="help">
        {law.code} {law.name}: remis, ZA {b.za} = PRZECIW {b.przeciw} + opór {b.resistance}. Masz pieczęć kanclerską, więc decydujesz.
      </p>
      <div className="row-buttons">
        <button className="btn btn-primary" onClick={() => act({ kind: 'tieBreak', pass: true })}>
          Ustawa przechodzi
        </button>
        <button className="btn btn-danger" onClick={() => act({ kind: 'tieBreak', pass: false })}>
          Ustawa upada
        </button>
      </div>
    </div>
  );
}

/** Esteem after the sejm if nobody vetoes, assuming the most valuable card is played. */
function esteemWithoutVeto(s: GameState, h: HouseId): number {
  const m = mag(s, h);
  const offer = s.offers[h]!;
  if (votedForAll(s, h)) {
    return magnateScore({ ...m, grants: offer.grant ? [...m.grants, offer.grant] : m.grants, ducats: m.ducats + offer.check }).total;
  }
  const card = bestBenefit(m.hand);
  const bonus = blockedLaw(s, h) && !m.blockBonusThisEra ? 1 : 0;
  return magnateScore({ ...m, played: card ? [...m.played, card] : m.played, esteemTokens: m.esteemTokens + bonus }).total;
}

function VetoDecisionView({ s, h, act }: { s: GameState; h: HouseId; act: (d: Decision) => void }) {
  const m = mag(s, h);
  const cost = vetoCost(s, h);
  const esteem = vetoEsteem(s);
  const now = magnateScore(m).total;
  const passed = s.agenda.filter((_, i) => s.ballots[i].passed);
  const gain = passed.length ? passed.reduce((a, l) => a + l.track, 1) : 0;
  const cover = protection(m);
  const card = bestBenefit(m.hand);
  const mayDiscard = votedForAll(s, h);
  const after = (paid: number) => {
    const tokens = { ...m, ducats: m.ducats - paid, esteemTokens: m.esteemTokens + esteem };
    const played = magnateScore({ ...tokens, played: card ? [...m.played, card] : m.played }).total;
    return mayDiscard ? Math.max(played, magnateScore(tokens).total) : played;
  };
  return (
    <div className="decide">
      <div className="balance">
        <div className="balance-col is-on">
          <b>Brak weta</b>
          <span>
            Twoja Estyma: {now} → <b>{esteemWithoutVeto(s, h)}</b>
          </span>
          <small>{votedForAll(s, h) ? 'przyjmujesz ofertę króla' : 'zagrywasz najlepszą kartę'}</small>
        </div>
        <div className="balance-col">
          <b>Weto</b>
          <span>
            Twoja Estyma: {now} → <b>{after(m.ducats >= cost ? cost : 0)}</b>
            {cover && m.ducats >= cost && ` (z protekcją ${after(0)})`}
          </span>
          <small>
            −{cost} d, −{Math.min(3, m.deputies)} posłów, {esteem > 0 ? '+1 E za ważną reformę (opór ≥ 12)' : '−1 E: nie przechodzi nic ważnego'}
          </small>
        </div>
        <div className="balance-col king">
          <b>Król</b>
          <span>
            tor {s.king.track} → <b>{s.king.track + gain}</b>, po wecie <b>{s.king.track}</b>
          </span>
          <small>{passed.length ? `większość mają: ${passed.map((l) => l.code).join(', ')}` : 'żadna ustawa nie ma większości'}</small>
        </div>
      </div>
      <p className="help">
        Weto unieważnia też oferty przyjęte przez innych magnatów. Wystarczy jedno: ktoś inny może zerwać sejm za Ciebie.
        {mayDiscard && ' Po zerwaniu sejmu możesz odrzucić kartę korzyści zamiast ją zagrywać.'}
      </p>
      <div className="row-buttons">
        <button className="btn btn-primary" onClick={() => act({ kind: 'veto', veto: false })}>
          Brak weta
        </button>
        {m.ducats >= cost && (
          <button className="btn btn-danger" onClick={() => act({ kind: 'veto', veto: true })}>
            <VetoIcon size={18} /> Nie pozwalam! ({cost} d)
          </button>
        )}
        {cover && (
          <button className="btn btn-danger" onClick={() => act({ kind: 'veto', veto: true, useProtection: true })}>
            <VetoIcon size={18} /> Nie pozwalam! (protekcja królewska, 0 d)
          </button>
        )}
      </div>
    </div>
  );
}

function CardDecision({ s, h, act }: { s: GameState; h: HouseId; act: (d: Decision) => void }) {
  const m = mag(s, h);
  const accepted = votedForAll(s, h);
  const free = accepted && sejmBroken(s);
  const [card, setCard] = useState<string | null>(m.hand.length === 1 ? m.hand[0].id : null);
  const button = (discard: boolean, label: string) => (
    <button className="btn btn-primary" disabled={!card} onClick={() => act({ kind: 'card', cardId: card, discard })}>
      {label}
    </button>
  );
  return (
    <div className="decide">
      <p className="help">
        {free
          ? 'Weto odebrało Ci przyjętą ofertę. Możesz zagrać kartę korzyści albo ją odrzucić.'
          : accepted
            ? 'Przyjąłeś ofertę króla: wybierz kartę korzyści do odrzucenia.'
            : 'Nie przyjąłeś oferty: wybierz kartę korzyści do zagrania. Zostanie przed Tobą do końca gry.'}
      </p>
      <div className="choice-cards">
        {m.hand.map((c) => (
          <BenefitCardView key={c.id} card={c} size="md" selected={card === c.id} onClick={() => setCard(c.id)} />
        ))}
      </div>
      <div className="row-buttons">
        {(free || !accepted) && button(false, 'Zagrywam kartę')}
        {accepted && button(true, 'Odrzucam kartę')}
      </div>
    </div>
  );
}

/** Concrete comparison of accepting vs rejecting the king's offer. */
function VoteBalance({ s, h, accept }: { s: GameState; h: HouseId; accept: boolean }) {
  const m = mag(s, h);
  const offer = s.offers[h]!;
  const now = magnateScore(m).total;
  const g = offer.grant;
  const open = votedForAll(s, h);
  const ifAccept = magnateScore({ ...m, grants: g ? [...m.grants, g] : m.grants, ducats: m.ducats + offer.check }).total;
  const card = bestBenefit(m.hand);
  const ifReject = magnateScore({ ...m, played: card ? [...m.played, card] : m.played }).total;
  const sure = s.agenda.filter((_, i) => s.ballots[i]?.passed).reduce((a, l) => a + l.track, 0);
  const law = s.agenda[s.voteIndex];
  return (
    <div className="balance">
      {open && (
        <div className={`balance-col ${accept ? 'is-on' : ''}`}>
          <b>Przyjmujesz (zawsze ZA)</b>
          <span>
            Twoja Estyma: {now} → <b>{ifAccept}</b>
          </span>
          <small>
            {g ? g.name : 'bez nadania'} i czek {offer.check} d (4 d = 1 E)
          </small>
        </div>
      )}
      <div className={`balance-col ${!accept ? 'is-on' : ''}`}>
        <b>Odrzucasz (choć raz PRZECIW)</b>
        <span>
          Twoja Estyma: {now} → <b>{ifReject}</b>
          {m.blockBonusThisEra ? ' (premia za blokadę już była w tej epoce)' : ' (+1, jeśli zablokujesz ustawę)'}
        </span>
        <small>{card ? `np. zagrywasz: ${card.name}` : 'brak karty do zagrania'}</small>
      </div>
      <div className="balance-col king">
        <b>Król</b>
        <span>
          tor {s.king.track} → <b>{s.king.track + sure + law.track + 1}</b>
        </span>
        <small>jeśli {law.code} przejdzie i nikt nie zerwie sejmu</small>
      </div>
    </div>
  );
}

function MusterDecision({ s, h, act }: { s: GameState; h: Role; act: (d: Decision) => void }) {
  const ducats = h === 'king' ? s.king.ducats : mag(s, h).ducats;
  const max = maxMuster(s, h, ducats);
  const [n, setN] = useState(0);
  const cost = musterCost(s, h, n);
  const limit = musterLimit(s, h);
  const banners = h === 'king' ? s.king.banners : mag(s, h).banners;
  const upkeepPer = h === 'king' ? KING_UPKEEP_PER : MAGNATE_UPKEEP_PER;
  // Upkeep is paid after sejms 2 and 4 only; the game ends right after sejm 6.
  const upkeepAhead = s.era < 3;
  return (
    <div className="decide">
      <p className="help">
        Kup jawne chorągwie z banku. Masz {ducats} d.{' '}
        {upkeepAhead
          ? `Pamiętaj o żołdzie po sejmie ${s.era * 2} (1 d za każde ${upkeepPer} chorągwie).`
          : 'To ostatnia epoka — żołdu już nie będzie.'}
      </p>
      <div className="stepper">
        <button className="btn" onClick={() => setN(Math.max(0, n - 1))} disabled={n === 0}>
          −
        </button>
        <span className="stepper-val">
          <BannerIcon size={26} /> {n}
        </span>
        <button className="btn" onClick={() => setN(Math.min(max, n + 1))} disabled={n >= max}>
          +
        </button>
        <span className="stepper-cost">
          koszt <DucatIcon size={18} /> {cost}
        </span>
      </div>
      <p className="help muster-effect">
        Kurs: {musterRates(s, h).map(([d, b]) => `${d} d = ${b} ch.`).join(' albo ')}
        {musterRates(s, h).length > 1 ? ' (liczymy najtańszy wariant)' : ''}.
        {Number.isFinite(limit) && ` Ustawa I.3: zaciągiem najwyżej do 12 chorągwi, możesz kupić jeszcze ${limit}.`} Zostanie Ci <b>{ducats - cost} d</b>
        {h !== 'king' && (
          <>
            {' '}
            · Twoja Estyma: {magnateScore(mag(s, h)).total} → <b>{magnateScore({ ...mag(s, h), ducats: ducats - cost }).total}</b> (fundacje 4 d = 1)
          </>
        )}
        {upkeepAhead && (
          <>
            {' '}
            · żołd po epoce za całe wojsko: <b>{upkeep(h, banners + n)} d</b>
          </>
        )}
      </p>
      <button className="btn btn-primary" onClick={() => act({ kind: 'muster', buy: n })}>
        {n ? `Zaciągnij ${n}` : 'Nie zbroję się'}
      </button>
    </div>
  );
}

function DeclareDecision({ s, h, act }: { s: GameState; h: Role; act: (d: Decision) => void }) {
  const info = useMemo(() => {
    const king = strength(s, 'king', { banners: s.king.banners, cardIds: [], ducats: s.king.ducats }).total;
    if (h === 'king') {
      const theirs = activeHouses(s).reduce((a, x) => a + strength(s, x, { banners: mag(s, x).banners, cardIds: [], ducats: 0 }).total, 0);
      return { mine: king, theirs, label: 'jawna siła magnatów (bez ukrytych kart i dukatów)' };
    }
    const m = mag(s, h);
    const ctx = { rokoszanin: true, initiator: true };
    const all = { banners: m.banners, cardIds: committableCards(m, ctx).map((c) => c.id), ducats: m.ducats };
    return { mine: strength(s, h, all, ctx).total + poolStrength(s), theirs: king, label: 'maksymalna siła króla (bez obrońców)' };
  }, [s, h]);
  const chance = Math.round(attackChance(info.mine - info.theirs) * 100);
  return (
    <div className="decide">
      <p className="help">
        {h === 'king'
          ? 'Zamach: atakujesz wszystkich magnatów. Wygrana = absolutum dominium i zwycięstwo. Przegrana = koniec gry i ostatnie miejsce.'
          : 'Rokosz (raz na grę): wszyscy magnaci kładą zakrytą kartę i odkrywają ją naraz. Każdy, kto położył ZA, jest inicjatorem. Wygrana kończy grę i wygrywa najsilniejszy rokoszanin, a inicjatorzy doliczają w tym porównaniu siłę z puli. Przegrana: odpadają wszyscy inicjatorzy.'}
      </p>
      <div className="odds">
        Twoja maks. siła <b>{info.mine}</b>
        {h !== 'king' && ` (w tym ${poolStrength(s)} z puli szlachty)`} vs {info.label} <b>{info.theirs}</b> → orientacyjna szansa <b>{chance}%</b>
      </div>
      <div className="row-buttons">
        <button className="btn btn-danger" onClick={() => act({ kind: 'declare', declare: true })}>
          {h === 'king' ? 'Ogłaszam zamach!' : 'ZA: ogłaszam rokosz'}
        </button>
        <button className="btn btn-ghost" onClick={() => act({ kind: 'declare', declare: false })}>
          {h === 'king' ? 'Nie teraz' : 'PRZECIW: bez rokoszu'}
        </button>
      </div>
    </div>
  );
}

function SideDecision({ s, h, act }: { s: GameState; h: HouseId; act: (d: Decision) => void }) {
  const court = isCourtier(mag(s, h));
  return (
    <div className="decide">
      <p className="help">
        {s.conflict!.initiators.map(roleName).join(' i ')} ogłaszają rokosz. <b>Jeśli wygra</b>, zwycięża najsilniejszy rokoszanin (inicjator dolicza{' '}
        {poolStrength(s)} z puli). Za nim są według Estymy pozostali rokoszanie i neutralni (przyłączenie nie daje premii), a dalej obrońcy króla i król.{' '}
        <b>Jeśli przegra</b>, odpadają inicjatorzy, a przyłączeni tracą zaangażowane siły i 2 Estymy.
      </p>
      <p className="help">Gdy się przyłączysz, w pole idą wszystkie Twoje chorągwie jawne ({mag(s, h).banners}) i posłowie. Karty i dukaty dołożysz w tajemnicy.</p>
      <div className="row-buttons">
        <button className="btn btn-danger" onClick={() => act({ kind: 'side', side: 'join' })}>
          Przyłączam się
        </button>
        <button className="btn" disabled={!court} onClick={() => act({ kind: 'side', side: 'defend' })} title={court ? '' : 'Tylko stronnicy dworu'}>
          Bronię króla (−1 Estymy)
        </button>
        <button className="btn btn-ghost" onClick={() => act({ kind: 'side', side: 'neutral' })}>
          Neutralność
        </button>
      </div>
    </div>
  );
}

function CommitDecision({ s, h, act }: { s: GameState; h: Role; act: (d: Decision) => void }) {
  const c = s.conflict!;
  const ctx = conflictCtx(c, h);
  const auto = bannersAutoCommitted(ctx);
  const isKing = h === 'king';
  const p = isKing ? s.king : mag(s, h);
  const available = isKing ? [] : committableCards(mag(s, h), ctx);
  const [b, setB] = useState(p.banners);
  const [d, setD] = useState(0);
  const [cards, setCards] = useState<string[]>(available.filter((x) => cardBanners(x, ctx) > 0 && x.esteem <= 0).map((x) => x.id));
  const reserve = isKing ? 0 : committedReserve(mag(s, h), { banners: b, cardIds: cards, ducats: 0 }, ctx);
  const maxDucats = p.ducats + reserve;
  const commit = { banners: b, cardIds: cards, ducats: Math.min(d, maxDucats) };
  const st = strength(s, h, commit, ctx);
  return (
    <div className="decide">
      <p className="help">
        Zaangażuj siły w tajemnicy. Tracisz połowę zaangażowanych chorągwi jawnych i wydane dukaty.{' '}
        {ctx.zamachDefense
          ? 'Chorągwie jawne i posłowie bronią się automatycznie. Zaangażowane karty przepadają z dodatnią Estymą, ujemna zostaje. Kto poświęci najwięcej, dostaje po obronie +3 Estymy.'
          : ctx.initiator
            ? 'Jako inicjator możesz użyć kart obcych dworów prosto z ręki. Po przegranej odpadasz z gry, więc nie ma czego oszczędzać.'
            : ctx.rokoszanin
              ? 'Twoje chorągwie jawne i posłowie walczą automatycznie. Po przegranej zaangażowane karty przepadają, a ich ujemna Estyma zostaje.'
              : isKing
                ? ''
                : 'Jako obrońca króla odzyskasz karty razem z niewydaną rezerwą dukatów.'}
      </p>
      <div className="commit-grid">
        {!auto && (
          <label>
            Chorągwie jawne: <b>{b}</b> / {p.banners}
            <input type="range" min={0} max={p.banners} value={b} onChange={(e) => setB(+e.target.value)} />
          </label>
        )}
        <label>
          Dukaty na szybki zaciąg (3 = 1): <b>{commit.ducats}</b> / {maxDucats}
          {reserve > 0 && <small> (najpierw z rezerwy kart: {reserve})</small>}
          <input type="range" min={0} max={maxDucats} step={1} value={commit.ducats} onChange={(e) => setD(+e.target.value)} />
        </label>
      </div>
      {available.length > 0 && (
        <div className="card-pick">
          <span>Karty korzyści do zaangażowania{ctx.initiator ? ' (zagrane i obce dwory z ręki)' : ''}:</span>
          <div className="choice-cards">
            {available.map((x) => (
              <BenefitCardView
                key={x.id}
                card={x}
                size="sm"
                selected={cards.includes(x.id)}
                onClick={() => setCards((v) => (v.includes(x.id) ? v.filter((y) => y !== x.id) : [...v, x.id]))}
              />
            ))}
          </div>
        </div>
      )}
      <div className="odds">
        Siła: chorągwie {st.banners}
        {!isKing && ` + ukryte ${st.hidden}`} + posłowie {st.deputies} + dukaty {st.ducats}
        {isKing ? ` + tor ${st.track}` : ''}
        {st.special ? ` + ${isKing ? 'ustawy' : 'buława'} ${st.special}` : ''} = <b>{st.total}</b>
        {ctx.rokoszanin && ` · rokoszanie razem dostają jeszcze ${poolStrength(s)} z puli`}
        {ctx.initiator && ` · przy wyłanianiu zwycięzcy masz ${st.total + poolStrength(s)}`}
        {ctx.zamachDefense && ` · poświęcenie: ${sacrifice(mag(s, h as HouseId), commit)} E`}
      </div>
      <button className="btn btn-primary" onClick={() => act({ kind: 'commit', commit })}>
        Zaciśnij dłoń
      </button>
    </div>
  );
}
