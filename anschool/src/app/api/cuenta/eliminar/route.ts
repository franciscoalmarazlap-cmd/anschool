import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser, sbDeleteAuthUser, sbRest } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { eliminarSchema } from '@/lib/schemas/cuenta.schema';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(request: Request) {
  if (!rateLimit(`eliminar:${clientIp(request)}`, 5, 60 * 60 * 1000)) {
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
  const parsed = eliminarSchema.safeParse(raw);
  if (!parsed.success) return jsonError('Escribe ELIMINAR para confirmar', 400);
  try {
    await sbRest(`perfiles?id=eq.${encodeURIComponent(auth.id)}`, { service: true, method: 'DELETE', prefer: 'return=minimal' });
    await sbDeleteAuthUser(auth.id);
    return jsonOk({ eliminada: true });
  } catch (err) {
    return errorResponse(err);
  }
}
