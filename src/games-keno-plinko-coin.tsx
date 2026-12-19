import { useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Bulbs, CoinFace, Icon } from './art';
import type { GameProps } from './common';
import { ChipRow, placeBet, settle, shuffled, sleep } from './common';
import { fmt } from './state';
import { sfx } from './sound';
import './styles-keno-plinko-coin.css';

/* ============================================================
   DRUMS LUCK — Keno / Plinko / Testa o Croce
   Presentazione identica alla versione Muse: tavoli neon/oro,
   tutto in una schermata, classi con prefisso kp-.
   Logica, pagamenti e storico invariati.
   ============================================================ */

const cssVars = (vars: Record<string, string | number>) => vars as CSSProperties;

/* ---------- Header tavolo + regole ---------- */

function KpHeader({
  title, accent, balance, onRules,
}: { title: string; accent: string; balance: number; onRules: () => void }) {
  return (
    <>
      <div className="kp-head">
        <h2 className="kp-title">
          <span className="kp-title-star" style={{ color: accent }} aria-hidden="true">★</span>
          {title}
        </h2>
        <div className="kp-head-right">
          <button type="button" className="kp-rules-btn" aria-label={`Regole ${title}`} onClick={() => { sfx.tap(); onRules(); }}>?</button>
          <span className="kp-balance" aria-label={`Saldo ${fmt(balance)} coins`}>
            <Icon name="coins" size={19} />
            <strong>{fmt(balance)}</strong>
          </span>
        </div>
      </div>
      <div className="kp-bulbs kp-hide-short" aria-hidden="true"><Bulbs count={18} /></div>
    </>
  );
}

function KpRules({
  title, open, onClose, children,
}: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="kp-rules-backdrop" role="dialog" aria-modal="true" aria-label={`Regole ${title}`} onClick={onClose}>
      <div className="kp-rules-panel" onClick={(e) => e.stopPropagation()}>
        <h3 className="kp-rules-title">★ {title} — REGOLE</h3>
        <div className="kp-rules-text">{children}</div>
        <button type="button" className="kp-action kp-action-gold kp-rules-close" onClick={() => { sfx.tap(); onClose(); }}>HO CAPITO</button>
      </div>
    </div>
  );
}

function KpBetRow({
  bet, setBet, disabled,
}: { bet: number; setBet: (v: number) => void; disabled?: boolean }) {
  return (
    <div className="kp-betrow">
      <span className="kp-bet-label">PUNTATA</span>
      <ChipRow value={bet} onChange={setBet} disabled={disabled} />
    </div>
  );
}

/* ================= KENO ================= */

// Moltiplicatori per [numeri scelti][indovinati]
const KENO_PAY: Record<number, Record<number, number>> = {
  1: { 1: 3 },
  2: { 2: 12 },
  3: { 2: 2, 3: 42 },
  4: { 2: 1, 3: 5, 4: 100 },
  5: { 3: 3, 4: 12, 5: 300 },
  6: { 3: 1, 4: 4, 5: 40, 6: 800 },
  7: { 3: 1, 4: 2, 5: 15, 6: 120, 7: 2000 },
  8: { 4: 2, 5: 8, 6: 60, 7: 600, 8: 5000 },
  9: { 4: 1, 5: 4, 6: 25, 7: 250, 8: 2500, 9: 10000 },
  10: { 5: 2, 6: 10, 7: 80, 8: 800, 9: 5000, 10: 25000 },
};

// Colore per decina: blu / rosa / viola / verde / arancio / ciano / magenta / lime
const KENO_DECADE = ['#38bdf8', '#f472b6', '#a78bfa', '#4ade80', '#fb923c', '#22d3ee', '#ff2e9a', '#a3e635'];
const decadeColor = (n: number) => KENO_DECADE[Math.min(7, Math.floor((n - 1) / 10))];

