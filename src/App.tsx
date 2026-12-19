import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, supabaseConfigured } from './supabase';
import {
  MISSIONS, freshState, fmt, normalizeState, todayKey, vipFor,
  type GameKey, type PlayerState,
} from './state';
import type { Apply, GameProps } from './common';
import { sleep } from './common';
import { BlackjackGame, SlotGame } from './games-slot-blackjack';
import { BingoGame, RouletteGame, SicBoGame } from './games-roulette-bingo-sicbo';
import { CoinGame, KenoGame, PlinkoGame } from './games-keno-plinko-coin';

type View = 'home' | GameKey | 'soldi' | 'missioni' | 'profilo';

const LOCAL_KEY = 'drums-luck-state-v1';
const NAME_KEY = 'drums-luck-username';

const GAMES: Array<{ key: GameKey; title: string; desc: string; badge: string; art: string }> = [
  { key: 'slot', title: 'SLOT MACHINE', desc: '5 rulli · Wild · giri gratis ×2', badge: 'JACKPOT', art: '🎰' },
  { key: 'blackjack', title: 'BLACKJACK', desc: 'Bot o 1v1 stesso telefono', badge: 'PAGA 3:2', art: '🃏' },
  { key: 'roulette', title: 'ROULETTE', desc: 'Europea · 37 caselle', badge: 'SECCO ×35', art: '🎡' },
  { key: 'bingo', title: 'BINGO', desc: 'Cartella 5×5 · 32 palline', badge: 'BINGO ×200', art: '🎱' },
  { key: 'sicbo', title: 'SIC BO', desc: 'Tre dadi e campana', badge: 'TRIPLO ×181', art: '🎲' },
  { key: 'keno', title: 'KENO', desc: 'Numeri fortunati 1–80', badge: 'FINO A ×25.000', art: '🔢' },
  { key: 'plinko', title: 'PLINKO', desc: 'Pallina tra i pioli', badge: 'FINO A ×1.000', art: '🔻' },
  { key: 'coin', title: 'TESTA O CROCE', desc: 'Incassa o raddoppia', badge: 'VINCI ×2', art: '🪙' },
];

function loadLocal(): PlayerState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? normalizeState(JSON.parse(raw)) : freshState();
  } catch {
    return freshState();
  }
}

