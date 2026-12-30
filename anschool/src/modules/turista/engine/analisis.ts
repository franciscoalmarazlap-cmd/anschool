import { N_CASILLAS, paisesDeGrupo, RENTA_PCT, TABLERO } from './board';
import { bonoVuelta, costoEvolucion, monopolio, renta } from './economia';
import type { EstadoJuego } from './types';

export interface NivelFila {
  nivel: number;
  renta: number;
  rentaGrupo: number;
  bono: number;
  costoLlegar: number;
}

export interface Mejora {
  nivel: number;
  costo: number;
  rentaNueva: number;
  bonoNuevo: number;
  alcanza: boolean;
}

export interface Analisis {
  esPais: boolean;
  relacion: 'libre' | 'mia' | 'rival' | 'otra';
  distancia: number;
  alcance: boolean;
  probabilidad: number;
  precio: number;
  rentaActual: number;
  rentaGrupo: number;
  paga: number;
  quedaria: number;
  sinFondos: boolean;
  gana: number;
  niveles: NivelFila[];
  bonoActual: number;
  vueltasRecuperar: number | null;
  completariaGrupo: boolean;
  miosEnGrupo: number;
  totalGrupo: number;
  mejora: Mejora | null;
  hipotecado: boolean;
}

export function distanciaA(desde: number, hasta: number): number {
  return (((hasta - desde) % N_CASILLAS) + N_CASILLAS) % N_CASILLAS;
}

export function analizarCasilla(S: EstadoJuego, idx: number, yo: string): Analisis | null {
  const c = TABLERO[idx];
  if (!c) return null;
  const e = S.empresas[yo];
  const distancia = e ? distanciaA(e.pos, idx) : 0;
  const alcance = !!e && e.auditoria === 0 && distancia >= 1 && distancia <= 6;
  const base: Analisis = {
    esPais: false,
    relacion: 'otra',
    distancia,
    alcance,
    probabilidad: alcance ? 1 / 6 : 0,
    precio: 0,
    rentaActual: 0,
    rentaGrupo: 0,
    paga: 0,
    quedaria: e ? e.ancoins : 0,
    sinFondos: false,
    gana: 0,
    niveles: [],
    bonoActual: 0,
    vueltasRecuperar: null,
    completariaGrupo: false,
    miosEnGrupo: 0,
    totalGrupo: 0,
    mejora: null,
    hipotecado: false
  };
  if (c.tipo !== 'pais') return base;
  const p = S.paises[String(idx)];
  const grupo = paisesDeGrupo(c.grupo ?? '');
  const miosEnGrupo = e ? grupo.filter((x) => S.paises[String(x.idx)].owner === yo).length : 0;
  const niveles: NivelFila[] = [1, 2, 3, 4].map((n) => {
    const r = Math.round(c.valor * RENTA_PCT[n - 1]);
    return { nivel: n, renta: r, rentaGrupo: r * 2, bono: bonoVuelta(idx, n), costoLlegar: n === 1 ? c.valor : costoEvolucion(idx, n - 1) };
  });
  const relacion: Analisis['relacion'] = !p.owner ? 'libre' : p.owner === yo ? 'mia' : 'rival';
  const rentaActual = p.owner ? renta(S, idx) : 0;
  const hip = p.hipotecado;
  const cobra = relacion === 'rival' && !hip ? rentaActual : 0;
  const bonoActual = p.owner && !hip ? bonoVuelta(idx, p.nivel) : 0;
  const bonoRef = bonoActual || bonoVuelta(idx, 1);
  let mejora: Mejora | null = null;
  if (relacion === 'mia' && p.nivel >= 1 && p.nivel < 4) {
    const costo = costoEvolucion(idx, p.nivel);
    const f = monopolio(S, idx) ? 2 : 1;
    mejora = {
      nivel: p.nivel + 1,
      costo,
      rentaNueva: Math.round(c.valor * RENTA_PCT[p.nivel]) * f,
      bonoNuevo: bonoVuelta(idx, p.nivel + 1),
      alcanza: !!e && e.ancoins >= costo
    };
  }
  return {
    ...base,
    esPais: true,
    relacion,
    precio: c.valor,
    rentaActual,
    rentaGrupo: p.owner ? Math.round(c.valor * RENTA_PCT[Math.max(0, p.nivel - 1)]) * 2 : 0,
    paga: cobra,
    quedaria: e ? e.ancoins - cobra : 0,
    sinFondos: !!e && cobra > e.ancoins,
    gana: relacion === 'mia' && !hip ? rentaActual : 0,
    niveles,
    bonoActual,
    vueltasRecuperar: bonoRef > 0 ? Math.ceil((p.owner ? p.invertido : c.valor) / bonoRef) : null,
    completariaGrupo: relacion === 'libre' && miosEnGrupo === grupo.length - 1,
    miosEnGrupo,
    totalGrupo: grupo.length,
    mejora,
    hipotecado: hip
  };
}