export function KenoGame(props: GameProps) {
  const [bet, setBet] = useState(50);
  const [picks, setPicks] = useState<number[]>([]);
  const [drawn, setDrawn] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [rules, setRules] = useState(false);
  const [msg, setMsg] = useState('Scegli da 1 a 10 numeri fortunati (o AUTO) e gioca!');
  const skipRef = useRef(false);

  const toggle = (n: number) => {
    if (playing) return;
    if (!picks.includes(n) && picks.length >= 10) {
      sfx.error();
      props.buzz(60);
      return;
    }
    sfx.kenoPop(!picks.includes(n));
    props.buzz(12);
    setDrawn([]);
    setPicks((p) => p.includes(n) ? p.filter((x) => x !== n)
      : p.length >= 10 ? p : [...p, n]);
  };

  const autoPick = () => {
    if (playing) return;
    sfx.tap();
    props.buzz([15, 30, 15]);
    setDrawn([]);
    setPicks(shuffled(Array.from({ length: 80 }, (_, i) => i + 1)).slice(0, 10).sort((a, b) => a - b));
  };

  const clear = () => {
    if (playing) return;
    sfx.tap();
    setPicks([]);
    setDrawn([]);
    setMsg('Scegli da 1 a 10 numeri fortunati (o AUTO) e gioca!');
  };

  const play = async () => {
    if (playing) return;
    if (picks.length === 0) { props.toast('Scegli almeno un numero.'); sfx.error(); props.buzz(60); return; }
    if (!placeBet(props, bet)) return;
    skipRef.current = false;
    sfx.chipStack(3);
    setPlaying(true);
    setDrawn([]);
    setMsg('Estrazione in corso…');
    const pool = shuffled(Array.from({ length: 80 }, (_, i) => i + 1)).slice(0, 20);
    const soFar: number[] = [];
    for (const n of pool) {
      soFar.push(n);
      setDrawn([...soFar]);
      sfx.kenoPop(picks.includes(n));
      if (picks.includes(n)) props.buzz([25, 30, 25]);
      if (skipRef.current) break;
      await sleep(155);
    }
    if (soFar.length < pool.length) setDrawn([...pool]);
    const hits = picks.filter((p) => pool.includes(p)).length;
    const mult = KENO_PAY[picks.length]?.[hits] ?? 0;
    const payout = bet * mult;
    settle(props, 'keno', 'Keno', bet, payout, `${hits}/${picks.length} indovinati`);
    setMsg(payout > 0
      ? `${hits} indovinati su ${picks.length}: vinci ${fmt(payout)} coins (×${fmt(mult)})!`
      : `${hits} indovinati su ${picks.length}. Niente questa volta.`);
    // Fanfara gia da celebrate (in settle) se payout > puntata: solo monete.
    if (payout > bet) { sfx.coins(12); props.buzz([30, 40, 30, 40, 70]); }
    else if (payout > 0) sfx.coins(5);
    setPlaying(false);
  };

  const hits = picks.filter((p) => drawn.includes(p)).length;
  const payTable = KENO_PAY[picks.length] ?? {};
  const payEntries = Object.entries(payTable)
    .map(([h, m]) => [Number(h), m] as const)
    .sort((a, b) => a[0] - b[0]);
  const lastBall = drawn.length > 0 ? drawn[drawn.length - 1] : null;

  return (
    <section className="game kp-game kp-keno">
      <KpHeader title="KENO" accent="#34d399" balance={props.state.balance} onRules={() => setRules(true)} />

      <div className="kp-keno-status">
        {lastBall !== null ? (
          <span
            key={drawn.length}
            className="kp-keno-ball"
            style={cssVars({ '--kp-c': decadeColor(lastBall) })}
            aria-label={`Ultima pallina ${lastBall}`}
          >
            {lastBall}
          </span>
        ) : (
          <span className="kp-keno-ball kp-keno-ball-empty" aria-hidden="true">★</span>
        )}
        <div className="kp-keno-status-mid">
          <p className="kp-keno-msg">{msg}</p>
          <p className="kp-keno-counters">
            Scelti <strong>{picks.length}/10</strong>
            <span aria-hidden="true"> · </span>
            Estratti <strong>{drawn.length}/20</strong>
          </p>
        </div>
        <span className={`kp-keno-hits ${hits > 0 ? 'kp-keno-hits-on' : ''}`}>
          <small>INDOVINATI</small>
          <strong>★ {hits}</strong>
        </span>
      </div>

      <div className="kp-keno-grid" role="group" aria-label="Griglia Keno da 1 a 80">
        {Array.from({ length: 80 }, (_, i) => i + 1).map((n) => {
          const picked = picks.includes(n);
          const isDrawn = drawn.includes(n);
          const state = picked && isDrawn ? 'kp-cell-hit' : picked ? 'kp-cell-pick' : isDrawn ? 'kp-cell-drawn' : '';
          return (
            <button
              key={n}
              type="button"
              onClick={() => toggle(n)}
              aria-pressed={picked}
              aria-label={`Numero ${n}${picked ? ', scelto' : ''}${isDrawn ? ', estratto' : ''}`}
              className={`kp-keno-cell ${state}`}
              style={cssVars({ '--kp-c': decadeColor(n) })}
            >
              {n}
              {picked && isDrawn && <span className="kp-cell-star" aria-hidden="true">★</span>}
            </button>
          );
        })}
      </div>

      <div className="kp-pay-strip" aria-label="Pagamenti per i numeri scelti">
        {payEntries.length > 0 ? payEntries.map(([h, m]) => (
          <span
            key={h}
            className={`kp-pay-pill ${drawn.length > 0 && hits === h ? 'kp-pay-on' : ''}`}
          >
            {h} → ×{fmt(m)}
          </span>
        )) : (
          <span className="kp-pay-pill kp-pay-hint">Scegli i numeri per vedere i pagamenti</span>
        )}
      </div>

      <KpBetRow bet={bet} setBet={setBet} disabled={playing} />

      <div className="kp-actions">
        <button type="button" className="kp-action kp-action-emerald" disabled={playing} onClick={autoPick}>
          AUTO
        </button>
        {playing ? (
          <button type="button" className="kp-action kp-action-green kp-action-main" onClick={() => { sfx.tap(); skipRef.current = true; }}>
            SALTA ≫
          </button>
        ) : (
          <button type="button" className="kp-action kp-action-gold kp-action-main" onClick={() => void play()}>
            GIOCA <span className="kp-action-amount">· {fmt(bet)}</span>
          </button>
        )}
        <button type="button" className="kp-action kp-action-ghost" disabled={playing} onClick={clear}>
          CANCELLA
        </button>
      </div>

      <KpRules title="KENO" open={rules} onClose={() => setRules(false)}>
        <p>Scegli da <strong>1 a 10 numeri</strong> sulla griglia 1–80, oppure premi <strong>AUTO</strong> per farli scegliere al caso.</p>
        <p>Vengono estratte <strong>20 palline</strong>: più numeri indovini, più vinci, fino a <strong>×25.000</strong> con 10 numeri tutti indovinati.</p>
        <p>La striscia sotto la griglia mostra i pagamenti per quanti numeri hai scelto; durante l'estrazione puoi premere <strong>SALTA</strong> per vedere subito il risultato.</p>
      </KpRules>
    </section>
  );
}

