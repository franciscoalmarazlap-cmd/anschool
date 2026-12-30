import { NextResponse } from 'next/server';
import { errorResponse, jsonError, jsonOk, sbRest } from '@/lib/server/sb';
import { guardAdmin, leerJson, soloUuid } from '@/lib/server/adminGuard';
import { partidaAccionSchema, partidaSchema } from '@/modules/turista/turista.schema';
import { crearEstado } from '@/modules/turista/engine/config';
import { tablaLideres } from '@/modules/turista/engine/lideres';
import { ejecutarAdmin } from '@/modules/turista/server/flujo';
import { cartasActivas, depsReales, estadoDe, leerPartida, snapshot, transaccionPartida, type PartidaFila } from '@/modules/turista/server/repo';
import { contarBanco } from '@/modules/multi/server/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await guardAdmin(request, 'tur-p', 120);
  if (auth instanceof NextResponse) return auth;
  const id = soloUuid(new URL(request.url).searchParams.get('id'));
  try {
    if (id) {
      const fila = await leerPartida(id);
      const estado = fila ? estadoDe(fila) : null;
      if (!fila || !estado) return jsonError('Partida no encontrada', 404);
      return jsonOk({
        id: fila.id,
        nombre: fila.nombre,
        archivada: fila.archivada,
        version: fila.version,
        estado,
        lideres: tablaLideres(estado),
        preguntas: await contarBanco(estado.config.curso, estado.config.tema).catch(() => 0)
      });
    }
    const filas = await sbRest<Array<Pick<PartidaFila, 'id' | 'nombre' | 'estado' | 'config' | 'inicia' | 'termina' | 'archivada' | 'creada_en'> & { emp: Record<string, unknown> | null; dec: unknown }>>(
      'turista_partidas?select=id,nombre,estado,config,inicia,termina,archivada,creada_en,emp:estado_juego->empresas,dec:estado_juego->decisiones&order=creada_en.desc&limit=60',
      { service: true }
    );
    const partidas = filas.map((f) => ({
      id: f.id,
      nombre: f.nombre,
      estado: f.estado,
      config: f.config,
      inicia: f.inicia,
      termina: f.termina,
      archivada: f.archivada,
      creada_en: f.creada_en,
      jugadores: f.emp && typeof f.emp === 'object' ? Object.keys(f.emp).length : 0,
      pendientes: Array.isArray(f.dec) ? (f.dec as Array<{ estado?: string }>).filter((d) => d.estado === 'pendiente').length : 0
    }));
    return jsonOk({ partidas });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  const auth = await guardAdmin(request, 'tur-w', 30);
  if (auth instanceof NextResponse) return auth;
  const parsed = partidaSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Datos de partida inválidos', 400);
  const d = parsed.data;
  if (d.duracion.tipo === 'fechas' && (!d.duracion.inicia || !d.duracion.termina || d.duracion.termina <= d.duracion.inicia)) return jsonError('Las fechas personalizadas no son válidas', 400);
  const estado = crearEstado({ ...d, tema: d.tema ?? '' });
  try {
    const filas = await sbRest<PartidaFila[]>('turista_partidas', {
      service: true,
      method: 'POST',
      prefer: 'return=representation',
      body: { nombre: estado.config.nombre, estado: 'espera', config: estado.config, estado_juego: estado, version: 0 }
    });
    const disponibles = await contarBanco(estado.config.curso, estado.config.tema).catch(() => 0);
    return jsonOk({ id: filas[0].id, preguntas_disponibles: disponibles });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request) {
  const auth = await guardAdmin(request, 'tur-w', 60);
  if (auth instanceof NextResponse) return auth;
  const parsed = partidaAccionSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Acción inválida', 400);
  const d = parsed.data;
  const id = soloUuid(d.id);
  if (!id) return jsonError('Partida inválida', 400);
  try {
    if (d.accion === 'archivar' || d.accion === 'desarchivar') {
      const rows = await sbRest<PartidaFila[]>(`turista_partidas?id=eq.${id}`, { service: true, method: 'PATCH', prefer: 'return=representation', body: { archivada: d.accion === 'archivar' } });
      if (!rows.length) return jsonError('Partida no encontrada', 404);
      return jsonOk({});
    }
    if (d.accion === 'eliminar') {
      await sbRest(`turista_partidas?id=eq.${id}`, { service: true, method: 'DELETE', prefer: 'return=minimal' });
      return jsonOk({});
    }
    const cartas = await cartasActivas().catch(() => []);
    const deps = depsReales(auth.id, cartas);
    const { salida, fila } = await transaccionPartida(id, (estado) => ejecutarAdmin(estado, d, deps));
    if (!salida.ok) return NextResponse.json({ ok: false, error: salida.error }, { status: salida.status });
    if (fila) void snapshot(fila.id, salida.estado);
    return jsonOk({ version: fila ? fila.version : null });
  } catch (err) {
    return errorResponse(err);
  }
}
