import { NextResponse } from 'next/server';
import { clientIp, jsonError, requireAdmin, type AuthCtx } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function guardAdmin(request: Request, bucket: string, max: number = 120): Promise<AuthCtx | NextResponse> {
  if (!rateLimit(`adm-ip:${clientIp(request)}`, 400, 60000)) return jsonError('Demasiadas solicitudes', 429);
  const auth = await requireAdmin(request);
  if (auth instanceof NextResponse) return auth;
  if (!rateLimit(`adm:${bucket}:${auth.id}`, max, 60000)) return jsonError('Demasiadas solicitudes. Espera un momento.', 429);
  return auth;
}

export async function leerJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function textoBusqueda(valor: string | null): string {
  return (valor ?? '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 60);
}

export function soloUuid(valor: string | null): string {
  return valor && UUID_RE.test(valor) ? valor : '';
}
