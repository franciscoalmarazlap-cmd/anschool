import type { Check, EquipoInfo, Modo, Participante, Rng, SalaLite } from '../types';
import { shuffle } from './rng';

export function tamanoEquipo(modo: Modo, pedido: number): number {
  if (modo === 'individual') return 1;
  if (modo === 'parejas') return 2;
  const n = Math.round(Number(pedido));
  return Math.min(6, Math.max(2, Number.isFinite(n) ? n : 2));
}

export function maxEquipos(max: number, size: number): number {
  return Math.max(1, Math.ceil(max / Math.max(1, size)));
}

export function puedeUnirse(sala: Pick<SalaLite, 'estado' | 'max_participantes'>, lista: Participante[], userId: string): Check {
  if (sala.estado !== 'espera') return { ok: false, razon: 'La partida ya empezó' };
  if (lista.some((p) => p.user_id === userId)) return { ok: false, razon: 'Ya estás en la sala' };
  if (lista.length >= sala.max_participantes) return { ok: false, razon: 'La sala está llena' };
  return { ok: true };
}

export function agregarParticipante(lista: Participante[], user_id: string, nombre: string): Participante[] {
  return [...lista, { user_id, nombre, equipo: null }];
}

export function quitarParticipante(lista: Participante[], userId: string): Participante[] {
  return lista.filter((p) => p.user_id !== userId);
}

export function asignarEquipos(lista: Participante[], modo: Modo, size: number, rng: Rng, aleatorio: boolean): Participante[] {
  if (modo === 'individual') return lista.map((p, i) => ({ ...p, equipo: i }));
  const n = lista.length;
  const teams = Math.max(1, Math.ceil(n / Math.max(1, size)));
  const indices = lista.map((_, i) => i);
  const order = aleatorio ? shuffle(rng, indices) : indices;
  const out = lista.map((p) => ({ ...p }));
  order.forEach((idx, k) => {
    out[idx].equipo = k % teams;
  });
  return out;
}

export function completarEquipos(lista: Participante[], modo: Modo, size: number, rng: Rng): Participante[] {
  if (modo === 'individual') return asignarEquipos(lista, modo, size, rng, false);
  const out = lista.map((p) => ({ ...p }));
  const n = out.length;
  const assigned = out.filter((p) => p.equipo !== null).map((p) => p.equipo as number);
  const teams = Math.max(Math.ceil(n / Math.max(1, size)), assigned.length ? Math.max(...assigned) + 1 : 1);
  const counts = new Array<number>(teams).fill(0);
  for (const e of assigned) counts[e] += 1;
  const pending = shuffle(
    rng,
    out.map((_, i) => i).filter((i) => out[i].equipo === null)
  );
  for (const idx of pending) {
    let best = -1;
    for (let t = 0; t < teams; t++) {
      if (counts[t] >= size) continue;
      if (best === -1 || counts[t] < counts[best]) best = t;
    }
    if (best === -1) {
      best = counts.length;
      counts.push(0);
    }
    out[idx].equipo = best;
    counts[best] += 1;
  }
  return out;
}

export function validarEquipos(lista: Participante[], modo: Modo, size: number): Check {
  if (lista.length === 0) return { ok: false, razon: 'No hay participantes' };
  if (lista.some((p) => p.equipo === null)) return { ok: false, razon: 'Hay participantes sin equipo' };
  if (modo === 'individual') return { ok: true };
  const counts = new Map<number, number>();
  for (const p of lista) counts.set(p.equipo as number, (counts.get(p.equipo as number) ?? 0) + 1);
  for (const c of counts.values()) if (c > size) return { ok: false, razon: `Un equipo supera el tamaño máximo (${size})` };
  return { ok: true };
}

export function normalizarEquipos(lista: Participante[]): Participante[] {
  const ids = Array.from(new Set(lista.map((p) => p.equipo).filter((e): e is number => e !== null))).sort((a, b) => a - b);
  const map = new Map(ids.map((id, i) => [id, i]));
  return lista.map((p) => ({ ...p, equipo: p.equipo === null ? null : (map.get(p.equipo) as number) }));
}

export function elegirEquipo(lista: Participante[], userId: string, equipo: number, sala: SalaLite): Check {
  if (sala.estado !== 'espera') return { ok: false, razon: 'La partida ya empezó' };
  if (sala.modo === 'individual') return { ok: false, razon: 'En modo individual no hay equipos' };
  if (!lista.some((p) => p.user_id === userId)) return { ok: false, razon: 'No estás en la sala' };
  const size = tamanoEquipo(sala.modo, sala.tamano_equipo);
  const limite = maxEquipos(sala.max_participantes, size);
  if (!Number.isInteger(equipo) || equipo < 0 || equipo >= limite) return { ok: false, razon: 'Equipo inválido' };
  const ocupados = lista.filter((p) => p.equipo === equipo && p.user_id !== userId).length;
  if (ocupados >= size) return { ok: false, razon: 'Ese equipo está completo' };
  return { ok: true };
}

export function construirEquipos(lista: Participante[], modo: Modo): EquipoInfo[] {
  const map = new Map<number, string[]>();
  for (const p of lista) {
    if (p.equipo === null) continue;
    map.set(p.equipo, [...(map.get(p.equipo) ?? []), p.user_id]);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([id, miembros]) => ({
      id,
      nombre: modo === 'individual' ? lista.find((p) => p.user_id === miembros[0])?.nombre ?? '' : '',
      miembros
    }));
}
