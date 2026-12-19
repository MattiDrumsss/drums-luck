import { useMemo, useRef, useState } from 'react';
import { CoinFace, Icon } from './art';
import type { GameProps } from './common';
import { ChipRow, GameHeader, placeBet, randInt, settle, shuffled, sleep } from './common';
import { fmt } from './state';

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

export function KenoGame(props: GameProps) {
  const [bet, setBet] = useState(50);
  const [picks, setPicks] = useState<number[]>([]);
  const [drawn, setDrawn] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [msg, setMsg] = useState('Scegli da 1 a 10 numeri fortunati (o AUTO) e gioca!');

  const toggle = (n: number) => {
    if (playing) return;
    setDrawn([]);
    setPicks((p) => p.includes(n) ? p.filter((x) => x !== n)
      : p.length >= 10 ? p : [...p, n]);
  };

  const autoPick = () => {
    if (playing) return;
    setDrawn([]);
    setPicks(shuffled(Array.from({ length: 80 }, (_, i) => i + 1)).slice(0, 10).sort((a, b) => a - b));
  };

  const play = async () => {
    if (playing) return;
    if (picks.length === 0) { props.toast('Scegli almeno un numero.'); return; }
    if (!placeBet(props, bet)) return;
    setPlaying(true);
    setDrawn([]);
    setMsg('Estrazione in corso…');
    const pool = shuffled(Array.from({ length: 80 }, (_, i) => i + 1)).slice(0, 20);
    const soFar: number[] = [];
    for (const n of pool) {
      soFar.push(n);
      setDrawn([...soFar]);
      props.playTone(picks.includes(n) ? 1200 : 600, 0.07, 'sine');
      if (picks.includes(n)) props.buzz(20);
      await sleep(260);
    }
    const hits = picks.filter((p) => pool.includes(p)).length;
    const mult = KENO_PAY[picks.length]?.[hits] ?? 0;
    const payout = bet * mult;
    settle(props, 'keno', 'Keno', bet, payout, `${hits}/${picks.length} indovinati`);
    setMsg(payout > 0
      ? `${hits} indovinati su ${picks.length}: vinci ${fmt(payout)} coins (×${fmt(mult)})!`
      : `${hits} indovinati su ${picks.length}. Niente questa volta.`);
    setPlaying(false);
  };

  const hits = picks.filter((p) => drawn.includes(p)).length;
  const payTable = KENO_PAY[picks.length] ?? {};

  return (
    <section className="game">
      <GameHeader title="KENO" sub="Griglia 1–80 · estrazione di 20 palline · fino a ×25.000" />
      <div className="keno-grid">
        {Array.from({ length: 80 }, (_, i) => i + 1).map((n) => {
          const picked = picks.includes(n);
          const isDrawn = drawn.includes(n);
          return (
            <button key={n} type="button" onClick={() => toggle(n)} aria-pressed={picked}
              className={`keno-cell ${picked && isDrawn ? 'keno-hit' : picked ? 'keno-pick' : isDrawn ? 'keno-drawn' : ''}`}>
              {n}
            </button>
          );
        })}
      </div>
      <p className="game-msg">{msg}</p>
      <div className="keno-info">
        <span>Scelti: <strong>{picks.length}/10</strong></span>
        <span>Indovinati: <strong>{hits}</strong></span>
        {picks.length > 0 && (
          <span className="muted">
            Pagamenti: {Object.entries(payTable).map(([h, m]) => `${h}→×${fmt(m)}`).join(' · ') || '—'}
          </span>
        )}
      </div>
      <ChipRow value={bet} onChange={setBet} disabled={playing} />
      <div className="action-row">
        <button type="button" className="btn btn-ghost" disabled={playing} onClick={autoPick}>AUTO 10</button>
        <button type="button" className="btn btn-ghost" disabled={playing}
          onClick={() => { setPicks([]); setDrawn([]); }}>PULISCI</button>
        <button type="button" className="btn btn-main" disabled={playing} onClick={() => void play()}>
          <Icon name="keno" size={18} /> GIOCA · {fmt(bet)}
        </button>
      </div>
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

interface Ball { id: number; path: number[]; step: number; done: boolean }

export function PlinkoGame(props: GameProps) {
  const [bet, setBet] = useState(50);
  const [rows, setRows] = useState<8 | 12 | 16>(12);
  const [risk, setRisk] = useState<Risk>('medio');
  const [balls, setBalls] = useState<Ball[]>([]);
  const [lastSlot, setLastSlot] = useState<number | null>(null);
  const [msg, setMsg] = useState('Lascia cadere la pallina tra i pioli!');
  const idRef = useRef(0);
  const table = PLINKO_TABLES[rows][risk];

  const drop = (count: number) => {
    for (let k = 0; k < count; k++) {
      setTimeout(() => dropOne(), k * 350);
    }
  };

  const dropOne = () => {
    if (!placeBet(props, bet)) return;
    const path: number[] = [0];
    let pos = 0;
    for (let r = 0; r < rows; r++) {
      if (Math.random() < 0.5) pos += 1;
      path.push(pos);
    }
    const id = ++idRef.current;
    const ball: Ball = { id, path, step: 0, done: false };
    setBalls((b) => [...b.slice(-7), ball]);
    const timer = setInterval(() => {
      setBalls((bs) => bs.map((b) => {
        if (b.id !== id) return b;
        const step = Math.min(b.step + 1, rows);
        return { ...b, step, done: step >= rows };
      }));
      props.playTone(500 + randInt(0, 500), 0.04, 'sine');
    }, 150);
    setTimeout(() => {
      clearInterval(timer);
      const slot = path[rows];
      const mult = table[slot];
      const payout = Math.round(bet * mult);
      setLastSlot(slot);
      settle(props, 'plinko', 'Plinko', bet, payout, `Casella ×${fmtMult(mult)}`);
      setMsg(payout > bet
        ? `Casella ×${fmtMult(mult)}: vinci ${fmt(payout)} coins!`
        : `Casella ×${fmtMult(mult)}: incassi ${fmt(payout)} coins.`);
      setTimeout(() => setBalls((bs) => bs.filter((b) => b.id !== id)), 1200);
    }, 150 * rows + 200);
  };

  const pegRows = useMemo(() => Array.from({ length: rows }, (_, r) => r), [rows]);
  const falling = balls.length > 0;

  return (
    <section className="game">
      <GameHeader title="PLINKO" sub="Pallina tra i pioli · bordi fino a ×1.000" />
      <div className="plinko-board" style={{ ['--rows' as string]: rows }}>
        {pegRows.map((r) => (
          <div className="plinko-row" key={r}>
            {Array.from({ length: r + 2 }, (_, i) => (
              <span className="peg" key={i} />
            ))}
          </div>
        ))}
        {balls.map((b) => {
          const col = b.path[b.step];
          // Allineata ai pioli: a fine caduta coincide col centro della casella.
          const x = 50 + (col - b.step / 2) * (100 / (rows + 1));
          const y = (b.step / rows) * 92;
          return (
            <span key={b.id} className="plinko-ball"
              style={{ left: `${x}%`, top: `${y}%` }} />
          );
        })}
        <div className="plinko-slots">
          {table.map((m, i) => (
            <span key={i}
              className={`plinko-slot ${m >= 10 ? 'slot-hot' : m >= 2 ? 'slot-warm' : ''} ${lastSlot === i ? 'slot-hit' : ''}`}>
              {fmtMult(m)}
            </span>
          ))}
        </div>
      </div>
      <p className="game-msg">{msg}</p>
      <div className="seg-row">
        {([8, 12, 16] as const).map((r) => (
          <button key={r} type="button" disabled={falling} aria-pressed={rows === r}
            className={`seg ${rows === r ? 'seg-on' : ''}`}
            onClick={() => { setRows(r); setLastSlot(null); }}>{r} righe</button>
        ))}
      </div>
      <div className="seg-row">
        {(['basso', 'medio', 'alto'] as Risk[]).map((r) => (
          <button key={r} type="button" disabled={falling} aria-pressed={risk === r}
            className={`seg ${risk === r ? 'seg-on' : ''}`}
            onClick={() => setRisk(r)}>Rischio {r}</button>
        ))}
      </div>
      <ChipRow value={bet} onChange={setBet} />
      <div className="action-row">
        <button type="button" className="btn btn-main" onClick={() => drop(1)}>
          <Icon name="plinko" size={18} /> LANCIA · {fmt(bet)}
        </button>
        <button type="button" className="btn btn-gold" onClick={() => drop(5)}>×5</button>
      </div>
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
  const [msg, setMsg] = useState('Scegli TESTA o CROCE, punta e lancia la moneta!');
  const pot = props.state.coinPot;

  const flip = async (usePot: boolean) => {
    if (flipping) return;
    const stake = usePot ? pot : bet;
    if (stake <= 0) return;
    if (!usePot && !placeBet(props, bet)) return;
    if (usePot) props.apply((d) => { d.coinPot = 0; });
    setFlipping(true);
    setMsg('La moneta vola…');
    props.playTone(1500, 0.25, 'sine');
    props.buzz([30, 40, 30]);
    const result: 'T' | 'C' = Math.random() < 0.5 ? 'T' : 'C';
    const extra = result === face ? 6 : 7; // mezzi giri per atterrare sulla faccia giusta
    setSpins((s) => s + extra);
    await sleep(2100);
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
      props.playTone(1046, 0.3, 'triangle');
    } else {
      setMsg(`È uscito ${result === 'T' ? 'TESTA' : 'CROCE'}. ${usePot ? 'Piatto perso, saldo intatto.' : 'Puntata persa.'}`);
    }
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
    props.playTone(880, 0.2, 'triangle'); props.playTone(1320, 0.35, 'triangle', 0.12);
  };

  return (
    <section className="game">
      <GameHeader title="TESTA O CROCE" sub="Indovina la faccia: vinci ×2, incassa o raddoppia" />
      <div className="coin-stage">
        <div className={`coin ${flipping ? 'coin-flipping' : ''}`}
          style={{ transform: `rotateY(${spins * 180}deg)` }}>
          <div className="coin-face coin-heads">
            <span className="coin-art"><CoinFace side="T" /></span>
            <span>TESTA</span>
          </div>
          <div className="coin-face coin-tails">
            <span className="coin-art"><CoinFace side="C" /></span>
            <span>CROCE</span>
          </div>
        </div>
        <div className="coin-shadow" />
      </div>
      <div className="coin-meta">
        {props.state.coinStreak > 0 && (
          <span><Icon name="flame" size={14} /> Serie {props.state.coinStreak}</span>
        )}
        {pot > 0 && (
          <span className="pot-badge"><Icon name="coins" size={14} /> In gioco: {fmt(pot)}</span>
        )}
        <span className="coin-history">
          {props.state.coinHistory.map((h, i) => (
            <span key={i} className={`hist-dot ${h === 'T' ? 'hist-t' : 'hist-c'}`}>{h}</span>
          ))}
        </span>
      </div>
      <p className="game-msg">{msg}</p>
      <div className="side-row">
        <button type="button" disabled={flipping} aria-pressed={side === 'T'}
          className={`side-card ${side === 'T' ? 'side-on' : ''}`} onClick={() => setSide('T')}>
          <span className="side-art"><CoinFace side="T" /></span> TESTA
        </button>
        <button type="button" disabled={flipping} aria-pressed={side === 'C'}
          className={`side-card ${side === 'C' ? 'side-on' : ''}`} onClick={() => setSide('C')}>
          <span className="side-art"><CoinFace side="C" /></span> CROCE
        </button>
      </div>
      {pot > 0 ? (
        <div className="action-row">
          <button type="button" className="btn btn-gold" disabled={flipping} onClick={cashOut}>
            <Icon name="coins" size={18} /> INCASSA {fmt(pot)}
          </button>
          <button type="button" className="btn btn-main" disabled={flipping}
            onClick={() => void flip(true)}>
            <Icon name="flame" size={18} /> RADDOPPIA
          </button>
        </div>
      ) : (
        <>
          <ChipRow value={bet} onChange={setBet} disabled={flipping} />
          <button type="button" className="btn btn-main btn-block" disabled={flipping}
            onClick={() => void flip(false)}>
            <Icon name="coin" size={18} /> LANCIA LA MONETA · {fmt(bet)}
          </button>
        </>
      )}
    </section>
  );
}
