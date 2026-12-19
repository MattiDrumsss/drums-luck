/* ============================================================
   DRUMS LUCK — Motore audio sintetizzato (WebAudio, zero file)
   Suoni realistici da casinò: leva meccanica, rulli, fiches in
   ceramica, carte, pallina roulette, dadi sotto campana, caveau
   metallico, monete. Master gain + compressore, sblocco al
   primo tocco, rispetto del toggle suoni.
   ============================================================ */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let enabled = true;

function ensure(): AudioContext | null {
  if (!enabled) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext
        || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 24;
      comp.ratio.value = 8;
      comp.connect(ctx.destination);
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(comp);
      // Buffer di rumore bianco riusato da tutti gli effetti "fisici".
      const len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

interface ToneOpts {
  type?: OscillatorType;
  vol?: number;
  delay?: number;
  slideTo?: number;
  attack?: number;
}

function tone(freq: number, dur: number, opts: ToneOpts = {}) {
  const c = ensure();
  if (!c || !master) return;
  const t = c.currentTime + (opts.delay ?? 0);
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slideTo), t + dur);
  const vol = opts.vol ?? 0.15;
  const attack = opts.attack ?? 0.004;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

interface NoiseOpts {
  vol?: number;
  delay?: number;
  filter?: BiquadFilterType;
  freq?: number;
  freqEnd?: number;
  q?: number;
  attack?: number;
}

function noise(dur: number, opts: NoiseOpts = {}) {
  const c = ensure();
  if (!c || !master || !noiseBuf) return;
  const t = c.currentTime + (opts.delay ?? 0);
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  src.playbackRate.value = 0.7 + Math.random() * 0.6;
  const filter = c.createBiquadFilter();
  filter.type = opts.filter ?? 'bandpass';
  filter.frequency.setValueAtTime(opts.freq ?? 1200, t);
  if (opts.freqEnd) filter.frequency.exponentialRampToValueAtTime(opts.freqEnd, t + dur);
  filter.Q.value = opts.q ?? 0.9;
  const gain = c.createGain();
  const vol = opts.vol ?? 0.15;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + (opts.attack ?? 0.003));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t, Math.random() * 1.5);
  src.stop(t + dur + 0.05);
}

/** Colpo metallico: parziali inarmoniche + transiente di rumore. */
function metallic(base: number, dur: number, vol: number, delay = 0) {
  const partials: Array<[number, number]> = [
    [1, 1], [2.76, 0.55], [5.4, 0.32], [8.9, 0.18], [13.3, 0.08],
  ];
  for (const [mult, amp] of partials) {
    tone(base * mult * (0.98 + Math.random() * 0.04), dur * (1 / (1 + mult * 0.12)), {
      type: 'sine', vol: vol * amp, delay,
    });
  }
  noise(0.03, { vol: vol * 0.5, delay, filter: 'highpass', freq: 4000 });
}

