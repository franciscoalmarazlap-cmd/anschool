import type { ConfigJuego, EstadoJuego, Juego, Modo, Participante, Unidad } from '@/modules/multi/types';

export interface SalaPub {
  id: string;
  codigo: string;
  nombre: string;
  juego: Juego;
  curso: string;
  tema: string;
  modo: Modo;
  max_participantes: number;
  tamano_equipo: number;
  config: ConfigJuego;
  estado: 'espera' | 'en_juego' | 'terminada';
  version: number;
  participantes: Participante[];
}

export interface EstadoResp {
  sinCambios: boolean;
  version: number;
  ahora: number;
  sala?: SalaPub;
  estado_juego?: EstadoJuego | null;
  sin_preguntas?: boolean;
  yo?: string;
}

export type Tr = (es: string, en: string) => string;

export const COLORES = ['#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6', '#eab308', '#6366f1', '#f97316', '#84cc16', '#06b6d4'];

export function colorUnidad(id: number): string {
  return COLORES[id % COLORES.length];
}

export function etiquetaUnidad(u: Pick<Unidad, 'id' | 'nombre' | 'miembros'>, modo: Modo, tr: Tr): string {
  if (u.nombre) return u.nombre;
  if (modo === 'individual') return `${tr('Jugador', 'Player')} ${u.id + 1}`;
  return `${modo === 'parejas' ? tr('Pareja', 'Pair') : tr('Equipo', 'Team')} ${u.id + 1}`;
}

export function nombresDe(sala: SalaPub): Record<string, string> {
  const m: Record<string, string> = {};
  for (const p of sala.participantes) m[p.user_id] = p.nombre;
  return m;
}

export const JUEGO_ES: Record<Juego, string> = { carrera: 'Carrera de Conocimiento', trivia: 'Trivia', serpientes: 'Serpientes y Escaleras' };
export const JUEGO_EN: Record<Juego, string> = { carrera: 'Knowledge Race', trivia: 'Trivia', serpientes: 'Snakes & Ladders' };
export const JUEGO_ICONO: Record<Juego, string> = { carrera: '🏎️', trivia: '⏱️', serpientes: '🐍' };

export function nombreJuego(j: Juego, tr: Tr): string {
  return tr(JUEGO_ES[j], JUEGO_EN[j]);
}

export function nombreModo(m: Modo, tr: Tr): string {
  return m === 'individual' ? tr('Individual', 'Individual') : m === 'parejas' ? tr('Parejas', 'Pairs') : tr('Equipos', 'Teams');
}
