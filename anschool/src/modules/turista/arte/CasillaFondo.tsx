export function CasillaFondo({ x, y, w, h, color, elite, sel, pais }: { x: number; y: number; w: number; h: number; color: string; elite: boolean; sel: boolean; pais: boolean }) {
  return (
    <g>
      <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} rx={9} fill={elite ? 'url(#ttOro)' : 'url(#ttPlata)'} opacity={sel ? 1 : elite ? 0.95 : 0.55} />
      <rect x={x + 3.6} y={y + 3.6} width={w - 7.2} height={h - 7.2} rx={7.5} fill="url(#ttCelda)" />
      <rect x={x + 3.6} y={y + 3.6} width={w - 7.2} height={h - 7.2} rx={7.5} fill="url(#ttBrilloCelda)" stroke={sel ? '#ffffff' : color} strokeOpacity={sel ? 1 : 0.55} strokeWidth={sel ? 3 : 1.2} />
      {pais ? <rect x={x + 7} y={y + 7} width={w - 14} height={9} rx={3} fill={color} fillOpacity={0.9} /> : null}
      {pais ? <rect x={x + 7} y={y + 7} width={w - 14} height={4} rx={2} fill="#ffffff" fillOpacity={0.22} /> : null}
      {elite ? (
        <g fill="#fde68a" fillOpacity={0.9}>
          <circle cx={x + 8} cy={y + 8} r={1.6} />
          <circle cx={x + w - 8} cy={y + 8} r={1.6} />
          <circle cx={x + 8} cy={y + h - 8} r={1.6} />
          <circle cx={x + w - 8} cy={y + h - 8} r={1.6} />
        </g>
      ) : null}
    </g>
  );
}
