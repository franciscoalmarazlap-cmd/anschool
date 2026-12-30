export type ModoLiga = 'puntos' | 'duelo' | 'jefe';
export type TipoRecompensa = 'cupon' | 'beca' | 'personalizada';

export const DIA_MS = 24 * 60 * 60 * 1000;
export const OFFSET_MEXICO_MIN = -360;
export const DIA_JEFE = 5;
export const BONO_JEFE = 2;

export interface ConfigLiga {
  inicioDia: number;
  duracionDias: number;
  offsetMin: number;
  bonoJefe: number;
}

export interface VentanaLiga {
  inicia: Date;
  termina: Date;
}

export function leerConfigLiga(raw: unknown): ConfigLiga {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const num = (v: unknown, def: number, min: number, max: number): number => {
    const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : def;
    return Math.min(max, Math.max(min, n));
  };
  return {
    inicioDia: num(o.inicio_dia, 1, 0, 6),
    duracionDias: num(o.duracion_dias, 7, 1, 31),
    offsetMin: num(o.offset_min, OFFSET_MEXICO_MIN, -720, 840),
    bonoJefe: num(o.bono_jefe, BONO_JEFE, 1, 10)
  };
}

export function configParaGuardar(c: ConfigLiga): Record<string, number> {
  return { inicio_dia: c.inicioDia, duracion_dias: c.duracionDias, offset_min: c.offsetMin, bono_jefe: c.bonoJefe };
}

export function diaLocal(ahora: Date, offsetMin: number = OFFSET_MEXICO_MIN): number {
  return new Date(ahora.getTime() + offsetMin * 60000).getUTCDay();
}

export function ventanaSemana(ahora: Date, cfg: Partial<ConfigLiga> = {}): VentanaLiga {
  const inicioDia = cfg.inicioDia ?? 1;
  const duracion = cfg.duracionDias ?? 7;
  const offset = cfg.offsetMin ?? OFFSET_MEXICO_MIN;
  const localMs = ahora.getTime() + offset * 60000;
  const inicioDelDia = Math.floor(localMs / DIA_MS) * DIA_MS;
  const dow = new Date(inicioDelDia).getUTCDay();
  const atras = (dow - inicioDia + 7) % 7;
  const inicioLocal = inicioDelDia - atras * DIA_MS;
  const inicia = new Date(inicioLocal - offset * 60000);
  const termina = new Date(inicia.getTime() + duracion * DIA_MS - 1);
  return { inicia, termina };
}

export interface ModoDelDia {
  modo: ModoLiga;
  esJefe: boolean;
  multiplicador: number;
  dia: number;
}

export function modoDelDia(ahora: Date, modoLiga: ModoLiga, cfg: Partial<ConfigLiga> = {}): ModoDelDia {
  const offset = cfg.offsetMin ?? OFFSET_MEXICO_MIN;
  const dia = diaLocal(ahora, offset);
  const esJefe = dia === DIA_JEFE;
  return {
    modo: esJefe ? 'jefe' : modoLiga,
    esJefe,
    multiplicador: esJefe ? cfg.bonoJefe ?? BONO_JEFE : 1,
    dia
  };
}

export function puntosConBono(base: number, ahora: Date, modoLiga: ModoLiga, cfg: Partial<ConfigLiga> = {}): number {
  if (!Number.isFinite(base) || base <= 0) return 0;
  return Math.round(base * modoDelDia(ahora, modoLiga, cfg).multiplicador);
}

export interface Cuenta {
  dias: number;
  horas: number;
  minutos: number;
  segundos: number;
  terminado: boolean;
}

export function cuentaRegresiva(ahora: Date, termina: Date): Cuenta {
  const restante = termina.getTime() - ahora.getTime();
  if (restante <= 0) return { dias: 0, horas: 0, minutos: 0, segundos: 0, terminado: true };
  const total = Math.floor(restante / 1000);
  return {
    dias: Math.floor(total / 86400),
    horas: Math.floor((total % 86400) / 3600),
    minutos: Math.floor((total % 3600) / 60),
    segundos: total % 60,
    terminado: false
  };
}

export interface EntradaRanking {
  user_id: string;
  puntos: number;
}

export type FilaRanking<T extends EntradaRanking> = T & { puesto: number };

export function rankear<T extends EntradaRanking>(entradas: T[]): Array<FilaRanking<T>> {
  const validas = entradas.filter((e) => Number.isFinite(e.puntos) && e.puntos > 0);
  const orden = validas.slice().sort((a, b) => b.puntos - a.puntos || (a.user_id < b.user_id ? -1 : a.user_id > b.user_id ? 1 : 0));
  const out: Array<FilaRanking<T>> = [];
  orden.forEach((e, i) => {
    const previa = out[i - 1];
    const puesto = previa && previa.puntos === e.puntos ? previa.puesto : i + 1;
    out.push({ ...e, puesto });
  });
  return out;
}

export interface RecompensaDefinida {
  id: string;
  puesto: number;
  puntaje_minimo: number | null;
  tipo: TipoRecompensa;
  descripcion: string;
  valor: string;
}

export interface PremioGenerado {
  user_id: string;
  puesto: number;
  plantilla_id: string;
  tipo: TipoRecompensa;
  descripcion: string;
  valor: string;
  codigo: string;
}

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function codigoPremio(rand: () => number, prefijo: string = 'TOR'): string {
  let s = '';
  for (let i = 0; i < 8; i++) s += ALFABETO[Math.min(ALFABETO.length - 1, Math.floor(rand() * ALFABETO.length))];
  return `${prefijo}-${s.slice(0, 4)}-${s.slice(4)}`;
}

export function coincidePremio(def: RecompensaDefinida, puesto: number, puntos: number): boolean {
  if (def.puesto > 0) return def.puesto === puesto;
  return def.puntaje_minimo !== null && Number.isFinite(def.puntaje_minimo) && puntos >= def.puntaje_minimo;
}

export function generarPremios<T extends EntradaRanking>(
  ranking: Array<FilaRanking<T>>,
  definidas: RecompensaDefinida[],
  rand: () => number
): PremioGenerado[] {
  const usados = new Set<string>();
  const out: PremioGenerado[] = [];
  for (const fila of ranking) {
    for (const def of definidas) {
      if (!coincidePremio(def, fila.puesto, fila.puntos)) continue;
      let codigo = codigoPremio(rand);
      while (usados.has(codigo)) codigo = codigoPremio(rand);
      usados.add(codigo);
      out.push({ user_id: fila.user_id, puesto: fila.puesto, plantilla_id: def.id, tipo: def.tipo, descripcion: def.descripcion, valor: def.valor, codigo });
    }
  }
  return out;
}

export function posicionDe<T extends EntradaRanking>(ranking: Array<FilaRanking<T>>, userId: string): FilaRanking<T> | null {
  return ranking.find((f) => f.user_id === userId) ?? null;
}