/* ================= PLINKO ================= */

type Risk = 'basso' | 'medio' | 'alto';

// Tabelle moltiplicatori (simmetriche) per righe/rischio.
const PLINKO_TABLES: Record<number, Record<Risk, number[]>> = {
  8: {
    basso: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
    medio: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
    alto: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
  },
  12: {
    basso: [10, 3, 1.6, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 1.6, 3, 10],
    medio: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
    alto: [170, 24, 8.1, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 8.1, 24, 170],
  },
  16: {
    basso: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16],
    medio: [110, 41, 10, 5, 3, 1.5, 1, 0.5, 0.3, 0.5, 1, 1.5, 3, 5, 10, 41, 110],
    alto: [1000, 130, 26, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 26, 130, 1000],
  },
};

const fmtMult = (m: number) => (Number.isInteger(m) ? String(m) : String(m).replace('.', ','));

// Geometria tavolo: piramide dal 12% all'81% dell'altezza, caselle dal 4% al 96%.
const PLINKO_LEFT = 4;
const PLINKO_WIDTH = 92;
const PLINKO_TOP = 12;
const PLINKO_BOTTOM = 81;
const pitchOf = (rows: number) => PLINKO_WIDTH / (rows + 1);
const slotCenterX = (rows: number, slot: number) => PLINKO_LEFT + (slot + 0.5) * pitchOf(rows);
const pegY = (rows: number, r: number) => PLINKO_TOP + (r * (PLINKO_BOTTOM - PLINKO_TOP)) / (rows - 1);
const stepMsOf = (rows: number) => (rows === 8 ? 215 : rows === 12 ? 185 : 155);

