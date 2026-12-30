import type {
  CarreraState,
  ConfigJuego,
  Dificultad,
  EstadoJuego,
  Juego,
  Modo,
  Participante,
  PublicQ,
  Rng,
  SerpState,
  TriviaState
} from '../types';
import { asignarEquipos, completarEquipos, construirEquipos, elegirEquipo, normalizarEquipos, puedeUnirse, quitarParticipante, agregarParticipante, tamanoEquipo, validarEquipos } from '../engines/teams';
import { crearSerpientes, asignarPregunta, esMiTurno, finalizarSerp, pasarTurno, resolver, tirar, turnoVencido } from '../engines/snakes';
import { cerrarPregunta, crearTrivia, debeCerrar, finalizarTrivia, registrarRespuesta } from '../engines/trivia';
import { crearCarrera, finalizarCarrera, responderCarrera, venceTiempo } from '../engines/carrera';

export type EstadoSala = 'espera' | 'en_juego' | 'terminada';

export interface SalaDatos {
  id: string;
  juego: Juego;
  curso: string;
  tema: string;
  modo: Modo;
  max_participantes: number;
  tamano_equipo: number;
  config: ConfigJuego;
  estado: EstadoSala;
  estado_juego: EstadoJuego | null;
  participantes: Participante[];
}

export interface Secretos {
  usadas: string[];
  cola: PublicQ[];
}

export interface Graded {
  correcta: boolean;
  correctaIndice: number;
  explicacion: string;
}

export interface PickOpts {
  curso: string;
  tema?: string;
  dificultad?: Dificultad;
  n: number;
  excluir?: string[];
}

export interface Deps {
  ahora: () => number;
  rng: Rng;
  grade: (id: string, indice: number) => Promise<Graded | null>;
  pick: (o: PickOpts) => Promise<PublicQ[]>;
}

export interface Cambios {
  participantes?: Participante[];
  estado?: EstadoSala;
  estado_juego?: EstadoJuego;
  secretos?: Secretos;
  config?: ConfigJuego;
  liga?: Record<string, number>;
}

export type Salida =
  | { ok: true; cambios: Cambios; resp: Record<string, unknown> }
  | { ok: false; error: string; status: number; codigo?: string };

export interface Actor {
  id: string;
  nombre: string;
  admin: boolean;
}

export interface Accion {
  tipo: 'unirse' | 'salir' | 'elegir_equipo' | 'tirar' | 'responder' | 'tick';
  equipo?: number;
  indice?: number;
  pregunta?: string;
  siguiente?: Dificultad;
}

export const CONFIG_DEFECTO: ConfigJuego = {
  regla_dado: 'equilibrado',
  fallo: 'no_avanza',
  duracion_pregunta_s: 20,
  num_preguntas: 10,
  duracion_min: 10,
  elegir_equipo: true
};

function entero(v: unknown, min: number, max: number, def: number): number {
  const n = typeof v === 'number' ? Math.round(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
}

export function normalizarConfig(raw: unknown): ConfigJuego {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    regla_dado: r.regla_dado === 'inverso' ? 'inverso' : 'equilibrado',
    fallo: r.fallo === 'retrocede' ? 'retrocede' : 'no_avanza',
    duracion_pregunta_s: entero(r.duracion_pregunta_s, 5, 120, CONFIG_DEFECTO.duracion_pregunta_s),
    num_preguntas: entero(r.num_preguntas, 3, 30, CONFIG_DEFECTO.num_preguntas),
    duracion_min: entero(r.duracion_min, 0, 60, CONFIG_DEFECTO.duracion_min),
    elegir_equipo: r.elegir_equipo === false ? false : true
  };
}

const MAX_USADAS = 200;

function fail(error: string, status: number = 400, codigo?: string): Salida {
  return { ok: false, error, status, codigo };
}

function ok(cambios: Cambios, resp: Record<string, unknown> = {}): Salida {
  return { ok: true, cambios, resp };
}

