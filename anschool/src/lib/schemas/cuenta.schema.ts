import { z } from 'zod';

export const vinculacionSchema = z.object({
  id_almaraz: z.string().trim().min(1).max(20),
  curso: z.string().trim().max(80).optional(),
  generacion: z.string().trim().max(80).optional(),
  token: z.string().trim().max(200).optional()
});

export const eliminarSchema = z.object({
  confirmar: z.literal('ELIMINAR')
});
