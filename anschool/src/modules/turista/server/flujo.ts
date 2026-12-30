import type { Accion, Carta, Ctx, EstadoJuego, Rng } from '../engine/types';
import { aplicar } from '../engine/motor';
import { fechaLocal } from '../engine/racha';
import { TIPOS_CLIENTE } from '../acciones';

export interface PreguntaPublica {
  id: string;
  enunciado: string;
  opciones: string[];
  dificultad: 'facil' | 'media' | 'dificil';
}

export interface Calificada {
  correcta: boolean;
  correctaIndice: number;
  explicacion: string;
}

export interface Deps {
  ahora: () => number;
  rng: Rng;
  cartas: Carta[];
  hayPreguntas: () => Promise<boolean>;
  pick: (o: { curso: string; tema?: string; dificultad?: 'facil' | 'media' | 'dificil'; n: number; excluir?: string[] }) => Promise<PreguntaPublica[]>;
  grade: (id: string, indice: number) => Promise<Calificada | null>;
  reclamarCofre: () => Promise<{ premio: 'xp' | 'ancoins'; valor: number } | null>;
  revertirCofre: () => Promise<void>;
}

export interface Actor {
  id: string;
  nombre: string;
  admin: boolean;
}

export type Cuerpo = Record<string, unknown> & { tipo: string };

export type Salida =
  | { ok: true; estado: EstadoJuego; resp: Record<string, unknown>; examen: boolean }
  | { ok: false; error: string; status: number; codigo?: string };

function falla(error: string, status: number = 400, codigo?: string): Salida {
  return { ok: false, error, status, codigo };
}

function crearCtx(deps: Deps, hayPreguntas: boolean): Ctx {
  const ahora = deps.ahora();
  return { rng: deps.rng, hoy: fechaLocal(ahora), ahora, cartas: deps.cartas, hayPreguntas };
}

function campo<T>(c: Cuerpo, k: string): T {
  return c[k] as T;
}

function accionMotor(actor: Actor, c: Cuerpo): Accion | null {
  const id = actor.id;
  switch (c.tipo) {
    case 'unirse':
      return { tipo: 'unirse', id, nombre: campo(c, 'nombre'), forma: campo(c, 'forma'), color: campo(c, 'color') };
    case 'tirar':
    case 'comprar':
    case 'omitir':
    case 'sat_multa':
    case 'pagar_deuda':
    case 'perdonar_xp':
    case 'quiebra':
      return { tipo: c.tipo, id };
    case 'evolucionar':
    case 'hipotecar':
    case 'deshipotecar':
    case 'vender':
      return { tipo: c.tipo, id, casilla: campo(c, 'casilla') };
    case 'prestamo_banco':
      return { tipo: 'prestamo_banco', id, monto: campo(c, 'monto') };
    case 'pagar_prestamo':
      return { tipo: 'pagar_prestamo', id, prestamoId: campo(c, 'prestamoId') };
    case 'prestamo_proponer':
      return { tipo: 'prestamo_proponer', id, con: campo(c, 'con'), rol: campo(c, 'rol'), monto: campo(c, 'monto'), interes: campo(c, 'interes'), plazoVueltas: campo(c, 'plazoVueltas') };
    case 'prestamo_responder':
      return { tipo: 'prestamo_responder', id, prestamoId: campo(c, 'prestamoId'), aceptar: campo(c, 'aceptar') === true };
    case 'alianza_proponer':
      return { tipo: 'alianza_proponer', id, con: campo(c, 'con'), pctGan: campo(c, 'pctGan'), pctSan: campo(c, 'pctSan') };
    case 'alianza_responder':
      return { tipo: 'alianza_responder', id, alianzaId: campo(c, 'alianzaId'), accion: campo(c, 'accion'), pctGan: campo(c, 'pctGan'), pctSan: campo(c, 'pctSan') };
    case 'alianza_romper':
      return { tipo: 'alianza_romper', id, alianzaId: campo(c, 'alianzaId') };
    case 'ayudar_aliado':
      return { tipo: 'ayudar_aliado', id, a: campo(c, 'a'), monto: campo(c, 'monto') };
    case 'reaccion':
      return { tipo: 'reaccion', id, codigo: campo(c, 'codigo'), a: campo(c, 'a') };
    case 'pujar':
      return { tipo: 'pujar', id, subastaId: campo(c, 'subastaId'), monto: campo(c, 'monto') };
    case 'elegir_propiedad_deuda':
      return { tipo: 'elegir_propiedad_deuda', id, prestamoId: campo(c, 'prestamoId'), casilla: campo(c, 'casilla') };
    default:
      return null;
  }
}

