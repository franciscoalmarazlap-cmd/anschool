import { N_CASILLAS } from '@/modules/turista/engine/board';

export const VIEW = 1200;
export const ESQ = 150;
export const CELDA = 90;
export const LADO_N = 12;

export type Lado = 'abajo' | 'izq' | 'arriba' | 'der' | 'esquina';

export function celda(idx: number): { col: number; fila: number } {
  const i = ((idx % N_CASILLAS) + N_CASILLAS) % N_CASILLAS;
  if (i <= 11) return { col: 11 - i, fila: 11 };
  if (i <= 22) return { col: 0, fila: 11 - (i - 11) };
  if (i <= 33) return { col: i - 22, fila: 0 };
  return { col: 11, fila: i - 33 };
}

function pos(c: number): number {
  if (c <= 0) return 0;
  if (c >= 11) return ESQ + 10 * CELDA;
  return ESQ + (c - 1) * CELDA;
}

function tam(c: number): number {
  return c === 0 || c === 11 ? ESQ : CELDA;
}

export function rectCasilla(idx: number): { x: number; y: number; w: number; h: number } {
  const c = celda(idx);
  return { x: pos(c.col), y: pos(c.fila), w: tam(c.col), h: tam(c.fila) };
}

export function centro(idx: number): { x: number; y: number } {
  const r = rectCasilla(idx);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function lado(idx: number): Lado {
  const c = celda(idx);
  const ec = c.col === 0 || c.col === 11;
  const ef = c.fila === 0 || c.fila === 11;
  if (ec && ef) return 'esquina';
  if (c.fila === 11) return 'abajo';
  if (c.col === 0) return 'izq';
  if (c.fila === 0) return 'arriba';
  return 'der';
}

export function fichaPos(idx: number, i: number, n: number): { x: number; y: number } {
  const r = rectCasilla(idx);
  const l = lado(idx);
  const paso = Math.min(22, 70 / Math.max(1, n - 1));
  const off = (i - (n - 1) / 2) * paso;
  const B = 13;
  if (l === 'esquina') return { x: r.x + r.w / 2 + off, y: r.y + r.h - 20 };
  if (l === 'abajo') return { x: r.x + r.w / 2 + off, y: r.y + B };
  if (l === 'arriba') return { x: r.x + r.w / 2 + off, y: r.y + r.h - B };
  if (l === 'izq') return { x: r.x + r.w - B, y: r.y + r.h / 2 + off };
  return { x: r.x + B, y: r.y + r.h / 2 + off };
}
