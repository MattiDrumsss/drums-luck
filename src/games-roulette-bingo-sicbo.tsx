import { useRef, useState } from 'react';
import { Icon } from './art';
import type { GameProps } from './common';
import { ChipRow, GameHeader, placeBet, randInt, settle, shuffled, sleep } from './common';
import { fmt } from './state';

/* ================= ROULETTE ================= */

const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const colorOf = (n: number) => (n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black');

type BetKind = 'red' | 'black' | 'even' | 'odd' | 'low' | 'high'
  | 'dozen1' | 'dozen2' | 'dozen3' | 'col1' | 'col2' | 'col3' | 'single';

const BET_LABELS: Array<{ kind: BetKind; label: string; pay: number; cls?: string }> = [
  { kind: 'red', label: 'Rosso', pay: 2, cls: 'bet-red' },
  { kind: 'black', label: 'Nero', pay: 2, cls: 'bet-black' },
  { kind: 'even', label: 'Pari', pay: 2 },
  { kind: 'odd', label: 'Dispari', pay: 2 },
  { kind: 'low', label: '1–18', pay: 2 },
  { kind: 'high', label: '19–36', pay: 2 },
  { kind: 'dozen1', label: '1ª dozzina', pay: 3 },
  { kind: 'dozen2', label: '2ª dozzina', pay: 3 },
  { kind: 'dozen3', label: '3ª dozzina', pay: 3 },
  { kind: 'col1', label: 'Colonna 1', pay: 3 },
  { kind: 'col2', label: 'Colonna 2', pay: 3 },
  { kind: 'col3', label: 'Colonna 3', pay: 3 },
  { kind: 'single', label: 'Numero secco ×35', pay: 36, cls: 'bet-green bet-wide' },
];

function betWins(kind: BetKind, n: number, single: number): boolean {
  if (kind === 'single') return n === single;
  if (n === 0) return false;
  switch (kind) {
    case 'red': return REDS.has(n);
    case 'black': return !REDS.has(n);
    case 'even': return n % 2 === 0;
    case 'odd': return n % 2 === 1;
    case 'low': return n <= 18;
    case 'high': return n >= 19;
    case 'dozen1': return n <= 12;
    case 'dozen2': return n >= 13 && n <= 24;
    case 'dozen3': return n >= 25;
    case 'col1': return n % 3 === 1;
    case 'col2': return n % 3 === 2;
    case 'col3': return n % 3 === 0;
  }
}

export function RouletteGame(props: GameProps) {
  const [bet, setBet] = useState(50);
  const [kind, setKind] = useState<BetKind>('red');
  const [single, setSingle] = useState(7);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const [msg, setMsg] = useState('Scegli la puntata e gira la ruota!');

  const spin = async () => {
    if (spinning) return;
    if (!placeBet(props, bet)) return;
    setSpinning(true);
    setResult(null);
    const n = WHEEL[randInt(0, 36)];
    const idx = WHEEL.indexOf(n);
    const slice = 360 / 37;
    // Ruota in senso orario: la casella vincente finisce sotto la freccia in alto.
    const target = rotation + 360 * 5 + ((360 - idx * slice - (rotation % 360)) % 360);
    setRotation(target);
    setMsg('La pallina gira…');
    props.playTone(300, 0.4, 'sine');
    props.buzz([20, 60, 20]);
    await sleep(3600);
    setResult(n);
    const meta = BET_LABELS.find((b) => b.kind === kind)!;
    const won = betWins(kind, n, single);
    const payout = won ? bet * meta.pay : 0;
    settle(props, 'roulette', 'Roulette', bet, payout,
      `${n} ${colorOf(n) === 'red' ? 'rosso' : colorOf(n) === 'black' ? 'nero' : 'verde'} · ${meta.label}`);
    setMsg(won
      ? `Uscito ${n}! Vinci ${fmt(payout)} coins!`
      : `Uscito ${n} ${colorOf(n) === 'red' ? 'rosso' : colorOf(n) === 'black' ? 'nero' : 'verde'}. Niente questa volta.`);
    if (won) props.playTone(1046, 0.3, 'triangle');
    setSpinning(false);
  };

  return (
    <section className="game">
      <GameHeader title="ROULETTE" sub="Europea, 37 caselle · numero secco paga ×35" />
      <div className={`wheel-wrap ${spinning ? 'wheel-spinning' : ''}`}>
        <div className="wheel-pointer" aria-hidden />
        <div className="wheel" style={{ transform: `rotate(${rotation}deg)` }}>
          {WHEEL.map((n, i) => (
            <span key={n} className={`wheel-num wn-${colorOf(n)}`}
              style={{ transform: `rotate(${(360 / 37) * i}deg) translateY(calc(var(--wheel-r) * -1))` }}>
              {n}
            </span>
          ))}
        </div>
        {(spinning || result !== null) && <div className="wheel-ball" aria-hidden />}
        <div className={`wheel-center ${result !== null ? `wn-${colorOf(result)}` : ''}`}>
          {result !== null ? result : <Icon name="roulette" size={30} />}
        </div>
      </div>
      <p className="game-msg">{msg}</p>
      <div className="bet-grid">
        {BET_LABELS.map((b) => (
          <button key={b.kind} type="button" disabled={spinning} aria-pressed={kind === b.kind}
            className={`bet-cell ${b.cls ?? ''} ${kind === b.kind ? 'bet-on' : ''}`}
            onClick={() => setKind(b.kind)}>{b.label}</button>
        ))}
      </div>
      {kind === 'single' && (
        <div className="single-row">
          <span>Numero:</span>
          <button type="button" className="seg" aria-label="Numero precedente"
            onClick={() => setSingle((s) => (s + 36) % 37)}>−</button>
          <strong className={`single-num sn-${colorOf(single)}`}>{single}</strong>
          <button type="button" className="seg" aria-label="Numero successivo"
            onClick={() => setSingle((s) => (s + 1) % 37)}>+</button>
        </div>
      )}
      <ChipRow value={bet} onChange={setBet} disabled={spinning} />
      <button type="button" className="btn btn-main btn-block" disabled={spinning} onClick={() => void spin()}>
        <Icon name="roulette" size={18} /> GIRA · {fmt(bet)}
      </button>
    </section>
  );
}

/* ================= BINGO ================= */

function bingoCard(): number[][] {
  // colonne B I N G O: 1-15, 16-30, 31-45, 46-60, 61-75
  const cols = [0, 1, 2, 3, 4].map((c) =>
    shuffled(Array.from({ length: 15 }, (_, i) => c * 15 + i + 1)).slice(0, 5));
  const card = Array.from({ length: 5 }, (_, r) => cols.map((col) => col[r]));
  card[2][2] = 0; // centro libero
  return card;
}

function countLines(card: number[][], drawn: Set<number>): number {
  const marked = (r: number, c: number) => card[r][c] === 0 || drawn.has(card[r][c]);
  let lines = 0;
  for (let r = 0; r < 5; r++) if ([0, 1, 2, 3, 4].every((c) => marked(r, c))) lines++;
  for (let c = 0; c < 5; c++) if ([0, 1, 2, 3, 4].every((r) => marked(r, c))) lines++;
  if ([0, 1, 2, 3, 4].every((i) => marked(i, i))) lines++;
  if ([0, 1, 2, 3, 4].every((i) => marked(i, 4 - i))) lines++;
  return lines;
}

const ballCls = (n: number) => `ball ball-${'bingo'[Math.floor((n - 1) / 15)]}`;

export function BingoGame(props: GameProps) {
  const [bet, setBet] = useState(50);
  const [card, setCard] = useState<number[][]>(() => bingoCard());
  const [drawn, setDrawn] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [auto, setAuto] = useState(false);
  const [msg, setMsg] = useState('Compra la cartella: 32 palline, linea ×5, doppia ×20, BINGO ×200!');
  const poolRef = useRef<number[]>([]);
  const autoRef = useRef(false);
  autoRef.current = auto;

  const start = () => {
    if (playing) return;
    if (!placeBet(props, bet)) return;
    setCard(bingoCard());
    setDrawn([]);
    poolRef.current = shuffled(Array.from({ length: 75 }, (_, i) => i + 1));
    setPlaying(true);
    setMsg('Cartella pronta! Estrai le palline.');
  };

  const finish = (finalDrawn: number[], finalCard: number[][]) => {
    const lines = countLines(finalCard, new Set(finalDrawn));
    const full = finalCard.flat().every((n) => n === 0 || finalDrawn.includes(n));
    let payout = 0;
    let label = 'Nessuna linea';
    if (full) { payout = bet * 200; label = 'BINGO! ×200'; }
    else if (lines >= 2) { payout = bet * 20; label = 'Doppia linea ×20'; }
    else if (lines === 1) { payout = bet * 5; label = 'Linea ×5'; }
    settle(props, 'bingo', 'Bingo', bet, payout, label);
    setMsg(payout > 0 ? `${label} Vinci ${fmt(payout)} coins!` : 'Nessuna linea questa volta. Nuova cartella?');
    setPlaying(false);
    setAuto(false);
  };

  const drawOne = async () => {
    if (!playing || drawn.length >= 32) return;
    const next = poolRef.current[drawn.length];
    const nd = [...drawn, next];
    setDrawn(nd);
    props.playTone(700 + (next % 12) * 40, 0.09, 'sine');
    const full = card.flat().every((n) => n === 0 || nd.includes(n));
    if (full || nd.length >= 32) {
      await sleep(500);
      finish(nd, card);
    } else if (autoRef.current) {
      await sleep(420);
      if (autoRef.current) void drawOneRef.current(nd);
    }
  };
  const drawOneRef = useRef<(d: number[]) => Promise<void>>(async () => {});
  drawOneRef.current = async (current: number[]) => {
    if (current.length >= 32) return;
    const next = poolRef.current[current.length];
    const nd = [...current, next];
    setDrawn(nd);
    props.playTone(700 + (next % 12) * 40, 0.09, 'sine');
    const full = card.flat().every((n) => n === 0 || nd.includes(n));
    if (full || nd.length >= 32) { await sleep(500); finish(nd, card); return; }
    await sleep(420);
    if (autoRef.current) void drawOneRef.current(nd);
  };

  const drawnSet = new Set(drawn);
  const lines = countLines(card, drawnSet);
  const lastBall = drawn.length > 0 ? drawn[drawn.length - 1] : null;
  const recentBalls = drawn.slice(-10, -1).reverse();

  return (
    <section className="game">
      <GameHeader title="BINGO" sub="Cartella 5×5 · 32 palline · linea ×5 · doppia ×20 · BINGO ×200" />
      <div className="bingo-head" aria-hidden>
        {['B', 'I', 'N', 'G', 'O'].map((l) => <span key={l}>{l}</span>)}
      </div>
      <div className="bingo-grid">
        {card.flatMap((row, r) => row.map((n, c) => (
          <div key={`${r}-${c}`}
            className={`bingo-cell ${n === 0 ? 'bingo-free' : drawnSet.has(n) ? 'bingo-hit' : ''}`}>
            {n === 0 ? <Icon name="star" size={20} /> : n}
          </div>
        )))}
      </div>
      <div className="drawn-row">
        {lastBall !== null && (
          <span className={`${ballCls(lastBall)} ball-last`} aria-label={`Ultima pallina ${lastBall}`}>
            {lastBall}
          </span>
        )}
        {recentBalls.map((n) => (
          <span key={n} className={ballCls(n)}>{n}</span>
        ))}
        {drawn.length === 0 && <span className="muted">Nessuna pallina estratta</span>}
      </div>
      <p className="game-msg">{msg}{playing ? ` · Palline ${drawn.length}/32 · Linee ${lines}` : ''}</p>
      {!playing ? (
        <>
          <ChipRow value={bet} onChange={setBet} />
          <button type="button" className="btn btn-main btn-block" onClick={start}>
            <Icon name="bingo" size={18} /> NUOVA CARTELLA · {fmt(bet)}
          </button>
        </>
      ) : (
        <div className="action-row">
          <button type="button" className="btn btn-main" onClick={() => void drawOne()}>
            <Icon name="bingo" size={18} /> ESTRAI PALLINA
          </button>
          <button type="button" className={`btn btn-ghost ${auto ? 'btn-on' : ''}`} aria-pressed={auto}
            onClick={() => {
              const next = !auto;
              setAuto(next);
              if (next) setTimeout(() => void drawOneRef.current(drawn), 300);
            }}>{auto ? 'STOP AUTO' : 'AUTO'}</button>
        </div>
      )}
    </section>
  );
}

/* ================= SIC BO ================= */

type SicBet = 'small' | 'big' | 'even' | 'odd' | 'total' | 'pair' | 'triple';

const TOTAL_PAY: Record<number, number> = {
  4: 61, 5: 31, 6: 18, 7: 13, 8: 9, 9: 7, 10: 7, 11: 7, 12: 7,
  13: 9, 14: 13, 15: 18, 16: 31, 17: 61,
};

const PIPS: Record<number, number[]> = {
  1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
};

export function Die({ value, small }: { value: number; small?: boolean }) {
  return (
    <div className={`die ${small ? 'die-small' : ''} ${value === 1 ? 'die-one' : ''}`}
      aria-label={`Dado ${value}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={PIPS[value]?.includes(i) ? 'pip' : 'pip pip-off'} />
      ))}
    </div>
  );
}

export function SicBoGame(props: GameProps) {
  const [bet, setBet] = useState(50);
  const [kind, setKind] = useState<SicBet>('big');
  const [totalPick, setTotalPick] = useState(11);
  const [dice, setDice] = useState<[number, number, number]>([3, 4, 5]);
  const [phase, setPhase] = useState<'open' | 'shaking' | 'revealed'>('open');
  const [msg, setMsg] = useState('Scegli la puntata e scuoti la campana!');

  const shake = async () => {
    if (phase === 'shaking') return;
    if (!placeBet(props, bet)) return;
    setPhase('shaking');
    setMsg('Scuoti, scuoti…');
    props.buzz([40, 50, 40, 50, 40]);
    props.playTone(180, 0.5, 'square');
    await sleep(1600);
    const d: [number, number, number] = [randInt(1, 6), randInt(1, 6), randInt(1, 6)];
    setDice(d);
    setPhase('revealed');
    const total = d[0] + d[1] + d[2];
    const triple = d[0] === d[1] && d[1] === d[2];
    const pair = d[0] === d[1] || d[1] === d[2] || d[0] === d[2];
    let payout = 0;
    let label = '';
    switch (kind) {
      case 'small': if (!triple && total >= 4 && total <= 10) payout = bet * 2; label = 'Piccolo'; break;
      case 'big': if (!triple && total >= 11 && total <= 17) payout = bet * 2; label = 'Grande'; break;
      case 'even': if (!triple && total % 2 === 0) payout = bet * 2; label = 'Pari'; break;
      case 'odd': if (!triple && total % 2 === 1) payout = bet * 2; label = 'Dispari'; break;
      case 'total': if (total === totalPick) payout = bet * (TOTAL_PAY[totalPick] ?? 7); label = `Totale ${totalPick}`; break;
      case 'pair': if (pair && !triple) payout = bet * 11; label = 'Coppia'; break;
      case 'triple': if (triple) payout = bet * 181; label = 'Triplo'; break;
    }
    settle(props, 'sicbo', 'Sic Bo', bet, payout, `${d.join('+')}=${total} · ${label}`);
    setMsg(triple
      ? `TRIPLO di ${d[0]}! Totale ${total}. ${payout ? `Vinci ${fmt(payout)} coins!` : 'La puntata è persa.'}`
      : payout > 0
        ? `${d.join(' + ')} = ${total}. Vinci ${fmt(payout)} coins!`
        : `${d.join(' + ')} = ${total}. Niente questa volta.`);
    props.playTone(payout > 0 ? 1046 : 300, 0.25, 'triangle');
  };

  const bets: Array<{ kind: SicBet; label: string; cls?: string }> = [
    { kind: 'small', label: 'Piccolo 4–10 ×2' },
    { kind: 'big', label: 'Grande 11–17 ×2' },
    { kind: 'even', label: 'Pari ×2' },
    { kind: 'odd', label: 'Dispari ×2' },
    { kind: 'total', label: 'Totale esatto' },
    { kind: 'pair', label: 'Coppia ×11' },
    { kind: 'triple', label: 'Triplo ×181', cls: 'bet-wide' },
  ];

  return (
    <section className="game">
      <GameHeader title="SIC BO" sub="Tre dadi sotto la campana · triplo paga ×181" />
      <div className="sicbo-stage">
        <div className="sicbo-plate">
          <div className="dice-row">
            {dice.map((d, i) => <Die key={i} value={d} />)}
          </div>
        </div>
        <div className={`dome dome-${phase}`} aria-hidden>
          <div className="dome-knob" />
        </div>
        {phase === 'revealed' && (
          <div className="sicbo-total">TOTALE {dice[0] + dice[1] + dice[2]}</div>
        )}
      </div>
      <p className="game-msg">{msg}</p>
      <div className="bet-grid">
        {bets.map((b) => (
          <button key={b.kind} type="button" disabled={phase === 'shaking'} aria-pressed={kind === b.kind}
            className={`bet-cell ${b.cls ?? ''} ${kind === b.kind ? 'bet-on' : ''}`}
            onClick={() => setKind(b.kind)}>{b.label}</button>
        ))}
      </div>
      {kind === 'total' && (
        <div className="single-row">
          <span>Totale:</span>
          <button type="button" className="seg" aria-label="Totale precedente"
            onClick={() => setTotalPick((t) => Math.max(4, t - 1))}>−</button>
          <strong className="single-num">{totalPick}</strong>
          <button type="button" className="seg" aria-label="Totale successivo"
            onClick={() => setTotalPick((t) => Math.min(17, t + 1))}>+</button>
          <span className="muted">paga ×{(TOTAL_PAY[totalPick] ?? 7) - 1}</span>
        </div>
      )}
      <ChipRow value={bet} onChange={setBet} disabled={phase === 'shaking'} />
      <button type="button" className="btn btn-main btn-block" disabled={phase === 'shaking'}
        onClick={() => void shake()}>
        <Icon name="dice" size={18} /> SCUOTI · {fmt(bet)}
      </button>
    </section>
  );
}
