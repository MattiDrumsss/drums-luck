import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { GameProps } from './common';
import { ChipRow, placeBet, settle, shuffled, sleep } from './common';
import { Bulbs, Icon, SlotSymbol } from './art';
import { fmt } from './state';
import './styles-slot-blackjack.css';

/* ============================================================
   DRUMS LUCK — Slot + Blackjack
   Presentazione identica alla versione Muse: cabinet con leva,
   rulli crema con linee vincenti, tavolo feltro 3D con bot,
   fiches laterali, 1v1 carte coperte / passa telefono / showdown.
   Logica, pagamenti e firme invariati.
   ============================================================ */

/* ================= SLOT ================= */

const SYMBOLS = [
  { id: 'cherry', weight: 22, pay: { 3: 2, 4: 5, 5: 12 } },
  { id: 'lemon', weight: 20, pay: { 3: 2, 4: 6, 5: 15 } },
  { id: 'bell', weight: 16, pay: { 3: 3, 4: 8, 5: 20 } },
  { id: 'star', weight: 14, pay: { 3: 4, 4: 12, 5: 30 } },
  { id: 'gem', weight: 10, pay: { 3: 6, 4: 20, 5: 60 } },
  { id: 'crown', weight: 7, pay: { 3: 10, 4: 40, 5: 150 } },
  { id: 'seven', weight: 5, pay: { 3: 15, 4: 75, 5: 300 } },
  { id: 'wild', weight: 4, pay: { 3: 20, 4: 100, 5: 500 } },
  { id: 'scatter', weight: 2, pay: { 3: 0, 4: 0, 5: 0 } },
] as const;

type SymId = (typeof SYMBOLS)[number]['id'];
const symById = (id: SymId) => SYMBOLS.find((s) => s.id === id)!;

function drawSymbol(): SymId {
  const total = SYMBOLS.reduce((a, s) => a + s.weight, 0);
  let r = Math.random() * total;
  for (const s of SYMBOLS) { r -= s.weight; if (r <= 0) return s.id; }
  return 'cherry';
}

const LINES: number[][] = [
  [0, 0, 0, 0, 0], [1, 1, 1, 1, 1], [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0], [2, 1, 0, 1, 2],
];

interface WinLine { line: number[]; count: number; idx: number }

