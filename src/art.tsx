import { useId } from 'react';
import type { CSSProperties, ReactNode } from 'react';

/* ============================================================
   DRUMS LUCK — arte SVG disegnata (niente emoji, niente immagini)
   Stile: casinò neon / oro 3D premium.
   ============================================================ */

export type IconName =
  | 'home' | 'slot' | 'coins' | 'target' | 'profile' | 'trophy' | 'chart'
  | 'gift' | 'flame' | 'lock' | 'unlock' | 'mail' | 'key' | 'check' | 'crown' | 'gem'
  | 'dice' | 'cards' | 'roulette' | 'bingo' | 'keno' | 'plinko' | 'coin'
  | 'vault' | 'wheel' | 'star' | 'bell';

function useUid(): string {
  return useId().replace(/[^a-zA-Z0-9_-]/g, '');
}

/** Gradienti condivisi: oro, rosso, ciano, viola, argento… (id univoci per istanza). */
function Defs({ p }: { p: string }) {
  return (
    <defs>
      <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff3b0" />
        <stop offset="0.35" stopColor="#ffd94d" />
        <stop offset="0.72" stopColor="#f5a623" />
        <stop offset="1" stopColor="#b96a00" />
      </linearGradient>
      <linearGradient id={`${p}-gold-h`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff8cf" />
        <stop offset="0.45" stopColor="#ffcf3f" />
        <stop offset="0.8" stopColor="#e08a00" />
        <stop offset="1" stopColor="#9c5a00" />
      </linearGradient>
      <radialGradient id={`${p}-coin`} cx="0.35" cy="0.3" r="0.95">
        <stop offset="0" stopColor="#fff9d6" />
        <stop offset="0.38" stopColor="#ffe066" />
        <stop offset="0.75" stopColor="#f2a007" />
        <stop offset="1" stopColor="#a35e00" />
      </radialGradient>
      <linearGradient id={`${p}-red`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff8a7a" />
        <stop offset="0.4" stopColor="#f43f4e" />
        <stop offset="1" stopColor="#9d0f2e" />
      </linearGradient>
      <linearGradient id={`${p}-cyan`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c9fbff" />
        <stop offset="0.45" stopColor="#38e1ff" />
        <stop offset="1" stopColor="#0077c8" />
      </linearGradient>
      <linearGradient id={`${p}-violet`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e3b3ff" />
        <stop offset="0.45" stopColor="#9b4dff" />
        <stop offset="1" stopColor="#4c1d95" />
      </linearGradient>
      <linearGradient id={`${p}-green`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#baffd9" />
        <stop offset="0.45" stopColor="#2ee66b" />
        <stop offset="1" stopColor="#0a7a3d" />
      </linearGradient>
      <linearGradient id={`${p}-silver`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.4" stopColor="#cfd8e6" />
        <stop offset="0.75" stopColor="#8d9bb3" />
        <stop offset="1" stopColor="#5b6a82" />
      </linearGradient>
      <linearGradient id={`${p}-steel`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#aebdd2" />
        <stop offset="0.3" stopColor="#5d6d86" />
        <stop offset="0.55" stopColor="#39465c" />
        <stop offset="0.8" stopColor="#6c7e99" />
        <stop offset="1" stopColor="#232e42" />
      </linearGradient>
      <linearGradient id={`${p}-dark`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3b2a63" />
        <stop offset="0.55" stopColor="#1d1440" />
        <stop offset="1" stopColor="#0d0822" />
      </linearGradient>
      <linearGradient id={`${p}-pink`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffc2e2" />
        <stop offset="0.5" stopColor="#ff4fa3" />
        <stop offset="1" stopColor="#c2186b" />
      </linearGradient>
      <linearGradient id={`${p}-orange`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffe9a8" />
        <stop offset="0.45" stopColor="#ff9a1f" />
        <stop offset="1" stopColor="#e65100" />
      </linearGradient>
      <linearGradient id={`${p}-rainbow`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ff4d6d" />
        <stop offset="0.28" stopColor="#ffb703" />
        <stop offset="0.52" stopColor="#2ee66b" />
        <stop offset="0.76" stopColor="#38e1ff" />
        <stop offset="1" stopColor="#b388ff" />
      </linearGradient>
      <linearGradient id={`${p}-card`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#dbe4f5" />
      </linearGradient>
      <radialGradient id={`${p}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffd94d" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ffd94d" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

const FONT = "'Bungee', 'Arial Rounded MT Bold', Arial, sans-serif";

/** Piccola stella a 4 punte (scintilla). */
function Spark({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return (
    <path
      d={`M ${x} ${y - s} Q ${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y} Q ${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s} Q ${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y} Q ${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s} Z`}
      fill={fill}
    />
  );
}

/** Fiche da casinò vista di taglio / dall'alto. */
function Chip({
  cx, cy, r, color, p,
}: { cx: number; cy: number; r: number; color: string; p: string }) {
  const ticks = [0, 60, 120, 180, 240, 300];
  return (
    <g>
      <circle cx={cx} cy={cy + r * 0.14} r={r} fill="#000" opacity="0.35" />
      <circle cx={cx} cy={cy} r={r} fill={color} stroke="#fff" strokeWidth={r * 0.16} strokeDasharray={`${r * 0.52} ${r * 0.52}`} />
      <circle cx={cx} cy={cy} r={r * 0.62} fill={`url(#${p}-dark)`} stroke="#ffffff" strokeOpacity="0.65" strokeWidth="0.8" />
      {ticks.map((a) => (
        <circle
          key={a}
          cx={cx + r * 0.8 * Math.cos((a * Math.PI) / 180)}
          cy={cy + r * 0.8 * Math.sin((a * Math.PI) / 180)}
          r={r * 0.09}
          fill="#fff"
          opacity="0.9"
        />
      ))}
      <path
        d={`M ${cx} ${cy - r * 0.34} L ${cx + r * 0.1} ${cy - r * 0.1} L ${cx + r * 0.34} ${cy - r * 0.1} L ${cx + r * 0.15} ${cy + r * 0.06} L ${cx + r * 0.21} ${cy + r * 0.3} L ${cx} ${cy + r * 0.15} L ${cx - r * 0.21} ${cy + r * 0.3} L ${cx - r * 0.15} ${cy + r * 0.06} L ${cx - r * 0.34} ${cy - r * 0.1} L ${cx - r * 0.1} ${cy - r * 0.1} Z`}
        fill={`url(#${p}-gold)`}
      />
    </g>
  );
}

/* ============================================================
   ICONE UI (48×48)
   ============================================================ */

export function Icon({
  name, size = 24, className,
}: { name: IconName; size?: number; className?: string }) {
  const p = useUid();
  let body: ReactNode = null;

  switch (name) {
    case 'home':
      body = (
        <g>
          <rect x="33" y="9" width="6" height="10" rx="1.5" fill={`url(#${p}-violet)`} />
          <path d="M24 4 L44 21 L39.5 25.5 L24 12 L8.5 25.5 L4 21 Z" fill={`url(#${p}-red)`} stroke="#7f0d24" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M11 22 L24 12.5 L37 22 L37 42 L11 42 Z" fill={`url(#${p}-dark)`} stroke={`url(#${p}-gold)`} strokeWidth="2" strokeLinejoin="round" />
          <rect x="20" y="30" width="8" height="12" rx="3.5" fill={`url(#${p}-gold)`} />
          <circle cx="26.2" cy="36" r="1.1" fill="#7a4a00" />
          <rect x="13.5" y="26" width="5.5" height="6" rx="1.4" fill={`url(#${p}-cyan)`} />
          <rect x="29" y="26" width="5.5" height="6" rx="1.4" fill="#ffe9a8" />
          <circle cx="24" cy="20.5" r="2.6" fill="#fff3b0" stroke={`url(#${p}-gold)`} strokeWidth="1.4" />
          <Spark x={41} y={8} s={3.4} fill="#ffe066" />
        </g>
      );
      break;
    case 'slot':
      body = (
        <g>
          <path d="M39 16 L43 9" stroke={`url(#${p}-silver)`} strokeWidth="3" strokeLinecap="round" />
          <circle cx="43.5" cy="7.5" r="4" fill={`url(#${p}-red)`} stroke="#7f0d24" strokeWidth="1" />
          <rect x="8" y="7" width="30" height="36" rx="6" fill={`url(#${p}-violet)`} stroke={`url(#${p}-gold)`} strokeWidth="2" />
          <rect x="11" y="10.5" width="24" height="7" rx="3.5" fill={`url(#${p}-dark)`} />
          <text x="23" y="16.6" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="7" fill="#ffd94d" letterSpacing="1.5">777</text>
          {[12, 20.5, 29].map((x) => (
            <rect key={x} x={x} y="20" width="7.5" height="11" rx="2" fill={`url(#${p}-card)`} stroke="#8d9bb3" strokeWidth="0.8" />
          ))}
          <text x="15.7" y="29" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="8.5" fill="#e11d48">7</text>
          <text x="24.2" y="29" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="8.5" fill="#e11d48">7</text>
          <text x="32.7" y="29" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="8.5" fill="#e11d48">7</text>
          <rect x="13" y="34" width="20" height="5" rx="2.5" fill={`url(#${p}-gold)`} />
          <circle cx="23" cy="36.5" r="1.8" fill="#7a4a00" />
        </g>
      );
      break;
    case 'coins':
      body = (
        <g>
          <ellipse cx="17" cy="39" rx="11" ry="4.2" fill="#b96a00" />
          <ellipse cx="17" cy="35.5" rx="11" ry="4.2" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1" />
          <ellipse cx="17" cy="32" rx="11" ry="4.2" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1" />
          <ellipse cx="17" cy="28.5" rx="11" ry="4.2" fill={`url(#${p}-coin)`} stroke="#9c5a00" strokeWidth="1" />
          <circle cx="32" cy="18" r="12" fill={`url(#${p}-coin)`} stroke="#9c5a00" strokeWidth="1.6" />
          <circle cx="32" cy="18" r="8.6" fill="none" stroke="#b96a00" strokeWidth="1.4" strokeDasharray="2.4 2" />
          <text x="32" y="23.5" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="13" fill="#8a4d00">7</text>
          <ellipse cx="27" cy="11" rx="4.5" ry="2.4" fill="#fff" opacity="0.55" transform="rotate(-24 27 11)" />
          <Spark x={43} y={31} s={3.6} fill="#ffe066" />
        </g>
      );
      break;
    case 'target':
      body = (
        <g>
          <circle cx="21" cy="27" r="17" fill={`url(#${p}-card)`} stroke="#8d9bb3" strokeWidth="1.4" />
          <circle cx="21" cy="27" r="12.5" fill={`url(#${p}-red)`} />
          <circle cx="21" cy="27" r="8" fill="#ffffff" />
          <circle cx="21" cy="27" r="3.8" fill={`url(#${p}-cyan)`} stroke="#0077c8" strokeWidth="1" />
          <path d="M21 27 L39 9" stroke={`url(#${p}-gold)`} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M39 9 L33.5 10.5 L37.5 14.5 Z" fill={`url(#${p}-violet)`} />
          <path d="M39 9 L37.5 14.5 L41.5 12 Z" fill={`url(#${p}-pink)`} />
          <circle cx="21" cy="27" r="1.6" fill="#fff" />
        </g>
      );
      break;
    case 'profile':
      body = (
        <g>
          <circle cx="24" cy="24" r="20" fill={`url(#${p}-dark)`} stroke={`url(#${p}-gold)`} strokeWidth="2" />
          <circle cx="24" cy="18" r="7.5" fill={`url(#${p}-gold-h)`} stroke="#9c5a00" strokeWidth="1.2" />
          <path d="M17.5 15.5 Q24 8.5 30.5 15.5 L30.5 13 Q24 7 17.5 13 Z" fill="#3b2a63" />
          <circle cx="21.2" cy="18.4" r="1.05" fill="#4a2c00" />
          <circle cx="26.8" cy="18.4" r="1.05" fill="#4a2c00" />
          <path d="M21 22.4 Q24 24.4 27 22.4" fill="none" stroke="#8a4d00" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M10.5 40 Q13 30.5 24 30.5 Q35 30.5 37.5 40 Q30 43.5 24 43.5 Q18 43.5 10.5 40 Z" fill={`url(#${p}-violet)`} />
          <path d="M20 31 L24 37 L28 31 L25.8 30.4 L24 33.6 L22.2 30.4 Z" fill={`url(#${p}-cyan)`} />
        </g>
      );
      break;
    case 'trophy':
      body = (
        <g>
          <path d="M13 10 Q4 10 6 18 Q7.5 25 15 26" fill="none" stroke={`url(#${p}-gold)`} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M35 10 Q44 10 42 18 Q40.5 25 33 26" fill="none" stroke={`url(#${p}-gold)`} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M13 6 L35 6 L34 18 Q33.5 28 24 29 Q14.5 28 14 18 Z" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.4" strokeLinejoin="round" />
          <ellipse cx="19" cy="13" rx="3" ry="6" fill="#fff" opacity="0.45" transform="rotate(-8 19 13)" />
          <path d="M24 11 L26 15.6 L31 16 L27.2 19.2 L28.4 24 L24 21.2 L19.6 24 L20.8 19.2 L17 16 L22 15.6 Z" fill={`url(#${p}-red)`} stroke="#fff3b0" strokeWidth="0.9" strokeLinejoin="round" />
          <rect x="21.4" y="29" width="5.2" height="6" fill={`url(#${p}-gold-h)`} stroke="#9c5a00" strokeWidth="0.9" />
          <rect x="14" y="35" width="20" height="4.6" rx="2" fill={`url(#${p}-violet)`} stroke={`url(#${p}-gold)`} strokeWidth="1.4" />
          <rect x="11" y="40.5" width="26" height="3.6" rx="1.8" fill={`url(#${p}-dark)`} stroke={`url(#${p}-gold)`} strokeWidth="1.2" />
          <Spark x={42} y={6} s={3.2} fill="#ffe066" />
        </g>
      );
      break;
    case 'chart':
      body = (
        <g>
          <rect x="6" y="6" width="36" height="36" rx="7" fill={`url(#${p}-dark)`} stroke={`url(#${p}-violet)`} strokeWidth="1.8" />
          <rect x="12" y="28" width="5.6" height="9" rx="1.6" fill={`url(#${p}-cyan)`} />
          <rect x="20.5" y="23" width="5.6" height="14" rx="1.6" fill={`url(#${p}-violet)`} />
          <rect x="29" y="17" width="5.6" height="20" rx="1.6" fill={`url(#${p}-gold)`} />
          <path d="M11 24 L21 18 L28 20.5 L38 10" fill="none" stroke="#ff4d6d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M38 10 L32.6 10.8 L37.2 15.4 Z" fill="#ff4d6d" />
          <circle cx="21" cy="18" r="2.2" fill="#fff" stroke="#ff4d6d" strokeWidth="1.6" />
          <path d="M10 37.5 L38 37.5" stroke="#8d9bb3" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
      break;
    case 'gift':
      body = (
        <g>
          <path d="M24 13 Q13 2 10.5 9 Q8.5 15.5 20 15 Z" fill={`url(#${p}-pink)`} stroke="#8f0f4d" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M24 13 Q35 2 37.5 9 Q39.5 15.5 28 15 Z" fill={`url(#${p}-pink)`} stroke="#8f0f4d" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="7" y="15" width="34" height="8" rx="3" fill={`url(#${p}-red)`} stroke="#7f0d24" strokeWidth="1.3" />
          <rect x="10" y="23" width="28" height="20" rx="3.5" fill={`url(#${p}-violet)`} stroke="#3b1470" strokeWidth="1.3" />
          <rect x="20.8" y="15" width="6.4" height="28" fill={`url(#${p}-gold)`} />
          <circle cx="24" cy="14.5" r="3.4" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.1" />
          <circle cx="15.5" cy="30" r="1.7" fill="#ffe066" />
          <circle cx="33" cy="35" r="1.7" fill="#38e1ff" />
          <circle cx="15.5" cy="38.5" r="1.4" fill="#ff8fab" />
          <Spark x={42} y={24} s={3.2} fill="#ffe066" />
        </g>
      );
      break;
    case 'flame':
      body = (
        <g>
          <path d="M24 3 Q27 13 33 18 Q39 23.5 38 31.5 Q36.8 42 26.5 44.5 Q15 47 10.8 37.5 Q7.5 29.5 13.5 21.5 Q16 18 17 13.5 Q19.5 18 22 19 Q20.5 10 24 3 Z" fill={`url(#${p}-orange)`} stroke="#c2410c" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M24 20 Q29 25 29.5 31 Q30 39 23.5 40.5 Q16.5 41.5 15.5 34.5 Q15 28.5 20 24 Q20 27 22 27.5 Q21 23 24 20 Z" fill={`url(#${p}-gold)`} />
          <ellipse cx="23.5" cy="35.5" rx="3.6" ry="4.6" fill="#fff3b0" />
        </g>
      );
      break;
    case 'lock':
      body = (
        <g>
          <path d="M14 22 L14 16 Q14 6 24 6 Q34 6 34 16 L34 22" fill="none" stroke={`url(#${p}-silver)`} strokeWidth="5.4" strokeLinecap="round" />
          <rect x="9" y="20" width="30" height="24" rx="6" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.6" />
          <rect x="9" y="20" width="30" height="8" rx="4" fill="#fff" opacity="0.28" />
          <circle cx="24" cy="30" r="4.4" fill="#4a2c00" />
          <path d="M22.2 32.5 L25.8 32.5 L27 39.5 L21 39.5 Z" fill="#4a2c00" />
          <circle cx="13.5" cy="24.5" r="1.5" fill="#8a4d00" />
          <circle cx="34.5" cy="24.5" r="1.5" fill="#8a4d00" />
          <circle cx="13.5" cy="39.5" r="1.5" fill="#8a4d00" />
          <circle cx="34.5" cy="39.5" r="1.5" fill="#8a4d00" />
        </g>
      );
      break;
    case 'unlock':
      body = (
        <g>
          <path d="M14 22 L14 16 Q14 6 24 6 Q32.5 6 33.8 13.5" fill="none" stroke={`url(#${p}-silver)`} strokeWidth="5.4" strokeLinecap="round" />
          <circle cx="34.2" cy="15.5" r="3" fill={`url(#${p}-silver)`} stroke="#5b6a82" strokeWidth="1" />
          <rect x="9" y="20" width="30" height="24" rx="6" fill={`url(#${p}-green)`} stroke="#065f2e" strokeWidth="1.6" />
          <rect x="9" y="20" width="30" height="8" rx="4" fill="#fff" opacity="0.3" />
          <circle cx="24" cy="30" r="4.4" fill="#052e16" />
          <path d="M22.2 32.5 L25.8 32.5 L27 39.5 L21 39.5 Z" fill="#052e16" />
          <circle cx="13.5" cy="24.5" r="1.5" fill="#065f2e" />
          <circle cx="34.5" cy="24.5" r="1.5" fill="#065f2e" />
          <circle cx="13.5" cy="39.5" r="1.5" fill="#065f2e" />
          <circle cx="34.5" cy="39.5" r="1.5" fill="#065f2e" />
          <Spark x={42} y={26} s={3.4} fill="#ffe066" />
        </g>
      );
      break;
    case 'mail':
      body = (
        <g>
          <rect x="5" y="11" width="38" height="27" rx="5" fill={`url(#${p}-card)`} stroke={`url(#${p}-violet)`} strokeWidth="2.2" />
          <path d="M7 14 L24 28 L41 14 L41 16.5 L24 31 L7 16.5 Z" fill={`url(#${p}-violet)`} />
          <path d="M7 36 L18 25 M41 36 L30 25" stroke="#b9c6dd" strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="30.5" r="5.4" fill={`url(#${p}-red)`} stroke={`url(#${p}-gold)`} strokeWidth="1.8" />
          <path d="M24 27.2 L25 29.4 L27.4 29.6 L25.6 31.1 L26.1 33.4 L24 32.1 L21.9 33.4 L22.4 31.1 L20.6 29.6 L23 29.4 Z" fill="#ffe066" />
          <circle cx="39" cy="9" r="5" fill={`url(#${p}-red)`} stroke="#fff" strokeWidth="1.8" />
          <text x="39" y="12.2" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="7.5" fill="#fff">1</text>
        </g>
      );
      break;
    case 'key':
      body = (
        <g>
          <circle cx="15" cy="15" r="10" fill="none" stroke={`url(#${p}-gold)`} strokeWidth="5.6" />
          <circle cx="15" cy="15" r="4.6" fill={`url(#${p}-dark)`} />
          <circle cx="15" cy="15" r="2" fill={`url(#${p}-cyan)`} />
          <path d="M22 22 L40 40" stroke={`url(#${p}-gold)`} strokeWidth="6" strokeLinecap="round" />
          <path d="M33 33 L39.5 28.5 M38 38 L44.5 33.5" stroke={`url(#${p}-gold-h)`} strokeWidth="5" strokeLinecap="round" />
          <path d="M22 22 L40 40" stroke="#fff3b0" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          <Spark x={41} y={10} s={3.6} fill="#ffe066" />
        </g>
      );
      break;
    case 'check':
      body = (
        <g>
          <circle cx="24" cy="24" r="19" fill={`url(#${p}-green)`} stroke="#065f2e" strokeWidth="1.8" />
          <circle cx="24" cy="24" r="15.4" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="3 2.6" />
          <path d="M14.5 25 L21.5 32 L34 16.5" fill="none" stroke="#ffffff" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="17" cy="12.5" rx="6" ry="3" fill="#fff" opacity="0.4" transform="rotate(-24 17 12.5)" />
        </g>
      );
      break;
    case 'crown':
      body = (
        <g>
          <path d="M6 36 L4 14 L15 24 L24 8 L33 24 L44 14 L42 36 Z" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="4.5" cy="12" r="3.6" fill={`url(#${p}-red)`} stroke="#fff3b0" strokeWidth="1.2" />
          <circle cx="24" cy="6.5" r="4" fill={`url(#${p}-cyan)`} stroke="#fff3b0" strokeWidth="1.2" />
          <circle cx="43.5" cy="12" r="3.6" fill={`url(#${p}-violet)`} stroke="#fff3b0" strokeWidth="1.2" />
          <path d="M24 17 L28 24 L24 31 L20 24 Z" fill={`url(#${p}-red)`} stroke="#fff3b0" strokeWidth="1" strokeLinejoin="round" />
          <circle cx="13" cy="29" r="2.4" fill="#38e1ff" />
          <circle cx="35" cy="29" r="2.4" fill="#ff4fa3" />
          <rect x="6" y="36" width="36" height="6.4" rx="3" fill={`url(#${p}-gold-h)`} stroke="#9c5a00" strokeWidth="1.3" />
          {[13, 24, 35].map((x) => (
            <circle key={x} cx={x} cy="39.2" r="1.7" fill="#7a4a00" />
          ))}
        </g>
      );
      break;
    case 'gem':
      body = (
        <g>
          <path d="M13 7 L35 7 L44 18 L24 43 L4 18 Z" fill={`url(#${p}-cyan)`} stroke="#0369a1" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M4 18 L44 18 M13 7 L17 18 L24 43 M35 7 L31 18 L24 43 M13 7 L24 18 L35 7 M17 18 L31 18" fill="none" stroke="#e0fbff" strokeWidth="1.5" strokeLinejoin="round" opacity="0.9" />
          <path d="M13 7 L24 18 L17 18 Z" fill="#ffffff" opacity="0.55" />
          <path d="M24 18 L31 18 L24 43 Z" fill="#0284c7" opacity="0.45" />
          <Spark x={39} y={9} s={3.8} fill="#ffffff" />
          <Spark x={8} y={30} s={2.8} fill="#a5f3fc" />
        </g>
      );
      break;
    case 'dice':
      body = (
        <g>
          <g transform="rotate(-12 17 30)">
            <rect x="5" y="18" width="24" height="24" rx="6" fill={`url(#${p}-violet)`} stroke="#3b1470" strokeWidth="1.5" />
            {[[12, 25], [22, 25], [17, 30], [12, 35], [22, 35]].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="2.7" fill="#fff" />
            ))}
          </g>
          <g transform="rotate(10 33 17)">
            <rect x="21" y="5" width="24" height="24" rx="6" fill={`url(#${p}-card)`} stroke="#8d9bb3" strokeWidth="1.5" />
            {[[28, 12], [38, 12], [33, 17], [28, 22], [38, 22]].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="2.7" fill="#e11d48" />
            ))}
          </g>
        </g>
      );
      break;
    case 'cards':
      body = (
        <g>
          <g transform="rotate(-18 24 40)">
            <rect x="7" y="10" width="19" height="28" rx="3.5" fill={`url(#${p}-violet)`} stroke="#fff" strokeWidth="1.6" />
            <text x="16.5" y="28" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="13" fill="#fff">Q</text>
          </g>
          <g transform="rotate(18 24 40)">
            <rect x="22" y="10" width="19" height="28" rx="3.5" fill={`url(#${p}-red)`} stroke="#fff" strokeWidth="1.6" />
            <text x="31.5" y="28" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="13" fill="#fff">K</text>
          </g>
          <rect x="14.5" y="7" width="19" height="29" rx="3.5" fill={`url(#${p}-card)`} stroke={`url(#${p}-gold)`} strokeWidth="2" />
          <text x="19" y="17" fontFamily={FONT} fontWeight="900" fontSize="10" fill="#111827">A</text>
          <path d="M24 18 Q30 25 28.6 29.5 Q27.6 32.5 24.8 31.6 L26 35 L22 35 L23.2 31.6 Q20.4 32.5 19.4 29.5 Q18 25 24 18 Z" fill="#111827" />
        </g>
      );
      break;
    case 'roulette':
      body = (
        <g>
          <circle cx="24" cy="24" r="20" fill={`url(#${p}-gold-h)`} stroke="#9c5a00" strokeWidth="1.6" />
          <circle cx="24" cy="24" r="16.4" fill="#14532d" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => (
            <path
              key={a}
              d="M24 24 L24 8.6 A15.4 15.4 0 0 1 34.9 13.1 Z"
              fill={i === 0 ? '#16a34a' : i % 2 === 0 ? '#dc2626' : '#111827'}
              stroke="#e7e5e4"
              strokeWidth="0.8"
              transform={`rotate(${a} 24 24)`}
            />
          ))}
          <circle cx="24" cy="24" r="6.4" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.2" />
          <path d="M24 18.5 L25.4 22.4 L29.5 22.6 L26.3 25 L27.4 29 L24 26.7 L20.6 29 L21.7 25 L18.5 22.6 L22.6 22.4 Z" fill="#7a4a00" />
          <circle cx="37.5" cy="12.5" r="3.2" fill="#ffffff" stroke="#9ca3af" strokeWidth="0.9" />
          <circle cx="36.4" cy="11.4" r="1" fill="#fff" />
        </g>
      );
      break;
    case 'bingo':
      body = (
        <g>
          <circle cx="14" cy="34" r="10" fill={`url(#${p}-cyan)`} stroke="#0369a1" strokeWidth="1.4" />
          <circle cx="14" cy="34" r="6" fill="#fff" />
          <text x="14" y="37.6" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="8" fill="#0369a1">7</text>
          <circle cx="29" cy="21" r="17" fill={`url(#${p}-red)`} stroke="#7f0d24" strokeWidth="1.6" />
          <path d="M13 15 Q29 24 45 15 L45 27 Q29 36 13 27 Z" fill="#ffffff" opacity="0.92" />
          <circle cx="29" cy="21" r="10.5" fill="#ffffff" stroke="#fecdd3" strokeWidth="1.4" />
          <text x="29" y="26.4" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="13.5" fill="#be123c">75</text>
          <ellipse cx="21" cy="10.5" rx="5.5" ry="3" fill="#fff" opacity="0.55" transform="rotate(-24 21 10.5)" />
          <Spark x={43} y={40} s={3.4} fill="#ffe066" />
        </g>
      );
      break;
    case 'keno':
      body = (
        <g>
          <rect x="7" y="7" width="34" height="34" rx="7" fill={`url(#${p}-dark)`} stroke={`url(#${p}-cyan)`} strokeWidth="2" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const n = r * 3 + c + 1;
              const hit = n === 2 || n === 5 || n === 9;
              return (
                <g key={n}>
                  <circle cx={15 + c * 9} cy={15 + r * 9} r="3.9" fill={hit ? `url(#${p}-gold)` : '#2b1d55'} stroke={hit ? '#fff3b0' : '#6d5bb0'} strokeWidth="1" />
                  <text x={15 + c * 9} y={17.8 + r * 9} textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="6.4" fill={hit ? '#7a4a00' : '#c4b5fd'}>
                    {n * 7}
                  </text>
                </g>
              );
            }),
          )}
          <circle cx="40" cy="8" r="5.4" fill={`url(#${p}-red)`} stroke="#fff" strokeWidth="1.6" />
          <text x="40" y="11" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="7" fill="#fff">35</text>
        </g>
      );
      break;
    case 'plinko':
      body = (
        <g>
          <path d="M24 5 L43 37 L5 37 Z" fill={`url(#${p}-dark)`} stroke={`url(#${p}-violet)`} strokeWidth="2" strokeLinejoin="round" />
          {[0, 1, 2, 3].map((r) =>
            Array.from({ length: r + 2 }, (_, c) => (
              <circle
                key={`${r}-${c}`}
                cx={24 + (c - (r + 1) / 2) * 8.4}
                cy={15 + r * 6.4}
                r="1.9"
                fill="#e9d5ff"
                stroke="#9b4dff"
                strokeWidth="0.8"
              />
            )),
          )}
          <circle cx="24" cy="9.5" r="4.4" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.2" />
          <ellipse cx="22.4" cy="7.8" rx="1.6" ry="1" fill="#fff" opacity="0.8" />
          {[8, 16, 24, 32, 40].map((x, i) => (
            <rect key={x} x={x - 3.4} y="38.5" width="6.8" height="6" rx="1.8" fill={i === 2 ? `url(#${p}-gold)` : i % 2 ? `url(#${p}-cyan)` : `url(#${p}-pink)`} />
          ))}
        </g>
      );
      break;
    case 'coin':
      body = (
        <g>
          <circle cx="24" cy="24" r="19" fill={`url(#${p}-coin)`} stroke="#9c5a00" strokeWidth="2" />
          <circle cx="24" cy="24" r="15.6" fill="none" stroke="#b96a00" strokeWidth="2.2" strokeDasharray="2.6 2.2" />
          <circle cx="24" cy="24" r="12.4" fill="none" stroke="#fff3b0" strokeWidth="1.4" opacity="0.85" />
          <text x="24" y="32.5" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="21" fill="#8a4d00">T</text>
          <ellipse cx="16" cy="13" rx="6" ry="3.2" fill="#fff" opacity="0.5" transform="rotate(-28 16 13)" />
          <Spark x={41} y={9} s={3.6} fill="#ffe066" />
        </g>
      );
      break;
    case 'vault':
      body = (
        <g>
          <circle cx="24" cy="24" r="20" fill={`url(#${p}-steel)`} stroke="#111827" strokeWidth="1.6" />
          <circle cx="24" cy="24" r="15.8" fill={`url(#${p}-dark)`} stroke={`url(#${p}-gold)`} strokeWidth="2" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <circle
              key={a}
              cx={24 + 18 * Math.cos((a * Math.PI) / 180)}
              cy={24 + 18 * Math.sin((a * Math.PI) / 180)}
              r="1.7"
              fill={`url(#${p}-silver)`}
              stroke="#334155"
              strokeWidth="0.6"
            />
          ))}
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path
              key={a}
              d="M24 24 L24 12.5"
              stroke={`url(#${p}-gold)`}
              strokeWidth="3.2"
              strokeLinecap="round"
              transform={`rotate(${a} 24 24)`}
            />
          ))}
          <circle cx="24" cy="24" r="9.6" fill="none" stroke={`url(#${p}-gold)`} strokeWidth="3" />
          <circle cx="24" cy="24" r="4.2" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.1" />
          <circle cx="24" cy="24" r="1.5" fill="#7a4a00" />
        </g>
      );
      break;
    case 'wheel':
      body = (
        <g>
          <path d="M24 2 L29.5 10 L18.5 10 Z" fill={`url(#${p}-red)`} stroke="#fff3b0" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="24" cy="26" r="18.5" fill={`url(#${p}-gold-h)`} stroke="#9c5a00" strokeWidth="1.6" />
          {['#f43f4e', '#38e1ff', '#ffd94d', '#9b4dff', '#2ee66b', '#ff4fa3', '#ff9a1f', '#2563eb'].map((col, i) => (
            <path
              key={col}
              d="M24 26 L24 9.5 A16.5 16.5 0 0 1 35.7 14.3 Z"
              fill={col}
              stroke="#ffffff"
              strokeWidth="1"
              transform={`rotate(${i * 45} 24 26)`}
            />
          ))}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <circle
              key={a}
              cx={24 + 18.5 * Math.cos((a * Math.PI) / 180)}
              cy={26 + 18.5 * Math.sin((a * Math.PI) / 180)}
              r="1.8"
              fill="#fff7cc"
              stroke="#b96a00"
              strokeWidth="0.7"
            />
          ))}
          <circle cx="24" cy="26" r="6" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.3" />
          <path d="M24 21.4 L25.3 24.8 L28.9 25 L26.1 27.2 L27 30.6 L24 28.7 L21 30.6 L21.9 27.2 L19.1 25 L22.7 24.8 Z" fill="#7a4a00" />
        </g>
      );
      break;
    case 'star':
      body = (
        <g>
          <path
            d="M24 3.5 L30.2 17.4 L45 18.6 L33.8 28.2 L37.4 42.8 L24 35 L10.6 42.8 L14.2 28.2 L3 18.6 L17.8 17.4 Z"
            fill={`url(#${p}-gold)`}
            stroke="#9c5a00"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M24 3.5 L30.2 17.4 L24 22 L17.8 17.4 Z" fill="#fff8cf" opacity="0.85" />
          <path d="M24 22 L37.4 42.8 L24 35 L10.6 42.8 Z" fill="#e08a00" opacity="0.5" />
          <Spark x={41} y={7} s={3.4} fill="#ffffff" />
        </g>
      );
      break;
    case 'bell':
      body = (
        <g>
          <circle cx="24" cy="7" r="3.6" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.2" />
          <path d="M24 9 Q34 11 35 22 L36.5 33 L11.5 33 L13 22 Q14 11 24 9 Z" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M18 14 Q15.5 21 15 29" fill="none" stroke="#fff8cf" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
          <rect x="8.5" y="33" width="31" height="5" rx="2.5" fill={`url(#${p}-gold-h)`} stroke="#9c5a00" strokeWidth="1.2" />
          <circle cx="24" cy="42" r="4" fill={`url(#${p}-red)`} stroke="#7f0d24" strokeWidth="1.2" />
          <circle cx="38.5" cy="10" r="5" fill={`url(#${p}-red)`} stroke="#fff" strokeWidth="1.7" />
          <text x="38.5" y="13.4" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="7.5" fill="#fff">3</text>
        </g>
      );
      break;
    default:
      body = null;
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`icon-svg icon-${name} ${className ?? ''}`}
      aria-hidden="true"
      focusable="false"
    >
      <Defs p={p} />
      {body}
    </svg>
  );
}

