export type Juego = 'carrera' | 'trivia' | 'serpientes';
export type Modo = 'individual' | 'parejas' | 'equipos';
export type Dificultad = 'facil' | 'media' | 'dificil';
export type ReglaDado = 'equilibrado' | 'inverso';
export type Fallo = 'no_avanza' | 'retrocede';
export type Rng = () => number;

export interface PublicQ {
  id: string;
  enunciado: string;
  opciones: string[];
  dificultad: Dificultad;
}

export interface Participante {
  user_id: string;
  nombre: string;
  equipo: number | null;
}

export interface EquipoInfo {
  id: number;
  nombre: string;
  miembros: string[];
}

export interface RankRow {
  equipo: number;
  nombre: string;
  puesto: number;
  puntaje: number;
}

export type Check = { ok: true } | { ok: false; razon: string };

export interface SalaLite {
  estado: string;
  modo: Modo;
  max_participantes: number;
  tamano_equipo: number;
}

export interface ConfigJuego {
  regla_dado: ReglaDado;
  fallo: Fallo;
  duracion_pregunta_s: number;
  num_preguntas: number;
  duracion_min: number;
  elegir_equipo: boolean;
}

export type Unidad = EquipoInfo;

export type MotivoFin = 'meta' | 'tiempo' | 'preguntas' | 'admin';

export interface Cierre {
  ranking: RankRow[];
  motivo: MotivoFin;
  liga: Record<string, number>;
}

export interface SerpUnidad extends Unidad {
  pos: number;
  rota: number;
}

export interface Movimiento {
  n: number;
  unidad: number;
  usuario: string;
  dado: number;
  correcta: boolean;
  desde: number;
  hasta: number;
  ruta: number[];
  rebote: boolean;
  salto: { tipo: 'escalera' | 'serpiente'; a: number } | null;
  tiempo: boolean;
}

export interface SerpState {
  tipo: 'serpientes';
  unidades: SerpUnidad[];
  orden: number[];
  turno: number;
  fase: 'tirar' | 'responder' | 'fin';
  dado: number | null;
  dificultad: Dificultad | null;
  pregunta: PublicQ | null;
  regla: ReglaDado;
  fallo: Fallo;
  turno_ms: number;
  limite_turno_ms: number;
  ultimo: Movimiento | null;
  ganador: number | null;
  contador: number;
  cierre: Cierre | null;
}

export interface TriviaUnidad extends Unidad {
  puntos: number;
  aciertos: number;
}

export interface TriviaState {
  tipo: 'trivia';
  unidades: TriviaUnidad[];
  idx: number;
  total: number;
  limite_ms: number;
  abierta_ms: number;
  fase: 'pregunta' | 'fin';
  pregunta: PublicQ | null;
  resp: Record<string, { ok: boolean; pts: number }>;
  pts_usuario: Record<string, number>;
  anterior: { id: string; correcta: number; explicacion: string } | null;
  cierre: Cierre | null;
}

export interface CarreraUnidad extends Unidad {
  pos: number;
  racha: number;
  nitros: number;
  aciertos: number;
  fallos: number;
}

export interface EventoCarrera {
  n: number;
  unidad: number;
  usuario: string;
  ok: boolean;
  avance: number;
  nitro: boolean;
  dificultad: Dificultad;
}

export interface CarreraState {
  tipo: 'carrera';
  unidades: CarreraUnidad[];
  actual: Record<string, PublicQ | null>;
  fin_ms: number | null;
  fase: 'carrera' | 'fin';
  eventos: EventoCarrera[];
  contador: number;
  fallo: Fallo;
  ganador: number | null;
  cierre: Cierre | null;
}

export type EstadoJuego = SerpState | TriviaState | CarreraState;