export function SlotGame(props: GameProps) {
  const [bet, setBet] = useState(50);
  const [grid, setGrid] = useState<SymId[][]>(() =>
    Array.from({ length: 5 }, () => [drawSymbol(), drawSymbol(), drawSymbol()]));
  const [spinning, setSpinning] = useState(false);
  const [auto, setAuto] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [msg, setMsg] = useState('Premi SPIN e incrocia le dita!');
  const [winCells, setWinCells] = useState<Set<string>>(new Set());
  const [winLines, setWinLines] = useState<WinLine[]>([]);
  const [lastWin, setLastWin] = useState(0);
  const [stopped, setStopped] = useState(5);
  const [leverPulled, setLeverPulled] = useState(false);
  const [shake, setShake] = useState(false);
  const busy = useRef(false);
  const autoRef = useRef(false);
  const turboRef = useRef(false);
  const stoppedRef = useRef(5);
  const leverTimer = useRef<number | undefined>(undefined);
  autoRef.current = auto;
  turboRef.current = turbo;

  const spinOnce = async (): Promise<boolean> => {
    if (busy.current) return false;
    const isFree = props.state.freeSpins > 0;
    const wager = isFree ? 0 : bet;
    if (!isFree && !placeBet(props, bet)) { setAuto(false); return false; }
    busy.current = true;
    setSpinning(true);
    setWinCells(new Set());
    setWinLines([]);
    setLastWin(0);
    setShake(false);
    setLeverPulled(true);
    window.clearTimeout(leverTimer.current);
    leverTimer.current = window.setTimeout(() => setLeverPulled(false), 640);
    setMsg(isFree ? `Giro gratis ×2! (${props.state.freeSpins} rimasti)` : 'Rulli in movimento…');
    props.playTone(220, 0.15, 'square');
    props.buzz(30);

    const final: SymId[][] = Array.from({ length: 5 }, () =>
      [drawSymbol(), drawSymbol(), drawSymbol()]);

    // Animazione: simboli casuali (~75ms, blur), i rulli si fermano uno a uno.
    // Turbo: prima colonna 320ms, poi +130ms. Normale: 620ms, poi +300ms.
    const fast = turboRef.current;
    stoppedRef.current = 0;
    setStopped(0);
    const tick = setInterval(() => {
      setGrid((g) => g.map((c, i) =>
        i < stoppedRef.current ? c : [drawSymbol(), drawSymbol(), drawSymbol()]));
    }, 75);
    for (let col = 0; col < 5; col++) {
      await sleep(col === 0 ? (fast ? 320 : 620) : (fast ? 130 : 300));
      stoppedRef.current = col + 1;
      setStopped(col + 1);
      setGrid((g) => g.map((c, i) => (i <= col ? final[i] : c)));
      props.playTone(500 + col * 90, 0.08, 'triangle');
      props.buzz(15);
    }
    clearInterval(tick);
    setGrid(final);

    // Valutazione linee
    let payout = 0;
    const cells = new Set<string>();
    const lines: WinLine[] = [];
    LINES.forEach((line, idx) => {
      const ids = line.map((row, col) => final[col][row]);
      let target: SymId | null = null;
      let count = 0;
      for (const id of ids) {
        if (id === 'scatter') break;
        if (target === null && id !== 'wild') target = id;
        if (id === 'wild' || id === target) count++;
        else break;
      }
      const payId = target ?? 'wild';
      if (count >= 3) {
        const mult = symById(payId).pay[count as 3 | 4 | 5] ?? 0;
        if (mult > 0) {
          payout += Math.round((bet / 5) * mult);
          lines.push({ line, count, idx });
          for (let col = 0; col < count; col++) cells.add(`${col}-${line[col]}`);
        }
      }
    });
    const scatters = final.flat().filter((s) => s === 'scatter').length;
    const jackpotHit = final.every((col) => col[1] === 'seven');
    let jackpotWin = 0;
    if (jackpotHit) { jackpotWin = props.state.jackpot; payout += jackpotWin; }
    if (isFree) payout *= 2;
    setWinCells(cells);
    setWinLines(lines);
    setLastWin(payout);
    if (payout >= bet * 8 && payout > 0) setShake(true);

    props.apply((d) => {
      d.jackpot = jackpotHit ? 50000 : d.jackpot + Math.max(1, Math.round(bet * 0.02));
      if (isFree) d.freeSpins = Math.max(0, d.freeSpins - 1);
      if (scatters >= 3) d.freeSpins += scatters * 3;
    });
    settle(props, 'slot', 'Slot', wager, payout,
      jackpotHit ? `JACKPOT ${fmt(jackpotWin)}!` : payout > 0 ? `Vincita ${fmt(payout)}` : 'Nessuna linea');

    if (jackpotHit) setMsg(`JACKPOT! Hai vinto ${fmt(jackpotWin)} coins!`);
    else if (scatters >= 3) setMsg(`${scatters} Scatter: +${scatters * 3} giri gratis ×2! Vincita ${fmt(payout)}`);
    else if (payout > 0) setMsg(`Hai vinto ${fmt(payout)} coins!`);
    else setMsg('Niente questa volta. Riprova!');
    if (payout > 0) { props.playTone(880, 0.2, 'triangle'); props.playTone(1320, 0.3, 'triangle', 0.12); }

    setSpinning(false);
    busy.current = false;
    return true;
  };

  useEffect(() => {
    if (!auto || spinning) return;
    const t = setTimeout(() => { if (autoRef.current) void spinOnce(); }, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, spinning, props.state.balance, props.state.freeSpins]);

  return (
    <section className="game sb-slot">
      {/* Riga compatta: Turbo + jackpot */}
      <div className="sb-slot-top">
        <button
          type="button"
          className={`sb-turbo ${turbo ? 'sb-turbo-on' : ''}`}
          aria-pressed={turbo}
          onClick={() => setTurbo((t) => !t)}
        >
          <svg viewBox="0 0 24 24" className="sb-bolt" aria-hidden="true" focusable="false">
            <path d="M13 2 L4.5 13.5 L10 13.5 L8.6 22 L19 9.6 L13.4 9.6 Z" fill="currentColor" />
          </svg>
          TURBO
        </button>
        <span className="sb-slot-top-jackpot">
          <Icon name="crown" size={16} />
          <span className="sb-slot-top-jackpot-label">JACKPOT</span>
          <strong>{fmt(props.state.jackpot)}</strong>
        </span>
      </div>

      <div className="sb-cabinet-row">
        <div className={`sb-cabinet ${shake ? 'sb-cabinet-shake' : ''}`}>
          <Bulbs count={14} />
          <div className="sb-logo-text sb-slot-logo">DRUMS LUCK</div>
          <div className="sb-jackpot-pill">
            <span className="sb-jackpot-label">JACKPOT PROGRESSIVO</span>
            <strong className="sb-jackpot-amount">{fmt(props.state.jackpot)}</strong>
          </div>
          {props.state.freeSpins > 0 && (
            <div className="sb-free-pill" role="status">
              🎁 {props.state.freeSpins} GRATIS ×2
            </div>
          )}
          <div className="sb-reels-wrap">
            <div className="sb-reels">
              {grid.map((col, c) => (
                <div
                  className={[
                    'sb-reel-col',
                    spinning && c >= stopped ? 'sb-reel-spinning' : '',
                    spinning && c < stopped ? 'sb-reel-stopped' : '',
                  ].join(' ')}
                  key={c}
                >
                  {col.map((id, r) => (
                    <div
                      key={r}
                      className={`sb-reel-cell ${winCells.has(`${c}-${r}`) ? 'sb-reel-win' : ''}`}
                    >
                      <span className="sb-reel-symbol">
                        <SlotSymbol id={id} />
                      </span>
                    </div>
                  ))}
                </div>
              ))}
              {winLines.length > 0 && (
                <svg
                  className="sb-win-lines"
                  viewBox="0 0 500 300"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  focusable="false"
                >
                  {winLines.map(({ line, count, idx }) => (
                    <polyline
                      key={idx}
                      className={idx % 2 ? 'sb-win-line sb-win-line-alt' : 'sb-win-line'}
                      points={line
                        .slice(0, count)
                        .map((row, col) => `${50 + col * 100},${50 + row * 100}`)
                        .join(' ')}
                    />
                  ))}
                </svg>
              )}
            </div>
          </div>
        </div>

        {/* Leva cliccabile */}
        <button
          type="button"
          aria-label="Tira la leva per girare"
          className="sb-lever"
          disabled={spinning}
          onClick={() => void spinOnce()}
        >
          <span className={`sb-lever-arm ${leverPulled ? 'sb-lever-pulled' : ''}`}>
            <span className="sb-lever-ball" aria-hidden="true" />
            <span className="sb-lever-rod" aria-hidden="true" />
          </span>
          <span className="sb-lever-base" aria-hidden="true" />
        </button>
      </div>

      <p className={`sb-slot-msg ${lastWin > 0 ? 'sb-msg-win' : ''}`} role="status">{msg}</p>

      {/* Display SALDO / VINCITA / PUNTATA */}
      <div className="sb-displays">
        <div className="sb-display">
          <span className="sb-display-label">SALDO</span>
          <strong className="sb-display-value sb-value-gold">{fmt(props.state.balance)}</strong>
        </div>
        <div className="sb-display">
          <span className="sb-display-label">VINCITA</span>
          <strong className={`sb-display-value ${lastWin > 0 ? 'sb-value-green' : 'sb-value-dim'}`}>
            {fmt(lastWin)}
          </strong>
        </div>
        <div className="sb-display sb-display-bet">
          <button
            type="button"
            className="sb-step-btn"
            aria-label="Diminuisci puntata"
            disabled={spinning || bet <= 10}
            onClick={() => setBet((b) => Math.max(10, b - 10))}
          >
            −
          </button>
          <span className="sb-display-center">
            <span className="sb-display-label">PUNTATA</span>
            <strong className="sb-display-value sb-value-white">{fmt(bet)}</strong>
          </span>
          <button
            type="button"
            className="sb-step-btn"
            aria-label="Aumenta puntata"
            disabled={spinning || bet >= 500}
            onClick={() => setBet((b) => Math.min(500, b + 10))}
          >
            +
          </button>
        </div>
      </div>

      <ChipRow value={bet} onChange={setBet} disabled={spinning} />

      <div className="sb-slot-actions">
        <button
          type="button"
          className={`sb-btn sb-btn-auto ${auto ? 'sb-btn-auto-on' : ''}`}
          aria-pressed={auto}
          onClick={() => setAuto((a) => !a)}
        >
          {auto ? 'STOP' : 'AUTO'}
        </button>
        <button
          type="button"
          className="sb-btn sb-btn-spin"
          disabled={spinning}
          onClick={() => void spinOnce()}
        >
          {props.state.freeSpins > 0 ? 'GRATIS' : 'SPIN'}
        </button>
        <button
          type="button"
          className="sb-btn sb-btn-maxbet"
          disabled={spinning}
          onClick={() => setBet(500)}
        >
          MAX BET
        </button>
      </div>
    </section>
  );
}

/* ================= BLACKJACK ================= */

interface Card { rank: string; suit: string; value: number }
const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS: Array<[string, number]> = [
  ['A', 11], ['2', 2], ['3', 3], ['4', 4], ['5', 5], ['6', 6], ['7', 7],
  ['8', 8], ['9', 9], ['10', 10], ['J', 10], ['Q', 10], ['K', 10],
];

function newDeck(): Card[] {
  const deck: Card[] = [];
  for (let d = 0; d < 4; d++)
    for (const suit of SUITS)
      for (const [rank, value] of RANKS) deck.push({ rank, suit, value });
  return shuffled(deck);
}

function handValue(cards: Card[]): { total: number; soft: boolean } {
  let total = cards.reduce((a, c) => a + c.value, 0);
  let aces = cards.filter((c) => c.rank === 'A').length;
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return { total, soft: aces > 0 && total <= 21 };
}

/* ---------- Carta da gioco (flip 3D, ventaglio, entrata in volo) ---------- */

const PIPS: Record<string, Array<[number, number]>> = {
  '2': [[50, 20], [50, 80]],
  '3': [[50, 20], [50, 50], [50, 80]],
  '4': [[30, 20], [70, 20], [30, 80], [70, 80]],
  '5': [[30, 20], [70, 20], [50, 50], [30, 80], [70, 80]],
  '6': [[30, 20], [70, 20], [30, 50], [70, 50], [30, 80], [70, 80]],
  '7': [[30, 18], [70, 18], [50, 34], [30, 50], [70, 50], [30, 82], [70, 82]],
  '8': [[30, 18], [70, 18], [30, 39], [70, 39], [30, 61], [70, 61], [30, 82], [70, 82]],
  '9': [[30, 16], [70, 16], [30, 38], [70, 38], [50, 50], [30, 62], [70, 62], [30, 84], [70, 84]],
  '10': [[30, 15], [70, 15], [50, 27], [30, 38], [70, 38], [30, 62], [70, 62], [50, 73], [30, 85], [70, 85]],
};

function PlayingCard({
  card, hidden, index = 0, total = 1,
}: {
  card?: Card;
  hidden?: boolean;
  index?: number;
  total?: number;
}) {
  const fan = (index - (total - 1) / 2) * 5.5;
  const lift = Math.abs(index - (total - 1) / 2) * 3;
  const style = {
    '--sb-fan': `${fan}deg`,
    '--sb-lift': `${lift}px`,
    animationDelay: `${index * 90}ms`,
    zIndex: index + 1,
  } as CSSProperties;

  const covered = hidden || !card;
  const red = card ? card.suit === '♥' || card.suit === '♦' : false;
  const face = card ? card.rank === 'J' || card.rank === 'Q' || card.rank === 'K' : false;
  const ace = card?.rank === 'A';
  return (
    <div
      className="sb-card"
      style={style}
      aria-label={covered || !card ? 'Carta coperta' : `${card.rank} di ${card.suit}`}
    >
      <div className={`sb-card-flip ${covered ? 'sb-card-flip-back' : ''}`}>
        <div className="sb-card-face sb-card-back" aria-hidden="true" />
        {!covered && card && (
        <div className={`sb-card-face sb-card-front ${red ? 'sb-card-red' : 'sb-card-black'}`}>
          <span className="sb-card-corner">
            <span className="sb-card-rank">{card.rank}</span>
            <span className="sb-card-suit">{card.suit}</span>
          </span>
          {ace && <span className="sb-card-ace" aria-hidden="true">{card.suit}</span>}
          {face && (
            <span className={`sb-card-figure ${red ? 'sb-figure-red' : 'sb-figure-violet'}`} aria-hidden="true">
              <span className="sb-figure-letter">{card.rank}</span>
              <span className="sb-figure-suit">{card.suit}</span>
            </span>
          )}
          {!ace && !face && (
            <span className="sb-card-pips" aria-hidden="true">
              {(PIPS[card.rank] ?? []).map(([x, y], i) => (
                <span
                  key={i}
                  className="sb-pip"
                  style={{ left: `${x}%`, top: `${y}%` } as CSSProperties}
                >
                  {card.suit}
                </span>
              ))}
            </span>
          )}
          <span className="sb-card-corner sb-card-corner-flip">
            <span className="sb-card-rank">{card.rank}</span>
            <span className="sb-card-suit">{card.suit}</span>
          </span>
        </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Badge totale ---------- */

function TotalBadge({
  text, kind,
}: {
  text: string;
  kind?: 'gold' | 'bust' | 'active' | 'covered' | 'plain';
}) {
  return <span className={`sb-total-badge sb-badge-${kind ?? 'plain'}`}>{text}</span>;
}

function badgeKind(total: number, active: boolean): 'gold' | 'bust' | 'active' | 'plain' {
  if (total > 21) return 'bust';
  if (total === 21) return 'gold';
  if (active) return 'active';
  return 'plain';
}

/* ---------- Mano sul tavolo ---------- */

function HandGroup({
  label, cards, hiddenFrom, active, dim, win, sizeClass, badgeText, badgeTone,
}: {
  label: string;
  cards: Card[];
  /** Indice da cui le carte restano coperte (es. carta del banco / avversario). */
  hiddenFrom?: number;
  active?: boolean;
  dim?: boolean;
  win?: boolean;
  sizeClass: string;
  badgeText: string;
  badgeTone?: 'gold' | 'bust' | 'active' | 'covered' | 'plain';
}) {
  return (
    <div
      className={[
        'sb-hand',
        sizeClass,
        active ? 'sb-hand-active' : '',
        dim ? 'sb-hand-dim' : '',
        win ? 'sb-hand-win' : '',
      ].join(' ')}
    >
      <div className="sb-hand-head">
        <span className="sb-hand-label">{label}</span>
        <TotalBadge text={badgeText} kind={badgeTone} />
      </div>
      <div className="sb-card-row">
        {cards.length === 0 && <span className="sb-hand-empty" aria-hidden="true" />}
        {cards.map((c, i) => (
          <PlayingCard
            key={`${c.rank}${c.suit}-${i}`}
            card={c}
            hidden={hiddenFrom !== undefined && i >= hiddenFrom}
            index={i}
            total={cards.length}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------- Bot croupier (SVG inline) ---------- */

function BotCroupier() {
  return (
    <div className="sb-bot" aria-hidden="true">
      <svg viewBox="0 0 64 64" className="sb-bot-svg" focusable="false">
        <defs>
          <linearGradient id="sb-bot-metal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4f7ff" />
            <stop offset="0.35" stopColor="#aebdd2" />
            <stop offset="0.65" stopColor="#5d6d86" />
            <stop offset="1" stopColor="#2c3850" />
          </linearGradient>
          <linearGradient id="sb-bot-visor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b2b4a" />
            <stop offset="1" stopColor="#050a18" />
          </linearGradient>
          <linearGradient id="sb-bot-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff3b0" />
            <stop offset="0.55" stopColor="#ffd23f" />
            <stop offset="1" stopColor="#e08a00" />
          </linearGradient>
          <linearGradient id="sb-bot-pink" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffc2e2" />
            <stop offset="0.55" stopColor="#ff2e9a" />
            <stop offset="1" stopColor="#a30f5c" />
          </linearGradient>
        </defs>
        {/* antenna */}
        <path d="M32 4 L32 11" stroke="#8d9bb3" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="32" cy="4" r="3" fill="url(#sb-bot-pink)" stroke="#fff3b0" strokeWidth="1" />
        {/* orecchie / cuffie */}
        <rect x="3" y="24" width="7" height="16" rx="3.5" fill="url(#sb-bot-metal)" stroke="#1c2740" strokeWidth="1.2" />
        <rect x="54" y="24" width="7" height="16" rx="3.5" fill="url(#sb-bot-metal)" stroke="#1c2740" strokeWidth="1.2" />
        <circle cx="6.5" cy="32" r="2" fill="#22d3ee" />
        <circle cx="57.5" cy="32" r="2" fill="#22d3ee" />
        {/* testa metallo */}
        <rect x="9" y="10" width="46" height="40" rx="13" fill="url(#sb-bot-metal)" stroke="#1c2740" strokeWidth="1.6" />
        <ellipse cx="22" cy="16" rx="9" ry="3.4" fill="#fff" opacity="0.55" transform="rotate(-14 22 16)" />
        {/* visiera scura */}
        <rect x="14" y="19" width="36" height="17" rx="8.5" fill="url(#sb-bot-visor)" stroke="#22d3ee" strokeOpacity="0.55" strokeWidth="1.2" />
        {/* occhi ciano che sbattono */}
        <ellipse className="sb-bot-eye" cx="25" cy="27.5" rx="3.4" ry="4.6" fill="#22d3ee" />
        <ellipse className="sb-bot-eye" cx="39" cy="27.5" rx="3.4" ry="4.6" fill="#22d3ee" />
        <circle cx="26.2" cy="25.8" r="1.1" fill="#e0fbff" />
        <circle cx="40.2" cy="25.8" r="1.1" fill="#e0fbff" />
        {/* bocca oro */}
        <rect x="24" y="41" width="16" height="5.4" rx="2.7" fill="url(#sb-bot-gold)" stroke="#9c5a00" strokeWidth="1" />
        <path d="M28 41.6 L28 45.8 M32 41.6 L32 45.8 M36 41.6 L36 45.8" stroke="#9c5a00" strokeWidth="1.1" />
        {/* collo + papillon rosa */}
        <rect x="27" y="50" width="10" height="4" rx="2" fill="#39465c" />
        <path d="M32 57 L19 51.5 L19 62.5 Z" fill="url(#sb-bot-pink)" stroke="#7f0d47" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M32 57 L45 51.5 L45 62.5 Z" fill="url(#sb-bot-pink)" stroke="#7f0d47" strokeWidth="1.1" strokeLinejoin="round" />
        <circle cx="32" cy="57" r="3.4" fill="url(#sb-bot-gold)" stroke="#9c5a00" strokeWidth="1.1" />
      </svg>
    </div>
  );
}

/* ---------- Sabot (alto a destra) ---------- */

function Shoe() {
  return (
    <div className="sb-shoe" aria-hidden="true">
      <span className="sb-shoe-card sb-shoe-card-1" />
      <span className="sb-shoe-card sb-shoe-card-2" />
      <span className="sb-shoe-body" />
    </div>
  );
}

/* ---------- Pila di fiches laterale ---------- */

const CHIP_COLORS: Array<[number, string]> = [
  [1000, 'sb-chipc-1000'],
  [500, 'sb-chipc-500'],
  [250, 'sb-chipc-250'],
  [100, 'sb-chipc-100'],
  [50, 'sb-chipc-50'],
  [25, 'sb-chipc-25'],
  [10, 'sb-chipc-10'],
];

function chipColorClass(amount: number): string {
  for (const [value, cls] of CHIP_COLORS) if (amount >= value) return cls;
  return 'sb-chipc-10';
}

function ChipPile({
  amount, label, side, tone,
}: {
  amount: number;
  label: string;
  side: 'left' | 'right';
  tone: 'gold' | 'cyan';
}) {
  const layers = amount >= 500 ? 5 : amount >= 250 ? 4 : amount >= 100 ? 4 : amount >= 50 ? 3 : 3;
  return (
    <div
      className={`sb-pile sb-pile-${side}`}
      aria-label={`${label}: ${fmt(amount)}`}
    >
      <div className="sb-pile-base" aria-hidden="true">
        <div key={amount} className="sb-pile-stack">
          {Array.from({ length: layers }, (_, i) => (
            <span
              key={i}
              className={`sb-pile-chip ${chipColorClass(amount)}`}
              style={{ bottom: `${i * 5}px` } as CSSProperties}
            />
          ))}
        </div>
      </div>
      <span className={`sb-pile-label sb-pile-label-${tone}`}>
        {label} {fmt(amount)}
      </span>
    </div>
  );
}

/* ---------- Tavolo feltro ---------- */

function BjTable({
  children, betAmount, payAmount, showBot,
}: {
  children: React.ReactNode;
  betAmount: number;
  payAmount: number;
  showBot?: boolean;
}) {
  return (
    <div className="sb-table-wrap">
      <div className="sb-table">
        <span className="sb-table-ring" aria-hidden="true" />
        <span className="sb-table-center" aria-hidden="true" />
        {showBot && <BotCroupier />}
        <Shoe />
        <ChipPile amount={betAmount} label="PUNTATA" side="left" tone="cyan" />
        <ChipPile amount={payAmount} label="PAGA" side="right" tone="gold" />
        <div className="sb-table-hands">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Riga puntata Min / importo / MAX ---------- */

function BetAdjustRow({
  bet, setBet, min, max, disabled,
}: {
  bet: number;
  setBet: (v: number) => void;
  min: number;
  max: number;
  disabled?: boolean;
}) {
  return (
    <div className="sb-bet-row">
      <button
        type="button"
        className="sb-bet-mini"
        disabled={disabled}
        onClick={() => setBet(min)}
      >
        Min
      </button>
      <span className="sb-bet-amount">
        <span className="sb-bet-amount-label">PUNTATA</span>
        <strong>{fmt(bet)}</strong>
      </span>
      <button
        type="button"
        className="sb-bet-mini"
        disabled={disabled}
        onClick={() => setBet(max)}
      >
        MAX
      </button>
    </div>
  );
}

/* ---------- Pulsante FINE PARTITA (due tocchi) ---------- */

function EndGameButton({
  confirm, onTap, onCancel,
}: {
  confirm: boolean;
  onTap: () => void;
  onCancel: () => void;
}) {
  if (!confirm) {
    return (
      <button type="button" className="sb-btn sb-btn-end" onClick={onTap}>
        FINE PARTITA
      </button>
    );
  }
  return (
    <span className="sb-end-confirm">
      <button type="button" className="sb-btn sb-btn-continue" onClick={onCancel}>
        CONTINUA
      </button>
      <button type="button" className="sb-btn sb-btn-end sb-btn-end-confirm" onClick={onTap}>
        SÌ, FINISCI
      </button>
    </span>
  );
}

type BjPhase = 'bet' | 'player' | 'dealer' | 'done';

export function BlackjackGame(props: GameProps) {
  const [mode, setMode] = useState<'bot' | 'duo'>('bot');
  const [bet, setBet] = useState(50);
  const [phase, setPhase] = useState<BjPhase>('bet');
  const [deck, setDeck] = useState<Card[]>([]);
  const [player, setPlayer] = useState<Card[]>([]);
  const [dealer, setDealer] = useState<Card[]>([]);
  const [split, setSplit] = useState<Card[] | null>(null);
  const [activeHand, setActiveHand] = useState<0 | 1>(0);
  const [handBets, setHandBets] = useState<[number, number]>([0, 0]);
  const [msg, setMsg] = useState('Punta e premi DISTRIBUISCI.');
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [lastPayout, setLastPayout] = useState(0);
  const [result, setResult] = useState<'win' | 'lose' | 'push' | null>(null);
  const deckRef = useRef<Card[]>([]);

  const draw = (): Card => {
    if (deckRef.current.length < 15) deckRef.current = newDeck();
    return deckRef.current.pop()!;
  };

  const finishHand = async (playerHands: Card[][], bets: [number, number], dealerCards: Card[]) => {
    setPhase('dealer');
    setMsg('Il banco scopre le carte…');
    let d = [...dealerCards];
    setDealer(d);
    await sleep(700);
    while (handValue(d).total < 17) {
      d = [...d, draw()];
      setDealer(d);
      props.playTone(400, 0.1, 'triangle');
      await sleep(650);
    }
    const dv = handValue(d).total;
    let payout = 0;
    let wagered = 0;
    const parts: string[] = [];
    playerHands.forEach((hand, i) => {
      const b = bets[i];
      if (!b) return;
      wagered += b;
      const pv = handValue(hand).total;
      const natural = hand.length === 2 && pv === 21;
      if (pv > 21) parts.push(`Mano ${i + 1}: sballato`);
      else if (natural && dv !== 21) { payout += b + Math.round(b * 1.5); parts.push(`Mano ${i + 1}: BLACKJACK 3:2!`); }
      else if (dv > 21 || pv > dv) { payout += b * 2; parts.push(`Mano ${i + 1}: vinci`); }
      else if (pv === dv) { payout += b; parts.push(`Mano ${i + 1}: pari`); }
      else parts.push(`Mano ${i + 1}: banco vince`);
    });
    settle(props, 'blackjack', 'Blackjack', wagered, payout, parts.join(' · '));
    setLastPayout(payout);
    setResult(payout > wagered ? 'win' : payout === wagered ? 'push' : 'lose');
    setMsg(`${parts.join(' · ')} — Banco ${dv > 21 ? 'sballa (' + dv + ')' : dv}. ${payout > wagered ? `+${fmt(payout - wagered)} coins!` : payout === wagered ? 'Puntata restituita.' : 'Hai perso la puntata.'}`);
    setPhase('done');
  };

  const deal = async () => {
    if (!placeBet(props, bet)) return;
    deckRef.current = deck.length > 40 ? deck : newDeck();
    const p = [draw(), draw()];
    const d = [draw(), draw()];
    setDeck(deckRef.current);
    setPlayer(p); setDealer(d); setSplit(null); setActiveHand(0);
    setHandBets([bet, 0]);
    setConfirmEnd(false);
    setLastPayout(0);
    setResult(null);
    props.playTone(600, 0.08, 'triangle'); props.playTone(700, 0.08, 'triangle', 0.1);
    if (handValue(p).total === 21) {
      setMsg('BLACKJACK!');
      await sleep(600);
      void finishHand([p], [bet, 0], d);
    } else {
      setPhase('player');
      setMsg(`Hai ${handValue(p).total}. Carta o stai?`);
    }
  };

  const currentHand = activeHand === 0 ? player : (split ?? []);
  const setCurrentHand = (cards: Card[]) => {
    if (activeHand === 0) setPlayer(cards); else setSplit(cards);
  };

  const advance = (hands: [Card[], Card[] | null], bets: [number, number]) => {
    if (activeHand === 0 && hands[1]) {
      setActiveHand(1);
      setMsg(`Seconda mano: hai ${handValue(hands[1]).total}.`);
    } else {
      void finishHand(hands[1] ? [hands[0], hands[1]] : [hands[0]], bets, dealer);
    }
  };

  const hit = () => {
    const cards = [...currentHand, draw()];
    setCurrentHand(cards);
    props.playTone(550, 0.08, 'triangle');
    const v = handValue(cards).total;
    if (v > 21) {
      setMsg(`Sballato con ${v}!`);
      const hands: [Card[], Card[] | null] = activeHand === 0 ? [cards, split] : [player, cards];
      setTimeout(() => advance(hands, handBets), 700);
    } else if (v === 21) {
      setMsg('21!');
      const hands: [Card[], Card[] | null] = activeHand === 0 ? [cards, split] : [player, cards];
      setTimeout(() => advance(hands, handBets), 600);
    } else setMsg(`Hai ${v}.`);
  };

  const stand = () => {
    const hands: [Card[], Card[] | null] = [player, split];
    advance(hands, handBets);
  };

  const double = () => {
    const b = handBets[activeHand];
    if (!placeBet(props, b)) return;
    const bets: [number, number] = [...handBets];
    bets[activeHand] = b * 2;
    setHandBets(bets);
    const cards = [...currentHand, draw()];
    setCurrentHand(cards);
    setMsg(`Raddoppio! Hai ${handValue(cards).total}.`);
    const hands: [Card[], Card[] | null] = activeHand === 0 ? [cards, split] : [player, cards];
    setTimeout(() => advance(hands, bets), 800);
  };

  const doSplit = () => {
    if (player.length !== 2 || player[0].value !== player[1].value || split) return;
    if (!placeBet(props, bet)) return;
    const h1 = [player[0], draw()];
    const h2 = [player[1], draw()];
    setPlayer(h1); setSplit(h2); setActiveHand(0);
    setHandBets([bet, bet]);
    setMsg(`Diviso! Prima mano: ${handValue(h1).total}.`);
  };

  const endGame = () => {
    if (!confirmEnd) { setConfirmEnd(true); return; }
    if (phase === 'player' || phase === 'dealer') {
      const refund = handBets[0] + handBets[1];
      if (refund > 0) {
        props.apply((d) => { d.balance += refund; });
        props.toast(`Partita finita: puntata di ${fmt(refund)} coins restituita.`);
      }
    }
    setPhase('bet'); setPlayer([]); setDealer([]); setSplit(null);
    setHandBets([0, 0]); setConfirmEnd(false);
    setLastPayout(0); setResult(null);
    setMsg('Punta e premi DISTRIBUISCI.');
  };

  const dealerShown = phase === 'bet' ? [] : dealer;
  const dealerTotal = phase === 'player'
    ? handValue(dealer.slice(0, 1)).total
    : handValue(dealer).total;
  const tableBet = handBets[0] + handBets[1] || bet;
  const tablePay = phase === 'done' ? lastPayout : tableBet * 2;
  const bjStats = props.state.stats.blackjack;

  const handWon = (hand: Card[]): boolean => {
    if (phase !== 'done' || hand.length === 0) return false;
    const pv = handValue(hand).total;
    const dv = handValue(dealer).total;
    return pv <= 21 && (dv > 21 || pv > dv);
  };
  const dealerWon = phase === 'done' && dealer.length > 0
    && handValue(dealer).total <= 21
    && !handWon(player) && !(split && handWon(split))
    && result === 'lose';

  return (
    <section className="game sb-bj">
      <div className="sb-bj-head">
        <h2 className="sb-logo-text sb-bj-title">BLACKJACK</h2>
        <div className="sb-mode-seg" role="group" aria-label="Modalità">
          <button
            type="button"
            className={`sb-mode-btn sb-mode-bot ${mode === 'bot' ? 'sb-mode-on' : ''}`}
            aria-pressed={mode === 'bot'}
            onClick={() => setMode('bot')}
          >
            Bot
          </button>
          <button
            type="button"
            className={`sb-mode-btn sb-mode-duo ${mode === 'duo' ? 'sb-mode-on' : ''}`}
            aria-pressed={mode === 'duo'}
            onClick={() => setMode('duo')}
          >
            1v1
          </button>
        </div>
      </div>

      {mode === 'duo' ? <BlackjackDuo props={props} /> : (
        <>
          <div className="sb-bj-pills">
            <span className="sb-pill sb-pill-gold">
              <Icon name="coins" size={16} />
              Saldo <strong>{fmt(props.state.balance)}</strong>
            </span>
            <span className="sb-pill">
              Mani <strong>{fmt(bjStats.played)}</strong>
              <span className="sb-pill-sep" aria-hidden="true">·</span>
              Vinte <strong>{fmt(bjStats.won)}</strong>
            </span>
          </div>

          <BjTable betAmount={tableBet} payAmount={tablePay} showBot>
            <HandGroup
              label="BANCO"
              cards={dealerShown}
              hiddenFrom={phase === 'player' ? 1 : undefined}
              win={dealerWon}
              sizeClass="sb-hand-dealer"
              badgeText={dealerShown.length === 0
                ? '—'
                : phase === 'player'
                  ? `${dealerTotal} + ?`
                  : `${dealerTotal}`}
              badgeTone={dealerShown.length === 0
                ? 'plain'
                : badgeKind(dealerTotal, false)}
            />
            {split ? (
              <div className="sb-split-row">
                <HandGroup
                  label="MANO 1"
                  cards={player}
                  active={phase === 'player' && activeHand === 0}
                  dim={phase === 'player' && activeHand !== 0}
                  win={handWon(player)}
                  sizeClass="sb-hand-split"
                  badgeText={`${handValue(player).total}`}
                  badgeTone={badgeKind(handValue(player).total, phase === 'player' && activeHand === 0)}
                />
                <HandGroup
                  label="MANO 2"
                  cards={split}
                  active={phase === 'player' && activeHand === 1}
                  dim={phase === 'player' && activeHand !== 1}
                  win={handWon(split)}
                  sizeClass="sb-hand-split"
                  badgeText={`${handValue(split).total}`}
                  badgeTone={badgeKind(handValue(split).total, phase === 'player' && activeHand === 1)}
                />
              </div>
            ) : (
              <HandGroup
                label="TU"
                cards={player}
                active={phase === 'player'}
                win={handWon(player)}
                sizeClass="sb-hand-player"
                badgeText={player.length === 0 ? '—' : `${handValue(player).total}`}
                badgeTone={player.length === 0
                  ? 'plain'
                  : badgeKind(handValue(player).total, phase === 'player')}
              />
            )}
          </BjTable>

          <p
            className={`sb-status ${result === 'win' ? 'sb-status-win' : result === 'lose' ? 'sb-status-lose' : ''}`}
            role="status"
          >
            {msg}
          </p>

          <div className="sb-controls">
            {(phase === 'bet' || phase === 'done') && (
              <>
                <BetAdjustRow bet={bet} setBet={setBet} min={10} max={1000} />
                <ChipRow
                  value={bet}
                  onChange={setBet}
                  chips={[10, 25, 50, 100, 250, 500, 1000]}
                />
                <div className="sb-action-row">
                  <button
                    type="button"
                    className="sb-btn sb-btn-deal"
                    onClick={() => void deal()}
                  >
                    {phase === 'done' ? 'RIGIOCA' : 'DISTRIBUISCI'} · {fmt(bet)}
                  </button>
                  <EndGameButton
                    confirm={confirmEnd}
                    onTap={endGame}
                    onCancel={() => setConfirmEnd(false)}
                  />
                </div>
              </>
            )}
            {phase === 'player' && (
              <>
                <div className="sb-action-grid">
                  <button type="button" className="sb-btn sb-btn-hit" onClick={hit}>CARTA</button>
                  <button type="button" className="sb-btn sb-btn-stand" onClick={stand}>STAI</button>
                  <button
                    type="button"
                    className="sb-btn sb-btn-double"
                    onClick={double}
                    disabled={currentHand.length !== 2}
                  >
                    RADDOPPIA
                  </button>
                  <button
                    type="button"
                    className="sb-btn sb-btn-split"
                    onClick={doSplit}
                    disabled={!!split || player.length !== 2 || player[0]?.value !== player[1]?.value}
                  >
                    DIVIDI
                  </button>
                </div>
                <div className="sb-action-row sb-action-row-end">
                  <EndGameButton
                    confirm={confirmEnd}
                    onTap={endGame}
                    onCancel={() => setConfirmEnd(false)}
                  />
                </div>
              </>
            )}
            {phase === 'dealer' && (
              <div className="sb-action-row sb-action-row-end">
                <EndGameButton
                  confirm={confirmEnd}
                  onTap={endGame}
                  onCancel={() => setConfirmEnd(false)}
                />
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

/* Blackjack 1v1 sullo stesso telefono: carte coperte fino allo showdown. */
function BlackjackDuo({ props }: { props: GameProps }) {
  const [names, setNames] = useState<[string, string]>(['Giocatore 1', 'Giocatore 2']);
  const [stacks, setStacks] = useState<[number, number]>([1000, 1000]);
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const [bank, setBank] = useState<0 | 1>(0);
  const [step, setStep] = useState<'setup' | 'pass' | 'peek' | 'play' | 'showdown' | 'done'>('setup');
  const [turn, setTurn] = useState<0 | 1>(1);
  const [hands, setHands] = useState<[Card[], Card[]]>([[], []]);
  const [bet, setBet] = useState(50);
  const [msg, setMsg] = useState('1.000 chips a testa, ruoli alternati. Le carte restano coperte fino allo showdown!');
  const [revealed, setRevealed] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [winner, setWinner] = useState<0 | 1 | null>(null);
  const deckRef = useRef<Card[]>([]);
  const draw = (): Card => {
    if (deckRef.current.length < 15) deckRef.current = newDeck();
    return deckRef.current.pop()!;
  };
  const challenger = (bank === 0 ? 1 : 0) as 0 | 1;

  const startRound = () => {
    if (stacks[challenger] < bet) { props.toast(`${names[challenger]} non ha abbastanza chips.`); return; }
    deckRef.current = newDeck();
    setHands([[draw(), draw()], [draw(), draw()]]);
    setStacks((s) => { const n: [number, number] = [...s]; n[challenger] -= bet; return n; });
    setTurn(challenger);
    setStep('pass');
    setRevealed(false);
    setWinner(null);
    setConfirmEnd(false);
    setMsg(`Passa il telefono a ${names[challenger]}.`);
  };

  const hit = () => {
    const cards = [...hands[turn], draw()];
    const nh: [Card[], Card[]] = turn === 0 ? [cards, hands[1]] : [hands[0], cards];
    setHands(nh);
    if (handValue(cards).total > 21) {
      setMsg(`Sballato! Passa il telefono.`);
      setTimeout(() => nextTurn(nh), 900);
    }
  };

  const nextTurn = (h: [Card[], Card[]]) => {
    setRevealed(false);
    if (turn === challenger) {
      setTurn(bank);
      setStep('pass');
      setMsg(`Passa il telefono a ${names[bank]} (banco).`);
    } else {
      setStep('showdown');
      setMsg('Mano finita. Guardate insieme e toccate SHOWDOWN.');
      void h;
    }
  };

  const showdown = () => {
    const cv = handValue(hands[challenger]).total;
    const bv = handValue(hands[bank]).total;
    let winner: 0 | 1 | null = null;
    if (cv > 21) winner = bank;
    else if (bv > 21 || cv > bv) winner = challenger;
    else if (bv > cv) winner = bank;
    setWinner(winner);
    setStacks((s) => {
      const n: [number, number] = [...s];
      if (winner === challenger) n[challenger] += bet * 2;
      else if (winner === null) n[challenger] += bet;
      else n[bank] += bet;
      return n;
    });
    if (winner !== null) setScore((s) => { const n: [number, number] = [...s]; n[winner] += 1; return n; });
    setMsg(winner === null
      ? `PARI ${cv} a ${bv}: puntata restituita.`
      : `${names[winner]} vince ${cv} a ${bv}!`);
    setStep('done');
    props.apply((d) => {
      d.stats.blackjack.played += 1;
      d.xp += 5;
      d.history.unshift({ game: 'Blackjack 1v1', text: winner === null ? 'Pari' : `${names[winner]} vince`, delta: 0, at: Date.now() });
      d.history = d.history.slice(0, 40);
    });
  };

  const nextRound = () => {
    setBank(challenger);
    setStep('setup');
    setHands([[], []]);
    setWinner(null);
    setConfirmEnd(false);
    setMsg(`Ruoli scambiati: banco ${names[challenger]}.`);
  };

  const resetAll = () => {
    setStacks([1000, 1000]); setScore([0, 0]); setBank(0);
    setStep('setup'); setHands([[], []]);
    setWinner(null); setConfirmEnd(false); setRevealed(false);
    setMsg('Sfida azzerata: 1.000 chips a testa.');
  };

  const endGame = () => {
    if (!confirmEnd) { setConfirmEnd(true); return; }
    resetAll();
  };

  const activeIdx: 0 | 1 | null =
    step === 'pass' || step === 'peek' || step === 'play' ? turn
      : step === 'setup' ? challenger
        : step === 'done' ? winner
          : null;

  return (
    <>
      {/* Card giocatori: nome, ruolo, chips, vittorie */}
      <div className="sb-duo-cards">
        {([0, 1] as const).map((i) => (
          <div
            key={i}
            className={`sb-duo-card ${activeIdx === i ? 'sb-duo-card-active' : ''}`}
          >
            {step === 'setup' ? (
              <input
                className="sb-duo-name-input"
                value={names[i]}
                maxLength={16}
                aria-label={`Nome giocatore ${i + 1}`}
                onChange={(e) => {
                  const n: [string, string] = [...names];
                  n[i] = e.target.value;
                  setNames(n);
                }}
              />
            ) : (
              <span className="sb-duo-name">{names[i]}</span>
            )}
            <span className="sb-duo-role">
              {bank === i ? 'BANCO' : 'SFIDANTE'}
              <span className="sb-duo-wins"> · {score[i]} vittorie</span>
            </span>
            <strong className="sb-duo-chips">{fmt(stacks[i])} chips</strong>
          </div>
        ))}
      </div>

      <BjTable betAmount={bet} payAmount={bet * 2}>
        {(step === 'peek' || step === 'play') && (
          <>
            <HandGroup
              label="AVVERSARIO"
              cards={hands[turn === 0 ? 1 : 0]}
              hiddenFrom={0}
              sizeClass="sb-hand-dealer"
              badgeText="🔒 coperte"
              badgeTone="covered"
            />
            <HandGroup
              label={names[turn].toUpperCase()}
              cards={hands[turn]}
              hiddenFrom={revealed ? undefined : 0}
              active={revealed}
              sizeClass="sb-hand-player"
              badgeText={revealed ? `${handValue(hands[turn]).total}` : '🔒 coperte'}
              badgeTone={revealed
                ? badgeKind(handValue(hands[turn]).total, true)
                : 'covered'}
            />
          </>
        )}
        {step === 'done' && ([0, 1] as const).map((i) => (
          <HandGroup
            key={i}
            label={names[i].toUpperCase()}
            cards={hands[i]}
            win={winner === i}
            dim={winner !== null && winner !== i}
            sizeClass={i === 0 ? 'sb-hand-dealer' : 'sb-hand-player'}
            badgeText={`${handValue(hands[i]).total}`}
            badgeTone={badgeKind(handValue(hands[i]).total, false)}
          />
        ))}
        {(step === 'setup' || step === 'pass' || step === 'showdown') && (
          <>
            <HandGroup
              label={names[bank].toUpperCase()}
              cards={[]}
              sizeClass="sb-hand-dealer"
              badgeText="BANCO"
              badgeTone="plain"
            />
            <HandGroup
              label={names[challenger].toUpperCase()}
              cards={[]}
              sizeClass="sb-hand-player"
              badgeText="SFIDANTE"
              badgeTone="plain"
            />
          </>
        )}
      </BjTable>

      <p
        className={`sb-status ${step === 'done' && winner !== null ? 'sb-status-win' : ''}`}
        role="status"
      >
        {msg}
      </p>

      <div className="sb-controls">
        {step === 'setup' && (
          <>
            <BetAdjustRow bet={bet} setBet={setBet} min={10} max={250} />
            <ChipRow value={bet} onChange={setBet} chips={[10, 25, 50, 100, 250]} />
            <div className="sb-action-row">
              <button type="button" className="sb-btn sb-btn-deal" onClick={startRound}>
                DISTRIBUISCI · {fmt(bet)}
              </button>
              <EndGameButton
                confirm={confirmEnd}
                onTap={endGame}
                onCancel={() => setConfirmEnd(false)}
              />
            </div>
          </>
        )}
        {(step === 'peek' || step === 'play') && (
          <>
            <button
              type="button"
              className={`sb-btn sb-btn-reveal ${revealed ? 'sb-btn-reveal-on' : ''}`}
              aria-pressed={revealed}
              onClick={() => setRevealed((r) => !r)}
            >
              {revealed ? 'NASCONDI CARTE' : 'MOSTRA CARTE'}
            </button>
            <div className="sb-action-grid sb-action-grid-duo">
              <button
                type="button"
                className="sb-btn sb-btn-hit"
                disabled={!revealed}
                onClick={hit}
              >
                CARTA
              </button>
              <button
                type="button"
                className="sb-btn sb-btn-stand"
                disabled={!revealed}
                onClick={() => nextTurn(hands)}
              >
                STAI
              </button>
            </div>
            <div className="sb-action-row sb-action-row-end">
              <EndGameButton
                confirm={confirmEnd}
                onTap={endGame}
                onCancel={() => setConfirmEnd(false)}
              />
            </div>
          </>
        )}
        {step === 'done' && (
          <div className="sb-action-row sb-action-row-done">
            <button type="button" className="sb-btn sb-btn-deal" onClick={nextRound}>
              PROSSIMO ROUND
            </button>
            <button type="button" className="sb-btn sb-btn-reset" onClick={resetAll}>
              AZZERA SFIDA
            </button>
          </div>
        )}
        {(step === 'pass' || step === 'showdown') && (
          <div className="sb-action-row sb-action-row-end">
            <EndGameButton
              confirm={confirmEnd}
              onTap={endGame}
              onCancel={() => setConfirmEnd(false)}
            />
          </div>
        )}
      </div>

      {/* Overlay passa telefono */}
      {step === 'pass' && (
        <div className="sb-overlay" role="dialog" aria-modal="true" aria-label="Passa il telefono">
          <Icon name="cards" size={52} />
          <h3 className="sb-logo-text sb-overlay-title">PASSA IL TELEFONO</h3>
          <p className="sb-overlay-sub">
            Tocca a <strong>{names[turn]}</strong>
            {turn === bank ? ' (banco)' : ''}.<br />
            Le carte dell'altro restano coperte.
          </p>
          <button
            type="button"
            className="sb-btn sb-btn-overlay"
            onClick={() => { setRevealed(false); setStep('peek'); }}
          >
            SONO {names[turn].toUpperCase()}
          </button>
        </div>
      )}

      {/* Overlay showdown */}
      {step === 'showdown' && (
        <div className="sb-overlay" role="dialog" aria-modal="true" aria-label="Showdown">
          <Icon name="trophy" size={52} />
          <h3 className="sb-logo-text sb-overlay-title">SHOWDOWN</h3>
          <p className="sb-overlay-sub">
            Guardate insieme:<br />
            chi ha la mano migliore?
          </p>
          <button type="button" className="sb-btn sb-btn-overlay" onClick={showdown}>
            SHOWDOWN
          </button>
        </div>
      )}
    </>
  );
}
