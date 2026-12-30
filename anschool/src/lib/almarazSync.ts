import { createHash, timingSafeEqual } from 'node:crypto';
import { enlaceProyectoValido, redondear2, limitar } from '@/lib/practicas';

export type EstadoSync = 'completada' | 'en_revision' | 'aprobada';

export interface PremioSync {
  codigo: string;
  tipo: string;
  descripcion: string;
  valor: string;
  puesto: number;
}

export interface PayloadSync {
  id_alumno: string;
  practica: string;
  estado: EstadoSync;
  calificacion: number;
  enlace_proyecto?: string;
  premios: PremioSync[];
}

export interface EntregaSync {
  codigo_practica: string;
  tipo: string;
  estado: string;
  calificacion: number | null;
  enlace: string;
}

export interface PremioFila {
  codigo: string | null;
  tipo: string;
  descripcion: string;
  valor: string;
  puesto: number;
  estado: string;
}

export const PRACTICA_TORNEO = '';

export function estadoSyncDesdeEntrega(estado: string): EstadoSync | null {
  if (estado === 'aprobado') return 'aprobada';
  if (estado === 'enviado' || estado === 'en_revision') return 'en_revision';
  if (estado === 'reprobado') return 'completada';
  return null;
}

export function premiosSincronizables(filas: PremioFila[]): PremioSync[] {
  return filas
    .filter((f) => (f.estado === 'aprobada' || f.estado === 'sincronizada') && f.codigo)
    .map((f) => ({ codigo: f.codigo as string, tipo: f.tipo, descripcion: f.descripcion, valor: f.valor, puesto: f.puesto }));
}

export function construirPayload(input: {
  idAlumno: string;
  practica: string;
  estado: EstadoSync;
  calificacion: number | null;
  enlaceProyecto?: string;
  premios: PremioSync[];
}): PayloadSync {
  const payload: PayloadSync = {
    id_alumno: input.idAlumno,
    practica: input.practica,
    estado: input.estado,
    calificacion: redondear2(limitar(input.calificacion ?? 0, 0, 10)),
    premios: input.premios
  };
  if (input.enlaceProyecto && enlaceProyectoValido(input.enlaceProyecto)) payload.enlace_proyecto = input.enlaceProyecto.trim();
  return payload;
}

export function payloadsParaAlumno(input: { idAlumno: string; entregas: EntregaSync[]; premios: PremioFila[] }): PayloadSync[] {
  const premios = premiosSincronizables(input.premios);
  const out: PayloadSync[] = [];
  for (const e of input.entregas) {
    const estado = estadoSyncDesdeEntrega(e.estado);
    if (!estado) continue;
    out.push(
      construirPayload({
        idAlumno: input.idAlumno,
        practica: e.codigo_practica,
        estado,
        calificacion: e.calificacion,
        enlaceProyecto: e.tipo === 'proyecto' ? e.enlace : undefined,
        premios
      })
    );
  }
  if (out.length === 0 && premios.length > 0) {
    out.push(construirPayload({ idAlumno: input.idAlumno, practica: PRACTICA_TORNEO, estado: 'completada', calificacion: 0, premios }));
  }
  return out;
}

function huella(valor: string): Buffer {
  return createHash('sha256').update(valor, 'utf8').digest();
}

export function secretoValido(authorization: string | null | undefined, secreto: string): boolean {
  if (!secreto) return false;
  const header = (authorization ?? '').trim();
  if (!header.toLowerCase().startsWith('bearer ')) return false;
  const dado = header.slice(7).trim();
  return timingSafeEqual(huella(dado), huella(secreto));
}

export function destinoSync(url: string | undefined | null): string | null {
  const v = (url ?? '').trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}
