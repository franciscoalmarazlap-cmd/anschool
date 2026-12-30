import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser, sbRest } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { modoDelDia, posicionDe } from '@/lib/torneo';
import { configDeLiga, definidasDe, ligaActiva, rankingDeLiga, type RecompensaFila } from '@/lib/server/torneoDb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!rateLimit(`tor-ip:${clientIp(request)}`, 240, 60000)) return jsonError('Demasiadas solicitudes', 429);
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  if (!rateLimit(`tor:${auth.id}`, 40, 60000)) return jsonError('Demasiadas solicitudes. Espera un momento.', 429);
  try {
    const ahora = new Date();
    const liga = await ligaActiva(ahora);
    const mis = await sbRest<RecompensaFila[]>(
      `recompensas?user_id=eq.${encodeURIComponent(auth.id)}&estado=in.(pendiente,aprobada,sincronizada)&select=id,puesto,tipo,descripcion,valor,codigo,estado,creada_en&order=creada_en.desc&limit=50`,
      { service: true }
    );
    const mis_premios = mis.map((p) => ({
      id: p.id,
      puesto: p.puesto,
      tipo: p.tipo,
      descripcion: p.descripcion,
      valor: p.valor,
      estado: p.estado,
      codigo: p.estado === 'pendiente' ? null : p.codigo
    }));
    const definidas = await definidasDe(liga ? liga.id : null);
    const premios_definidos = definidas.map((d) => ({ id: d.id, puesto: d.puesto, puntaje_minimo: d.puntaje_minimo, tipo: d.tipo, descripcion: d.descripcion, valor: d.valor }));
    if (!liga) return jsonOk({ liga: null, ahora: ahora.toISOString(), modo_dia: null, ranking: [], tu: null, premios_definidos, mis_premios });
    const cfg = configDeLiga(liga);
    const completo = await rankingDeLiga(liga.id);
    const yo = posicionDe(completo, auth.id);
    return jsonOk({
      liga: { id: liga.id, nombre: liga.nombre, modo: liga.modo, inicia: liga.inicia, termina: liga.termina },
      ahora: ahora.toISOString(),
      modo_dia: modoDelDia(ahora, liga.modo, cfg),
      ranking: completo.slice(0, 20).map((f) => ({ puesto: f.puesto, nombre: f.nombre || 'Anónimo', avatar: f.avatar, puntos: f.puntos, yo: f.user_id === auth.id })),
      tu: yo ? { puesto: yo.puesto, puntos: yo.puntos } : null,
      participantes: completo.length,
      premios_definidos,
      mis_premios
    });
  } catch (err) {
    return errorResponse(err);
  }
}
