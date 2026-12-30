export type TipoPractica = 'estudio' | 'proyecto';
export type EstadoPractica = 'activa' | 'pausada';
export type EstadoEntrega = 'en_progreso' | 'enviado' | 'en_revision' | 'aprobado' | 'reprobado';
export type CategoriaSeguimiento = 'en_progreso' | 'enviado' | 'aprobado' | 'reprobado';

export const CALIFICACION_MINIMA_DEFAULT = 7.5;
export const TOPE_PUNTAJE = 100;
export const VENTANA_CONECTADO_MS = 3 * 60 * 1000;

export interface CriterioRubrica {
  criterio: string;
  peso: number;
}

export function redondear2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function limitar(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function calificacionDesdePuntaje(puntaje: number, tope: number = TOPE_PUNTAJE): number {
  const t = Number.isFinite(tope) && tope > 0 ? tope : TOPE_PUNTAJE;
  const p = limitar(puntaje, 0, t);
  return redondear2((p / t) * 10);
}

export function aprueba(calificacion: number, minima: number = CALIFICACION_MINIMA_DEFAULT): boolean {
  return redondear2(calificacion) >= redondear2(minima);
}

export function estadoTrasPuntaje(calificacion: number, minima: number, actual?: EstadoEntrega | null): EstadoEntrega {
  if (actual === 'aprobado') return 'aprobado';
  return aprueba(calificacion, minima) ? 'aprobado' : 'en_progreso';
}

export function estadoTrasRevision(calificacion: number, minima: number): EstadoEntrega {
  return aprueba(calificacion, minima) ? 'aprobado' : 'reprobado';
}

export function categoriaSeguimiento(estado: string): CategoriaSeguimiento {
  if (estado === 'aprobado') return 'aprobado';
  if (estado === 'reprobado') return 'reprobado';
  if (estado === 'enviado' || estado === 'en_revision') return 'enviado';
  return 'en_progreso';
}

export function etiquetaEstado(estado: string, minima: number = CALIFICACION_MINIMA_DEFAULT): { es: string; en: string } {
  const cat = categoriaSeguimiento(estado);
  if (cat === 'aprobado') return { es: `Aprobado ≥ ${minima}`, en: `Passed ≥ ${minima}` };
  if (cat === 'reprobado') return { es: 'No aprobado', en: 'Not passed' };
  if (cat === 'enviado') return { es: 'Enviado', en: 'Submitted' };
  return { es: 'En progreso', en: 'In progress' };
}

export function sugerirCodigo(codigos: string[], prefijo: string = 'PRAC'): string {
  const re = new RegExp(`^${prefijo}-(\\d+)$`, 'i');
  let max = 0;
  for (const c of codigos) {
    const m = re.exec(c.trim());
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `${prefijo}-${String(max + 1).padStart(3, '0')}`;
}

export function rubricaValida(rubrica: CriterioRubrica[]): string | null {
  if (rubrica.length === 0) return null;
  let total = 0;
  for (const r of rubrica) {
    if (!r.criterio.trim()) return 'Cada criterio necesita un nombre';
    if (!Number.isFinite(r.peso) || r.peso < 0) return 'Los pesos deben ser positivos';
    total += r.peso;
  }
  if (Math.abs(total - 100) > 0.01) return 'Los pesos de la rúbrica deben sumar 100';
  return null;
}

export function enlaceVinculacion(base: string, datos: { curso?: string; tema?: string; practica: string }): string {
  const origen = base.trim().replace(/\/+$/, '');
  const params = new URLSearchParams();
  if (datos.curso && datos.curso.trim()) params.set('curso', datos.curso.trim());
  if (datos.tema && datos.tema.trim()) params.set('tema', datos.tema.trim());
  params.set('practica', datos.practica.trim());
  return `${origen}/?${params.toString()}`;
}

export function enlaceProyectoValido(url: string): boolean {
  const v = url.trim();
  if (!v || v.length > 500) return false;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function esConectado(vistoEn: string | null | undefined, ahoraMs: number, ventanaMs: number = VENTANA_CONECTADO_MS): boolean {
  if (!vistoEn) return false;
  const t = Date.parse(vistoEn);
  if (!Number.isFinite(t)) return false;
  return ahoraMs - t < ventanaMs && t - ahoraMs < ventanaMs;
}
