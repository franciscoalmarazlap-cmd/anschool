import type { EstadoJuego, Ganador } from './types';
import { propsDe, valorNeto, deudaPrestamos } from './economia';

export interface FilaLider {
  id: string;
  nombre: string;
  color: string;
  equipo: number;
  xp: number;
  ancoins: number;
  neto: number;
  deuda: number;
  alianzas: number;
  propiedades: number;
  vueltas: number;
  racha: number;
}

export function tablaLideres(S: EstadoJuego, rachas: Record<string, number> = {}): FilaLider[] {
  return Object.values(S.empresas)
    .map((e) => ({
      id: e.id,
      nombre: e.nombre,
      color: e.color,
      equipo: e.equipo,
      xp: e.xp,
      ancoins: e.ancoins,
      neto: valorNeto(S, e.id),
      deuda: e.deudas.reduce((a, d) => a + d.monto, 0) + deudaPrestamos(S, e.id),
      alianzas: S.alianzas.filter((a) => a.estado === 'activa' && (a.a === e.id || a.b === e.id)).length,
      propiedades: propsDe(S, e.id).length,
      vueltas: e.vueltas,
      racha: rachas[e.id] ?? 0
    }))
    .sort((a, b) => b.neto - a.neto || b.xp - a.xp || a.nombre.localeCompare(b.nombre));
}

export function calcularGanadores(S: EstadoJuego): Ganador[] {
  return tablaLideres(S).map((f, i) => ({ puesto: i + 1, empresa: f.id, nombre: f.nombre, neto: f.neto, xp: f.xp, equipo: f.equipo }));
}

export function tablaEquipos(S: EstadoJuego): Array<{ equipo: number; neto: number; xp: number; miembros: string[] }> {
  const m = new Map<number, { equipo: number; neto: number; xp: number; miembros: string[] }>();
  for (const f of tablaLideres(S)) {
    const g = m.get(f.equipo) ?? { equipo: f.equipo, neto: 0, xp: 0, miembros: [] };
    g.neto += f.neto;
    g.xp += f.xp;
    g.miembros.push(f.nombre);
    m.set(f.equipo, g);
  }
  return Array.from(m.values()).sort((a, b) => b.neto - a.neto);
}