/* ============================================================
   MINI-SCENE PER LE SCHEDE HOME (120×84)
   ============================================================ */

export type GameArtKind =
  | 'slot' | 'blackjack' | 'roulette' | 'bingo' | 'sicbo' | 'keno' | 'plinko' | 'coin';

export function GameArt({ game }: { game: GameArtKind }) {
  const p = useUid();
  let scene: ReactNode = null;

  const backdrop = (
    <g>
      <rect x="1" y="1" width="118" height="82" rx="14" fill="#000" opacity="0.18" />
      <circle cx="60" cy="40" r="42" fill={`url(#${p}-glow)`} />
      <circle cx="16" cy="14" r="1.6" fill="#ffe066" opacity="0.9" />
      <circle cx="104" cy="18" r="1.4" fill="#38e1ff" opacity="0.9" />
      <circle cx="96" cy="66" r="1.5" fill="#ff8fab" opacity="0.8" />
      <circle cx="12" cy="62" r="1.3" fill="#c4b5fd" opacity="0.8" />
      <ellipse cx="60" cy="76" rx="42" ry="5" fill="#000" opacity="0.4" />
    </g>
  );

  switch (game) {
    case 'slot':
      scene = (
        <g>
          <path d="M92 30 L99 16" stroke={`url(#${p}-silver)`} strokeWidth="4.4" strokeLinecap="round" />
          <circle cx="100" cy="13" r="6.4" fill={`url(#${p}-red)`} stroke="#7f0d24" strokeWidth="1.4" />
          <ellipse cx="97.6" cy="10.6" rx="2.2" ry="1.4" fill="#fff" opacity="0.65" />
          <rect x="30" y="8" width="62" height="68" rx="10" fill={`url(#${p}-violet)`} stroke={`url(#${p}-gold)`} strokeWidth="2.6" />
          <rect x="35" y="12.5" width="52" height="12" rx="6" fill={`url(#${p}-dark)`} stroke="#ffd94d" strokeOpacity="0.6" />
          {[41, 49, 57, 65, 73, 81].map((x, i) => (
            <circle key={x} cx={x} cy="14.6" r="1.5" fill={i % 2 ? '#38e1ff' : '#ffe066'} />
          ))}
          <text x="61" y="22.6" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="8" letterSpacing="1" fill="#ffd94d">JACKPOT</text>
          {[
            { x: 36, label: 'WILD', color: '#9b4dff', fs: 7.2 },
            { x: 53.5, label: '7', color: '#e11d48', fs: 17 },
            { x: 71, label: 'BAR', color: '#111827', fs: 8.4 },
          ].map((r) => (
            <g key={r.label}>
              <rect x={r.x} y="28" width="15" height="24" rx="3.5" fill={`url(#${p}-card)`} stroke="#8d9bb3" strokeWidth="1" />
              <rect x={r.x} y="28" width="15" height="6" rx="3" fill="#000" opacity="0.12" />
              <rect x={r.x} y="46" width="15" height="6" rx="3" fill="#000" opacity="0.14" />
              <text x={r.x + 7.5} y={r.label === '7' ? 46.5 : 44} textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize={r.fs} fill={r.color}>
                {r.label}
              </text>
            </g>
          ))}
          <rect x="40" y="56" width="42" height="9" rx="4.5" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.2" />
          <circle cx="61" cy="60.5" r="3" fill="#7a4a00" />
          <circle cx="24" cy="70" r="7" fill={`url(#${p}-coin)`} stroke="#9c5a00" strokeWidth="1.4" />
          <text x="24" y="74" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="9" fill="#8a4d00">7</text>
          <circle cx="98" cy="68" r="5.6" fill={`url(#${p}-coin)`} stroke="#9c5a00" strokeWidth="1.2" />
          <Spark x={20} y={20} s={4.4} fill="#ffe066" />
          <Spark x={104} y={38} s={3.6} fill="#ffffff" />
        </g>
      );
      break;
    case 'blackjack':
      scene = (
        <g>
          <ellipse cx="60" cy="70" rx="46" ry="10" fill="#0a5c2e" opacity="0.85" />
          <ellipse cx="60" cy="68.5" rx="46" ry="10" fill="none" stroke="#ffd94d" strokeOpacity="0.5" strokeWidth="1.4" />
          <g transform="rotate(-14 48 44)">
            <rect x="30" y="16" width="36" height="52" rx="6" fill={`url(#${p}-card)`} stroke={`url(#${p}-gold)`} strokeWidth="2.2" />
            <text x="36" y="30" fontFamily={FONT} fontWeight="900" fontSize="15" fill="#111827">A</text>
            <path d="M48 32 Q58 44 55.8 50.5 Q54.4 54.5 49.6 53.2 L51.4 59 L44.6 59 L46.4 53.2 Q41.6 54.5 40.2 50.5 Q38 44 48 32 Z" fill="#111827" />
            <text x="57" y="63" fontFamily={FONT} fontWeight="900" fontSize="11" fill="#111827" transform="rotate(180 60 60)">A</text>
          </g>
          <g transform="rotate(13 74 44)">
            <rect x="56" y="16" width="36" height="52" rx="6" fill={`url(#${p}-card)`} stroke={`url(#${p}-gold)`} strokeWidth="2.2" />
            <text x="62" y="30" fontFamily={FONT} fontWeight="900" fontSize="15" fill="#be123c">K</text>
            <path d="M66 54 L64.5 40 L71 46 L74 36 L77 46 L83.5 40 L82 54 Z" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.2" strokeLinejoin="round" />
            <rect x="64.5" y="54" width="19" height="4.4" rx="2" fill={`url(#${p}-red)`} />
            <circle cx="74" cy="47" r="2.6" fill="#38e1ff" />
          </g>
          <Chip cx={22} cy={62} r={10} color="#dc2626" p={p} />
          <Chip cx={100} cy={60} r={11} color="#2563eb" p={p} />
          <Chip cx={96} cy={74} r={8} color="#7c3aed" p={p} />
          <text x="60" y="13" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="11" letterSpacing="2" fill="#ffd94d">21</text>
          <Spark x={14} y={18} s={4} fill="#ffe066" />
          <Spark x={108} y={24} s={3.4} fill="#ffffff" />
        </g>
      );
      break;
    case 'roulette':
      scene = (
        <g>
          <circle cx="56" cy="42" r="36" fill={`url(#${p}-gold-h)`} stroke="#9c5a00" strokeWidth="2" />
          <circle cx="56" cy="42" r="30.5" fill="#3f2a12" />
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d="M56 42 L56 13.5 A28.5 28.5 0 0 1 70.25 17.3 Z"
              fill={i === 0 ? '#16a34a' : i % 2 === 0 ? '#dc2626' : '#111827'}
              stroke="#e7e5e4"
              strokeWidth="1"
              transform={`rotate(${i * 30} 56 42)`}
            />
          ))}
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
            <circle
              key={a}
              cx={56 + 33.4 * Math.cos((a * Math.PI) / 180)}
              cy={42 + 33.4 * Math.sin((a * Math.PI) / 180)}
              r="1.9"
              fill="#fff7cc"
              stroke="#b96a00"
              strokeWidth="0.7"
            />
          ))}
          <circle cx="56" cy="42" r="11" fill={`url(#${p}-dark)`} stroke={`url(#${p}-gold)`} strokeWidth="2" />
          {[0, 90, 180, 270].map((a) => (
            <path key={a} d="M56 42 L56 33" stroke={`url(#${p}-gold)`} strokeWidth="3" strokeLinecap="round" transform={`rotate(${a + 45} 56 42)`} />
          ))}
          <circle cx="56" cy="42" r="4.4" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.1" />
          <circle cx="80" cy="19" r="5" fill="#ffffff" stroke="#9ca3af" strokeWidth="1.1" />
          <ellipse cx="78.4" cy="17.2" rx="1.8" ry="1.2" fill="#fff" />
          <Chip cx={102} cy={58} r={11} color="#dc2626" p={p} />
          <Chip cx={106} cy={74} r={8.5} color="#111827" p={p} />
          <Spark x={14} y={16} s={4} fill="#ffe066" />
        </g>
      );
      break;
    case 'bingo': {
      const balls = [
        { cx: 34, cy: 30, r: 17, n: '75', c: `url(#${p}-red)`, t: '#be123c' },
        { cx: 66, cy: 22, r: 13, n: '21', c: `url(#${p}-cyan)`, t: '#0369a1' },
        { cx: 90, cy: 40, r: 15, n: '7', c: `url(#${p}-violet)`, t: '#6d28d9' },
        { cx: 52, cy: 56, r: 14, n: '42', c: `url(#${p}-green)`, t: '#15803d' },
        { cx: 84, cy: 66, r: 10.5, n: '60', c: `url(#${p}-orange)`, t: '#c2410c' },
        { cx: 22, cy: 62, r: 11, n: '13', c: `url(#${p}-pink)`, t: '#be185d' },
      ];
      scene = (
        <g>
          <path d="M18 70 Q60 2 102 70" fill="none" stroke="#8d9bb3" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="4 4" />
          {balls.map((b) => (
            <g key={b.n}>
              <circle cx={b.cx} cy={b.cy + 2} r={b.r} fill="#000" opacity="0.3" />
              <circle cx={b.cx} cy={b.cy} r={b.r} fill={b.c} stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.4" />
              <path
                d={`M ${b.cx - b.r} ${b.cy - b.r * 0.32} Q ${b.cx} ${b.cy + b.r * 0.25} ${b.cx + b.r} ${b.cy - b.r * 0.32} L ${b.cx + b.r} ${b.cy + b.r * 0.32} Q ${b.cx} ${b.cy + b.r * 0.9} ${b.cx - b.r} ${b.cy + b.r * 0.32} Z`}
                fill="#ffffff"
                opacity="0.9"
              />
              <circle cx={b.cx} cy={b.cy} r={b.r * 0.58} fill="#ffffff" />
              <text x={b.cx} y={b.cy + b.r * 0.3} textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize={b.r * 0.82} fill={b.t}>
                {b.n}
              </text>
              <ellipse cx={b.cx - b.r * 0.42} cy={b.cy - b.r * 0.58} rx={b.r * 0.3} ry={b.r * 0.16} fill="#fff" opacity="0.6" transform={`rotate(-24 ${b.cx - b.r * 0.42} ${b.cy - b.r * 0.58})`} />
            </g>
          ))}
          <Spark x={108} y={14} s={4} fill="#ffe066" />
        </g>
      );
      break;
    }
    case 'sicbo':
      scene = (
        <g>
          <g transform="rotate(-11 22 58)">
            <rect x="9" y="45" width="26" height="26" rx="6.5" fill={`url(#${p}-card)`} stroke="#8d9bb3" strokeWidth="1.5" />
            {[[16.5, 52.5], [27.5, 52.5], [22, 58], [16.5, 63.5], [27.5, 63.5]].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#e11d48" />
            ))}
          </g>
          <g transform="rotate(11 98 58)">
            <rect x="85" y="45" width="26" height="26" rx="6.5" fill={`url(#${p}-violet)`} stroke="#3b1470" strokeWidth="1.5" />
            {[[92.5, 52.5], [103.5, 52.5], [92.5, 63.5], [103.5, 63.5]].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#fff" />
            ))}
          </g>
          <ellipse cx="60" cy="71" rx="34" ry="7.5" fill={`url(#${p}-gold-h)`} stroke="#9c5a00" strokeWidth="1.6" />
          <ellipse cx="60" cy="68.5" rx="34" ry="7.5" fill={`url(#${p}-gold)`} stroke="#fff3b0" strokeWidth="1.2" />
          <path d="M34 68 Q34 34 48 24 L72 24 Q86 34 86 68 Z" fill={`url(#${p}-red)`} stroke="#7f0d24" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M42 62 Q43 38 52 28" fill="none" stroke="#ffb3ab" strokeWidth="5" strokeLinecap="round" opacity="0.75" />
          <path d="M34 56 L86 56 L86 63 L34 63 Z" fill={`url(#${p}-gold)`} opacity="0.95" />
          {[42, 52, 60, 68, 78].map((x) => (
            <circle key={x} cx={x} cy="59.5" r="2" fill="#7a4a00" />
          ))}
          <rect x="55" y="15" width="10" height="10" rx="3" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.2" />
          <circle cx="60" cy="12" r="6" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.5" />
          <ellipse cx="57.8" cy="9.8" rx="2" ry="1.3" fill="#fff" opacity="0.7" />
          <path d="M60 33 L62.4 39.4 L69 39.7 L63.9 43.7 L65.4 50 L60 46.4 L54.6 50 L56.1 43.7 L51 39.7 L57.6 39.4 Z" fill="#ffd94d" stroke="#fff3b0" strokeWidth="1" strokeLinejoin="round" />
          <Spark x={16} y={18} s={4} fill="#ffe066" />
          <Spark x={106} y={22} s={3.4} fill="#ffffff" />
        </g>
      );
      break;
    case 'keno': {
      const hits = new Set([3, 6, 10, 13, 16]);
      scene = (
        <g>
          <rect x="26" y="9" width="68" height="66" rx="10" fill="#140d33" stroke={`url(#${p}-cyan)`} strokeWidth="2.2" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const n = r * 4 + c + 1;
              const hit = hits.has(n);
              return (
                <g key={n}>
                  <circle
                    cx={38.5 + c * 14.4}
                    cy={21.5 + r * 14.4}
                    r="6"
                    fill={hit ? `url(#${p}-gold)` : '#2b1d55'}
                    stroke={hit ? '#fff3b0' : '#6d5bb0'}
                    strokeWidth="1.2"
                  />
                  <text
                    x={38.5 + c * 14.4}
                    y={25 + r * 14.4}
                    textAnchor="middle"
                    fontFamily={FONT}
                    fontWeight="900"
                    fontSize="8"
                    fill={hit ? '#7a4a00' : '#c4b5fd'}
                  >
                    {n * 4}
                  </text>
                </g>
              );
            }),
          )}
          <circle cx="16" cy="26" r="11" fill={`url(#${p}-red)`} stroke="#fff" strokeOpacity="0.6" strokeWidth="1.4" />
          <circle cx="16" cy="26" r="6.6" fill="#fff" />
          <text x="16" y="29.6" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="9" fill="#be123c">12</text>
          <circle cx="104" cy="58" r="11" fill={`url(#${p}-cyan)`} stroke="#fff" strokeOpacity="0.6" strokeWidth="1.4" />
          <circle cx="104" cy="58" r="6.6" fill="#fff" />
          <text x="104" y="61.6" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="9" fill="#0369a1">40</text>
          <Spark x={106} y={16} s={4} fill="#ffe066" />
        </g>
      );
      break;
    }
    case 'plinko':
      scene = (
        <g>
          <path d="M60 6 L102 64 L18 64 Z" fill="#140d33" stroke={`url(#${p}-violet)`} strokeWidth="2.2" strokeLinejoin="round" />
          {[0, 1, 2, 3, 4].map((r) =>
            Array.from({ length: r + 2 }, (_, c) => (
              <g key={`${r}-${c}`}>
                <circle cx={60 + (c - (r + 1) / 2) * 13.5} cy={24 + r * 9.6} r="2.7" fill="#e9d5ff" stroke="#9b4dff" strokeWidth="1" />
                <circle cx={59.2 + (c - (r + 1) / 2) * 13.5} cy={23.2 + r * 9.6} r="0.9" fill="#fff" />
              </g>
            )),
          )}
          <circle cx="60" cy="14" r="6.6" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.5" />
          <ellipse cx="57.6" cy="11.6" rx="2.2" ry="1.4" fill="#fff" opacity="0.8" />
          <path d="M60 21 Q52 30 55 38" fill="none" stroke="#ffd94d" strokeWidth="2" strokeDasharray="1 4" strokeLinecap="round" opacity="0.85" />
          {[
            { x: 22, label: '×2', c: `url(#${p}-cyan)` },
            { x: 38, label: '×5', c: `url(#${p}-pink)` },
            { x: 54, label: '×25', c: `url(#${p}-gold)` },
            { x: 70, label: '×5', c: `url(#${p}-pink)` },
            { x: 86, label: '×2', c: `url(#${p}-cyan)` },
          ].map((s) => (
            <g key={s.x}>
              <rect x={s.x} y="66" width="14" height="11" rx="3" fill={s.c} stroke="#ffffff" strokeOpacity="0.55" />
              <text x={s.x + 7} y="74" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="7" fill={s.label === '×25' ? '#7a4a00' : '#ffffff'}>
                {s.label}
              </text>
            </g>
          ))}
          <Spark x={14} y={16} s={4} fill="#ffe066" />
          <Spark x={108} y={20} s={3.4} fill="#ffffff" />
        </g>
      );
      break;
    case 'coin':
      scene = (
        <g>
          <circle cx="60" cy="40" r="31" fill={`url(#${p}-coin)`} stroke="#9c5a00" strokeWidth="2.4" />
          <circle cx="60" cy="40" r="26.4" fill="none" stroke="#b96a00" strokeWidth="3" strokeDasharray="3.4 2.8" />
          <circle cx="60" cy="40" r="21.5" fill="none" stroke="#fff3b0" strokeWidth="1.6" opacity="0.9" />
          <path d="M46 33 L44.5 22 L53 28 L60 18 L67 28 L75.5 22 L74 33 Z" fill={`url(#${p}-gold-h)`} stroke="#9c5a00" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="60" cy="16.5" r="3" fill={`url(#${p}-red)`} stroke="#fff3b0" strokeWidth="1" />
          <text x="60" y="59" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="30" fill="#8a4d00">7</text>
          <ellipse cx="45" cy="22" rx="9" ry="4.6" fill="#fff" opacity="0.45" transform="rotate(-28 45 22)" />
          <Chip cx={20} cy={62} r={10.5} color="#dc2626" p={p} />
          <Chip cx={101} cy={62} r={10.5} color="#2563eb" p={p} />
          <circle cx="24" cy="24" r="6" fill={`url(#${p}-coin)`} stroke="#9c5a00" strokeWidth="1.3" />
          <circle cx="98" cy="22" r="5" fill={`url(#${p}-coin)`} stroke="#9c5a00" strokeWidth="1.2" />
          <Spark x={104} y={40} s={4.2} fill="#ffe066" />
          <Spark x={14} y={42} s={3.4} fill="#ffffff" />
        </g>
      );
      break;
    default:
      scene = null;
  }

  return (
    <svg
      viewBox="0 0 120 84"
      className="game-art-svg"
      role="img"
      aria-label={game}
      focusable="false"
    >
      <Defs p={p} />
      {backdrop}
      {scene}
    </svg>
  );
}

