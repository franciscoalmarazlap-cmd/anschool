import { NextResponse } from 'next/server';
import { errorResponse, jsonOk, sbRest } from '@/lib/server/sb';
import { guardAdmin, textoBusqueda } from '@/lib/server/adminGuard';
import { esConectado } from '@/lib/practicas';
import { normalizeAlumnoId } from '@/lib/almaraz';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface PerfilFila {
  id: string;
  nombre: string;
  id_alumno: string | null;
  avatar: string;
  nivel: string;
  idioma: string;
  rol: string;
  creado_en: string;
}

export async function GET(request: Request) {
  const auth = await guardAdmin(request, 'alumnos', 90);
  if (auth instanceof NextResponse) return auth;
  const sp = new URL(request.url).searchParams;
  const q = textoBusqueda(sp.get('q'));
  const soloConectados = sp.get('conectados') === '1';
  const limite = Math.min(300, Math.max(1, parseInt(sp.get('limit') ?? '200', 10) || 200));
  const filtros = ['rol=eq.alumno'];
  if (q) {
    const comodin = encodeURIComponent(`*${q}*`);
    const idq = encodeURIComponent(`*${normalizeAlumnoId(q)}*`);
    filtros.push(`or=(nombre.ilike.${comodin},id_alumno.ilike.${idq})`);
  }
  try {
    const perfiles = await sbRest<PerfilFila[]>(
      `perfiles?${filtros.join('&')}&select=id,nombre,id_alumno,avatar,nivel,idioma,rol,creado_en&order=nombre.asc&limit=${limite}`,
      { service: true }
    );
    const presencia = perfiles.length
      ? await sbRest<Array<{ user_id: string; visto_en: string }>>(
          `presencia?select=user_id,visto_en&user_id=in.(${perfiles.map((p) => p.id).join(',')})`,
          { service: true }
        )
      : [];
    const visto = new Map(presencia.map((p) => [p.user_id, p.visto_en]));
    const ahora = Date.now();
    const alumnos = perfiles
      .map((p) => {
        const vistoEn = visto.get(p.id) ?? null;
        return { ...p, visto_en: vistoEn, conectado: esConectado(vistoEn, ahora) };
      })
      .filter((a) => !soloConectados || a.conectado)
      .sort((a, b) => Number(b.conectado) - Number(a.conectado) || a.nombre.localeCompare(b.nombre));
    return jsonOk({ alumnos, conectados: alumnos.filter((a) => a.conectado).length });
  } catch (err) {
    return errorResponse(err);
  }
}
