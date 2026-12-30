import type { Fallo, Movimiento, PublicQ, ReglaDado, Rng, SerpState, SerpUnidad, Unidad } from '../types';
import { dificultadPorDado, tirarDado } from './dice';
import { armarCierre, rankear } from './ranking';
import { shuffle } from './rng';

export const META = 100;
export const LIMITE_TURNO_MS = 60000;

export const ESCALERAS: Record<number, number> = { 1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 99 };
export const SERPIENTES: Record<number, number> = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 };

export function casilla(pos: number): { a: number; tipo: 'escalera' | 'serpiente' | null } {
  if (ESCALERAS[pos] !== undefined) return { a: ESCALERAS[pos], tipo: 'escalera' };
  if (SERPIENTES[pos] !== undefined) return { a: SERPIENTES[pos], tipo: 'serpiente' };
  return { a: pos, tipo: null };
}

export function coordenadas(n: number): { fila: number; col: number } {
  if (n <= 0) return { fila: -1, col: 0 };
  const idx = Math.min(META, n) - 1;
  const fila = Math.floor(idx / 10);
  const resto = idx % 10;
  return { fila, col: fila % 2 === 0 ? resto : 9 - resto };
}

export function rutaAvance(desde: number, pasos: number): { casillas: number[]; fin: number; rebote: boolean } {
  let p = desde;
  let dir = 1;
  let rebote = false;
  const casillas: number[] = [];
  for (let i = 0; i < pasos; i++) {
    if (dir === 1 && p >= META) {
      dir = -1;
      rebote = true;
    }
    p += dir;
    casillas.push(p);
  }
  return { casillas, fin: p, rebote };
}

export function rutaRetroceso(desde: number, pasos: number): { casillas: number[]; fin: number } {
  const casillas: number[] = [];
  let p = desde;
  for (let i = 0; i < pasos && p > 0; i++) {
    p -= 1;
    casillas.push(p);
  }
  return { casillas, fin: p };
}

export interface OpcionesSerp {
  regla: ReglaDado;
  fallo: Fallo;
  limiteTurnoMs?: number;
}

export function crearSerpientes(unidades: Unidad[], opts: OpcionesSerp, rng: Rng, ahoraMs: number): SerpState {
  const lista: SerpUnidad[] = unidades.map((u) => ({ ...u, miembros: u.miembros.slice(), pos: 0, rota: 0 }));
  return {
    tipo: 'serpientes',
    unidades: lista,
    orden: shuffle(rng, lista.map((u) => u.id)),
    turno: 0,
    fase: 'tirar',
    dado: null,
    dificultad: null,
    pregunta: null,
    regla: opts.regla,
    fallo: opts.fallo,
    turno_ms: ahoraMs,
    limite_turno_ms: opts.limiteTurnoMs ?? LIMITE_TURNO_MS,
    ultimo: null,
    ganador: null,
    contador: 0,
    cierre: null
  };
}

export function unidadActual(s: SerpState): SerpUnidad {
  const id = s.orden[s.turno % s.orden.length];
  return s.unidades.find((u) => u.id === id) as SerpUnidad;
}

export function jugadorActual(s: SerpState): string {
  const u = unidadActual(s);
  return u.miembros[u.rota % u.miembros.length];
}

export function esMiTurno(s: SerpState, userId: string): boolean {
  return s.fase !== 'fin' && jugadorActual(s) === userId;
}

export function tirar(s: SerpState, rng: Rng, ahoraMs: number): SerpState {
  if (s.fase !== 'tirar') return s;
  const dado = tirarDado(rng);
  return { ...s, fase: 'responder', dado, dificultad: dificultadPorDado(dado, s.regla), pregunta: null, turno_ms: ahoraMs };
}

export function asignarPregunta(s: SerpState, q: PublicQ): SerpState {
  if (s.fase !== 'responder') return s;
  return { ...s, pregunta: q };
}

function siguienteTurno(s: SerpState, ahoraMs: number): SerpState {
  const unidades = s.unidades.map((u) => (u.id === unidadActual(s).id ? { ...u, rota: u.rota + 1 } : u));
  return {
    ...s,
    unidades,
    turno: (s.turno + 1) % s.orden.length,
    fase: 'tirar',
    dado: null,
    dificultad: null,
    pregunta: null,
    turno_ms: ahoraMs
  };
}

export function resolver(s: SerpState, correcta: boolean, ahoraMs: number): SerpState {
  if (s.fase !== 'responder' || s.dado === null) return s;
  const u = unidadActual(s);
  const usuario = jugadorActual(s);
  const dado = s.dado;
  let ruta: number[] = [];
  let rebote = false;
  let salto: Movimiento['salto'] = null;
  let hasta = u.pos;
  if (correcta) {
    const r = rutaAvance(u.pos, dado);
    ruta = r.casillas;
    rebote = r.rebote;
    hasta = r.fin;
    const c = casilla(hasta);
    if (c.tipo) {
      salto = { tipo: c.tipo, a: c.a };
      hasta = c.a;
    }
  } else if (s.fallo === 'retrocede') {
    const r = rutaRetroceso(u.pos, dado);
    ruta = r.casillas;
    hasta = r.fin;
  }
  const mov: Movimiento = {
    n: s.contador + 1,
    unidad: u.id,
    usuario,
    dado,
    correcta,
    desde: u.pos,
    hasta,
    ruta,
    rebote,
    salto,
    tiempo: false
  };
  const base: SerpState = {
    ...s,
    unidades: s.unidades.map((x) => (x.id === u.id ? { ...x, pos: hasta } : x)),
    ultimo: mov,
    contador: s.contador + 1
  };
  if (hasta >= META) return finalizarSerp({ ...base, ganador: u.id }, 'meta');
  return siguienteTurno(base, ahoraMs);
}

export function pasarTurno(s: SerpState, ahoraMs: number): SerpState {
  if (s.fase === 'fin') return s;
  const u = unidadActual(s);
  const mov: Movimiento = {
    n: s.contador + 1,
    unidad: u.id,
    usuario: jugadorActual(s),
    dado: s.dado ?? 0,
    correcta: false,
    desde: u.pos,
    hasta: u.pos,
    ruta: [],
    rebote: false,
    salto: null,
    tiempo: true
  };
  return siguienteTurno({ ...s, ultimo: mov, contador: s.contador + 1 }, ahoraMs);
}

export function turnoVencido(s: SerpState, ahoraMs: number): boolean {
  return s.fase !== 'fin' && ahoraMs - s.turno_ms >= s.limite_turno_ms;
}

export function rankingSerp(s: SerpState) {
  return rankear(s.unidades.map((u) => ({ equipo: u.id, nombre: u.nombre, puntaje: u.id === s.ganador ? META + 1 : u.pos })));
}

export function finalizarSerp(s: SerpState, motivo: 'meta' | 'admin'): SerpState {
  const ranking = rankingSerp(s).map((r) => ({ ...r, puntaje: s.unidades.find((u) => u.id === r.equipo)?.pos ?? 0 }));
  return {
    ...s,
    fase: 'fin',
    pregunta: null,
    cierre: armarCierre('serpientes', s.unidades, ranking, motivo)
  };
}
