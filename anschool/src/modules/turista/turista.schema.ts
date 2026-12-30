import { z } from 'zod';
import { TIPOS_CLIENTE } from './acciones';

export { TIPOS_CLIENTE };

const id = z.string().trim().min(1).max(64);


export const accionSchema = z.object({
  partida: id,
  tipo: z.enum(TIPOS_CLIENTE),
  nombre: z.string().trim().max(30).optional(),
  forma: z.enum(['rectangular', 'cuadrada', 'torre']).optional(),
  color: z.string().trim().max(9).optional(),
  casilla: z.number().int().min(-1).max(63).optional(),
  monto: z.number().int().min(0).max(1000000).optional(),
  interes: z.number().int().min(0).max(100).optional(),
  plazoVueltas: z.number().int().min(1).max(20).optional(),
  rol: z.enum(['prestar', 'pedir']).optional(),
  con: id.optional(),
  a: id.optional(),
  aceptar: z.boolean().optional(),
  prestamoId: id.optional(),
  alianzaId: id.optional(),
  subastaId: id.optional(),
  accion: z.enum(['aceptar', 'renegociar', 'rechazar']).optional(),
  pctGan: z.number().int().min(0).max(100).optional(),
  pctSan: z.number().int().min(0).max(100).optional(),
  respuestas: z.array(z.number().int().min(-1).max(9)).max(15).optional(),
  respuesta: z.number().int().min(-1).max(9).optional(),
  codigo: z.string().trim().max(20).optional()
});

export const duracionSchema = z.object({
  tipo: z.enum(['semana', 'mes', 'curso', 'fechas']),
  inicia: z.number().int().min(0).optional(),
  termina: z.number().int().min(0).optional()
});

export const partidaSchema = z.object({
  nombre: z.string().trim().min(1).max(80),
  curso: z.string().trim().min(1).max(80),
  tema: z.string().trim().max(80).optional(),
  modo: z.enum(['individual', 'parejas', 'equipos']),
  tamanoEquipo: z.number().int().min(1).max(6).optional(),
  maxParticipantes: z.number().int().min(1).max(40),
  duracion: duracionSchema,
  capitalInicial: z.number().int().min(100).max(5000).optional(),
  maxExtraDiarios: z.number().int().min(0).max(10).optional(),
  maxExamenesConDado: z.number().int().min(0).max(10).optional(),
  examenPreguntas: z.number().int().min(3).max(15).optional(),
  subastaHoras: z.number().int().min(1).max(168).optional(),
  satTurnos: z.number().int().min(1).max(6).optional()
});

export const eventoProgSchema = z.object({
  desde: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hasta: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tipo: z.enum(['renta', 'bono']),
  lado: z.enum(['africa', 'asia', 'europa', 'america']),
  mult: z.number().min(1.1).max(3),
  titulo: z.string().trim().max(60).optional(),
  premio: z.object({ texto: z.string().trim().max(80).optional(), xp: z.number().int().min(0).max(5000), ancoins: z.number().int().min(0).max(5000) })
});

export const partidaAccionSchema = z.object({
  id,
  accion: z.enum(['iniciar', 'cerrar', 'reiniciar', 'archivar', 'desarchivar', 'eliminar', 'decision', 'cerrar_subasta', 'eventos']),
  eventos: z.array(eventoProgSchema).max(20).optional(),
  auto: z.boolean().optional(),
  decisionId: id.optional(),
  resolucion: z.enum(['banco', 'subastar']).optional(),
  subastaId: id.optional()
});

export const efectoSchema = z.object({
  tipo: z.enum(['ancoins', 'xp', 'ir_sat', 'avanzar', 'pregunta', 'consejo']),
  valor: z.number().int().min(-5000).max(5000).optional()
});

export const cartaSchema = z.object({
  tipo: z.enum(['mensaje', 'correo']),
  categoria: z.enum(['castigo', 'recompensa', 'tip', 'pregunta']),
  titulo: z.string().trim().min(1).max(80),
  texto: z.string().trim().min(1).max(400),
  efecto: efectoSchema,
  activa: z.boolean().optional()
});

export const cartaPatchSchema = z.object({
  id,
  tipo: z.enum(['mensaje', 'correo']).optional(),
  categoria: z.enum(['castigo', 'recompensa', 'tip', 'pregunta']).optional(),
  titulo: z.string().trim().min(1).max(80).optional(),
  texto: z.string().trim().min(1).max(400).optional(),
  efecto: efectoSchema.optional(),
  activa: z.boolean().optional()
});
