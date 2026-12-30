import { GRUPO_INFO, ZONA_INFO } from '@/modules/turista/engine/board';
import type { Casilla, Empresa, PaisEstado } from '@/modules/turista/engine/types';
import { EdificioG } from './Edificio';
import type { Lado } from './geo';

interface R {
  x: number;
  y: number;
  w: number;
  h: number;
}

const FUENTE = 'system-ui, "Segoe UI", Roboto, sans-serif';
const BANDA = 26;
const TIER: Record<string, number> = { emergentes: 1, expansion: 2, hubs: 3, elite: 4 };

function lineas(t: string, max: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const w of t.split(' ')) {
    if (cur && `${cur} ${w}`.length > max) {
      out.push(cur);
      cur = w;
    } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) out.push(cur);
  return out.slice(0, 2).map((l) => (l.length > max + 2 ? `${l.slice(0, max + 1)}…` : l));
}

function partes(r: R, lado: Lado): { banda: R; cont: R } {
  if (lado === 'abajo') return { banda: { x: r.x, y: r.y, w: r.w, h: BANDA }, cont: { x: r.x, y: r.y + BANDA, w: r.w, h: r.h - BANDA } };
  if (lado === 'arriba') return { banda: { x: r.x, y: r.y + r.h - BANDA, w: r.w, h: BANDA }, cont: { x: r.x, y: r.y, w: r.w, h: r.h - BANDA } };
  if (lado === 'izq') return { banda: { x: r.x + r.w - BANDA, y: r.y, w: BANDA, h: r.h }, cont: { x: r.x, y: r.y, w: r.w - BANDA, h: r.h } };
  return { banda: { x: r.x, y: r.y, w: BANDA, h: r.h }, cont: { x: r.x + BANDA, y: r.y, w: r.w - BANDA, h: r.h } };
}

function Marco({ r, sel, color = '#1b2a5c' }: { r: R; sel: boolean; color?: string }) {
  return (
    <g>
      <rect x={r.x + 1.5} y={r.y + 1.5} width={r.w - 3} height={r.h - 3} rx={8} fill="none" stroke={sel ? '#fde047' : color} strokeWidth={sel ? 5 : 2} className={sel ? 'tt-pulse' : undefined} />
    </g>
  );
}

function Moneda({ x, y, r = 6.5 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#fbbf24" stroke="#92400e" strokeWidth={1.2} />
      <circle cx={x} cy={y} r={r - 2.4} fill="none" stroke="#fde68a" strokeWidth={0.9} />
    </g>
  );
}

