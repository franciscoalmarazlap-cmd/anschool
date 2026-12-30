import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireUser } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { accionSchema } from '@/modules/turista/turista.schema';
import { ejecutarJugador } from '@/modules/turista/server/flujo';
import { cartasActivas, conHayPreguntas, depsReales, marcarExamen, snapshot, transaccionPartida } from '@/modules/turista/server/repo';
import { fechaLocal } from '@/modules/turista/engine/racha';
import { normalizarConfig } from '@/modules/turista/engine/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!rateLimit(`tur-ip:${clientIp(request)}`, 600, 60000)) return jsonError('Demasiadas solicitudes', 429);
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  if (!rateLimit(`tur-acc:${auth.id}`, 90, 60000)) return jsonError('Demasiadas solicitudes. Espera un momento.', 429);
  let raw: unknown = null;
  try {
    raw = await request.json();
  } catch {
    raw = null;
  }
  const parsed = accionSchema.safeParse(raw);
  if (!parsed.success) return jsonError('Acción inválida', 400);
  const cuerpo = parsed.data;
  const actor = { id: auth.id, nombre: auth.perfil.nombre || 'Alumno', admin: auth.perfil.rol === 'admin' };
  try {
    const cartas = await cartasActivas().catch(() => []);
    const base = depsReales(auth.id, cartas);
    const { salida, fila } = await transaccionPartida(cuerpo.partida, async (estado) => {
      const cfg = normalizarConfig(estado.config);
      const deps = cuerpo.tipo === 'tirar' ? await conHayPreguntas(base, cfg.curso, cfg.tema) : base;
      return ejecutarJugador(estado, actor, cuerpo as unknown as Record<string, unknown> & { tipo: string }, deps);
    });
    if (!salida.ok) return NextResponse.json({ ok: false, error: salida.error, codigo: salida.codigo ?? null }, { status: salida.status });
    if (salida.examen) await marcarExamen(auth.id, fechaLocal(Date.now())).catch(() => undefined);
    if (fila) void snapshot(fila.id, salida.estado);
    return jsonOk({ resp: salida.resp, version: fila ? fila.version : null, ahora: Date.now() });
  } catch (err) {
    return errorResponse(err);
  }
}
