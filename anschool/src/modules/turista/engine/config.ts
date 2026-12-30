import type { ConfigPartida, Duracion, EstadoJuego, EventoProgramado, ModoEquipos } from './types';
import { CASILLAS_PAIS } from './board';
import { tamanoEquipo } from '@/modules/multi/engines/teams';

export const DIA_MS = 86400000;

export const CONFIG_DEFECTO: ConfigPartida = {
  nombre: 'Global Tech Tour',
  curso: '',
  tema: '',
  modo: 'individual',
  tamanoEquipo: 1,
  maxParticipantes: 12,
  duracion: { tipo: 'semana', inicia: null, termina: null },
  capitalInicial: 500,
  maxExtraDiarios: 3,
  maxExamenesConDado: 2,
  examenPreguntas: 5,
  subastaHoras: 24,
  satTurnos: 3,
  eventos: [],
  eventosAuto: true
};

function entero(v: unknown, min: number, max: number, def: number): number {
  const n = typeof v === 'number' ? Math.round(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
}

function texto(v: unknown, max: number, def: string): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : def;
}

function fechaOpc(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : null;
}

export function normalizarDuracion(raw: unknown): Duracion {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const tipo = r.tipo === 'mes' || r.tipo === 'curso' || r.tipo === 'fechas' ? r.tipo : 'semana';
  if (tipo !== 'fechas') return { tipo, inicia: null, termina: null };
  const inicia = fechaOpc(r.inicia);
  let termina = fechaOpc(r.termina);
  if (inicia !== null && (termina === null || termina <= inicia)) termina = inicia + 7 * DIA_MS;
  return { tipo, inicia, termina };
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const LADOS_OK = ['africa', 'asia', 'europa', 'america'];

export function normalizarEventos(raw: unknown): EventoProgramado[] {
  if (!Array.isArray(raw)) return [];
  const out: EventoProgramado[] = [];
  for (const x of raw.slice(0, 20)) {
    const r = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const desde = typeof r.desde === 'string' && FECHA.test(r.desde) ? r.desde : null;
    const hasta = typeof r.hasta === 'string' && FECHA.test(r.hasta) ? r.hasta : null;
    if (!desde || !hasta || hasta < desde) continue;
    const tipo = r.tipo === 'bono' ? 'bono' : 'renta';
    const lado = LADOS_OK.includes(r.lado as string) ? (r.lado as EventoProgramado['lado']) : 'africa';
    const multRaw = typeof r.mult === 'number' && Number.isFinite(r.mult) ? r.mult : 1.5;
    const mult = Math.round(Math.min(3, Math.max(1.1, multRaw)) * 10) / 10;
    const p = (r.premio && typeof r.premio === 'object' ? r.premio : {}) as Record<string, unknown>;
    out.push({
      id: `${desde}|${hasta}|${tipo}|${lado}`,
      desde,
      hasta,
      tipo,
      lado,
      mult,
      titulo: texto(r.titulo, 60, ''),
      premio: { texto: texto(p.texto, 80, ''), xp: entero(p.xp, 0, 5000, 0), ancoins: entero(p.ancoins, 0, 5000, 0) }
    });
  }
  return out.filter((e, i) => out.findIndex((y) => y.id === e.id) === i);
}

export function normalizarConfig(raw: unknown): ConfigPartida {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const modo: ModoEquipos = r.modo === 'parejas' || r.modo === 'equipos' ? r.modo : 'individual';
  return {
    nombre: texto(r.nombre, 80, CONFIG_DEFECTO.nombre) || CONFIG_DEFECTO.nombre,
    curso: texto(r.curso, 80, ''),
    tema: texto(r.tema, 80, ''),
    modo,
    tamanoEquipo: tamanoEquipo(modo, entero(r.tamanoEquipo, 1, 6, 2)),
    maxParticipantes: entero(r.maxParticipantes, 1, 40, CONFIG_DEFECTO.maxParticipantes),
    duracion: normalizarDuracion(r.duracion),
    capitalInicial: entero(r.capitalInicial, 100, 5000, CONFIG_DEFECTO.capitalInicial),
    maxExtraDiarios: entero(r.maxExtraDiarios, 0, 10, CONFIG_DEFECTO.maxExtraDiarios),
    maxExamenesConDado: entero(r.maxExamenesConDado, 0, 10, CONFIG_DEFECTO.maxExamenesConDado),
    examenPreguntas: entero(r.examenPreguntas, 3, 15, CONFIG_DEFECTO.examenPreguntas),
    subastaHoras: entero(r.subastaHoras, 1, 168, CONFIG_DEFECTO.subastaHoras),
    satTurnos: entero(r.satTurnos, 1, 6, CONFIG_DEFECTO.satTurnos),
    eventos: normalizarEventos(r.eventos),
    eventosAuto: r.eventosAuto !== false
  };
}

export function calcularTermino(d: Duracion, ahora: number): { inicia: number; termina: number | null } {
  if (d.tipo === 'fechas') return { inicia: d.inicia ?? ahora, termina: d.termina };
  if (d.tipo === 'semana') return { inicia: ahora, termina: ahora + 7 * DIA_MS };
  if (d.tipo === 'mes') return { inicia: ahora, termina: ahora + 30 * DIA_MS };
  return { inicia: ahora, termina: null };
}

export function paisesVacios(): EstadoJuego['paises'] {
  const out: EstadoJuego['paises'] = {};
  for (const i of CASILLAS_PAIS) out[String(i)] = { owner: null, nivel: 0, hipotecado: false, invertido: 0 };
  return out;
}

export function crearEstado(raw: unknown): EstadoJuego {
  return {
    v: 1,
    estado: 'espera',
    config: normalizarConfig(raw),
    empresas: {},
    orden: [],
    paises: paisesVacios(),
    alianzas: [],
    prestamos: [],
    subastas: [],
    decisiones: [],
    banco: { emitido: 0, absorbido: 0 },
    pozo: 0,
    seq: 0,
    siguienteId: 1,
    eventos: [],
    inicia: null,
    termina: null,
    ganadores: null,
    historial: []
  };
}

export function leerEstado(raw: unknown): EstadoJuego | null {
  const r = raw as Partial<EstadoJuego> | null;
  if (!r || typeof r !== 'object' || r.v !== 1 || !r.empresas || !r.paises) return null;
  if (Object.keys(r.paises).length !== CASILLAS_PAIS.length) return null;
  return r as EstadoJuego;
}