export function CasillaPais({ c, r, lado, lang, pais, dueno, sel, rentaActual = 0 }: { c: Casilla; r: R; lado: Lado; lang: 'es' | 'en'; pais: PaisEstado | null; dueno: Empresa | null; sel: boolean; rentaActual?: number }) {
  const g = GRUPO_INFO[c.grupo ?? ''];
  const color = g ? g.color : '#64748b';
  const { banda, cont } = partes(r, lado);
  const vertical = cont.h >= cont.w;
  const tier = TIER[c.zona ?? 'emergentes'] ?? 1;
  const nombre = lang === 'en' ? c.nombre.en : c.nombre.es;
  const ls = lineas(nombre, 11);
  const elite = c.zona === 'elite';
  const propia = !!dueno && !!pais;
  const hip = !!pais && pais.hipotecado;
  const fSize = propia ? (vertical ? 25 : 26) : vertical ? 40 : 38;
  const fx = vertical ? cont.x + cont.w / 2 : cont.x + cont.w * 0.25;
  const fy = vertical ? cont.y + cont.h * (propia ? 0.11 : 0.3) : cont.y + cont.h * (propia ? 0.28 : 0.5);
  const nx = vertical ? cont.x + cont.w / 2 : cont.x + cont.w * 0.7;
  const ny = vertical ? cont.y + cont.h * (propia ? 0.25 : 0.56) : cont.y + cont.h * (propia ? 0.26 : 0.34);
  const py = vertical ? cont.y + cont.h - 14 : cont.y + cont.h * 0.76;
  const px = vertical ? cont.x + cont.w / 2 : cont.x + cont.w * 0.7;
  const esc = ls.length > 1 ? 0.6 : vertical ? 0.86 : 0.82;
  const bx = vertical ? cont.x + cont.w / 2 : cont.x + cont.w * 0.25;
  const by = vertical ? cont.y + cont.h - 28 : cont.y + cont.h - 9;
  const anchoPildora = 62 + (pais ? Math.max(0, pais.nivel - 2) * 0 : 0) + (String(rentaActual).length > 2 ? 8 : 0);
  return (
    <g>
      <rect x={r.x + 1.5} y={r.y + 1.5} width={r.w - 3} height={r.h - 3} rx={8} fill="url(#ttCarta)" />
      <rect x={banda.x + 1.5} y={banda.y} width={banda.w - 3} height={banda.h} fill={color} />
      <rect x={banda.x + 1.5} y={banda.y} width={banda.w - 3} height={banda.h} fill="url(#ttBrilloBanda)" />
      <g fill={elite ? '#fde047' : '#ffffff'} stroke="#0f172a" strokeOpacity={0.5} strokeWidth={0.8}>
        {Array.from({ length: tier }, (_, i) => {
          const off = (i - (tier - 1) / 2) * 11;
          return banda.w > banda.h ? <circle key={i} cx={banda.x + banda.w / 2 + off} cy={banda.y + banda.h / 2} r={3.6} /> : <circle key={i} cx={banda.x + banda.w / 2} cy={banda.y + banda.h / 2 + off} r={3.6} />;
        })}
      </g>
      <text x={fx} y={fy + fSize * 0.34} textAnchor="middle" fontSize={fSize}>
        {c.bandera}
      </text>
      {ls.map((l, i) => (
        <text key={i} x={nx} y={ny + i * 13 + (vertical ? 12 : 4)} textAnchor="middle" fontSize={propia && vertical ? 12 : vertical ? 13 : 11.6} fontWeight={800} fill="#0f1b45" fontFamily={FUENTE}>
          {l}
        </text>
      ))}
      {propia && dueno && pais ? (
        <g>
          <circle cx={bx} cy={by - 16} r={vertical ? 25 : 22} fill={dueno.color} fillOpacity={0.16} />
          <ellipse cx={bx} cy={by + 2} rx={vertical ? 27 : 23} ry={6} fill={dueno.color} fillOpacity={0.55} stroke="#0f172a" strokeOpacity={0.45} strokeWidth={1.2} />
          <ellipse cx={bx} cy={by + 1} rx={vertical ? 19 : 16} ry={3.6} fill="#0f172a" fillOpacity={0.3} />
          <EdificioG forma={dueno.forma} color={dueno.color} nivel={Math.max(1, pais.nivel)} x={bx} y={by} escala={esc} opaco={hip} />
          <rect x={px - anchoPildora / 2} y={py - 10} width={anchoPildora} height={20} rx={10} fill={hip ? '#7f1d1d' : dueno.color} stroke="#0f172a" strokeWidth={1.4} />
          <text x={px} y={py + 4.8} textAnchor="middle" fontSize={12} fontWeight={900} fill={hip ? '#fecaca' : '#0f172a'} fontFamily={FUENTE}>
            {hip ? (lang === 'en' ? 'MORTGAGE' : 'HIPOTECA') : `N${pais.nivel} · ${rentaActual}`}
          </text>
        </g>
      ) : (
        <g>
          <Moneda x={px - 18} y={py} />
          <text x={px - 8} y={py + 5} fontSize={14.5} fontWeight={900} fill="#7c2d12" fontFamily={FUENTE}>
            {c.valor}
          </text>
        </g>
      )}
      {hip ? <rect x={r.x + 1.5} y={r.y + 1.5} width={r.w - 3} height={r.h - 3} rx={8} fill="url(#ttHip)" /> : null}
      {elite ? <rect x={r.x + 4} y={r.y + 4} width={r.w - 8} height={r.h - 8} rx={6} fill="none" stroke="#f59e0b" strokeWidth={1.6} strokeDasharray="4 3" /> : null}
      {propia ? (
        <svg x={r.x + 1.5} y={r.y + 1.5} width={r.w - 3} height={r.h - 3} overflow="hidden">
          <rect x={-r.w} y={0} width={r.w * 0.5} height={r.h} fill="#ffffff" fillOpacity={0.28} className="tt-barrido" />
        </svg>
      ) : null}
      <Marco r={r} sel={sel} color={dueno ? dueno.color : '#1b2a5c'} />
      {dueno ? <rect x={r.x + 1.5} y={r.y + 1.5} width={r.w - 3} height={r.h - 3} rx={8} fill="none" stroke={dueno.color} strokeWidth={4} strokeOpacity={sel ? 0 : 0.9} /> : null}
    </g>
  );
}

const ESP: Record<string, { fondo: string; es: string; en: string; sub: [string, string] }> = {
  mensaje: { fondo: 'url(#ttMsg)', es: 'MENSAJE', en: 'MESSAGE', sub: ['de texto', 'text'] },
  correo: { fondo: 'url(#ttCor)', es: 'CORREO', en: 'EMAIL', sub: ['sorpresa', 'surprise'] }
};

