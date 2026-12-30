import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser, sbRest } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { aiConfigSchema } from '@/lib/schemas/aiConfig.schema';
import { isValidModelId } from '@/lib/aiCatalog';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ConfigRow {
  modo: 'gratis' | 'propia';
  proveedor: string | null;
  modelo: string | null;
}

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  try {
    const rows = await sbRest<ConfigRow[]>(
      `configuracion_ia_usuario?user_id=eq.${encodeURIComponent(auth.id)}&select=modo,proveedor,modelo&limit=1`,
      { service: true }
    );
    return jsonOk({ config: rows[0] ?? null });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PUT(request: Request) {
  if (!rateLimit(`iacfg:${clientIp(request)}`, 30, 60 * 1000)) {
    return jsonError('Demasiados cambios. Inténtalo en un minuto.', 429);
  }
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  let raw: unknown = null;
  try {
    raw = await request.json();
  } catch {
    raw = null;
  }
  const parsed = aiConfigSchema.safeParse(raw);
  if (!parsed.success) return jsonError('Configuración de IA inválida', 400);
  const modelo = parsed.data.modelo ?? '';
  if (modelo && !isValidModelId(modelo)) return jsonError('ID de modelo inválido', 400);
  if (parsed.data.modo === 'propia' && !parsed.data.proveedor) return jsonError('Elige un proveedor', 400);
  try {
    await sbRest('configuracion_ia_usuario?on_conflict=user_id', {
      service: true,
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        user_id: auth.id,
        modo: parsed.data.modo,
        proveedor: parsed.data.proveedor ?? null,
        modelo: modelo || null,
        actualizado_en: new Date().toISOString()
      }
    });
    return jsonOk({ config: { modo: parsed.data.modo, proveedor: parsed.data.proveedor ?? null, modelo: modelo || null } });
  } catch (err) {
    return errorResponse(err);
  }
}
