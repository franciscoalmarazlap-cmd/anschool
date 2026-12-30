import { NextResponse } from 'next/server';
import { errorResponse, jsonError, jsonOk, sbRest } from '@/lib/server/sb';
import { guardAdmin, leerJson, textoBusqueda } from '@/lib/server/adminGuard';
import { revisionSchema } from '@/lib/schemas/practicas.schema';
import { categoriaSeguimiento, estadoTrasRevision, redondear2 } from '@/lib/practicas';
import { normalizeAlumnoId } from '@/lib/almaraz';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface PracticaMin {
  id: string;
  codigo_practica: string;
  titulo: string;
  curso: string;
  tipo: string;
  calificacion_minima: number;
}

interface EntregaFila {
  id: string;
  practica_id: string;
  user_id: string;
  estado: string;
  calificacion: number | null;
  enlace: string;
  texto: string;
  retroalimentacion: string;
  puntaje_juego: number;
  actualizado_en: string;
}

interface PerfilMin {
  id: string;
  nombre: string;
  id_alumno: string | null;
  avatar: string;
}

export async function GET(request: Request) {
  const auth = await guardAdmin(request, 'seguimiento', 90);
  if (auth instanceof NextResponse) return auth;
  const sp = new URL(request.url).searchParams;
  const codigo = textoBusqueda(sp.get('practica'));
  const curso = textoBusqueda(sp.get('curso'));
  const q = textoBusqueda(sp.get('q'));
  const estado = sp.get('estado') ?? '';
  try {
    const filtrosP: string[] = [];
    if (codigo) filtrosP.push(`codigo_practica=eq.${encodeURIComponent(codigo)}`);
    if (curso) filtrosP.push(`curso=eq.${encodeURIComponent(curso)}`);
    const practicas = await sbRest<PracticaMin[]>(
      `practicas?${filtrosP.join('&')}${filtrosP.length ? '&' : ''}select=id,codigo_practica,titulo,curso,tipo,calificacion_minima&order=codigo_practica.asc&limit=500`,
      { service: true }
    );
    if (practicas.length === 0) return jsonOk({ filas: [], practicas: [] });
    const filtrosE = [`practica_id=in.(${practicas.map((p) => p.id).join(',')})`];
    if (q) {
      const comodin = encodeURIComponent(`*${q}*`);
      const idq = encodeURIComponent(`*${normalizeAlumnoId(q)}*`);
      const ids = await sbRest<Array<{ id: string }>>(`perfiles?or=(nombre.ilike.${comodin},id_alumno.ilike.${idq})&select=id&limit=200`, { service: true });
      if (ids.length === 0) return jsonOk({ filas: [], practicas });
      filtrosE.push(`user_id=in.(${ids.map((i) => i.id).join(',')})`);
    }
    const entregas = await sbRest<EntregaFila[]>(`entregas_practicas?${filtrosE.join('&')}&select=*&order=actualizado_en.desc&limit=500`, { service: true });
    const userIds = Array.from(new Set(entregas.map((e) => e.user_id)));
    const perfiles = userIds.length
      ? await sbRest<PerfilMin[]>(`perfiles?id=in.(${userIds.join(',')})&select=id,nombre,id_alumno,avatar`, { service: true })
      : [];
    const pMap = new Map(practicas.map((p) => [p.id, p]));
    const uMap = new Map(perfiles.map((p) => [p.id, p]));
    const filas = entregas
      .map((e) => ({
        ...e,
        categoria: categoriaSeguimiento(e.estado),
        practica: pMap.get(e.practica_id) ?? null,
        alumno: uMap.get(e.user_id) ?? null
      }))
      .filter((f) => !estado || f.categoria === estado);
    return jsonOk({ filas, practicas });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request) {
  const auth = await guardAdmin(request, 'seguimiento-w', 60);
  if (auth instanceof NextResponse) return auth;
  const parsed = revisionSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Revisión inválida (calificación de 0 a 10)', 400);
  try {
    const rows = await sbRest<Array<{ id: string; practicas: { calificacion_minima: number } | null }>>(
      `entregas_practicas?id=eq.${parsed.data.id}&select=id,practicas(calificacion_minima)&limit=1`,
      { service: true }
    );
    const fila = rows[0];
    if (!fila || !fila.practicas) return jsonError('Entrega no encontrada', 404);
    const calificacion = redondear2(parsed.data.calificacion);
    const estado = estadoTrasRevision(calificacion, Number(fila.practicas.calificacion_minima));
    const actualizadas = await sbRest<unknown[]>(`entregas_practicas?id=eq.${fila.id}`, {
      service: true,
      method: 'PATCH',
      prefer: 'return=representation',
      body: { calificacion, estado, retroalimentacion: parsed.data.retroalimentacion ?? '', actualizado_en: new Date().toISOString() }
    });
    return jsonOk({ entrega: actualizadas[0], estado });
  } catch (err) {
    return errorResponse(err);
  }
}
