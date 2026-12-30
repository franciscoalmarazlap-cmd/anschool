import s from '../juegos.module.css';

const BRILLOS = [
  [8, 12, 1.4],
  [22, 6, 1],
  [38, 16, 1.2],
  [62, 8, 1.1],
  [78, 14, 1.5],
  [92, 7, 1],
  [14, 34, 0.9],
  [88, 36, 1.1]
];

export function EscenarioPodio() {
  return (
    <svg className="pointer-events-none absolute inset-0 -z-10 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="pdFondo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6366f1" stopOpacity="0.28" />
          <stop offset="0.6" stopColor="#a855f7" stopOpacity="0.1" />
          <stop offset="1" stopColor="#f59e0b" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id="pdHaz" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fde68a" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#pdFondo)" />
      <g className={s.rayos}>
        <path d="M 30 0 L 46 70 L 14 70 Z" fill="url(#pdHaz)" />
        <path d="M 50 0 L 66 78 L 34 78 Z" fill="url(#pdHaz)" />
        <path d="M 70 0 L 86 70 L 54 70 Z" fill="url(#pdHaz)" />
      </g>
      {BRILLOS.map(([x, y, r], i) => (
        <path key={i} d={`M ${x} ${y - r * 2} L ${x + r * 0.5} ${y - r * 0.5} L ${x + r * 2} ${y} L ${x + r * 0.5} ${y + r * 0.5} L ${x} ${y + r * 2} L ${x - r * 0.5} ${y + r * 0.5} L ${x - r * 2} ${y} L ${x - r * 0.5} ${y - r * 0.5} Z`} fill="#fde68a" opacity="0.7" />
      ))}
    </svg>
  );
}

export function Trofeo({ tam = 44 }: { tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 48 48" aria-hidden="true" className="mx-auto">
      <defs>
        <linearGradient id="trOro" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fef3c7" />
          <stop offset="0.45" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="45" rx="13" ry="2.2" fill="#000" opacity="0.25" />
      <path d="M 14 8 H 34 V 20 A 10 10 0 0 1 14 20 Z" fill="url(#trOro)" stroke="#92400e" strokeWidth="1" />
      <path d="M 14 12 H 7 A 6 6 0 0 0 15 22 M 34 12 H 41 A 6 6 0 0 1 33 22" fill="none" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 18 10 V 20 A 6 6 0 0 0 20 24" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
      <rect x="21.5" y="28" width="5" height="8" fill="url(#trOro)" stroke="#92400e" strokeWidth="0.8" />
      <rect x="15" y="36" width="18" height="6" rx="1.5" fill="url(#trOro)" stroke="#92400e" strokeWidth="0.9" />
      <path d="M 24 12.5 L 25.6 16.2 L 29.5 16.5 L 26.5 19 L 27.4 22.8 L 24 20.8 L 20.6 22.8 L 21.5 19 L 18.5 16.5 L 22.4 16.2 Z" fill="#fff7ed" opacity="0.9" />
    </svg>
  );
}

const MEDALLAS: Record<number, { a: string; b: string; borde: string; cinta: string }> = {
  1: { a: '#fef3c7', b: '#f59e0b', borde: '#92400e', cinta: '#ef4444' },
  2: { a: '#f8fafc', b: '#94a3b8', borde: '#475569', cinta: '#3b82f6' },
  3: { a: '#fed7aa', b: '#c2410c', borde: '#7c2d12', cinta: '#22c55e' }
};

export function Medalla({ puesto }: { puesto: number }) {
  const m = MEDALLAS[puesto];
  if (!m) return <span className="text-lg font-black text-white">{puesto}</span>;
  return (
    <svg width="30" height="34" viewBox="0 0 30 34" aria-hidden="true">
      <defs>
        <radialGradient id={`md${puesto}`} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor={m.a} />
          <stop offset="1" stopColor={m.b} />
        </radialGradient>
      </defs>
      <path d="M 7 0 L 15 13 L 11 15 L 3 2 Z" fill={m.cinta} />
      <path d="M 23 0 L 15 13 L 19 15 L 27 2 Z" fill={m.cinta} opacity="0.85" />
      <circle cx="15" cy="23" r="10" fill={`url(#md${puesto})`} stroke={m.borde} strokeWidth="1.4" />
      <circle cx="15" cy="23" r="7" fill="none" stroke={m.borde} strokeOpacity="0.35" strokeWidth="0.8" />
      <text x="15" y="27" textAnchor="middle" fontSize="11" fontWeight="900" fill={m.borde}>
        {puesto}
      </text>
    </svg>
  );
}
