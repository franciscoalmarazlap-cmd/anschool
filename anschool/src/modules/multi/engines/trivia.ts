import type { PublicQ, TriviaState, TriviaUnidad, Unidad } from '../types';
import { armarCierre, rankear } from './ranking';

export const BASE = 100;
export const BONO_MAX = 60;
export const GRACIA_MS = 1500;
export const PAUSA_MS = 3000;

export function puntosTrivia(ok: boolean, transcurridoMs: number, limiteMs: number): number {
  if (!ok) return 0;
  const frac = limiteMs > 0 ? Math.min(1, Math.max(0, 1 - transcurridoMs / limiteMs)) : 0;
  return BASE + Math.round(BONO_MAX * frac);
}

export function crearTrivia(unidades: Unidad[], primera: PublicQ, total: number, limiteMs: number, ahoraMs: number): TriviaState {
  const lista: TriviaUnidad[] = unidades.map((u) => ({ ...u, miembros: u.miembros.slice(), puntos: 0, aciertos: 0 }));
  const pts: Record<string, number> = {};
  for (const u of lista) for (const m of u.miembros) pts[m] = 0;
  return {
    tipo: 'trivia',
    unidades: lista,
    idx: 0,
    total: Math.max(1, total),
    limite_ms: limiteMs,
    abierta_ms: ahoraMs + PAUSA_MS,
    fase: 'pregunta',
    pregunta: primera,
    resp: {},
    pts_usuario: pts,
    anterior: null,
    cierre: null
  };
}

export function participantesTrivia(s: TriviaState): string[] {
  return s.unidades.flatMap((u) => u.miembros);
}

export type ResultadoResp = { ok: true; state: TriviaState; pts: number } | { ok: false; error: string };

export function registrarRespuesta(s: TriviaState, userId: string, correcta: boolean, ahoraMs: number): ResultadoResp {
  if (s.fase !== 'pregunta' || !s.pregunta) return { ok: false, error: 'La trivia terminó' };
  const unidad = s.unidades.find((u) => u.miembros.includes(userId));
  if (!unidad) return { ok: false, error: 'No participas en esta partida' };
  if (s.resp[userId]) return { ok: false, error: 'Ya respondiste esta pregunta' };
  if (ahoraMs < s.abierta_ms) return { ok: false, error: 'La pregunta aún no abre' };
  const t = ahoraMs - s.abierta_ms;
  if (t > s.limite_ms + GRACIA_MS) return { ok: false, error: 'Se acabó el tiempo' };
  const pts = puntosTrivia(correcta, t, s.limite_ms);
  return {
    ok: true,
    pts,
    state: {
      ...s,
      unidades: s.unidades.map((u) => (u.id === unidad.id ? { ...u, puntos: u.puntos + pts, aciertos: u.aciertos + (correcta ? 1 : 0) } : u)),
      resp: { ...s.resp, [userId]: { ok: correcta, pts } },
      pts_usuario: { ...s.pts_usuario, [userId]: (s.pts_usuario[userId] ?? 0) + pts }
    }
  };
}

export function todosRespondieron(s: TriviaState): boolean {
  return participantesTrivia(s).every((m) => s.resp[m]);
}

export function debeCerrar(s: TriviaState, ahoraMs: number): boolean {
  if (s.fase !== 'pregunta') return false;
  if (ahoraMs >= s.abierta_ms + s.limite_ms) return true;
  return ahoraMs >= s.abierta_ms && todosRespondieron(s);
}

export function rankingTrivia(s: TriviaState) {
  return rankear(s.unidades.map((u) => ({ equipo: u.id, nombre: u.nombre, puntaje: u.puntos })));
}

export function finalizarTrivia(s: TriviaState, motivo: 'preguntas' | 'admin'): TriviaState {
  return {
    ...s,
    fase: 'fin',
    pregunta: null,
    cierre: armarCierre('trivia', s.unidades, rankingTrivia(s), motivo, s.pts_usuario)
  };
}

export function cerrarPregunta(
  s: TriviaState,
  anterior: { id: string; correcta: number; explicacion: string },
  siguiente: PublicQ | null,
  ahoraMs: number
): TriviaState {
  if (s.fase !== 'pregunta') return s;
  const idx = s.idx + 1;
  const base: TriviaState = { ...s, anterior, resp: {}, idx };
  if (!siguiente || idx >= s.total) return finalizarTrivia(base, 'preguntas');
  return { ...base, pregunta: siguiente, abierta_ms: ahoraMs + PAUSA_MS };
}