export default function App() {
  const [entered, setEntered] = useState(false);
  const [view, setView] = useState<View>('home');
  const [state, setState] = useState<PlayerState>(loadLocal);
  const [username, setUsername] = useState(() => localStorage.getItem(NAME_KEY) || 'Giocatore');
  const [user, setUser] = useState<User | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [celebration, setCelebration] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const audioRef = useRef<AudioContext | null>(null);
  const saveTimer = useRef<number | undefined>(undefined);

  const apply: Apply = useCallback((mutator) => {
    setState((prev) => {
      const draft = structuredClone(prev);
      mutator(draft);
      return draft;
    });
  }, []);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 3200);
  }, []);

  const celebrate = useCallback((amount: number) => {
    if (amount <= 0) return;
    setCelebration(amount);
    window.setTimeout(() => setCelebration(0), amount >= 5000 ? 3800 : 2400);
  }, []);

  const playTone = useCallback((freq: number, dur = 0.12, type: OscillatorType = 'sine', delay = 0) => {
    if (!stateRef.current.sound) return;
    try {
      audioRef.current ??= new AudioContext();
      const ctx = audioRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      const t = ctx.currentTime + delay;
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
    } catch { /* audio non disponibile */ }
  }, []);

  const buzz = useCallback((pattern: number | number[]) => {
    if (!stateRef.current.vibration) return;
    try { navigator.vibrate?.(pattern); } catch { /* non supportata */ }
  }, []);

  /* ---------- Salvataggio locale (sempre) ---------- */
  useEffect(() => {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(state)); } catch { /* pieno */ }
  }, [state]);

  useEffect(() => {
    try { localStorage.setItem(NAME_KEY, username); } catch { /* ok */ }
  }, [username]);

  /* ---------- Account Supabase (se configurato) ---------- */
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session) setCloudReady(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Al login: carica lo stato dal cloud (o crea la riga con lo stato locale).
  useEffect(() => {
    if (!supabase || !user) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('player_state')
        .select('username, state')
        .eq('user_id', user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        toast('Salvataggio online non raggiungibile: giochi in locale per ora.');
        return;
      }
      if (data) {
        setState(normalizeState(data.state));
        if (data.username) setUsername(data.username);
        toast('Bentornato! Progressi online caricati. ☁️');
      } else {
        const name = username || user.email?.split('@')[0] || 'Giocatore';
        await supabase.from('player_state').insert({
          user_id: user.id,
          username: name,
          state: stateRef.current,
          total_coins: stateRef.current.balance + stateRef.current.vault + stateRef.current.coinPot,
        });
        toast('Account creato: i tuoi progressi ora si salvano online. ☁️');
      }
      if (!cancelled) setCloudReady(true);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Salvataggio cloud con debounce a ogni cambiamento.
  useEffect(() => {
    if (!supabase || !user || !cloudReady) return;
    const sb = supabase;
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      void sb.from('player_state').upsert({
        user_id: user.id,
        username,
        state,
        total_coins: state.balance + state.vault + state.coinPot,
        updated_at: new Date().toISOString(),
      });
    }, 900);
  }, [state, username, user, cloudReady]);

  const gameProps: GameProps = useMemo(
    () => ({ state, apply, celebrate, toast, playTone, buzz }),
    [state, apply, celebrate, toast, playTone, buzz],
  );

  const vip = vipFor(state.xp);
  const xpPct = vip.next
    ? Math.min(100, ((state.xp - vip.need) / (vip.next - vip.need)) * 100)
    : 100;

  if (!entered) {
    return (
      <div className="app welcome">
        <div className="welcome-inner">
          <p className="welcome-kicker">BENVENUTO IN</p>
          <h1 className="logo-neon">DRUMS<br />LUCK</h1>
          <p className="welcome-sub">8 giochi da casinò · coins virtuali e finti</p>
          <button type="button" className="btn btn-main btn-enter"
            onClick={() => { setEntered(true); playTone(660, 0.15, 'triangle'); playTone(990, 0.25, 'triangle', 0.12); buzz(40); }}>
            ▶ ENTRA NEL CASINÒ
          </button>
          <p className="muted small">
            {user ? `Account: ${user.email} · salvataggio online ☁️` : 'Modalità ospite: salvataggio su questo dispositivo'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => setView('home')}>DRUMS LUCK</button>
        <div className="topbar-right">
          <span className="vip-pill">VIP {vip.name} · liv. {vip.level}</span>
          <button type="button" className="balance-pill" onClick={() => setView('soldi')}>
            🪙 {fmt(state.balance)}
          </button>
        </div>
      </header>
      <div className="xp-track" aria-hidden><div className="xp-fill" style={{ width: `${xpPct}%` }} /></div>

      <main className="screen">
        {view === 'home' && (
          <Home state={state} username={username} user={user} go={setView} />
        )}
        {view === 'slot' && <SlotGame {...gameProps} />}
        {view === 'blackjack' && <BlackjackGame {...gameProps} />}
        {view === 'roulette' && <RouletteGame {...gameProps} />}
        {view === 'bingo' && <BingoGame {...gameProps} />}
        {view === 'sicbo' && <SicBoGame {...gameProps} />}
        {view === 'keno' && <KenoGame {...gameProps} />}
        {view === 'plinko' && <PlinkoGame {...gameProps} />}
        {view === 'coin' && <CoinGame {...gameProps} />}
        {view === 'soldi' && <Soldi {...gameProps} />}
        {view === 'missioni' && <Missioni {...gameProps} />}
        {view === 'profilo' && (
          <Profilo
            {...gameProps}
            username={username}
            setUsername={setUsername}
            user={user}
          />
        )}
      </main>

      <nav className="glass-bar" aria-label="Navigazione">
        {([
          ['home', '🏠', 'Home'],
          ['slot', '🎰', 'Slot'],
          ['soldi', '💰', 'Soldi'],
          ['missioni', '🎯', 'Missioni'],
          ['profilo', '👤', 'Profilo'],
        ] as Array<[View, string, string]>).map(([v, icon, label]) => (
          <button key={v} type="button"
            className={`glass-item ${view === v ? 'glass-on' : ''}`}
            onClick={() => { setView(v); playTone(520, 0.06, 'sine'); }}>
            <span className="glass-icon">{icon}</span>
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      {celebration > 0 && <Celebration amount={celebration} />}
    </div>
  );
}

function Celebration({ amount }: { amount: number }) {
  const tier = amount >= 20000 ? 'EPIC WIN' : amount >= 8000 ? 'MEGA WIN'
    : amount >= 3000 ? 'BIG WIN' : amount >= 1000 ? 'SUPER WIN' : 'BELLA VINCITA';
  const coins = amount >= 3000 ? 42 : amount >= 1000 ? 28 : 16;
  return (
    <div className="celebration" aria-hidden>
      {Array.from({ length: coins }, (_, i) => (
        <span key={i} className="fall-coin"
          style={{
            left: `${(i * 97) % 100}%`,
            animationDelay: `${(i % 12) * 0.09}s`,
            fontSize: `${18 + (i % 4) * 7}px`,
          }}>🪙</span>
      ))}
      <div className="celebration-card">
        <strong>{tier}</strong>
        <span>+{fmt(amount)} coins</span>
      </div>
    </div>
  );
}

function Home({ state, username, user, go }: {
  state: PlayerState; username: string; user: User | null; go: (v: View) => void;
}) {
  const vip = vipFor(state.xp);
  return (
    <section className="home">
      <div className="home-hero">
        <div>
          <h2>Ciao, {username}! 👋</h2>
          <p className="muted">
            VIP {vip.name} livello {vip.level} · {fmt(state.xp)} XP
            {vip.next ? ` · prossimo livello a ${fmt(vip.next)} XP` : ' · livello massimo!'}
          </p>
          <p className="muted small">
            {user ? '☁️ Account collegato: progressi salvati online' : '👤 Ospite: progressi salvati su questo dispositivo'}
          </p>
        </div>
        <button type="button" className="hero-balance" onClick={() => go('soldi')}>
          <span>Saldo</span>
          <strong>🪙 {fmt(state.balance)}</strong>
          <span className="muted small">Cassaforte {fmt(state.vault)}</span>
        </button>
      </div>
      <h3 className="section-title">SCEGLI IL GIOCO</h3>
      <div className="game-grid">
        {GAMES.map((g) => (
          <button key={g.key} type="button" className={`game-card card-${g.key}`}
            onClick={() => go(g.key)}>
            <span className="game-card-top">
              <span className="game-card-title">{g.title}</span>
              <span className="game-card-art">{g.art}</span>
            </span>
            <span className="game-card-desc">{g.desc}</span>
            <span className="game-card-badge">
              {g.key === 'slot' ? `JACKPOT ${fmt(state.jackpot)}`
                : g.key === 'coin' && state.coinPot > 0 ? `IN GIOCO ${fmt(state.coinPot)}`
                : g.badge}
            </span>
            <span className="game-card-play">GIOCA</span>
          </button>
        ))}
      </div>
      <p className="muted small center">Coins virtuali e finti: nessun soldo vero, solo divertimento.</p>
    </section>
  );
}

/* ================= SOLDI ================= */

const RECHARGES = [
  { id: 'mini', label: 'Mini', amount: 1000 },
  { id: 'mega', label: 'Mega', amount: 5000 },
  { id: 'ultra', label: 'Ultra', amount: 25000 },
];
const WHEEL_PRIZES = [500, 1000, 250, 2000, 750, 5000, 300, 1500];

function Soldi(props: GameProps) {
  const { state, apply } = props;
  const [tab, setTab] = useState<'ricariche' | 'ruota' | 'cassaforte'>('ricariche');
  const today = todayKey();
  const usedToday = state.rechargeDate === today ? state.rechargesUsed : 0;
  const wheelDone = state.lastDailyWheel === today;
  const [wheelDeg, setWheelDeg] = useState(0);
  const [wheelMsg, setWheelMsg] = useState('');
  const [spinningWheel, setSpinningWheel] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [vaultBusy, setVaultBusy] = useState(false);
  const [vaultAmount, setVaultAmount] = useState(500);
  const broke = state.balance + state.vault + state.coinPot < 100;
  const rescueDone = state.lastRescue === today;

  const recharge = (amount: number, label: string) => {
    if (usedToday >= 3) { props.toast('Ricariche di oggi esaurite: riprova domani.'); return; }
    apply((d) => {
      if (d.rechargeDate !== today) { d.rechargeDate = today; d.rechargesUsed = 0; }
      d.rechargesUsed += 1;
      d.balance += amount;
      d.history.unshift({ game: 'Soldi', text: `Ricarica ${label} +${fmt(amount)}`, delta: amount, at: Date.now() });
      d.history = d.history.slice(0, 40);
    });
    props.celebrate(amount);
    props.toast(`Ricarica ${label}: +${fmt(amount)} coins!`);
  };

  const spinWheel = async () => {
    if (wheelDone || spinningWheel) return;
    setSpinningWheel(true);
    const idx = Math.floor(Math.random() * WHEEL_PRIZES.length);
    const prize = WHEEL_PRIZES[idx];
    const slice = 360 / WHEEL_PRIZES.length;
    setWheelDeg((deg) => deg + 360 * 5 + ((360 - idx * slice - slice / 2 - (deg % 360)) % 360));
    props.playTone(400, 0.5, 'sine');
    await sleep(3400);
    apply((d) => {
      d.lastDailyWheel = today;
      d.balance += prize;
      d.history.unshift({ game: 'Soldi', text: `Ruota bonus +${fmt(prize)}`, delta: prize, at: Date.now() });
      d.history = d.history.slice(0, 40);
    });
    setWheelMsg(`🎉 Hai vinto ${fmt(prize)} coins! Torna domani per un altro giro.`);
    props.celebrate(prize);
    setSpinningWheel(false);
  };

  const rescue = () => {
    if (!broke || rescueDone) return;
    apply((d) => {
      d.lastRescue = today;
      d.balance += 1000;
      d.history.unshift({ game: 'Soldi', text: 'Bonus anti-bancarotta +1.000', delta: 1000, at: Date.now() });
      d.history = d.history.slice(0, 40);
    });
    props.toast('Bonus anti-bancarotta: +1.000 coins. Riparti!');
  };

  const toggleVault = async () => {
    if (vaultBusy) return;
    setVaultBusy(true);
    props.buzz(vaultOpen ? [60, 40, 90] : [30, 40, 30, 40, 80]);
    props.playTone(vaultOpen ? 220 : 330, 0.4, 'square');
    await sleep(900);
    setVaultOpen((o) => !o);
    setVaultBusy(false);
  };

  const moveVault = (dir: 'in' | 'out') => {
    if (!vaultOpen) return;
    const amount = dir === 'in'
      ? Math.min(vaultAmount, state.balance)
      : Math.min(vaultAmount, state.vault);
    if (amount <= 0) { props.toast(dir === 'in' ? 'Saldo insufficiente.' : 'Cassaforte vuota.'); return; }
    apply((d) => {
      if (dir === 'in') { d.balance -= amount; d.vault += amount; }
      else { d.vault -= amount; d.balance += amount; }
    });
    props.toast(dir === 'in' ? `Depositati ${fmt(amount)} nel caveau.` : `Prelevati ${fmt(amount)} dal caveau.`);
    props.buzz(40);
  };

  return (
    <section className="game">
      <div className="game-head"><h2>💰 SOLDI</h2><p>Saldo {fmt(state.balance)} · Cassaforte {fmt(state.vault)} · coins finti</p></div>
      <div className="seg-row">
        {(['ricariche', 'ruota', 'cassaforte'] as const).map((t) => (
          <button key={t} type="button" className={`seg ${tab === t ? 'seg-on' : ''}`}
            onClick={() => setTab(t)}>
            {t === 'ricariche' ? 'Ricariche' : t === 'ruota' ? 'Ruota bonus' : 'Cassaforte'}
          </button>
        ))}
      </div>

      {tab === 'ricariche' && (
        <div className="panel">
          <p>Ricariche gratuite di oggi: <strong>{usedToday}/3 usate</strong>. Dopo la terza si disabilitano fino a domani.</p>
          <div className="recharge-grid">
            {RECHARGES.map((r) => (
              <button key={r.id} type="button" className="recharge-card"
                disabled={usedToday >= 3} onClick={() => recharge(r.amount, r.label)}>
                <span>{r.label}</span>
                <strong>+{fmt(r.amount)}</strong>
                <span className="muted small">{usedToday >= 3 ? 'Esaurite' : 'Gratis'}</span>
              </button>
            ))}
          </div>
          {broke && (
            <button type="button" className="btn btn-gold btn-block" disabled={rescueDone} onClick={rescue}>
              {rescueDone ? 'Bonus anti-bancarotta già usato oggi' : '🆘 Bonus anti-bancarotta +1.000'}
            </button>
          )}
        </div>
      )}

      {tab === 'ruota' && (
        <div className="panel center">
          <div className="bonus-wheel-wrap">
            <div className="wheel-pointer">▼</div>
            <div className="bonus-wheel" style={{ transform: `rotate(${wheelDeg}deg)` }}>
              {WHEEL_PRIZES.map((p, i) => (
                <span key={i} className="bonus-seg"
                  style={{ transform: `rotate(${(360 / WHEEL_PRIZES.length) * i + 22.5}deg) translateY(-88px)` }}>
                  {fmt(p)}
                </span>
              ))}
              <div className="wheel-center">🎁</div>
            </div>
          </div>
          <p className="game-msg">{wheelMsg || (wheelDone ? 'Ruota già girata oggi: torna domani!' : 'Un giro gratis al giorno!')}</p>
          <button type="button" className="btn btn-main" disabled={wheelDone || spinningWheel}
            onClick={() => void spinWheel()}>
            {spinningWheel ? 'GIRA…' : 'GIRA LA RUOTA'}
          </button>
        </div>
      )}

      {tab === 'cassaforte' && (
        <div className="panel center">
          <button type="button" className={`vault ${vaultOpen ? 'vault-open' : ''} ${vaultBusy ? 'vault-busy' : ''}`}
            onClick={() => void toggleVault()} aria-label={vaultOpen ? 'Chiudi il caveau' : 'Apri il caveau'}>
            <span className="vault-inside">
              <span className="vault-label">NEL CAVEAU</span>
              <strong>{fmt(state.vault)}</strong>
              <span className="vault-label">COINS AL SICURO</span>
            </span>
            <span className="vault-door">
              <span className="vault-dial">✦</span>
              <span className="vault-lights">
                <i className={vaultOpen ? 'light-green' : 'light-red'} />
                <i className={vaultOpen ? 'light-green' : 'light-red'} />
                <i className={vaultOpen ? 'light-green' : 'light-red'} />
              </span>
            </span>
          </button>
          <p className="game-msg">
            {vaultBusy ? (vaultOpen ? 'Chiusura in corso…' : 'Combinazione in corso…')
              : vaultOpen ? 'Caveau aperto: tocca la porta per chiudere e bloccare.'
              : '🔒 Caveau bloccato — tocca la porta per aprirlo.'}
          </p>
          <div className="chip-row">
            {[100, 500, 1000, 5000].map((a) => (
              <button key={a} type="button" className={`chip ${vaultAmount === a ? 'chip-on' : ''}`}
                onClick={() => setVaultAmount(a)}>{fmt(a)}</button>
            ))}
          </div>
          <div className="action-row">
            <button type="button" className="btn btn-main" disabled={!vaultOpen || vaultBusy}
              onClick={() => moveVault('in')}>DEPOSITA</button>
            <button type="button" className="btn btn-gold" disabled={!vaultOpen || vaultBusy}
              onClick={() => moveVault('out')}>PRELEVA</button>
          </div>
        </div>
      )}
    </section>
  );
}

/* ================= MISSIONI ================= */

function Missioni(props: GameProps) {
  const { state, apply } = props;
  const claim = (id: string, reward: number, title: string) => {
    apply((d) => {
      if (d.claimedMissions.includes(id)) return;
      d.claimedMissions.push(id);
      d.balance += reward;
      d.history.unshift({ game: 'Missioni', text: `${title} +${fmt(reward)}`, delta: reward, at: Date.now() });
      d.history = d.history.slice(0, 40);
    });
    props.celebrate(reward);
    props.toast(`Missione riscossa: +${fmt(reward)} coins!`);
  };
  return (
    <section className="game">
      <div className="game-head"><h2>🎯 MISSIONI</h2><p>Completa le missioni e riscuoti i premi in coins.</p></div>
      <div className="mission-list">
        {MISSIONS.map((m) => {
          const progress = Math.min(m.progress(state), m.target);
          const done = progress >= m.target;
          const claimed = state.claimedMissions.includes(m.id);
          return (
            <div key={m.id} className={`mission ${claimed ? 'mission-done' : ''}`}>
              <div className="mission-main">
                <strong>{m.title}</strong>
                <span className="muted small">{fmt(progress)} / {fmt(m.target)} · premio {fmt(m.reward)}</span>
                <div className="xp-track"><div className="xp-fill" style={{ width: `${(progress / m.target) * 100}%` }} /></div>
              </div>
              {claimed
                ? <span className="mission-check">✓</span>
                : <button type="button" className="btn btn-small" disabled={!done}
                    onClick={() => claim(m.id, m.reward, m.title)}>
                    {done ? 'RISCUOTI' : 'In corso'}
                  </button>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ================= PROFILO / ACCOUNT ================= */

function Profilo(props: GameProps & {
  username: string;
  setUsername: (n: string) => void;
  user: User | null;
}) {
  const { state, apply, user } = props;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMsg, setAuthMsg] = useState('');
  const [board, setBoard] = useState<Array<{ username: string; total_coins: number }>>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const vip = vipFor(state.xp);

  useEffect(() => {
    if (!supabase) return;
    supabase.from('leaderboard').select('username, total_coins').limit(10)
      .then(({ data }) => { if (data) setBoard(data); });
  }, [user]);

  const auth = async (mode: 'in' | 'up') => {
    if (!supabase) return;
    if (!email.includes('@') || password.length < 6) {
      setAuthMsg('Inserisci email valida e password di almeno 6 caratteri.');
      return;
    }
    setAuthBusy(true);
    setAuthMsg('');
    const res = mode === 'up'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setAuthBusy(false);
    if (res.error) {
      setAuthMsg(`Errore: ${res.error.message}`);
    } else if (mode === 'up' && !res.data.session) {
      setAuthMsg('Registrazione fatta! Controlla la tua email per confermare, poi accedi.');
    } else {
      setAuthMsg(mode === 'up' ? 'Account creato e collegato! ☁️' : 'Accesso fatto! ☁️');
      setPassword('');
    }
  };

  const gameLabels: Record<GameKey, string> = {
    slot: 'Slot', blackjack: 'Blackjack', roulette: 'Roulette', bingo: 'Bingo',
    sicbo: 'Sic Bo', keno: 'Keno', plinko: 'Plinko', coin: 'Testa o Croce',
  };

  return (
    <section className="game">
      <div className="game-head">
        <h2>👤 PROFILO</h2>
        <p>VIP {vip.name} livello {vip.level} · {fmt(state.xp)} XP · totale {fmt(state.balance + state.vault + state.coinPot)} coins</p>
      </div>

      <div className="panel">
        <label className="field">
          <span>Nome giocatore (classifica)</span>
          <input value={props.username} maxLength={20}
            onChange={(e) => props.setUsername(e.target.value)} />
        </label>
        {user ? (
          <>
            <p>☁️ Account collegato: <strong>{user.email}</strong><br />
              <span className="muted small">I progressi si salvano online e li ritrovi su ogni dispositivo.</span></p>
            <button type="button" className="btn btn-ghost btn-block"
              onClick={() => void supabase?.auth.signOut()}>
              Esci dall'account (torni ospite)
            </button>
          </>
        ) : supabaseConfigured ? (
          <>
            <p><strong>👤 Modalità ospite</strong> — progressi salvati solo su questo dispositivo.
              Crea un account gratis per salvarli online.</p>
            <label className="field"><span>Email</span>
              <input type="email" autoComplete="email" value={email}
                onChange={(e) => setEmail(e.target.value)} placeholder="nome@esempio.it" />
            </label>
            <label className="field"><span>Password</span>
              <input type="password" autoComplete="current-password" value={password}
                onChange={(e) => setPassword(e.target.value)} placeholder="almeno 6 caratteri" />
            </label>
            {authMsg && <p className="game-msg">{authMsg}</p>}
            <div className="action-row">
              <button type="button" className="btn btn-main" disabled={authBusy}
                onClick={() => void auth('up')}>REGISTRATI</button>
              <button type="button" className="btn btn-gold" disabled={authBusy}
                onClick={() => void auth('in')}>ACCEDI</button>
            </div>
          </>
        ) : (
          <p>👤 <strong>Modalità ospite</strong> — progressi salvati su questo dispositivo.
            Il salvataggio online con account si attiva collegando Supabase
            (vedi la GUIDA nel progetto): è gratis.</p>
        )}
      </div>

      {board.length > 0 && (
        <div className="panel">
          <h3>🏆 Classifica</h3>
          <ol className="leaderboard">
            {board.map((row, i) => (
              <li key={i}><span>{i + 1}. {row.username}</span><strong>{fmt(row.total_coins)}</strong></li>
            ))}
          </ol>
        </div>
      )}

      <div className="panel">
        <h3>📊 Statistiche</h3>
        <table className="stats-table">
          <thead><tr><th>Gioco</th><th>Partite</th><th>Vinte</th><th>Miglior vincita</th></tr></thead>
          <tbody>
            {(Object.keys(gameLabels) as GameKey[]).map((k) => (
              <tr key={k}>
                <td>{gameLabels[k]}</td>
                <td>{state.stats[k].played}</td>
                <td>{state.stats[k].won}</td>
                <td>{fmt(Math.max(0, state.stats[k].bestWin))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="toggle-row">
          <button type="button" className={`btn btn-ghost ${state.sound ? 'btn-on' : ''}`}
            onClick={() => apply((d) => { d.sound = !d.sound; })}>
            🔊 Suoni {state.sound ? 'ON' : 'OFF'}
          </button>
          <button type="button" className={`btn btn-ghost ${state.vibration ? 'btn-on' : ''}`}
            onClick={() => apply((d) => { d.vibration = !d.vibration; })}>
            📳 Vibrazione {state.vibration ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      <div className="panel">
        <h3>🕘 Ultime giocate</h3>
        {state.history.length === 0
          ? <p className="muted">Ancora nessuna giocata.</p>
          : (
            <ul className="history-list">
              {state.history.slice(0, 12).map((h, i) => (
                <li key={i}>
                  <span><strong>{h.game}</strong> · {h.text}</span>
                  <span className={h.delta >= 0 ? 'delta-pos' : 'delta-neg'}>
                    {h.delta >= 0 ? '+' : ''}{fmt(h.delta)}
                  </span>
                </li>
              ))}
            </ul>
          )}
      </div>

      <div className="panel">
        {confirmReset ? (
          <div className="action-row">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>↩ ANNULLA</button>
            <button type="button" className="btn btn-danger"
              onClick={() => {
                apply((d) => Object.assign(d, freshState()));
                setConfirmReset(false);
                props.toast('Progressi azzerati: riparti da 5.000 coins.');
              }}>SÌ, AZZERA TUTTO</button>
          </div>
        ) : (
          <button type="button" className="btn btn-ghost btn-block" onClick={() => setConfirmReset(true)}>
            Azzera progressi
          </button>
        )}
      </div>
    </section>
  );
}