/** Tonfo grave (porta, rullo, atterraggio). */
function thud(vol = 0.35, delay = 0, freq = 90) {
  tone(freq, 0.28, { type: 'sine', vol, delay, slideTo: freq * 0.45 });
  noise(0.12, { vol: vol * 0.45, delay, filter: 'lowpass', freq: 320 });
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export const sfx = {
  setEnabled(on: boolean) { enabled = on; },
  unlock() { ensure(); },

  /* ---------- UI ---------- */
  nav(index = 0) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    tone(scale[index % scale.length], 0.14, { type: 'triangle', vol: 0.12 });
    tone(scale[index % scale.length] * 2, 0.08, { type: 'sine', vol: 0.04, delay: 0.02 });
  },
  tap() { noise(0.03, { vol: 0.08, freq: 2400, q: 2 }); tone(740, 0.05, { type: 'triangle', vol: 0.05 }); },
  error() {
    tone(160, 0.22, { type: 'sawtooth', vol: 0.1, slideTo: 110 });
    tone(120, 0.26, { type: 'square', vol: 0.05, delay: 0.05, slideTo: 90 });
  },
  enter() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(f, 0.32, { type: 'triangle', vol: 0.13, delay: i * 0.09 }));
    sfx.coins(6, 0.15);
  },

  /* ---------- Monete / vincite ---------- */
  coin(delay = 0) { metallic(rand(2100, 2900), 0.35, 0.1, delay); },
  coins(count = 10, startDelay = 0) {
    for (let i = 0; i < count; i++) {
      sfx.coin(startDelay + i * rand(0.03, 0.075) + rand(0, 0.03));
    }
  },
  chaChing() {
    metallic(1560, 0.5, 0.16);
    metallic(2090, 0.6, 0.16, 0.09);
    sfx.coins(8, 0.12);
    tone(1318.5, 0.4, { type: 'triangle', vol: 0.1, delay: 0.09 });
  },
  /** Fanfara a livelli: 0 piccola … 5 jackpot. */
  fanfare(tier: number) {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093];
    const count = Math.min(notes.length, 3 + tier);
    for (let i = 0; i < count; i++) {
      tone(notes[i], 0.42, { type: 'triangle', vol: 0.14, delay: i * 0.11 });
      tone(notes[i] / 2, 0.42, { type: 'sine', vol: 0.08, delay: i * 0.11 });
    }
    sfx.coins(6 + tier * 7, 0.1);
    if (tier >= 3) {
      // Ottoni sintetizzati + rullo di tamburi sul finale.
      [261.6, 329.6, 392, 523.25].forEach((f) =>
        tone(f, 1.1, { type: 'sawtooth', vol: 0.045, delay: count * 0.11, attack: 0.03 }));
      for (let i = 0; i < 14; i++) {
        noise(0.05, { vol: 0.07, delay: i * 0.055, filter: 'lowpass', freq: 900 });
      }
    }
    if (tier >= 5) sfx.coins(30, 0.7);
  },

  /* ---------- Slot ---------- */
  lever() {
    // Scatto iniziale, molla che si carica, clunk di fine corsa, ritorno.
    noise(0.04, { vol: 0.22, freq: 3200, q: 3 });
    metallic(880, 0.18, 0.1, 0.01);
    noise(0.3, { vol: 0.1, delay: 0.03, freq: 500, freqEnd: 1800, q: 4 });
    for (let i = 0; i < 6; i++) {
      noise(0.025, { vol: 0.09, delay: 0.05 + i * 0.045, freq: 2600 + i * 220, q: 5 });
    }
    thud(0.3, 0.34, 120);
    metallic(620, 0.25, 0.08, 0.34);
    noise(0.22, { vol: 0.06, delay: 0.42, freq: 1600, freqEnd: 600, q: 3 });
  },
  reelWhoosh() {
    noise(0.55, { vol: 0.07, freq: 400, freqEnd: 2400, q: 1.4, attack: 0.08 });
  },
  reelTick() {
    noise(0.02, { vol: 0.055, freq: rand(2100, 2900), q: 6 });
  },
  reelStop(col = 0) {
    thud(0.26, 0, 105 + col * 8);
    metallic(540 + col * 70, 0.22, 0.1);
    noise(0.05, { vol: 0.14, freq: 1800, q: 2 });
  },
  scatter() {
    [880, 1174.7, 1568].forEach((f, i) =>
      metallic(f, 0.7, 0.13, i * 0.14));
  },

  /* ---------- Blackjack / carte / fiches ---------- */
  card(delay = 0) {
    // Fruscio + schiocco della carta sul feltro.
    noise(0.14, { vol: 0.1, delay, freq: 900, freqEnd: 3200, q: 0.8, attack: 0.02 });
    noise(0.035, { vol: 0.16, delay: delay + 0.1, freq: 2600, q: 2.5 });
  },
  chip(delay = 0) {
    // Clack ceramica: due colpi ravvicinati acuti.
    metallic(rand(3200, 3900), 0.12, 0.11, delay);
    metallic(rand(2800, 3400), 0.1, 0.08, delay + 0.045);
    noise(0.025, { vol: 0.1, delay, freq: 4200, q: 3 });
  },
  chipStack(count = 4) {
    for (let i = 0; i < count; i++) sfx.chip(i * 0.07);
  },

  /* ---------- Roulette ---------- */
  rouletteBall(durationMs = 4400) {
    // Ticchettio sulle tasche che rallenta, poi caduta e rimbalzi.
    const total = durationMs / 1000;
    let t = 0.15;
    let interval = 0.045;
    while (t < total - 0.55) {
      noise(0.018, { vol: 0.07, delay: t, freq: rand(3000, 3800), q: 7 });
      t += interval;
      interval *= 1.045;
    }
    metallic(1900, 0.3, 0.13, total - 0.5);
    metallic(1500, 0.22, 0.09, total - 0.32);
    thud(0.16, total - 0.18, 150);
    noise(0.9, { vol: 0.035, freq: 700, freqEnd: 260, q: 1.2, attack: 0.1 });
  },

  /* ---------- Bingo / Keno ---------- */
  bingoBall() {
    metallic(rand(1200, 1500), 0.3, 0.1);
    thud(0.12, 0.09, 190);
    tone(880, 0.16, { type: 'triangle', vol: 0.07, delay: 0.05 });
  },
  kenoPop(hit = false) {
    tone(hit ? 1320 : 660, 0.14, { type: 'sine', vol: 0.11, slideTo: hit ? 1760 : 520 });
    noise(0.03, { vol: 0.07, freq: hit ? 3600 : 2000, q: 3 });
    if (hit) sfx.coin(0.05);
  },

  /* ---------- Sic Bo ---------- */
  diceShake(durationMs = 1300) {
    const steps = Math.floor(durationMs / 95);
    for (let i = 0; i < steps; i++) {
      const d = i * 0.095;
      metallic(rand(1500, 2300), 0.1, 0.09, d);
      noise(0.04, { vol: 0.1, delay: d + 0.02, freq: rand(1200, 2200), q: 2 });
      if (i % 3 === 0) thud(0.1, d, 210);
    }
  },
  domeLift() {
    noise(0.5, { vol: 0.08, freq: 600, freqEnd: 2600, q: 2.5, attack: 0.05 });
    metallic(980, 0.8, 0.11, 0.32);
    sfx.diceLand(0.42);
  },
  diceLand(delay = 0) {
    for (let i = 0; i < 3; i++) {
      thud(0.14, delay + i * 0.09, 230 - i * 25);
      metallic(rand(1700, 2100), 0.16, 0.08, delay + i * 0.09);
    }
  },

  /* ---------- Plinko ---------- */
  plinkoPeg() {
    metallic(rand(2400, 3400), 0.16, 0.07);
  },
  plinkoLand() {
    metallic(1180, 0.45, 0.13);
    sfx.coins(5, 0.05);
  },

  /* ---------- Testa o Croce ---------- */
  coinFlip() {
    // Tintinnio rotante che sale e scende mentre la moneta gira.
    for (let i = 0; i < 16; i++) {
      const f = 1900 + Math.sin(i * 0.9) * 700;
      metallic(f, 0.14, 0.055, i * 0.105);
    }
    noise(0.7, { vol: 0.04, freq: 1200, freqEnd: 3200, q: 2, attack: 0.1 });
  },
  coinLand() {
    metallic(2350, 0.65, 0.16);
    metallic(1760, 0.5, 0.11, 0.07);
    thud(0.13, 0, 240);
  },

  /* ---------- Caveau ---------- */
  vaultDial() {
    // Ticchettio combinazione accelerato mentre il maniglione gira.
    let t = 0;
    let interval = 0.11;
    while (t < 0.95) {
      noise(0.02, { vol: 0.1, delay: t, freq: rand(2400, 3200), q: 6 });
      t += interval;
      interval = Math.max(0.035, interval * 0.9);
    }
  },
  vaultBolt(index = 0) {
    metallic(720 + index * 45, 0.28, 0.14);
    noise(0.06, { vol: 0.16, freq: 1500, q: 2 });
    thud(0.12, 0.01, 160);
  },
  vaultLight() { tone(1568, 0.22, { type: 'sine', vol: 0.1 }); metallic(2093, 0.3, 0.06); },
  vaultHiss() {
    noise(0.65, { vol: 0.11, freq: 5200, freqEnd: 1800, filter: 'highpass', attack: 0.04 });
  },
  vaultCreak(opening = true) {
    // Cigolio pesante: sega lenta filtrata con vibrato irregolare.
    const c = ensure();
    if (!c || !master) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(opening ? 82 : 64, t);
    osc.frequency.linearRampToValueAtTime(opening ? 58 : 92, t + 1.05);
    const lfo = c.createOscillator();
    lfo.frequency.value = 7.5;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 9;
    lfo.connect(lfoGain).connect(osc.frequency);
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 4;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.075, t + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
    osc.connect(filter).connect(gain).connect(master);
    osc.start(t); lfo.start(t);
    osc.stop(t + 1.2); lfo.stop(t + 1.2);
    noise(1.05, { vol: 0.045, freq: 500, freqEnd: 900, q: 3, attack: 0.15 });
  },
  vaultSlam() {
    thud(0.5, 0, 68);
    metallic(480, 0.7, 0.15);
    metallic(1240, 0.4, 0.08, 0.02);
    noise(0.18, { vol: 0.2, filter: 'lowpass', freq: 700 });
  },
  vaultLock() {
    metallic(660, 0.4, 0.16);
    thud(0.22, 0.02, 120);
    tone(392, 0.3, { type: 'triangle', vol: 0.09, delay: 0.05 });
  },
  vaultOpenChime() {
    [784, 987.8, 1174.7, 1568].forEach((f, i) =>
      metallic(f, 0.8, 0.1, i * 0.1));
    sfx.coins(10, 0.15);
  },

  /* ---------- Ruota bonus ---------- */
  wheelSpin(durationMs = 4200) {
    let t = 0.1;
    let interval = 0.05;
    const total = durationMs / 1000;
    while (t < total - 0.3) {
      noise(0.02, { vol: 0.06, delay: t, freq: 2800, q: 6 });
      t += interval;
      interval *= 1.05;
    }
  },
};
