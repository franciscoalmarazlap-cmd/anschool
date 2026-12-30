import type { Forma } from '../engine/types';

function Ventanas({ x0, x1, y0, y1, n, lit }: { x0: number; x1: number; y0: number; y1: number; n: number; lit: string }) {
  const ancho = x1 - x0;
  const cols = Math.max(1, Math.floor(ancho / 6));
  const filas = Math.max(1, Math.floor((y1 - y0) / 7));
  const paso = ancho / cols;
  const out = [];
  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < cols; c++) {
      const on = (c * 7 + f * 3 + n * 5) % 3 !== 0;
      out.push(<rect key={`${f}-${c}`} x={x0 + c * paso + paso / 2 - 1.5} y={y0 + f * 7 + 1} width={3} height={4} rx={0.5} fill={on ? lit : '#0b1220'} opacity={on ? 0.92 : 0.8} />);
    }
  }
  return <g>{out}</g>;
}

export function EdificioArte({ forma, color, nivel, w, h }: { forma: Forma; color: string; nivel: number; w: number; h: number }) {
  const n = Math.min(4, Math.max(1, nivel));
  const lit = n === 4 ? '#fde68a' : n === 3 ? '#a5f3fc' : '#fef3c7';
  const hw = w / 2;
  const cuerpo = (x: number, y: number, ww: number, hh: number) => (
    <g>
      <rect x={x} y={y} width={ww} height={hh} rx={1.5} fill={color} />
      <rect x={x} y={y} width={ww} height={hh} rx={1.5} fill="url(#edVidrio)" stroke="#fff" strokeOpacity={0.45} strokeWidth={0.7} />
      <rect x={x} y={y} width={ww} height={2.6} rx={1.3} fill="#fff" opacity={0.4} />
    </g>
  );
  return (
    <g>
      <ellipse cx={0} cy={1.5} rx={hw + 6} ry={3.2} fill="#000" opacity={0.5} />
      <ellipse cx={0} cy={0.5} rx={hw + 4} ry={2.2} fill={lit} opacity={0.14} />
      {n === 1 ? (
        <g>
          {cuerpo(-hw, -h * 0.68, w, h * 0.68)}
          <path d={`M ${-hw - 2} ${-h * 0.68} L 0 ${-h} L ${hw + 2} ${-h * 0.68} Z`} fill="#0f172a" stroke={color} strokeWidth={1} strokeLinejoin="round" />
          <path d={`M ${-hw - 2} ${-h * 0.68} L 0 ${-h} L ${hw + 2} ${-h * 0.68} Z`} fill="url(#edCielo)" />
          <rect x={-3} y={-7} width={6} height={7} rx={1} fill="#0b1220" />
          <rect x={-3} y={-7} width={6} height={1.4} fill={lit} opacity={0.8} />
          <Ventanas x0={-hw + 3} x1={-4} y0={-h * 0.6} y1={-8} n={n} lit={lit} />
          <Ventanas x0={4} x1={hw - 3} y0={-h * 0.6} y1={-8} n={n + 1} lit={lit} />
          <circle cx={0} cy={-h * 0.82} r={2} fill={lit} opacity={0.95} />
        </g>
      ) : (
        <g>
          {n >= 3 ? cuerpo(-hw * 0.62, -h, w * 0.62, h * 0.34) : null}
          {cuerpo(-hw, n >= 3 ? -h * 0.72 : -h, w, n >= 3 ? h * 0.72 : h)}
          <Ventanas x0={-hw + 3} x1={hw - 3} y0={n >= 3 ? -h * 0.7 : -h + 5} y1={-5} n={n} lit={lit} />
          {n >= 3 ? <Ventanas x0={-hw * 0.62 + 3} x1={hw * 0.62 - 3} y0={-h + 4} y1={-h * 0.72 - 3} n={n + 2} lit={lit} /> : null}
          <rect x={-3.5} y={-6} width={7} height={6} rx={1} fill="#0b1220" />
          <rect x={-3.5} y={-6} width={7} height={1.3} fill={lit} opacity={0.85} />
          {n === 2 ? (
            <g>
              <rect x={-hw + 3} y={-h - 3} width={7} height={3} rx={0.8} fill="#94a3b8" />
              <rect x={hw - 11} y={-h - 2} width={5} height={2} rx={0.8} fill="#64748b" />
            </g>
          ) : null}
        </g>
      )}
      {n >= 3 && forma === 'torre' ? <line x1={0} y1={-h} x2={0} y2={-h - (n === 4 ? 12 : 6)} stroke="#d1d5db" strokeWidth={1.3} /> : null}
      {n >= 3 && forma === 'cuadrada' ? (
        <g>
          <rect x={-hw * 0.3} y={-h - 3} width={w * 0.3} height={3} fill="#475569" />
          <circle cx={0} cy={-h - 0.5} r={0.01} fill="none" />
          <circle cx={hw * 0.3} cy={-h - 5} r={2.4} fill="none" stroke="#fde68a" strokeWidth={0.8} />
        </g>
      ) : null}
      {n >= 3 && forma === 'rectangular' ? <path d={`M ${-hw * 0.4} ${-h} A ${hw * 0.4} ${hw * 0.3} 0 0 1 ${hw * 0.4} ${-h} Z`} fill="url(#edCielo)" stroke="#e5e7eb" strokeWidth={0.8} /> : null}
      {n === 4 ? (
        <g>
          <circle cx={0} cy={forma === 'torre' ? -h - 14 : -h - 7} r={7} fill="#fbbf24" opacity={0.18} />
          <circle cx={0} cy={forma === 'torre' ? -h - 14 : -h - 7} r={2.4} fill="#fbbf24" />
          <rect x={-hw - 1.5} y={-h * 0.72} width={1.5} height={h * 0.72} fill="#fde68a" opacity={0.5} />
          <rect x={hw} y={-h * 0.72} width={1.5} height={h * 0.72} fill="#fde68a" opacity={0.5} />
        </g>
      ) : null}
    </g>
  );
}
