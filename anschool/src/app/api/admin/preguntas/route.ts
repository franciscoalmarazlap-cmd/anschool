import { NextResponse } from 'next/server';
import { errorResponse, jsonError, jsonOk, sbRest } from '@/lib/server/sb';
import { guardAdmin, leerJson, soloUuid, textoBusqueda } from '@/lib/server/adminGuard';
import { importarSchema, preguntaPatchSchema, preguntaSchema } from '@/lib/schemas/banco.schema';
import { limpiarPregunta, preguntaDesdeObjeto, validarPregunta, type PreguntaBanco } from '@/lib/bancoPreguntas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await guardAdmin(request, 'banco');
  if (auth instanceof NextResponse) return auth;
  const sp = new URL(request.url).searchParams;
  const filtros: string[] = [];
  const curso = textoBusqueda(sp.get('curso'));
  const tema = textoBusqueda(sp.get('tema'));
  const dificultad = sp.get('dificultad');
  const q = textoBusqueda(sp.get('q'));
  if (curso) filtros.push(`curso=eq.${encodeURIComponent(curso)}`);
  if (tema) filtros.push(`tema=eq.${encodeURIComponent(tema)}`);
  if (dificultad === 'facil' || dificultad === 'media' || dificultad === 'dificil') filtros.push(`dificultad=eq.${dificultad}`);
  if (q) filtros.push(`enunciado=ilike.${encodeURIComponent(`*${q}*`)}`);
  try {
    const preguntas = await sbRest<unknown[]>(`banco_preguntas?${filtros.join('&')}${filtros.length ? '&' : ''}select=*&order=creado_en.desc&limit=300`, { service: true });
    const meta = await sbRest<Array<{ curso: string; tema: string }>>('banco_preguntas?select=curso,tema&limit=2000', { service: true });
    const cursos = Array.from(new Set(meta.map((m) => m.curso).filter(Boolean))).sort();
    const temas = Array.from(new Set(meta.map((m) => m.tema).filter(Boolean))).sort();
    return jsonOk({ preguntas, cursos, temas });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  const auth = await guardAdmin(request, 'banco-w', 30);
  if (auth instanceof NextResponse) return auth;
  const raw = await leerJson(request);
  const importacion = raw && typeof raw === 'object' && 'preguntas' in raw;
  try {
    if (importacion) {
      const parsed = importarSchema.safeParse(raw);
      if (!parsed.success) return jsonError('Importación inválida (1 a 200 preguntas)', 400);
      const errores: Array<{ indice: number; error: string }> = [];
      const validas: PreguntaBanco[] = [];
      parsed.data.preguntas.forEach((item, indice) => {
        const r = preguntaDesdeObjeto(item, { curso: parsed.data.curso, tema: parsed.data.tema, dificultad: parsed.data.dificultad });
        if (r.ok) validas.push(r.value);
        else errores.push({ indice, error: r.error });
      });
      if (validas.length > 0) {
        await sbRest('banco_preguntas', {
          service: true,
          method: 'POST',
          prefer: 'return=minimal',
          body: validas.map((v) => ({ ...v, creado_por: auth.id }))
        });
      }
      return jsonOk({ insertadas: validas.length, errores });
    }
    const parsed = preguntaSchema.safeParse(raw);
    if (!parsed.success) return jsonError('Pregunta inválida', 400);
    const candidata = limpiarPregunta({ ...parsed.data, tema: parsed.data.tema ?? '', explicacion: parsed.data.explicacion ?? '' });
    const error = validarPregunta(candidata);
    if (error) return jsonError(error, 400);
    const filas = await sbRest<unknown[]>('banco_preguntas', {
      service: true,
      method: 'POST',
      prefer: 'return=representation',
      body: { ...candidata, activa: parsed.data.activa ?? true, creado_por: auth.id }
    });
    return jsonOk({ pregunta: filas[0] });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request) {
  const auth = await guardAdmin(request, 'banco-w', 60);
  if (auth instanceof NextResponse) return auth;
  const parsed = preguntaPatchSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Pregunta inválida', 400);
  const { id, ...resto } = parsed.data;
  try {
    const cambios: Record<string, unknown> = { ...resto };
    if (resto.opciones || resto.correcta !== undefined) {
      const actual = await sbRest<Array<PreguntaBanco>>(`banco_preguntas?id=eq.${id}&select=*&limit=1`, { service: true });
      if (!actual[0]) return jsonError('Pregunta no encontrada', 404);
      const mezcla = limpiarPregunta({
        curso: resto.curso ?? actual[0].curso,
        tema: resto.tema ?? actual[0].tema,
        dificultad: resto.dificultad ?? actual[0].dificultad,
        enunciado: resto.enunciado ?? actual[0].enunciado,
        opciones: resto.opciones ?? actual[0].opciones,
        correcta: resto.correcta ?? actual[0].correcta,
        explicacion: resto.explicacion ?? actual[0].explicacion
      });
      const error = validarPregunta(mezcla);
      if (error) return jsonError(error, 400);
      cambios.opciones = mezcla.opciones;
    }
    if (Object.keys(cambios).length === 0) return jsonError('Nada que actualizar', 400);
    const filas = await sbRest<unknown[]>(`banco_preguntas?id=eq.${id}`, { service: true, method: 'PATCH', prefer: 'return=representation', body: cambios });
    if (!filas[0]) return jsonError('Pregunta no encontrada', 404);
    return jsonOk({ pregunta: filas[0] });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request) {
  const auth = await guardAdmin(request, 'banco-w', 60);
  if (auth instanceof NextResponse) return auth;
  const id = soloUuid(new URL(request.url).searchParams.get('id'));
  if (!id) return jsonError('Identificador inválido', 400);
  try {
    await sbRest(`banco_preguntas?id=eq.${id}`, { service: true, method: 'DELETE', prefer: 'return=minimal' });
    return jsonOk({});
  } catch (err) {
    return errorResponse(err);
  }
}
