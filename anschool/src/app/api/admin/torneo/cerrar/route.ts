import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { errorResponse, jsonError, jsonOk, sbRest } from '@/lib/server/sb';
import { guardAdmin, leerJson } from '@/lib/server/adminGuard';
import { cerrarSchema, recompensaEstadoSchema } from '@/lib/schemas/torneo.schema';
import { cerrarLiga } from '@/lib/server/torneoDb';
import { sincronizarSilencioso } from '@/lib/server/syncAuto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function aleatorio(): number {
  return randomBytes(4).readUInt32BE(0) / 4294967296;
}

export async function POST(request: Request) {
  const auth = await guardAdmin(request, 'torneo-cerrar', 10);
  if (auth instanceof NextResponse) return auth;
  const parsed = cerrarSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Liga inválida', 400);
  try {
    const r = await cerrarLiga(parsed.data.liga_id, aleatorio);
    if (!r) return jsonError('La liga no existe o ya está cerrada', 409);
    return jsonOk({ premios_generados: r.premios.length, participantes: r.ranking });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request) {
  const auth = await guardAdmin(request, 'torneo-cerrar', 60);
  if (auth instanceof NextResponse) return auth;
  const parsed = recompensaEstadoSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Datos inválidos', 400);
  try {
    const filas = await sbRest<Array<{ id: string; user_id: string | null; id_alumno: string | null }>>(
      `recompensas?id=eq.${parsed.data.id}&estado=eq.pendiente`,
      { service: true, method: 'PATCH', prefer: 'return=representation', body: { estado: 'aprobada' } }
    );
    const fila = filas[0];
    if (!fila) return jsonError('La recompensa no existe o no está pendiente', 404);
    if (fila.user_id) await sincronizarSilencioso(fila.user_id, fila.id_alumno);
    return jsonOk({ id: fila.id, estado: 'aprobada' });
  } catch (err) {
    return errorResponse(err);
  }
}
