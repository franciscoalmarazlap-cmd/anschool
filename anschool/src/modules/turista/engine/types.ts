export type Zona = 'emergentes' | 'expansion' | 'hubs' | 'elite';
export type Continente = 'africa' | 'asia' | 'europa' | 'america' | 'oceania';
export type CasillaTipo = 'salida' | 'pais' | 'sat' | 'impuesto' | 'mensaje' | 'correo' | 'mercado';
export type Forma = 'rectangular' | 'cuadrada' | 'torre';
export type ModoEquipos = 'individual' | 'parejas' | 'equipos';
export type Bilingue = { es: string; en: string };

export interface Casilla {
  idx: number;
  tipo: CasillaTipo;
  codigo: string;
  nombre: Bilingue;
  bandera: string;
  zona?: Zona;
  continente?: Continente;
  grupo?: string;
  valor: number;
}

export type Rng = () => number;

export type Efecto =
  | { tipo: 'ancoins'; valor: number }
  | { tipo: 'xp'; valor: number }
  | { tipo: 'ir_sat' }
  | { tipo: 'avanzar'; valor: number }
  | { tipo: 'pregunta'; valor: number }
  | { tipo: 'consejo' };

export interface Carta {
  id: string;
  tipo: 'mensaje' | 'correo';
  categoria: 'castigo' | 'recompensa' | 'tip' | 'pregunta';
  titulo: string;
  texto: string;
  efecto: Efecto;
}

export type Pendiente =
  | { tipo: 'comprar'; casilla: number }
  | { tipo: 'preguntas_sat'; ids: string[] }
  | { tipo: 'pregunta_carta'; id: string; valor: number }
  | { tipo: 'examen'; ids: string[] };

export interface Deuda {
  monto: number;
  acreedor: string | null;
  motivo: string;
}

export interface UltimaCarta {
  tipo: 'mensaje' | 'correo';
  categoria: string;
  titulo: string;
  texto: string;
  efecto: Efecto;
  seq: number;
}

export interface Empresa {
  id: string;
  nombre: string;
  forma: Forma;
  color: string;
  equipo: number;
  ancoins: number;
  xp: number;
  pos: number;
  vueltas: number;
  dadosExtra: number;
  dadoLibreFecha: string | null;
  fechaExtras: string | null;
  extrasHoy: number;
  examenesHoy: number;
  auditoria: number;
  auditoriaIntento: string | null;
  quiebras: number;
  pendiente: Pendiente | null;
  deudas: Deuda[];
  ultimaTirada: number | null;
  ruta: number[];
  ultimaCarta: UltimaCarta | null;
  stats?: EstadisticasEmpresa;
}

export interface EstadisticasEmpresa {
  tiradas: number;
  examenes: number;
  examenPct: number;
  satResp: number;
  satAciertos: number;
  reacciones: number;
  ultimaReaccion: number;
  rentasPagadas: number;
  rentasCobradas: number;
  ultimo: number | null;
}

export type LadoTablero = 'africa' | 'asia' | 'europa' | 'america';

export interface PremioEvento {
  texto: string;
  xp: number;
  ancoins: number;
}

export interface EventoProgramado {
  id: string;
  desde: string;
  hasta: string;
  tipo: 'renta' | 'bono';
  lado: LadoTablero;
  mult: number;
  titulo: string;
  premio: PremioEvento;
}

export interface EventoGlobal {
  id: string;
  tipo: 'renta' | 'bono';
  lado: LadoTablero;
  mult: number;
  semana: number;
  programado: boolean;
  titulo: string;
  desde: string | null;
  hasta: string | null;
  premio: PremioEvento | null;
}

export interface PremioEntregado {
  evento: string;
  titulo: string;
  ganador: string;
  nombre: string;
  ganancia: number;
  premio: PremioEvento;
  t: number;
}

export interface PaisEstado {
  owner: string | null;
  nivel: number;
  hipotecado: boolean;
  invertido: number;
}

export interface Alianza {
  id: string;
  a: string;
  b: string;
  pctGan: number;
  pctSan: number;
  estado: 'propuesta' | 'renegociando' | 'activa' | 'rota';
  turnoDe: string;
}

export interface Prestamo {
  id: string;
  tipo: 'banco' | 'alumna';
  acreedor: string | null;
  deudor: string;
  propone: string;
  monto: number;
  interes: number;
  plazoVueltas: number;
  cuota: number;
  restante: number;
  estado: 'propuesto' | 'activo' | 'pagado' | 'incumplido' | 'rechazado';
  esperandoAcreedora: boolean;
}

export interface Subasta {
  id: string;
  casilla: number;
  base: number;
  pujas: Record<string, number>;
  cierra: number;
  origen: 'embargo' | 'libre';
  deudor: string | null;
  prestamoId: string | null;
  estado: 'abierta' | 'cerrada';
  ganador: string | null;
  precio: number;
}

export interface DecisionAdmin {
  id: string;
  tipo: 'incumplimiento_banco';
  empresa: string;
  prestamoId: string;
  casilla: number;
  estado: 'pendiente' | 'resuelta';
  resolucion: 'banco' | 'subastar' | null;
}

