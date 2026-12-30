import s from '../juegos.module.css';

export interface Pt {
  x: number;
  y: number;
}

export const SERP_COLORES: Array<{ base: string; claro: string; oscuro: string }> = [
  { base: '#16a34a', claro: '#86efac', oscuro: '#14532d' },
  { base: '#dc2626', claro: '#fca5a5', oscuro: '#7f1d1d' },
  { base: '#7c3aed', claro: '#c4b5fd', oscuro: '#4c1d95' },
  { base: '#0891b2', claro: '#67e8f9', oscuro: '#164e63' },
  { base: '#ca8a04', claro: '#fde047', oscuro: '#713f12' }
];

export function TableroDefs() {
  return (
    <defs>
      <linearGradient id="sbMarco" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fbbf24" />
        <stop offset="0.5" stopColor="#b45309" />
        <stop offset="1" stopColor="#fde68a" />
      </linearGradient>
      <linearGradient id="sbBrillo" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.22" />
        <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.14" />
      </linearGradient>
      <linearGradient id="sbMadera" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#78350f" />
        <stop offset="0.45" stopColor="#d97706" />
        <stop offset="1" stopColor="#92400e" />
      </linearGradient>
      <linearGradient id="sbOro" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fef3c7" />
        <stop offset="0.5" stopColor="#fbbf24" />
        <stop offset="1" stopColor="#b45309" />
      </linearGradient>
      <radialGradient id="sbEsfera" cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
        <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.15" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.42" />
      </radialGradient>
      <linearGradient id="sbCuerpo" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.4" />
        <stop offset="0.35" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.38" />
      </linearGradient>
      <radialGradient id="sbHalo">
        <stop offset="0" stopColor="#fde68a" stopOpacity="0.95" />
        <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

export function Casilla({ n, x, y, par, tipo }: { n: number; x: number; y: number; par: boolean; tipo: 'normal' | 'escalera' | 'serpiente' | 'meta' }) {
  const h = 205 + ((n * 1.55) % 150);
  const tinte = tipo === 'escalera' ? 'hsl(43 95% 55% / 0.3)' : tipo === 'serpiente' ? 'hsl(0 80% 55% / 0.26)' : tipo === 'meta' ? 'hsl(43 100% 60% / 0.4)' : `hsl(${h} 70% 55% / ${par ? 0.12 : 0.06})`;
  return (
    <g>
      <rect x={x + 0.3} y={y + 0.3} width="9.4" height="9.4" rx="1.4" fill={par ? 'var(--card-2)' : 'var(--card)'} />
      <rect x={x + 0.3} y={y + 0.3} width="9.4" height="9.4" rx="1.4" fill={tinte} />
      <rect x={x + 0.3} y={y + 0.3} width="9.4" height="9.4" rx="1.4" fill="url(#sbBrillo)" stroke="var(--line)" strokeWidth="0.18" />
      <text x={x + 1.2} y={y + 3.4} fontSize="2.7" fill="var(--muted)" fontWeight="800" opacity="0.9">
        {n}
      </text>
    </g>
  );
}

export function Meta({ x, y }: { x: number; y: number }) {
  const cx = x + 5;
  const cy = y + 6;
  return (
    <g>
      <circle cx={cx} cy={cy} r="4.2" fill="url(#sbHalo)" opacity="0.8" />
      <path d={`M ${cx - 2.4} ${cy - 2.6} h 4.8 v 2.2 a 2.4 2.4 0 0 1 -4.8 0 z`} fill="url(#sbOro)" stroke="#92400e" strokeWidth="0.25" />
      <path d={`M ${cx - 2.4} ${cy - 2} h -1.4 a 1.5 1.5 0 0 0 1.6 2.4 M ${cx + 2.4} ${cy - 2} h 1.4 a 1.5 1.5 0 0 1 -1.6 2.4`} fill="none" stroke="#d97706" strokeWidth="0.35" strokeLinecap="round" />
      <rect x={cx - 0.35} y={cy + 1.8} width="0.7" height="1.2" fill="#b45309" />
      <rect x={cx - 1.5} y={cy + 2.9} width="3" height="0.8" rx="0.3" fill="url(#sbOro)" stroke="#92400e" strokeWidth="0.15" />
    </g>
  );
}

export function Marco() {
  return (
    <g>
      <rect x="0.15" y="0.15" width="99.7" height="99.7" rx="1.8" fill="none" stroke="url(#sbMarco)" strokeWidth="0.5" />
      <rect x="0" y="100" width="100" height="12" fill="var(--card-2)" opacity="0.7" />
      <path d="M 0 100.2 H 100" stroke="url(#sbMarco)" strokeWidth="0.35" />
    </g>
  );
}

export function Inicio() {
  return (
    <g transform="translate(9 0)">
      <path d="M 3 103.2 h 14 l 2.6 2.8 -2.6 2.8 h -14 z" fill="url(#sbOro)" stroke="#92400e" strokeWidth="0.25" />
      <text x="9.2" y="107.2" fontSize="2.8" fill="#451a03" fontWeight="900" textAnchor="middle">
        START
      </text>
    </g>
  );
}

export function EscaleraArte({ a, b }: { a: Pt; b: Pt }) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * 1.7;
  const ny = (dx / len) * 1.7;
  const peldanos = Math.max(2, Math.floor(len / 3.6));
  const rail = (sg: number) => `M ${a.x + nx * sg} ${a.y + ny * sg} L ${b.x + nx * sg} ${b.y + ny * sg}`;
  return (
    <g strokeLinecap="round">
      <g stroke="#000" opacity="0.22" transform="translate(0.6 0.8)">
        <path d={rail(1)} strokeWidth="1.1" />
        <path d={rail(-1)} strokeWidth="1.1" />
      </g>
      {Array.from({ length: peldanos }, (_, i) => {
        const t = (i + 0.5) / peldanos;
        const cx = a.x + dx * t;
        const cy = a.y + dy * t;
        return <path key={i} d={`M ${cx + nx} ${cy + ny} L ${cx - nx} ${cy - ny}`} stroke="#b45309" strokeWidth="0.75" />;
      })}
      <path d={rail(1)} stroke="url(#sbMadera)" strokeWidth="1" />
      <path d={rail(-1)} stroke="url(#sbMadera)" strokeWidth="1" />
      <path d={rail(1)} stroke="#fde68a" strokeWidth="0.25" opacity="0.7" />
      <path d={rail(-1)} stroke="#fde68a" strokeWidth="0.25" opacity="0.7" />
      <circle cx={b.x} cy={b.y} r="1.2" fill="#fde68a" opacity="0.8" />
      <circle cx={b.x} cy={b.y} r="2.6" fill="url(#sbHalo)" opacity="0.5" />
    </g>
  );
}

function curva(h: Pt, t: Pt, i: number): Array<{ x: number; y: number; w: number; nx: number; ny: number }> {
  const dx = t.x - h.x;
  const dy = t.y - h.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const ondas = Math.max(1, Math.round(len / 24));
  const amp = Math.min(5.2, len * 0.16) * (i % 2 === 0 ? 1 : -1);
  const N = 26;
  const pts = [];
  for (let k = 0; k <= N; k++) {
    const u = k / N;
    const off = amp * Math.sin(u * Math.PI * 2 * ondas) * Math.pow(Math.sin(Math.PI * u), 0.6);
    const w = 2.5 * (1 - u * 0.78) * (u < 0.08 ? 0.75 + u * 3 : 1);
    pts.push({ x: h.x + dx * u + nx * off, y: h.y + dy * u + ny * off, w, nx: 0, ny: 0 });
  }
  for (let k = 0; k <= N; k++) {
    const p0 = pts[Math.max(0, k - 1)];
    const p1 = pts[Math.min(N, k + 1)];
    const tx = p1.x - p0.x;
    const ty = p1.y - p0.y;
    const tl = Math.hypot(tx, ty) || 1;
    pts[k].nx = -ty / tl;
    pts[k].ny = tx / tl;
  }
  return pts;
}

export function SerpienteArte({ cabeza, cola, i }: { cabeza: Pt; cola: Pt; i: number }) {
  const col = SERP_COLORES[i % SERP_COLORES.length];
  const pts = curva(cabeza, cola, i);
  const izq = pts.map((p) => `${(p.x + p.nx * p.w).toFixed(2)} ${(p.y + p.ny * p.w).toFixed(2)}`);
  const der = pts.map((p) => `${(p.x - p.nx * p.w).toFixed(2)} ${(p.y - p.ny * p.w).toFixed(2)}`).reverse();
  const cuerpo = `M ${izq.join(' L ')} L ${der.join(' L ')} Z`;
  const vientre = `M ${pts.map((p) => `${(p.x + p.nx * p.w * 0.1).toFixed(2)} ${(p.y + p.ny * p.w * 0.1).toFixed(2)}`).join(' L ')}`;
  const p0 = pts[0];
  const p1 = pts[2];
  const ang = (Math.atan2(p0.y - p1.y, p0.x - p1.x) * 180) / Math.PI;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={cuerpo} fill="#000" opacity="0.22" transform="translate(0.5 0.7)" />
      <path d={cuerpo} fill={col.base} stroke={col.oscuro} strokeWidth="0.3" />
      <path d={vientre} fill="none" stroke={col.claro} strokeWidth="0.9" opacity="0.4" />
      {pts.map((p, k) =>
        k > 2 && k < pts.length - 1 && k % 3 === 0 ? (
          <circle key={k} cx={p.x} cy={p.y} r={Math.max(0.35, p.w * 0.36)} fill={k % 6 === 0 ? col.oscuro : col.claro} opacity="0.7" />
        ) : null
      )}
      <g transform={`translate(${p0.x} ${p0.y}) rotate(${ang})`}>
        <path d="M 2.2 0 L 4.8 -0.5 M 4.8 -0.5 L 5.8 -1.2 M 4.8 -0.5 L 5.8 0.2" stroke="#ef4444" strokeWidth="0.3" fill="none" />
        <ellipse cx="0.4" cy="0" rx="2.9" ry="2.3" fill={col.base} stroke={col.oscuro} strokeWidth="0.3" />
        <ellipse cx="0.2" cy="-0.7" rx="2" ry="0.9" fill="#fff" opacity="0.2" />
        <circle cx="0.9" cy="-1.1" r="0.7" fill="#fff" />
        <circle cx="0.9" cy="1.1" r="0.7" fill="#fff" />
        <circle cx="1.1" cy="-1.1" r="0.32" fill="#111827" />
        <circle cx="1.1" cy="1.1" r="0.32" fill="#111827" />
      </g>
    </g>
  );
}

