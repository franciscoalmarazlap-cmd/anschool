import { NextResponse } from 'next/server';
import { errorResponse, jsonError, jsonOk, sbRest } from '@/lib/server/sb';
import { guardAdmin, leerJson, soloUuid } from '@/lib/server/adminGuard';
import { ligaSchema, recompensaSchema } from '@/lib/schemas/torneo.schema';
import { ventanaSemana } from '@/lib/torneo';
import { configNueva, ligaActiva, rankingDeLiga, type LigaFila, type RecompensaFila } from '@/lib/server/torneoDb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function recurso(request: Request): 'liga' | 'recompensa' | null {
  const r = new URL(request.url).searchParams.get('recurso');
  return r === 'liga' || r === 'recompensa' ? r : null;
}

function fechaValida(v: string | undefined): Date | null {
  if (!v) return null;
  const t = Date.parse(v);
  return Number.isFinite(t) ? new Date(t) : null;
}

export async function GET(request: Request) {
  const auth = await guardAdmin(request, 'torneo');
  if (auth instanceof NextResponse) return auth;
  try {
    const ligas = await sbRest<LigaFila[]>('ligas_semanales?select=*&order=inicia.desc&limit=50', { service: true });
    const recompensas = await sbRest<RecompensaFila[]>('recompensas?select=*&order=creada_en.desc&limit=500', { service: true });
    const activa = await ligaActiva();
    const ranking = activa ? (await rankingDeLiga(activa.id)).slice(0, 30) : [];
    return jsonOk({
      ligas,
      definidas: recompensas.filter((r) => r.estado === 'definida'),
      premios: recompensas.filter((r) => r.estado !== 'definida'),
      activa_id: activa?.id ?? null,
      ranking
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  const auth = await guardAdmin(request, 'torneo-w', 40);
  if (auth instanceof NextResponse) return auth;
  const tipo = recurso(request);
  if (!tipo) return jsonError('Recurso inválido', 400);
  const raw = await leerJson(request);
  try {
    if (tipo === 'liga') {
      const parsed = ligaSchema.safeParse(raw);
      if (!parsed.success) return jsonError('Datos de la liga inválidos', 400);
      const d = parsed.data;
      const cfg = configNueva({ inicio_dia: d.inicio_dia, duracion_dias: d.duracion_dias, offset_min: d.offset_min, bono_jefe: d.bono_jefe });
      const ventana = ventanaSemana(new Date(), { inicioDia: cfg.inicio_dia, duracionDias: cfg.duracion_dias, offsetMin: cfg.offset_min });
      const inicia = fechaValida(d.inicia) ?? ventana.inicia;
      const termina = fechaValida(d.termina) ?? ventana.termina;
      if (termina.getTime() <= inicia.getTime()) return jsonError('La fecha de término debe ser posterior al inicio', 400);
      const iniQ = encodeURIComponent(inicia.toISOString());
      const finQ = encodeURIComponent(termina.toISOString());
      const choque = await sbRest<Array<{ id: string }>>(`ligas_semanales?estado=eq.activa&inicia=lte.${finQ}&termina=gte.${iniQ}&select=id&limit=1`, { service: true });
      if (choque[0]) return jsonError('Ya hay una liga activa en ese periodo. Ciérrala primero.', 409);
      const filas = await sbRest<LigaFila[]>('ligas_semanales', {
        service: true,
        method: 'POST',
        prefer: 'return=representation',
        body: { nombre: d.nombre, modo: d.modo, inicia: inicia.toISOString(), termina: termina.toISOString(), estado: 'activa', config: cfg }
      });
      return jsonOk({ liga: filas[0] });
    }
    const parsed = recompensaSchema.safeParse(raw);
    if (!parsed.success) return jsonError('Datos de la recompensa inválidos', 400);
    const d = parsed.data;
    if (d.puesto === 0 && d.puntaje_minimo === undefined) return jsonError('Indica un puesto (1, 2, 3…) o un puntaje mínimo', 400);
    const filas = await sbRest<RecompensaFila[]>('recompensas', {
      service: true,
      method: 'POST',
      prefer: 'return=representation',
      body: {
        liga_id: d.liga_id ?? null,
        puesto: d.puesto,
        puntaje_minimo: d.puntaje_minimo ?? null,
        tipo: d.tipo,
        descripcion: d.descripcion,
        valor: d.valor ?? '',
        estado: 'definida'
      }
    });
    return jsonOk({ recompensa: filas[0] });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request) {
  const auth = await guardAdmin(request, 'torneo-w', 40);
  if (auth instanceof NextResponse) return auth;
  const tipo = recurso(request);
  if (!tipo) return jsonError('Recurso inválido', 400);
  const id = soloUuid(new URL(request.url).searchParams.get('id'));
  if (!id) return jsonError('Identificador inválido', 400);
  const raw = await leerJson(request);
  try {
    if (tipo === 'liga') {
      const parsed = ligaSchema.partial().safeParse(raw);
      if (!parsed.success) return jsonError('Datos de la liga inválidos', 400);
      const d = parsed.data;
      const cambios: Record<string, unknown> = {};
      if (d.nombre !== undefined) cambios.nombre = d.nombre;
      if (d.modo !== undefined) cambios.modo = d.modo;
      const ini = fechaValida(d.inicia);
      const fin = fechaValida(d.termina);
      if (ini) cambios.inicia = ini.toISOString();
      if (fin) cambios.termina = fin.toISOString();
      if (Object.keys(cambios).length === 0) return jsonError('Nada que actualizar', 400);
      const filas = await sbRest<LigaFila[]>(`ligas_semanales?id=eq.${id}&estado=eq.activa`, { service: true, method: 'PATCH', prefer: 'return=representation', body: cambios });
      if (!filas[0]) return jsonError('Liga activa no encontrada', 404);
      return jsonOk({ liga: filas[0] });
    }
    const parsed = recompensaSchema.partial().safeParse(raw);
    if (!parsed.success) return jsonError('Datos de la recompensa inválidos', 400);
    const cambios: Record<string, unknown> = { ...parsed.data };
    if (Object.keys(cambios).length === 0) return jsonError('Nada que actualizar', 400);
    const filas = await sbRest<RecompensaFila[]>(`recompensas?id=eq.${id}&estado=eq.definida`, { service: true, method: 'PATCH', prefer: 'return=representation', body: cambios });
    if (!filas[0]) return jsonError('Recompensa definida no encontrada', 404);
    return jsonOk({ recompensa: filas[0] });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request) {
  const auth = await guardAdmin(request, 'torneo-w', 40);
  if (auth instanceof NextResponse) return auth;
  const tipo = recurso(request);
  if (!tipo) return jsonError('Recurso inválido', 400);
  const id = soloUuid(new URL(request.url).searchParams.get('id'));
  if (!id) return jsonError('Identificador inválido', 400);
  try {
    if (tipo === 'liga') await sbRest(`ligas_semanales?id=eq.${id}&estado=eq.activa`, { service: true, method: 'DELETE', prefer: 'return=minimal' });
    else await sbRest(`recompensas?id=eq.${id}&estado=eq.definida`, { service: true, method: 'DELETE', prefer: 'return=minimal' });
    return jsonOk({});
  } catch (err) {
    return errorResponse(err);
  }
}
