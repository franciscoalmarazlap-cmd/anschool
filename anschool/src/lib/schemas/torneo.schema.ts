import { z } from 'zod';

const TEXTO_RE = /^[\p{L}\p{N} _.\-]{0,80}$/u;

export const ligaSchema = z.object({
  nombre: z.string().trim().min(1).max(100),
  modo: z.enum(['puntos', 'duelo', 'jefe']),
  inicio_dia: z.number().int().min(0).max(6).optional(),
  duracion_dias: z.number().int().min(1).max(31).optional(),
  offset_min: z.number().int().min(-720).max(840).optional(),
  bono_jefe: z.number().int().min(1).max(10).optional(),
  inicia: z.string().max(40).optional(),
  termina: z.string().max(40).optional()
});

export const recompensaSchema = z.object({
  liga_id: z.string().uuid().optional(),
  puesto: z.number().int().min(0).max(100),
  puntaje_minimo: z.number().min(0).max(1000000).optional(),
  tipo: z.enum(['cupon', 'beca', 'personalizada']),
  descripcion: z.string().trim().min(1).max(300),
  valor: z.string().trim().max(120).optional()
});

export const recompensaEstadoSchema = z.object({
  id: z.string().uuid(),
  estado: z.enum(['aprobada'])
});

export const cerrarSchema = z.object({
  liga_id: z.string().uuid()
});

export const enlaceFirmadoSchema = z.object({
  id_alumno: z.string().trim().min(4).max(14),
  curso: z.string().trim().regex(TEXTO_RE),
  gen: z.string().trim().regex(TEXTO_RE).optional(),
  tema: z.string().trim().regex(TEXTO_RE).optional(),
  practica: z.string().trim().max(40).optional(),
  dias: z.number().int().min(1).max(30).optional()
});

export const syncManualSchema = z.object({
  id_alumno: z.string().trim().min(4).max(14).optional(),
  recompensa_id: z.string().uuid().optional()
});
