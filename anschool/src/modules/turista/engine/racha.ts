import type { Rng } from './types';

export const TZ_OFFSET_MIN = -360;
export const COFRE = { xpMin: 50, xpMax: 200, anMin: 50, anMax: 500 };

export function fechaLocal(ahora: number): string {
  return new Date(ahora + TZ_OFFSET_MIN * 60000).toISOString().slice(0, 10);
}

export function diaAnterior(f: string): string {
  const d = new Date(`${f}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function rachaActual(fechas: string[], hoy: string): number {
  const set = new Set(fechas);
  let cur = set.has(hoy) ? hoy : diaAnterior(hoy);
  let n = 0;
  while (set.has(cur)) {
    n++;
    cur = diaAnterior(cur);
  }
  return n;
}

export function mejorRacha(fechas: string[]): number {
  const orden = Array.from(new Set(fechas)).sort();
  let mejor = 0;
  let cur = 0;
  let prev = '';
  for (const f of orden) {
    cur = prev && diaAnterior(f) === prev ? cur + 1 : 1;
    if (cur > mejor) mejor = cur;
    prev = f;
  }
  return mejor;
}

export function sortearCofre(rng: Rng): { premio: 'xp' | 'ancoins'; valor: number } {
  const premio = rng() < 0.5 ? 'xp' : 'ancoins';
  const min = premio === 'xp' ? COFRE.xpMin : COFRE.anMin;
  const max = premio === 'xp' ? COFRE.xpMax : COFRE.anMax;
  return { premio, valor: min + Math.min(max - min, Math.floor(rng() * (max - min + 1))) };
}

export function cofreValido(premio: string, valor: number): boolean {
  if (!Number.isInteger(valor)) return false;
  if (premio === 'xp') return valor >= COFRE.xpMin && valor <= COFRE.xpMax;
  if (premio === 'ancoins') return valor >= COFRE.anMin && valor <= COFRE.anMax;
  return false;
}

export function cofreDisponible(fila: { examen_completado: boolean; recompensa: unknown } | null): boolean {
  return !!fila && fila.examen_completado && !fila.recompensa;
}

export function diasDelMes(anio: number, mes: number): string[] {
  const n = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  const out: string[] = [];
  for (let d = 1; d <= n; d++) out.push(`${anio}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  return out;
}
