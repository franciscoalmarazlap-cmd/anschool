import { sbRest } from '@/lib/server/sb';
import { gradeAnswer, pickQuestions } from '@/lib/server/preguntas';
import { contarBanco } from '@/modules/multi/server/repo';
import { cryptoRng } from '@/modules/multi/engines/rng';
import type { Carta, EstadoJuego } from '../engine/types';
import { leerEstado } from '../engine/config';
import { normalizarCarta } from '../engine/cartas';
import { fechaLocal, sortearCofre } from '../engine/racha';
import { TABLERO } from '../engine/board';
import type { Deps, PreguntaPublica, Salida } from './flujo';

export interface PartidaFila {
  id: string;
  sala_id: string | null;
  nombre: string;
  estado: 'espera' | 'en_juego' | 'terminada';
  config: unknown;
  estado_juego: unknown;
  version: number;
  inicia: string | null;
  termina: string | null;
  archivada: boolean;
  creada_en: string;
}

export interface RachaFila {
  user_id: string;
  fecha: string;
  examen_completado: boolean;
  recompensa: { premio: 'xp' | 'ancoins'; valor: number } | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function leerPartida(id: string): Promise<PartidaFila | null> {
  if (!UUID.test(id)) return null;
  const rows = await sbRest<PartidaFila[]>(`turista_partidas?id=eq.${id}&select=*&limit=1`, { service: true });
  return rows[0] ?? null;
}

export function estadoDe(f: PartidaFila): EstadoJuego | null {
  return leerEstado(f.estado_juego);
}

export async function cartasActivas(): Promise<Carta[]> {
  const rows = await sbRest<unknown[]>('turista_cartas?activa=eq.true&select=*&limit=300', { service: true });
  return rows.map(normalizarCarta).filter((c): c is Carta => c !== null);
}

export async function preguntasPorIds(ids: string[]): Promise<PreguntaPublica[]> {
  const limpios = ids.filter((i) => UUID.test(i));
  if (!limpios.length) return [];
  const rows = await sbRest<Array<{ id: string; enunciado: string; opciones: unknown; dificultad: PreguntaPublica['dificultad'] }>>(
    `banco_preguntas?id=in.(${limpios.join(',')})&select=id,enunciado,opciones,dificultad`,
    { service: true }
  );
  const mapa = new Map(rows.map((r) => [r.id, r]));
  return limpios
    .map((i) => mapa.get(i))
    .filter((r): r is NonNullable<typeof r> => !!r)
    .map((r) => ({ id: r.id, enunciado: r.enunciado, opciones: Array.isArray(r.opciones) ? r.opciones.filter((o): o is string => typeof o === 'string') : [], dificultad: r.dificultad }));
}

export async function leerRacha(userId: string, desde: string): Promise<RachaFila[]> {
  return sbRest<RachaFila[]>(
    `turista_racha_diaria?user_id=eq.${encodeURIComponent(userId)}&fecha=gte.${desde}&select=*&order=fecha.asc&limit=400`,
    { service: true }
  );
}

export async function marcarExamen(userId: string, fecha: string): Promise<void> {
  await sbRest('turista_racha_diaria?on_conflict=user_id,fecha', {
    service: true,
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: { user_id: userId, fecha, examen_completado: true }
  });
}

export async function rachasDe(userIds: string[]): Promise<Record<string, string[]>> {
  const out: Record<string, string[]> = {};
  if (!userIds.length) return out;
  const limpios = userIds.filter((i) => UUID.test(i));
  if (!limpios.length) return out;
  const rows = await sbRest<RachaFila[]>(
    `turista_racha_diaria?user_id=in.(${limpios.join(',')})&examen_completado=eq.true&select=user_id,fecha&order=fecha.desc&limit=2000`,
    { service: true }
  );
  for (const r of rows) (out[r.user_id] ??= []).push(r.fecha);
  return out;
}

export function depsReales(userId: string, cartas: Carta[]): Deps {
  const rng = cryptoRng();
  let reclamado: { premio: 'xp' | 'ancoins'; valor: number } | null | undefined;
  const fecha = () => fechaLocal(Date.now());
  return {
    ahora: () => Date.now(),
    rng,
    cartas,
    hayPreguntas: async () => true,
    pick: (o) => pickQuestions(o),
    grade: (id, i) => gradeAnswer(id, i),
    reclamarCofre: async () => {
      if (reclamado !== undefined) return reclamado;
      const premio = sortearCofre(rng);
      const rows = await sbRest<RachaFila[]>(
        `turista_racha_diaria?user_id=eq.${encodeURIComponent(userId)}&fecha=eq.${fecha()}&examen_completado=eq.true&recompensa=is.null`,
        { service: true, method: 'PATCH', prefer: 'return=representation', body: { recompensa: premio } }
      );
      reclamado = rows.length ? premio : null;
      return reclamado;
    },
    revertirCofre: async () => {
      reclamado = undefined;
      await sbRest(`turista_racha_diaria?user_id=eq.${encodeURIComponent(userId)}&fecha=eq.${fecha()}`, {
        service: true,
        method: 'PATCH',
        prefer: 'return=minimal',
        body: { recompensa: null }
      });
    }
  };
}

export async function conHayPreguntas(base: Deps, curso: string, tema: string): Promise<Deps> {
  const n = await contarBanco(curso, tema).catch(() => 0);
  return { ...base, hayPreguntas: async () => n > 0 };
}

export type ResTx = { salida: Salida; fila: PartidaFila | null };

export async function transaccionPartida(id: string, fn: (estado: EstadoJuego, fila: PartidaFila) => Promise<Salida>): Promise<ResTx> {
  for (let intento = 0; intento < 5; intento++) {
    const fila = await leerPartida(id);
    if (!fila) return { salida: { ok: false, error: 'Partida no encontrada', status: 404 }, fila: null };
    const estado = estadoDe(fila);
    if (!estado) return { salida: { ok: false, error: 'La partida no está inicializada', status: 409 }, fila };
    if (fila.archivada) return { salida: { ok: false, error: 'La partida está archivada', status: 409 }, fila };
    const salida = await fn(estado, fila);
    if (!salida.ok) return { salida, fila };
    const nuevo = salida.estado;
    const rows = await sbRest<PartidaFila[]>(`turista_partidas?id=eq.${fila.id}&version=eq.${fila.version}`, {
      service: true,
      method: 'PATCH',
      prefer: 'return=representation',
      body: {
        estado_juego: nuevo,
        estado: nuevo.estado,
        inicia: nuevo.inicia ? new Date(nuevo.inicia).toISOString() : null,
        termina: nuevo.termina ? new Date(nuevo.termina).toISOString() : null,
        version: fila.version + 1
      }
    });
    if (rows.length === 0) continue;
    return { salida, fila: rows[0] };
  }
  return { salida: { ok: false, error: 'La partida está muy ocupada, intenta de nuevo', status: 409 }, fila: null };
}

export async function snapshot(partidaId: string, estado: EstadoJuego): Promise<void> {
  try {
    const empresas = Object.values(estado.empresas);
    if (!empresas.length) return;
    const rows = await sbRest<Array<{ id: string; user_id: string }>>('turista_empresas?on_conflict=partida_id,user_id', {
      service: true,
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=representation',
      body: empresas.map((e) => ({
        partida_id: partidaId,
        user_id: e.id,
        nombre: e.nombre,
        forma: e.forma,
        color: e.color,
        ancoins: e.ancoins,
        xp: e.xp,
        posicion: e.pos,
        vueltas: e.vueltas,
        dados: e.dadosExtra,
        en_auditoria: e.auditoria > 0,
        quebrada: e.quiebras > 0
      }))
    });
    const mapa = new Map(rows.map((r) => [r.user_id, r.id]));
    const paises = Object.entries(estado.paises).map(([k, p]) => ({
      partida_id: partidaId,
      casilla: Number(k),
      codigo_pais: TABLERO[Number(k)].codigo,
      empresa_id: p.owner ? mapa.get(p.owner) ?? null : null,
      nivel: p.nivel,
      hipotecado: p.hipotecado
    }));
    await sbRest('turista_paises?on_conflict=partida_id,casilla', { service: true, method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: paises });
    await sbRest(`turista_alianzas?partida_id=eq.${partidaId}`, { service: true, method: 'DELETE', prefer: 'return=minimal' });
    const alianzas = estado.alianzas
      .filter((a) => mapa.get(a.a) && mapa.get(a.b))
      .map((a) => ({
        partida_id: partidaId,
        empresa_a: mapa.get(a.a),
        empresa_b: mapa.get(a.b),
        pct_ganancias: a.pctGan,
        pct_sanciones: a.pctSan,
        estado: a.estado,
        turno_de: mapa.get(a.turnoDe) ?? null
      }));
    if (alianzas.length) await sbRest('turista_alianzas', { service: true, method: 'POST', prefer: 'return=minimal', body: alianzas });
    await sbRest(`turista_prestamos?partida_id=eq.${partidaId}`, { service: true, method: 'DELETE', prefer: 'return=minimal' });
    const prestamos = estado.prestamos
      .filter((p) => p.estado !== 'rechazado' && mapa.get(p.deudor))
      .map((p) => ({
        partida_id: partidaId,
        acreedor: p.acreedor ? mapa.get(p.acreedor) ?? null : null,
        deudor: mapa.get(p.deudor),
        monto: p.monto,
        interes: p.interes,
        cuota: p.cuota,
        plazo_vueltas: p.plazoVueltas,
        restante: p.restante,
        estado: p.estado
      }));
    if (prestamos.length) await sbRest('turista_prestamos', { service: true, method: 'POST', prefer: 'return=minimal', body: prestamos });
  } catch {
    return;
  }
}