/* ============================================================
   SIMBOLI SLOT (64×64)
   ============================================================ */

export function SlotSymbol({ id }: { id: string }) {
  const p = useUid();
  let body: ReactNode = null;

  switch (id) {
    case 'cherry':
      body = (
        <g>
          <path d="M38 8 Q30 22 20 34 M38 8 Q44 20 46 30" fill="none" stroke="#16a34a" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M38 8 Q48 0 57 5 Q52 15 40 13 Z" fill={`url(#${p}-green)`} stroke="#065f2e" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M41 10 Q49 7 55 6" fill="none" stroke="#065f2e" strokeWidth="1.3" />
          <circle cx="19" cy="45" r="13.5" fill={`url(#${p}-red)`} stroke="#7f0d24" strokeWidth="1.7" />
          <circle cx="45" cy="42" r="14.5" fill={`url(#${p}-pink)`} stroke="#8f0f4d" strokeWidth="1.7" />
          <ellipse cx="14" cy="39" rx="4.6" ry="2.8" fill="#fff" opacity="0.75" transform="rotate(-28 14 39)" />
          <ellipse cx="39.5" cy="35.5" rx="5" ry="3" fill="#fff" opacity="0.75" transform="rotate(-28 39.5 35.5)" />
          <circle cx="24" cy="51" r="2" fill="#fff" opacity="0.5" />
          <circle cx="51" cy="48.5" r="2.2" fill="#fff" opacity="0.5" />
        </g>
      );
      break;
    case 'lemon':
      body = (
        <g>
          <path d="M36 12 Q46 2 56 7 Q52 17 39 16 Z" fill={`url(#${p}-green)`} stroke="#065f2e" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M10 44 Q6 36 13 31 Q20 16 36 15 Q52 15 55 30 Q60 36 54 42 Q48 55 32 55 Q16 55 10 44 Z" fill={`url(#${p}-gold)`} stroke="#b45309" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M16 38 Q22 24 36 21" fill="none" stroke="#fff8cf" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
          {[[24, 44], [34, 48], [44, 42], [28, 35], [42, 30]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" fill="#d97706" opacity="0.65" />
          ))}
          <circle cx="12.5" cy="36" r="3" fill="#fbbf24" stroke="#b45309" strokeWidth="1.2" />
          <circle cx="53" cy="36" r="3" fill="#fbbf24" stroke="#b45309" strokeWidth="1.2" />
        </g>
      );
      break;
    case 'bell':
      body = (
        <g>
          <circle cx="32" cy="8" r="4.6" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.5" />
          <path d="M32 11 Q46 14 47.5 29 L49.5 43 L14.5 43 L16.5 29 Q18 14 32 11 Z" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M23 17 Q19.5 27 19 38" fill="none" stroke="#fff8cf" strokeWidth="4.4" strokeLinecap="round" opacity="0.85" />
          <path d="M16.5 35 L47.5 35" stroke="#b96a00" strokeWidth="2.2" opacity="0.7" />
          <rect x="11" y="43" width="42" height="6.6" rx="3.3" fill={`url(#${p}-gold-h)`} stroke="#9c5a00" strokeWidth="1.5" />
          <circle cx="32" cy="55.5" r="5.4" fill={`url(#${p}-red)`} stroke="#7f0d24" strokeWidth="1.5" />
          <ellipse cx="30" cy="53.4" rx="1.9" ry="1.2" fill="#fff" opacity="0.7" />
          <Spark x={55} y={14} s={4} fill="#ffe066" />
        </g>
      );
      break;
    case 'star':
      body = (
        <g>
          <path
            d="M32 4 L39.6 21.6 L58.5 23.2 L44.2 35.4 L48.6 53.8 L32 43.8 L15.4 53.8 L19.8 35.4 L5.5 23.2 L24.4 21.6 Z"
            fill={`url(#${p}-gold)`}
            stroke="#9c5a00"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M32 4 L39.6 21.6 L32 27 L24.4 21.6 Z" fill="#fff8cf" opacity="0.9" />
          <path d="M32 27 L48.6 53.8 L32 43.8 L15.4 53.8 Z" fill="#e08a00" opacity="0.45" />
          <circle cx="32" cy="31" r="3.4" fill={`url(#${p}-red)`} stroke="#fff3b0" strokeWidth="1.2" />
          <Spark x={55} y={9} s={4} fill="#ffffff" />
          <Spark x={8} y={46} s={3.2} fill="#ffe066" />
        </g>
      );
      break;
    case 'gem':
      body = (
        <g>
          <path d="M17 8 L47 8 L59 23 L32 57 L5 23 Z" fill={`url(#${p}-cyan)`} stroke="#0369a1" strokeWidth="2" strokeLinejoin="round" />
          <path d="M5 23 L59 23 M17 8 L22.5 23 L32 57 M47 8 L41.5 23 L32 57 M17 8 L32 23 L47 8 M22.5 23 L41.5 23" fill="none" stroke="#e0fbff" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M17 8 L32 23 L22.5 23 Z" fill="#ffffff" opacity="0.6" />
          <path d="M32 23 L41.5 23 L32 57 Z" fill="#0284c7" opacity="0.45" />
          <path d="M5 23 L22.5 23 L32 57 Z" fill="#0ea5e9" opacity="0.35" />
          <Spark x={52} y={11} s={4.6} fill="#ffffff" />
          <Spark x={10} y={40} s={3.4} fill="#a5f3fc" />
        </g>
      );
      break;
    case 'crown':
      body = (
        <g>
          <path d="M7 45 L4.5 17 L19 30 L32 10 L45 30 L59.5 17 L57 45 Z" fill={`url(#${p}-gold)`} stroke="#9c5a00" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="5" cy="14.5" r="4.6" fill={`url(#${p}-red)`} stroke="#fff3b0" strokeWidth="1.5" />
          <circle cx="32" cy="7.5" r="5" fill={`url(#${p}-cyan)`} stroke="#fff3b0" strokeWidth="1.5" />
          <circle cx="59" cy="14.5" r="4.6" fill={`url(#${p}-violet)`} stroke="#fff3b0" strokeWidth="1.5" />
          <path d="M32 21 L37.5 30.5 L32 40 L26.5 30.5 Z" fill={`url(#${p}-red)`} stroke="#fff3b0" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="16" cy="37" r="3.2" fill="#38e1ff" stroke="#fff3b0" strokeWidth="1" />
          <circle cx="48" cy="37" r="3.2" fill="#ff4fa3" stroke="#fff3b0" strokeWidth="1" />
          <rect x="7" y="45" width="50" height="8.6" rx="4" fill={`url(#${p}-gold-h)`} stroke="#9c5a00" strokeWidth="1.7" />
          {[17, 32, 47].map((x) => (
            <circle key={x} cx={x} cy="49.3" r="2.2" fill="#7a4a00" />
          ))}
        </g>
      );
      break;
    case 'seven':
      body = (
        <g>
          <text x="32" y="55" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="58" fill="#ff2e63" opacity="0.4">7</text>
          <text
            x="32"
            y="53"
            textAnchor="middle"
            fontFamily={FONT}
            fontWeight="900"
            fontSize="58"
            fill={`url(#${p}-red)`}
            stroke="#ffe066"
            strokeWidth="2.4"
            strokeLinejoin="round"
          >
            7
          </text>
          <path d="M17 13 L45 13" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
          <Spark x={54} y={12} s={4.6} fill="#ffe066" />
          <Spark x={9} y={48} s={3.6} fill="#ffffff" />
        </g>
      );
      break;
    case 'wild':
      body = (
        <g>
          <path d="M4 22 L14 17 L14 45 L4 40 Z" fill={`url(#${p}-violet)`} stroke="#3b1470" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M60 22 L50 17 L50 45 L60 40 Z" fill={`url(#${p}-violet)`} stroke="#3b1470" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="9" y="15" width="46" height="32" rx="8" fill={`url(#${p}-dark)`} stroke={`url(#${p}-gold)`} strokeWidth="2.6" />
          {[15, 24, 32, 40, 49].map((x, i) => (
            <circle key={x} cx={x} cy="18.6" r="1.7" fill={i % 2 ? '#38e1ff' : '#ffe066'} />
          ))}
          <text
            x="32"
            y="41"
            textAnchor="middle"
            fontFamily={FONT}
            fontWeight="900"
            fontSize="19"
            letterSpacing="1"
            fill={`url(#${p}-rainbow)`}
            stroke="#ffffff"
            strokeWidth="0.7"
          >
            WILD
          </text>
          <Spark x={56} y={9} s={4.2} fill="#ffe066" />
          <Spark x={8} y={54} s={3.4} fill="#38e1ff" />
        </g>
      );
      break;
    case 'scatter':
      body = (
        <g>
          <path
            d="M32 3 L38.4 17.8 L54.5 19.2 L42.4 29.6 L46.2 45.2 L32 36.8 L17.8 45.2 L21.6 29.6 L9.5 19.2 L25.6 17.8 Z"
            fill={`url(#${p}-gold)`}
            stroke="#9c5a00"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M32 3 L38.4 17.8 L32 22.5 L25.6 17.8 Z" fill="#fff8cf" opacity="0.9" />
          <circle cx="32" cy="27" r="6.4" fill={`url(#${p}-red)`} stroke="#fff3b0" strokeWidth="1.5" />
          <path d="M32 22.6 L33.3 25.7 L36.6 26 L34 28.1 L34.9 31.3 L32 29.5 L29.1 31.3 L30 28.1 L27.4 26 L30.7 25.7 Z" fill="#ffe066" />
          <rect x="7" y="46" width="50" height="13.5" rx="6.7" fill={`url(#${p}-red)`} stroke="#ffe066" strokeWidth="1.8" />
          <text x="32" y="56.2" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="9.6" letterSpacing="0.6" fill="#ffffff">
            SCATTER
          </text>
          <Spark x={57} y={9} s={4} fill="#ffffff" />
        </g>
      );
      break;
    default:
      body = (
        <g>
          <path
            d="M32 5 L39.4 22.4 L58 24 L44 36.4 L48.2 54.6 L32 44.8 L15.8 54.6 L20 36.4 L6 24 L24.6 22.4 Z"
            fill={`url(#${p}-gold)`}
            stroke="#9c5a00"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>
      );
  }

  return (
    <svg viewBox="0 0 64 64" className="slot-symbol-svg" aria-hidden="true" focusable="false">
      <Defs p={p} />
      <ellipse cx="32" cy="59" rx="19" ry="3.6" fill="#000" opacity="0.35" />
      {body}
    </svg>
  );
}

