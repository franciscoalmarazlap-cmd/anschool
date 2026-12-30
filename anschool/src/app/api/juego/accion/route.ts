import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { accionSchema } from '@/modules/multi/multi.schema';
import { aplicarAccion } from '@/modules/multi/server/juego';
import { depsReales, publica, transaccion } from '@/modules/multi/server/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!rateLimit(`juego-ip:${clientIp(request)}`, 600, 60000)) return jsonError('Demasiadas solicitudes', 429);
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  if (!rateLimit(`juego-acc:${auth.id}`, 90, 60000)) return jsonError('Demasiadas solicitudes. Espera un momento.', 429);
  let raw: unknown = null;
  try {
    raw = await request.json();
  } catch {
    raw = null;
  }
  const parsed = accionSchema.safeParse(raw);
  if (!parsed.success) return jsonError('Acción inválida', 400);
  const a = parsed.data;
  const clave = a.sala || a.codigo;
  if (!clave) return jsonError('Falta la sala o el código', 400);
  const actor = { id: auth.id, nombre: auth.perfil.nombre || 'Alumno', admin: auth.perfil.rol === 'admin' };
  const deps = depsReales();
  try {
    const { salida, fila } = await transaccion(clave, (sala, sec) =>
      aplicarAccion(sala, sec, actor, { tipo: a.tipo, equipo: a.equipo, indice: a.indice, pregunta: a.pregunta, siguiente: a.siguiente }, deps)
    );
    if (!salida.ok) return NextResponse.json({ ok: false, error: salida.error, codigo: salida.codigo ?? null }, { status: salida.status });
    return jsonOk({ resp: salida.resp, sala: fila ? publica(fila).id : null, version: fila ? fila.version : null, ahora: Date.now() });
  } catch (err) {
    return errorResponse(err);
  }
}
