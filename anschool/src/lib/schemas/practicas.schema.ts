import { z } from 'zod';

const TEXTO_RE = /^[\p{L}\p{N} _.\-]{0,80}$/u;
const CODIGO_RE = /^[A-Za-z0-9_-]{1,40}$/;

export const practicaCamposSchema = z.object({
  titulo: z.string().trim().min(1).max(120),
  materia: z.string().trim().max(120).optional(),
  curso: z.string().trim().regex(TEXTO_RE).optional(),
  tema: z.string().trim().regex(TEXTO_RE).optional(),
  tipo: z.enum(['estudio', 'proyecto']),
  instrucciones: z.string().trim().max(8000).optional(),
  codigo_practica: z.string().trim().regex(CODIGO_RE),
  calificacion_minima: z.number().min(0).max(10).optional(),
  estado: z.enum(['activa', 'pausada']).optional(),
  rubrica: z.array(z.object({ criterio: z.string().trim().min(1).max(160), peso: z.number().min(0).max(100) })).max(20).optional(),
  juego: z.enum(['', 'carrera', 'trivia', 'serpientes', 'turista']).optional()
});

export const practicaPatchSchema = practicaCamposSchema.partial().extend({ id: z.string().uuid() });

export const entregaSchema = z.object({
  codigo: z.string().trim().regex(CODIGO_RE),
  enlace: z.string().trim().max(500).optional(),
  texto: z.string().trim().max(4000).optional()
});

export const puntajeSchema = z.object({
  codigo: z.string().trim().regex(CODIGO_RE),
  puntaje: z.number().min(0).max(100000)
});

export const revisionSchema = z.object({
  id: z.string().uuid(),
  calificacion: z.number().min(0).max(10),
  retroalimentacion: z.string().trim().max(4000).optional()
});
