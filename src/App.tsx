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
import {
  Bulbs, CoinFace, FloatingCoins, GameArt, Icon, SlotSymbol, VaultArt,
} from './art';

type View = 'home' | GameKey | 'soldi' | 'missioni' | 'profilo' | 'statistiche' | 'premi';
type Phase = 'loading' | 'auth' | 'app';

const LOCAL_KEY = 'drums-luck-state-v1';
const NAME_KEY = 'drums-luck-username';

const GAMES: Array<{ key: GameKey; title: string; desc: string; badge: string }> = [
  { key: 'slot', title: 'SLOT MACHINE', desc: '5 rulli · Wild · giri gratis ×2', badge: 'JACKPOT' },
  { key: 'blackjack', title: 'BLACKJACK', desc: 'Contro il bot · 1v1', badge: 'PAGA 3:2' },
  { key: 'roulette', title: 'ROULETTE', desc: 'Europea · 37 caselle', badge: 'SECCO 35:1' },
  { key: 'bingo', title: 'BINGO', desc: '5×5 · 32 palline', badge: 'BINGO ×200' },
  { key: 'sicbo', title: 'SIC BO', desc: 'Tre dadi · campana', badge: 'TRIPLO ×181' },
  { key: 'keno', title: 'KENO', desc: 'Numeri 1–80', badge: 'FINO A ×25.000' },
  { key: 'plinko', title: 'PLINKO', desc: 'Tra i pioli', badge: 'FINO A ×1.000' },
  { key: 'coin', title: 'TESTA O CROCE', desc: 'Incassa o raddoppia la serie', badge: 'VINCI ×2' },
];

const GAME_LABELS: Record<GameKey, string> = {
  slot: 'Slot', blackjack: 'Blackjack', roulette: 'Roulette', bingo: 'Bingo',
  sicbo: 'Sic Bo', keno: 'Keno', plinko: 'Plinko', coin: 'Testa o Croce',
};

function loadLocal(): PlayerState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? normalizeState(JSON.parse(raw)) : freshState();
  } catch {
    return freshState();
  }
}

/** Traduce gli errori Supabase Auth in messaggi chiari in italiano. */
function authErrorIt(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials') || m.includes('invalid credentials'))
    return 'Email o password errati. Controllali e riprova.';
  if (m.includes('already registered') || m.includes('already been registered') || m.includes('user already exists'))
    return 'Questo account è già registrato: passa ad ACCEDI.';
  if (m.includes('password should be') || m.includes('weak password') || m.includes('password is too short'))
    return 'Password troppo corta o debole: usa almeno 6 caratteri.';
  if (m.includes('invalid email') || m.includes('unable to validate email') || m.includes('email address is invalid'))
    return 'Email non valida: controlla di averla scritta bene.';
  if (m.includes('email not confirmed') || m.includes('not confirmed'))
    return 'Devi prima confermare la tua email: apri il link che ti abbiamo inviato, poi accedi.';
  if (m.includes('rate limit') || m.includes('too many'))
    return 'Troppi tentativi: aspetta qualche minuto e riprova.';
  if (m.includes('signup') && m.includes('disabled'))
    return 'Le registrazioni non sono attive in questo momento. Puoi giocare come ospite.';
  if (m.includes('network') || m.includes('fetch'))
    return 'Connessione non riuscita: controlla internet e riprova.';
  return 'Qualcosa è andato storto. Riprova tra poco oppure gioca come ospite.';
}

