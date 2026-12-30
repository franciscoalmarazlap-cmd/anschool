import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser, sbRest } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import type { PartidaFila } from '@/modules/turista/server/repo';
import { normalizarConfig } from '@/modules/turista/engine/config';
import { contarBanco } from '@/modules/multi/server/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!rateLimit(`tur-ip:${clientIp(request)}`, 600, 60000)) return jsonError('Demasiadas solicitudes', 429);
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  if (!rateLimit(`tur-lista:${auth.id}`, 60, 60000)) return jsonError('Demasiadas solicitudes. Espera un momento.', 429);
  try {
    const filas = await sbRest<Array<Pick<PartidaFila, 'id' | 'nombre' | 'estado' | 'config' | 'inicia' | 'termina' | 'version'> & { emp: Record<string, unknown> | null }>>(
      'turista_partidas?archivada=eq.false&select=id,nombre,estado,config,inicia,termina,version,emp:estado_juego->empresas&order=creada_en.desc&limit=30',
      { service: true }
    );
    const partidas = [];
    for (const f of filas) {
      const config = normalizarConfig(f.config);
      const emp = f.emp && typeof f.emp === 'object' ? f.emp : {};
      const sinPreguntas = config.curso ? (await contarBanco(config.curso, config.tema).catch(() => 1)) === 0 : false;
      partidas.push({
        id: f.id,
        nombre: f.nombre,
        estado: f.estado,
        curso: config.curso,
        tema: config.tema,
        modo: config.modo,
        maxParticipantes: config.maxParticipantes,
        duracion: config.duracion,
        inicia: f.inicia,
        termina: f.termina,
        jugadores: Object.keys(emp).length,
        unido: Object.prototype.hasOwnProperty.call(emp, auth.id),
        sinPreguntas
      });
    }
    return jsonOk({ partidas, yo: auth.id });
  } catch (err) {
    return errorResponse(err);
  }
}