async function calificar(deps: Deps, ids: string[], resp: number[]): Promise<{ aciertos: number; detalle: Array<{ id: string; correcta: boolean; correctaIndice: number; explicacion: string }> } | null> {
  const detalle: Array<{ id: string; correcta: boolean; correctaIndice: number; explicacion: string }> = [];
  let aciertos = 0;
  for (let i = 0; i < ids.length; i++) {
    const g = await deps.grade(ids[i], resp[i] ?? -1);
    if (!g) return null;
    const correcta = g.correcta && (resp[i] ?? -1) >= 0;
    if (correcta) aciertos += 1;
    detalle.push({ id: ids[i], correcta, correctaIndice: g.correctaIndice, explicacion: g.explicacion });
  }
  return { aciertos, detalle };
}

export async function ejecutarJugador(estado: EstadoJuego, actor: Actor, cuerpo: Cuerpo, deps: Deps): Promise<Salida> {
  if (!(TIPOS_CLIENTE as ReadonlyArray<string>).includes(cuerpo.tipo)) return falla('Acción inválida');
  const tipo = cuerpo.tipo;
  const cfg = estado.config;
  const base = (e: EstadoJuego, a: Accion, hay: boolean = true) => aplicar(e, a, crearCtx(deps, hay));
  let s = estado;
  const tk = base(s, { tipo: 'tick' });
  if (tk.ok) s = tk.estado;
  const tomar = (r: ReturnType<typeof aplicar>): Salida | null => (r.ok ? null : falla(r.error ?? 'No se pudo', 409));
  const e = s.empresas[actor.id];
  const resp: Record<string, unknown> = {};

  if (tipo === 'examen_iniciar') {
    if (!e) return falla('No participas en esta partida', 403);
    const preguntas = await deps.pick({ curso: cfg.curso, tema: cfg.tema || undefined, n: cfg.examenPreguntas });
    if (!preguntas.length) return falla('El banco no tiene preguntas para este curso: el examen se omite', 409, 'sin_preguntas');
    const r = base(s, { tipo: 'fijar_pendiente', id: actor.id, pendiente: { tipo: 'examen', ids: preguntas.map((q) => q.id) } });
    const f = tomar(r);
    if (f) return f;
    resp.preguntas = preguntas;
    return { ok: true, estado: r.estado, resp, examen: false };
  }
  if (tipo === 'examen_cancelar') {
    const r = base(s, { tipo: 'fijar_pendiente', id: actor.id, pendiente: null });
    return tomar(r) ?? { ok: true, estado: r.estado, resp, examen: false };
  }
  if (tipo === 'examen_responder') {
    const p = e?.pendiente;
    if (!p || p.tipo !== 'examen') return falla('No hay un examen en curso', 409);
    const resps = (cuerpo.respuestas as number[] | undefined) ?? [];
    const cal = await calificar(deps, p.ids, resps);
    if (!cal) return falla('Pregunta no encontrada', 404);
    const pct = Math.round((100 * cal.aciertos) / p.ids.length);
    const r = base(s, { tipo: 'examen_resultado', id: actor.id, pct });
    const f = tomar(r);
    if (f) return f;
    resp.pct = pct;
    resp.aciertos = cal.aciertos;
    resp.total = p.ids.length;
    resp.detalle = cal.detalle;
    resp.dados = r.info?.dados ?? 0;
    resp.tope = r.info?.tope ?? false;
    return { ok: true, estado: r.estado, resp, examen: true };
  }
  if (tipo === 'sat_iniciar') {
    if (!e) return falla('No participas en esta partida', 403);
    let preguntas = await deps.pick({ curso: cfg.curso, tema: cfg.tema || undefined, dificultad: 'dificil', n: 2 });
    if (preguntas.length < 2) preguntas = await deps.pick({ curso: cfg.curso, tema: cfg.tema || undefined, n: 2 });
    if (preguntas.length < 2) return falla('No hay suficientes preguntas: usa la multa o espera turnos', 409, 'sin_preguntas');
    const r = base(s, { tipo: 'fijar_pendiente', id: actor.id, pendiente: { tipo: 'preguntas_sat', ids: preguntas.map((q) => q.id) } });
    const f = tomar(r);
    if (f) return f;
    resp.preguntas = preguntas;
    return { ok: true, estado: r.estado, resp, examen: false };
  }
  if (tipo === 'sat_responder') {
    const p = e?.pendiente;
    if (!p || p.tipo !== 'preguntas_sat') return falla('No hay preguntas del SAT en curso', 409);
    const cal = await calificar(deps, p.ids, (cuerpo.respuestas as number[] | undefined) ?? []);
    if (!cal) return falla('Pregunta no encontrada', 404);
    const r = base(s, { tipo: 'sat_resultado', id: actor.id, aciertos: cal.aciertos, total: p.ids.length });
    const f = tomar(r);
    if (f) return f;
    resp.detalle = cal.detalle;
    resp.libre = cal.aciertos === p.ids.length;
    return { ok: true, estado: r.estado, resp, examen: false };
  }
  if (tipo === 'carta_responder') {
    const p = e?.pendiente;
    if (!p || p.tipo !== 'pregunta_carta' || !p.id) return falla('No hay pregunta sorpresa', 409);
    const cal = await calificar(deps, [p.id], [typeof cuerpo.respuesta === 'number' ? cuerpo.respuesta : -1]);
    if (!cal) return falla('Pregunta no encontrada', 404);
    const r = base(s, { tipo: 'carta_pregunta_resultado', id: actor.id, correcta: cal.aciertos === 1 });
    const f = tomar(r);
    if (f) return f;
    resp.detalle = cal.detalle;
    resp.correcta = cal.aciertos === 1;
    return { ok: true, estado: r.estado, resp, examen: false };
  }
  if (tipo === 'cofre_abrir') {
    if (!e) return falla('No participas en esta partida', 403);
    const c = await deps.reclamarCofre();
    if (!c) return falla('No tienes un cofre disponible hoy', 409, 'sin_cofre');
    const r = base(s, { tipo: 'cofre_aplicar', id: actor.id, premio: c.premio, valor: c.valor });
    if (!r.ok) {
      await deps.revertirCofre();
      return falla(r.error ?? 'No se pudo abrir el cofre', 409);
    }
    resp.premio = c.premio;
    resp.valor = c.valor;
    return { ok: true, estado: r.estado, resp, examen: false };
  }

  const accion = accionMotor(actor, cuerpo);
  if (!accion) return falla('Acción inválida');
  if (tipo === 'unirse') {
    const r = base(s, accion);
    return tomar(r) ?? { ok: true, estado: r.estado, resp, examen: false };
  }
  if (!e) return falla('No participas en esta partida', 403);
  const hay = tipo === 'tirar' ? await deps.hayPreguntas() : true;
  let r = base(s, accion, hay);
  const f = tomar(r);
  if (f) return f;
  resp.info = r.info ?? {};
  const ne = r.estado.empresas[actor.id];
  if (tipo === 'tirar' && ne.pendiente && ne.pendiente.tipo === 'pregunta_carta' && !ne.pendiente.id) {
    const q = await deps.pick({ curso: cfg.curso, tema: cfg.tema || undefined, n: 1 });
    const fijar = q.length
      ? base(r.estado, { tipo: 'fijar_pendiente', id: actor.id, pendiente: { tipo: 'pregunta_carta', id: q[0].id, valor: ne.pendiente.valor } })
      : base(r.estado, { tipo: 'fijar_pendiente', id: actor.id, pendiente: null });
    if (fijar.ok) r = fijar;
  }
  return { ok: true, estado: r.estado, resp, examen: false };
}