interface Ball { id: number; rows: number; path: number[]; step: number; done: boolean }
interface WinTag { id: number; rows: number; slot: number; amount: number }

const slotClass = (m: number) =>
  m >= 100 ? 'kp-slot-gold' : m >= 10 ? 'kp-slot-fuchsia' : m >= 3 ? 'kp-slot-blue' : m >= 1 ? 'kp-slot-green' : 'kp-slot-grey';

export function PlinkoGame(props: GameProps) {
  const [bet, setBet] = useState(50);
  const [rows, setRows] = useState<8 | 12 | 16>(12);
  const [risk, setRisk] = useState<Risk>('medio');
  const [balls, setBalls] = useState<Ball[]>([]);
  const [winTags, setWinTags] = useState<WinTag[]>([]);
  const [lastSlot, setLastSlot] = useState<number | null>(null);
  const [rules, setRules] = useState(false);
  const [msg, setMsg] = useState('Lascia cadere la pallina tra i pioli!');
  const idRef = useRef(0);
  const lastPegRef = useRef(0);
  const table = PLINKO_TABLES[rows][risk];

  const drop = (count: number) => {
    for (let k = 0; k < count; k++) {
      setTimeout(() => dropOne(), k * 350);
    }
  };

  const dropOne = () => {
    if (!placeBet(props, bet)) return;
    sfx.tap();
    props.buzz(15);
    const rowsAtDrop = rows;
    const betAtDrop = bet;
    const tableAtDrop = table;
    const stepMs = stepMsOf(rowsAtDrop);
    const path: number[] = [0];
    let pos = 0;
    for (let r = 0; r < rowsAtDrop; r++) {
      if (Math.random() < 0.5) pos += 1;
      path.push(pos);
    }
    const id = ++idRef.current;
    const ball: Ball = { id, rows: rowsAtDrop, path, step: 0, done: false };
    setBalls((b) => [...b.slice(-7), ball]);
    const timer = setInterval(() => {
      setBalls((bs) => bs.map((b) => {
        if (b.id !== id) return b;
        const step = Math.min(b.step + 1, rowsAtDrop);
        return { ...b, step, done: step >= rowsAtDrop };
      }));
      const now = Date.now();
      if (now - lastPegRef.current >= 60) {
        lastPegRef.current = now;
        sfx.plinkoPeg();
      }
    }, stepMs);
    setTimeout(() => {
      clearInterval(timer);
      const slot = path[rowsAtDrop];
      const mult = tableAtDrop[slot];
      const payout = Math.round(betAtDrop * mult);
      setLastSlot(slot);
      if (mult >= 1) {
        sfx.plinkoLand();
        props.buzz(payout > betAtDrop ? [30, 40, 30, 40, 70] : 25);
      }
      settle(props, 'plinko', 'Plinko', betAtDrop, payout, `Casella ×${fmtMult(mult)}`);
      setMsg(payout > betAtDrop
        ? `Casella ×${fmtMult(mult)}: vinci ${fmt(payout)} coins!`
        : `Casella ×${fmtMult(mult)}: incassi ${fmt(payout)} coins.`);
      setWinTags((w) => [...w.slice(-5), { id, rows: rowsAtDrop, slot, amount: payout }]);
      setTimeout(() => setWinTags((w) => w.filter((t) => t.id !== id)), 1500);
      setTimeout(() => setBalls((bs) => bs.filter((b) => b.id !== id)), 1200);
    }, stepMs * rowsAtDrop + 200);
  };

  const pegRows = useMemo(() => Array.from({ length: rows }, (_, r) => r), [rows]);
  const falling = balls.length > 0;

  // Piolo appena colpito da ogni pallina in caduta (riga step-1, indice path[step-1]+1).
  const hitPegs = useMemo(() => {
    const set = new Set<string>();
    for (const b of balls) {
      if (b.step >= 1 && !b.done) set.add(`${b.step - 1}:${b.path[b.step - 1] + 1}`);
    }
    return set;
  }, [balls]);

  const ballPos = (b: Ball) => {
    const pitch = pitchOf(b.rows);
    const col = b.path[b.step];
    const x = 50 + (col - b.step / 2) * pitch;
    if (b.step === 0) return { x, y: 6 };
    if (b.done) return { x: slotCenterX(b.rows, col), y: 92.6 };
    const rowGap = (PLINKO_BOTTOM - PLINKO_TOP) / (b.rows - 1);
    const y = PLINKO_TOP + (b.step - 1) * rowGap + rowGap * 0.55;
    return { x, y };
  };

  return (
    <section className="game kp-game kp-plinko">
      <KpHeader title="PLINKO" accent="#ff2e9a" balance={props.state.balance} onRules={() => setRules(true)} />

      <div className="kp-plinko-area">
        <div className="kp-plinko-table" style={cssVars({ '--kp-rows': rows })}>
          <span className="kp-funnel-bar kp-funnel-left" aria-hidden="true" />
          <span className="kp-funnel-bar kp-funnel-right" aria-hidden="true" />
          <span className="kp-funnel-arrow" aria-hidden="true" />

          {pegRows.map((r) => {
            const pitch = pitchOf(rows);
            return Array.from({ length: r + 3 }, (_, i) => {
              const x = 50 + (i - (r + 2) / 2) * pitch;
              return (
                <span
                  key={`${r}-${i}`}
                  className={`kp-peg ${hitPegs.has(`${r}:${i}`) ? 'kp-peg-hit' : ''}`}
                  style={{ left: `${x}%`, top: `${pegY(rows, r)}%` }}
                  aria-hidden="true"
                />
              );
            });
          })}

          {balls.map((b) => {
            const { x, y } = ballPos(b);
            return (
              <span
                key={b.id}
                className={`kp-plinko-ball ${b.done ? 'kp-plinko-ball-done' : ''}`}
                style={cssVars({
                  left: `${x}%`,
                  top: `${y}%`,
                  '--kp-step': `${stepMsOf(b.rows)}ms`,
                })}
                aria-hidden="true"
              />
            );
          })}

          {winTags.map((t) => (
            <span
              key={t.id}
              className="kp-win-tag"
              style={{ left: `${slotCenterX(t.rows, t.slot)}%` }}
              aria-hidden="true"
            >
              +{fmt(t.amount)}
            </span>
          ))}

          <div className="kp-plinko-slots">
            {table.map((m, i) => (
              <span
                key={i}
                className={`kp-plinko-slot ${slotClass(m)} ${fmtMult(m).length >= 4 ? 'kp-slot-long' : ''} ${lastSlot === i ? 'kp-slot-win' : ''}`}
              >
                {fmtMult(m)}
              </span>
            ))}
          </div>
        </div>
      </div>

      <p className="kp-msg">{msg}</p>

      <div className="kp-seg-groups">
        <div className="kp-seg-group" role="group" aria-label="Righe">
          {([8, 12, 16] as const).map((r) => (
            <button
              key={r}
              type="button"
              disabled={falling}
              aria-pressed={rows === r}
              className={`kp-seg kp-seg-num ${rows === r ? 'kp-seg-on' : ''}`}
              onClick={() => { sfx.tap(); setRows(r); setLastSlot(null); }}
            >
              {r}
            </button>
          ))}
        </div>
        <div className="kp-seg-group" role="group" aria-label="Rischio">
          {(['basso', 'medio', 'alto'] as Risk[]).map((r) => (
            <button
              key={r}
              type="button"
              disabled={falling}
              aria-pressed={risk === r}
              className={`kp-seg ${risk === r ? 'kp-seg-on' : ''}`}
              onClick={() => { sfx.tap(); setRisk(r); setLastSlot(null); }}
            >
              {r[0].toUpperCase() + r.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <KpBetRow bet={bet} setBet={setBet} />

      <div className="kp-actions">
        <button type="button" className="kp-action kp-action-gold kp-action-main" onClick={() => drop(1)}>
          <Icon name="plinko" size={20} /> LANCIA · {fmt(bet)}
        </button>
        <button type="button" className="kp-action kp-action-fuchsia kp-action-x5" onClick={() => drop(5)}>
          ×5
        </button>
      </div>

      <KpRules title="PLINKO" open={rules} onClose={() => setRules(false)}>
        <p>La pallina cade dall'imbuto e rimbalza tra i pioli: la casella in cui atterra moltiplica la puntata, fino a <strong>×1.000</strong> ai bordi.</p>
        <p>Con più <strong>righe</strong> (8, 12 o 16) e <strong>rischio alto</strong> i bordi pagano tantissimo, ma il centro restituisce solo una parte della puntata.</p>
        <p>Con <strong>×5</strong> lanci cinque palline una dopo l'altra, ognuna con la stessa puntata.</p>
      </KpRules>
    </section>
  );
}

/* ================= TESTA O CROCE ================= */

export function CoinGame(props: GameProps) {
  const [bet, setBet] = useState(50);
  const [side, setSide] = useState<'T' | 'C'>('T');
  const [flipping, setFlipping] = useState(false);
  const [face, setFace] = useState<'T' | 'C'>('T');
  const [spins, setSpins] = useState(0);
  const [landedWin, setLandedWin] = useState(false);
  const [rules, setRules] = useState(false);
  const [msg, setMsg] = useState('Scegli TESTA o CROCE, punta e lancia la moneta!');
  const pot = props.state.coinPot;
  const streak = props.state.coinStreak;

  const flip = async (usePot: boolean) => {
    if (flipping) return;
    const stake = usePot ? pot : bet;
    if (stake <= 0) return;
    if (!usePot && !placeBet(props, bet)) return;
    if (usePot) props.apply((d) => { d.coinPot = 0; });
    setFlipping(true);
    setLandedWin(false);
    setMsg('La moneta vola…');
    if (usePot) sfx.chipStack(4); else sfx.chip();
    sfx.coinFlip();
    props.buzz([30, 40, 30]);
    const result: 'T' | 'C' = Math.random() < 0.5 ? 'T' : 'C';
    const extra = result === face ? 10 : 11; // mezzi giri: 5 giri pieni, atterra sulla faccia giusta
    setSpins((s) => s + extra);
    await sleep(1850);
    sfx.coinLand();
    setFace(result);
    const won = result === side;
    const newPot = won ? stake * 2 : 0;
    props.apply((d) => {
      d.coinPot = newPot;
      d.coinHistory = [result, ...d.coinHistory].slice(0, 18);
      if (won) {
        d.coinStreak += 1;
        d.coinBestStreak = Math.max(d.coinBestStreak, d.coinStreak);
      } else d.coinStreak = 0;
    });
    // Statistica: la vincita resta "in gioco" finché non incassa.
    settle(props, 'coin', 'Testa o Croce', stake, won ? stake : 0,
      `${result === 'T' ? 'TESTA' : 'CROCE'} · ${won ? 'indovinato' : 'sbagliato'}`);
    if (won) {
      props.apply((d) => { d.balance -= stake; }); // resta nel piatto, non sul saldo
      setMsg(`È uscito ${result === 'T' ? 'TESTA' : 'CROCE'}! Hai ${fmt(newPot)} in gioco: incassi o raddoppi?`);
      sfx.coins(8, 0.18);
      props.buzz([30, 40, 30, 40, 70]);
    } else {
      setMsg(`È uscito ${result === 'T' ? 'TESTA' : 'CROCE'}. ${usePot ? 'Piatto perso, saldo intatto.' : 'Puntata persa.'}`);
      props.buzz(50);
    }
    setLandedWin(won);
    setFlipping(false);
  };

  const cashOut = () => {
    if (pot <= 0 || flipping) return;
    props.apply((d) => {
      d.balance += d.coinPot;
      d.history.unshift({ game: 'Testa o Croce', text: `Incassati ${fmt(d.coinPot)}`, delta: d.coinPot, at: Date.now() });
      d.history = d.history.slice(0, 40);
      d.coinPot = 0;
      d.coinStreak = 0;
    });
    props.celebrate(pot);
    setMsg(`Incassati ${fmt(pot)} coins sul saldo!`);
    sfx.chaChing();
    props.buzz([30, 40, 30, 40, 70]);
  };

  // Prima del lancio la moneta mostra il lato scelto (gira di 180° se cambia).
  const previewOffset = !flipping && pot === 0 && side !== face ? 180 : 0;
  const rotation = spins * 180 + previewOffset;
  const history = props.state.coinHistory.slice(0, 10).reverse();

  return (
    <section className="game kp-game kp-coin-game">
      <KpHeader title="TESTA O CROCE" accent="#ffd23f" balance={props.state.balance} onRules={() => setRules(true)} />

      <div className="kp-coin-stage">
        <span className="kp-coin-rays" aria-hidden="true" />
        {streak > 0 && (
          <span className={`kp-streak-badge ${streak >= 2 ? 'kp-streak-hot' : ''}`}>
            <Icon name="flame" size={16} /> Serie ×{streak}
          </span>
        )}
        {pot > 0 && (
          <span className="kp-pot-badge">IN GIOCO {fmt(pot)}</span>
        )}

        <div className={`kp-coin-wrap ${flipping ? 'kp-coin-jumping' : ''}`}>
          <div
            className={`kp-coin3d ${flipping ? 'kp-coin3d-flipping' : ''}`}
            style={{ transform: `rotateY(${rotation}deg)` }}
            role="img"
            aria-label={flipping ? 'Moneta in volo' : `Moneta: ${face === 'T' ? 'Testa' : 'Croce'}`}
          >
            <div className={`kp-coin-face kp-coin-front ${landedWin && !flipping && face === 'T' ? 'kp-face-win' : ''}`}>
              <CoinFace side="T" />
            </div>
            <div className={`kp-coin-face kp-coin-back ${landedWin && !flipping && face === 'C' ? 'kp-face-win' : ''}`}>
              <CoinFace side="C" />
            </div>
          </div>
          <span className={`kp-coin-shadow ${flipping ? 'kp-coin-shadow-jump' : ''}`} aria-hidden="true" />
        </div>
      </div>

      <div className="kp-coin-history kp-hide-short" aria-label="Ultime facce uscite">
        <span className="kp-history-label">ULTIME</span>
        {history.length > 0 ? history.map((h, i) => (
          <span key={i} className={`kp-history-dot ${h === 'T' ? 'kp-history-t' : 'kp-history-c'}`}>{h}</span>
        )) : (
          <span className="kp-history-empty">nessun lancio ancora</span>
        )}
      </div>

      <p className="kp-msg kp-msg-2lines">{msg}</p>

      <div className="kp-side-row" role="group" aria-label="Scegli il lato">
        {(['T', 'C'] as const).map((s) => (
          <button
            key={s}
            type="button"
            disabled={flipping}
            aria-pressed={side === s}
            className={`kp-side-btn ${side === s ? 'kp-side-on' : ''}`}
            onClick={() => { sfx.tap(); props.buzz(10); setSide(s); }}
          >
            <span className="kp-mini-coin" aria-hidden="true">{s}</span>
            {s === 'T' ? 'TESTA' : 'CROCE'}
            {side === s && <span className="kp-side-star" aria-hidden="true">★</span>}
          </button>
        ))}
      </div>

      {pot > 0 ? (
        <div className="kp-actions kp-decision">
          <button type="button" className="kp-action kp-action-green kp-action-half" disabled={flipping} onClick={cashOut}>
            <Icon name="coins" size={19} /> INCASSA <span className="kp-action-amount">{fmt(pot)}</span>
          </button>
          <button
            type="button"
            className="kp-action kp-action-gold kp-action-half"
            disabled={flipping}
            onClick={() => void flip(true)}
          >
            <Icon name="flame" size={20} /> RADDOPPIA
          </button>
        </div>
      ) : (
        <>
          <KpBetRow bet={bet} setBet={setBet} disabled={flipping} />
          <div className="kp-actions">
            <button
              type="button"
              className="kp-action kp-action-gold kp-action-main"
              disabled={flipping}
              onClick={() => void flip(false)}
            >
              <Icon name="coin" size={20} /> LANCIA LA MONETA <span className="kp-action-amount">· {fmt(bet)}</span>
            </button>
          </div>
        </>
      )}

      <KpRules title="TESTA O CROCE" open={rules} onClose={() => setRules(false)}>
        <p>Scegli <strong>TESTA</strong> o <strong>CROCE</strong> e lancia la moneta: se indovini, la puntata <strong>raddoppia</strong> e resta in gioco.</p>
        <p>A quel punto decidi tu: <strong>INCASSA</strong> e porta tutto sul saldo, oppure <strong>RADDOPPIA</strong> e rilancia con l'intero piatto per vincerne il doppio.</p>
        <p>Se sbagli perdi il piatto in gioco; la serie 🔥 conta quante volte di fila hai indovinato.</p>
      </KpRules>
    </section>
  );
}
