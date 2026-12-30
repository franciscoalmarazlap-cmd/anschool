import { NextResponse } from 'next/server';
import { errorResponse, jsonError, jsonOk, sbRest, SbError } from '@/lib/server/sb';
import { guardAdmin, leerJson, soloUuid } from '@/lib/server/adminGuard';
import { practicaCamposSchema, practicaPatchSchema } from '@/lib/schemas/practicas.schema';
import { CALIFICACION_MINIMA_DEFAULT, rubricaValida, sugerirCodigo } from '@/lib/practicas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface Fila {
  id: string;
  codigo_practica: string;
}

function mapear(err: unknown): NextResponse {
  if (err instanceof SbError && err.status === 409) return jsonError('Ya existe una práctica con ese código', 409);
  return errorResponse(err);
}

export async function GET(request: Request) {
  const auth = await guardAdmin(request, 'practicas');
  if (auth instanceof NextResponse) return auth;
  try {
    const practicas = await sbRest<Fila[]>('practicas?select=*&order=creado_en.desc&limit=500', { service: true });
    return jsonOk({ practicas, siguiente_codigo: sugerirCodigo(practicas.map((p) => p.codigo_practica)) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  const auth = await guardAdmin(request, 'practicas-w', 40);
  if (auth instanceof NextResponse) return auth;
  const parsed = practicaCamposSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Datos de la práctica inválidos', 400);
  const d = parsed.data;
  const rubrica = d.rubrica ?? [];
  const errorRubrica = rubricaValida(rubrica);
  if (errorRubrica) return jsonError(errorRubrica, 400);
  try {
    const filas = await sbRest<Fila[]>('practicas', {
      service: true,
      method: 'POST',
      prefer: 'return=representation',
      body: {
        codigo_practica: d.codigo_practica,
        titulo: d.titulo,
        materia: d.materia ?? '',
        tipo: d.tipo,
        instrucciones: d.instrucciones ?? '',
        calificacion_minima: d.calificacion_minima ?? CALIFICACION_MINIMA_DEFAULT,
        estado: d.estado ?? 'activa',
        rubrica,
        juego: d.juego ? d.juego : null,
        curso: d.curso ?? '',
        tema: d.tema ?? '',
        creado_por: auth.id
      }
    });
    return jsonOk({ practica: filas[0] });
  } catch (err) {
    return mapear(err);
  }
}

export async function PATCH(request: Request) {
  const auth = await guardAdmin(request, 'practicas-w', 40);
  if (auth instanceof NextResponse) return auth;
  const parsed = practicaPatchSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Datos de la práctica inválidos', 400);
  const { id, ...resto } = parsed.data;
  if (resto.rubrica) {
    const errorRubrica = rubricaValida(resto.rubrica);
    if (errorRubrica) return jsonError(errorRubrica, 400);
  }
  const cambios: Record<string, unknown> = { ...resto };
  if (resto.juego !== undefined) cambios.juego = resto.juego ? resto.juego : null;
  if (Object.keys(cambios).length === 0) return jsonError('Nada que actualizar', 400);
  try {
    const filas = await sbRest<Fila[]>(`practicas?id=eq.${id}`, { service: true, method: 'PATCH', prefer: 'return=representation', body: cambios });
    if (!filas[0]) return jsonError('Práctica no encontrada', 404);
    return jsonOk({ practica: filas[0] });
  } catch (err) {
    return mapear(err);
  }
}

export async function DELETE(request: Request) {
  const auth = await guardAdmin(request, 'practicas-w', 40);
  if (auth instanceof NextResponse) return auth;
  const id = soloUuid(new URL(request.url).searchParams.get('id'));
  if (!id) return jsonError('Identificador inválido', 400);
  try {
    await sbRest(`practicas?id=eq.${id}`, { service: true, method: 'DELETE', prefer: 'return=minimal' });
    return jsonOk({});
  } catch (err) {
    return errorResponse(err);
  }
}
