import { NextResponse } from 'next/server';
import { errorResponse, jsonError, jsonOk, sbRest } from '@/lib/server/sb';
import { guardAdmin, leerJson, soloUuid } from '@/lib/server/adminGuard';
import { salaAccionSchema, salaSchema } from '@/modules/multi/multi.schema';
import { cryptoRng } from '@/modules/multi/engines/rng';
import { asignarEquipos, completarEquipos, maxEquipos, quitarParticipante, tamanoEquipo, validarEquipos } from '@/modules/multi/engines/teams';
import { iniciarSala, normalizarConfig, terminarSala, type Salida } from '@/modules/multi/server/juego';
import { bancoPorSala, clave, contarBanco, depsReales, generarCodigo, publica, transaccion, type SalaFila } from '@/modules/multi/server/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await guardAdmin(request, 'salas', 120);
  if (auth instanceof NextResponse) return auth;
  try {
    const filas = await sbRest<SalaFila[]>('salas_juego?select=*&order=creada_en.desc&limit=40', { service: true });
    const banco = await bancoPorSala(filas);
    const salas = filas.map((f) => ({
      ...publica(f),
      preguntas_disponibles: banco.get(clave(f.curso, f.tema)) ?? 0,
      creada_en: f.creada_en
    }));
    return jsonOk({ salas });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  const auth = await guardAdmin(request, 'salas-w', 30);
  if (auth instanceof NextResponse) return auth;
  const parsed = salaSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Datos de sala inválidos', 400);
  const d = parsed.data;
  const tamano = tamanoEquipo(d.modo, d.tamano_equipo ?? 2);
  if (d.max_participantes < tamano) return jsonError('El máximo de participantes no puede ser menor que el tamaño del equipo', 400);
  const config = normalizarConfig(d.config ?? {});
  try {
    const disponibles = await contarBanco(d.curso, d.tema ?? '').catch(() => 0);
    for (let i = 0; i < 6; i++) {
      try {
        const filas = await sbRest<SalaFila[]>('salas_juego', {
          service: true,
          method: 'POST',
          prefer: 'return=representation',
          body: {
            codigo: generarCodigo(),
            nombre: d.nombre,
            juego: d.juego,
            curso: d.curso,
            tema: d.tema ?? '',
            modo: d.modo,
            max_participantes: d.max_participantes,
            tamano_equipo: tamano,
            config,
            creada_por: auth.id
          }
        });
        return jsonOk({ sala: publica(filas[0]), preguntas_disponibles: disponibles, sin_preguntas: disponibles === 0 });
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (!/duplicate|unique|23505/i.test(msg)) throw err;
      }
    }
    return jsonError('No se pudo generar un código único', 500);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request) {
  const auth = await guardAdmin(request, 'salas-w', 60);
  if (auth instanceof NextResponse) return auth;
  const parsed = salaAccionSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Acción inválida', 400);
  const a = parsed.data;
  const id = soloUuid(a.id);
  if (!id) return jsonError('Sala inválida', 400);
  const deps = depsReales();
  try {
    const { salida, fila } = await transaccion(id, async (sala): Promise<Salida> => {
      const err = (m: string, s: number = 409): Salida => ({ ok: false, error: m, status: s });
      if (a.accion === 'iniciar') return iniciarSala(sala, deps);
      if (a.accion === 'terminar') return terminarSala(sala);
      if (sala.estado !== 'espera') return err('Solo se puede editar antes de iniciar');
      const size = tamanoEquipo(sala.modo, sala.tamano_equipo);
      const lista = sala.participantes;
      if (a.accion === 'permitir_elegir') return { ok: true, cambios: { config: { ...sala.config, elegir_equipo: a.valor !== false } }, resp: {} };
      if (a.accion === 'expulsar') {
        if (!a.user_id) return err('Falta el alumno', 400);
        return { ok: true, cambios: { participantes: quitarParticipante(lista, a.user_id) }, resp: {} };
      }
      if (sala.modo === 'individual') return err('En modo individual no hay equipos', 400);
      if (a.accion === 'equipos_limpiar') return { ok: true, cambios: { participantes: lista.map((p) => ({ ...p, equipo: null })) }, resp: {} };
      if (a.accion === 'equipos_aleatorio') return { ok: true, cambios: { participantes: asignarEquipos(lista, sala.modo, size, cryptoRng(), true) }, resp: {} };
      if (a.accion === 'equipos_completar') return { ok: true, cambios: { participantes: completarEquipos(lista, sala.modo, size, cryptoRng()) }, resp: {} };
      const limite = maxEquipos(sala.max_participantes, size);
      const mapa = new Map<string, number>((a.asignaciones ?? []).map((x: { user_id: string; equipo: number }) => [x.user_id, x.equipo] as [string, number]));
      for (const [uid, eq] of mapa) {
        if (!lista.some((p) => p.user_id === uid)) return err('Alumno que no está en la sala', 400);
        if (eq >= limite) return err('Equipo inválido', 400);
      }
      const nueva = lista.map((p) => (mapa.has(p.user_id) ? { ...p, equipo: mapa.get(p.user_id) as number } : p));
      const conEquipo = nueva.filter((p) => p.equipo !== null);
      const v = validarEquipos(conEquipo, sala.modo, size);
      if (!v.ok) return err(v.razon);
      return { ok: true, cambios: { participantes: nueva }, resp: {} };
    });
    if (!salida.ok) return NextResponse.json({ ok: false, error: salida.error, codigo: salida.codigo ?? null }, { status: salida.status });
    return jsonOk({ sala: fila ? publica(fila) : null, resp: salida.resp });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request) {
  const auth = await guardAdmin(request, 'salas-w', 30);
  if (auth instanceof NextResponse) return auth;
  const id = soloUuid(new URL(request.url).searchParams.get('id'));
  if (!id) return jsonError('Sala inválida', 400);
  try {
    await sbRest(`salas_juego?id=eq.${id}`, { service: true, method: 'DELETE', prefer: 'return=minimal' });
    return jsonOk({});
  } catch (err) {
    return errorResponse(err);
  }
}
