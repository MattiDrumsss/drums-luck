export type GameKey =
  | 'slot' | 'blackjack' | 'roulette' | 'bingo'
  | 'sicbo' | 'keno' | 'plinko' | 'coin';

export interface GameStats {
  played: number;
  won: number;
  wagered: number;
  payout: number;
  bestWin: number;
}

export interface HistoryEntry {
  game: string;
  text: string;
  delta: number;
  at: number;
}

export interface PlayerState {
  balance: number;
  vault: number;
  xp: number;
  jackpot: number;
  freeSpins: number;
  coinPot: number;
  coinStreak: number;
  coinBestStreak: number;
  coinHistory: Array<'T' | 'C'>;
  rechargeDate: string;
  rechargesUsed: number;
  lastDailyWheel: string;
  lastRescue: string;
  claimedMissions: string[];
  bestStreak: number;
  currentStreak: number;
  stats: Record<GameKey, GameStats>;
  history: HistoryEntry[];
  sound: boolean;
  vibration: boolean;
  theme: string;
}

const emptyStats = (): GameStats => ({ played: 0, won: 0, wagered: 0, payout: 0, bestWin: 0 });

export const freshState = (): PlayerState => ({
  balance: 5000,
  vault: 0,
  xp: 0,
  jackpot: 50000,
  freeSpins: 0,
  coinPot: 0,
  coinStreak: 0,
  coinBestStreak: 0,
  coinHistory: [],
  rechargeDate: '',
  rechargesUsed: 0,
  lastDailyWheel: '',
  lastRescue: '',
  claimedMissions: [],
  bestStreak: 0,
  currentStreak: 0,
  stats: {
    slot: emptyStats(), blackjack: emptyStats(), roulette: emptyStats(),
    bingo: emptyStats(), sicbo: emptyStats(), keno: emptyStats(),
    plinko: emptyStats(), coin: emptyStats(),
  },
  history: [],
  sound: true,
  vibration: true,
  theme: 'neon',
});

/** Unisce uno stato salvato (vecchio o parziale) con i valori di default. */
export function normalizeState(raw: unknown): PlayerState {
  const base = freshState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<PlayerState>;
  const merged: PlayerState = { ...base, ...r };
  merged.stats = { ...base.stats };
  if (r.stats) {
    (Object.keys(base.stats) as GameKey[]).forEach((k) => {
      merged.stats[k] = { ...emptyStats(), ...(r.stats?.[k] ?? {}) };
    });
  }
  if (!Array.isArray(merged.history)) merged.history = [];
  if (!Array.isArray(merged.claimedMissions)) merged.claimedMissions = [];
  if (!Array.isArray(merged.coinHistory)) merged.coinHistory = [];
  return merged;
}

export const todayKey = () => new Date().toISOString().slice(0, 10);

export const fmt = (n: number) =>
  Math.round(n).toLocaleString('it-IT');

export interface VipLevel { level: number; name: string; need: number; next: number | null }

const VIP: Array<{ name: string; need: number }> = [
  { name: 'Bronzo', need: 0 },
  { name: 'Argento', need: 150 },
  { name: 'Oro', need: 400 },
  { name: 'Platino', need: 800 },
  { name: 'Diamante', need: 1400 },
  { name: 'Elite', need: 2200 },
  { name: 'Master', need: 3400 },
  { name: 'Campione', need: 5000 },
  { name: 'Leggenda', need: 7500 },
  { name: 'Mito', need: 11000 },
];

export function vipFor(xp: number): VipLevel {
  let idx = 0;
  VIP.forEach((v, i) => { if (xp >= v.need) idx = i; });
  return {
    level: idx + 1,
    name: VIP[idx].name,
    need: VIP[idx].need,
    next: VIP[idx + 1]?.need ?? null,
  };
}

export interface Mission {
  id: string;
  title: string;
  target: number;
  reward: number;
  progress: (s: PlayerState) => number;
}

export const MISSIONS: Mission[] = [
  { id: 'slot-25', title: 'Gira la slot 25 volte', target: 25, reward: 1000, progress: (s) => s.stats.slot.played },
  { id: 'slot-100', title: 'Gira la slot 100 volte', target: 100, reward: 4000, progress: (s) => s.stats.slot.played },
  { id: 'bj-win-10', title: 'Vinci 10 mani a Blackjack', target: 10, reward: 2000, progress: (s) => s.stats.blackjack.won },
  { id: 'roulette-25', title: 'Gioca 25 giri di Roulette', target: 25, reward: 3000, progress: (s) => s.stats.roulette.played },
  { id: 'bingo-5', title: 'Gioca 5 cartelle Bingo', target: 5, reward: 1500, progress: (s) => s.stats.bingo.played },
  { id: 'sicbo-win-10', title: 'Vinci 10 lanci a Sic Bo', target: 10, reward: 2500, progress: (s) => s.stats.sicbo.won },
  { id: 'keno-10', title: 'Gioca 10 estrazioni Keno', target: 10, reward: 2000, progress: (s) => s.stats.keno.played },
  { id: 'plinko-25', title: 'Lancia 25 palline Plinko', target: 25, reward: 2500, progress: (s) => s.stats.plinko.played },
  { id: 'coin-streak-5', title: 'Serie di 5 a Testa o Croce', target: 5, reward: 6000, progress: (s) => s.coinBestStreak },
  { id: 'streak-5', title: 'Serie vincente di 5 in qualsiasi gioco', target: 5, reward: 6000, progress: (s) => s.bestStreak },
  { id: 'rich-50k', title: 'Arriva a 50.000 coins totali', target: 50000, reward: 10000, progress: (s) => s.balance + s.vault + s.coinPot },
  { id: 'games-100', title: 'Gioca 100 partite in totale', target: 100, reward: 5000, progress: (s) => Object.values(s.stats).reduce((a, g) => a + g.played, 0) },
];
