import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  supabase, supabaseConfigured, supabaseConfigProblem, supabaseMisconfigured,
} from './supabase';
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
  Bulbs, CoinFace, GameArt, Icon, LogoCoin, SlotSymbol, VaultArt,
} from './art';
import { sfx } from './sound';

type View = 'home' | GameKey | 'soldi' | 'missioni' | 'profilo' | 'statistiche' | 'premi';
type Phase = 'loading' | 'auth' | 'welcome' | 'app';

const LOCAL_KEY = 'drums-luck-state-v1';
const NAME_KEY = 'drums-luck-username';

const GAMES: Array<{
  key: GameKey; title: string; accent: string; desc: string; badge: string; color: string;
}> = [
  { key: 'slot', title: 'SLOT ', accent: 'MACHINE', desc: '5 rulli · Wild · giri gratis ×2', badge: 'JACKPOT', color: '#ffd23f' },
  { key: 'blackjack', title: 'BLACK', accent: 'JACK', desc: 'Bot · 1v1 stesso telefono', badge: 'PAGA 3:2', color: '#34d399' },
  { key: 'roulette', title: 'ROU', accent: 'LETTE', desc: 'Europea · 37 caselle', badge: 'SECCO ×35', color: '#f59e0b' },
  { key: 'bingo', title: 'BIN', accent: 'GO', desc: 'Cartella 5×5 · 32 palline', badge: 'BINGO ×200', color: '#22d3ee' },
  { key: 'sicbo', title: 'SIC ', accent: 'BO', desc: 'Tre dadi · campana', badge: 'TRIPLO ×180', color: '#ff2e9a' },
  { key: 'keno', title: 'KE', accent: 'NO', desc: 'Numeri fortunati 1–80', badge: '×25.000', color: '#34d399' },
  { key: 'plinko', title: 'PLIN', accent: 'KO', desc: 'Pallina tra i pioli', badge: '×1.000', color: '#e879f9' },
  { key: 'coin', title: 'TESTA ', accent: 'O CROCE', desc: 'Incassa o raddoppia la serie', badge: 'VINCI ×2', color: '#ffd23f' },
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

/** Errore mostrato all'utente: causa precisa in italiano + codice tecnico piccolo. */
type UiError = { msg: string; tech?: string; alreadyRegistered?: boolean };

type SupaErrorLike = { message?: string; code?: string; status?: number } | null | undefined;

/**
 * Traduce gli errori Supabase Auth: mai un generico "qualcosa è andato storto"
 * senza causa. Il codice tecnico sotto serve per lo screenshot di diagnostica.
 */
function authErrorIt(err: SupaErrorLike): UiError {
  const message = err?.message ?? '';
  const code = (err?.code ?? '').toLowerCase();
  const m = message.toLowerCase();
  const tech = [code || null, err?.status ? `HTTP ${err.status}` : null, message || null]
    .filter(Boolean).join(' · ') || undefined;
  const has = (...keys: string[]) => keys.some((k) => code === k || m.includes(k));

  if (has('user_already_exists', 'already registered', 'already been registered', 'email_exists'))
    return { msg: 'Questo account è già registrato: ti ho spostato su ACCEDI, entra con la stessa password.', tech, alreadyRegistered: true };
  if (has('invalid_credentials', 'invalid login credentials', 'invalid credentials'))
    return { msg: 'Email o password errati. Se non ti sei mai registrato, passa a REGISTRATI.', tech };
  if (has('email_not_confirmed', 'email not confirmed', 'not confirmed'))
    return { msg: 'Devi prima confermare la tua email: apri il link che Supabase ti ha inviato (controlla anche Spam), poi accedi qui. In alternativa disattiva "Confirm email" in Supabase → Authentication → Providers → Email.', tech };
  if (has('weak_password', 'password should be', 'password is too short', 'password_too_short'))
    return { msg: 'Password troppo corta o debole: usa almeno 8 caratteri, meglio con numeri e lettere.', tech };
  if (has('email_address_invalid', 'invalid email', 'unable to validate email', 'email address is invalid', 'validation_failed'))
    return { msg: 'Email non valida: controlla di averla scritta bene, senza spazi.', tech };
  if (has('over_email_send_rate_limit', 'email rate limit'))
    return { msg: 'Supabase ha bloccato temporaneamente l’invio di email di conferma (limite del piano gratuito). Aspetta un po’ e riprova, oppure disattiva "Confirm email" in Supabase → Authentication → Providers → Email.', tech };
  if (has('over_request_rate_limit', 'rate limit', 'too many'))
    return { msg: 'Troppi tentativi di fila: aspetta qualche minuto e riprova.', tech };
  if (has('signup_disabled', 'signups not allowed', 'signup is disabled', 'email_provider_disabled', 'provider is not enabled'))
    return { msg: 'Le registrazioni via email sono disattivate su Supabase: attiva Email in Authentication → Providers → Email. Intanto puoi giocare come ospite.', tech };
  if (has('forbidden use of secret', 'secret api key'))
    return { msg: 'Su Vercel è stata messa la chiave SECRET di Supabase, che nel browser viene bloccata. Sostituiscila con la publishable key (sb_publishable_…) in VITE_SUPABASE_ANON_KEY e fai Redeploy.', tech };
  if (has('invalid api key', 'no api key', 'legacy api keys are disabled', 'invalid jwt', 'jwt'))
    return { msg: 'La chiave Supabase su Vercel non è valida per questo progetto: ricopia la publishable key (sb_publishable_…) da Supabase → Project Settings → API Keys nella variabile VITE_SUPABASE_ANON_KEY, controlla che URL e chiave siano dello stesso progetto, poi Redeploy.', tech };
  if (has('invalid path specified'))
    return { msg: 'L’indirizzo Supabase su Vercel è sbagliato: VITE_SUPABASE_URL deve essere solo il Project URL, tipo https://abcdefgh.supabase.co, senza percorsi dopo. Correggi e fai Redeploy.', tech };
  if (has('error sending confirmation email', 'error sending', 'smtp'))
    return { msg: 'Supabase non è riuscito a inviare l’email di conferma. Disattiva "Confirm email" in Supabase → Authentication → Providers → Email e riprova a registrarti.', tech };
  if (has('database error'))
    return { msg: 'Supabase ha dato un errore di database creando l’account. Controlla che il progetto non sia in pausa (dashboard Supabase → Restore project se richiesto) e riprova.', tech };
  if (has('failed to fetch', 'network', 'fetch', 'load failed'))
    return { msg: 'Impossibile raggiungere Supabase: controlla la connessione internet. Se internet va, verifica su Vercel che VITE_SUPABASE_URL sia il Project URL giusto e fai Redeploy.', tech };
  return {
    msg: 'Registrazione/accesso non riuscito. La causa tecnica è scritta qui sotto: mandami uno screenshot di questo messaggio e te la risolvo. Intanto puoi giocare come ospite.',
    tech,
  };
}

/** Traduce gli errori sulla tabella player_state (salvataggio online). */
function cloudErrorIt(err: SupaErrorLike): string {
  const m = (err?.message ?? '').toLowerCase();
  const code = (err?.code ?? '').toLowerCase();
  if (code === '42p01' || code === 'pgrst205' || m.includes('player_state') && (m.includes('does not exist') || m.includes('could not find')))
    return 'la tabella player_state non esiste: esegui supabase/schema.sql in Supabase → SQL Editor → Run';
  if (code === '42501' || m.includes('row-level security') || m.includes('permission denied'))
    return 'permessi della tabella player_state mancanti: riesegui supabase/schema.sql in Supabase → SQL Editor → Run (è sicuro, non cancella i dati)';
  if (code === 'pgrst204' || m.includes('column'))
    return 'la tabella player_state ha colonne diverse dal previsto: riesegui supabase/schema.sql in Supabase → SQL Editor → Run';
  if (m.includes('invalid api key') || m.includes('jwt'))
    return 'chiave Supabase non valida su Vercel: ricopia la publishable key e fai Redeploy';
  if (m.includes('failed to fetch') || m.includes('network') || m.includes('fetch'))
    return 'Supabase non raggiungibile: controlla la connessione';
  return `errore Supabase${err?.code ? ` (${err.code})` : ''}: ${err?.message ?? 'sconosciuto'}`;
}

type CloudStatus =
  | { kind: 'off' }
  | { kind: 'ok' }
  | { kind: 'local'; reason: string };

export default function App() {
  const [phase, setPhase] = useState<Phase>(supabase ? 'loading' : 'auth');
  const [view, setView] = useState<View>('home');
  const [state, setState] = useState<PlayerState>(loadLocal);
  const [username, setUsername] = useState(() => localStorage.getItem(NAME_KEY) || 'Giocatore');
  const [user, setUser] = useState<User | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>({ kind: 'off' });
  const [syncNonce, setSyncNonce] = useState(0);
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
    const tier = amount < 300 ? 0 : amount < 1000 ? 1 : amount < 3000 ? 2
      : amount < 8000 ? 3 : amount < 20000 ? 4 : 5;
    sfx.fanfare(tier);
    setCelebration(amount);
    window.setTimeout(() => setCelebration(0), amount >= 20000 ? 6200 : amount >= 8000 ? 5000 : amount >= 3000 ? 4200 : amount >= 1000 ? 3200 : 2400);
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

  /* ---------- Audio sintetizzato (sound.ts) ---------- */
  useEffect(() => { sfx.setEnabled(state.sound); }, [state.sound]);

  useEffect(() => {
    const unlock = () => sfx.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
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
    const slow = window.setTimeout(() => {
      // Rete lenta o Supabase irraggiungibile: non restare sullo splash.
      setPhase((ph) => (ph === 'loading' ? 'auth' : ph));
    }, 6000);
    supabase.auth.getSession()
      .then(({ data }) => {
        if (cancelled) return;
        const sessionUser = data.session?.user ?? null;
        setUser(sessionUser);
        setPhase(sessionUser ? 'welcome' : 'auth');
      })
      .catch(() => { if (!cancelled) setPhase('auth'); })
      .finally(() => window.clearTimeout(slow));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === 'SIGNED_IN' && session) {
        setPhase((ph) => (ph === 'app' ? ph : 'welcome'));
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
        // L'account esiste e si gioca comunque: salvataggio locale + avviso preciso.
        setCloudReady(false);
        setCloudStatus({ kind: 'local', reason: cloudErrorIt(error) });
        toast('Sei dentro! Salvataggio online non attivo: progressi salvati su questo dispositivo.');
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
        const { error: insertError } = await supabase.from('player_state').insert({
          user_id: user.id,
          username: name,
          state: stateRef.current,
          total_coins: stateRef.current.balance + stateRef.current.vault + stateRef.current.coinPot,
        });
        setUsername(name);
        if (insertError) {
          setCloudReady(false);
          setCloudStatus({ kind: 'local', reason: cloudErrorIt(insertError) });
          toast('Sei dentro! Salvataggio online non attivo: progressi salvati su questo dispositivo.');
          return;
        }
        toast('Account creato: i tuoi progressi ora si salvano online.');
      }
      if (!cancelled) { setCloudReady(true); setCloudStatus({ kind: 'ok' }); }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, syncNonce]);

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
      }).then(({ error }) => {
        if (error) {
          setCloudReady(false);
          setCloudStatus({ kind: 'local', reason: cloudErrorIt(error) });
        }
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
    setPhase('welcome');
    sfx.tap();
    buzz(40);
  }, [buzz]);

  const logout = useCallback(async () => {
    try { await supabase?.auth.signOut(); } catch { /* sessione già chiusa */ }
    setUser(null);
    setCloudReady(false);
    setCloudStatus({ kind: 'off' });
    setView('home');
    setPhase('auth');
  }, []);

  if (phase === 'loading') {
    return (
      <div className="app auth-screen" data-theme={state.theme}>
        <WelcomeDecor />
        <div className="welcome-inner">
          <Bulbs count={16} />
          <p className="welcome-kicker"><i />BENVENUTO IN<i /></p>
          <div className="logo-hero">
            <LogoCoin size={96} className="logo-hero-coin" />
            <h1 className="logo-text logo-hero-title">DRUMS LUCK</h1>
            <p className="logo-sub">CASINÒ · COINS VIRTUALI</p>
          </div>
          <Bulbs count={16} />
          <p className="muted small">Caricamento del casinò…</p>
        </div>
        {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      </div>
    );
  }

  if (phase === 'welcome') {
    return (
      <>
        <Welcome
          state={state}
          vipName={vip.name}
          vipLevel={vip.level}
          onEnter={() => { setView('home'); setPhase('app'); buzz(30); }}
        />
        {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      </>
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

  const missionsReady = MISSIONS.some(
    (m) => !state.claimedMissions.includes(m.id) && m.progress(state) >= m.target,
  );

  return (
    <div className="app" data-theme={state.theme}>
      <main className="screen">
        {view === 'home' && (
          <Home {...gameProps} username={username} user={user} xpPct={xpPct} go={setView} />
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
        {view === 'statistiche' && <Statistiche {...gameProps} />}
        {view === 'premi' && <Premi {...gameProps} vipLevel={vip.level} />}
        {view === 'profilo' && (
          <Profilo
            {...gameProps}
            username={username}
            setUsername={setUsername}
            user={user}
            cloudStatus={cloudStatus}
            onRetrySync={() => setSyncNonce((n) => n + 1)}
            onOpenAuth={() => setPhase('auth')}
            onLogout={() => void logout()}
          />
        )}
      </main>

      <nav className="glass-bar" aria-label="Navigazione">
        <div className="glass-inner">
          {([
            { v: 'home', icon: 'home', label: 'Home' },
            { v: 'slot', icon: 'slot', label: 'Slot' },
            { v: 'blackjack', icon: 'cards', label: 'Blackjack' },
            { v: 'soldi', icon: 'coins', label: 'Soldi' },
            { v: 'missioni', icon: 'target', label: 'Missioni' },
          ] as const).map((item, idx) => (
            <button key={item.v} type="button"
              className={`glass-item gi-${item.v} ${view === item.v ? 'glass-on' : ''}`}
              aria-current={view === item.v ? 'page' : undefined}
              onClick={() => { setView(item.v); sfx.nav(idx); }}>
              <span className="glass-icon"><Icon name={item.icon} size={25} /></span>
              <span className="glass-label">{item.label}</span>
              {item.v === 'missioni' && missionsReady && <span className="glass-badge" aria-label="Missione da riscuotere" />}
            </button>
          ))}
        </div>
      </nav>

      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      {celebration > 0 && <Celebration amount={celebration} onClose={() => setCelebration(0)} />}
    </div>
  );
}

/* ================= BENVENUTO ================= */

function WelcomeDecor() {
  return (
    <div className="welcome-decor" aria-hidden="true">
      <span className="decor-coin decor-coin-a"><LogoCoin size={46} /></span>
      <span className="decor-coin decor-coin-b"><LogoCoin size={34} /></span>
      <span className="decor-coin decor-coin-c"><LogoCoin size={30} /></span>
      <span className="decor-chip decor-chip-red" />
      <span className="decor-chip decor-chip-blue" />
      <span className="decor-spark decor-spark-1">✦</span>
      <span className="decor-spark decor-spark-2">✦</span>
      <span className="decor-spark decor-spark-3">✦</span>
      <span className="decor-spark decor-spark-4">✦</span>
      <span className="decor-spark decor-spark-5">✦</span>
    </div>
  );
}

const WELCOME_GAMES = [
  '🎰 Slot', '🃏 Blackjack', '🎡 Roulette', '🎱 Bingo',
  '🎲 Sic Bo', '🔢 Keno', '🪙 Plinko', '👑 Testa o Croce',
];

function Welcome({ state, vipName, vipLevel, onEnter }: {
  state: PlayerState; vipName: string; vipLevel: number; onEnter: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const bonusReady = state.lastDailyWheel !== todayKey();
  const enter = () => {
    if (leaving) return;
    sfx.enter();
    setLeaving(true);
    window.setTimeout(onEnter, 560);
  };
  return (
    <div className={`app auth-screen welcome-screen ${leaving ? 'welcome-leaving' : ''}`} data-theme={state.theme}>
      <WelcomeDecor />
      {leaving && (
        <div className="coin-rain" aria-hidden="true">
          {Array.from({ length: 42 }, (_, i) => (
            <span key={i} className="rain-coin" style={{
              left: `${(i * 61) % 100}%`,
              animationDelay: `${(i % 14) * 0.035}s`,
              width: `${16 + (i % 4) * 6}px`,
              height: `${16 + (i % 4) * 6}px`,
            }} />
          ))}
        </div>
      )}
      <div className="welcome-inner">
        <div className="rise rise-1"><Bulbs count={16} /></div>
        <p className="welcome-kicker rise rise-2"><i />BENVENUTO IN<i /></p>
        <div className="logo-hero rise rise-3">
          <LogoCoin size={96} className="logo-hero-coin" />
          <h1 className="logo-text logo-hero-title">DRUMS LUCK</h1>
          <p className="logo-sub">CASINÒ · COINS VIRTUALI</p>
        </div>
        <div className="rise rise-3"><Bulbs count={16} /></div>
        <p className="welcome-games rise rise-4">
          {WELCOME_GAMES.map((g, i) => (
            <span key={g}>{i > 0 && <em className={i % 2 ? 'sep-cool' : 'sep-hot'}>·</em>}{g}</span>
          ))}
        </p>
        <div className="welcome-chips rise rise-4">
          <span className="glass-chip glass-chip-gold">★ JACKPOT {fmt(state.jackpot)}</span>
          <span className="glass-chip">🪙 {fmt(state.balance)} · VIP {vipName} liv. {vipLevel}</span>
          {bonusReady && <span className="glass-chip glass-chip-bonus">🎁 Ruota bonus pronta</span>}
        </div>
        <button type="button" className="btn-enter rise rise-5" onClick={enter}>
          ▶ ENTRA NEL CASINÒ
        </button>
        <p className="welcome-foot rise rise-5">Otto tavoli, un solo saldo</p>
      </div>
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
  const [error, setError] = useState<UiError | null>(null);
  const [note, setNote] = useState('');

  const submit = async () => {
    if (!supabase || busy) return;
    const cleanEmail = email.trim();
    const cleanName = name.trim().slice(0, 20);
    if (tab === 'up' && cleanName.length < 2) {
      setError({ msg: 'Scegli un nome giocatore di almeno 2 caratteri.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError({ msg: 'Email non valida: controlla di averla scritta bene, senza spazi.' });
      return;
    }
    if (password.length < 6) {
      setError({ msg: 'Password troppo corta: usa almeno 6 caratteri.' });
      return;
    }
    setBusy(true);
    setError(null);
    setNote('');
    try {
      if (tab === 'up') {
        const res = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { username: cleanName } },
        });
        if (res.error) {
          const ui = authErrorIt(res.error);
          setError(ui);
          if (ui.alreadyRegistered) setTab('in');
        } else if (res.data.user && res.data.user.identities?.length === 0) {
          // Supabase non rivela se l'email esiste: identities vuote = già registrato.
          setError({ msg: 'Questo account è già registrato: ti ho spostato su ACCEDI, entra con la stessa password.' });
          setTab('in');
          setPassword('');
        } else if (!res.data.session) {
          onSaveName(cleanName);
          setNote('Account creato, ma Supabase richiede la conferma email: apri il link che ti ha inviato (controlla Spam), poi tocca ACCEDI qui sotto. Se non arriva nulla, disattiva "Confirm email" in Supabase → Authentication → Providers → Email e registrati di nuovo.');
          setTab('in');
          setPassword('');
        } else {
          onSuccess(cleanName);
        }
      } else {
        const res = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (res.error) {
          setError(authErrorIt(res.error));
        } else {
          const metaName = res.data.user?.user_metadata?.username;
          onSuccess(typeof metaName === 'string' ? metaName : undefined);
        }
      }
    } catch (e) {
      setError(authErrorIt(e instanceof Error ? { message: e.message } : null));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app auth-screen">
      <WelcomeDecor />
      <div className="welcome-inner welcome-inner-auth">
        <div className="rise rise-1"><Bulbs count={16} /></div>
        <p className="welcome-kicker rise rise-2"><i />BENVENUTO IN<i /></p>
        <div className="logo-hero logo-hero-auth rise rise-3">
          <LogoCoin size={72} className="logo-hero-coin" />
          <h1 className="logo-text logo-hero-title">DRUMS LUCK</h1>
          <p className="logo-sub">CASINÒ · COINS VIRTUALI</p>
        </div>
        <div className="rise rise-3"><Bulbs count={16} /></div>

        <div className="auth-card rise rise-4">
          <p className="auth-status">
            <span className={`status-dot ${supabaseConfigured ? 'status-ok' : 'status-off'}`} />
            {supabaseConfigured
              ? 'Online: collegato'
              : supabaseMisconfigured
                ? 'Online: configurazione da correggere'
                : 'Online: non configurato'}
          </p>
          {supabaseMisconfigured && supabaseConfigProblem && (
            <p className="auth-error" role="alert">{supabaseConfigProblem}</p>
          )}
          {supabaseConfigured ? (
            <>
              <div className="auth-tabs" role="tablist" aria-label="Accedi o registrati">
                <button type="button" role="tab" aria-selected={tab === 'in'}
                  className={`auth-tab auth-tab-in ${tab === 'in' ? 'auth-tab-on' : ''}`}
                  onClick={() => { setTab('in'); setError(null); }}>
                  ACCEDI
                </button>
                <button type="button" role="tab" aria-selected={tab === 'up'}
                  className={`auth-tab auth-tab-up ${tab === 'up' ? 'auth-tab-on' : ''}`}
                  onClick={() => { setTab('up'); setError(null); }}>
                  REGISTRATI
                </button>
              </div>

              {tab === 'up' && (
                <label className="field">
                  <span>Nome giocatore</span>
                  <input value={name} maxLength={20} autoComplete="username"
                    onChange={(e) => setName(e.target.value)} placeholder="Es. Mattia" />
                </label>
              )}
              <label className="field">
                <span>Email</span>
                <input type="email" autoComplete="email" inputMode="email" value={email}
                  onChange={(e) => setEmail(e.target.value)} placeholder="nome@esempio.it" />
              </label>
              <label className="field">
                <span>Password</span>
                <input type="password"
                  autoComplete={tab === 'up' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') void submit(); }}
                  placeholder="almeno 6 caratteri" />
              </label>

              {error && (
                <div className="auth-error" role="alert">
                  <p>{error.msg}</p>
                  {error.tech && <p className="auth-tech">Dettaglio tecnico: {error.tech}</p>}
                </div>
              )}
              {note && <p className="auth-note">{note}</p>}

              <button type="button" className="btn btn-main btn-block" disabled={busy}
                onClick={() => void submit()}>
                {busy ? 'UN ATTIMO…' : tab === 'up' ? 'CREA ACCOUNT E GIOCA' : 'ACCEDI E GIOCA'}
              </button>
              <p className="auth-note center">oppure</p>
            </>
          ) : (
            <p className="auth-note">
              {supabaseMisconfigured
                ? 'Correggi la configurazione qui sopra per attivare gli account. Intanto puoi giocare come ospite, con i progressi salvati su questo dispositivo.'
                : 'L’account online non è ancora attivo su questa versione: per ora puoi giocare come ospite, con i progressi salvati su questo dispositivo.'}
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

function Celebration({ amount, onClose }: { amount: number; onClose: () => void }) {
  const tier = amount >= 20000 ? 5 : amount >= 8000 ? 4 : amount >= 3000 ? 3
    : amount >= 1000 ? 2 : amount >= 300 ? 1 : 0;
  const label = ['VINCITA', 'BELLA VINCITA', 'SUPER WIN', 'BIG WIN', 'MEGA WIN', 'EPIC WIN'][tier];
  const icon = ['⭐', '⭐', '🏆', '💎', '👑', '👑'][tier];
  const particles = [22, 40, 66, 96, 134, 182][tier];
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const dur = 700 + tier * 350;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / dur);
      setShown(Math.round(amount * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [amount, tier]);

  return (
    <div className={`celebration tier-${tier}`} role="status" onClick={tier >= 2 ? onClose : undefined}>
      {tier >= 1 && <div className="celebration-rays" aria-hidden="true" />}
      {tier >= 3 && <div className="celebration-flash" aria-hidden="true" />}
      {Array.from({ length: particles }, (_, i) => (
        <span key={i} className={`fall-particle fp-${i % 6}`} aria-hidden="true"
          style={{
            left: `${(i * 97) % 100}%`,
            animationDelay: `${(i % 16) * 0.08}s`,
            width: `${10 + (i % 4) * 6}px`,
            height: `${10 + (i % 4) * 6}px`,
          }} />
      ))}
      {Array.from({ length: [0, 0, 2, 4, 7, 11][tier] }, (_, i) => (
        <span key={`fw${i}`} className="firework" aria-hidden="true"
          style={{ left: `${12 + ((i * 29) % 76)}%`, top: `${14 + ((i * 17) % 34)}%`, animationDelay: `${i * 0.28}s` }} />
      ))}
      <div className="celebration-card">
        <span className="celebration-icon" aria-hidden="true">{icon}</span>
        <strong className="logo-text celebration-label">{label}</strong>
        <span className="celebration-amount">+{fmt(shown)}</span>
        <span className="celebration-sub">COINS</span>
        {tier >= 2 && <span className="celebration-tap">Tocca per chiudere</span>}
      </div>
    </div>
  );
}

/* ================= HOME ================= */

function Home(props: GameProps & {
  username: string; user: User | null; xpPct: number; go: (v: View) => void;
}) {
  const { state, apply, username, user, xpPct, go } = props;
  const vip = vipFor(state.xp);
  const bonusReady = state.lastDailyWheel !== todayKey();
  const missionsReady = MISSIONS.some(
    (m) => !state.claimedMissions.includes(m.id) && m.progress(state) >= m.target,
  );
  const miniSyms = ['wild', 'seven', 'crown', 'gem', 'star', 'bell', 'cherry', 'scatter'];
  const [miniTick, setMiniTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setMiniTick((t) => t + 1), 1400);
    return () => window.clearInterval(id);
  }, []);

  const tilt = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
  };
  const untilt = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.style.transform = '';
  };

  const badgeFor = (g: (typeof GAMES)[number]) => {
    if (g.key === 'slot') return `JACKPOT ${fmt(state.jackpot)}`;
    if (g.key === 'coin' && state.coinPot > 0) return `IN GIOCO ${fmt(state.coinPot)}`;
    return g.badge;
  };

  const card = (g: (typeof GAMES)[number], wide = false) => (
    <button key={g.key} type="button"
      className={`game-card card-${g.key} ${wide ? 'game-card-wide' : ''}`}
      style={{ animationDelay: `${120 + GAMES.indexOf(g) * 80}ms` }}
      onPointerMove={tilt} onPointerLeave={untilt}
      onClick={() => { go(g.key); sfx.nav(GAMES.indexOf(g)); }}>
      <span className="game-card-main">
        <span className="game-card-head">
          <span className="game-card-title">{g.title}<em style={{ color: g.color }}>{g.accent}</em></span>
          {!wide && <span className="game-card-art"><GameArt game={g.key} /></span>}
        </span>
        <span className="game-card-desc">{g.desc}</span>
        <span className="game-card-foot">
          <span className="game-card-badge">{badgeFor(g)}</span>
          {!wide && <span className="game-card-play">▶ GIOCA</span>}
        </span>
      </span>
      {g.key === 'slot' && (
        <span className="slot-mini-col">
          <span className="slot-mini-reels" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className="slot-mini-cell">
                <SlotSymbol id={miniSyms[(miniTick + i * 3) % miniSyms.length]} />
              </span>
            ))}
          </span>
          <span className="game-card-play game-card-play-gold">▶ GIOCA</span>
        </span>
      )}
      {g.key === 'coin' && (
        <span className="coin-mini-col">
          <span className="coin-mini-coins" aria-hidden="true">
            <CoinFace side="T" />
            <CoinFace side="C" />
          </span>
          <span className="game-card-play game-card-play-gold">▶ GIOCA</span>
        </span>
      )}
    </button>
  );

  const byKey = (k: GameKey) => GAMES.find((g) => g.key === k)!;

  return (
    <section className="home">
      <header className="home-header">
        <button type="button" className="level-circle" onClick={() => { go('profilo'); sfx.tap(); }}
          aria-label={`Profilo, livello ${vip.level}`}>{vip.level}</button>
        <div className="home-vip">
          <strong>VIP {vip.name}</strong>
          <span className="muted small">{username}{user ? ' · online' : ' · ospite'}</span>
          <div className="xp-track" aria-hidden><div className="xp-fill" style={{ width: `${xpPct}%` }} /></div>
          <span className="xp-text">{fmt(state.xp)} XP{vip.next ? ` / ${fmt(vip.next)}` : ' · MAX'}</span>
        </div>
        <button type="button" className="balance-pill" onClick={() => { go('soldi'); sfx.tap(); }}>
          <Icon name="coin" size={16} /> {fmt(state.balance)}
        </button>
        <div className="toggles">
          <button type="button" className={`toggle-btn ${state.sound ? 'toggle-on' : ''}`}
            aria-label={state.sound ? 'Disattiva suoni' : 'Attiva suoni'} aria-pressed={state.sound}
            onClick={() => apply((d) => { d.sound = !d.sound; })}>
            <Icon name="bell" size={18} />
          </button>
          <button type="button" className={`toggle-btn toggle-cool ${state.vibration ? 'toggle-on' : ''}`}
            aria-label={state.vibration ? 'Disattiva vibrazione' : 'Attiva vibrazione'} aria-pressed={state.vibration}
            onClick={() => { apply((d) => { d.vibration = !d.vibration; }); props.buzz(40); }}>
            <Icon name="flame" size={18} />
          </button>
        </div>
      </header>

      <div className="home-logo-row">
        <span className="logo-compact">
          <LogoCoin size={42} />
          <span className="logo-text logo-compact-title">DRUMS LUCK</span>
        </span>
        <button type="button" className="jackpot-box" onClick={() => { go('slot'); sfx.nav(0); }}>
          <span>JACKPOT PROGRESSIVO</span>
          <strong>{fmt(state.jackpot)}</strong>
        </button>
      </div>

      {bonusReady && (
        <button type="button" className="bonus-banner" onClick={() => { go('soldi'); sfx.tap(); }}>
          🎁 Ruota bonus giornaliera pronta: girala gratis!
        </button>
      )}

      <h2 className="section-title">🎲 SCEGLI IL GIOCO 🎲</h2>

      <div className="game-grid">
        <div className="game-row game-row-slot">{card(byKey('slot'), true)}</div>
        <div className="game-row">{card(byKey('blackjack'))}{card(byKey('roulette'))}</div>
        <div className="game-row">{card(byKey('bingo'))}{card(byKey('sicbo'))}</div>
        <div className="game-row">{card(byKey('keno'))}{card(byKey('plinko'))}</div>
        <div className="game-row game-row-coin">{card(byKey('coin'), true)}</div>
      </div>

      <div className="shortcut-row">
        {([
          { v: 'soldi', emoji: '💰', label: 'Soldi', ping: bonusReady },
          { v: 'missioni', emoji: '🎯', label: 'Missioni', ping: missionsReady },
          { v: 'statistiche', emoji: '📊', label: 'Stats', ping: false },
          { v: 'premi', emoji: '🏆', label: 'Premi', ping: false },
        ] as const).map((s) => (
          <button key={s.v} type="button" className="shortcut" onClick={() => { go(s.v); sfx.tap(); }}>
            <span className="shortcut-emoji" aria-hidden="true">{s.emoji}</span>
            <span>{s.label}</span>
            {s.ping && <span className="shortcut-ping" aria-label="Novità" />}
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
const WHEEL_COLORS = ['#ff2e9a', '#7c3aed', '#22d3ee', '#ff9a1f', '#ffd23f', '#a855f7', '#ef4444', '#38bdf8'];
const WHEEL_SLICE = 360 / WHEEL_PRIZES.length;
/** Centro spicchio i: gradi in senso orario dalla verticale (freccia in alto). */
const wheelSliceCenter = (i: number) => i * WHEEL_SLICE + WHEEL_SLICE / 2;
/**
 * Rotazione finale: 6 giri pieni + delta positivo tale che
 * (centro spicchio vincente + rotazione finale) mod 360 === 0,
 * cioè centro spicchio esattamente sotto la freccia in alto.
 */
const wheelTargetDeg = (current: number, idx: number) => {
  const targetMod = ((360 - wheelSliceCenter(idx)) % 360 + 360) % 360;
  const currentMod = ((current % 360) + 360) % 360;
  const delta = ((targetMod - currentMod) % 360 + 360) % 360;
  return current + 360 * 6 + delta;
};
const wheelPolar = (r: number, degFromTop: number) => {
  const rad = (degFromTop * Math.PI) / 180;
  return [200 + r * Math.sin(rad), 200 - r * Math.cos(rad)] as const;
};
const wheelWedge = (i: number) => {
  const [x1, y1] = wheelPolar(172, i * WHEEL_SLICE);
  const [x2, y2] = wheelPolar(172, (i + 1) * WHEEL_SLICE);
  return `M200 200 L${x1.toFixed(2)} ${y1.toFixed(2)} A172 172 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
};

function Soldi(props: GameProps) {
  const { state, apply } = props;
  const [tab, setTab] = useState<'ricariche' | 'ruota' | 'cassaforte'>('ricariche');
  const today = todayKey();
  const usedToday = state.rechargeDate === today ? state.rechargesUsed : 0;
  const wheelDone = state.lastDailyWheel === today;
  const [wheelDeg, setWheelDeg] = useState(-WHEEL_SLICE / 2);
  const [wheelWinIdx, setWheelWinIdx] = useState(-1);
  const [wheelMsg, setWheelMsg] = useState('');
  const [spinningWheel, setSpinningWheel] = useState(false);
  type VaultPhase = 'locked' | 'unlocking' | 'opening' | 'open' | 'closing' | 'locking';
  const [vaultPhase, setVaultPhase] = useState<VaultPhase>('locked');
  const [vaultLights, setVaultLights] = useState(0); // spie verdi accese 0-3
  const [vaultBoltsIn, setVaultBoltsIn] = useState(false); // chiavistelli ritratti
  const [vaultWheelDeg, setVaultWheelDeg] = useState(0);
  const [vaultAmount, setVaultAmount] = useState(500);
  const [vaultBurst, setVaultBurst] = useState(0);
  const vaultRun = useRef(0);
  const vaultOpen = vaultPhase === 'open';
  const vaultBusy = vaultPhase !== 'locked' && vaultPhase !== 'open';
  const vaultDoorOpen = vaultPhase === 'opening' || vaultPhase === 'open';

  // Se si lascia Soldi a metà animazione, la sequenza si ferma lì:
  // rientrando il caveau riparte chiuso (stato locale, come prima).
  useEffect(() => () => { vaultRun.current += 1; }, []);
  const broke = state.balance + state.vault + state.coinPot < 100;
  const rescueDone = state.lastRescue === today;

  const recharge = (amount: number, label: string) => {
    if (usedToday >= 3) { sfx.error(); props.toast('Ricariche di oggi esaurite: riprova domani.'); return; }
    apply((d) => {
      if (d.rechargeDate !== today) { d.rechargeDate = today; d.rechargesUsed = 0; }
      d.rechargesUsed += 1;
      d.balance += amount;
      d.history.unshift({ game: 'Soldi', text: `Ricarica ${label} +${fmt(amount)}`, delta: amount, at: Date.now() });
      d.history = d.history.slice(0, 40);
    });
    sfx.chaChing();
    props.celebrate(amount);
    props.toast(`Ricarica ${label}: +${fmt(amount)} coins!`);
  };

  const spinWheel = async () => {
    if (wheelDone || spinningWheel) return;
    setSpinningWheel(true);
    const idx = Math.floor(Math.random() * WHEEL_PRIZES.length);
    const prize = WHEEL_PRIZES[idx];
    setWheelWinIdx(-1);
    setWheelDeg((deg) => wheelTargetDeg(deg, idx));
    sfx.wheelSpin(4200);
    await sleep(4200);
    apply((d) => {
      d.lastDailyWheel = today;
      d.balance += prize;
      d.history.unshift({ game: 'Soldi', text: `Ruota bonus +${fmt(prize)}`, delta: prize, at: Date.now() });
      d.history = d.history.slice(0, 40);
    });
    setWheelWinIdx(idx);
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
    sfx.chaChing();
    props.toast('Bonus anti-bancarotta: +1.000 coins. Riparti!');
  };

  /*
   * Caveau a fasi, solo tocco sulla porta (busy blocca altri tocchi):
   *  APERTURA ~2,4s — unlocking: maniglione +720° con ticchettio (0-1,0s),
   *    spie rosse→verdi una a una (0,35/0,60/0,85s), 8 chiavistelli si
   *    ritraggono sfalsati (da 1,0s, CSS transition-delay 60ms/indice);
   *    opening (da ~1,55s): sfiato, porta rotateY(-112°) con cigolio,
   *    rimbalzo finale, fascio dorato, scintille, shake card; open: chime.
   *  CHIUSURA ~2,0s — closing: porta sbatte con cigolio inverso + tonfo
   *    (~0,85s); locking: maniglione −720°, chiavistelli fuori sfalsati,
   *    spie verdi→rosse una a una, scatto finale di blocco.
   */
  const toggleVault = async () => {
    if (vaultBusy) return;
    const run = ++vaultRun.current;
    const alive = () => vaultRun.current === run;
    if (vaultPhase === 'locked') {
      setVaultPhase('unlocking');
      setVaultLights(0);
      setVaultWheelDeg((d) => d + 720);
      sfx.vaultDial();
      props.buzz([25, 45, 25, 45, 25]);
      await sleep(350); if (!alive()) return;
      for (let i = 1; i <= 3; i++) {
        setVaultLights(i);
        sfx.vaultLight();
        props.buzz(18);
        await sleep(220); if (!alive()) return;
      }
      // Chiavistelli: ritrazione CSS sfalsata (delay per indice in VaultArt),
      // clack sincronizzato uno a uno.
      setVaultBoltsIn(true);
      for (let i = 0; i < 8; i++) {
        sfx.vaultBolt(i);
        if (i % 2 === 0) props.buzz(14);
        await sleep(60); if (!alive()) return;
      }
      await sleep(60); if (!alive()) return;
      sfx.vaultHiss();
      setVaultPhase('opening');
      sfx.vaultCreak(true);
      props.buzz([50, 60, 40]);
      await sleep(850); if (!alive()) return;
      setVaultPhase('open');
      sfx.vaultOpenChime();
      props.buzz([30, 45, 90]);
    } else if (vaultPhase === 'open') {
      setVaultPhase('closing');
      sfx.vaultCreak(false);
      props.buzz([45, 55, 35]);
      await sleep(850); if (!alive()) return;
      sfx.vaultSlam();
      props.buzz([90, 40, 60]);
      setVaultPhase('locking');
      setVaultWheelDeg((d) => d - 720);
      sfx.vaultDial();
      await sleep(180); if (!alive()) return;
      setVaultBoltsIn(false);
      for (let i = 0; i < 8; i++) {
        sfx.vaultBolt(7 - i);
        if (i % 2 === 0) props.buzz(14);
        await sleep(60); if (!alive()) return;
      }
      for (let i = 2; i >= 0; i--) {
        setVaultLights(i);
        sfx.vaultLight();
        props.buzz(18);
        await sleep(170); if (!alive()) return;
      }
      sfx.vaultLock();
      props.buzz([70, 40, 100]);
      setVaultPhase('locked');
    }
  };

  const vaultMsg = vaultPhase === 'unlocking'
    ? 'Combinazione in corso: maniglione, spie e chiavistelli…'
    : vaultPhase === 'opening'
      ? 'Sfiato… la porta corazzata si sta aprendo!'
      : vaultPhase === 'closing'
        ? 'La porta si sta richiudendo…'
        : vaultPhase === 'locking'
          ? 'Chiavistelli fuori: blocco in corso…'
          : vaultOpen
            ? 'Caveau aperto: deposita o preleva, tocca la porta per bloccare.'
            : null;

  const moveVault = (dir: 'in' | 'out') => {
    if (!vaultOpen || vaultBusy) return;
    const amount = dir === 'in'
      ? Math.min(vaultAmount, state.balance)
      : Math.min(vaultAmount, state.vault);
    if (amount <= 0) {
      sfx.error();
      props.toast(dir === 'in' ? 'Saldo insufficiente.' : 'Cassaforte vuota.');
      return;
    }
    apply((d) => {
      if (dir === 'in') { d.balance -= amount; d.vault += amount; }
      else { d.vault -= amount; d.balance += amount; }
    });
    setVaultBurst((n) => n + 1);
    sfx.coins(12);
    props.toast(dir === 'in' ? `Depositati ${fmt(amount)} nel caveau.` : `Prelevati ${fmt(amount)} dal caveau.`);
    props.buzz([25, 35, 45]);
  };

  return (
    <section className="game soldi">
      <h2 className="page-title logo-text">SOLDI</h2>
      <div className="money-cards">
        <div className="money-card money-card-gold">
          <span>💰 SALDO</span>
          <strong>{fmt(state.balance)}</strong>
        </div>
        <button type="button" className="money-card money-card-cool" onClick={() => { setTab('cassaforte'); sfx.tap(); }}>
          <span>🔐 CASSAFORTE</span>
          <strong>{fmt(state.vault)}</strong>
        </button>
      </div>
      <div className="seg-row" role="tablist" aria-label="Sezioni soldi">
        {([
          { t: 'ricariche', label: 'Ricariche', badge: usedToday < 3 },
          { t: 'ruota', label: 'Ruota bonus', badge: !wheelDone },
          { t: 'cassaforte', label: 'Cassaforte', badge: false },
        ] as const).map((item) => (
          <button key={item.t} type="button" role="tab" aria-selected={tab === item.t}
            className={`seg ${tab === item.t ? 'seg-on' : ''}`}
            onClick={() => { setTab(item.t); sfx.tap(); }}>
            {item.label}
            {item.badge && <span className="seg-badge" aria-label="Disponibile" />}
          </button>
        ))}
      </div>

      {tab === 'ricariche' && (
        <div className="panel">
          <div className="recharge-head">
            <p>Ricariche gratuite di oggi</p>
            <span className="recharge-dots" aria-label={`${usedToday} di 3 usate`}>
              {[0, 1, 2].map((i) => <i key={i} className={i < usedToday ? 'dot-used' : 'dot-ready'} />)}
            </span>
          </div>
          <p className="muted small">Dopo la terza si disabilitano fino a domani.</p>
          <div className="recharge-grid">
            {RECHARGES.map((r) => (
              <button key={r.id} type="button" className={`recharge-card recharge-${r.id}`}
                disabled={usedToday >= 3} onClick={() => recharge(r.amount, r.label)}>
                <Icon name="coins" size={26} />
                <span className="recharge-name">{r.label}</span>
                <strong>+{fmt(r.amount)}</strong>
                <span className="recharge-use">{usedToday >= 3 ? 'Esaurite' : `Usa ${3 - usedToday}`}</span>
              </button>
            ))}
          </div>
          {broke && (
            <button type="button" className="btn btn-rescue btn-block" disabled={rescueDone} onClick={rescue}>
              <Icon name="gift" size={18} /> {rescueDone ? 'Bonus anti-bancarotta già usato oggi' : 'Bonus anti-bancarotta +1.000'}
            </button>
          )}
        </div>
      )}

      {tab === 'ruota' && (
        <div className="panel center">
          <div className="bonus-wheel-wrap">
            <div className="bonus-wheel" style={{ transform: `rotate(${wheelDeg}deg)` }}>
              <svg className="bonus-wheel-svg" viewBox="0 0 400 400" role="img" aria-label="Ruota bonus">
                <defs>
                  <radialGradient id="bw-rim" cx="38%" cy="32%" r="80%">
                    <stop offset="0%" stopColor="#fff3c4" />
                    <stop offset="55%" stopColor="#ffd23f" />
                    <stop offset="100%" stopColor="#b45309" />
                  </radialGradient>
                  <radialGradient id="bw-shade" cx="50%" cy="42%" r="65%">
                    <stop offset="62%" stopColor="#ffffff" stopOpacity="0.14" />
                    <stop offset="88%" stopColor="#000000" stopOpacity="0" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
                  </radialGradient>
                </defs>
                <circle cx="200" cy="200" r="197" fill="url(#bw-rim)" />
                <circle cx="200" cy="200" r="188" fill="#1a0f33" />
                {WHEEL_PRIZES.map((p, i) => (
                  <path key={p} d={wheelWedge(i)} fill={WHEEL_COLORS[i]}
                    className={i === wheelWinIdx ? 'bonus-slice bonus-slice-win' : 'bonus-slice'} />
                ))}
                <circle cx="200" cy="200" r="172" fill="url(#bw-shade)" pointerEvents="none" />
                {Array.from({ length: 24 }, (_, k) => {
                  const [x, y] = wheelPolar(181, k * 15);
                  return <circle key={k} cx={x} cy={y} r={k % 3 === 0 ? 5 : 3.6}
                    className="bonus-peg" />;
                })}
                {WHEEL_PRIZES.map((p, i) => {
                  const a = wheelSliceCenter(i);
                  const [x, y] = wheelPolar(121, a);
                  // Testo lungo il raggio, mai capovolto: metà sinistra ribaltata
                  // (legge verso il centro), rotazione sempre tra -90 e +90 gradi.
                  const rot = a > 180 ? a - 270 : a - 90;
                  return (
                    <text key={p} x={x} y={y} textAnchor="middle" dominantBaseline="central"
                      className="bonus-seg" fontSize={p >= 1000 ? 27 : 31}
                      transform={`rotate(${rot} ${x.toFixed(2)} ${y.toFixed(2)})`}>
                      {fmt(p)}
                    </text>
                  );
                })}
              </svg>
            </div>
            <div className="wheel-center"><LogoCoin size={54} /></div>
            <div className={`wheel-pointer${wheelWinIdx >= 0 ? ' wheel-pointer-win' : ''}`} aria-hidden />
          </div>
          <p className="game-msg">{wheelMsg || (wheelDone ? 'Ruota già girata oggi: torna domani!' : 'Un giro gratis al giorno!')}</p>
          <button type="button" className="btn btn-main" disabled={wheelDone || spinningWheel}
            onClick={() => void spinWheel()}>
            {spinningWheel ? 'GIRA…' : 'GIRA LA RUOTA'}
          </button>
        </div>
      )}

      {tab === 'cassaforte' && (
        <div className={`panel center vault-panel vault-phase-${vaultPhase}`}>
          <div className="vault-head">
            <strong><Icon name="vault" size={20} /> Caveau</strong>
            <span className={`vault-pill ${vaultDoorOpen ? 'vault-pill-open' : 'vault-pill-locked'}`}>
              <Icon name={vaultDoorOpen ? 'unlock' : 'lock'} size={15} />
              {vaultPhase === 'locked' ? 'Bloccato'
                : vaultPhase === 'open' ? 'Aperto'
                : vaultPhase === 'closing' || vaultPhase === 'locking' ? 'Blocco…' : 'Apertura…'}
            </span>
          </div>
          <button type="button"
            className={`vault ${vaultDoorOpen ? 'vault-open' : ''} ${vaultBusy ? 'vault-busy' : ''} vault-phase-${vaultPhase}`}
            onClick={() => void toggleVault()}
            aria-pressed={vaultOpen}
            aria-label={vaultOpen ? 'Chiudi e blocca il caveau' : 'Apri il caveau'}>
            <span className="vault-beam" aria-hidden="true" />
            <span className="vault-inside">
              <span className="vault-rays" aria-hidden="true" />
              <span className="vault-inside-content">
                <span className="vault-label">NEL CAVEAU</span>
                <strong className="vault-amount"
                  style={{ fontSize: `clamp(19px, ${fmt(state.vault).length <= 5 ? 10.5 : fmt(state.vault).length <= 7 ? 8.6 : fmt(state.vault).length <= 9 ? 7 : 5.8}cqw, 40px)` }}>
                  {fmt(state.vault)}
                </strong>
                <span className="vault-label">COINS AL SICURO</span>
                <span className="vault-treasure" aria-hidden="true">
                  <i className="coin-stack stack-a" />
                  <i className="ingot ingot-a" />
                  <LogoCoin size={32} />
                  <i className="ingot ingot-b" />
                  <i className="coin-stack stack-b" />
                </span>
              </span>
              {vaultBurst > 0 && (
                <span key={vaultBurst} className="vault-burst" aria-hidden="true">
                  {Array.from({ length: 16 }, (_, i) => (
                    <i key={i} style={{ '--a': `${i * 22.5}deg` } as CSSProperties} />
                  ))}
                </span>
              )}
            </span>
            <VaultArt
              open={vaultDoorOpen}
              busy={vaultBusy}
              phase={vaultPhase}
              lights={vaultLights}
              boltsIn={vaultBoltsIn}
              wheelDeg={vaultWheelDeg}
            />
            {vaultPhase === 'open' && (
              <span className="vault-sparks" aria-hidden="true">
                {Array.from({ length: 18 }, (_, i) => (
                  <i key={i} style={{
                    '--a': `${i * 20}deg`,
                    animationDelay: `${(i % 6) * 0.07}s`,
                  } as CSSProperties} />
                ))}
              </span>
            )}
          </button>
          <p className="game-msg vault-msg" role="status">
            {vaultMsg ?? <><Icon name="lock" size={15} /> Caveau bloccato: tocca la porta per aprirlo.</>}
          </p>
          <div className="chip-row vault-chips" role="group" aria-label="Importo da spostare">
            {[100, 500, 1000, 5000].map((a) => (
              <button key={a} type="button"
                className={`chip chip-${a} ${vaultAmount === a ? 'chip-on' : ''}`}
                aria-pressed={vaultAmount === a}
                onClick={() => { setVaultAmount(a); sfx.chip(); }}>
                <span>{fmt(a)}</span>
              </button>
            ))}
          </div>
          <div className="action-row vault-actions">
            <button type="button" className="btn btn-deposit" disabled={!vaultOpen || vaultBusy}
              onClick={() => moveVault('in')}>DEPOSITA</button>
            <button type="button" className="btn btn-withdraw" disabled={!vaultOpen || vaultBusy}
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
  const readyCount = MISSIONS.filter(
    (m) => !state.claimedMissions.includes(m.id) && m.progress(state) >= m.target,
  ).length;
  const missionIcon = (id: string) =>
    id.startsWith('slot') ? '🎰' : id.startsWith('bj') ? '🃏' : id.startsWith('roulette') ? '🎡'
    : id.startsWith('bingo') ? '🎱' : id.startsWith('sicbo') ? '🎲' : id.startsWith('keno') ? '🔢'
    : id.startsWith('plinko') ? '🪙' : id.startsWith('coin') ? '👑' : id.startsWith('streak') ? '🔥'
    : id.startsWith('rich') ? '💰' : '🎯';

  const claim = (id: string, reward: number, title: string) => {
    apply((d) => {
      if (d.claimedMissions.includes(id)) return;
      d.claimedMissions.push(id);
      d.balance += reward;
      d.history.unshift({ game: 'Missioni', text: `${title} +${fmt(reward)}`, delta: reward, at: Date.now() });
      d.history = d.history.slice(0, 40);
    });
    sfx.chaChing();
    props.celebrate(reward);
    props.toast(`Missione riscossa: +${fmt(reward)} coins!`);
  };

  return (
    <section className="game">
      <h2 className="page-title logo-text">MISSIONI</h2>
      <p className="page-sub">
        Completa le missioni e riscuoti i premi · {claimedCount}/{MISSIONS.length} riscosse
        {readyCount > 0 && <strong className="ready-note"> · {readyCount} da riscuotere!</strong>}
      </p>
      <div className="mission-list">
        {visible.map((m) => {
          const progress = Math.min(m.progress(state), m.target);
          const done = progress >= m.target;
          const claimed = state.claimedMissions.includes(m.id);
          return (
            <div key={m.id} className={`mission ${claimed ? 'mission-done' : ''} ${done && !claimed ? 'mission-ready' : ''}`}>
              <span className="mission-icon" aria-hidden="true">{missionIcon(m.id)}</span>
              <div className="mission-main">
                <strong>{m.title}</strong>
                <span className="muted small">{fmt(progress)} / {fmt(m.target)} · <em className="mission-reward">premio {fmt(m.reward)}</em></span>
                <div className="xp-track"><div className="xp-fill" style={{ width: `${(progress / m.target) * 100}%` }} /></div>
              </div>
              {claimed
                ? <span className="mission-check"><Icon name="check" size={20} /></span>
                : <button type="button" className={`btn btn-small ${done ? 'btn-claim' : 'btn-ghost'}`} disabled={!done}
                    onClick={() => claim(m.id, m.reward, m.title)}>
                    {done ? 'RISCUOTI' : `${Math.floor((progress / m.target) * 100)}%`}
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

function Statistiche(props: GameProps) {
  const { state, apply } = props;
  const vip = vipFor(state.xp);
  const xpPct = vip.next ? Math.min(100, ((state.xp - vip.need) / (vip.next - vip.need)) * 100) : 100;
  const [tab, setTab] = useState<'slot' | 'blackjack' | 'tavoli' | 'storico'>('slot');
  const [confirmReset, setConfirmReset] = useState(false);
  const keys = Object.keys(GAME_LABELS) as GameKey[];
  const slot = state.stats.slot;
  const bj = state.stats.blackjack;

  return (
    <section className="game">
      <h2 className="page-title logo-text">STATISTICHE</h2>
      <div className="vip-card">
        <span className="level-circle level-circle-lg">{vip.level}</span>
        <div className="vip-card-main">
          <strong>👑 VIP {vip.name} · livello {vip.level}</strong>
          <div className="xp-track" aria-hidden><div className="xp-fill" style={{ width: `${xpPct}%` }} /></div>
          <span className="xp-text">
            {fmt(state.xp)} XP{vip.next ? ` / ${fmt(vip.next)} al prossimo livello` : ' · livello massimo'}
            {' · '}🔥 serie migliore {state.bestStreak}
            {' · '}totale {fmt(state.balance + state.vault + state.coinPot)} coins
          </span>
        </div>
      </div>
      <div className="seg-row" role="tablist" aria-label="Sezioni statistiche">
        {([
          { t: 'slot', label: '🎰 Slot' },
          { t: 'blackjack', label: '🃏 Blackjack' },
          { t: 'tavoli', label: '🎲 Tavoli' },
          { t: 'storico', label: '🕘 Storico' },
        ] as const).map((item) => (
          <button key={item.t} type="button" role="tab" aria-selected={tab === item.t}
            className={`seg ${tab === item.t ? 'seg-on' : ''}`} onClick={() => setTab(item.t)}>
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'slot' && (
        <div className="stat-grid">
          {[
            { e: '🎰', v: slot.played, l: 'Giri' },
            { e: '🏆', v: slot.won, l: 'Vincite' },
            { e: '💎', v: Math.max(0, slot.bestWin), l: 'Miglior vincita' },
            { e: '★', v: state.jackpot, l: 'Jackpot' },
            { e: '🪙', v: slot.wagered, l: 'Puntati' },
            { e: '💰', v: slot.payout, l: 'Incassati' },
            { e: '🎁', v: state.freeSpins, l: 'Giri gratis' },
            { e: '🔥', v: state.currentStreak, l: 'Serie attuale' },
          ].map((c) => (
            <div key={c.l} className="stat-cell">
              <span aria-hidden="true">{c.e}</span>
              <strong>{fmt(c.v)}</strong>
              <em>{c.l}</em>
            </div>
          ))}
        </div>
      )}

      {tab === 'blackjack' && (
        <div className="bj-stats">
          {[
            { v: bj.played, l: 'Mani giocate' },
            { v: bj.won, l: 'Mani vinte' },
            { v: Math.max(0, bj.bestWin), l: 'Miglior vincita' },
            { v: bj.wagered, l: 'Puntati' },
            { v: bj.payout, l: 'Incassati' },
            { v: bj.played ? Math.round((bj.won / bj.played) * 100) : 0, l: '% vittorie' },
          ].map((c) => (
            <div key={c.l} className="bj-stat-cell">
              <strong>{fmt(c.v)}{c.l === '% vittorie' ? '%' : ''}</strong>
              <em>{c.l}</em>
            </div>
          ))}
        </div>
      )}

      {tab === 'tavoli' && (
        <div className="table-stats">
          {keys.filter((k) => k !== 'slot' && k !== 'blackjack').map((k) => {
            const g = GAMES.find((x) => x.key === k)!;
            const st = state.stats[k];
            return (
              <div key={k} className="table-stat-row" style={{ borderColor: g.color }}>
                <strong>{g.title}{g.accent}</strong>
                <span><em>Partite</em>{fmt(st.played)}</span>
                <span><em>Vinte</em>{fmt(st.won)}</span>
                <span><em>Puntati</em>{fmt(st.wagered)}</span>
                <span><em>Migliore</em>{fmt(Math.max(0, st.bestWin))}</span>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'storico' && (
        <div className="panel history-panel">
          {state.history.length === 0
            ? <p className="muted">Ancora nessuna giocata.</p>
            : (
              <ul className="history-list">
                {state.history.slice(0, 7).map((h, i) => (
                  <li key={i}>
                    <span><strong>{h.game}</strong> · {h.text}</span>
                    <span className={h.delta >= 0 ? 'delta-pos' : 'delta-neg'}>
                      {h.delta >= 0 ? '+' : ''}{fmt(h.delta)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          {confirmReset ? (
            <div className="action-row">
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>ANNULLA</button>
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
            <button type="button" className="btn btn-danger-ghost btn-block" onClick={() => setConfirmReset(true)}>
              Azzera progressi
            </button>
          )}
        </div>
      )}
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

const THEMES = [
  { id: 'neon', name: 'Neon', need: 1, dots: ['#0b0618', '#ffd23f', '#ff2e9a', '#22d3ee'] },
  { id: 'oro', name: 'Oro Reale', need: 3, dots: ['#171003', '#ffe27a', '#ffb020', '#fff3c4'] },
  { id: 'ghiaccio', name: 'Ghiaccio', need: 5, dots: ['#03101f', '#a5f3fc', '#818cf8', '#67e8f9'] },
  { id: 'inferno', name: 'Inferno', need: 7, dots: ['#170303', '#ffb020', '#ff2e2e', '#ffd23f'] },
] as const;

const PAY_LINES = [
  { name: 'Riga alta', rows: [0, 0, 0, 0, 0] },
  { name: 'Riga centrale', rows: [1, 1, 1, 1, 1] },
  { name: 'Riga bassa', rows: [2, 2, 2, 2, 2] },
  { name: 'V', rows: [0, 1, 2, 1, 0] },
  { name: 'V rovesciata', rows: [2, 1, 0, 1, 2] },
];

function Premi(props: GameProps & { vipLevel: number }) {
  const { state, apply, vipLevel } = props;
  const [tab, setTab] = useState<'pagamenti' | 'linee' | 'temi'>('pagamenti');

  return (
    <section className="game">
      <h2 className="page-title logo-text">PREMI</h2>
      <p className="page-sub">★ Jackpot slot {fmt(state.jackpot)} coins · pagamenti su puntata per linea</p>
      <div className="seg-row" role="tablist" aria-label="Sezioni premi">
        {([
          { t: 'pagamenti', label: '💰 Pagamenti' },
          { t: 'linee', label: '〰️ Linee' },
          { t: 'temi', label: '🎨 Temi' },
        ] as const).map((item) => (
          <button key={item.t} type="button" role="tab" aria-selected={tab === item.t}
            className={`seg ${tab === item.t ? 'seg-on' : ''}`} onClick={() => setTab(item.t)}>
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'pagamenti' && (
        <div className="panel pay-panel">
          <div className="pay-head"><span>Simbolo</span><span>×3</span><span>×4</span><span>×5</span></div>
          {SLOT_PAY.map((s) => (
            <div key={s.id} className="pay-row">
              <span className="pay-sym"><i className="pay-sym-box"><SlotSymbol id={s.id} /></i>{s.name}</span>
              <strong>×{fmt(s.pay[0])}</strong>
              <strong>×{fmt(s.pay[1])}</strong>
              <strong>×{fmt(s.pay[2])}</strong>
            </div>
          ))}
          <div className="pay-row">
            <span className="pay-sym"><i className="pay-sym-box"><SlotSymbol id="scatter" /></i>Scatter</span>
            <span className="pay-note">3+ ovunque: giri gratis ×2</span>
          </div>
          <p className="muted small">
            Il Wild sostituisce ogni simbolo. Cinque Sette sulla riga centrale: jackpot progressivo.
            Blackjack naturale 3:2 · Roulette secco ×35 · Bingo ×200 · Sic Bo triplo ×181 ·
            Keno 10/10 ×25.000 · Plinko bordi fino a ×1.000 · Testa o Croce ×2.
          </p>
        </div>
      )}

      {tab === 'linee' && (
        <div className="lines-grid">
          {PAY_LINES.map((line) => (
            <div key={line.name} className="line-card">
              <svg viewBox="0 0 100 60" className="line-svg" aria-hidden="true">
                {[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => (
                  <circle key={`${r}-${c}`} cx={10 + c * 20} cy={10 + r * 20} r="4"
                    className={line.rows[c] === r ? 'line-dot-on' : 'line-dot'} />
                )))}
                <polyline
                  points={line.rows.map((r, c) => `${10 + c * 20},${10 + r * 20}`).join(' ')}
                  className="line-path" />
              </svg>
              <strong>{line.name}</strong>
            </div>
          ))}
          <p className="muted small lines-note">
            5 linee, pagano da sinistra: servono almeno 3 simboli uguali di fila dal primo rullo.
          </p>
        </div>
      )}

      {tab === 'temi' && (
        <div className="themes-grid">
          {THEMES.map((t) => {
            const unlocked = vipLevel >= t.need;
            const active = state.theme === t.id;
            return (
              <button key={t.id} type="button" disabled={!unlocked}
                className={`theme-card ${active ? 'theme-on' : ''} ${unlocked ? '' : 'theme-locked'}`}
                aria-pressed={active}
                onClick={() => { apply((d) => { d.theme = t.id; }); props.toast(`Tema ${t.name} attivo!`); }}>
                <span className="theme-dots" aria-hidden="true">
                  {t.dots.map((c) => <i key={c} style={{ background: c }} />)}
                </span>
                <strong>{t.name}</strong>
                <span className="muted small">
                  {active ? '✓ Attivo' : unlocked ? 'Tocca per usare' : `🔒 VIP livello ${t.need}`}
                </span>
              </button>
            );
          })}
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
  cloudStatus: CloudStatus;
  onRetrySync: () => void;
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
      <h2 className="page-title logo-text">PROFILO</h2>
      <div className="game-head game-head-flat">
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
              {props.cloudStatus.kind === 'ok' ? (
                <span className="muted small">Online: collegato — i progressi si salvano online e li ritrovi su ogni dispositivo.</span>
              ) : props.cloudStatus.kind === 'local' ? (
                <span className="muted small">
                  Salvataggio online non attivo: {props.cloudStatus.reason}. I progressi restano
                  salvati su questo dispositivo e la sincronizzazione riprova al prossimo accesso.
                </span>
              ) : (
                <span className="muted small">Online: collegamento in corso…</span>
              )}
            </p>
            {props.cloudStatus.kind === 'local' && (
              <button type="button" className="btn btn-main btn-block" onClick={props.onRetrySync}>
                RIPROVA SALVATAGGIO ONLINE
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-block" onClick={props.onLogout}>
              Esci dall'account
            </button>
          </>
        ) : supabaseConfigured ? (
          <>
            <p>
              <strong>Modalità ospite</strong> — progressi salvati solo su questo dispositivo.
              Online: collegato, accedi o registrati per salvarli online.
            </p>
            <button type="button" className="btn btn-main btn-block" onClick={props.onOpenAuth}>
              ACCEDI / REGISTRATI
            </button>
          </>
        ) : (
          <p>
            <strong>Modalità ospite</strong> — progressi salvati su questo dispositivo.{' '}
            {supabaseMisconfigured
              ? `Online: configurazione da correggere. ${supabaseConfigProblem ?? ''}`
              : 'Online: non configurato su questa versione.'}
          </p>
        )}
      </div>

      {board.length > 0 && (
        <div className="panel">
          <h3><Icon name="trophy" size={18} /> Classifica</h3>
          <ol className="leaderboard">
            {board.map((row, i) => (
              <li key={i}><span>{['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`} {row.username}</span><strong>{fmt(row.total_coins)}</strong></li>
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