/* ============================================================
   FACCIA MONETA (Testa / Croce)
   ============================================================ */

export function CoinFace({ side }: { side: 'T' | 'C' }) {
  const p = useUid();
  const reeds = Array.from({ length: 48 }, (_, i) => i * 7.5);

  return (
    <svg viewBox="0 0 100 100" className="coin-face-svg" role="img" aria-label={side === 'T' ? 'Testa' : 'Croce'} focusable="false">
      <Defs p={p} />
      <circle cx="50" cy="52" r="46" fill="#000" opacity="0.35" />
      <circle cx="50" cy="50" r="46" fill={`url(#${p}-coin)`} stroke="#8a4d00" strokeWidth="2.2" />
      {reeds.map((a) => (
        <path
          key={a}
          d="M50 5.2 L50 10"
          stroke="#9c5a00"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.75"
          transform={`rotate(${a} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="39.5" fill="none" stroke="#b96a00" strokeWidth="1.8" />
      <circle cx="50" cy="50" r="37" fill="none" stroke="#fff3b0" strokeWidth="1.3" opacity="0.85" />
      {side === 'T' ? (
        <g>
          {/* corona sopra il profilo */}
          <path d="M34 24 L32.5 14.5 L41 19.5 L47 11 L52 19.5 L59.5 14.5 L58 24 Z" fill={`url(#${p}-gold-h)`} stroke="#8a4d00" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="47" cy="9.6" r="2.6" fill={`url(#${p}-red)`} stroke="#fff3b0" strokeWidth="1" />
          {/* profilo classico in rilievo */}
          <path
            d="M60 22 Q47 16.5 38.5 25 Q34 29.5 33.5 35 L29.5 43.5 L34.5 45.5 L32.8 50 L36.8 52 Q35.6 57.5 40.5 59.5 L41.5 68 L57 68 L56 59 Q65 55 67 44.5 Q68.5 31 60 22 Z"
            fill="#c47b12"
            stroke="#7a4a00"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M60 22 Q47 16.5 38.5 25 Q52 21 60 27 Q66 34 64.5 46 Q63 55 56 59 L57 68 L61 68 Q67 58 68 45 Q68.5 30 60 22 Z"
            fill="#8a4d00"
            opacity="0.45"
          />
          <path d="M40 28 Q48 22.5 57 26" fill="none" stroke="#ffe9a8" strokeWidth="2.6" strokeLinecap="round" opacity="0.9" />
          <circle cx="43" cy="40" r="1.7" fill="#5c3400" />
          <path d="M39.5 36.5 Q43 34.8 46.5 36.2" fill="none" stroke="#7a4a00" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M36.5 54.5 Q40 56.5 43.5 54.8" fill="none" stroke="#7a4a00" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="54" cy="45" r="3.4" fill="none" stroke="#7a4a00" strokeWidth="1.7" />
          <path d="M38 68 L62 68 L66 76 L34 76 Z" fill="#a35e00" stroke="#7a4a00" strokeWidth="1.5" strokeLinejoin="round" />
          {/* rami d'alloro */}
          <path d="M22 66 Q16 50 21 34" fill="none" stroke="#8a4d00" strokeWidth="2.2" strokeLinecap="round" />
          {[38, 46, 54, 62].map((y, i) => (
            <ellipse key={y} cx={19.5 - (i % 2)} cy={y} rx="4.4" ry="2.1" fill="#b96a00" stroke="#7a4a00" strokeWidth="0.8" transform={`rotate(-38 19 ${y})`} />
          ))}
          <path d="M78 66 Q84 50 79 34" fill="none" stroke="#8a4d00" strokeWidth="2.2" strokeLinecap="round" />
          {[38, 46, 54, 62].map((y, i) => (
            <ellipse key={y} cx={80.5 + (i % 2)} cy={y} rx="4.4" ry="2.1" fill="#b96a00" stroke="#7a4a00" strokeWidth="0.8" transform={`rotate(38 81 ${y})`} />
          ))}
          <text x="50" y="87.5" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="10.5" letterSpacing="3.5" fill="#7a4a00">
            TESTA
          </text>
        </g>
      ) : (
        <g>
          {/* croce ornamentale in rilievo */}
          <path
            d="M43 16 L57 16 L54.5 34 L72 31.5 L72 45.5 L54.5 43 L57 68 L43 68 L45.5 43 L28 45.5 L28 31.5 L45.5 34 Z"
            fill="#c47b12"
            stroke="#7a4a00"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M46.5 19 L53.5 19 L52 36.5 L68.5 34.8 L68.5 42.2 L52 40.5 L53.5 65 L46.5 65 L48 40.5 L31.5 42.2 L31.5 34.8 L48 36.5 Z"
            fill={`url(#${p}-gold)`}
            opacity="0.9"
          />
          <path d="M50 21 L50 62 M34 38.5 L66 38.5" stroke="#fff3b0" strokeWidth="1.6" opacity="0.65" />
          {[[50, 16], [72, 38.5], [50, 68], [28, 38.5]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill={`url(#${p}-gold-h)`} stroke="#7a4a00" strokeWidth="1.1" />
          ))}
          {/* gemma centrale */}
          <path d="M50 29 L58.5 38.5 L50 48 L41.5 38.5 Z" fill={`url(#${p}-cyan)`} stroke="#0369a1" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M41.5 38.5 L58.5 38.5 M50 29 L46 38.5 L50 48 M50 29 L54 38.5 L50 48" fill="none" stroke="#e0fbff" strokeWidth="1.2" />
          <Spark x={64} y={24} s={4.4} fill="#ffffff" />
          <text x="50" y="87.5" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="10.5" letterSpacing="3.5" fill="#7a4a00">
            CROCE
          </text>
        </g>
      )}
      <ellipse cx="34" cy="22" rx="15" ry="7.5" fill="#ffffff" opacity="0.32" transform="rotate(-28 34 22)" />
    </svg>
  );
}

/* ============================================================
   LAMPADINE MARQUEE + MONETE FLUTTUANTI
   ============================================================ */

export function Bulbs({ count = 14 }: { count?: number }) {
  return (
    <span className="bulbs" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          className="bulb"
          style={{ animationDelay: `${(i % 2) * 0.45}s` } satisfies CSSProperties}
        />
      ))}
    </span>
  );
}

