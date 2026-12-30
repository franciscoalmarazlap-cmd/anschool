import { multEvento } from './eventos';
import type { EstadoJuego, Empresa } from './types';
import { COSTO_EVOLUCION, RENTA_PCT, TABLERO, ZONA_INFO } from './board';

export const ECON = {
  vueltaXp: 250,
  vueltaAncoins: 100,
  bonoBase: [50, 80, 120, 180],
  multaMin: 120,
  multaPct: 10,
  impuestoPct: 5,
  impuestoPorProp: 15,
  perderXp: 50,
  subastaDeudor: 15,
  bancoInteres: 10,
  bancoPlazo: 4,
  bancoMinimo: 50,
  bancoBase: 300,
  bancoMaxPrestamos: 2,
  hipoteca: 50,
  deshipoteca: 55,
  venta: 70,
  rescate: 100,
  maxAlianzasActivas: 3,
  maxPct: 50
};

export function propsDe(S: EstadoJuego, id: string): number[] {
  return Object.keys(S.paises)
    .filter((k) => S.paises[k].owner === id)
    .map(Number)
    .sort((a, b) => a - b);
}

export function monopolio(S: EstadoJuego, idx: number): boolean {
  const c = TABLERO[idx];
  const p = S.paises[String(idx)];
  if (!c || c.tipo !== 'pais' || !p || !p.owner) return false;
  return TABLERO.filter((x) => x.tipo === 'pais' && x.grupo === c.grupo).every((x) => S.paises[String(x.idx)].owner === p.owner);
}

export function renta(S: EstadoJuego, idx: number): number {
  const c = TABLERO[idx];
  const p = S.paises[String(idx)];
  if (!c || c.tipo !== 'pais' || !p || !p.owner || p.nivel < 1) return 0;
  const base = Math.round(c.valor * RENTA_PCT[p.nivel - 1]);
  const v = monopolio(S, idx) ? base * 2 : base;
  return Math.round(v * multEvento(S.evento, c, 'renta'));
}

export function costoEvolucion(idx: number, nivel: number): number {
  const c = TABLERO[idx];
  if (!c || c.tipo !== 'pais' || nivel < 1 || nivel > 3) return 0;
  return Math.round(c.valor * COSTO_EVOLUCION[nivel - 1]);
}

export function bonoVuelta(idx: number, nivel: number): number {
  const c = TABLERO[idx];
  if (!c || !c.zona || nivel < 1 || nivel > 4) return 0;
  if (nivel === 1) return ECON.bonoBase[0];
  return Math.round(ECON.bonoBase[nivel - 1] * ZONA_INFO[c.zona].multiplicador);
}

export function bonoTotalVuelta(S: EstadoJuego, id: string): number {
  let t = 0;
  for (const i of propsDe(S, id)) {
    const p = S.paises[String(i)];
    if (!p.hipotecado) t += Math.round(bonoVuelta(i, p.nivel) * multEvento(S.evento, TABLERO[i], 'bono'));
  }
  return t;
}

export function multaSat(ancoins: number): number {
  return Math.max(ECON.multaMin, Math.floor((ancoins * ECON.multaPct) / 100));
}

export function impuestoAnual(S: EstadoJuego, id: string): number {
  const e = S.empresas[id];
  const n2 = propsDe(S, id).filter((i) => S.paises[String(i)].nivel >= 2).length;
  return Math.floor((Math.max(0, e.ancoins) * ECON.impuestoPct) / 100) + ECON.impuestoPorProp * n2;
}

export function totalConInteres(monto: number, interes: number): number {
  return Math.ceil((monto * (100 + interes)) / 100);
}

export function valorPropiedad(S: EstadoJuego, idx: number): number {
  const p = S.paises[String(idx)];
  return p ? p.invertido : 0;
}

export function limiteBanco(S: EstadoJuego, id: string): number {
  const inv = propsDe(S, id)
    .filter((i) => !S.paises[String(i)].hipotecado)
    .reduce((a, i) => a + S.paises[String(i)].invertido, 0);
  return ECON.bancoBase + Math.floor(inv * 0.5);
}

export function deudaPrestamos(S: EstadoJuego, id: string): number {
  return S.prestamos
    .filter((p) => (p.estado === 'activo' || p.estado === 'incumplido') && p.deudor === id)
    .reduce((a, p) => a + p.restante, 0);
}

export function valorNeto(S: EstadoJuego, id: string): number {
  const e = S.empresas[id];
  if (!e) return 0;
  let v = e.ancoins;
  for (const i of propsDe(S, id)) {
    const p = S.paises[String(i)];
    v += p.hipotecado ? p.invertido - Math.floor((p.invertido * ECON.hipoteca) / 100) : p.invertido;
  }
  v -= e.deudas.reduce((a, d) => a + d.monto, 0);
  v -= deudaPrestamos(S, id);
  v += S.prestamos
    .filter((p) => (p.estado === 'activo' || p.estado === 'incumplido') && p.acreedor === id)
    .reduce((a, p) => a + p.restante, 0);
  return v;
}

export function totalAncoins(S: EstadoJuego): number {
  return Object.values(S.empresas).reduce((a, e) => a + e.ancoins, 0);
}

export function ancoinsEsperados(S: EstadoJuego): number {
  return Object.keys(S.empresas).length * S.config.capitalInicial + S.banco.emitido - S.banco.absorbido;
}

export function dadosDisponibles(e: Empresa, hoy: string): number {
  return (e.dadoLibreFecha !== hoy ? 1 : 0) + e.dadosExtra;
}

export function nivelNombreCorto(n: number): string {
  return `N${n}`;
}