export function FichaPieza({ color, numero, activa }: { color: string; numero: number; activa: boolean }) {
  return (
    <g>
      <ellipse cx="0.5" cy="2.7" rx="2.8" ry="1" fill="#000" opacity="0.35" />
      {activa ? <ellipse cx="0" cy="2.2" rx="3.6" ry="1.5" fill="none" stroke="#fde68a" strokeWidth="0.45" className={s.anillo} /> : null}
      <g className={activa ? s.rebota : undefined}>
        <path d="M -2.5 2.4 Q -2.6 1.4 -1.2 0.6 Q -0.6 -0.7 -0.9 -1.6 H 0.9 Q 0.6 -0.7 1.2 0.6 Q 2.6 1.4 2.5 2.4 Q 0 3.2 -2.5 2.4 Z" fill={color} stroke="#fff" strokeWidth="0.35" />
        <path d="M -2.5 2.4 Q -2.6 1.4 -1.2 0.6 Q -0.6 -0.7 -0.9 -1.6 H 0.9 Q 0.6 -0.7 1.2 0.6 Q 2.6 1.4 2.5 2.4 Q 0 3.2 -2.5 2.4 Z" fill="url(#sbCuerpo)" />
        <ellipse cx="0" cy="-1.5" rx="1.8" ry="0.5" fill={color} stroke="#fff" strokeWidth="0.25" />
        <circle cx="0" cy="-3.1" r="1.75" fill={color} stroke="#fff" strokeWidth="0.35" />
        <circle cx="0" cy="-3.1" r="1.75" fill="url(#sbEsfera)" />
        <text y="2" textAnchor="middle" fontSize="1.9" fontWeight="900" fill="#fff" stroke="#000" strokeOpacity="0.35" strokeWidth="0.25" paintOrder="stroke">
          {numero}
        </text>
      </g>
    </g>
  );
}

export function CasillaActiva({ x, y }: { x: number; y: number }) {
  return (
    <g pointerEvents="none">
      <rect x={x + 0.3} y={y + 0.3} width="9.4" height="9.4" rx="1.4" fill="#fde68a" className={s.brilloCasilla} />
      <rect x={x + 0.4} y={y + 0.4} width="9.2" height="9.2" rx="1.4" fill="none" stroke="#fbbf24" strokeWidth="0.55" className={s.brilloCasilla} />
    </g>
  );
}