function agregarUsada(sec: Secretos, id: string): Secretos {
  return { ...sec, usadas: [...sec.usadas, id].slice(-MAX_USADAS) };
}

async function preguntaPara(sala: SalaDatos, sec: Secretos, dificultad: Dificultad, deps: Deps): Promise<PublicQ | null> {
  const base = { curso: sala.curso, tema: sala.tema || undefined, n: 1, excluir: sec.usadas };
  let got = await deps.pick({ ...base, dificultad });
  if (!got.length) got = await deps.pick(base);
  return got[0] ?? null;
}

function cierreEstado(estado: EstadoJuego): Cambios {
  const fin = estado.cierre !== null;
  return fin ? { estado: 'terminada', liga: estado.cierre?.liga ?? {} } : {};
}

export function terminarSala(sala: SalaDatos): Salida {
  if (sala.estado === 'terminada') return fail('La sala ya terminó', 409);
  if (sala.estado === 'en_juego' && sala.estado_juego) {
    const e = sala.estado_juego;
    const fin: EstadoJuego =
      e.tipo === 'trivia' ? finalizarTrivia(e, 'admin') : e.tipo === 'carrera' ? finalizarCarrera(e, 'admin') : finalizarSerp(e, 'admin');
    return ok({ estado: 'terminada', estado_juego: fin });
  }
  return ok({ estado: 'terminada' });
}

export async function iniciarSala(sala: SalaDatos, deps: Deps): Promise<Salida> {
  if (sala.estado !== 'espera') return fail('La sala ya inició o terminó', 409);
  if (sala.participantes.length < 1) return fail('Aún no hay participantes', 409, 'sin_participantes');
  const size = tamanoEquipo(sala.modo, sala.tamano_equipo);
  let lista: Participante[];
  if (sala.modo === 'individual') lista = asignarEquipos(sala.participantes, 'individual', 1, deps.rng, false);
  else lista = completarEquipos(sala.participantes, sala.modo, size, deps.rng);
  const valido = validarEquipos(lista, sala.modo, size);
  if (!valido.ok) return fail(valido.razon, 409, 'equipos_invalidos');
  lista = normalizarEquipos(lista);
  const unidades = construirEquipos(lista, sala.modo);
  const ahora = deps.ahora();
  const cfg = sala.config;
  const vacio = (): Salida => fail('El banco no tiene preguntas para este curso y tema', 409, 'sin_preguntas');
  if (sala.juego === 'trivia') {
    const cola = await deps.pick({ curso: sala.curso, tema: sala.tema || undefined, n: cfg.num_preguntas });
    if (!cola.length) return vacio();
    const estado = crearTrivia(unidades, cola[0], cola.length, cfg.duracion_pregunta_s * 1000, ahora);
    return ok({ participantes: lista, estado: 'en_juego', estado_juego: estado, secretos: { usadas: cola.map((q) => q.id), cola } });
  }
  if (sala.juego === 'serpientes') {
    const prueba = await deps.pick({ curso: sala.curso, tema: sala.tema || undefined, n: 1 });
    if (!prueba.length) return vacio();
    const estado = crearSerpientes(unidades, { regla: cfg.regla_dado, fallo: cfg.fallo }, deps.rng, ahora);
    return ok({ participantes: lista, estado: 'en_juego', estado_juego: estado, secretos: { usadas: [], cola: [] } });
  }
  const gente = lista.map((p) => p.user_id);
  let qs = await deps.pick({ curso: sala.curso, tema: sala.tema || undefined, dificultad: 'media', n: gente.length });
  if (!qs.length) qs = await deps.pick({ curso: sala.curso, tema: sala.tema || undefined, n: gente.length });
  if (!qs.length) return vacio();
  const actual: Record<string, PublicQ | null> = {};
  gente.forEach((id, i) => {
    actual[id] = qs[i % qs.length];
  });
  const estado = crearCarrera(unidades, actual, cfg.fallo, cfg.duracion_min, ahora);
  return ok({ participantes: lista, estado: 'en_juego', estado_juego: estado, secretos: { usadas: qs.map((q) => q.id), cola: [] } });
}

