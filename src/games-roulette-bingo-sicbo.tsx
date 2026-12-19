import { useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Icon } from './art';
import type { GameProps } from './common';
import { ChipRow, placeBet, randInt, settle, shuffled, sleep } from './common';
import { fmt } from './state';
import { sfx } from './sound';
import './styles-roulette-bingo-sicbo.css';

/* ============================================================
   DRUMS LUCK — Roulette / Bingo / Sic Bo
   Presentazione identica alla versione Muse: tavoli neon/oro,
   puntate multiple con badge-fiche, tutto in una schermata.
   ============================================================ */

type BetMap = Record<string, number>;

const totalOf = (bets: BetMap) => Object.values(bets).reduce((a, b) => a + b, 0);

function RbHeader({
  title, sub, color, balance, onRules,
}: {
  title: string;
  sub: string;
  color: string;
  balance: number;
  onRules: () => void;
}) {
  return (
    <div className="rb-head">
      <div className="rb-head-main">
        <h2>
          <span className="rb-star" style={{ color }} aria-hidden>★</span>
          {title}
        </h2>
        <p className="rb-sub">{sub}</p>
      </div>
      <div className="rb-balance" aria-label={`Saldo ${fmt(balance)} coins`}>
        <Icon name="coins" size={18} />
        {fmt(balance)}
      </div>
      <button type="button" className="rb-rules-btn" onClick={() => { sfx.tap(); onRules(); }} aria-label="Regole del gioco">
        ?
      </button>
    </div>
  );
}

