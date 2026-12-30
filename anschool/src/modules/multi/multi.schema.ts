import { z } from 'zod';

const difSchema = z.enum(['facil', 'media', 'dificil']);

export const configSchema = z.object({
  regla_dado: z.enum(['equilibrado', 'inverso']).optional(),
  fallo: z.enum(['no_avanza', 'retrocede']).optional(),
  duracion_pregunta_s: z.number().int().min(5).max(120).optional(),
  num_preguntas: z.number().int().min(3).max(30).optional(),
  duracion_min: z.number().int().min(0).max(60).optional(),
  elegir_equipo: z.boolean().optional()
});

export const salaSchema = z.object({
  nombre: z.string().trim().min(1).max(80),
  juego: z.enum(['carrera', 'trivia', 'serpientes']),
  curso: z.string().trim().min(1).max(80),
  tema: z.string().trim().max(80).optional(),
  modo: z.enum(['individual', 'parejas', 'equipos']),
  max_participantes: z.number().int().min(1).max(12),
  tamano_equipo: z.number().int().min(1).max(6).optional(),
  config: configSchema.optional()
});

export const salaAccionSchema = z.object({
  id: z.string().trim().min(1).max(40),
  accion: z.enum(['equipos_manual', 'equipos_aleatorio', 'equipos_completar', 'equipos_limpiar', 'permitir_elegir', 'iniciar', 'terminar', 'expulsar']),
  asignaciones: z.array(z.object({ user_id: z.string().trim().min(1).max(40), equipo: z.number().int().min(0).max(11) })).max(12).optional(),
  user_id: z.string().trim().min(1).max(40).optional(),
  valor: z.boolean().optional()
});

export const accionSchema = z.object({
  tipo: z.enum(['unirse', 'salir', 'elegir_equipo', 'tirar', 'responder', 'tick']),
  sala: z.string().trim().max(40).optional(),
  codigo: z.string().trim().max(12).optional(),
  equipo: z.number().int().min(0).max(11).optional(),
  indice: z.number().int().min(0).max(9).optional(),
  pregunta: z.string().trim().max(64).optional(),
  siguiente: difSchema.optional()
});
