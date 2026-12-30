import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { contarBanco, leerFila, publica } from '@/modules/multi/server/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!rateLimit(`juego-ip:${clientIp(request)}`, 900, 60000)) return jsonError('Demasiadas solicitudes', 429);
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  if (!rateLimit(`juego-est:${auth.id}`, 150, 60000)) return jsonError('Demasiadas solicitudes. Espera un momento.', 429);
  const sp = new URL(request.url).searchParams;
  const clave = (sp.get('sala') ?? '').trim().slice(0, 40);
  if (!clave) return jsonError('Falta la sala', 400);
  const v = parseInt(sp.get('v') ?? '-1', 10);
  try {
    const fila = await leerFila(clave);
    if (!fila) return jsonError('Sala no encontrada', 404);
    const ahora = Date.now();
    if (Number.isFinite(v) && v === fila.version) return jsonOk({ sinCambios: true, version: fila.version, ahora });
    const sinPreguntas = fila.estado === 'espera' ? (await contarBanco(fila.curso, fila.tema).catch(() => 1)) === 0 : false;
    const ej = fila.estado_juego as { tipo?: string } | null;
    return jsonOk({
      sinCambios: false,
      version: fila.version,
      ahora,
      sala: publica(fila),
      estado_juego: ej && ej.tipo ? ej : null,
      sin_preguntas: sinPreguntas,
      yo: auth.id
    });
  } catch (err) {
    return errorResponse(err);
  }
}
