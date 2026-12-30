import { z } from 'zod';

export const preguntaSchema = z.object({
  curso: z.string().trim().min(1).max(80),
  tema: z.string().trim().max(80).optional(),
  dificultad: z.enum(['facil', 'media', 'dificil']),
  enunciado: z.string().trim().min(3).max(1000),
  opciones: z.array(z.string().trim().min(1).max(300)).min(2).max(6),
  correcta: z.number().int().min(0).max(5),
  explicacion: z.string().trim().max(1000).optional(),
  activa: z.boolean().optional()
});

export const preguntaPatchSchema = preguntaSchema.partial().extend({ id: z.string().uuid() });

export const importarSchema = z.object({
  preguntas: z.array(z.unknown()).min(1).max(200),
  curso: z.string().trim().max(80).optional(),
  tema: z.string().trim().max(80).optional(),
  dificultad: z.enum(['facil', 'media', 'dificil']).optional()
});
