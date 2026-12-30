import { sbRest } from '@/lib/server/sb';

export type Dificultad = 'facil' | 'media' | 'dificil';

export interface PublicQuestion {
  id: string;
  enunciado: string;
  opciones: string[];
  dificultad: Dificultad;
}

interface Row {
  id: string;
  enunciado: string;
  opciones: unknown;
  dificultad: Dificultad;
}

function shuffled<T>(list: T[]): T[] {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cleanOptions(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((o): o is string => typeof o === 'string') : [];
}

export async function pickQuestions(opts: {
  curso: string;
  tema?: string;
  dificultad?: Dificultad;
  n: number;
  excluir?: string[];
}): Promise<PublicQuestion[]> {
  const filters = [`activa=eq.true`, `curso=eq.${encodeURIComponent(opts.curso)}`];
  if (opts.tema) filters.push(`tema=eq.${encodeURIComponent(opts.tema)}`);
  if (opts.dificultad) filters.push(`dificultad=eq.${opts.dificultad}`);
  const rows = await sbRest<Row[]>(`banco_preguntas?${filters.join('&')}&select=id,enunciado,opciones,dificultad&limit=300`, { service: true });
  const skip = new Set(opts.excluir ?? []);
  const pool = rows.filter((r) => !skip.has(r.id));
  const source = pool.length >= opts.n ? pool : rows;
  return shuffled(source)
    .slice(0, opts.n)
    .map((r) => ({ id: r.id, enunciado: r.enunciado, opciones: cleanOptions(r.opciones), dificultad: r.dificultad }));
}

export async function gradeAnswer(
  id: string,
  indice: number
): Promise<{ correcta: boolean; correctaIndice: number; explicacion: string } | null> {
  const rows = await sbRest<Array<{ correcta: number; explicacion: string }>>(
    `banco_preguntas?id=eq.${encodeURIComponent(id)}&select=correcta,explicacion&limit=1`,
    { service: true }
  );
  const row = rows[0];
  if (!row) return null;
  return { correcta: row.correcta === indice, correctaIndice: row.correcta, explicacion: row.explicacion ?? '' };
}
