import { useEffect, useRef, useState } from 'react';
import type { GameProps } from './common';
import { BetBar, ChipRow, GameHeader, placeBet, settle, shuffled, sleep } from './common';
import { Bulbs, Icon, SlotSymbol } from './art';
import { fmt } from './state';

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

export function SlotGame(props: GameProps) {
  const [bet, setBet] = useState(50);
  const [grid, setGrid] = useState<SymId[][]>(() =>
    Array.from({ length: 5 }, () => [drawSymbol(), drawSymbol(), drawSymbol()]));
  const [spinning, setSpinning] = useState(false);
  const [auto, setAuto] = useState(false);
  const [msg, setMsg] = useState('Premi SPIN e incrocia le dita!');
  const [winCells, setWinCells] = useState<Set<string>>(new Set());
  const busy = useRef(false);
  const autoRef = useRef(false);
  autoRef.current = auto;

  const spinOnce = async (): Promise<boolean> => {
    if (busy.current) return false;
    const isFree = props.state.freeSpins > 0;
    const wager = isFree ? 0 : bet;
    if (!isFree && !placeBet(props, bet)) { setAuto(false); return false; }
    busy.current = true;
    setSpinning(true);
    setWinCells(new Set());
    setMsg(isFree ? `Giro gratis ×2! (${props.state.freeSpins} rimasti)` : 'Rulli in movimento…');
    props.playTone(220, 0.15, 'square');
    props.buzz(30);

    const final: SymId[][] = Array.from({ length: 5 }, () =>
      [drawSymbol(), drawSymbol(), drawSymbol()]);

    // Animazione: simboli casuali, poi i rulli si fermano uno a uno.
    const tick = setInterval(() => {
      setGrid(Array.from({ length: 5 }, () => [drawSymbol(), drawSymbol(), drawSymbol()]));
    }, 70);
    for (let col = 0; col < 5; col++) {
      await sleep(col === 0 ? 380 : 190);
      setGrid((g) => g.map((c, i) => (i <= col ? final[i] : c)));
      props.playTone(500 + col * 90, 0.08, 'triangle');
      props.buzz(15);
    }
    clearInterval(tick);
    setGrid(final);

    // Valutazione linee
    let payout = 0;
    const cells = new Set<string>();
    for (const line of LINES) {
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
          for (let col = 0; col < count; col++) cells.add(`${col}-${line[col]}`);
        }
      }
    }
    const scatters = final.flat().filter((s) => s === 'scatter').length;
    const jackpotHit = final.every((col) => col[1] === 'seven');
    let jackpotWin = 0;
    if (jackpotHit) { jackpotWin = props.state.jackpot; payout += jackpotWin; }
    if (isFree) payout *= 2;
    setWinCells(cells);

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
    <section className="game">
      <GameHeader title="SLOT MACHINE" sub="5 rulli · Wild sostituisce · Scatter = giri gratis ×2" />
      <div className="jackpot-banner">
        <Icon name="crown" size={18} />
        <span>JACKPOT PROGRESSIVO</span>
        <strong>{fmt(props.state.jackpot)}</strong>
      </div>
      <div className={`slot-cabinet ${spinning ? 'spinning' : ''}`}>
        <div className="slot-marquee">
          <Bulbs count={11} />
          <span>DRUMS LUCK</span>
        </div>
        <div className="slot-grid">
          {grid.map((col, c) => (
            <div className="slot-col" key={c}>
              {col.map((id, r) => (
                <div key={r} className={`slot-cell ${winCells.has(`${c}-${r}`) ? 'slot-win' : ''}`}>
                  <SlotSymbol id={id} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <button type="button" aria-label="Tira la leva per girare"
          className={`slot-lever ${spinning ? 'lever-pulled' : ''}`}
          disabled={spinning} onClick={() => void spinOnce()}>
          <span aria-hidden />
        </button>
        {props.state.freeSpins > 0 && (
          <p className="free-spins">
            <Icon name="gift" size={15} />
            Giri gratis ×2 rimasti: {props.state.freeSpins}
          </p>
        )}
      </div>
      <p className="game-msg">{msg}</p>
      <ChipRow value={bet} onChange={setBet} disabled={spinning} />
      <BetBar bet={bet} setBet={setBet} disabled={spinning} />
      <div className="action-row">
        <button type="button" className={`btn btn-ghost ${auto ? 'btn-on' : ''}`}
          onClick={() => setAuto((a) => !a)}>{auto ? 'STOP AUTO' : 'AUTO-SPIN'}</button>
        <button type="button" className="btn btn-spin" disabled={spinning}
          onClick={() => void spinOnce()}>
          {props.state.freeSpins > 0 ? 'GIRO GRATIS' : 'SPIN'}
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

function PlayingCard({ card, hidden, small }: { card?: Card; hidden?: boolean; small?: boolean }) {
  if (hidden || !card) {
    return <div className={`pcard pcard-back ${small ? 'pcard-small' : ''}`} aria-label="Carta coperta" />;
  }
  const red = card.suit === '♥' || card.suit === '♦';
  const face = card.rank === 'J' || card.rank === 'Q' || card.rank === 'K';
  const ace = card.rank === 'A';
  return (
    <div className={`pcard ${red ? 'pcard-red' : ''} ${small ? 'pcard-small' : ''}`}
      aria-label={`${card.rank} di ${card.suit}`}>
      <span className="pcard-corner">
        <span>{card.rank}</span>
        <span>{card.suit}</span>
      </span>
      <span className={`pcard-center ${face ? 'pcard-face' : ''} ${ace ? 'pcard-ace' : ''}`}>
        {face ? card.rank : card.suit}
        {face && (
          <span className="pcard-face-suit"
            style={{ display: 'block', fontSize: '0.42em', lineHeight: 1 }}>{card.suit}</span>
        )}
      </span>
      <span className="pcard-corner pcard-corner-flip"
        style={{ top: 'auto', left: 'auto', right: 4, bottom: 4, transform: 'rotate(180deg)' }}>
        <span>{card.rank}</span>
        <span>{card.suit}</span>
      </span>
    </div>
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
    setMsg('Punta e premi DISTRIBUISCI.');
  };

  const dealerShown = phase === 'bet' ? [] : dealer;
  const dealerTotal = phase === 'player'
    ? handValue(dealer.slice(0, 1)).total
    : handValue(dealer).total;

  return (
    <section className="game">
      <GameHeader title="BLACKJACK" sub="Contro il bot · naturale paga 3:2 · oppure 1v1 stesso telefono" />
      <div className="seg-row">
        <button type="button" className={`seg ${mode === 'bot' ? 'seg-on' : ''}`}
          onClick={() => setMode('bot')}>Contro il bot</button>
        <button type="button" className={`seg ${mode === 'duo' ? 'seg-on' : ''}`}
          onClick={() => setMode('duo')}>1v1 stesso telefono</button>
      </div>
      {mode === 'duo' ? <BlackjackDuo props={props} /> : (
        <>
          <div className="bj-table">
            <div className="bj-chip-pile"
              aria-label={`Puntata sul tavolo: ${fmt(handBets[0] + handBets[1] || bet)}`}>
              <span className="pile-chip" aria-hidden />
              <span className="pile-chip" aria-hidden />
              <span className="pile-chip" aria-hidden />
              <span className="bj-label">{fmt(handBets[0] + handBets[1] || bet)}</span>
            </div>
            <div className="bj-side">
              <span className="bj-label">
                <Icon name="crown" size={14} />
                Banco{dealer.length ? ` · ${dealerTotal}` : ''}
              </span>
              <div className="card-row">
                {dealerShown.map((c, i) => (
                  <PlayingCard key={i} card={c} hidden={phase === 'player' && i === 1} />
                ))}
                {dealer.length === 0 && (
                  <span className="bj-empty"><Icon name="cards" size={26} /></span>
                )}
              </div>
            </div>
            <div className="bj-side">
              <span className="bj-label">
                <Icon name="profile" size={14} />
                Tu{player.length ? ` · ${handValue(player).total}` : ''}
                {split ? `  |  Mano 2 · ${handValue(split).total}` : ''}
                {split && phase === 'player' ? ` · gioca la mano ${activeHand + 1}` : ''}
              </span>
              <div className="card-row">
                {player.map((c, i) => <PlayingCard key={i} card={c} />)}
                {split && <span className="bj-divider" />}
                {split?.map((c, i) => <PlayingCard key={`s${i}`} card={c} />)}
                {player.length === 0 && (
                  <span className="bj-empty"><Icon name="cards" size={26} /></span>
                )}
              </div>
            </div>
          </div>
          <p className="bj-result">{msg}</p>
          {(phase === 'bet' || phase === 'done') && (
            <>
              <ChipRow value={bet} onChange={setBet} chips={[10, 25, 50, 100, 250, 500, 1000]} />
              <div className="action-row">
                <button type="button" className="btn btn-main" onClick={() => void deal()}>
                  {phase === 'done' ? 'RIGIOCA' : 'DISTRIBUISCI'} · {fmt(bet)}
                </button>
              </div>
            </>
          )}
          {phase === 'player' && (
            <div className="action-grid">
              <button type="button" className="btn btn-main" onClick={hit}>CARTA</button>
              <button type="button" className="btn btn-gold" onClick={stand}>STAI</button>
              <button type="button" className="btn btn-ghost" onClick={double}
                disabled={currentHand.length !== 2}>RADDOPPIA</button>
              <button type="button" className="btn btn-ghost" onClick={doSplit}
                disabled={!!split || player.length !== 2 || player[0]?.value !== player[1]?.value}>DIVIDI</button>
            </div>
          )}
          {phase !== 'bet' && (
            <div className="action-row">
              {confirmEnd ? (
                <>
                  <button type="button" className="btn btn-ghost" onClick={() => setConfirmEnd(false)}>CONTINUA</button>
                  <button type="button" className="btn btn-danger" onClick={endGame}>
                    <Icon name="check" size={16} /> SÌ, FINISCI
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-ghost" onClick={endGame}>
                  <Icon name="flame" size={16} /> FINE PARTITA
                </button>
              )}
            </div>
          )}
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
    setMsg(`Ruoli scambiati: banco ${names[challenger]}.`);
  };

  const resetAll = () => {
    setStacks([1000, 1000]); setScore([0, 0]); setBank(0);
    setStep('setup'); setHands([[], []]);
    setMsg('Sfida azzerata: 1.000 chips a testa.');
  };

  return (
    <div className="duo">
      <div className="duo-score">
        <span>
          <Icon name="profile" size={14} /> {names[0]} · {fmt(stacks[0])} chips · {score[0]} vittorie{bank === 0 ? ' · BANCO' : ''}
        </span>
        <span>
          <Icon name="profile" size={14} /> {names[1]} · {fmt(stacks[1])} chips · {score[1]} vittorie{bank === 1 ? ' · BANCO' : ''}
        </span>
      </div>
      <p className="bj-result">{msg}</p>
      {step === 'setup' && (
        <>
          <div className="name-row">
            <input value={names[0]} maxLength={16} aria-label="Nome giocatore 1"
              onChange={(e) => setNames([e.target.value, names[1]])} />
            <input value={names[1]} maxLength={16} aria-label="Nome giocatore 2"
              onChange={(e) => setNames([names[0], e.target.value])} />
          </div>
          <ChipRow value={bet} onChange={setBet} chips={[10, 25, 50, 100, 250]} />
          <button type="button" className="btn btn-main btn-block" onClick={startRound}>
            DISTRIBUISCI · puntata {fmt(bet)} di {names[challenger]}
          </button>
        </>
      )}
      {step === 'pass' && (
        <div className="pass-screen">
          <Icon name="cards" size={44} />
          <p>Passa il telefono a <strong>{names[turn]}</strong></p>
          <p className="muted">Le carte dell'altro restano coperte.</p>
          <button type="button" className="btn btn-main" onClick={() => setStep('peek')}>
            <Icon name="profile" size={16} /> Sono {names[turn]}: mostra le mie carte
          </button>
        </div>
      )}
      {(step === 'peek' || step === 'play') && (
        <>
          <div className="bj-table">
            <div className="bj-chip-pile" aria-label={`Puntata sul tavolo: ${fmt(bet)}`}>
              <span className="pile-chip" aria-hidden />
              <span className="pile-chip" aria-hidden />
              <span className="pile-chip" aria-hidden />
              <span className="bj-label">{fmt(bet)}</span>
            </div>
            <div className="bj-side">
              <span className="bj-label">
                <Icon name="lock" size={14} /> Avversario · coperto
              </span>
              <div className="card-row">
                {hands[turn === 0 ? 1 : 0].map((_, i) => <PlayingCard key={i} hidden />)}
              </div>
            </div>
            <div className="bj-side">
              <span className="bj-label">
                <Icon name="profile" size={14} /> {names[turn]} · {handValue(hands[turn]).total}
              </span>
              <div className="card-row">
                {hands[turn].map((c, i) => <PlayingCard key={i} card={c} />)}
              </div>
            </div>
          </div>
          <div className="action-grid">
            <button type="button" className="btn btn-main" onClick={hit}>CARTA</button>
            <button type="button" className="btn btn-gold" onClick={() => nextTurn(hands)}>STAI</button>
          </div>
        </>
      )}
      {step === 'showdown' && (
        <div className="pass-screen">
          <Icon name="trophy" size={44} />
          <p>Pronti a guardare insieme?</p>
          <button type="button" className="btn btn-main" onClick={showdown}>SHOWDOWN</button>
        </div>
      )}
      {step === 'done' && (
        <>
          <div className="bj-table">
            <div className="bj-chip-pile" aria-label={`Puntata sul tavolo: ${fmt(bet)}`}>
              <span className="pile-chip" aria-hidden />
              <span className="pile-chip" aria-hidden />
              <span className="pile-chip" aria-hidden />
              <span className="bj-label">{fmt(bet)}</span>
            </div>
            {[0, 1].map((i) => (
              <div className="bj-side" key={i}>
                <span className="bj-label">
                  <Icon name="profile" size={14} /> {names[i as 0 | 1]} · {handValue(hands[i as 0 | 1]).total}
                </span>
                <div className="card-row">
                  {hands[i as 0 | 1].map((c, j) => <PlayingCard key={j} card={c} />)}
                </div>
              </div>
            ))}
          </div>
          <div className="action-row">
            <button type="button" className="btn btn-main" onClick={nextRound}>PROSSIMO ROUND</button>
            <button type="button" className="btn btn-ghost" onClick={resetAll}>AZZERA SFIDA</button>
          </div>
        </>
      )}
    </div>
  );
}
