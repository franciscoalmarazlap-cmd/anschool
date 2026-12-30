import { sbRest } from '@/lib/server/sb';
import {
  configParaGuardar,
  generarPremios,
  leerConfigLiga,
  rankear,
  type ConfigLiga,
  type EntradaRanking,
  type FilaRanking,
  type ModoLiga,
  type PremioGenerado,
  type RecompensaDefinida
} from '@/lib/torneo';

export interface LigaFila {
  id: string;
  nombre: string;
  modo: ModoLiga;
  inicia: string;
  termina: string;
  estado: 'activa' | 'cerrada';
  config: unknown;
  creada_en: string;
}

export interface RecompensaFila {
  id: string;
  liga_id: string | null;
  puesto: number;
  puntaje_minimo: number | null;
  tipo: 'cupon' | 'beca' | 'personalizada';
  descripcion: string;
  valor: string;
  codigo: string | null;
  user_id: string | null;
  id_alumno: string | null;
  estado: 'definida' | 'pendiente' | 'aprobada' | 'sincronizada';
  creada_en: string;
}

export interface PerfilRanking {
  id: string;
  nombre: string;
  avatar: string;
  id_alumno: string | null;
}

export type FilaConPerfil = EntradaRanking & { nombre: string; avatar: string; id_alumno: string | null };

export function configDeLiga(liga: LigaFila): ConfigLiga {
  return leerConfigLiga(liga.config);
}

export function configNueva(raw: Partial<{ inicio_dia: number; duracion_dias: number; offset_min: number; bono_jefe: number }>): Record<string, number> {
  return configParaGuardar(leerConfigLiga(raw));
}

export async function ligaActiva(ahora: Date = new Date()): Promise<LigaFila | null> {
  const now = encodeURIComponent(ahora.toISOString());
  const filas = await sbRest<LigaFila[]>(`ligas_semanales?estado=eq.activa&inicia=lte.${now}&termina=gte.${now}&select=*&order=inicia.desc&limit=1`, { service: true });
  return filas[0] ?? null;
}

export async function ligaPorId(id: string): Promise<LigaFila | null> {
  const filas = await sbRest<LigaFila[]>(`ligas_semanales?id=eq.${id}&select=*&limit=1`, { service: true });
  return filas[0] ?? null;
}

export async function rankingDeLiga(ligaId: string): Promise<Array<FilaRanking<FilaConPerfil>>> {
  const puntos = await sbRest<Array<{ user_id: string; puntos: number | string }>>(
    `ligas_puntos?liga_id=eq.${ligaId}&select=user_id,puntos&order=puntos.desc&limit=1000`,
    { service: true }
  );
  if (puntos.length === 0) return [];
  const perfiles = await sbRest<PerfilRanking[]>(`perfiles?id=in.(${puntos.map((p) => p.user_id).join(',')})&select=id,nombre,avatar,id_alumno`, { service: true });
  const mapa = new Map(perfiles.map((p) => [p.id, p]));
  const entradas: FilaConPerfil[] = puntos.map((p) => {
    const perfil = mapa.get(p.user_id);
    return { user_id: p.user_id, puntos: Number(p.puntos), nombre: perfil?.nombre ?? '', avatar: perfil?.avatar ?? '', id_alumno: perfil?.id_alumno ?? null };
  });
  return rankear(entradas);
}

export async function definidasDe(ligaId: string | null): Promise<RecompensaFila[]> {
  const filtro = ligaId ? `or=(liga_id.eq.${ligaId},liga_id.is.null)` : 'liga_id=is.null';
  return sbRest<RecompensaFila[]>(`recompensas?estado=eq.definida&${filtro}&select=*&order=puesto.asc&limit=100`, { service: true });
}

export function comoDefinicion(f: RecompensaFila): RecompensaDefinida {
  return { id: f.id, puesto: f.puesto, puntaje_minimo: f.puntaje_minimo === null ? null : Number(f.puntaje_minimo), tipo: f.tipo, descripcion: f.descripcion, valor: f.valor };
}

export interface ResultadoCierre {
  premios: PremioGenerado[];
  ranking: number;
}

export async function cerrarLiga(ligaId: string, rand: () => number): Promise<ResultadoCierre | null> {
  const cerradas = await sbRest<LigaFila[]>(`ligas_semanales?id=eq.${ligaId}&estado=eq.activa`, {
    service: true,
    method: 'PATCH',
    prefer: 'return=representation',
    body: { estado: 'cerrada' }
  });
  if (!cerradas[0]) return null;
  const ranking = await rankingDeLiga(ligaId);
  const definidas = (await definidasDe(ligaId)).map(comoDefinicion);
  const premios = generarPremios(ranking, definidas, rand);
  if (premios.length > 0) {
    const alumnos = new Map(ranking.map((r) => [r.user_id, r.id_alumno]));
    await sbRest('recompensas', {
      service: true,
      method: 'POST',
      prefer: 'return=minimal',
      body: premios.map((p) => ({
        liga_id: ligaId,
        puesto: p.puesto,
        tipo: p.tipo,
        descripcion: p.descripcion,
        valor: p.valor,
        codigo: p.codigo,
        user_id: p.user_id,
        id_alumno: alumnos.get(p.user_id) ?? null,
        estado: 'pendiente'
      }))
    });
  }
  return { premios, ranking: ranking.length };
}
