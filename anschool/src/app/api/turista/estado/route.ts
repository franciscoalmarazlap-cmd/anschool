import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { estadoDe, leerPartida, preguntasPorIds, rachasDe } from '@/modules/turista/server/repo';
import { tablaLideres, tablaEquipos } from '@/modules/turista/engine/lideres';
import { rachaActual } from '@/modules/turista/engine/racha';
import { fechaLocal } from '@/modules/turista/engine/racha';
import { contarBanco } from '@/modules/multi/server/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!rateLimit(`tur-ip:${clientIp(request)}`, 900, 60000)) return jsonError('Demasiadas solicitudes', 429);
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  if (!rateLimit(`tur-est:${auth.id}`, 150, 60000)) return jsonError('Demasiadas solicitudes. Espera un momento.', 429);
  const sp = new URL(request.url).searchParams;
  const id = (sp.get('partida') ?? '').trim().slice(0, 40);
  if (!id) return jsonError('Falta la partida', 400);
  const v = parseInt(sp.get('v') ?? '-1', 10);
  try {
    const fila = await leerPartida(id);
    if (!fila) return jsonError('Partida no encontrada', 404);
    const ahora = Date.now();
    if (Number.isFinite(v) && v === fila.version) return jsonOk({ sinCambios: true, version: fila.version, ahora });
    const estado = estadoDe(fila);
    if (!estado) return jsonError('La partida no está inicializada', 409);
    const yo = estado.empresas[auth.id] ?? null;
    let preguntas: unknown[] = [];
    if (yo && yo.pendiente && (yo.pendiente.tipo === 'examen' || yo.pendiente.tipo === 'preguntas_sat')) preguntas = await preguntasPorIds(yo.pendiente.ids);
    if (yo && yo.pendiente && yo.pendiente.tipo === 'pregunta_carta' && yo.pendiente.id) preguntas = await preguntasPorIds([yo.pendiente.id]);
    const rachas = await rachasDe(Object.keys(estado.empresas)).catch(() => ({}) as Record<string, string[]>);
    const hoy = fechaLocal(ahora);
    const mapa: Record<string, number> = {};
    for (const k of Object.keys(estado.empresas)) mapa[k] = rachaActual(rachas[k] ?? [], hoy);
    const sinPreguntas = estado.config.curso ? (await contarBanco(estado.config.curso, estado.config.tema).catch(() => 1)) === 0 : false;
    return jsonOk({
      sinCambios: false,
      version: fila.version,
      ahora,
      yo: auth.id,
      archivada: fila.archivada,
      nombre: fila.nombre,
      estado,
      preguntas,
      lideres: tablaLideres(estado, mapa),
      equipos: estado.config.modo === 'individual' ? [] : tablaEquipos(estado),
      sinPreguntas
    });
  } catch (err) {
    return errorResponse(err);
  }
}