export function CasillaCarta({ c, r, lang, sel }: { c: Casilla; r: R; lang: 'es' | 'en'; sel: boolean }) {
  const e = ESP[c.tipo] ?? ESP.mensaje;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const vertical = r.h > r.w;
  return (
    <g>
      <rect x={r.x + 1.5} y={r.y + 1.5} width={r.w - 3} height={r.h - 3} rx={8} fill={e.fondo} />
      <rect x={r.x + 6} y={r.y + 6} width={r.w - 12} height={r.h - 12} rx={6} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeDasharray="5 4" strokeWidth={1.6} />
      <text x={vertical ? cx : r.x + r.w * 0.3} y={vertical ? cy - 4 : cy + 14} textAnchor="middle" fontSize={vertical ? 42 : 40}>
        {c.bandera}
      </text>
      <text x={vertical ? cx : r.x + r.w * 0.68} y={vertical ? cy + 32 : cy - 2} textAnchor="middle" fontSize={11.5} fontWeight={900} fill="#ffffff" fontFamily={FUENTE} letterSpacing={1}>
        {lang === 'en' ? e.en : e.es}
      </text>
      <text x={vertical ? cx : r.x + r.w * 0.68} y={vertical ? cy + 46 : cy + 12} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#ffffff" fillOpacity={0.85} fontFamily={FUENTE}>
        {lang === 'en' ? e.sub[1] : e.sub[0]}
      </text>
      <text x={r.x + 14} y={r.y + 22} fontSize={15} fontWeight={900} fill="#ffffff" fillOpacity={0.75} fontFamily={FUENTE}>
        ?
      </text>
      <Marco r={r} sel={sel} color="#0f172a" />
    </g>
  );
}

const ESQ: Record<string, { fondo: string; es: string; en: string; sub: [string, string]; sub2?: [string, string] }> = {
  salida: { fondo: 'url(#ttSalida)', es: 'SALIDA', en: 'START', sub: ['+100 AnCoins', '+100 AnCoins'], sub2: ['+250 XP por vuelta', '+250 XP per lap'] },
  sat: { fondo: 'url(#ttSat)', es: 'AUDITORÍA SAT', en: 'SAT AUDIT', sub: ['2 preguntas, espera', '2 questions, wait'], sub2: ['o paga la multa', 'or pay the fine'] },
  mercado: { fondo: 'url(#ttMerc)', es: 'EVENTO DE MERCADO', en: 'MARKET EVENT', sub: ['carta sorpresa', 'surprise card'], sub2: ['sube o baja tu suerte', 'luck can swing'] },
  impuesto: { fondo: 'url(#ttImp)', es: 'DECLARACIÓN ANUAL', en: 'ANNUAL TAX RETURN', sub: ['5% de tu efectivo', '5% of your cash'], sub2: ['+15 por país N2+', '+15 per N2+ country'] }
};

export function CasillaEsquina({ c, r, lang, sel }: { c: Casilla; r: R; lang: 'es' | 'en'; sel: boolean }) {
  const e = ESQ[c.tipo] ?? ESQ.salida;
  const cx = r.x + r.w / 2;
  const palabras = (lang === 'en' ? e.en : e.es).split(' ');
  const total = palabras.join(' ').length;
  let titulo = [palabras.join(' ')];
  if (total > 9 && palabras.length > 1) {
    let mejor = 1;
    let peor = 999;
    for (let k = 1; k < palabras.length; k++) {
      const m = Math.max(palabras.slice(0, k).join(' ').length, palabras.slice(k).join(' ').length);
      if (m < peor) {
        peor = m;
        mejor = k;
      }
    }
    titulo = [palabras.slice(0, mejor).join(' '), palabras.slice(mejor).join(' ')];
  }
  const sat = c.tipo === 'sat';
  return (
    <g>
      <rect x={r.x + 1.5} y={r.y + 1.5} width={r.w - 3} height={r.h - 3} rx={12} fill={e.fondo} />
      <rect x={r.x + 8} y={r.y + 8} width={r.w - 16} height={r.h - 16} rx={9} fill="none" stroke="#ffffff" strokeOpacity={0.4} strokeWidth={1.5} strokeDasharray="6 5" />
      {sat ? (
        <g opacity={0.9}>
          <rect x={r.x + 16} y={r.y + 14} width={r.w - 32} height={7} rx={2} fill="#ef4444" />
        </g>
      ) : null}
      <text x={cx} y={r.y + 62} textAnchor="middle" fontSize={46} className={c.tipo === 'salida' ? 'tt-float' : undefined}>
        {c.bandera}
      </text>
      {titulo.map((l, i) => (
        <text key={i} x={cx} y={r.y + 88 + i * 16} textAnchor="middle" fontSize={titulo.length > 1 ? 15 : 18} fontWeight={900} fill="#ffffff" fontFamily={FUENTE} letterSpacing={0.6}>
          {l}
        </text>
      ))}
      <text x={cx} y={r.y + 125} textAnchor="middle" fontSize={10} fontWeight={700} fill="#ffffff" fillOpacity={0.9} fontFamily={FUENTE}>
        {lang === 'en' ? e.sub[1] : e.sub[0]}
      </text>
      <text x={cx} y={r.y + 138} textAnchor="middle" fontSize={10} fontWeight={700} fill="#ffffff" fillOpacity={0.9} fontFamily={FUENTE}>
        {e.sub2 ? (lang === 'en' ? e.sub2[1] : e.sub2[0]) : ''}
      </text>
      <Marco r={r} sel={sel} color="#0f172a" />
    </g>
  );
}

export function colorZona(zona: string | undefined): string {
  return zona && ZONA_INFO[zona as keyof typeof ZONA_INFO] ? ZONA_INFO[zona as keyof typeof ZONA_INFO].color : '#94a3b8';
}
