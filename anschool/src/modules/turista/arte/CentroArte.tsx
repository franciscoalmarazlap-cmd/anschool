import type { Continente } from '../engine/types';
import { LADOS } from '../engine/board';
import { MapaMundoArte } from './MapaMundo';

const FUENTE = 'Impact, Haettenschweiler, "Arial Black", system-ui, sans-serif';

function Mazo({ x, y, giro, fondo, texto, simbolo }: { x: number; y: number; giro: number; fondo: string; texto: string; simbolo: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro})`} filter="url(#ttSombra)">
      <rect x={-52} y={-70} width={104} height={140} rx={12} fill="#0f172a" transform="translate(9 9)" opacity={0.7} />
      <rect x={-52} y={-70} width={104} height={140} rx={12} fill={fondo} transform="translate(5 5)" opacity={0.7} />
      <rect x={-52} y={-70} width={104} height={140} rx={12} fill={fondo} stroke="#ffffff" strokeWidth={3} />
      <rect x={-44} y={-62} width={88} height={124} rx={8} fill="none" stroke="#ffffff" strokeOpacity={0.6} strokeDasharray="5 4" strokeWidth={1.6} />
      <text x={0} y={8} textAnchor="middle" fontSize={50}>
        {simbolo}
      </text>
      <text x={0} y={50} textAnchor="middle" fontSize={16} fontWeight={900} fill="#ffffff" fontFamily={FUENTE} letterSpacing={2}>
        {texto}
      </text>
    </g>
  );
}

function Avion() {
  return (
    <g filter="url(#ttSombra)">
      <path d="M-120 18 C-60 6 0 -4 70 -22" fill="none" stroke="#7dd3fc" strokeOpacity={0.55} strokeWidth={6} strokeLinecap="round" strokeDasharray="2 14" className="tt-dash" />
      <path d="M-40 6 L-92 -52 L-70 -56 L10 -6 Z" fill="url(#ttAvion)" stroke="#475569" strokeWidth={1.5} />
      <path d="M-34 14 L-86 62 L-62 64 L12 16 Z" fill="url(#ttAvion)" stroke="#475569" strokeWidth={1.5} />
      <path d="M-120 -6 L-96 -26 L-88 -2 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth={1.2} />
      <path d="M-124 4 C-90 -16 40 -22 110 2 C 40 26 -90 26 -124 4 Z" fill="url(#ttAvion)" stroke="#475569" strokeWidth={2} />
      <path d="M96 -2 C100 -1 106 0 110 2 C100 6 92 7 84 8 Z" fill="#38bdf8" opacity={0.85} />
      <g fill="#1e3a8a">
        {[-40, -22, -4, 14, 32, 50].map((x) => (
          <circle key={x} cx={x} cy={2} r={3.4} />
        ))}
      </g>
    </g>
  );
}

export function CentroArte({ dueno, lang }: { dueno: Record<Continente, boolean>; lang: 'es' | 'en' }) {
  return (
    <g>
      <rect x={150} y={150} width={900} height={900} fill="url(#ttMar)" />
      <circle cx={600} cy={650} r={330} fill="#38bdf8" fillOpacity={0.1} stroke="#7dd3fc" strokeOpacity={0.35} strokeWidth={2} />
      {[110, 210, 290].map((rx) => (
        <ellipse key={rx} cx={600} cy={650} rx={rx} ry={330} fill="none" stroke="#7dd3fc" strokeOpacity={0.22} />
      ))}
      {[-200, -100, 0, 100, 200].map((dy) => (
        <ellipse key={dy} cx={600} cy={650 + dy} rx={Math.sqrt(330 * 330 - dy * dy)} ry={22} fill="none" stroke="#7dd3fc" strokeOpacity={0.18} />
      ))}
      <svg x={150} y={250} width={900} height={800} viewBox="150 190 700 620" opacity={0.7}>
        <MapaMundoArte dueno={dueno} transparente />
      </svg>
      <g>
        <text x={600} y={290} textAnchor="middle" fontSize={96} fontWeight={900} fontFamily={FUENTE} fill="#dc2626" letterSpacing={4} transform="translate(5 6)">
          GLOBAL
        </text>
        <text x={600} y={290} textAnchor="middle" fontSize={96} fontWeight={900} fontFamily={FUENTE} fill="#fde047" stroke="#0a1640" strokeWidth={9} paintOrder="stroke" letterSpacing={4}>
          GLOBAL
        </text>
        <text x={600} y={382} textAnchor="middle" fontSize={84} fontWeight={900} fontFamily={FUENTE} fill="#1d4ed8" letterSpacing={3} transform="translate(5 6)">
          TECH TOUR
        </text>
        <text x={600} y={382} textAnchor="middle" fontSize={84} fontWeight={900} fontFamily={FUENTE} fill="#ffffff" stroke="#0a1640" strokeWidth={9} paintOrder="stroke" letterSpacing={3}>
          TECH TOUR
        </text>
        <text x={600} y={418} textAnchor="middle" fontSize={17} fontWeight={800} fill="#bfdbfe" letterSpacing={6} fontFamily="system-ui, sans-serif">
          {lang === 'en' ? 'BUILD YOUR COMPANY AROUND THE WORLD' : 'CONSTRUYE TU EMPRESA POR EL MUNDO'}
        </text>
      </g>
      <Mazo x={260} y={620} giro={-9} fondo="url(#ttCor)" texto={lang === 'en' ? 'EMAIL' : 'CORREO'} simbolo="✉️" />
      <Mazo x={940} y={620} giro={9} fondo="url(#ttMsg)" texto={lang === 'en' ? 'MESSAGE' : 'MENSAJE'} simbolo="💬" />
      <g transform="translate(900 930) rotate(-14) scale(0.85)">
        <Avion />
      </g>
      {LADOS.map((l) => {
        const t = lang === 'en' ? l.en : l.es;
        const comun = { fontSize: 30, fontWeight: 900, fill: l.color, stroke: '#0a1640', strokeWidth: 6, paintOrder: 'stroke', letterSpacing: 7, textAnchor: 'middle' as const, fontFamily: FUENTE };
        if (l.continente === 'africa') return <text key={l.continente} x={600} y={1034} {...comun}>{t}</text>;
        if (l.continente === 'europa') return <text key={l.continente} x={600} y={198} {...comun}>{t}</text>;
        if (l.continente === 'asia') return <text key={l.continente} transform="translate(176 600) rotate(-90)" {...comun}>{t}</text>;
        return <text key={l.continente} transform="translate(1024 600) rotate(90)" {...comun}>{t}</text>;
      })}
      {LADOS.map((l) => {
        if (l.continente === 'africa') return <rect key={l.continente} x={150} y={1042} width={900} height={8} fill={l.color} />;
        if (l.continente === 'europa') return <rect key={l.continente} x={150} y={150} width={900} height={8} fill={l.color} />;
        if (l.continente === 'asia') return <rect key={l.continente} x={150} y={150} width={8} height={900} fill={l.color} />;
        return <rect key={l.continente} x={1042} y={150} width={8} height={900} fill={l.color} />;
      })}
    </g>
  );
}
