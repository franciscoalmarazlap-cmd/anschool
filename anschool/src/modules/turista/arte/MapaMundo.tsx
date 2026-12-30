import type { Continente } from '../engine/types';

const FORMAS: Record<Continente, { x: number; y: number; d: string; nodos: Array<[number, number]> }> = {
  america: {
    x: 300,
    y: 350,
    d: 'M205 262 Q250 228 310 232 Q360 228 392 262 L402 300 Q380 330 360 350 Q352 378 330 404 Q316 424 300 432 Q282 420 270 392 Q245 372 232 340 Q205 322 198 290 Z M318 462 Q352 462 392 486 Q410 520 396 565 Q378 620 348 700 Q330 708 326 672 Q318 600 312 540 Q300 490 318 462 Z',
    nodos: [[262, 276], [338, 270], [300, 380], [352, 520], [338, 620]]
  },
  europa: {
    x: 520,
    y: 290,
    d: 'M470 296 Q478 262 512 250 Q546 236 576 248 Q592 280 578 310 Q556 336 522 340 Q488 340 470 322 Z',
    nodos: [[500, 280], [548, 272], [530, 318]]
  },
  africa: {
    x: 540,
    y: 480,
    d: 'M486 376 Q540 360 588 372 Q612 400 610 450 Q604 506 570 556 Q556 604 520 626 Q500 600 506 548 Q480 500 470 446 Q468 400 486 376 Z',
    nodos: [[520, 410], [572, 420], [540, 520]]
  },
  asia: {
    x: 700,
    y: 330,
    d: 'M598 252 Q650 232 720 240 Q774 246 790 290 Q796 336 760 372 Q740 408 700 424 Q662 418 636 396 Q612 360 606 320 Q598 290 598 252 Z',
    nodos: [[640, 290], [720, 280], [744, 340], [680, 380]]
  },
  oceania: {
    x: 740,
    y: 600,
    d: 'M690 566 Q735 548 784 556 Q800 590 786 622 Q744 646 704 634 Q684 602 690 566 Z',
    nodos: [[730, 590], [766, 604]]
  }
};

const ENLACES: Array<[Continente, Continente, number]> = [
  ['america', 'europa', -70],
  ['europa', 'asia', -50],
  ['europa', 'africa', 24],
  ['africa', 'asia', 40],
  ['asia', 'oceania', 40],
  ['america', 'africa', 70],
  ['africa', 'oceania', 60]
];

const CLAVES = Object.keys(FORMAS) as Continente[];

function arco(a: Continente, b: Continente, curv: number): string {
  const p = FORMAS[a];
  const q = FORMAS[b];
  const mx = (p.x + q.x) / 2;
  const my = (p.y + q.y) / 2;
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const l = Math.hypot(dx, dy) || 1;
  return `M${p.x} ${p.y} Q${mx + (-dy / l) * curv} ${my + (dx / l) * curv} ${q.x} ${q.y}`;
}

export function MapaMundoArte({ dueno, transparente = false }: { dueno: Record<Continente, boolean>; transparente?: boolean }) {
  return (
    <g>
      {transparente ? null : (
        <g>
      <rect x={150} y={150} width={700} height={700} rx={24} fill="url(#ttFondo)" stroke="#10B981" strokeOpacity={0.22} />
      {Array.from({ length: 13 }, (_, i) => (
        <line key={`h${i}`} x1={150} x2={850} y1={150 + i * 54} y2={150 + i * 54} stroke="#10B981" strokeOpacity={0.045} />
      ))}
      {Array.from({ length: 13 }, (_, i) => (
        <line key={`v${i}`} y1={150} y2={850} x1={150 + i * 54} x2={150 + i * 54} stroke="#10B981" strokeOpacity={0.045} />
      ))}
      <ellipse cx={500} cy={500} rx={330} ry={330} fill="none" stroke="#10B981" strokeOpacity={0.07} strokeDasharray="2 10" />
      <ellipse cx={500} cy={500} rx={230} ry={230} fill="none" stroke="#10B981" strokeOpacity={0.07} strokeDasharray="2 10" />
        </g>
      )}
      {CLAVES.map((c) => (
        <g key={c}>
          <path d={FORMAS[c].d} fill={dueno[c] ? '#fbbf24' : '#10B981'} fillOpacity={dueno[c] ? 0.14 : 0.07} />
          <path d={FORMAS[c].d} fill={dueno[c] ? 'url(#ttPuntosOro)' : 'url(#ttPuntos)'} fillOpacity={0.5} />
          <path d={FORMAS[c].d} fill="none" stroke={dueno[c] ? '#fbbf24' : '#34d399'} strokeOpacity={0.6} strokeWidth={1.6} strokeLinejoin="round" />
        </g>
      ))}
      {ENLACES.map(([a, b, k]) => (
        <path key={a + b} d={arco(a, b, k)} fill="none" stroke="#7dd3fc" strokeOpacity={0.12} strokeWidth={3} />
      ))}
      {ENLACES.map(([a, b, k]) => (
        <path key={`d${a}${b}`} d={arco(a, b, k)} fill="none" stroke="#a7f3d0" strokeOpacity={0.6} strokeWidth={1.2} strokeDasharray="5 9" strokeLinecap="round" className="tt-dash" />
      ))}
      {CLAVES.map((c) => (
        <g key={`n${c}`} style={{ color: dueno[c] ? '#fbbf24' : '#34d399' }}>
          {FORMAS[c].nodos.map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={9} fill="url(#ttHalo)" opacity={0.35} />
              <circle cx={x} cy={y} r={2.6} fill="currentColor" />
            </g>
          ))}
          <g className="tt-pulse">
            <circle cx={FORMAS[c].x} cy={FORMAS[c].y} r={20} fill="url(#ttHalo)" opacity={0.55} />
            <circle cx={FORMAS[c].x} cy={FORMAS[c].y} r={6} fill="currentColor" />
            <circle cx={FORMAS[c].x} cy={FORMAS[c].y} r={12} fill="none" stroke="currentColor" strokeOpacity={0.5} />
          </g>
        </g>
      ))}
    </g>
  );
}
