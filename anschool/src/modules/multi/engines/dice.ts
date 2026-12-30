import type { Dificultad, ReglaDado, Rng } from '../types';

export const TABLA_EQUILIBRADA: Record<number, Dificultad> = {
  1: 'facil',
  2: 'facil',
  3: 'media',
  4: 'media',
  5: 'dificil',
  6: 'dificil'
};

export function dificultadPorDado(dado: number, regla: ReglaDado): Dificultad {
  const d = Math.min(6, Math.max(1, Math.round(dado)));
  return TABLA_EQUILIBRADA[regla === 'inverso' ? 7 - d : d];
}

export function tirarDado(rng: Rng): number {
  const r = Math.min(0.999999999, Math.max(0, rng()));
  return 1 + Math.floor(r * 6);
}
