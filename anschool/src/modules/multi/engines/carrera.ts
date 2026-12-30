import type { CarreraState, CarreraUnidad, Dificultad, EventoCarrera, Fallo, PublicQ, Unidad } from '../types';
import { armarCierre, rankear } from './ranking';

export const META_CARRERA = 100;
export const PASOS: Record<Dificultad, number> = { facil: 6, media: 10, dificil: 15 };
export const RETROCESO: Record<Dificultad, number> = { facil: 2, media: 3, dificil: 4 };
export const NITRO_RACHA = 3;
export const NITRO_BONO = 10;
export const MAX_EVENTOS = 8;

export function crearCarrera(
  unidades: Unidad[],
  iniciales: Record<string, PublicQ | null>,
  fallo: Fallo,
  duracionMin: number,
  ahoraMs: number
): CarreraState {
  return {
    tipo: 'carrera',
    unidades: unidades.map((u): CarreraUnidad => ({ ...u, miembros: u.miembros.slice(), pos: 0, racha: 0, nitros: 0, aciertos: 0, fallos: 0 })),
    actual: iniciales,
    fin_ms: duracionMin > 0 ? ahoraMs + duracionMin * 60000 : null,
    fase: 'carrera',
    eventos: [],
    contador: 0,
    fallo,
    ganador: null,
    cierre: null
  };
}

export function rankingCarrera(s: CarreraState) {
  return rankear(s.unidades.map((u) => ({ equipo: u.id, nombre: u.nombre, puntaje: u.pos })));
}

export function finalizarCarrera(s: CarreraState, motivo: 'meta' | 'tiempo' | 'admin'): CarreraState {
  return {
    ...s,
    fase: 'fin',
    actual: {},
    cierre: armarCierre('carrera', s.unidades, rankingCarrera(s), motivo)
  };
}

export function venceTiempo(s: CarreraState, ahoraMs: number): boolean {
  return s.fase === 'carrera' && s.fin_ms !== null && ahoraMs >= s.fin_ms;
}

export type ResultadoCarrera = { ok: true; state: CarreraState; evento: EventoCarrera } | { ok: false; error: string };

export function responderCarrera(
  s: CarreraState,
  userId: string,
  correcta: boolean,
  siguiente: PublicQ | null,
  ahoraMs: number
): ResultadoCarrera {
  if (s.fase !== 'carrera') return { ok: false, error: 'La carrera terminó' };
  if (s.fin_ms !== null && ahoraMs >= s.fin_ms) return { ok: false, error: 'Se acabó el tiempo' };
  const unidad = s.unidades.find((u) => u.miembros.includes(userId));
  if (!unidad) return { ok: false, error: 'No participas en esta partida' };
  const q = s.actual[userId];
  if (!q) return { ok: false, error: 'No tienes pregunta pendiente' };
  let avance = 0;
  let nitro = false;
  let racha = unidad.racha;
  let nitros = unidad.nitros;
  let pos = unidad.pos;
  if (correcta) {
    racha += 1;
    avance = PASOS[q.dificultad];
    if (racha % NITRO_RACHA === 0) {
      nitro = true;
      nitros += 1;
      avance += NITRO_BONO;
    }
    pos = Math.min(META_CARRERA, pos + avance);
  } else {
    racha = 0;
    if (s.fallo === 'retrocede') {
      avance = -Math.min(pos, RETROCESO[q.dificultad]);
      pos += avance;
    }
  }
  const evento: EventoCarrera = {
    n: s.contador + 1,
    unidad: unidad.id,
    usuario: userId,
    ok: correcta,
    avance,
    nitro,
    dificultad: q.dificultad
  };
  const nuevo: CarreraState = {
    ...s,
    unidades: s.unidades.map((u) =>
      u.id === unidad.id
        ? { ...u, pos, racha, nitros, aciertos: u.aciertos + (correcta ? 1 : 0), fallos: u.fallos + (correcta ? 0 : 1) }
        : u
    ),
    actual: { ...s.actual, [userId]: siguiente },
    eventos: [...s.eventos, evento].slice(-MAX_EVENTOS),
    contador: s.contador + 1
  };
  if (pos >= META_CARRERA) return { ok: true, evento, state: finalizarCarrera({ ...nuevo, ganador: unidad.id }, 'meta') };
  return { ok: true, evento, state: nuevo };
}
