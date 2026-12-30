import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser, sbRest } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { vinculacionSchema } from '@/lib/schemas/cuenta.schema';
import { decidirVinculacion } from '@/lib/almarazSign';
import type { Vinculacion } from '@/types/cuenta';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function leer(userId: string): Promise<Vinculacion | null> {
  const rows = await sbRest<Vinculacion[]>(`vinculaciones_almaraz?user_id=eq.${encodeURIComponent(userId)}&select=*&limit=1`, { service: true });
  return rows[0] ?? null;
}

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  try {
    const vinculacion = await leer(auth.id);
    return jsonOk({ id_alumno: auth.perfil.id_alumno, vinculacion });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  if (!rateLimit(`vincular:${clientIp(request)}`, 20, 10 * 60 * 1000)) {
    return jsonError('Demasiados intentos. Inténtalo más tarde.', 429);
  }
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  let raw: unknown = null;
  try {
    raw = await request.json();
  } catch {
    raw = null;
  }
  const parsed = vinculacionSchema.safeParse(raw);
  if (!parsed.success) return jsonError('Datos de vinculación inválidos', 400);
  try {
    const existing = await leer(auth.id);
    const decision = decidirVinculacion({
      idAlmaraz: parsed.data.id_almaraz,
      curso: parsed.data.curso,
      generacion: parsed.data.generacion,
      token: parsed.data.token,
      secret: (process.env.ALMARAZ_SYNC_SECRET ?? '').trim(),
      nowMs: Date.now(),
      existing: existing ? { estado: existing.estado, id_almaraz: existing.id_almaraz } : null
    });
    if (!decision.ok) return jsonError(decision.error, decision.status);
    const fila = {
      user_id: auth.id,
      ...decision.fila,
      vinculado_en: decision.fila.estado === 'vinculado' ? new Date().toISOString() : null
    };
    await sbRest('vinculaciones_almaraz', {
      service: true,
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: fila
    });
    return jsonOk({ id_alumno: auth.perfil.id_alumno, vinculacion: fila });
  } catch (err) {
    return errorResponse(err);
  }
}
