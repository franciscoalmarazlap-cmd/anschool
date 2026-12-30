import { calificacionDesdePuntaje, estadoTrasPuntaje, limitar, redondear2, TOPE_PUNTAJE, type EstadoEntrega } from '@/lib/practicas';

export const INCREMENTO_MAXIMO = 25;

export interface EstadoPuntaje {
  puntaje: number;
  calificacion: number;
  estado: EstadoEntrega;
  aprobada: boolean;
  cambio: boolean;
}

export function aplicarPuntaje(input: {
  enviado: number;
  puntajePrevio: number;
  calificacionPrevia: number | null;
  minima: number;
  estadoActual: EstadoEntrega | null;
}): EstadoPuntaje {
  const previo = limitar(input.puntajePrevio, 0, TOPE_PUNTAJE);
  const enviado = Number.isFinite(input.enviado) ? input.enviado : 0;
  const tope = Math.min(TOPE_PUNTAJE, previo + INCREMENTO_MAXIMO);
  const puntaje = redondear2(Math.max(previo, limitar(enviado, 0, tope)));
  const calculada = calificacionDesdePuntaje(puntaje);
  const calificacion = input.estadoActual === 'aprobado' ? Math.max(calculada, input.calificacionPrevia ?? 0) : calculada;
  const estado = estadoTrasPuntaje(calificacion, input.minima, input.estadoActual);
  return { puntaje, calificacion, estado, aprobada: estado === 'aprobado', cambio: puntaje !== previo };
}
