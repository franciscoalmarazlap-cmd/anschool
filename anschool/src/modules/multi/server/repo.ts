import { sbRest } from '@/lib/server/sb';
import { gradeAnswer, pickQuestions } from '@/lib/server/preguntas';
import { addLeaguePoints } from '@/lib/server/liga';
import type { EstadoJuego, Juego, Modo, Participante } from '../types';
import { cryptoRng } from '../engines/rng';
import { normalizarConfig, type Deps, type EstadoSala, type SalaDatos, type Salida, type Secretos } from './juego';

export interface SalaFila {
  id: string;
  codigo: string;
  nombre: string;
  juego: Juego;
  curso: string;
  tema: string;
  modo: Modo;
  max_participantes: number;
  tamano_equipo: number;
  config: unknown;
  estado: EstadoSala;
  estado_juego: unknown;
  version: number;
  participantes: unknown;
  creada_por: string | null;
  creada_en: string;
  actualizada_en: string;
}

export const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generarCodigo(): string {
  const rng = cryptoRng();
  let out = '';
  for (let i = 0; i < 5; i++) out += ALFABETO[Math.floor(rng() * ALFABETO.length)];
  return out;
}

export function aDatos(f: SalaFila): SalaDatos {
  const ej = f.estado_juego as { tipo?: string } | null;
  return {
    id: f.id,
    juego: f.juego,
    curso: f.curso,
    tema: f.tema,
    modo: f.modo,
    max_participantes: f.max_participantes,
    tamano_equipo: f.tamano_equipo,
    config: normalizarConfig(f.config),
    estado: f.estado,
    estado_juego: ej && ej.tipo ? (f.estado_juego as EstadoJuego) : null,
    participantes: Array.isArray(f.participantes) ? (f.participantes as Participante[]) : []
  };
}

export function publica(f: SalaFila) {
  const d = aDatos(f);
  return {
    id: f.id,
    codigo: f.codigo,
    nombre: f.nombre,
    juego: f.juego,
    curso: f.curso,
    tema: f.tema,
    modo: f.modo,
    max_participantes: f.max_participantes,
    tamano_equipo: f.tamano_equipo,
    config: d.config,
    estado: f.estado,
    version: f.version,
    participantes: d.participantes
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function leerFila(clave: string): Promise<SalaFila | null> {
  const k = clave.trim();
  const filtro = UUID.test(k) ? `id=eq.${k}` : `codigo=eq.${encodeURIComponent(k.toUpperCase().replace(/[^A-Z0-9]/g, ''))}`;
  const rows = await sbRest<SalaFila[]>(`salas_juego?${filtro}&select=*&limit=1`, { service: true });
  return rows[0] ?? null;
}

export async function leerSecretos(id: string): Promise<Secretos> {
  const rows = await sbRest<Array<{ datos: Partial<Secretos> }>>(`salas_secretos?sala_id=eq.${id}&select=datos&limit=1`, { service: true });
  const d = rows[0]?.datos ?? {};
  return { usadas: Array.isArray(d.usadas) ? d.usadas : [], cola: Array.isArray(d.cola) ? d.cola : [] };
}

export async function guardarSecretos(id: string, datos: Secretos): Promise<void> {
  await sbRest('salas_secretos', { service: true, method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: { sala_id: id, datos } });
}

export async function contarBanco(curso: string, tema: string): Promise<number> {
  const filtros = ['activa=eq.true', `curso=eq.${encodeURIComponent(curso)}`];
  if (tema) filtros.push(`tema=eq.${encodeURIComponent(tema)}`);
  const rows = await sbRest<Array<{ id: string }>>(`banco_preguntas?${filtros.join('&')}&select=id&limit=1000`, { service: true });
  return rows.length;
}

export async function bancoPorSala(filas: Array<{ curso: string; tema: string }>): Promise<Map<string, number>> {
  const mapa = new Map<string, number>();
  for (const f of filas) {
    const k = `${f.curso}\u0000${f.tema}`;
    if (!mapa.has(k)) mapa.set(k, await contarBanco(f.curso, f.tema).catch(() => 0));
  }
  return mapa;
}

export function clave(curso: string, tema: string): string {
  return `${curso}\u0000${tema}`;
}

export function depsReales(): Deps {
  return {
    ahora: () => Date.now(),
    rng: cryptoRng(),
    grade: (id, i) => gradeAnswer(id, i),
    pick: (o) => pickQuestions(o)
  };
}

async function otorgarLiga(liga: Record<string, number>): Promise<void> {
  for (const [uid, pts] of Object.entries(liga)) {
    try {
      await addLeaguePoints(uid, pts);
    } catch {
      continue;
    }
  }
}

export type Resultado = { salida: Salida; fila: SalaFila | null };

export async function transaccion(
  claveSala: string,
  fn: (sala: SalaDatos, sec: Secretos, fila: SalaFila) => Promise<Salida>
): Promise<Resultado> {
  for (let intento = 0; intento < 5; intento++) {
    const fila = await leerFila(claveSala);
    if (!fila) return { salida: { ok: false, error: 'Sala no encontrada', status: 404 }, fila: null };
    const sec = await leerSecretos(fila.id);
    const salida = await fn(aDatos(fila), sec, fila);
    if (!salida.ok) return { salida, fila };
    const c = salida.cambios;
    const cuerpo: Record<string, unknown> = {};
    if (c.participantes) cuerpo.participantes = c.participantes;
    if (c.estado) cuerpo.estado = c.estado;
    if (c.estado_juego) cuerpo.estado_juego = c.estado_juego;
    if (c.config) cuerpo.config = c.config;
    if (Object.keys(cuerpo).length === 0) {
      if (c.secretos) await guardarSecretos(fila.id, c.secretos);
      return { salida, fila };
    }
    cuerpo.version = fila.version + 1;
    cuerpo.actualizada_en = new Date().toISOString();
    const rows = await sbRest<SalaFila[]>(`salas_juego?id=eq.${fila.id}&version=eq.${fila.version}`, {
      service: true,
      method: 'PATCH',
      prefer: 'return=representation',
      body: cuerpo
    });
    if (rows.length === 0) continue;
    if (c.secretos) await guardarSecretos(fila.id, c.secretos);
    if (c.liga && fila.estado !== 'terminada') await otorgarLiga(c.liga);
    return { salida, fila: rows[0] };
  }
  return { salida: { ok: false, error: 'La sala está muy ocupada, intenta de nuevo', status: 409 }, fila: null };
}
