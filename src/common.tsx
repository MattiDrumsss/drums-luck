import React from 'react';
import type { GameKey, PlayerState } from './state';
import { fmt } from './state';
import { sfx } from './sound';

export type Apply = (mutator: (draft: PlayerState) => void) => void;

export interface GameProps {
  state: PlayerState;
  apply: Apply;
  celebrate: (amount: number) => void;
  toast: (msg: string) => void;
  playTone: (freq: number, dur?: number, type?: OscillatorType, delay?: number) => void;
  buzz: (pattern: number | number[]) => void;
}

export const randInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

export function shuffled<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Scala la puntata dal saldo. Ritorna false se non ci sono abbastanza coins. */
export function placeBet(props: GameProps, amount: number): boolean {
  if (amount <= 0) return false;
  if (props.state.balance < amount) {
    props.toast('Coins insufficienti: ricarica in Soldi o preleva dalla cassaforte.');
    sfx.error();
    props.buzz([80, 40, 80]);
    return false;
  }
  props.apply((d) => { d.balance -= amount; });
  return true;
}

/**
 * Registra il risultato di una giocata: accredita la vincita (payout,
 * puntata inclusa), aggiorna statistiche, XP, serie e storico.
 */
export function settle(
  props: GameProps,
  game: GameKey,
  gameLabel: string,
  wagered: number,
  payout: number,
  text: string,
) {
  props.apply((d) => {
    d.balance += payout;
    const st = d.stats[game];
    st.played += 1;
    st.wagered += wagered;
    st.payout += payout;
    if (payout > wagered) {
      st.won += 1;
      d.currentStreak += 1;
      d.bestStreak = Math.max(d.bestStreak, d.currentStreak);
    } else if (payout === 0) {
      d.currentStreak = 0;
    }
    st.bestWin = Math.max(st.bestWin, payout - wagered);
    d.xp += Math.max(1, Math.round(wagered / 10));
    d.history.unshift({ game: gameLabel, text, delta: payout - wagered, at: Date.now() });
    d.history = d.history.slice(0, 40);
  });
  if (payout > wagered) props.celebrate(payout - wagered);
}

export function ChipRow({
  value, onChange, chips = [10, 25, 50, 100, 250, 500], disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  chips?: number[];
  disabled?: boolean;
}) {
  return (
    <div className="chip-row" role="group" aria-label="Puntata">
      <span className="chip-row-label">PUNTATA</span>
      {chips.map((c) => (
        <button
          key={c}
          type="button"
          disabled={disabled}
          aria-pressed={value === c}
          className={`chip chip-${c} ${value === c ? 'chip-on' : ''}`}
          onClick={() => { sfx.chip(); onChange(c); }}
        >
          <span>{c}</span>
        </button>
      ))}
    </div>
  );
}

export function BetBar({
  bet, setBet, min = 10, max = 500, disabled, extra,
}: {
  bet: number;
  setBet: (v: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  extra?: React.ReactNode;
}) {
  return (
    <div className="bet-bar">
      <button type="button" className="mini-btn" disabled={disabled} aria-label="Diminuisci puntata"
        onClick={() => setBet(Math.max(min, bet - 10))}>−</button>
      <div className="bet-amount">
        <span>PUNTATA</span>
        <strong>{fmt(bet)}</strong>
      </div>
      <button type="button" className="mini-btn" disabled={disabled} aria-label="Aumenta puntata"
        onClick={() => setBet(Math.min(max, bet + 10))}>+</button>
      <button type="button" className="mini-btn mini-wide" disabled={disabled}
        onClick={() => setBet(max)}>MAX</button>
      {extra}
    </div>
  );
}

export function GameHeader({ title, sub, color }: { title: string; sub: string; color?: string }) {
  return (
    <div className="game-head">
      <h2>{title}{color ? <span className="game-head-star" style={{ color }}> ★</span> : null}</h2>
      <p>{sub}</p>
    </div>
  );
}
