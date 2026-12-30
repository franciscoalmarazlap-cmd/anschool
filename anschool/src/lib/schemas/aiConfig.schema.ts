import { z } from 'zod';

export const aiConfigSchema = z.object({
  modo: z.enum(['gratis', 'propia']),
  proveedor: z.enum(['google-ai-studio', 'groq', 'nvidia-nim', 'openrouter']).optional(),
  modelo: z.string().trim().max(120).optional()
});
