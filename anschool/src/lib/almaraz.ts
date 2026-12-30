export const ID_ALUMNO_RE = /^An_[A-Za-z0-9]{3,10}$/;
const TEXT_RE = /^[\p{L}\p{N} _.\-]+$/u;
const PRACTICA_RE = /^[A-Za-z0-9_-]{1,40}$/;
const SIG_RE = /^\d{9,13}\.[a-f0-9]{64}$/;

export interface Entrada {
  curso: string;
  tema: string;
  practica: string;
  id_alumno: string;
  gen: string;
  sig: string;
}

export const ENTRADA_PARAMS = ['curso', 'tema', 'practica', 'id_alumno', 'gen', 'sig'] as const;

export function normalizeAlumnoId(value: string): string {
  const v = value.trim();
  if (/^an_/i.test(v)) return `An_${v.slice(3)}`;
  return v;
}

export function isAlumnoId(value: string): boolean {
  return ID_ALUMNO_RE.test(normalizeAlumnoId(value));
}

function cleanText(value: string | null): string {
  const v = (value ?? '').trim().slice(0, 80);
  return v && TEXT_RE.test(v) ? v : '';
}

export function parseEntrada(search: string): Entrada | null {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const rawPractica = (params.get('practica') ?? '').trim();
  const rawId = normalizeAlumnoId(params.get('id_alumno') ?? '');
  const rawSig = (params.get('sig') ?? '').trim();
  const entrada: Entrada = {
    curso: cleanText(params.get('curso')),
    tema: cleanText(params.get('tema')),
    practica: PRACTICA_RE.test(rawPractica) ? rawPractica : '',
    id_alumno: ID_ALUMNO_RE.test(rawId) ? rawId : '',
    gen: cleanText(params.get('gen')),
    sig: SIG_RE.test(rawSig) ? rawSig : ''
  };
  const any = entrada.curso || entrada.tema || entrada.practica || entrada.id_alumno || entrada.sig;
  return any ? entrada : null;
}

export function stripEntradaParams(search: string): string {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  for (const key of ENTRADA_PARAMS) params.delete(key);
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}

export function practicaPath(code: string): string {
  return `/practicas/${encodeURIComponent(code)}`;
}