const FLOAT_LEFT = [3, 12, 21, 30, 39, 48, 57, 66, 74, 82, 84, 7, 35, 62, 80];
const FLOAT_DELAY = [0, -2.4, -5.1, -1.2, -6.8, -3.6, -8.2, -0.7, -4.5, -7.3, -2.9, -5.9, -1.8, -6.1, -3.1];
const FLOAT_DURATION = [9, 11.5, 8.2, 12.4, 10.1, 8.8, 13, 9.6, 11, 8.5, 12, 10.6, 9.2, 11.8, 8.9];
const FLOAT_SIZE = [26, 18, 34, 20, 28, 16, 32, 22, 27, 19, 30, 17, 24, 21, 29];

export function FloatingCoins({ count = 10 }: { count?: number }) {
  const p = useUid();
  return (
    <div className="floating-coins" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const k = i % FLOAT_LEFT.length;
        const style: CSSProperties = {
          left: `${FLOAT_LEFT[k]}%`,
          animationDelay: `${FLOAT_DELAY[k]}s`,
          animationDuration: `${FLOAT_DURATION[k]}s`,
          fontSize: `${FLOAT_SIZE[k]}px`,
        };
        return (
          <span key={i} className="float-coin" style={style}>
            <svg width="1em" height="1em" viewBox="0 0 48 48" focusable="false">
              <Defs p={`${p}f${i}`} />
              <circle cx="24" cy="24" r="21" fill={`url(#${p}f${i}-coin)`} stroke="#9c5a00" strokeWidth="2.2" />
              <circle cx="24" cy="24" r="16.4" fill="none" stroke="#b96a00" strokeWidth="2.4" strokeDasharray="3 2.4" />
              <text x="24" y="32.5" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="21" fill="#8a4d00">
                7
              </text>
              <ellipse cx="16" cy="13" rx="6.4" ry="3.4" fill="#fff" opacity="0.5" transform="rotate(-28 16 13)" />
            </svg>
          </span>
        );
      })}
    </div>
  );
}

