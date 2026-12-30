import type { Cierre, Juego, MotivoFin, RankRow, Unidad } from '../types';

export function rankear(items: Array<{ equipo: number; nombre: string; puntaje: number }>): RankRow[] {
  const orden = items.slice().sort((a, b) => b.puntaje - a.puntaje || a.equipo - b.equipo);
  const out: RankRow[] = [];
  orden.forEach((it, i) => {
    const prev = out[i - 1];
    const puesto = prev && prev.puntaje === it.puntaje ? prev.puesto : i + 1;
    out.push({ equipo: it.equipo, nombre: it.nombre, puesto, puntaje: it.puntaje });
  });
  return out;
}

export function puntosLiga(juego: Juego, puesto: number, totalUnidades: number, puntosUsuario: number = 0): number {
  const base = puesto === 1 ? 30 : puesto === 2 ? 20 : puesto === 3 ? 15 : 10;
  const bono = juego === 'trivia' ? Math.floor(Math.max(0, puntosUsuario) / 20) : 0;
  if (totalUnidades < 2) return 10 + bono;
  return base + bono;
}

export function armarCierre(
  juego: Juego,
  unidades: Unidad[],
  ranking: RankRow[],
  motivo: MotivoFin,
  ptsUsuario: Record<string, number> = {}
): Cierre {
  const liga: Record<string, number> = {};
  for (const u of unidades) {
    const fila = ranking.find((r) => r.equipo === u.id);
    const puesto = fila ? fila.puesto : ranking.length;
    for (const m of u.miembros) liga[m] = puntosLiga(juego, puesto, unidades.length, ptsUsuario[m] ?? 0);
  }
  return { ranking, motivo, liga };
}