function RulesPanel({
  title, onClose, children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="rb-rules-backdrop" onClick={onClose}>
      <div
        className="rb-rules"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="rb-rules-close" onClick={() => { sfx.tap(); onClose(); }} aria-label="Chiudi regole">
          ×
        </button>
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
}

function RbTabs<T extends string>({
  tabs, value, onChange, disabled,
}: {
  tabs: Array<{ id: T; label: string }>;
  value: T;
  onChange: (id: T) => void;
  disabled?: boolean;
}) {
  return (
    <div className="rb-tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          disabled={disabled}
          className={`rb-tab ${value === t.id ? 'rb-tab-on' : ''}`}
          onClick={() => { sfx.tap(); onChange(t.id); }}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function BetCell({
  cls = '', label, sub, amount = 0, win = false, disabled, smallBadge, style, onClick, children,
}: {
  cls?: string;
  label?: string;
  sub?: string;
  amount?: number;
  win?: boolean;
  disabled?: boolean;
  smallBadge?: boolean;
  style?: CSSProperties;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={amount > 0}
      style={style}
      className={`rb-cell ${cls} ${amount > 0 ? 'rb-cell-on' : ''} ${win ? 'rb-cell-win' : ''}`}
      onClick={onClick}
    >
      {children ?? (
        <>
          <span className="rb-cell-label">{label}</span>
          {sub && <span className="rb-cell-sub">{sub}</span>}
        </>
      )}
      {amount > 0 && (
        <span key={amount} className={`rb-badge ${smallBadge ? 'rb-badge-sm' : ''}`} aria-label={`Puntati ${fmt(amount)}`}>
          {fmt(amount)}
        </span>
      )}
    </button>
  );
}

function RbActions({
  mainLabel, total, icon, disabled, onMain, onClear, onDouble,
}: {
  mainLabel: string;
  total: number;
  icon: ReactNode;
  disabled?: boolean;
  onMain: () => void;
  onClear: () => void;
  onDouble: () => void;
}) {
  return (
    <div className="rb-actions">
      <button
        type="button"
        className="rb-btn-side"
        disabled={disabled || total === 0}
        onClick={() => { sfx.tap(); onClear(); }}
      >
        ANNULLA
      </button>
      <button type="button" className="rb-btn-main" disabled={disabled} onClick={onMain}>
        {icon}
        {mainLabel}
        {total > 0 ? ` · ${fmt(total)}` : ''}
      </button>
      <button
        type="button"
        className="rb-btn-side rb-btn-double"
        disabled={disabled || total === 0}
        onClick={() => { sfx.chipStack(3); onDouble(); }}
        aria-label="Raddoppia le puntate"
      >
        ×2
      </button>
    </div>
  );
}

/* ================= ROULETTE ================= */

const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const colorOf = (n: number) => (n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black');

/** Moltiplicatore totale (puntata inclusa) di una casella, 0 se perde. */
function roulettePay(key: string, n: number): number {
  if (key.startsWith('single:')) return n === Number(key.slice(7)) ? 36 : 0;
  if (n === 0) return 0;
  switch (key) {
    case 'red': return REDS.has(n) ? 2 : 0;
    case 'black': return !REDS.has(n) ? 2 : 0;
    case 'even': return n % 2 === 0 ? 2 : 0;
    case 'odd': return n % 2 === 1 ? 2 : 0;
    case 'low': return n <= 18 ? 2 : 0;
    case 'high': return n >= 19 ? 2 : 0;
    case 'dozen1': return n <= 12 ? 3 : 0;
    case 'dozen2': return n >= 13 && n <= 24 ? 3 : 0;
    case 'dozen3': return n >= 25 ? 3 : 0;
    case 'col1': return n % 3 === 1 ? 3 : 0;
    case 'col2': return n % 3 === 2 ? 3 : 0;
    case 'col3': return n % 3 === 0 ? 3 : 0;
    default: return 0;
  }
}

const R_CLASSIC: Array<{ key: string; label: string; sub: string; cls: string }> = [
  { key: 'red', label: 'ROSSO', sub: 'paga ×2', cls: 'rb-c-red' },
  { key: 'black', label: 'NERO', sub: 'paga ×2', cls: 'rb-c-black' },
  { key: 'even', label: 'PARI', sub: 'paga ×2', cls: 'rb-c-blue' },
  { key: 'odd', label: 'DISPARI', sub: 'paga ×2', cls: 'rb-c-violet' },
  { key: 'low', label: '1–18', sub: 'bassi · ×2', cls: 'rb-c-green' },
  { key: 'high', label: '19–36', sub: 'alti · ×2', cls: 'rb-c-amber' },
];

const R_DOZEN: Array<{ key: string; label: string; sub: string }> = [
  { key: 'dozen1', label: '1ª DOZZINA', sub: '1–12 · paga ×3' },
  { key: 'dozen2', label: '2ª DOZZINA', sub: '13–24 · paga ×3' },
  { key: 'dozen3', label: '3ª DOZZINA', sub: '25–36 · paga ×3' },
  { key: 'col1', label: 'COLONNA 1', sub: '1·4·7… · paga ×3' },
  { key: 'col2', label: 'COLONNA 2', sub: '2·5·8… · paga ×3' },
  { key: 'col3', label: 'COLONNA 3', sub: '3·6·9… · paga ×3' },
];

function rouletteBetLabel(key: string): string {
  if (key.startsWith('single:')) return `Secco ${key.slice(7)}`;
  const found = [...R_CLASSIC, ...R_DOZEN].find((b) => b.key === key);
  return found ? found.label : key;
}

function polar(r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [200 + r * Math.sin(a), 200 - r * Math.cos(a)];
}

function WheelSvg({ result }: { result: number | null }) {
  const slice = 360 / 37;
  return (
    <svg className="rb-wheel-svg" viewBox="0 0 400 400" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="rb-cone" cx="0.5" cy="0.42" r="0.72">
          <stop offset="0" stopColor="#f6c453" />
          <stop offset="0.45" stopColor="#b97a1e" />
          <stop offset="0.8" stopColor="#7a4a12" />
          <stop offset="1" stopColor="#4a2a08" />
        </radialGradient>
        <radialGradient id="rb-hub" cx="0.38" cy="0.32" r="0.9">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.45" stopColor="#ffd23f" />
          <stop offset="0.8" stopColor="#e08a00" />
          <stop offset="1" stopColor="#9c5a00" />
        </radialGradient>
      </defs>

      {/* Tasche europee nell'ordine vero */}
      {WHEEL.map((n, i) => {
        const a = i * slice;
        const [x1, y1] = polar(196, a - slice / 2);
        const [x2, y2] = polar(196, a + slice / 2);
        const [x3, y3] = polar(128, a + slice / 2);
        const [x4, y4] = polar(128, a - slice / 2);
        const fill = n === 0 ? '#15803d' : REDS.has(n) ? '#be123c' : '#18181b';
        return (
          <path
            key={n}
            className={result === n ? 'rb-pocket-win' : undefined}
            d={`M ${x1} ${y1} A 196 196 0 0 1 ${x2} ${y2} L ${x3} ${y3} A 128 128 0 0 0 ${x4} ${y4} Z`}
            fill={fill}
            stroke="rgba(255,247,230,0.8)"
            strokeWidth="1.4"
          />
        );
      })}

      {/* Numeri crema radiali */}
      {WHEEL.map((n, i) => (
        <text
          key={`t-${n}`}
          className="rb-wheel-num"
          transform={`translate(200 200) rotate(${i * slice}) translate(0 -163) rotate(90)`}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {n}
        </text>
      ))}

      {/* Cono centrale oro-marrone con raggi scuri */}
      <circle cx="200" cy="200" r="128" fill="url(#rb-cone)" stroke="#ffd23f" strokeWidth="3" />
      {WHEEL.map((n, i) => {
        const [x1, y1] = polar(52, i * slice + slice / 2);
        const [x2, y2] = polar(124, i * slice + slice / 2);
        return (
          <line
            key={`s-${n}`}
            x1={x1} y1={y1} x2={x2} y2={y2}
            stroke="rgba(58,32,6,0.55)"
            strokeWidth="2.4"
          />
        );
      })}
      <circle cx="200" cy="200" r="94" fill="none" stroke="rgba(255,243,176,0.5)" strokeWidth="2" />
      <circle cx="200" cy="200" r="74" fill="rgba(74,42,8,0.35)" stroke="rgba(255,210,63,0.65)" strokeWidth="2" />

      {/* Mozzo col 7 */}
      <circle cx="200" cy="200" r="47" fill="url(#rb-hub)" stroke="#7a4a00" strokeWidth="3" />
      <circle cx="200" cy="200" r="38" fill="none" stroke="rgba(122,74,0,0.55)" strokeWidth="2" strokeDasharray="3 4" />
      <text x="200" y="204" className="rb-wheel-seven" textAnchor="middle" dominantBaseline="central">
        7
      </text>
    </svg>
  );
}

type RTab = 'classic' | 'dozen' | 'single';

export function RouletteGame(props: GameProps) {
  const [chip, setChip] = useState(50);
  const [bets, setBets] = useState<BetMap>({});
  const [tab, setTab] = useState<RTab>('classic');
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [spinId, setSpinId] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const [profit, setProfit] = useState<number | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const [rules, setRules] = useState(false);
  const [msg, setMsg] = useState('Tocca le caselle per puntare, poi gira la ruota!');

  const total = totalOf(bets);

  const addBet = (key: string) => {
    if (spinning) return;
    setBets((prev) => ({ ...prev, [key]: (prev[key] ?? 0) + chip }));
    sfx.chip();
    props.buzz(12);
  };

  const spin = async () => {
    if (spinning) return;
    if (total === 0) {
      setMsg('Piazza almeno una puntata sulle caselle!');
      props.buzz(60);
      return;
    }
    if (!placeBet(props, total)) return;
    const placed = { ...bets };
    const wagered = total;
    setSpinning(true);
    setResult(null);
    setProfit(null);
    setSpinId((s) => s + 1);
    const n = WHEEL[randInt(0, 36)];
    const idx = WHEEL.indexOf(n);
    const slice = 360 / 37;
    // 5 giri in senso orario: la tasca vincente finisce sotto la freccia.
    const delta = (((-idx * slice - rotation) % 360) + 360) % 360;
    setRotation(rotation + 360 * 5 + delta);
    setMsg('La pallina gira…');
    props.buzz([20, 60, 20]);
    sfx.rouletteBall(4400);
    await sleep(4400);
    const payout = Object.entries(placed).reduce(
      (sum, [key, amount]) => sum + amount * roulettePay(key, n),
      0,
    );
    setResult(n);
    setProfit(payout - wagered);
    setHistory((h) => [n, ...h].slice(0, 8));
    const keys = Object.keys(placed);
    const label = keys.length === 1 ? rouletteBetLabel(keys[0]) : `${keys.length} puntate`;
    settle(props, 'roulette', 'Roulette', wagered, payout,
      `${n} ${colorOf(n) === 'red' ? 'rosso' : colorOf(n) === 'black' ? 'nero' : 'verde'} · ${label}`);
    setMsg(payout > wagered
      ? `Uscito ${n}! Vinci ${fmt(payout)} coins!`
      : payout > 0
        ? `Uscito ${n}. Recuperi ${fmt(payout)} coins.`
        : `Uscito ${n} ${colorOf(n) === 'red' ? 'rosso' : colorOf(n) === 'black' ? 'nero' : 'verde'}. Niente questa volta.`);
    // celebrate (in settle) suona gia la fanfara: qui solo monete.
    if (payout > wagered) { sfx.coins(10); props.buzz([30, 40, 30, 40, 70]); }
    else if (payout > 0) sfx.coins(5);
    setSpinning(false);
  };

  const winOf = (key: string) => result !== null && !spinning && roulettePay(key, result) > 0;

  return (
    <section className="game rb-game rb-roulette">
      <RbHeader
        title="ROULETTE"
        sub="Europea, 37 caselle · numero secco paga ×35"
        color="#ff2e9a"
        balance={props.state.balance}
        onRules={() => setRules(true)}
      />

      <div className="rb-wheel-area">
        <div className="rb-wheel">
          <div className="rb-wheel-rotor" style={{ transform: `rotate(${rotation}deg)` }}>
            <WheelSvg result={spinning ? null : result} />
          </div>
          <div
            key={spinId}
            className={`rb-ball-orbit ${spinning ? 'rb-ball-spinning' : ''}`}
            aria-hidden
          >
            <div className={`rb-ball ${result !== null && !spinning ? 'rb-ball-landed' : ''}`} />
          </div>
          <div className="rb-wheel-arrow" aria-hidden />
        </div>
      </div>

      <div className="rb-result-row">
        <div key={result ?? 'none'} className={`rb-result-pill ${result !== null ? 'rb-pop' : ''}`}>
          {result !== null ? (
            <>
              <span className={`rb-result-num rb-num-${colorOf(result)}`}>{result}</span>
              <span className={profit !== null && profit >= 0 ? 'rb-profit-pos' : 'rb-profit-neg'}>
                {profit !== null && profit > 0
                  ? `+${fmt(profit)}`
                  : profit !== null && profit < 0
                    ? `−${fmt(-profit)}`
                    : '0'}
              </span>
            </>
          ) : (
            <span className="rb-result-empty">{spinning ? '…' : '★'}</span>
          )}
        </div>
        <div className="rb-history" aria-label="Ultimi numeri usciti">
          {history.length === 0 && <span className="rb-history-empty">Ultimi numeri</span>}
          {history.slice(0, 7).map((n, i) => (
            <span
              key={`${n}-${i}`}
              className={`rb-hist rb-num-${colorOf(n)} ${i === 0 ? 'rb-hist-first' : ''}`}
            >
              {n}
            </span>
          ))}
        </div>
      </div>

      <RbTabs<RTab>
        tabs={[
          { id: 'classic', label: 'Classiche' },
          { id: 'dozen', label: 'Dozzine/Colonne' },
          { id: 'single', label: 'Secco ×35' },
        ]}
        value={tab}
        onChange={setTab}
        disabled={spinning}
      />

      <div className="rb-bet-area">
        {tab === 'classic' && (
          <div className="rb-grid rb-grid-3x2">
            {R_CLASSIC.map((b) => (
              <BetCell
                key={b.key}
                cls={b.cls}
                label={b.label}
                sub={b.sub}
                amount={bets[b.key] ?? 0}
                win={winOf(b.key)}
                disabled={spinning}
                onClick={() => addBet(b.key)}
              />
            ))}
          </div>
        )}
        {tab === 'dozen' && (
          <div className="rb-grid rb-grid-3x2">
            {R_DOZEN.map((b) => (
              <BetCell
                key={b.key}
                cls="rb-c-felt"
                label={b.label}
                sub={b.sub}
                amount={bets[b.key] ?? 0}
                win={winOf(b.key)}
                disabled={spinning}
                onClick={() => addBet(b.key)}
              />
            ))}
          </div>
        )}
        {tab === 'single' && (
          <div className="rb-grid rb-grid-secco">
            <BetCell
              cls="rb-c-green rb-cell-zero"
              label="0"
              amount={bets['single:0'] ?? 0}
              win={winOf('single:0')}
              disabled={spinning}
              smallBadge
              style={{ gridColumn: 'span 3' }}
              onClick={() => addBet('single:0')}
            />
            {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => (
              <BetCell
                key={n}
                cls={REDS.has(n) ? 'rb-c-red' : 'rb-c-black'}
                label={String(n)}
                amount={bets[`single:${n}`] ?? 0}
                win={winOf(`single:${n}`)}
                disabled={spinning}
                smallBadge
                onClick={() => addBet(`single:${n}`)}
              />
            ))}
            <div className="rb-cell rb-c-felt rb-cell-decor" aria-hidden>
              <span className="rb-cell-label">×35</span>
            </div>
          </div>
        )}
      </div>

      <p className="rb-msg">{msg}</p>

      <div className="rb-chipwrap">
        <ChipRow value={chip} onChange={setChip} disabled={spinning} />
      </div>

      <RbActions
        mainLabel="GIRA"
        total={total}
        icon={<Icon name="roulette" size={20} />}
        disabled={spinning}
        onMain={() => void spin()}
        onClear={() => setBets({})}
        onDouble={() => setBets((prev) => Object.fromEntries(
          Object.entries(prev).map(([k, v]) => [k, v * 2]),
        ))}
      />

      {rules && (
        <RulesPanel title="★ Regole Roulette" onClose={() => setRules(false)}>
          <p>Scegli una fiche e tocca le caselle per puntare: puoi coprire più caselle insieme. ANNULLA cancella tutto, ×2 raddoppia le puntate.</p>
          <ul>
            <li><strong>Classiche</strong> (rosso/nero, pari/dispari, 1–18/19–36): pagano ×2.</li>
            <li><strong>Dozzine e colonne</strong>: pagano ×3.</li>
            <li><strong>Numero secco</strong>: paga ×35.</li>
            <li>Se esce lo <strong>0</strong> vincono solo le puntate secche sullo 0.</li>
          </ul>
        </RulesPanel>
      )}
    </section>
  );
}

/* ================= BINGO ================= */

const BINGO_LETTERS = ['B', 'I', 'N', 'G', 'O'];
const bingoColOf = (n: number) => Math.floor((n - 1) / 15);
const bingoLetterOf = (n: number) => BINGO_LETTERS[bingoColOf(n)];

function bingoCard(): number[][] {
  // colonne B I N G O: 1-15, 16-30, 31-45, 46-60, 61-75
  const cols = [0, 1, 2, 3, 4].map((c) =>
    shuffled(Array.from({ length: 15 }, (_, i) => c * 15 + i + 1)).slice(0, 5));
  const card = Array.from({ length: 5 }, (_, r) => cols.map((col) => col[r]));
  card[2][2] = 0; // centro libero
  return card;
}

const BINGO_LINES: Array<Array<[number, number]>> = [
  ...[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => [r, c] as [number, number])),
  ...[0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((r) => [r, c] as [number, number])),
  [0, 1, 2, 3, 4].map((i) => [i, i] as [number, number]),
  [0, 1, 2, 3, 4].map((i) => [i, 4 - i] as [number, number]),
];

function bingoState(card: number[][], drawnSet: Set<number>) {
  const marked = (r: number, c: number) => card[r][c] === 0 || drawnSet.has(card[r][c]);
  const winCells = new Set<string>();
  let lines = 0;
  for (const line of BINGO_LINES) {
    if (line.every(([r, c]) => marked(r, c))) {
      lines++;
      line.forEach(([r, c]) => winCells.add(`${r}-${c}`));
    }
  }
  const full = card.flat().every((n) => n === 0 || drawnSet.has(n));
  if (full) {
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) winCells.add(`${r}-${c}`);
  }
  const markedCount = card.flat().filter((n) => n !== 0 && drawnSet.has(n)).length;
  return { lines, full, winCells, markedCount };
}

const CAGE_BALLS: Array<{ n: number; x: number; y: number; d: number }> = [
  { n: 7, x: 16, y: 34, d: 0 },
  { n: 21, x: 42, y: 20, d: 0.5 },
  { n: 38, x: 68, y: 30, d: 1 },
  { n: 52, x: 26, y: 60, d: 0.3 },
  { n: 64, x: 56, y: 56, d: 0.8 },
  { n: 75, x: 78, y: 58, d: 1.3 },
  { n: 13, x: 44, y: 74, d: 0.6 },
  { n: 47, x: 70, y: 78, d: 1.6 },
];

type BingoPhase = 'buy' | 'playing' | 'done';

export function BingoGame(props: GameProps) {
  const [bet, setBet] = useState(50);
  const [phase, setPhase] = useState<BingoPhase>('buy');
  const [card, setCard] = useState<number[][]>(() => bingoCard());
  const [drawn, setDrawn] = useState<number[]>([]);
  const [auto, setAuto] = useState(false);
  const [rules, setRules] = useState(false);
  const [msg, setMsg] = useState('Compra la cartella: 32 palline, linea ×5, doppia ×20, BINGO ×200!');

  const poolRef = useRef<number[]>([]);
  const cardRef = useRef(card);
  cardRef.current = card;
  const drawnRef = useRef(drawn);
  drawnRef.current = drawn;
  const betRef = useRef(bet);
  betRef.current = bet;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const autoRef = useRef(auto);
  autoRef.current = auto;
  const finishedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const finish = (finalDrawn: number[], finalCard: number[][], wager: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimer();
    const { lines, full } = bingoState(finalCard, new Set(finalDrawn));
    let payout = 0;
    let label = 'Nessuna linea';
    if (full) { payout = wager * 200; label = 'BINGO! ×200'; }
    else if (lines >= 2) { payout = wager * 20; label = 'Doppia linea ×20'; }
    else if (lines === 1) { payout = wager * 5; label = 'Linea ×5'; }
    settle(props, 'bingo', 'Bingo', wager, payout, label);
    setMsg(payout > 0
      ? `${label} Vinci ${fmt(payout)} coins!`
      : 'Nessuna linea questa volta. Nuova cartella?');
    setAuto(false);
    setPhase('done');
    if (payout > 0) {
      sfx.coins(full ? 24 : lines >= 2 ? 16 : 10);
      props.buzz(full ? [40, 50, 40, 50, 40, 50, 90] : [30, 40, 30, 40, 70]);
    }
  };

  const drawStep = (current: number[]) => {
    if (phaseRef.current !== 'playing' || finishedRef.current) return;
    if (current.length >= 32) return;
    const next = poolRef.current[current.length];
    const nd = [...current, next];
    drawnRef.current = nd;
    setDrawn(nd);
    sfx.bingoBall();
    if (cardRef.current.flat().includes(next)) props.buzz([25, 30, 45]);
    const { full } = bingoState(cardRef.current, new Set(nd));
    if (full || nd.length >= 32) {
      timerRef.current = setTimeout(
        () => finish(nd, cardRef.current, betRef.current),
        600,
      );
    } else if (autoRef.current) {
      timerRef.current = setTimeout(() => drawStep(nd), 430);
    }
  };

  const start = () => {
    if (phase === 'playing') return;
    if (!placeBet(props, bet)) return;
    clearTimer();
    const fresh = bingoCard();
    cardRef.current = fresh;
    drawnRef.current = [];
    finishedRef.current = false;
    poolRef.current = shuffled(Array.from({ length: 75 }, (_, i) => i + 1));
    setCard(fresh);
    setDrawn([]);
    setAuto(false);
    setPhase('playing');
    phaseRef.current = 'playing';
    setMsg('Cartella pronta! Estrai le palline.');
    sfx.chaChing();
    props.buzz([15, 40, 15]);
  };

  const toggleAuto = () => {
    sfx.tap();
    const next = !auto;
    setAuto(next);
    autoRef.current = next;
    clearTimer();
    if (next) timerRef.current = setTimeout(() => drawStep(drawnRef.current), 320);
  };

  const drawnSet = new Set(drawn);
  const { lines, full, winCells, markedCount } = bingoState(card, drawnSet);
  const lastBall = drawn.length > 0 ? drawn[drawn.length - 1] : null;
  const recentBalls = drawn.slice(-9, -1).reverse();
  const prizes = [
    { label: 'Linea ×5', done: lines >= 1 },
    { label: 'Doppia ×20', done: lines >= 2 },
    { label: 'BINGO ×200', done: full },
  ];

  return (
    <section className="game rb-game rb-bingo">
      <RbHeader
        title="BINGO"
        sub="Cartella 5×5 · 32 palline · linea ×5 · doppia ×20 · BINGO ×200"
        color="#22d3ee"
        balance={props.state.balance}
        onRules={() => setRules(true)}
      />

      {phase === 'buy' ? (
        <>
          <div className="rb-cage-area">
            <div className="rb-cage" aria-hidden>
              <div className="rb-cage-ring" />
              <div className="rb-cage-glass">
                {CAGE_BALLS.map((b) => (
                  <span
                    key={b.n}
                    className={`rb-cage-ball rb-bcol-${bingoColOf(b.n)}`}
                    style={{
                      left: `${b.x}%`,
                      top: `${b.y}%`,
                      animationDelay: `${b.d}s`,
                    }}
                  >
                    <span>{b.n}</span>
                  </span>
                ))}
              </div>
              <div className="rb-cage-label">BINGO</div>
            </div>
            <div className="rb-cage-base" aria-hidden />
          </div>

          <div className="rb-prize-row">
            {prizes.map((p) => (
              <span key={p.label} className="rb-prize">{p.label}</span>
            ))}
          </div>

          <p className="rb-msg">{msg}</p>

          <div className="rb-price-row" role="group" aria-label="Prezzo cartella">
            {[50, 100, 250, 500].map((price) => (
              <button
                key={price}
                type="button"
                aria-pressed={bet === price}
                className={`rb-price ${bet === price ? 'rb-price-on' : ''}`}
                onClick={() => { sfx.chip(); setBet(price); }}
              >
                {fmt(price)}
                <small>coins</small>
              </button>
            ))}
          </div>

          <div className="rb-actions">
            <button type="button" className="rb-btn-main" onClick={start}>
              <Icon name="bingo" size={20} />
              COMPRA CARTELLA · {fmt(bet)}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="rb-bingo-top">
            <div
              key={drawn.length}
              className={`rb-last-ball ${lastBall !== null ? `rb-bcol-${bingoColOf(lastBall)} rb-pop` : 'rb-last-empty'}`}
              aria-label={lastBall !== null ? `Ultima pallina ${bingoLetterOf(lastBall)} ${lastBall}` : 'Nessuna pallina estratta'}
            >
              {lastBall !== null ? (
                <span className="rb-last-inner">
                  <small>{bingoLetterOf(lastBall)}</small>
                  <strong>{lastBall}</strong>
                </span>
              ) : (
                <span className="rb-last-inner"><strong>?</strong></span>
              )}
            </div>
            <div className="rb-bingo-info">
              <div className="rb-counters">
                <span>Palline <strong>{drawn.length}/32</strong></span>
                <span>Segnati <strong>{markedCount}/24</strong></span>
                <span>Linee <strong>{lines}</strong></span>
              </div>
              <div className="rb-progress" aria-hidden>
                <div
                  className="rb-progress-fill"
                  style={{ width: `${(drawn.length / 32) * 100}%` }}
                />
              </div>
              <div className="rb-prize-row rb-prize-row-sm">
                {prizes.map((p) => (
                  <span key={p.label} className={`rb-prize ${p.done ? 'rb-prize-done' : ''}`}>
                    {p.done ? '✓ ' : ''}{p.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="rb-recent-row">
            <span className="rb-recent-label">Ultime</span>
            {recentBalls.length === 0 && <span className="rb-recent-empty">—</span>}
            {recentBalls.map((n) => (
              <span key={n} className={`rb-recent-ball rb-bcol-${bingoColOf(n)}`}>
                <span>{n}</span>
              </span>
            ))}
          </div>

          <div className="rb-card-wrap">
            <div className="rb-bingo-card">
              <div className="rb-bingo-head" aria-hidden>
                {BINGO_LETTERS.map((l, c) => (
                  <span key={l} className={`rb-bhead rb-bcol-${c}`}>{l}</span>
                ))}
              </div>
              <div className="rb-bingo-grid">
                {card.flatMap((row, r) => row.map((n, c) => {
                  const hit = n !== 0 && drawnSet.has(n);
                  const isLast = n !== 0 && n === lastBall;
                  const winning = winCells.has(`${r}-${c}`);
                  return (
                    <div
                      key={`${r}-${c}`}
                      className={[
                        'rb-bingo-cell',
                        n === 0 ? 'rb-bingo-free' : '',
                        hit ? `rb-bingo-hit rb-bcol-${c}` : '',
                        isLast ? 'rb-bingo-last' : '',
                        winning ? 'rb-bingo-win' : '',
                      ].join(' ')}
                    >
                      {n === 0 ? <span className="rb-bingo-star">★</span> : n}
                      {hit && <span className="rb-bingo-check" aria-hidden>✓</span>}
                    </div>
                  );
                }))}
              </div>
            </div>
          </div>

          <p className="rb-msg">{msg}</p>

          {phase === 'playing' ? (
            <div className="rb-actions">
              <button
                type="button"
                className="rb-btn-side"
                onClick={() => finish(drawnRef.current, cardRef.current, betRef.current)}
              >
                CHIUDI
              </button>
              <button
                type="button"
                className="rb-btn-main"
                disabled={auto}
                onClick={() => drawStep(drawnRef.current)}
              >
                <Icon name="bingo" size={20} />
                ESTRAI
              </button>
              <button
                type="button"
                className={`rb-btn-side rb-btn-auto ${auto ? 'rb-btn-stop' : ''}`}
                aria-pressed={auto}
                onClick={toggleAuto}
              >
                {auto ? 'STOP' : 'AUTO'}
              </button>
            </div>
          ) : (
            <div className="rb-actions">
              <button
                type="button"
                className="rb-btn-side rb-btn-wide-side"
                onClick={() => {
                  setPhase('buy');
                  setMsg('Scegli il prezzo e compra una nuova cartella!');
                }}
              >
                CAMBIA PREZZO
              </button>
              <button type="button" className="rb-btn-main" onClick={start}>
                <Icon name="bingo" size={20} />
                NUOVA CARTELLA · {fmt(bet)}
              </button>
            </div>
          )}
        </>
      )}

      {rules && (
        <RulesPanel title="★ Regole Bingo" onClose={() => setRules(false)}>
          <p>Compra una cartella 5×5 (centro libero ★) e segui l'estrazione di 32 palline da 1 a 75. I numeri estratti sulla tua cartella si segnano da soli.</p>
          <ul>
            <li><strong>Una linea</strong> completa (riga, colonna o diagonale): paga ×5.</li>
            <li><strong>Doppia linea</strong>: paga ×20.</li>
            <li><strong>BINGO</strong>, cartella intera: paga ×200.</li>
            <li>Con AUTO le palline escono da sole; CHIUDI incassa il premio raggiunto finora.</li>
          </ul>
        </RulesPanel>
      )}
    </section>
  );
}

/* ================= SIC BO ================= */

const TOTAL_PAY: Record<number, number> = {
  4: 61, 5: 31, 6: 18, 7: 13, 8: 9, 9: 7, 10: 7, 11: 7, 12: 7,
  13: 9, 14: 13, 15: 18, 16: 31, 17: 61,
};

const PIPS: Record<number, number[]> = {
  1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
};

function Pips({ value }: { value: number }) {
  return (
    <>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={PIPS[value]?.includes(i) ? 'rb-pip' : 'rb-pip rb-pip-off'} />
      ))}
    </>
  );
}

export function Die({ value, small }: { value: number; small?: boolean }) {
  if (small) {
    return (
      <div
        className={`rb-die rb-die-small ${value === 1 ? 'rb-die-one' : ''}`}
        aria-label={`Dado ${value}`}
      >
        <div className="rb-face rb-face-flat">
          <Pips value={value} />
        </div>
      </div>
    );
  }
  const top = (value % 6) + 1;
  const right = ((value + 1) % 6) + 1;
  return (
    <div className="rb-die" aria-label={`Dado ${value}`}>
      <div className="rb-cube">
        <div className={`rb-face rb-face-front ${value === 1 ? 'rb-die-one' : ''}`}>
          <Pips value={value} />
        </div>
        <div className="rb-face rb-face-top">
          <Pips value={top} />
        </div>
        <div className="rb-face rb-face-right">
          <Pips value={right} />
        </div>
      </div>
    </div>
  );
}

/** Moltiplicatore totale (puntata inclusa) di una casella, 0 se perde. */
function sicPay(key: string, dice: [number, number, number]): number {
  const total = dice[0] + dice[1] + dice[2];
  const triple = dice[0] === dice[1] && dice[1] === dice[2];
  const count = (v: number) => dice.filter((d) => d === v).length;
  if (key.startsWith('total:')) {
    const pick = Number(key.slice(6));
    return total === pick ? (TOTAL_PAY[pick] ?? 7) : 0;
  }
  if (key.startsWith('pair:')) return count(Number(key.slice(5))) === 2 ? 11 : 0;
  if (key.startsWith('triple:')) return count(Number(key.slice(7))) === 3 ? 181 : 0;
  if (key.startsWith('single:')) {
    const c = count(Number(key.slice(7)));
    return [0, 2, 3, 4][c];
  }
  switch (key) {
    case 'small': return !triple && total >= 4 && total <= 10 ? 2 : 0;
    case 'big': return !triple && total >= 11 && total <= 17 ? 2 : 0;
    case 'even': return !triple && total % 2 === 0 ? 2 : 0;
    case 'odd': return !triple && total % 2 === 1 ? 2 : 0;
    case 'tripleAny': return triple ? 181 : 0;
    default: return 0;
  }
}

function sicBetLabel(key: string): string {
  if (key.startsWith('total:')) return `Totale ${key.slice(6)}`;
  if (key.startsWith('pair:')) return `Coppia di ${key.slice(5)}`;
  if (key.startsWith('triple:')) return `Triplo di ${key.slice(7)}`;
  if (key.startsWith('single:')) return `Singolo ${key.slice(7)}`;
  switch (key) {
    case 'small': return 'Piccolo';
    case 'big': return 'Grande';
    case 'even': return 'Pari';
    case 'odd': return 'Dispari';
    case 'tripleAny': return 'Triplo';
    default: return key;
  }
}

type SicTab = 'classic' | 'totals' | 'pairs' | 'singles';
type SicPhase = 'open' | 'closing' | 'shaking' | 'revealed';

export function SicBoGame(props: GameProps) {
  const [chip, setChip] = useState(50);
  const [bets, setBets] = useState<BetMap>({});
  const [tab, setTab] = useState<SicTab>('classic');
  const [dice, setDice] = useState<[number, number, number]>([3, 4, 5]);
  const [phase, setPhase] = useState<SicPhase>('open');
  const [profit, setProfit] = useState<number | null>(null);
  const [rules, setRules] = useState(false);
  const [msg, setMsg] = useState('Tocca le caselle per puntare, poi scuoti la campana!');

  const total = totalOf(bets);
  const busy = phase === 'closing' || phase === 'shaking';
  const diceTotal = dice[0] + dice[1] + dice[2];
  const isTriple = dice[0] === dice[1] && dice[1] === dice[2];

  const addBet = (key: string) => {
    if (busy) return;
    setBets((prev) => ({ ...prev, [key]: (prev[key] ?? 0) + chip }));
    sfx.chip();
    props.buzz(12);
  };

  const shake = async () => {
    if (busy) return;
    if (total === 0) {
      setMsg('Piazza almeno una puntata sulle caselle!');
      props.buzz(60);
      return;
    }
    if (!placeBet(props, total)) return;
    const placed = { ...bets };
    const wagered = total;
    setProfit(null);
    setPhase('closing');
    setMsg('La campana si chiude…');
    sfx.chipStack(3);
    props.buzz(30);
    await sleep(520);
    const d: [number, number, number] = [randInt(1, 6), randInt(1, 6), randInt(1, 6)];
    setDice(d);
    setPhase('shaking');
    setMsg('Scuoti, scuoti…');
    props.buzz([40, 50, 40, 50, 40, 50, 40]);
    sfx.diceShake(1250);
    await sleep(1250);
    setPhase('revealed');
    sfx.domeLift();
    const sum = d[0] + d[1] + d[2];
    const triple = d[0] === d[1] && d[1] === d[2];
    const payout = Object.entries(placed).reduce(
      (acc, [key, amount]) => acc + amount * sicPay(key, d),
      0,
    );
    setProfit(payout - wagered);
    const keys = Object.keys(placed);
    const label = keys.length === 1 ? sicBetLabel(keys[0]) : `${keys.length} puntate`;
    settle(props, 'sicbo', 'Sic Bo', wagered, payout, `${d.join('+')}=${sum} · ${label}`);
    setMsg(triple
      ? `TRIPLO di ${d[0]}! Totale ${sum}. ${payout ? `Vinci ${fmt(payout)} coins!` : 'La puntata è persa.'}`
      : payout > wagered
        ? `${d.join(' + ')} = ${sum}. Vinci ${fmt(payout)} coins!`
        : payout > 0
          ? `${d.join(' + ')} = ${sum}. Recuperi ${fmt(payout)} coins.`
          : `${d.join(' + ')} = ${sum}. Niente questa volta.`);
    // Monete dopo il sollevamento campana (domeLift ~0,5s); fanfara da celebrate.
    if (payout > wagered) { sfx.coins(12, 0.55); props.buzz([30, 40, 30, 40, 70]); }
    else if (payout > 0) sfx.coins(5, 0.55);
  };

  const winOf = (key: string) => phase === 'revealed' && sicPay(key, dice) > 0;
  const zone = isTriple
    ? `TRIPLO DI ${dice[0]}`
    : `${diceTotal <= 10 ? 'PICCOLO' : 'GRANDE'} · ${diceTotal % 2 === 0 ? 'PARI' : 'DISPARI'}`;

  return (
    <section className="game rb-game rb-sicbo">
      <RbHeader
        title="SIC BO"
        sub="Tre dadi sotto la campana · triplo paga ×181"
        color="#ffd23f"
        balance={props.state.balance}
        onRules={() => setRules(true)}
      />

      <div className="rb-sic-felt">
        <div className="rb-sic-scene-area">
          <div className="rb-sic-scene">
            <div className="rb-sic-plate" aria-hidden />
            <div className={`rb-dice-row ${phase === 'revealed' ? 'rb-dice-landed' : ''}`}>
              {dice.map((d, i) => (
                <div key={i} className="rb-die-wrap">
                  <Die value={d} />
                </div>
              ))}
            </div>
            <div className={`rb-dome rb-dome-${phase}`} aria-hidden>
              <div className="rb-dome-knob" />
              <div className="rb-dome-label">SIC BO</div>
              <div className="rb-dome-band" />
            </div>
          </div>
        </div>
        {phase === 'revealed' && (
          <div className="rb-sic-badge rb-pop">
            <span className="rb-sic-badge-total">TOTALE {diceTotal}</span>
            <span className="rb-sic-badge-zone">{zone}</span>
            {profit !== null && (
              <span className={profit >= 0 ? 'rb-profit-pos' : 'rb-profit-neg'}>
                {profit > 0 ? `+${fmt(profit)}` : profit < 0 ? `−${fmt(-profit)}` : '0'}
              </span>
            )}
          </div>
        )}
      </div>

      <RbTabs<SicTab>
        tabs={[
          { id: 'classic', label: 'Classiche' },
          { id: 'totals', label: 'Totali' },
          { id: 'pairs', label: 'Coppie/Tripli' },
          { id: 'singles', label: 'Singoli' },
        ]}
        value={tab}
        onChange={setTab}
        disabled={busy}
      />

      <div className="rb-bet-area">
        {tab === 'classic' && (
          <div className="rb-grid rb-grid-sic-classic">
            <BetCell cls="rb-c-blue" label="PICCOLO" sub="4–10 · paga ×2"
              amount={bets.small ?? 0} win={winOf('small')} disabled={busy}
              onClick={() => addBet('small')} />
            <BetCell cls="rb-c-red" label="GRANDE" sub="11–17 · paga ×2"
              amount={bets.big ?? 0} win={winOf('big')} disabled={busy}
              onClick={() => addBet('big')} />
            <BetCell cls="rb-c-green" label="PARI" sub="paga ×2"
              amount={bets.even ?? 0} win={winOf('even')} disabled={busy}
              onClick={() => addBet('even')} />
            <BetCell cls="rb-c-violet" label="DISPARI" sub="paga ×2"
              amount={bets.odd ?? 0} win={winOf('odd')} disabled={busy}
              onClick={() => addBet('odd')} />
            <BetCell cls="rb-c-amber rb-cell-wide" label="QUALSIASI TRIPLO" sub="tre dadi uguali · paga ×181"
              amount={bets.tripleAny ?? 0} win={winOf('tripleAny')} disabled={busy}
              style={{ gridColumn: '1 / -1' }}
              onClick={() => addBet('tripleAny')} />
          </div>
        )}
        {tab === 'totals' && (
          <div className="rb-grid rb-grid-totals">
            {Array.from({ length: 14 }, (_, i) => i + 4).map((t) => (
              <BetCell
                key={t}
                cls="rb-c-bordeaux"
                label={String(t)}
                sub={`×${(TOTAL_PAY[t] ?? 7) - 1}`}
                amount={bets[`total:${t}`] ?? 0}
                win={winOf(`total:${t}`)}
                disabled={busy}
                smallBadge
                onClick={() => addBet(`total:${t}`)}
              />
            ))}
          </div>
        )}
        {tab === 'pairs' && (
          <div className="rb-grid rb-grid-pairs">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <BetCell
                key={`pair-${n}`}
                cls="rb-c-green"
                amount={bets[`pair:${n}`] ?? 0}
                win={winOf(`pair:${n}`)}
                disabled={busy}
                smallBadge
                onClick={() => addBet(`pair:${n}`)}
              >
                <span className="rb-pair-dice">
                  <Die value={n} small />
                  <Die value={n} small />
                </span>
                <span className="rb-cell-sub rb-sub-gold">coppia ×11</span>
              </BetCell>
            ))}
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <BetCell
                key={`triple-${n}`}
                cls="rb-c-amber"
                label={`${n}${n}${n}`}
                sub="triplo ×181"
                amount={bets[`triple:${n}`] ?? 0}
                win={winOf(`triple:${n}`)}
                disabled={busy}
                smallBadge
                onClick={() => addBet(`triple:${n}`)}
              />
            ))}
          </div>
        )}
        {tab === 'singles' && (
          <div className="rb-grid rb-grid-singles">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <BetCell
                key={n}
                cls="rb-c-violet"
                amount={bets[`single:${n}`] ?? 0}
                win={winOf(`single:${n}`)}
                disabled={busy}
                onClick={() => addBet(`single:${n}`)}
              >
                <span className="rb-single-num">{n}</span>
                <span className="rb-cell-sub">×2 · ×3 · ×4</span>
              </BetCell>
            ))}
          </div>
        )}
      </div>

      <p className="rb-msg">{msg}</p>

      <div className="rb-chipwrap">
        <ChipRow value={chip} onChange={setChip} disabled={busy} />
      </div>

      <RbActions
        mainLabel="SCUOTI"
        total={total}
        icon={<Icon name="dice" size={20} />}
        disabled={busy}
        onMain={() => void shake()}
        onClear={() => setBets({})}
        onDouble={() => setBets((prev) => Object.fromEntries(
          Object.entries(prev).map(([k, v]) => [k, v * 2]),
        ))}
      />

      {rules && (
        <RulesPanel title="★ Regole Sic Bo" onClose={() => setRules(false)}>
          <p>Scegli una fiche e tocca le caselle per puntare su più esiti insieme. Poi scuoti la campana: escono tre dadi.</p>
          <ul>
            <li><strong>Piccolo 4–10 / Grande 11–17 / Pari / Dispari</strong>: pagano ×2, ma perdono col triplo.</li>
            <li><strong>Totale esatto</strong>: da ×6 a ×60 secondo il numero.</li>
            <li><strong>Coppia specifica</strong> ×11 · <strong>triplo specifico o qualsiasi</strong> ×181.</li>
            <li><strong>Singolo</strong>: paga ×2, ×3 o ×4 se il numero esce 1, 2 o 3 volte.</li>
          </ul>
        </RulesPanel>
      )}
    </section>
  );
}