export interface Evento {
  seq: number;
  tipo: string;
  empresa: string | null;
  publico: boolean;
  texto: Bilingue;
  t?: number;
}

export interface Ganador {
  puesto: number;
  empresa: string;
  nombre: string;
  neto: number;
  xp: number;
  equipo: number;
}

export interface Duracion {
  tipo: 'semana' | 'mes' | 'curso' | 'fechas';
  inicia: number | null;
  termina: number | null;
}

export interface ConfigPartida {
  nombre: string;
  curso: string;
  tema: string;
  modo: ModoEquipos;
  tamanoEquipo: number;
  maxParticipantes: number;
  duracion: Duracion;
  capitalInicial: number;
  maxExtraDiarios: number;
  maxExamenesConDado: number;
  examenPreguntas: number;
  subastaHoras: number;
  satTurnos: number;
  eventos: EventoProgramado[];
  eventosAuto: boolean;
}

export interface Historial {
  fecha: number;
  nombre: string;
  ganadores: Ganador[];
}

export interface EstadoJuego {
  v: 1;
  estado: 'espera' | 'en_juego' | 'terminada';
  config: ConfigPartida;
  empresas: Record<string, Empresa>;
  orden: string[];
  paises: Record<string, PaisEstado>;
  alianzas: Alianza[];
  prestamos: Prestamo[];
  subastas: Subasta[];
  decisiones: DecisionAdmin[];
  banco: { emitido: number; absorbido: number };
  pozo: number;
  seq: number;
  siguienteId: number;
  eventos: Evento[];
  inicia: number | null;
  termina: number | null;
  ganadores: Ganador[] | null;
  historial: Historial[];
  evento?: EventoGlobal | null;
  eventoBase?: { id: string; neto: Record<string, number> } | null;
  premiosEvento?: PremioEntregado[];
}

export interface Ctx {
  rng: Rng;
  hoy: string;
  ahora: number;
  cartas: Carta[];
  hayPreguntas: boolean;
}

export type Accion =
  | { tipo: 'unirse'; id: string; nombre: string; forma: Forma; color: string }
  | { tipo: 'tirar'; id: string }
  | { tipo: 'comprar'; id: string }
  | { tipo: 'omitir'; id: string }
  | { tipo: 'evolucionar'; id: string; casilla: number }
  | { tipo: 'hipotecar'; id: string; casilla: number }
  | { tipo: 'deshipotecar'; id: string; casilla: number }
  | { tipo: 'vender'; id: string; casilla: number }
  | { tipo: 'sat_multa'; id: string }
  | { tipo: 'prestamo_banco'; id: string; monto: number }
  | { tipo: 'pagar_prestamo'; id: string; prestamoId: string }
  | { tipo: 'pagar_deuda'; id: string }
  | { tipo: 'prestamo_proponer'; id: string; con: string; rol: 'prestar' | 'pedir'; monto: number; interes: number; plazoVueltas: number }
  | { tipo: 'prestamo_responder'; id: string; prestamoId: string; aceptar: boolean }
  | { tipo: 'perdonar_xp'; id: string }
  | { tipo: 'quiebra'; id: string }
  | { tipo: 'alianza_proponer'; id: string; con: string; pctGan: number; pctSan: number }
  | { tipo: 'alianza_responder'; id: string; alianzaId: string; accion: 'aceptar' | 'renegociar' | 'rechazar'; pctGan?: number; pctSan?: number }
  | { tipo: 'alianza_romper'; id: string; alianzaId: string }
  | { tipo: 'ayudar_aliado'; id: string; a: string; monto: number }
  | { tipo: 'pujar'; id: string; subastaId: string; monto: number }
  | { tipo: 'elegir_propiedad_deuda'; id: string; prestamoId: string; casilla: number }
  | { tipo: 'examen_resultado'; id: string; pct: number }
  | { tipo: 'sat_resultado'; id: string; aciertos: number; total: number }
  | { tipo: 'carta_pregunta_resultado'; id: string; correcta: boolean }
  | { tipo: 'fijar_pendiente'; id: string; pendiente: Pendiente | null }
  | { tipo: 'cofre_aplicar'; id: string; premio: 'xp' | 'ancoins'; valor: number }
  | { tipo: 'admin_iniciar' }
  | { tipo: 'admin_cerrar' }
  | { tipo: 'admin_reiniciar' }
  | { tipo: 'admin_decision'; decisionId: string; resolucion: 'banco' | 'subastar' }
  | { tipo: 'admin_cerrar_subasta'; subastaId: string }
  | { tipo: 'reaccion'; id: string; codigo: string; a?: string }
  | { tipo: 'admin_eventos'; eventos: unknown; auto: boolean }
  | { tipo: 'tick' };

export const ACCIONES_SERVIDOR: ReadonlyArray<Accion['tipo']> = [
  'unirse',
  'examen_resultado',
  'sat_resultado',
  'carta_pregunta_resultado',
  'fijar_pendiente',
  'cofre_aplicar',
  'admin_iniciar',
  'admin_cerrar',
  'admin_reiniciar',
  'admin_decision',
  'admin_cerrar_subasta',
  'tick'
];

export interface Resultado {
  ok: boolean;
  estado: EstadoJuego;
  error?: string;
  info?: Record<string, unknown>;
}
