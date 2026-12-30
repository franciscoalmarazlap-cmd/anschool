import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser, sbRest } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { entregaSchema } from '@/lib/schemas/practicas.schema';
import { enlaceProyectoValido } from '@/lib/practicas';
import { sincronizarSilencioso } from '@/lib/server/syncAuto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface PracticaFila {
  id: string;
  codigo_practica: string;
  titulo: string;
  materia: string;
  tipo: 'estudio' | 'proyecto';
  instrucciones: string;
  calificacion_minima: number;
  estado: string;
  rubrica: unknown;
  juego: string | null;
  curso: string;
  tema: string;
}

interface EntregaFila {
  id: string;
  practica_id: string;
  estado: string;
  calificacion: number | null;
  enlace: string;
  texto: string;
  retroalimentacion: string;
  puntaje_juego: number;
  actualizado_en: string;
}

const CAMPOS_PRACTICA = 'id,codigo_practica,titulo,materia,tipo,instrucciones,calificacion_minima,estado,rubrica,juego,curso,tema';

async function guardar(request: Request, bucket: string, max: number) {
  if (!rateLimit(`prac-ip:${clientIp(request)}`, 240, 60000)) return jsonError('Demasiadas solicitudes', 429);
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  if (!rateLimit(`prac:${bucket}:${auth.id}`, max, 60000)) return jsonError('Demasiadas solicitudes. Espera un momento.', 429);
  return auth;
}

export async function GET(request: Request) {
  const auth = await guardar(request, 'leer', 60);
  if (auth instanceof NextResponse) return auth;
  const codigo = (new URL(request.url).searchParams.get('codigo') ?? '').trim();
  if (codigo && !/^[A-Za-z0-9_-]{1,40}$/.test(codigo)) return jsonError('Código inválido', 400);
  try {
    const filtro = codigo ? `&codigo_practica=eq.${encodeURIComponent(codigo)}` : '';
    const practicas = await sbRest<PracticaFila[]>(`practicas?estado=eq.activa${filtro}&select=${CAMPOS_PRACTICA}&order=codigo_practica.asc&limit=200`, { service: true });
    const entregas = practicas.length
      ? await sbRest<EntregaFila[]>(
          `entregas_practicas?user_id=eq.${encodeURIComponent(auth.id)}&practica_id=in.(${practicas.map((p) => p.id).join(',')})&select=id,practica_id,estado,calificacion,enlace,texto,retroalimentacion,puntaje_juego,actualizado_en`,
          { service: true }
        )
      : [];
    const mapa = new Map(entregas.map((e) => [e.practica_id, e]));
    return jsonOk({ practicas: practicas.map((p) => ({ ...p, entrega: mapa.get(p.id) ?? null })) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  const auth = await guardar(request, 'entregar', 10);
  if (auth instanceof NextResponse) return auth;
  let raw: unknown = null;
  try {
    raw = await request.json();
  } catch {
    raw = null;
  }
  const parsed = entregaSchema.safeParse(raw);
  if (!parsed.success) return jsonError('Entrega inválida', 400);
  const enlace = (parsed.data.enlace ?? '').trim();
  const texto = (parsed.data.texto ?? '').trim();
  if (!enlace && !texto) return jsonError('Agrega un enlace o una descripción de tu proyecto', 400);
  if (enlace && !enlaceProyectoValido(enlace)) return jsonError('El enlace debe empezar con http:// o https://', 400);
  try {
    const practicas = await sbRest<PracticaFila[]>(
      `practicas?codigo_practica=eq.${encodeURIComponent(parsed.data.codigo)}&select=${CAMPOS_PRACTICA}&limit=1`,
      { service: true }
    );
    const practica = practicas[0];
    if (!practica || practica.estado !== 'activa') return jsonError('Práctica no disponible', 404);
    if (practica.tipo !== 'proyecto') return jsonError('Esta práctica no recibe entregas de proyecto', 400);
    const previas = await sbRest<Array<{ id: string; estado: string }>>(
      `entregas_practicas?practica_id=eq.${practica.id}&user_id=eq.${encodeURIComponent(auth.id)}&select=id,estado&limit=1`,
      { service: true }
    );
    const previa = previas[0];
    if (previa && previa.estado === 'aprobado') return jsonError('Tu proyecto ya fue aprobado', 409);
    const cuerpo = { enlace, texto, estado: 'enviado', calificacion: null, actualizado_en: new Date().toISOString() };
    const filas = previa
      ? await sbRest<EntregaFila[]>(`entregas_practicas?id=eq.${previa.id}`, { service: true, method: 'PATCH', prefer: 'return=representation', body: cuerpo })
      : await sbRest<EntregaFila[]>('entregas_practicas', {
          service: true,
          method: 'POST',
          prefer: 'return=representation',
          body: { ...cuerpo, practica_id: practica.id, user_id: auth.id }
        });
    void sincronizarSilencioso(auth.id, auth.perfil.id_alumno);
    return jsonOk({ entrega: filas[0] });
  } catch (err) {
    return errorResponse(err);
  }
}