function esParticipante(sala: SalaDatos, id: string): boolean {
  return sala.participantes.some((p) => p.user_id === id);
}

async function accionTirar(sala: SalaDatos, sec: Secretos, actor: Actor, deps: Deps): Promise<Salida> {
  const e = sala.estado_juego as SerpState | null;
  if (sala.estado !== 'en_juego' || !e || e.tipo !== 'serpientes') return fail('Esta sala no es de serpientes y escaleras', 409);
  if (e.fase !== 'tirar') return fail('Ahora no toca tirar el dado', 409);
  if (!esMiTurno(e, actor.id)) return fail('No es tu turno', 403);
  const tirado = tirar(e, deps.rng, deps.ahora());
  const q = await preguntaPara(sala, sec, tirado.dificultad as Dificultad, deps);
  if (!q) return fail('El banco no tiene preguntas para este curso y tema', 409, 'sin_preguntas');
  const estado = asignarPregunta(tirado, q);
  return ok({ estado_juego: estado, secretos: agregarUsada(sec, q.id) }, { dado: estado.dado, dificultad: estado.dificultad });
}

async function responderSerp(sala: SalaDatos, actor: Actor, accion: Accion, deps: Deps): Promise<Salida> {
  const e = sala.estado_juego as SerpState;
  if (e.fase !== 'responder' || !e.pregunta) return fail('No hay pregunta pendiente', 409);
  if (!esMiTurno(e, actor.id)) return fail('No es tu turno', 403);
  if (accion.pregunta && accion.pregunta !== e.pregunta.id) return fail('La pregunta cambió', 409);
  if (accion.indice === undefined || accion.indice >= e.pregunta.opciones.length) return fail('Opción inválida', 400);
  const g = await deps.grade(e.pregunta.id, accion.indice);
  if (!g) return fail('Pregunta no encontrada', 404);
  const estado = resolver(e, g.correcta, deps.ahora());
  return ok({ estado_juego: estado, ...cierreEstado(estado) }, { correcta: g.correcta, correctaIndice: g.correctaIndice, explicacion: g.explicacion });
}

async function responderTrivia(sala: SalaDatos, actor: Actor, accion: Accion, deps: Deps): Promise<Salida> {
  const e = sala.estado_juego as TriviaState;
  if (e.fase !== 'pregunta' || !e.pregunta) return fail('La trivia terminó', 409);
  if (accion.pregunta && accion.pregunta !== e.pregunta.id) return fail('La pregunta cambió', 409);
  if (accion.indice === undefined || accion.indice >= e.pregunta.opciones.length) return fail('Opción inválida', 400);
  const ahora = deps.ahora();
  const g = await deps.grade(e.pregunta.id, accion.indice);
  if (!g) return fail('Pregunta no encontrada', 404);
  const r = registrarRespuesta(e, actor.id, g.correcta, ahora);
  if (!r.ok) return fail(r.error, 409);
  return ok({ estado_juego: r.state }, { correcta: g.correcta, pts: r.pts });
}

async function responderCarreraAccion(sala: SalaDatos, sec: Secretos, actor: Actor, accion: Accion, deps: Deps): Promise<Salida> {
  const e = sala.estado_juego as CarreraState;
  if (e.fase !== 'carrera') return fail('La carrera terminó', 409);
  const q = e.actual[actor.id];
  if (!q) return fail('No tienes pregunta pendiente', 409);
  if (accion.pregunta && accion.pregunta !== q.id) return fail('La pregunta cambió', 409);
  if (accion.indice === undefined || accion.indice >= q.opciones.length) return fail('Opción inválida', 400);
  const g = await deps.grade(q.id, accion.indice);
  if (!g) return fail('Pregunta no encontrada', 404);
  const siguiente = await preguntaPara(sala, sec, accion.siguiente ?? 'media', deps);
  const r = responderCarrera(e, actor.id, g.correcta, siguiente, deps.ahora());
  if (!r.ok) return fail(r.error, 409);
  const secretos = siguiente ? agregarUsada(sec, siguiente.id) : sec;
  return ok(
    { estado_juego: r.state, secretos, ...cierreEstado(r.state) },
    { correcta: g.correcta, correctaIndice: g.correctaIndice, explicacion: g.explicacion, avance: r.evento.avance, nitro: r.evento.nitro }
  );
}

