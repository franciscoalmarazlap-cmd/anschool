import type { Carta, Efecto, Rng } from './types';

export function normalizarEfecto(raw: unknown): Efecto {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const v = typeof r.valor === 'number' && Number.isFinite(r.valor) ? Math.round(r.valor) : 0;
  const lim = (n: number) => Math.min(5000, Math.max(-5000, n));
  switch (r.tipo) {
    case 'ancoins':
      return v === 0 ? { tipo: 'consejo' } : { tipo: 'ancoins', valor: lim(v) };
    case 'xp':
      return v === 0 ? { tipo: 'consejo' } : { tipo: 'xp', valor: lim(v) };
    case 'ir_sat':
      return { tipo: 'ir_sat' };
    case 'avanzar':
      return v >= 1 ? { tipo: 'avanzar', valor: Math.min(12, v) } : { tipo: 'consejo' };
    case 'pregunta':
      return { tipo: 'pregunta', valor: Math.min(1000, Math.max(10, v || 60)) };
    default:
      return { tipo: 'consejo' };
  }
}

export function normalizarCarta(raw: unknown): Carta | null {
  const r = raw as Record<string, unknown> | null;
  if (!r || typeof r !== 'object' || typeof r.id !== 'string') return null;
  const tipo = r.tipo === 'correo' ? 'correo' : r.tipo === 'mensaje' ? 'mensaje' : null;
  if (!tipo) return null;
  const cats = ['castigo', 'recompensa', 'tip', 'pregunta'];
  const categoria = cats.includes(r.categoria as string) ? (r.categoria as Carta['categoria']) : 'tip';
  return {
    id: r.id,
    tipo,
    categoria,
    titulo: typeof r.titulo === 'string' ? r.titulo.slice(0, 80) : '',
    texto: typeof r.texto === 'string' ? r.texto.slice(0, 400) : '',
    efecto: normalizarEfecto(r.efecto)
  };
}

export function efectoATexto(e: Efecto, lang: 'es' | 'en'): string {
  const es = lang === 'es';
  switch (e.tipo) {
    case 'ancoins':
      return `${e.valor > 0 ? '+' : ''}${e.valor} AnCoins`;
    case 'xp':
      return `${e.valor > 0 ? '+' : ''}${e.valor} XP`;
    case 'ir_sat':
      return es ? 'Ir al SAT' : 'Go to the SAT';
    case 'avanzar':
      return es ? `Avanzar ${e.valor} casillas` : `Advance ${e.valor} squares`;
    case 'pregunta':
      return es ? `Pregunta sorpresa (+${e.valor} AnCoins)` : `Surprise question (+${e.valor} AnCoins)`;
    default:
      return es ? 'Solo consejo' : 'Tip only';
  }
}

export function parseEfectoTexto(txt: string): Efecto | null {
  const t = txt.trim().toLowerCase();
  if (!t) return null;
  if (/^(solo )?(consejo|tip)/.test(t)) return { tipo: 'consejo' };
  if (/(ir al sat|go to (the )?sat)/.test(t)) return { tipo: 'ir_sat' };
  const av = t.match(/(avanzar|advance)\s+(\d+)/);
  if (av) return { tipo: 'avanzar', valor: Math.min(12, parseInt(av[2], 10)) };
  const m = t.match(/^([+-]?\s*\d+)\s*(ancoins?|xp)/);
  if (m) {
    const valor = parseInt(m[1].replace(/\s/g, ''), 10);
    if (!Number.isFinite(valor) || valor === 0) return null;
    return m[2] === 'xp' ? { tipo: 'xp', valor } : { tipo: 'ancoins', valor };
  }
  return null;
}

export function elegirCarta(cartas: Carta[], tipo: 'mensaje' | 'correo', rng: Rng): Carta | null {
  const l = cartas.filter((c) => c.tipo === tipo);
  if (!l.length) return null;
  return l[Math.min(l.length - 1, Math.floor(rng() * l.length))];
}
