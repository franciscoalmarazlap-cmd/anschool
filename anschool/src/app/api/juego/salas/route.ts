import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser, sbRest } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { bancoPorSala, clave, type SalaFila } from '@/modules/multi/server/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!rateLimit(`juego-ip:${clientIp(request)}`, 600, 60000)) return jsonError('Demasiadas solicitudes', 429);
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  if (!rateLimit(`juego-lista:${auth.id}`, 60, 60000)) return jsonError('Demasiadas solicitudes. Espera un momento.', 429);
  try {
    const desde = encodeURIComponent(new Date(Date.now() - 12 * 3600 * 1000).toISOString());
    const filas = await sbRest<SalaFila[]>(
      `salas_juego?estado=in.(espera,en_juego)&actualizada_en=gte.${desde}&select=*&order=creada_en.desc&limit=60`,
      { service: true }
    );
    const banco = await bancoPorSala(filas);
    const salas = filas.map((f) => {
      const lista = Array.isArray(f.participantes) ? (f.participantes as Array<{ user_id: string }>) : [];
      const unido = lista.some((p) => p.user_id === auth.id);
      return {
        id: f.id,
        codigo: f.codigo,
        nombre: f.nombre,
        juego: f.juego,
        curso: f.curso,
        tema: f.tema,
        modo: f.modo,
        max_participantes: f.max_participantes,
        tamano_equipo: f.tamano_equipo,
        estado: f.estado,
        participantes: lista.length,
        unido,
        sin_preguntas: (banco.get(clave(f.curso, f.tema)) ?? 0) === 0
      };
    });
    return jsonOk({ salas: salas.filter((s) => s.estado === 'espera' || s.unido) });
  } catch (err) {
    return errorResponse(err);
  }
}
