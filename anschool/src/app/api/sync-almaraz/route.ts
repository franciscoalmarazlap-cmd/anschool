import { NextResponse } from 'next/server';
import { clientIp, errorResponse, jsonError, jsonOk, requireAdmin } from '@/lib/server/sb';
import { rateLimit } from '@/lib/server/rateLimit';
import { syncManualSchema } from '@/lib/schemas/torneo.schema';
import { destinoSync, secretoValido } from '@/lib/almarazSync';
import { isAlumnoId, normalizeAlumnoId } from '@/lib/almaraz';
import { empujarAAlmaraz, marcarSincronizados, payloadsDeUsuario, perfilPorIdAlumno } from '@/lib/server/almarazData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function autorizar(request: Request): Promise<NextResponse | null> {
  if (!rateLimit(`sync:${clientIp(request)}`, 60, 60000)) return jsonError('Demasiadas solicitudes', 429);
  const secreto = (process.env.ALMARAZ_SYNC_SECRET ?? '').trim();
  if (secreto && secretoValido(request.headers.get('authorization'), secreto)) return null;
  const auth = await requireAdmin(request);
  return auth instanceof NextResponse ? auth : null;
}

async function resolver(idRaw: string): Promise<{ userId: string; idAlumno: string } | NextResponse> {
  const idAlumno = normalizeAlumnoId(idRaw);
  if (!isAlumnoId(idAlumno)) return jsonError('ID de alumno inválido (formato An_XXXXX)', 400);
  const perfil = await perfilPorIdAlumno(idAlumno);
  if (!perfil) return jsonError('Alumno no encontrado', 404);
  return { userId: perfil.id, idAlumno };
}

export async function GET(request: Request) {
  const denegado = await autorizar(request);
  if (denegado) return denegado;
  try {
    const r = await resolver(new URL(request.url).searchParams.get('id_alumno') ?? '');
    if (r instanceof NextResponse) return r;
    const { payloads } = await payloadsDeUsuario(r.userId, r.idAlumno);
    return jsonOk({ id_alumno: r.idAlumno, payloads });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  const denegado = await autorizar(request);
  if (denegado) return denegado;
  let raw: unknown = {};
  try {
    raw = await request.json();
  } catch {
    raw = {};
  }
  const parsed = syncManualSchema.safeParse(raw ?? {});
  if (!parsed.success || !parsed.data.id_alumno) return jsonError('Falta id_alumno', 400);
  try {
    const r = await resolver(parsed.data.id_alumno);
    if (r instanceof NextResponse) return r;
    const { payloads, premioIds } = await payloadsDeUsuario(r.userId, r.idAlumno);
    const destino = destinoSync(process.env.ALMARAZ_SYNC_URL);
    const secreto = (process.env.ALMARAZ_SYNC_SECRET ?? '').trim();
    if (!destino || !secreto) return jsonOk({ estado: 'no_configurado', payloads });
    const envio = await empujarAAlmaraz(destino, secreto, payloads);
    if (envio.fallidos === 0) await marcarSincronizados(premioIds);
    return jsonOk({ estado: envio.fallidos === 0 ? 'sincronizado' : 'parcial', ...envio });
  } catch (err) {
    return errorResponse(err);
  }
}
