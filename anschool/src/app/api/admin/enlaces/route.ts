import { NextResponse } from 'next/server';
import { jsonError, jsonOk } from '@/lib/server/sb';
import { guardAdmin, leerJson } from '@/lib/server/adminGuard';
import { enlaceFirmadoSchema } from '@/lib/schemas/torneo.schema';
import { isAlumnoId, normalizeAlumnoId } from '@/lib/almaraz';
import { signLink } from '@/lib/almarazSign';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await guardAdmin(request, 'enlaces', 30);
  if (auth instanceof NextResponse) return auth;
  const parsed = enlaceFirmadoSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Datos del enlace inválidos', 400);
  const secreto = (process.env.ALMARAZ_SYNC_SECRET ?? '').trim();
  if (!secreto) return jsonError('Falta ALMARAZ_SYNC_SECRET en el servidor', 503);
  const idAlumno = normalizeAlumnoId(parsed.data.id_alumno);
  if (!isAlumnoId(idAlumno)) return jsonError('ID de alumno inválido (formato An_XXXXX)', 400);
  const gen = parsed.data.gen ?? '';
  const dias = parsed.data.dias ?? 7;
  const sig = signLink(secreto, { idAlumno, curso: parsed.data.curso, generacion: gen }, dias * 86400);
  const base = (process.env.NEXT_PUBLIC_ANSCHOOL_URL ?? '').trim().replace(/\/+$/, '');
  const params = new URLSearchParams();
  if (parsed.data.curso) params.set('curso', parsed.data.curso);
  if (parsed.data.tema) params.set('tema', parsed.data.tema);
  if (parsed.data.practica) params.set('practica', parsed.data.practica);
  params.set('id_alumno', idAlumno);
  if (gen) params.set('gen', gen);
  params.set('sig', sig);
  return jsonOk({ ruta: `/?${params.toString()}`, base, sig, vence_en_dias: dias });
}
