export type DificultadBanco = 'facil' | 'media' | 'dificil';

export interface PreguntaBanco {
  curso: string;
  tema: string;
  dificultad: DificultadBanco;
  enunciado: string;
  opciones: string[];
  correcta: number;
  explicacion: string;
}

export type ResultadoPregunta = { ok: true; value: PreguntaBanco } | { ok: false; error: string };

export const MAX_IMPORTACION = 200;

export function normalizarDificultad(valor: unknown): DificultadBanco | null {
  if (typeof valor !== 'string') return null;
  const v = valor
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (v === 'facil' || v === 'easy') return 'facil';
  if (v === 'media' || v === 'medium') return 'media';
  if (v === 'dificil' || v === 'hard') return 'dificil';
  return null;
}

export function validarPregunta(p: PreguntaBanco): string | null {
  if (!p.curso.trim()) return 'Falta el curso';
  if (p.enunciado.trim().length < 3) return 'El enunciado es muy corto';
  if (p.enunciado.length > 1000) return 'El enunciado es muy largo';
  if (p.opciones.length < 2) return 'Se necesitan al menos 2 opciones';
  if (p.opciones.length > 6) return 'Máximo 6 opciones';
  const vistas = new Set<string>();
  for (const o of p.opciones) {
    const limpia = o.trim();
    if (!limpia) return 'Hay opciones vacías';
    if (limpia.length > 300) return 'Una opción es muy larga';
    const clave = limpia.toLowerCase();
    if (vistas.has(clave)) return 'Las opciones deben ser distintas';
    vistas.add(clave);
  }
  if (!Number.isInteger(p.correcta) || p.correcta < 0 || p.correcta >= p.opciones.length) return 'El índice de la respuesta correcta no es válido';
  return null;
}

export function limpiarPregunta(p: PreguntaBanco): PreguntaBanco {
  return {
    curso: p.curso.trim(),
    tema: p.tema.trim(),
    dificultad: p.dificultad,
    enunciado: p.enunciado.trim(),
    opciones: p.opciones.map((o) => o.trim()),
    correcta: p.correcta,
    explicacion: p.explicacion.trim()
  };
}

function texto(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

export function preguntaDesdeObjeto(raw: unknown, defaults: { curso?: string; tema?: string; dificultad?: DificultadBanco } = {}): ResultadoPregunta {
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'No es un objeto' };
  const o = raw as Record<string, unknown>;
  const dificultad = normalizarDificultad(o.dificultad) ?? defaults.dificultad ?? null;
  if (!dificultad) return { ok: false, error: 'Dificultad inválida (facil, media o dificil)' };
  if (!Array.isArray(o.opciones) || o.opciones.some((x) => typeof x !== 'string')) return { ok: false, error: 'Las opciones deben ser una lista de textos' };
  const correcta = typeof o.correcta === 'number' ? o.correcta : Number.NaN;
  const candidata = limpiarPregunta({
    curso: texto(o.curso) || defaults.curso || '',
    tema: texto(o.tema) || defaults.tema || '',
    dificultad,
    enunciado: texto(o.enunciado),
    opciones: o.opciones as string[],
    correcta,
    explicacion: texto(o.explicacion)
  });
  const error = validarPregunta(candidata);
  return error ? { ok: false, error } : { ok: true, value: candidata };
}

export function parsearImportacion(
  textoJson: string,
  defaults: { curso?: string; tema?: string; dificultad?: DificultadBanco } = {}
): { error: string | null; items: ResultadoPregunta[] } {
  let data: unknown;
  try {
    data = JSON.parse(textoJson);
  } catch {
    return { error: 'JSON inválido', items: [] };
  }
  const lista = Array.isArray(data) ? data : data && typeof data === 'object' && Array.isArray((data as { preguntas?: unknown }).preguntas) ? (data as { preguntas: unknown[] }).preguntas : null;
  if (!lista) return { error: 'Se esperaba una lista de preguntas', items: [] };
  if (lista.length === 0) return { error: 'La lista está vacía', items: [] };
  if (lista.length > MAX_IMPORTACION) return { error: `Máximo ${MAX_IMPORTACION} preguntas por importación`, items: [] };
  return { error: null, items: lista.map((x) => preguntaDesdeObjeto(x, defaults)) };
}
