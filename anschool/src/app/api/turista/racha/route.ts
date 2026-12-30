import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { leerRacha } from '@/modules/turista/server/repo';
import { cofreDisponible, fechaLocal, mejorRacha, rachaActual } from '@/modules/turista/engine/racha';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!rateLimit(`tur-ip:${clientIp(request)}`, 600, 60000)) return jsonError('Demasiadas solicitudes', 429);
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  if (!rateLimit(`tur-racha:${auth.id}`, 60, 60000)) return jsonError('Demasiadas solicitudes. Espera un momento.', 429);
  try {
    const ahora = Date.now();
    const hoy = fechaLocal(ahora);
    const desde = fechaLocal(ahora - 400 * 86400000);
    const filas = await leerRacha(auth.id, desde);
    const hechos = filas.filter((f) => f.examen_completado).map((f) => f.fecha);
    const fila = filas.find((f) => f.fecha === hoy) ?? null;
    return jsonOk({
      hoy,
      dias: filas.map((f) => ({ fecha: f.fecha, examen: f.examen_completado, recompensa: f.recompensa })),
      actual: rachaActual(hechos, hoy),
      mejor: mejorRacha(hechos),
      cofreDisponible: cofreDisponible(fila),
      cofreAbierto: !!fila && !!fila.recompensa
    });
  } catch (err) {
    return errorResponse(err);
  }
}
