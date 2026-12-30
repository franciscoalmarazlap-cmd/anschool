import type { EstadoJuego, Zona } from '@/modules/turista/engine/types';
import type { FilaLider } from '@/modules/turista/engine/lideres';
import type { PreguntaPublica } from '@/modules/turista/server/flujo';

export type { PreguntaPublica, FilaLider };

export interface EstadoResp {
  sinCambios: boolean;
  version: number;
  ahora: number;
  yo: string;
  archivada: boolean;
  nombre: string;
  estado: EstadoJuego;
  preguntas: PreguntaPublica[];
  lideres: FilaLider[];
  equipos: Array<{ equipo: number; neto: number; xp: number; miembros: string[] }>;
  sinPreguntas: boolean;
}

export interface RachaResp {
  hoy: string;
  dias: Array<{ fecha: string; examen: boolean; recompensa: { premio: 'xp' | 'ancoins'; valor: number } | null }>;
  actual: number;
  mejor: number;
  cofreDisponible: boolean;
  cofreAbierto: boolean;
}

export interface RespAccion {
  ok: boolean;
  error: string;
  codigo: string | null;
  resp: Record<string, unknown>;
}

export type Enviar = (cuerpo: Record<string, unknown>) => Promise<RespAccion>;

export const ZONAS: Zona[] = ['emergentes', 'expansion', 'hubs', 'elite'];

export const COLORES_EMPRESA = ['#10B981', '#38bdf8', '#a78bfa', '#fbbf24', '#f472b6', '#fb7185', '#f97316', '#C0C0C0'];

export function fmt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}
