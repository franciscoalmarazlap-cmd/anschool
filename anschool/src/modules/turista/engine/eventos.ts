import { LADOS } from './board';
import type { Casilla, ConfigPartida, EventoGlobal } from './types';

export const MULT_EVENTO = 1.5;

export function semanaDe(hoy: string): number {
  const t = Date.parse(`${hoy}T00:00:00Z`);
  if (!Number.isFinite(t)) return 0;
  return Math.floor((Math.floor(t / 86400000) + 3) / 7);
}

export function eventoGlobalDe(hoy: string): EventoGlobal {
  const w = semanaDe(hoy);
  const lados = ['africa', 'asia', 'europa', 'america'] as const;
  return { id: `auto-${w}`, tipo: w % 2 === 0 ? 'renta' : 'bono', lado: lados[Math.floor(w / 2) % 4], mult: MULT_EVENTO, semana: w, programado: false, titulo: '', desde: null, hasta: null, premio: null };
}

export function eventoActivo(config: ConfigPartida, hoy: string): EventoGlobal | null {
  const p = (config.eventos ?? []).find((e) => e.desde <= hoy && hoy <= e.hasta);
  if (p) {
    const premio = p.premio.xp > 0 || p.premio.ancoins > 0 || p.premio.texto ? p.premio : null;
    return { id: p.id, tipo: p.tipo, lado: p.lado, mult: p.mult, semana: semanaDe(p.desde), programado: true, titulo: p.titulo, desde: p.desde, hasta: p.hasta, premio };
  }
  return config.eventosAuto === false ? null : eventoGlobalDe(hoy);
}

export function ladoDe(c: Casilla): 'africa' | 'asia' | 'europa' | 'america' | null {
  if (c.tipo !== 'pais') return null;
  for (const l of LADOS) if (c.idx >= l.desde && c.idx <= l.hasta) return l.continente === 'oceania' ? 'asia' : (l.continente as 'africa' | 'asia' | 'europa' | 'america');
  return null;
}

export function multEvento(ev: EventoGlobal | null | undefined, c: Casilla, tipo: 'renta' | 'bono'): number {
  return ev && ev.tipo === tipo && ladoDe(c) === ev.lado ? ev.mult : 1;
}

export function textoEvento(ev: EventoGlobal): { es: string; en: string } {
  const lado = LADOS.find((l) => l.continente === ev.lado);
  const es = lado ? lado.es : '';
  const en = lado ? lado.en : '';
  const nombre = ev.titulo || '';
  const cuerpo =
    ev.tipo === 'renta'
      ? { es: `${es}: rentas ×${ev.mult}`, en: `${en}: rents ×${ev.mult}` }
      : { es: `${es}: bono por vuelta ×${ev.mult}`, en: `${en}: lap bonus ×${ev.mult}` };
  return nombre ? { es: `${nombre} · ${cuerpo.es}`, en: `${nombre} · ${cuerpo.en}` } : cuerpo;
}

export interface Reaccion {
  codigo: string;
  emoji: string;
  es: string;
  en: string;
}

export const REACCIONES: Reaccion[] = [
  { codigo: 'gg', emoji: '👏', es: '¡Buena jugada!', en: 'Nice move!' },
  { codigo: 'wow', emoji: '🤩', es: '¡Wow!', en: 'Wow!' },
  { codigo: 'ouch', emoji: '😅', es: '¡Ouch, qué renta!', en: 'Ouch, what a rent!' },
  { codigo: 'gracias', emoji: '🙏', es: 'Gracias', en: 'Thanks' },
  { codigo: 'aliado', emoji: '🤝', es: '¿Hacemos alianza?', en: 'Shall we ally?' },
  { codigo: 'cuidado', emoji: '⚠️', es: '¡Cuidado con el SAT!', en: 'Watch out for the SAT!' },
  { codigo: 'duelo', emoji: '🔥', es: '¡Te voy a alcanzar!', en: 'I am catching up!' },
  { codigo: 'suerte', emoji: '🍀', es: 'Mucha suerte', en: 'Good luck' }
];

export const COOLDOWN_REACCION_MS = 15000;
