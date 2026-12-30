import { NextResponse } from 'next/server';
import { errorResponse, jsonError, jsonOk, sbRest } from '@/lib/server/sb';
import { guardAdmin, leerJson, soloUuid } from '@/lib/server/adminGuard';
import { cartaPatchSchema, cartaSchema } from '@/modules/turista/turista.schema';
import { normalizarEfecto } from '@/modules/turista/engine/cartas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await guardAdmin(request, 'tur-c', 120);
  if (auth instanceof NextResponse) return auth;
  try {
    const cartas = await sbRest<unknown[]>('turista_cartas?select=*&order=creada_en.desc&limit=500', { service: true });
    return jsonOk({ cartas });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  const auth = await guardAdmin(request, 'tur-cw', 60);
  if (auth instanceof NextResponse) return auth;
  const parsed = cartaSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Datos de carta inválidos', 400);
  const d = parsed.data;
  try {
    const rows = await sbRest<unknown[]>('turista_cartas', {
      service: true,
      method: 'POST',
      prefer: 'return=representation',
      body: { tipo: d.tipo, categoria: d.categoria, titulo: d.titulo, texto: d.texto, efecto: normalizarEfecto(d.efecto), activa: d.activa ?? true }
    });
    return jsonOk({ carta: rows[0] });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request) {
  const auth = await guardAdmin(request, 'tur-cw', 120);
  if (auth instanceof NextResponse) return auth;
  const parsed = cartaPatchSchema.safeParse(await leerJson(request));
  if (!parsed.success) return jsonError('Datos de carta inválidos', 400);
  const { id: rawId, efecto, ...resto } = parsed.data;
  const id = soloUuid(rawId);
  if (!id) return jsonError('Carta inválida', 400);
  const body: Record<string, unknown> = { ...resto };
  if (efecto) body.efecto = normalizarEfecto(efecto);
  if (Object.keys(body).length === 0) return jsonError('Nada que actualizar', 400);
  try {
    const rows = await sbRest<unknown[]>(`turista_cartas?id=eq.${id}`, { service: true, method: 'PATCH', prefer: 'return=representation', body });
    if (!rows.length) return jsonError('Carta no encontrada', 404);
    return jsonOk({ carta: rows[0] });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request) {
  const auth = await guardAdmin(request, 'tur-cw', 60);
  if (auth instanceof NextResponse) return auth;
  const id = soloUuid(new URL(request.url).searchParams.get('id'));
  if (!id) return jsonError('Carta inválida', 400);
  try {
    await sbRest(`turista_cartas?id=eq.${id}`, { service: true, method: 'DELETE', prefer: 'return=minimal' });
    return jsonOk({});
  } catch (err) {
    return errorResponse(err);
  }
}
