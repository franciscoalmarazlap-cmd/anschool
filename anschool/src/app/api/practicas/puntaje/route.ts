import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser, sbRest } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { puntajeSchema } from '@/lib/schemas/practicas.schema';
import { aplicarPuntaje } from '@/lib/puntajePractica';
import { sincronizarSilencioso } from '@/lib/server/syncAuto';
import type { EstadoEntrega } from '@/lib/practicas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!rateLimit(`punt-ip:${clientIp(request)}`, 120, 60000)) return jsonError('Demasiadas solicitudes', 429);
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  if (!rateLimit(`punt:${auth.id}`, 8, 60000)) return jsonError('Demasiados registros de puntaje. Espera un momento.', 429);
  let raw: unknown = null;
  try {
    raw = await request.json();
  } catch {
    raw = null;
  }
  const parsed = puntajeSchema.safeParse(raw);
  if (!parsed.success) return jsonError('Puntaje inválido', 400);
  try {
    const practicas = await sbRest<Array<{ id: string; tipo: string; estado: string; calificacion_minima: number }>>(
      `practicas?codigo_practica=eq.${encodeURIComponent(parsed.data.codigo)}&select=id,tipo,estado,calificacion_minima&limit=1`,
      { service: true }
    );
    const practica = practicas[0];
    if (!practica || practica.estado !== 'activa') return jsonError('Práctica no disponible', 404);
    if (practica.tipo !== 'estudio') return jsonError('Solo las prácticas de estudio registran puntaje', 400);
    const previas = await sbRest<Array<{ id: string; estado: EstadoEntrega; calificacion: number | null; puntaje_juego: number }>>(
      `entregas_practicas?practica_id=eq.${practica.id}&user_id=eq.${encodeURIComponent(auth.id)}&select=id,estado,calificacion,puntaje_juego&limit=1`,
      { service: true }
    );
    const previa = previas[0];
    const minima = Number(practica.calificacion_minima);
    const r = aplicarPuntaje({
      enviado: parsed.data.puntaje,
      puntajePrevio: previa ? Number(previa.puntaje_juego) : 0,
      calificacionPrevia: previa && previa.calificacion !== null ? Number(previa.calificacion) : null,
      minima,
      estadoActual: previa ? previa.estado : null
    });
    const cuerpo = { puntaje_juego: r.puntaje, calificacion: r.calificacion, estado: r.estado, actualizado_en: new Date().toISOString() };
    if (previa) await sbRest(`entregas_practicas?id=eq.${previa.id}`, { service: true, method: 'PATCH', prefer: 'return=minimal', body: cuerpo });
    else await sbRest('entregas_practicas', { service: true, method: 'POST', prefer: 'return=minimal', body: { ...cuerpo, practica_id: practica.id, user_id: auth.id } });
    if (r.cambio && r.aprobada) void sincronizarSilencioso(auth.id, auth.perfil.id_alumno);
    return jsonOk({ puntaje: r.puntaje, calificacion: r.calificacion, estado: r.estado, aprobada: r.aprobada, minima });
  } catch (err) {
    return errorResponse(err);
  }
}