export async function ejecutarAdmin(estado: EstadoJuego, cuerpo: { accion: string; decisionId?: string; resolucion?: 'banco' | 'subastar'; subastaId?: string; eventos?: unknown; auto?: boolean }, deps: Deps): Promise<Salida> {
  const c = crearCtx(deps, true);
  let a: Accion | null = null;
  if (cuerpo.accion === 'iniciar') a = { tipo: 'admin_iniciar' };
  else if (cuerpo.accion === 'cerrar') a = { tipo: 'admin_cerrar' };
  else if (cuerpo.accion === 'reiniciar') a = { tipo: 'admin_reiniciar' };
  else if (cuerpo.accion === 'decision' && cuerpo.decisionId && cuerpo.resolucion) a = { tipo: 'admin_decision', decisionId: cuerpo.decisionId, resolucion: cuerpo.resolucion };
  else if (cuerpo.accion === 'eventos') a = { tipo: 'admin_eventos', eventos: cuerpo.eventos ?? [], auto: cuerpo.auto !== false };
  else if (cuerpo.accion === 'cerrar_subasta' && cuerpo.subastaId) a = { tipo: 'admin_cerrar_subasta', subastaId: cuerpo.subastaId };
  if (!a) return falla('Acción inválida');
  const r = aplicar(estado, a, c);
  if (!r.ok) return falla(r.error ?? 'No se pudo', 409);
  return { ok: true, estado: r.estado, resp: {}, examen: false };
}