export default function App() {
  const [phase, setPhase] = useState<Phase>(supabase ? 'loading' : 'auth');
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

  /* ---------- Sessione Supabase: splash, poi home o login ---------- */
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    supabase.auth.getSession()
      .then(({ data }) => {
        if (cancelled) return;
        const sessionUser = data.session?.user ?? null;
        setUser(sessionUser);
        setPhase(sessionUser ? 'app' : 'auth');
      })
      .catch(() => { if (!cancelled) setPhase('auth'); });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === 'SIGNED_IN' && session) {
        setPhase('app');
      } else if (event === 'SIGNED_OUT') {
        setCloudReady(false);
        setView('home');
        setPhase('auth');
      }
    });
    return () => { cancelled = true; sub.subscription.unsubscribe(); };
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
        toast('Bentornato! Progressi online caricati.');
      } else {
        const metaName = user.user_metadata?.username;
        const name = (typeof metaName === 'string' && metaName.trim())
          || (username && username !== 'Giocatore' ? username : '')
          || user.email?.split('@')[0]
          || 'Giocatore';
        await supabase.from('player_state').insert({
          user_id: user.id,
          username: name,
          state: stateRef.current,
          total_coins: stateRef.current.balance + stateRef.current.vault + stateRef.current.coinPot,
        });
        setUsername(name);
        toast('Account creato: i tuoi progressi ora si salvano online.');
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

  const enterApp = useCallback((name?: string) => {
    if (name && name.trim()) setUsername(name.trim().slice(0, 20));
    setView('home');
    setPhase('app');
    playTone(660, 0.15, 'triangle');
    playTone(990, 0.25, 'triangle', 0.12);
    buzz(40);
  }, [playTone, buzz]);

  const logout = useCallback(async () => {
    try { await supabase?.auth.signOut(); } catch { /* sessione già chiusa */ }
    setUser(null);
    setCloudReady(false);
    setView('home');
    setPhase('auth');
  }, []);

  if (phase === 'loading') {
    return (
      <div className="app auth-screen">
        <FloatingCoins count={14} />
        <div className="welcome-inner">
          <Bulbs count={18} />
          <p className="welcome-kicker">BENVENUTO IN</p>
          <h1 className="logo-neon">DRUMS LUCK</h1>
          <p className="muted small">Caricamento del casinò…</p>
        </div>
        {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      </div>
    );
  }

  if (phase === 'auth') {
    return (
      <>
        <AuthScreen
          initialUsername={username === 'Giocatore' ? '' : username}
          onGuest={() => enterApp()}
          onSuccess={enterApp}
          onSaveName={setUsername}
        />
        {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      </>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => setView('home')}>DRUMS LUCK</button>
        <div className="topbar-right">
          <span className="vip-pill">
            <Icon name="crown" size={14} /> VIP {vip.name} · liv. {vip.level}
          </span>
          <button type="button" className="balance-pill" onClick={() => setView('soldi')}>
            <Icon name="coin" size={16} /> {fmt(state.balance)}
          </button>
        </div>
      </header>

      <main className="screen">
        {view === 'home' && (
          <Home state={state} username={username} user={user} xpPct={xpPct} go={setView} />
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
        {view === 'statistiche' && <Statistiche state={state} />}
        {view === 'premi' && <Premi state={state} />}
        {view === 'profilo' && (
          <Profilo
            {...gameProps}
            username={username}
            setUsername={setUsername}
            user={user}
            onOpenAuth={() => setPhase('auth')}
            onLogout={() => void logout()}
          />
        )}
      </main>

      <nav className="glass-bar" aria-label="Navigazione">
        {([
          { v: 'home', icon: 'home', gi: 'gi-home', label: 'Home' },
          { v: 'slot', icon: 'slot', gi: 'gi-slot', label: 'Slot' },
          { v: 'soldi', icon: 'coins', gi: 'gi-soldi', label: 'Soldi' },
          { v: 'missioni', icon: 'target', gi: 'gi-missioni', label: 'Missioni' },
          { v: 'profilo', icon: 'profile', gi: 'gi-profilo', label: 'Profilo' },
        ] as const).map((item) => (
          <button key={item.v} type="button"
            className={`glass-item ${item.gi} ${view === item.v ? 'glass-on' : ''}`}
            onClick={() => { setView(item.v); playTone(520, 0.06, 'sine'); }}>
            <span className="glass-icon"><Icon name={item.icon} size={24} /></span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      {celebration > 0 && <Celebration amount={celebration} />}
    </div>
  );
}

/* ================= LOGIN / REGISTRAZIONE ================= */

function AuthScreen({ initialUsername, onGuest, onSuccess, onSaveName }: {
  initialUsername: string;
  onGuest: () => void;
  onSuccess: (name?: string) => void;
  onSaveName: (name: string) => void;
}) {
  const [tab, setTab] = useState<'in' | 'up'>('in');
  const [name, setName] = useState(initialUsername);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  const submit = async () => {
    if (!supabase || busy) return;
    const cleanEmail = email.trim();
    const cleanName = name.trim().slice(0, 20);
    if (tab === 'up' && cleanName.length < 2) {
      setError('Scegli un nome giocatore di almeno 2 caratteri.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Email non valida: controlla di averla scritta bene.');
      return;
    }
    if (password.length < 6) {
      setError('Password troppo corta: usa almeno 6 caratteri.');
      return;
    }
    setBusy(true);
    setError('');
    setNote('');
    try {
      if (tab === 'up') {
        const res = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { username: cleanName } },
        });
        if (res.error) {
          setError(authErrorIt(res.error.message));
        } else if (res.data.user && res.data.user.identities?.length === 0) {
          setError('Questo account è già registrato: passa ad ACCEDI.');
        } else if (!res.data.session) {
          onSaveName(cleanName);
          setNote('Registrazione fatta! Ti abbiamo inviato una email: apri il link di conferma, poi accedi qui.');
          setTab('in');
          setPassword('');
        } else {
          onSuccess(cleanName);
        }
      } else {
        const res = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (res.error) {
          setError(authErrorIt(res.error.message));
        } else {
          const metaName = res.data.user?.user_metadata?.username;
          onSuccess(typeof metaName === 'string' ? metaName : undefined);
        }
      }
    } catch {
      setError('Connessione non riuscita: controlla internet e riprova.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app auth-screen">
      <FloatingCoins count={14} />
      <div className="welcome-inner">
        <Bulbs count={18} />
        <p className="welcome-kicker">BENVENUTO IN</p>
        <h1 className="logo-neon">DRUMS LUCK</h1>

        <div className="auth-card">
          {supabaseConfigured ? (
            <>
              <div className="auth-tabs" role="tablist" aria-label="Accedi o registrati">
                <button type="button" role="tab" aria-selected={tab === 'in'}
                  className={`auth-tab ${tab === 'in' ? 'auth-tab-on' : ''}`}
                  onClick={() => { setTab('in'); setError(''); }}>
                  ACCEDI
                </button>
                <button type="button" role="tab" aria-selected={tab === 'up'}
                  className={`auth-tab ${tab === 'up' ? 'auth-tab-on' : ''}`}
                  onClick={() => { setTab('up'); setError(''); }}>
                  REGISTRATI
                </button>
              </div>

              {tab === 'up' && (
                <label className="field">
                  <span><Icon name="profile" size={15} /> Nome giocatore</span>
                  <input value={name} maxLength={20} autoComplete="username"
                    onChange={(e) => setName(e.target.value)} placeholder="Es. Mattia" />
                </label>
              )}
              <label className="field">
                <span><Icon name="mail" size={15} /> Email</span>
                <input type="email" autoComplete="email" inputMode="email" value={email}
                  onChange={(e) => setEmail(e.target.value)} placeholder="nome@esempio.it" />
              </label>
              <label className="field">
                <span><Icon name="key" size={15} /> Password</span>
                <input type="password"
                  autoComplete={tab === 'up' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') void submit(); }}
                  placeholder="almeno 6 caratteri" />
              </label>

              {error && <p className="auth-error" role="alert">{error}</p>}
              {note && <p className="auth-note">{note}</p>}

              <button type="button" className="btn btn-main btn-block" disabled={busy}
                onClick={() => void submit()}>
                {busy ? 'UN ATTIMO…' : tab === 'up' ? 'CREA ACCOUNT E GIOCA' : 'ACCEDI E GIOCA'}
              </button>
              <p className="auth-note center">oppure</p>
            </>
          ) : (
            <p className="auth-note">
              <Icon name="lock" size={15} /> L'account online non è ancora attivo su questa
              versione: per ora puoi giocare come ospite, con i progressi salvati su questo dispositivo.
            </p>
          )}

          <button type="button" className="btn-guest" onClick={onGuest}>
            GIOCA COME OSPITE
          </button>
          <p className="auth-note center">
            Coins virtuali e finti: nessun soldo vero, solo divertimento.
          </p>
        </div>
      </div>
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
            width: `${18 + (i % 4) * 7}px`,
            height: `${18 + (i % 4) * 7}px`,
          }} />
      ))}
      <div className="celebration-card">
        <Icon name={amount >= 3000 ? 'trophy' : 'star'} size={34} />
        <strong>{tier}</strong>
        <span>+{fmt(amount)} coins</span>
      </div>
    </div>
  );
}

/* ================= HOME ================= */

function Home({ state, username, user, xpPct, go }: {
  state: PlayerState; username: string; user: User | null; xpPct: number; go: (v: View) => void;
}) {
  const vip = vipFor(state.xp);
  return (
    <section className="home">
      <div className="home-hero">
        <div>
          <h2>Ciao, {username}!</h2>
          <p className="muted small">
            <Icon name="crown" size={14} /> VIP {vip.name} · liv. {vip.level} · {fmt(state.xp)} XP
            {vip.next ? ` · prossimo a ${fmt(vip.next)}` : ' · livello massimo'}
          </p>
          <div className="xp-track" aria-hidden><div className="xp-fill" style={{ width: `${xpPct}%` }} /></div>
          <p className="muted small">
            {user
              ? <><Icon name="check" size={14} /> Account collegato · salvataggio online</>
              : <><Icon name="profile" size={14} /> Ospite · salvataggio su questo dispositivo</>}
          </p>
        </div>
        <button type="button" className="hero-balance" onClick={() => go('soldi')}>
          <span>Saldo</span>
          <strong><Icon name="coin" size={20} /> {fmt(state.balance)}</strong>
          <span className="muted small"><Icon name="vault" size={14} /> Cassaforte {fmt(state.vault)}</span>
        </button>
      </div>

      <h3 className="section-title">SCEGLI IL GIOCO</h3>
      <div className="game-grid">
        {GAMES.map((g) => (
          <button key={g.key} type="button" className={`game-card card-${g.key}`}
            onClick={() => go(g.key)}>
            <span className="game-card-top">
              <span className="game-card-title">{g.title}</span>
              <span className="game-card-badge">
                {g.key === 'slot' ? `JACKPOT ${fmt(state.jackpot)}`
                  : g.key === 'coin' && state.coinPot > 0 ? `IN GIOCO ${fmt(state.coinPot)}`
                  : g.badge}
              </span>
            </span>
            <span className="game-card-desc">{g.desc}</span>
            <span className="game-card-play">GIOCA</span>
            <span className="game-card-art"><GameArt game={g.key} /></span>
          </button>
        ))}
      </div>

      <div className="shortcut-row">
        {([
          { v: 'soldi', icon: 'coins', label: 'Soldi' },
          { v: 'missioni', icon: 'target', label: 'Missioni' },
          { v: 'statistiche', icon: 'chart', label: 'Statistiche' },
          { v: 'premi', icon: 'trophy', label: 'Premi' },
        ] as const).map((s) => (
          <button key={s.v} type="button" className="shortcut" onClick={() => go(s.v)}>
            <Icon name={s.icon} size={22} />
            <span>{s.label}</span>
          </button>
        ))}
      </div>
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
    setWheelMsg(`Hai vinto ${fmt(prize)} coins! Torna domani per un altro giro.`);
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

  // Apertura: busy+open (dial gira, spie, chiavistelli, porta si apre).
  // Chiusura: busy+!open (animazione inversa e blocco). Circa 1,6 secondi.
  const toggleVault = async () => {
    if (vaultBusy) return;
    const opening = !vaultOpen;
    setVaultBusy(true);
    setVaultOpen(opening);
    props.buzz(opening ? [30, 40, 30, 40, 80] : [60, 40, 90]);
    props.playTone(opening ? 330 : 220, 0.4, 'square');
    if (opening) {
      props.playTone(520, 0.2, 'triangle', 0.7);
      props.playTone(880, 0.3, 'triangle', 1.3);
    }
    await sleep(1600);
    setVaultBusy(false);
  };

  const moveVault = (dir: 'in' | 'out') => {
    if (!vaultOpen || vaultBusy) return;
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
      <div className="game-head">
        <h2><Icon name="coins" size={24} /> SOLDI</h2>
        <p>Saldo {fmt(state.balance)} · Cassaforte {fmt(state.vault)} · coins finti</p>
      </div>
      <div className="seg-row">
        {([
          { t: 'ricariche', icon: 'coins', label: 'Ricariche' },
          { t: 'ruota', icon: 'wheel', label: 'Ruota bonus' },
          { t: 'cassaforte', icon: 'vault', label: 'Cassaforte' },
        ] as const).map((item) => (
          <button key={item.t} type="button" className={`seg ${tab === item.t ? 'seg-on' : ''}`}
            onClick={() => setTab(item.t)}>
            <Icon name={item.icon} size={16} /> {item.label}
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
                <Icon name="coins" size={26} />
                <span>{r.label}</span>
                <strong>+{fmt(r.amount)}</strong>
                <span className="muted small">{usedToday >= 3 ? 'Esaurite' : 'Gratis'}</span>
              </button>
            ))}
          </div>
          {broke && (
            <button type="button" className="btn btn-gold btn-block" disabled={rescueDone} onClick={rescue}>
              <Icon name="gift" size={18} /> {rescueDone ? 'Bonus anti-bancarotta già usato oggi' : 'Bonus anti-bancarotta +1.000'}
            </button>
          )}
        </div>
      )}

      {tab === 'ruota' && (
        <div className="panel center">
          <div className="bonus-wheel-wrap">
            <div className="wheel-pointer" aria-hidden />
            <div className="bonus-wheel" style={{ transform: `rotate(${wheelDeg}deg)` }}>
              {WHEEL_PRIZES.map((p, i) => (
                <span key={i} className="bonus-seg"
                  style={{ transform: `rotate(${(360 / WHEEL_PRIZES.length) * i + 22.5}deg) translateY(-88px)` }}>
                  {fmt(p)}
                </span>
              ))}
              <div className="wheel-center"><Icon name="gift" size={30} /></div>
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
          <button type="button"
            className={`vault ${vaultOpen ? 'vault-open' : ''} ${vaultBusy ? 'vault-busy' : ''}`}
            onClick={() => void toggleVault()}
            aria-pressed={vaultOpen}
            aria-label={vaultOpen ? 'Chiudi e blocca il caveau' : 'Apri il caveau'}>
            <span className="vault-inside">
              <span className="vault-label">NEL CAVEAU</span>
              <strong>{fmt(state.vault)}</strong>
              <span className="vault-label">COINS AL SICURO</span>
            </span>
            <VaultArt open={vaultOpen} busy={vaultBusy} />
          </button>
          <p className="game-msg">
            {vaultBusy
              ? (vaultOpen ? 'Combinazione in corso…' : 'Chiusura e blocco in corso…')
              : vaultOpen
                ? 'Caveau aperto: tocca la porta per chiudere e bloccare.'
                : <><Icon name="lock" size={15} /> Caveau bloccato: tocca la porta per aprirlo.</>}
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

const MISSIONS_PER_PAGE = 4;

function Missioni(props: GameProps) {
  const { state, apply } = props;
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(MISSIONS.length / MISSIONS_PER_PAGE));
  const safePage = Math.min(page, pages - 1);
  const visible = MISSIONS.slice(
    safePage * MISSIONS_PER_PAGE,
    safePage * MISSIONS_PER_PAGE + MISSIONS_PER_PAGE,
  );
  const claimedCount = MISSIONS.filter((m) => state.claimedMissions.includes(m.id)).length;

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
      <div className="game-head">
        <h2><Icon name="target" size={24} /> MISSIONI</h2>
        <p>Completa le missioni e riscuoti i premi · {claimedCount}/{MISSIONS.length} riscosse</p>
      </div>
      <div className="mission-list">
        {visible.map((m) => {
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
                ? <span className="mission-check"><Icon name="check" size={20} /></span>
                : <button type="button" className="btn btn-small" disabled={!done}
                    onClick={() => claim(m.id, m.reward, m.title)}>
                    {done ? 'RISCUOTI' : 'In corso'}
                  </button>}
            </div>
          );
        })}
      </div>
      <div className="pager">
        <button type="button" className="btn btn-ghost btn-small" disabled={safePage === 0}
          onClick={() => setPage(safePage - 1)}>
          Indietro
        </button>
        <span className="muted small">Pagina {safePage + 1} di {pages}</span>
        <button type="button" className="btn btn-ghost btn-small" disabled={safePage >= pages - 1}
          onClick={() => setPage(safePage + 1)}>
          Avanti
        </button>
      </div>
    </section>
  );
}

/* ================= STATISTICHE ================= */

function Statistiche({ state }: { state: PlayerState }) {
  const vip = vipFor(state.xp);
  const total = state.balance + state.vault + state.coinPot;
  const keys = Object.keys(GAME_LABELS) as GameKey[];
  const played = keys.reduce((a, k) => a + state.stats[k].played, 0);
  const won = keys.reduce((a, k) => a + state.stats[k].won, 0);

  return (
    <section className="game">
      <div className="game-head">
        <h2><Icon name="chart" size={24} /> STATISTICHE</h2>
        <p>
          Totale {fmt(total)} coins · VIP {vip.name} liv. {vip.level} · {fmt(state.xp)} XP
          {' · '}<Icon name="flame" size={14} /> serie migliore {state.bestStreak}
        </p>
      </div>

      <div className="panel">
        <table className="stats-table">
          <thead>
            <tr><th>Gioco</th><th>Partite</th><th>Vinte</th><th>Miglior vincita</th></tr>
          </thead>
          <tbody>
            {keys.map((k) => (
              <tr key={k}>
                <td>{GAME_LABELS[k]}</td>
                <td>{fmt(state.stats[k].played)}</td>
                <td>{fmt(state.stats[k].won)}</td>
                <td>{fmt(Math.max(0, state.stats[k].bestWin))}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><td>Totale</td><td>{fmt(played)}</td><td>{fmt(won)}</td><td>—</td></tr>
          </tfoot>
        </table>
      </div>

      <div className="panel">
        <h3><Icon name="bell" size={18} /> Ultime giocate</h3>
        {state.history.length === 0
          ? <p className="muted">Ancora nessuna giocata.</p>
          : (
            <ul className="history-list">
              {state.history.slice(0, 5).map((h, i) => (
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
    </section>
  );
}

/* ================= PREMI ================= */

const SLOT_PAY = [
  { id: 'cherry', name: 'Ciliegia', pay: [2, 5, 12] },
  { id: 'lemon', name: 'Limone', pay: [2, 6, 15] },
  { id: 'bell', name: 'Campana', pay: [3, 8, 20] },
  { id: 'star', name: 'Stella', pay: [4, 12, 30] },
  { id: 'gem', name: 'Gemma', pay: [6, 20, 60] },
  { id: 'crown', name: 'Corona', pay: [10, 40, 150] },
  { id: 'seven', name: 'Sette', pay: [15, 75, 300] },
  { id: 'wild', name: 'Wild', pay: [20, 100, 500] },
] as const;

function Premi({ state }: { state: PlayerState }) {
  const [tab, setTab] = useState<'slot' | 'tavolo' | 'numeri'>('slot');

  return (
    <section className="game">
      <div className="game-head">
        <h2><Icon name="trophy" size={24} /> PREMI</h2>
        <p>Tabella pagamenti · jackpot slot {fmt(state.jackpot)} coins</p>
      </div>
      <div className="seg-row">
        {([
          { t: 'slot', icon: 'slot', label: 'Slot' },
          { t: 'tavolo', icon: 'cards', label: 'Tavolo' },
          { t: 'numeri', icon: 'keno', label: 'Numeri' },
        ] as const).map((item) => (
          <button key={item.t} type="button" className={`seg ${tab === item.t ? 'seg-on' : ''}`}
            onClick={() => setTab(item.t)}>
            <Icon name={item.icon} size={16} /> {item.label}
          </button>
        ))}
      </div>

      {tab === 'slot' && (
        <div className="panel">
          <table className="stats-table">
            <thead>
              <tr><th>Simbolo</th><th>×3</th><th>×4</th><th>×5</th></tr>
            </thead>
            <tbody>
              {SLOT_PAY.map((s) => (
                <tr key={s.id}>
                  <td><SlotSymbol id={s.id} /> {s.name}</td>
                  <td>×{fmt(s.pay[0])}</td>
                  <td>×{fmt(s.pay[1])}</td>
                  <td>×{fmt(s.pay[2])}</td>
                </tr>
              ))}
              <tr>
                <td><SlotSymbol id="scatter" /> Scatter</td>
                <td colSpan={3}>3+ ovunque: giri gratis ×2</td>
              </tr>
            </tbody>
          </table>
          <p className="muted small">
            5 linee (3 dritte, V e V rovesciata), pagano da sinistra sulla puntata per linea.
            Il Wild sostituisce ogni simbolo. Cinque Sette sulla riga centrale: jackpot progressivo.
          </p>
        </div>
      )}

      {tab === 'tavolo' && (
        <div className="panel">
          <table className="stats-table">
            <thead><tr><th>Gioco</th><th>Pagamento</th></tr></thead>
            <tbody>
              <tr>
                <td><Icon name="cards" size={16} /> Blackjack</td>
                <td>Naturale 3:2 · vittoria pari · pareggio restituito</td>
              </tr>
              <tr>
                <td><Icon name="roulette" size={16} /> Roulette</td>
                <td>Rosso/Nero, Pari/Dispari, 1–18, 19–36 ×2 · dozzine e colonne ×3 · numero secco 35:1</td>
              </tr>
              <tr>
                <td><Icon name="bingo" size={16} /> Bingo</td>
                <td>Linea ×5 · doppia linea ×20 · BINGO ×200</td>
              </tr>
              <tr>
                <td><Icon name="dice" size={16} /> Sic Bo</td>
                <td>Piccolo/Grande, Pari/Dispari ×2 · coppia ×11 · totale esatto fino a ×61 · triplo ×181</td>
              </tr>
            </tbody>
          </table>
          <p className="muted small">I moltiplicatori includono la puntata, salvo dove indicato come rapporto.</p>
        </div>
      )}

      {tab === 'numeri' && (
        <div className="panel">
          <table className="stats-table">
            <thead><tr><th>Gioco</th><th>Pagamento</th></tr></thead>
            <tbody>
              <tr>
                <td><Icon name="keno" size={16} /> Keno</td>
                <td>5/5 ×300 · 8/8 ×5.000 · 10/10 ×25.000 (premi anche parziali)</td>
              </tr>
              <tr>
                <td><Icon name="plinko" size={16} /> Plinko</td>
                <td>Bordi: 8 righe fino a ×29 · 12 righe ×170 · 16 righe ×1.000 (rischio alto)</td>
              </tr>
              <tr>
                <td><CoinFace side="T" /> <CoinFace side="C" /> Testa o Croce</td>
                <td>Indovini: ×2 · incassa o raddoppia la serie</td>
              </tr>
            </tbody>
          </table>
          <p className="muted small">
            <Icon name="gem" size={14} /> Nel Plinko le caselle centrali pagano meno della puntata:
            i premi grossi stanno ai bordi.
          </p>
        </div>
      )}
    </section>
  );
}

/* ================= PROFILO / ACCOUNT ================= */

function Profilo(props: GameProps & {
  username: string;
  setUsername: (n: string) => void;
  user: User | null;
  onOpenAuth: () => void;
  onLogout: () => void;
}) {
  const { state, apply, user } = props;
  const [board, setBoard] = useState<Array<{ username: string; total_coins: number }>>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const vip = vipFor(state.xp);

  useEffect(() => {
    if (!supabase) return;
    supabase.from('leaderboard').select('username, total_coins').limit(5)
      .then(({ data }) => { if (data) setBoard(data); });
  }, [user]);

  return (
    <section className="game">
      <div className="game-head">
        <h2><Icon name="profile" size={24} /> PROFILO</h2>
        <p>
          <Icon name="crown" size={15} /> VIP {vip.name} livello {vip.level} · {fmt(state.xp)} XP
          {' · '}totale {fmt(state.balance + state.vault + state.coinPot)} coins
        </p>
      </div>

      <div className="panel">
        <label className="field">
          <span><Icon name="profile" size={15} /> Nome giocatore (classifica)</span>
          <input value={props.username} maxLength={20}
            onChange={(e) => props.setUsername(e.target.value)} />
        </label>
        {user ? (
          <>
            <p>
              <Icon name="check" size={16} /> Account collegato: <strong>{user.email}</strong><br />
              <span className="muted small">I progressi si salvano online e li ritrovi su ogni dispositivo.</span>
            </p>
            <button type="button" className="btn btn-ghost btn-block" onClick={props.onLogout}>
              Esci dall'account
            </button>
          </>
        ) : supabaseConfigured ? (
          <>
            <p>
              <strong>Modalità ospite</strong> — progressi salvati solo su questo dispositivo.
              Accedi o registrati per salvarli online.
            </p>
            <button type="button" className="btn btn-main btn-block" onClick={props.onOpenAuth}>
              ACCEDI / REGISTRATI
            </button>
          </>
        ) : (
          <p>
            <Icon name="lock" size={15} /> <strong>Modalità ospite</strong> — progressi salvati su
            questo dispositivo. L'account online non è ancora attivo su questa versione.
          </p>
        )}
      </div>

      {board.length > 0 && (
        <div className="panel">
          <h3><Icon name="trophy" size={18} /> Classifica</h3>
          <ol className="leaderboard">
            {board.map((row, i) => (
              <li key={i}><span>{i + 1}. {row.username}</span><strong>{fmt(row.total_coins)}</strong></li>
            ))}
          </ol>
        </div>
      )}

      <div className="panel">
        <div className="toggle-row">
          <button type="button" className={`btn btn-ghost ${state.sound ? 'btn-on' : ''}`}
            onClick={() => apply((d) => { d.sound = !d.sound; })}>
            <Icon name="bell" size={17} /> Suoni {state.sound ? 'ON' : 'OFF'}
          </button>
          <button type="button" className={`btn btn-ghost ${state.vibration ? 'btn-on' : ''}`}
            onClick={() => apply((d) => { d.vibration = !d.vibration; })}>
            <Icon name="flame" size={17} /> Vibrazione {state.vibration ? 'ON' : 'OFF'}
          </button>
        </div>
        {confirmReset ? (
          <div className="action-row">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
              ANNULLA
            </button>
            <button type="button" className="btn btn-danger"
              onClick={() => {
                apply((d) => Object.assign(d, freshState()));
                setConfirmReset(false);
                props.toast('Progressi azzerati: riparti da 5.000 coins.');
              }}>
              SÌ, AZZERA TUTTO
            </button>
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