/* ============================================================
   PORTA CAVEAU (cassaforte)
   - .vault-svg-door   : ruota in 3D (cerniera a sinistra) quando aperta
   - .vault-svg-wheel  : maniglione che gira quando aperta / in movimento
   - .vault-svg-bolts  : chiavistelli radiali che si ritraggono da aperta
   - .vault-svg-lights : 3 spie (rosse chiusa / verdi aperta)
   Props phase/lights/boltsIn/wheelDeg guidano la sequenza a fasi;
   tutte le animazioni vivono in styles.css (niente <style> inline).
   ============================================================ */

export type VaultPhaseArt = 'locked' | 'unlocking' | 'opening' | 'open' | 'closing' | 'locking';

export function VaultArt({ open, busy, phase, lights, boltsIn, wheelDeg }: {
  open: boolean;
  busy: boolean;
  /** Fase corrente: guida animazioni porta (overshoot/sbattuta) via CSS. */
  phase?: VaultPhaseArt;
  /** Spie verdi accese 0-3 (le altre rosse). Default: 3 se open, 0 se chiusa. */
  lights?: number;
  /** Chiavistelli ritratti (default: segue open). Ritrazione CSS sfalsata. */
  boltsIn?: boolean;
  /** Rotazione cumulativa maniglione in gradi (default: 720 se open). */
  wheelDeg?: number;
}) {
  const p = useUid();
  const boltAngles = [0, 45, 90, 135, 180, 225, 270, 315];
  const rivetAngles = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const spokeAngles = [0, 60, 120, 180, 240, 300];
  const greenLights = lights ?? (open ? 3 : 0);
  const boltsRetracted = boltsIn ?? open;
  const wheelRotation = wheelDeg ?? (open ? 720 : 0);

  return (
    <svg
      viewBox="0 0 120 120"
      className={`vault-svg ${open ? 'vault-svg-open' : ''} ${busy ? 'vault-svg-busy' : ''} ${phase ? `vault-svg-phase-${phase}` : ''}`}
      role="img"
      aria-label={open ? 'Cassaforte aperta' : 'Cassaforte chiusa'}
      focusable="false"
    >
      <Defs p={p} />

      {/* telaio esterno fisso: anello circolare coerente con l'interno */}
      <circle cx="60" cy="60" r="57.5" fill="none" stroke="#0b1220" strokeWidth="2.4" />
      <circle cx="60" cy="60" r="54" fill="none" stroke={`url(#${p}-steel)`} strokeWidth="7" />
      <circle cx="60" cy="60" r="50.5" fill="none" stroke="#ffd23f" strokeOpacity="0.85" strokeWidth="1.6" />
      <circle cx="60" cy="60" r="49.2" fill="none" stroke="#000000" strokeOpacity="0.45" strokeWidth="2.2" />
      {rivetAngles.map((a) => (
        <g key={a}>
          <circle
            cx={60 + 54.6 * Math.cos((a * Math.PI) / 180)}
            cy={60 + 54.6 * Math.sin((a * Math.PI) / 180)}
            r="2.3"
            fill={`url(#${p}-silver)`}
            stroke="#1e293b"
            strokeWidth="0.8"
          />
          <circle
            cx={59.3 + 54.6 * Math.cos((a * Math.PI) / 180)}
            cy={59.3 + 54.6 * Math.sin((a * Math.PI) / 180)}
            r="0.8"
            fill="#ffffff"
            opacity="0.85"
          />
        </g>
      ))}
      {/* cerniere */}
      <rect x="2.5" y="34" width="9" height="15" rx="3.5" fill={`url(#${p}-gold-h)`} stroke="#7a4a00" strokeWidth="1.3" />
      <rect x="2.5" y="71" width="9" height="15" rx="3.5" fill={`url(#${p}-gold-h)`} stroke="#7a4a00" strokeWidth="1.3" />
      <circle cx="7" cy="41.5" r="2" fill="#7a4a00" />
      <circle cx="7" cy="78.5" r="2" fill="#7a4a00" />

      {/* porta corazzata (ruota in 3D da aperta, cerniera a sinistra) */}
      <g
        className="vault-svg-door"
        style={{ transformBox: 'fill-box', transformOrigin: 'left center' } satisfies CSSProperties}
      >
        {/* spessore/bordo: disco scuro leggermente spostato, visibile da aperta */}
        <circle cx="58.2" cy="60" r="50" fill="#111827" stroke="#000000" strokeWidth="1.6" />
        <circle cx="60" cy="60" r="50" fill={`url(#${p}-steel)`} stroke="#0b1220" strokeWidth="2.2" />
        <circle cx="60" cy="60" r="45.5" fill={`url(#${p}-dark)`} stroke={`url(#${p}-gold)`} strokeWidth="2.4" />
        {/* faccia interna: anelli e nervature simmetriche, leggibili anche
            specchiate quando la porta è aperta oltre i 90° */}
        <circle cx="60" cy="60" r="41" fill="none" stroke="#8d9bb3" strokeOpacity="0.45" strokeWidth="1.4" strokeDasharray="4 3.4" />
        <circle cx="60" cy="60" r="36.5" fill="none" stroke="#ffd23f" strokeOpacity="0.28" strokeWidth="3.2" />
        {boltAngles.map((a) => (
          <path
            key={`rib-${a}`}
            d="M60 60 L60 24"
            stroke="#8d9bb3"
            strokeOpacity="0.22"
            strokeWidth="3.4"
            strokeLinecap="round"
            transform={`rotate(${a + 22.5} 60 60)`}
          />
        ))}
        <ellipse cx="40" cy="30" rx="24" ry="11" fill="#ffffff" opacity="0.13" transform="rotate(-28 40 30)" />
        <ellipse cx="84" cy="94" rx="18" ry="8" fill="#38e1ff" opacity="0.1" transform="rotate(-28 84 94)" />

        {/* chiavistelli radiali: translate verso il centro (radiale vero,
            il gruppo è ruotato), sfalsati con transition-delay per indice */}
        <g className="vault-svg-bolts">
          {boltAngles.map((a, i) => (
            <g key={a} transform={`rotate(${a} 60 60)`}>
              <g
                className={`vault-bolt ${boltsRetracted ? 'vault-bolt-in' : ''}`}
                style={{ transitionDelay: `${(boltsRetracted ? i : 7 - i) * 60}ms` }}
              >
                <rect x="55.4" y="8.5" width="9.2" height="15" rx="3" fill={`url(#${p}-silver)`} stroke="#1e293b" strokeWidth="1.2" />
                <rect x="57.6" y="10.5" width="3" height="11" rx="1.5" fill="#ffffff" opacity="0.65" />
                <circle cx="60" cy="20.5" r="1.9" fill="#334155" />
              </g>
            </g>
          ))}
        </g>

        {/* anello interno con tacche */}
        {rivetAngles.map((a) => (
          <path
            key={a}
            d="M60 21.5 L60 25.5"
            stroke="#ffd94d"
            strokeOpacity="0.65"
            strokeWidth="2"
            strokeLinecap="round"
            transform={`rotate(${a} 60 60)`}
          />
        ))}

        {/* maniglione a ruota dorato: rotazione cumulativa ±720° */}
        <g
          className="vault-svg-wheel"
          style={{
            transformBox: 'fill-box',
            transformOrigin: 'center',
            transform: `rotate(${wheelRotation}deg)`,
          } satisfies CSSProperties}
        >
          {spokeAngles.map((a) => (
            <g key={a} transform={`rotate(${a} 60 60)`}>
              <rect x="57.4" y="33" width="5.2" height="27" rx="2.6" fill={`url(#${p}-gold)`} stroke="#8a4d00" strokeWidth="1" />
              <circle cx="60" cy="32.5" r="4.6" fill={`url(#${p}-gold-h)`} stroke="#8a4d00" strokeWidth="1.2" />
              <ellipse cx="58.4" cy="30.8" rx="1.7" ry="1.1" fill="#fff" opacity="0.75" />
            </g>
          ))}
          <circle cx="60" cy="60" r="25.5" fill="none" stroke={`url(#${p}-gold)`} strokeWidth="5.4" />
          <circle cx="60" cy="60" r="25.5" fill="none" stroke="#fff3b0" strokeWidth="1.6" strokeDasharray="10 150" strokeLinecap="round" opacity="0.9" />
          <circle cx="60" cy="60" r="10.5" fill={`url(#${p}-gold)`} stroke="#8a4d00" strokeWidth="1.8" />
          <circle cx="60" cy="60" r="6.4" fill={`url(#${p}-dark)`} stroke="#ffe9a8" strokeWidth="1.3" />
          <path d="M60 55.4 L61.5 58.9 L65.2 59.1 L62.3 61.3 L63.2 64.9 L60 62.9 L56.8 64.9 L57.7 61.3 L54.8 59.1 L58.5 58.9 Z" fill="#ffd94d" />
        </g>

        {/* spie di stato: verdi accese per indice, le altre rosse */}
        <g className="vault-svg-lights">
          <rect x="42" y="94.5" width="36" height="11" rx="5.5" fill="#0b1220" stroke="#8d9bb3" strokeOpacity="0.6" strokeWidth="1.1" />
          {[50, 60, 70].map((x, i) => {
            const on = i < greenLights;
            return (
              <g key={x} className={`vault-light vault-light-${i + 1} ${on ? 'vault-light-on' : 'vault-light-off'}`}>
                <circle cx={x} cy="100" r="4.8" fill={on ? '#2ee66b' : '#ff3b4e'} opacity={on ? 0.4 : 0.25} />
                <circle
                  cx={x} cy="100" r="3.1"
                  fill={on ? '#2ee66b' : '#ff3b4e'}
                  stroke={on ? '#baffd9' : '#ffc2c9'}
                  strokeWidth="1"
                  style={{ transition: 'fill 0.25s ease, stroke 0.25s ease' }}
                />
                <circle cx={x - 1} cy="98.9" r="1" fill="#ffffff" opacity="0.9" />
              </g>
            );
          })}
        </g>
      </g>
    </svg>
  );
}