async function accionTick(sala: SalaDatos, sec: Secretos, deps: Deps): Promise<Salida> {
  const e = sala.estado_juego;
  if (sala.estado !== 'en_juego' || !e) return ok({});
  const ahora = deps.ahora();
  if (e.tipo === 'trivia') {
    if (!debeCerrar(e, ahora) || !e.pregunta) return ok({});
    const g = await deps.grade(e.pregunta.id, -1);
    const anterior = { id: e.pregunta.id, correcta: g?.correctaIndice ?? -1, explicacion: g?.explicacion ?? '' };
    const estado = cerrarPregunta(e, anterior, sec.cola[e.idx + 1] ?? null, ahora);
    return ok({ estado_juego: estado, ...cierreEstado(estado) }, { avanzo: true });
  }
  if (e.tipo === 'carrera') {
    if (!venceTiempo(e, ahora)) return ok({});
    const estado = finalizarCarrera(e, 'tiempo');
    return ok({ estado_juego: estado, ...cierreEstado(estado) }, { avanzo: true });
  }
  if (!turnoVencido(e, ahora)) return ok({});
  return ok({ estado_juego: pasarTurno(e, ahora) }, { avanzo: true });
}

export async function aplicarAccion(sala: SalaDatos, sec: Secretos, actor: Actor, accion: Accion, deps: Deps): Promise<Salida> {
  if (accion.tipo === 'unirse') {
    if (esParticipante(sala, actor.id)) return ok({}, { yaEstaba: true });
    const c = puedeUnirse(sala, sala.participantes, actor.id);
    if (!c.ok) return fail(c.razon, 409);
    return ok({ participantes: agregarParticipante(sala.participantes, actor.id, actor.nombre) });
  }
  if (accion.tipo === 'salir') {
    if (!esParticipante(sala, actor.id)) return ok({});
    if (sala.estado !== 'espera') return fail('La partida ya empezó', 409);
    return ok({ participantes: quitarParticipante(sala.participantes, actor.id) });
  }
  if (accion.tipo === 'elegir_equipo') {
    if (!sala.config.elegir_equipo) return fail('El administrador arma los equipos en esta sala', 403);
    const equipo = accion.equipo;
    if (equipo === undefined) return fail('Falta el equipo', 400);
    const c = elegirEquipo(sala.participantes, actor.id, equipo, sala);
    if (!c.ok) return fail(c.razon, 409);
    return ok({ participantes: sala.participantes.map((p) => (p.user_id === actor.id ? { ...p, equipo } : p)) });
  }
  if (!esParticipante(sala, actor.id) && !(accion.tipo === 'tick' && actor.admin)) return fail('No participas en esta sala', 403);
  if (accion.tipo === 'tick') return accionTick(sala, sec, deps);
  if (sala.estado !== 'en_juego' || !sala.estado_juego) return fail('La partida no está en curso', 409);
  const e = sala.estado_juego;
  if (accion.tipo === 'tirar') return accionTirar(sala, sec, actor, deps);
  if (e.tipo === 'serpientes') return responderSerp(sala, actor, accion, deps);
  if (e.tipo === 'trivia') return responderTrivia(sala, actor, accion, deps);
  return responderCarreraAccion(sala, sec, actor, accion, deps);
}
