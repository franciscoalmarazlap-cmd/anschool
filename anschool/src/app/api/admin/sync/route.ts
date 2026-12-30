import { NextResponse } from 'next/server';
import { errorResponse, jsonError, jsonOk } from '@/lib/server/sb';
import { guardAdmin, leerJson } from '@/lib/server/adminGuard';
import { syncManualSchema } from '@/lib/schemas/torneo.schema';
import { destinoSync } from '@/lib/almarazSync';
import { isAlumnoId, normalizeAlumnoId } from '@/lib/almaraz';
import { empujarAAlmaraz, marcarSincronizados, payloadsDeUsuario, perfilPorIdAlumno } from '@/lib/server/almarazData';
import { sbRest } from '@/lib/server/sb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await guardAdmin(request, 'sync', 20);
  if (auth instanceof NextResponse) return auth;
  const parsed = syncManualSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Datos inválidos', 400);
  const destino = destinoSync(process.env.ALMARAZ_SYNC_URL);
  const secreto = (process.env.ALMARAZ_SYNC_SECRET ?? '').trim();
  try {
    let idAlumno = parsed.data.id_alumno ? normalizeAlumnoId(parsed.data.id_alumno) : '';
    let userId = '';
    if (parsed.data.recompensa_id) {
      const filas = await sbRest<Array<{ user_id: string | null; id_alumno: string | null }>>(`recompensas?id=eq.${parsed.data.recompensa_id}&select=user_id,id_alumno&limit=1`, { service: true });
      if (!filas[0] || !filas[0].user_id || !filas[0].id_alumno) return jsonError('Recompensa sin alumno asignado', 404);
      userId = filas[0].user_id;
      idAlumno = filas[0].id_alumno;
    } else {
      if (!isAlumnoId(idAlumno)) return jsonError('ID de alumno inválido (formato An_XXXXX)', 400);
      const perfil = await perfilPorIdAlumno(idAlumno);
      if (!perfil) return jsonError('Alumno no encontrado', 404);
      userId = perfil.id;
    }
    const { payloads, premioIds } = await payloadsDeUsuario(userId, idAlumno);
    if (!destino || !secreto) return jsonOk({ estado: 'no_configurado', payloads });
    const r = await empujarAAlmaraz(destino, secreto, payloads);
    if (r.fallidos === 0) await marcarSincronizados(premioIds);
    return jsonOk({ estado: r.fallidos === 0 ? 'sincronizado' : 'parcial', ...r });
  } catch (err) {
    return errorResponse(err);
  }
}