/* ============================================================
   LOGO INTERNO: moneta oro col 7 (mai il logo dedicato)
   ============================================================ */

export function LogoCoin({ size = 64, className }: { size?: number; className?: string }) {
  const p = useUid();
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={`logo-coin ${className ?? ''}`}
      role="img" aria-label="DRUMS LUCK" focusable="false">
      <Defs p={p} />
      <circle cx="50" cy="50" r="47" fill={`url(#${p}-coin)`} stroke="#a85f00" strokeWidth="3" />
      <circle cx="50" cy="50" r="40" fill="none" stroke="#a85f00" strokeWidth="2.4" strokeDasharray="4 3.2" />
      <circle cx="50" cy="50" r="35" fill="none" stroke="#fff3c4" strokeWidth="1.6" opacity="0.9" />
      <text x="50" y="69" textAnchor="middle" fontFamily={FONT} fontSize="52" fill="#d90429"
        stroke="#7f0d24" strokeWidth="1.2">7</text>
      <Spark x={24} y={26} s={6} fill="#ff2e9a" />
      <Spark x={78} y={30} s={5} fill="#22d3ee" />
      <Spark x={74} y={74} s={4.4} fill="#ff2e9a" />
      <ellipse cx="34" cy="20" rx="15" ry="7" fill="#fff" opacity="0.45" transform="rotate(-24 34 20)" />
    </svg>
  );
}
