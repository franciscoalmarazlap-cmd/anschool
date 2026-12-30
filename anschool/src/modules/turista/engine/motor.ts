import type { Accion, Alianza, Ctx, Empresa, EstadisticasEmpresa, EstadoJuego, Forma, Prestamo, Resultado, Subasta } from './types';
import { N_CASILLAS, SAT_CASILLA, TABLERO } from './board';
import { calcularTermino, normalizarEventos, paisesVacios } from './config';
import { calcularGanadores } from './lideres';
import { elegirCarta } from './cartas';
import { cofreValido } from './racha';
import { COOLDOWN_REACCION_MS, eventoActivo, REACCIONES } from './eventos';
import { ECON, valorNeto, totalConInteres, bonoTotalVuelta, costoEvolucion, dadosDisponibles, impuestoAnual, limiteBanco, multaSat, propsDe, renta } from './economia';

type S = EstadoJuego;
type E = Empresa;

let reloj = 0;

function statsVacias(): EstadisticasEmpresa {
  return { tiradas: 0, examenes: 0, examenPct: 0, satResp: 0, satAciertos: 0, reacciones: 0, ultimaReaccion: 0, rentasPagadas: 0, rentasCobradas: 0, ultimo: null };
}

function st(e: Empresa): EstadisticasEmpresa {
  if (!e.stats) e.stats = statsVacias();
  return e.stats;
}

const FORMAS: Forma[] = ['rectangular', 'cuadrada', 'torre'];
const COLOR = /^#[0-9a-fA-F]{6}$/;

function clonar<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

class Falla extends Error {}

function no(msg: string): never {
  throw new Falla(msg);
}

function ev(s: S, tipo: string, empresa: string | null, publico: boolean, es: string, en: string): void {
  s.seq += 1;
  s.eventos.push({ seq: s.seq, tipo, empresa, publico, texto: { es, en }, t: reloj });
  if (s.eventos.length > 80) s.eventos.splice(0, s.eventos.length - 80);
}

function nom(s: S, id: string | null): string {
  return id && s.empresas[id] ? s.empresas[id].nombre : 'Banco';
}

function emp(s: S, id: string): E {
  const e = s.empresas[id];
  if (!e) no('Empresa no encontrada');
  return e;
}

function entero(n: unknown, min: number, max: number, msg: string): number {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < min || n > max) no(msg);
  return n;
}

function dar(s: S, e: E, n: number): void {
  if (n <= 0) return;
  e.ancoins += n;
  s.banco.emitido += n;
}

function tomar(s: S, e: E, n: number): void {
  if (n <= 0) return;
  e.ancoins -= n;
  s.banco.absorbido += n;
}

function trans(a: E, b: E, n: number): void {
  if (n <= 0) return;
  a.ancoins -= n;
  b.ancoins += n;
}

function aliadosDe(s: S, id: string): Array<{ al: Alianza; otro: E }> {
  return s.alianzas
    .filter((a) => a.estado === 'activa' && (a.a === id || a.b === id))
    .map((al) => ({ al, otro: s.empresas[al.a === id ? al.b : al.a] }))
    .filter((x) => !!x.otro);
}

function compartir(s: S, e: E, n: number): void {
  let resto = n;
  for (const { al, otro } of aliadosDe(s, e.id)) {
    const parte = Math.min(resto, Math.floor((n * al.pctGan) / 100), Math.max(0, e.ancoins));
    if (parte > 0) {
      trans(e, otro, parte);
      resto -= parte;
    }
  }
}

function cobertura(s: S, e: E, monto: number): number {
  let total = 0;
  for (const { al, otro } of aliadosDe(s, e.id)) {
    const parte = Math.min(monto - total, Math.floor((monto * al.pctSan) / 100), Math.max(0, otro.ancoins));
    if (parte > 0) {
      tomar(s, otro, parte);
      total += parte;
    }
  }
  return total;
}

function ganar(s: S, e: E, n: number): void {
  if (n <= 0) return;
  dar(s, e, n);
  compartir(s, e, n);
}

function pagar(s: S, de: E, a: string | null, n: number): number {
  const pago = Math.min(Math.max(0, de.ancoins), n);
  if (pago <= 0) return 0;
  if (a) {
    trans(de, s.empresas[a], pago);
    compartir(s, s.empresas[a], pago);
  } else tomar(s, de, pago);
  return pago;
}

function cobrar(s: S, de: E, a: string | null, monto: number, motivo: string, sancion: boolean): void {
  if (monto <= 0) return;
  let debido = monto;
  if (sancion && a === null) debido -= cobertura(s, de, monto);
  const pagado = pagar(s, de, a, debido);
  const resto = debido - pagado;
  if (resto > 0) de.deudas.push({ monto: resto, acreedor: a, motivo });
}

function liquidar(s: S): void {
  for (const e of Object.values(s.empresas)) {
    while (e.deudas.length && e.ancoins > 0) {
      const d = e.deudas[0];
      const p = pagar(s, e, d.acreedor, d.monto);
      d.monto -= p;
      if (d.monto <= 0) e.deudas.shift();
      else break;
    }
  }
}

function subastaAbierta(s: S, casilla: number): Subasta | undefined {
  return s.subastas.find((x) => x.estado === 'abierta' && x.casilla === casilla);
}

function nuevoId(s: S, pre: string): string {
  const id = `${pre}${s.siguienteId}`;
  s.siguienteId += 1;
  return id;
}

function pickEmbargo(s: S, id: string, restante: number): number {
  const l = propsDe(s, id)
    .filter((i) => !subastaAbierta(s, i))
    .map((i) => ({ i, v: s.paises[String(i)].invertido }));
  if (!l.length) return -1;
  const suf = l.filter((x) => x.v >= restante).sort((a, b) => a.v - b.v);
  if (suf.length) return suf[0].i;
  return l.sort((a, b) => b.v - a.v)[0].i;
}

function incumplir(s: S, p: Prestamo): void {
  p.estado = 'incumplido';
  const d = s.empresas[p.deudor];
  if (p.tipo === 'banco') {
    s.decisiones.push({
      id: nuevoId(s, 'd'),
      tipo: 'incumplimiento_banco',
      empresa: p.deudor,
      prestamoId: p.id,
      casilla: pickEmbargo(s, p.deudor, p.restante),
      estado: 'pendiente',
      resolucion: null
    });
    ev(s, 'incumplimiento', p.deudor, true, `${d.nombre} incumplió un préstamo bancario`, `${d.nombre} defaulted on a bank loan`);
  } else {
    p.esperandoAcreedora = true;
    ev(s, 'incumplimiento', p.deudor, true, `${d.nombre} incumplió un préstamo con ${nom(s, p.acreedor)}`, `${d.nombre} defaulted on a loan with ${nom(s, p.acreedor)}`);
  }
}

function cuotas(s: S, e: E): void {
  for (const p of s.prestamos) {
    if (p.deudor !== e.id || p.estado !== 'activo') continue;
    const c = Math.min(p.cuota, p.restante);
    if (e.ancoins >= c) {
      if (p.tipo === 'banco') tomar(s, e, c);
      else trans(e, s.empresas[p.acreedor as string], c);
      p.restante -= c;
      if (p.restante <= 0) {
        p.restante = 0;
        p.estado = 'pagado';
      }
    } else incumplir(s, p);
  }
}

function vuelta(s: S, e: E): void {
  e.vueltas += 1;
  e.xp += ECON.vueltaXp;
  const bono = bonoTotalVuelta(s, e.id);
  ganar(s, e, ECON.vueltaAncoins + bono);
  ev(s, 'vuelta', e.id, false, `Vuelta completa: +${ECON.vueltaXp} XP, +${ECON.vueltaAncoins + bono} AnCoins`, `Lap complete: +${ECON.vueltaXp} XP, +${ECON.vueltaAncoins + bono} AnCoins`);
  cuotas(s, e);
}

function mover(s: S, e: E, pasos: number, ctx: Ctx, prof: number): void {
  for (let i = 0; i < pasos; i++) {
    e.pos = (e.pos + 1) % N_CASILLAS;
    e.ruta.push(e.pos);
    if (e.pos === 0) vuelta(s, e);
  }
  aterrizar(s, e, ctx, prof);
}

function carta(s: S, e: E, tipo: 'mensaje' | 'correo', ctx: Ctx, prof: number): void {
  const c = elegirCarta(ctx.cartas, tipo, ctx.rng);
  if (!c) return;
  ev(s, 'carta', e.id, false, `${tipo === 'mensaje' ? 'Mensaje' : 'Correo'}: ${c.titulo}`, `${tipo === 'mensaje' ? 'Message' : 'Email'}: ${c.titulo}`);
  e.ultimaCarta = { tipo, categoria: c.categoria, titulo: c.titulo, texto: c.texto, efecto: c.efecto, seq: s.seq };
  const f = c.efecto;
  if (f.tipo === 'ancoins') {
    if (f.valor > 0) ganar(s, e, f.valor);
    else cobrar(s, e, null, -f.valor, 'carta', true);
  } else if (f.tipo === 'xp') e.xp = Math.max(0, e.xp + f.valor);
  else if (f.tipo === 'ir_sat') {
    e.pos = SAT_CASILLA;
    e.ruta.push(SAT_CASILLA);
    e.auditoria = s.config.satTurnos;
  } else if (f.tipo === 'avanzar') mover(s, e, f.valor, ctx, prof + 1);
  else if (f.tipo === 'pregunta' && ctx.hayPreguntas) e.pendiente = { tipo: 'pregunta_carta', id: '', valor: f.valor };
}

function aterrizar(s: S, e: E, ctx: Ctx, prof: number): void {
  const c = TABLERO[e.pos];
  if (c.tipo === 'pais') {
    const p = s.paises[String(c.idx)];
    if (!p.owner) {
      if (!subastaAbierta(s, c.idx)) e.pendiente = { tipo: 'comprar', casilla: c.idx };
    } else if (p.owner !== e.id && !p.hipotecado) {
      const r = renta(s, c.idx);
      ev(s, 'renta', e.id, false, `Renta de ${r} AnCoins a ${nom(s, p.owner)} por ${c.nombre.es}`, `Rent of ${r} AnCoins to ${nom(s, p.owner)} for ${c.nombre.en}`);
      cobrar(s, e, p.owner, r, 'renta', false);
      st(e).rentasPagadas += r;
      st(s.empresas[p.owner]).rentasCobradas += r;
    }
  } else if (c.tipo === 'sat') {
    e.auditoria = s.config.satTurnos;
    ev(s, 'sat', e.id, false, 'Auditoría del SAT', 'SAT audit');
  } else if (c.tipo === 'impuesto') {
    const m = impuestoAnual(s, e.id);
    ev(s, 'impuesto', e.id, false, `Declaración anual: ${m} AnCoins`, `Annual tax return: ${m} AnCoins`);
    cobrar(s, e, null, m, 'impuesto', true);
  } else if (c.tipo === 'mensaje' || c.tipo === 'correo' || c.tipo === 'mercado') {
    if (prof < 2) carta(s, e, c.tipo === 'mercado' ? 'correo' : c.tipo, ctx, prof);
  }
}

function resetPais(s: S, idx: number): void {
  s.paises[String(idx)] = { owner: null, nivel: 0, hipotecado: false, invertido: 0 };
}

function embargoBanco(s: S, casilla: number, pr: Prestamo): void {
  const d = s.empresas[pr.deudor];
  const p = casilla >= 0 ? s.paises[String(casilla)] : null;
  if (p && p.owner === pr.deudor) {
    const v = p.invertido;
    const aplicado = Math.min(v, pr.restante);
    pr.restante -= aplicado;
    if (v > aplicado) dar(s, d, v - aplicado);
    resetPais(s, casilla);
    ev(s, 'embargo', pr.deudor, true, `El banco se quedó con ${TABLERO[casilla].nombre.es} de ${d.nombre}`, `The bank kept ${TABLERO[casilla].nombre.en} from ${d.nombre}`);
  } else pr.restante = 0;
  if (pr.restante <= 0) {
    pr.restante = 0;
    pr.estado = 'pagado';
  } else {
    pr.estado = 'activo';
    pr.cuota = Math.min(pr.cuota, pr.restante);
  }
}

function abrirSubasta(s: S, ctx: Ctx, casilla: number, base: number, origen: Subasta['origen'], deudor: string | null, prestamoId: string | null): Subasta {
  const sub: Subasta = {
    id: nuevoId(s, 's'),
    casilla,
    base,
    pujas: {},
    cierra: ctx.ahora + s.config.subastaHoras * 3600000,
    origen,
    deudor,
    prestamoId,
    estado: 'abierta',
    ganador: null,
    precio: 0
  };
  s.subastas.push(sub);
  ev(s, 'subasta', deudor, true, `Subasta abierta: ${TABLERO[casilla].nombre.es} (base ${base})`, `Auction open: ${TABLERO[casilla].nombre.en} (base ${base})`);
  return sub;
}

function cerrarSubasta(s: S, sub: Subasta): void {
  if (sub.estado !== 'abierta') return;
  sub.estado = 'cerrada';
  const orden = Object.entries(sub.pujas).sort((a, b) => b[1] - a[1]);
  const gan = orden.find(([id, m]) => s.empresas[id] && s.empresas[id].ancoins >= m);
  const pr = sub.prestamoId ? s.prestamos.find((x) => x.id === sub.prestamoId) : undefined;
  const p = s.paises[String(sub.casilla)];
  if (!gan) {
    if (sub.origen === 'embargo' && pr) embargoBanco(s, sub.casilla, pr);
    ev(s, 'subasta_fin', null, true, `Subasta sin ganador: ${TABLERO[sub.casilla].nombre.es}`, `Auction with no winner: ${TABLERO[sub.casilla].nombre.en}`);
    return;
  }
  const [gid, monto] = gan;
  const w = s.empresas[gid];
  tomar(s, w, monto);
  sub.ganador = gid;
  sub.precio = monto;
  if (sub.origen === 'embargo' && pr) {
    const d = s.empresas[pr.deudor];
    const ph = Math.floor((monto * ECON.subastaDeudor) / 100);
    dar(s, d, ph);
    const resto = monto - ph;
    const aplicado = Math.min(resto, pr.restante);
    pr.restante -= aplicado;
    dar(s, d, resto - aplicado);
    if (pr.restante <= 0) {
      pr.restante = 0;
      pr.estado = 'pagado';
    } else {
      pr.estado = 'activo';
      pr.cuota = Math.min(pr.cuota, pr.restante);
    }
    p.owner = gid;
    p.invertido = monto;
    p.hipotecado = false;
  } else {
    p.owner = gid;
    p.nivel = Math.max(1, p.nivel);
    p.invertido = monto;
    p.hipotecado = false;
  }
  ev(s, 'subasta_fin', gid, true, `${w.nombre} ganó la subasta de ${TABLERO[sub.casilla].nombre.es} por ${monto}`, `${w.nombre} won the auction for ${TABLERO[sub.casilla].nombre.en} at ${monto}`);
}

function entregarPremio(s: S): void {
  const actual = s.evento;
  const base = s.eventoBase;
  if (!actual || !actual.premio || !base || base.id !== actual.id) return;
  let mejor: { e: E; g: number } | null = null;
  for (const e of Object.values(s.empresas)) {
    if (base.neto[e.id] === undefined) continue;
    const g = valorNeto(s, e.id) - base.neto[e.id];
    if (g <= 0) continue;
    if (!mejor || g > mejor.g || (g === mejor.g && e.xp > mejor.e.xp)) mejor = { e, g };
  }
  s.eventoBase = null;
  if (!mejor) {
    ev(s, 'premio_evento', null, true, `Evento "${actual.titulo || 'semanal'}" terminó sin ganadora`, `Event "${actual.titulo || 'weekly'}" ended with no winner`);
    return;
  }
  const p = actual.premio;
  mejor.e.xp += p.xp;
  dar(s, mejor.e, p.ancoins);
  const extra = p.texto ? ` + ${p.texto}` : '';
  ev(s, 'premio_evento', mejor.e.id, true, `🏆 ${mejor.e.nombre} ganó el evento "${actual.titulo || 'semanal'}": +${p.xp} XP, +${p.ancoins} AnCoins${extra}`, `🏆 ${mejor.e.nombre} won the event "${actual.titulo || 'weekly'}": +${p.xp} XP, +${p.ancoins} AnCoins${extra}`);
  const lista = s.premiosEvento ?? [];
  lista.push({ evento: actual.id, titulo: actual.titulo, ganador: mejor.e.id, nombre: mejor.e.nombre, ganancia: mejor.g, premio: p, t: reloj });
  s.premiosEvento = lista.slice(-20);
}

function transicionEvento(s: S, hoy: string): void {
  const nuevo = s.estado === 'en_juego' ? eventoActivo(s.config, hoy) : null;
  const idNuevo = nuevo ? nuevo.id : null;
  const idActual = s.evento ? s.evento.id : null;
  if (idNuevo === idActual) {
    if (nuevo) s.evento = nuevo;
    return;
  }
  entregarPremio(s);
  s.evento = nuevo;
  s.eventoBase = nuevo ? { id: nuevo.id, neto: Object.fromEntries(Object.values(s.empresas).map((e) => [e.id, valorNeto(s, e.id)])) } : null;
}

function finalizar(s: S): void {
  entregarPremio(s);
  for (const sub of s.subastas) cerrarSubasta(s, sub);
  s.estado = 'terminada';
  s.ganadores = calcularGanadores(s);
  const g = s.ganadores[0];
  if (g) ev(s, 'fin', g.empresa, true, `Partida terminada. Ganadora: ${g.nombre}`, `Game over. Winner: ${g.nombre}`);
}

function nuevaEmpresa(s: S, id: string, nombre: string, forma: Forma, color: string, equipo: number): E {
  return {
    id,
    nombre,
    forma,
    color,
    equipo,
    ancoins: s.config.capitalInicial,
    xp: 0,
    pos: 0,
    vueltas: 0,
    dadosExtra: 0,
    dadoLibreFecha: null,
    fechaExtras: null,
    extrasHoy: 0,
    examenesHoy: 0,
    auditoria: 0,
    auditoriaIntento: null,
    quiebras: 0,
    pendiente: null,
    deudas: [],
    ultimaTirada: null,
    ruta: [],
    ultimaCarta: null,
    stats: statsVacias()
  };
}

function equipoNuevo(s: S): number {
  const n = Object.keys(s.empresas).length;
  if (s.config.modo === 'individual') return n;
  const size = s.config.tamanoEquipo;
  const cuentas = new Map<number, number>();
  for (const e of Object.values(s.empresas)) cuentas.set(e.equipo, (cuentas.get(e.equipo) ?? 0) + 1);
  for (let t = 0; ; t++) if ((cuentas.get(t) ?? 0) < size) return t;
}

function quiebra(s: S, e: E): void {
  for (const i of propsDe(s, e.id)) resetPais(s, i);
  for (const p of s.prestamos) {
    if (p.deudor === e.id && (p.estado === 'activo' || p.estado === 'incumplido')) {
      p.restante = 0;
      p.estado = 'pagado';
    }
    if (p.estado === 'propuesto' && (p.deudor === e.id || p.acreedor === e.id)) p.estado = 'rechazado';
  }
  for (const d of s.decisiones) if (d.empresa === e.id && d.estado === 'pendiente') {
    d.estado = 'resuelta';
    d.resolucion = 'banco';
  }
  for (const sub of s.subastas) if (sub.estado === 'abierta' && sub.deudor === e.id) {
    sub.estado = 'cerrada';
  }
  for (const a of s.alianzas) if (a.estado !== 'rota' && (a.a === e.id || a.b === e.id)) a.estado = 'rota';
  for (const sub of s.subastas) delete sub.pujas[e.id];
  e.xp = Math.max(0, e.xp - ECON.perderXp);
  e.deudas = [];
  e.auditoria = 0;
  e.pendiente = null;
  e.pos = 0;
  e.ruta = [];
  e.quiebras += 1;
  dar(s, e, ECON.rescate);
  ev(s, 'quiebra', e.id, true, `${e.nombre} se declaró en quiebra y reinició`, `${e.nombre} went bankrupt and restarted`);
}

function reiniciar(s: S, ctx: Ctx): void {
  if (s.estado === 'en_juego') finalizar(s);
  const g = s.ganadores ?? calcularGanadores(s);
  s.historial.push({ fecha: ctx.ahora, nombre: s.config.nombre, ganadores: g });
  const viejas = Object.values(s.empresas);
  s.empresas = {};
  for (const v of viejas) s.empresas[v.id] = nuevaEmpresa(s, v.id, v.nombre, v.forma, v.color, v.equipo);
  s.paises = paisesVacios();
  s.alianzas = [];
  s.prestamos = [];
  s.subastas = [];
  s.decisiones = [];
  s.banco = { emitido: 0, absorbido: 0 };
  s.pozo = 0;
  s.eventos = [];
  s.estado = 'espera';
  s.inicia = null;
  s.termina = null;
  s.ganadores = null;
}

function validarPct(n: unknown): number {
  return entero(n, 0, ECON.maxPct, `El porcentaje debe estar entre 0 y ${ECON.maxPct}`);
}

function sinSubasta(s: S, c: number): void {
  if (subastaAbierta(s, c)) no('La propiedad está en subasta');
}

function propia(s: S, e: E, casilla: unknown): number {
  const c = entero(casilla, 0, N_CASILLAS - 1, 'Casilla inválida');
  const p = s.paises[String(c)];
  if (!p || p.owner !== e.id) no('Esa propiedad no es tuya');
  sinSubasta(s, c);
  return c;
}

function ejecutar(s: S, a: Accion, ctx: Ctx, info: Record<string, unknown>): void {
  if (a.tipo === 'admin_iniciar') {
    if (s.estado !== 'espera') no('La partida ya inició');
    if (!Object.keys(s.empresas).length) no('Aún no hay participantes');
    const t = calcularTermino(s.config.duracion, ctx.ahora);
    s.estado = 'en_juego';
    s.inicia = t.inicia;
    s.termina = t.termina;
    ev(s, 'inicio', null, true, 'La partida comenzó', 'The game started');
    return;
  }
  if (a.tipo === 'admin_cerrar') {
    if (s.estado === 'terminada') no('La partida ya terminó');
    if (s.estado === 'espera') s.estado = 'en_juego';
    finalizar(s);
    return;
  }
  if (a.tipo === 'admin_reiniciar') {
    reiniciar(s, ctx);
    return;
  }
  if (a.tipo === 'unirse') {
    if (s.estado === 'terminada') no('La partida terminó');
    if (s.empresas[a.id]) no('Ya participas');
    if (Object.keys(s.empresas).length >= s.config.maxParticipantes) no('La partida está llena');
    const nombre = typeof a.nombre === 'string' ? a.nombre.trim().slice(0, 30) : '';
    if (!nombre) no('Escribe el nombre de tu empresa');
    if (!FORMAS.includes(a.forma)) no('Forma inválida');
    if (!COLOR.test(a.color)) no('Color inválido');
    if (Object.values(s.empresas).some((x) => x.nombre.toLowerCase() === nombre.toLowerCase())) no('Ese nombre ya existe');
    s.empresas[a.id] = nuevaEmpresa(s, a.id, nombre, a.forma, a.color, equipoNuevo(s));
    s.orden.push(a.id);
    ev(s, 'unirse', a.id, true, `${nombre} entró al tablero`, `${nombre} joined the board`);
    return;
  }
  if (a.tipo === 'admin_eventos') {
    s.config.eventos = normalizarEventos(a.eventos);
    s.config.eventosAuto = a.auto !== false;
    transicionEvento(s, ctx.hoy);
    return;
  }
  if (a.tipo === 'tick') {
    if (s.estado === 'en_juego') {
      for (const sub of s.subastas) if (sub.estado === 'abierta' && sub.cierra <= ctx.ahora) cerrarSubasta(s, sub);
      if (s.termina !== null && ctx.ahora >= s.termina) finalizar(s);
    }
    return;
  }
  if (a.tipo === 'admin_cerrar_subasta') {
    const sub = s.subastas.find((x) => x.id === a.subastaId);
    if (!sub || sub.estado !== 'abierta') no('Subasta no disponible');
    cerrarSubasta(s, sub);
    return;
  }
  if (a.tipo === 'admin_decision') {
    const d = s.decisiones.find((x) => x.id === a.decisionId);
    if (!d || d.estado !== 'pendiente') no('Decisión no disponible');
    const pr = s.prestamos.find((x) => x.id === d.prestamoId);
    if (!pr || pr.estado !== 'incumplido') no('El préstamo ya no está en incumplimiento');
    const casilla = pickEmbargo(s, d.empresa, pr.restante);
    if (a.resolucion === 'subastar' && casilla >= 0) {
      abrirSubasta(s, ctx, casilla, Math.max(10, Math.floor(s.paises[String(casilla)].invertido * 0.5)), 'embargo', d.empresa, pr.id);
    } else embargoBanco(s, casilla, pr);
    d.estado = 'resuelta';
    d.resolucion = a.resolucion;
    return;
  }

  if (s.estado !== 'en_juego') no(s.estado === 'espera' ? 'La partida aún no inicia' : 'La partida terminó');
  if (s.inicia !== null && ctx.ahora < s.inicia) no('La partida aún no inicia');
  const e = emp(s, a.id);
  st(e).ultimo = ctx.ahora;

  switch (a.tipo) {
    case 'tirar': {
      if (e.pendiente && e.pendiente.tipo !== 'comprar') no('Resuelve primero lo pendiente');
      if (e.deudas.length) no('Tienes una deuda por resolver');
      if (e.pendiente) e.pendiente = null;
      if (dadosDisponibles(e, ctx.hoy) <= 0) no('No tienes dados disponibles');
      if (e.dadoLibreFecha !== ctx.hoy) e.dadoLibreFecha = ctx.hoy;
      else e.dadosExtra -= 1;
      st(e).tiradas += 1;
      const dado = 1 + Math.min(5, Math.floor(ctx.rng() * 6));
      const desde = e.pos;
      e.ultimaTirada = dado;
      e.ruta = [];
      info.dado = dado;
      info.desde = desde;
      if (e.auditoria > 0) {
        e.auditoria -= 1;
        ev(s, 'auditoria', e.id, false, `Esperas en el SAT (${e.auditoria} restantes)`, `Waiting at the SAT (${e.auditoria} left)`);
        info.hasta = e.pos;
        return;
      }
      const v0 = e.vueltas;
      mover(s, e, dado, ctx, 0);
      info.hasta = e.pos;
      info.vuelta = e.vueltas > v0;
      return;
    }
    case 'comprar': {
      if (!e.pendiente || e.pendiente.tipo !== 'comprar') no('No hay nada que comprar');
      const c = TABLERO[e.pendiente.casilla];
      const p = s.paises[String(c.idx)];
      if (p.owner) no('Ya tiene dueño');
      sinSubasta(s, c.idx);
      if (e.ancoins < c.valor) no('No te alcanzan los AnCoins');
      tomar(s, e, c.valor);
      p.owner = e.id;
      p.nivel = 1;
      p.invertido = c.valor;
      p.hipotecado = false;
      e.pendiente = null;
      ev(s, 'compra', e.id, true, `${e.nombre} abrió una Startup en ${c.nombre.es}`, `${e.nombre} opened a Startup in ${c.nombre.en}`);
      return;
    }
    case 'omitir': {
      if (!e.pendiente || e.pendiente.tipo !== 'comprar') no('No hay nada que omitir');
      const c = TABLERO[e.pendiente.casilla];
      e.pendiente = null;
      if (!subastaAbierta(s, c.idx)) abrirSubasta(s, ctx, c.idx, c.valor, 'libre', null, null);
      return;
    }
    case 'evolucionar': {
      const c = propia(s, e, a.casilla);
      const p = s.paises[String(c)];
      if (p.hipotecado) no('La propiedad está hipotecada');
      if (p.nivel >= 4) no('Ya es Corporativo Global');
      const costo = costoEvolucion(c, p.nivel);
      if (e.ancoins < costo) no('No te alcanzan los AnCoins');
      tomar(s, e, costo);
      p.nivel += 1;
      p.invertido += costo;
      ev(s, 'evolucion', e.id, true, `${e.nombre} evolucionó ${TABLERO[c].nombre.es} a N${p.nivel}`, `${e.nombre} upgraded ${TABLERO[c].nombre.en} to L${p.nivel}`);
      info.costo = costo;
      return;
    }
    case 'hipotecar': {
      const c = propia(s, e, a.casilla);
      const p = s.paises[String(c)];
      if (p.hipotecado) no('Ya está hipotecada');
      dar(s, e, Math.floor((p.invertido * ECON.hipoteca) / 100));
      p.hipotecado = true;
      return;
    }
    case 'deshipotecar': {
      const c = propia(s, e, a.casilla);
      const p = s.paises[String(c)];
      if (!p.hipotecado) no('No está hipotecada');
      const costo = Math.ceil((p.invertido * ECON.deshipoteca) / 100);
      if (e.ancoins < costo) no('No te alcanzan los AnCoins');
      tomar(s, e, costo);
      p.hipotecado = false;
      return;
    }
    case 'vender': {
      const c = propia(s, e, a.casilla);
      const p = s.paises[String(c)];
      const total = Math.floor((p.invertido * ECON.venta) / 100);
      const neto = p.hipotecado ? Math.max(0, total - Math.floor((p.invertido * ECON.hipoteca) / 100)) : total;
      dar(s, e, neto);
      resetPais(s, c);
      ev(s, 'venta', e.id, true, `${e.nombre} vendió ${TABLERO[c].nombre.es}`, `${e.nombre} sold ${TABLERO[c].nombre.en}`);
      return;
    }
    case 'sat_multa': {
      if (e.auditoria <= 0) no('No estás en auditoría');
      const m = multaSat(e.ancoins);
      if (e.ancoins < m) no('No te alcanzan los AnCoins para la multa');
      cobrar(s, e, null, m, 'multa', true);
      e.auditoria = 0;
      info.multa = m;
      ev(s, 'sat_multa', e.id, false, `Pagaste la multa del SAT: ${m}`, `You paid the SAT fine: ${m}`);
      return;
    }
    case 'prestamo_banco': {
      const monto = entero(a.monto, ECON.bancoMinimo, 5000, `El mínimo es ${ECON.bancoMinimo} AnCoins`);
      const activos = s.prestamos.filter((p) => p.tipo === 'banco' && p.deudor === e.id && (p.estado === 'activo' || p.estado === 'incumplido'));
      if (activos.length >= ECON.bancoMaxPrestamos) no('Ya tienes demasiados préstamos bancarios');
      const debe = activos.reduce((x, p) => x + p.restante, 0);
      const total = totalConInteres(monto, ECON.bancoInteres);
      if (debe + total > limiteBanco(s, e.id)) no('Superas tu límite de crédito');
      s.prestamos.push({
        id: nuevoId(s, 'p'),
        tipo: 'banco',
        acreedor: null,
        deudor: e.id,
        propone: e.id,
        monto,
        interes: ECON.bancoInteres,
        plazoVueltas: ECON.bancoPlazo,
        cuota: Math.ceil(total / ECON.bancoPlazo),
        restante: total,
        estado: 'activo',
        esperandoAcreedora: false
      });
      dar(s, e, monto);
      ev(s, 'prestamo', e.id, false, `Préstamo bancario de ${monto}`, `Bank loan of ${monto}`);
      return;
    }
    case 'pagar_prestamo': {
      const p = s.prestamos.find((x) => x.id === a.prestamoId);
      if (!p || p.deudor !== e.id || p.estado !== 'activo') no('Préstamo no disponible');
      if (e.ancoins < p.restante) no('No te alcanzan los AnCoins');
      if (p.tipo === 'banco') tomar(s, e, p.restante);
      else trans(e, emp(s, p.acreedor as string), p.restante);
      p.restante = 0;
      p.estado = 'pagado';
      return;
    }
    case 'pagar_deuda': {
      if (!e.deudas.length) no('No tienes deudas');
      return;
    }
    case 'prestamo_proponer': {
      const otro = emp(s, a.con);
      if (otro.id === e.id) no('No puedes prestarte a ti misma');
      if (a.rol !== 'prestar' && a.rol !== 'pedir') no('Rol inválido');
      const monto = entero(a.monto, 10, 5000, 'Monto inválido');
      const interes = entero(a.interes, 0, 50, 'Interés inválido');
      const plazo = entero(a.plazoVueltas, 1, 10, 'Plazo inválido');
      if (s.prestamos.filter((p) => p.estado === 'propuesto' && p.propone === e.id).length >= 3) no('Tienes demasiadas propuestas abiertas');
      const total = totalConInteres(monto, interes);
      s.prestamos.push({
        id: nuevoId(s, 'p'),
        tipo: 'alumna',
        acreedor: a.rol === 'prestar' ? e.id : otro.id,
        deudor: a.rol === 'prestar' ? otro.id : e.id,
        propone: e.id,
        monto,
        interes,
        plazoVueltas: plazo,
        cuota: Math.ceil(total / plazo),
        restante: total,
        estado: 'propuesto',
        esperandoAcreedora: false
      });
      return;
    }
    case 'prestamo_responder': {
      const p = s.prestamos.find((x) => x.id === a.prestamoId);
      if (!p || p.estado !== 'propuesto' || p.tipo !== 'alumna') no('Propuesta no disponible');
      if (p.acreedor !== e.id && p.deudor !== e.id) no('No participas en este préstamo');
      if (!a.aceptar) {
        p.estado = 'rechazado';
        return;
      }
      if (p.propone === e.id) no('Debe responder la otra parte');
      const ac = emp(s, p.acreedor as string);
      const de = emp(s, p.deudor);
      if (ac.ancoins < p.monto) no('La acreedora ya no tiene saldo suficiente');
      trans(ac, de, p.monto);
      p.estado = 'activo';
      ev(s, 'prestamo', e.id, false, `Préstamo de ${p.monto} entre ${ac.nombre} y ${de.nombre}`, `Loan of ${p.monto} between ${ac.nombre} and ${de.nombre}`);
      return;
    }
    case 'elegir_propiedad_deuda': {
      const p = s.prestamos.find((x) => x.id === a.prestamoId);
      if (!p || p.tipo !== 'alumna' || p.estado !== 'incumplido' || !p.esperandoAcreedora) no('No hay incumplimiento por resolver');
      if (p.acreedor !== e.id) no('Solo la acreedora decide');
      const de = emp(s, p.deudor);
      if (a.casilla === -1) {
        p.restante = 0;
        p.estado = 'pagado';
        p.esperandoAcreedora = false;
        return;
      }
      const c = entero(a.casilla, 0, N_CASILLAS - 1, 'Casilla inválida');
      const pa = s.paises[String(c)];
      if (!pa || pa.owner !== de.id) no('Esa propiedad no es de la deudora');
      sinSubasta(s, c);
      const v = pa.invertido;
      if (v >= p.restante) {
        const dif = v - p.restante;
        if (e.ancoins < dif) no('No te alcanzan los AnCoins para pagar la diferencia');
        trans(e, de, dif);
        p.restante = 0;
        p.estado = 'pagado';
      } else {
        p.restante -= v;
        p.estado = 'activo';
        p.cuota = Math.min(p.cuota, p.restante);
      }
      p.esperandoAcreedora = false;
      pa.owner = e.id;
      ev(s, 'embargo', e.id, true, `${e.nombre} recibió ${TABLERO[c].nombre.es} por deuda de ${de.nombre}`, `${e.nombre} received ${TABLERO[c].nombre.en} for ${de.nombre}'s debt`);
      return;
    }
    case 'perdonar_xp': {
      if (!e.deudas.length) no('No tienes deudas');
      e.xp = Math.max(0, e.xp - ECON.perderXp);
      e.deudas = [];
      return;
    }
    case 'quiebra': {
      if (!e.deudas.length) no('Solo puedes declarar quiebra con una deuda pendiente');
      quiebra(s, e);
      return;
    }
    case 'alianza_proponer': {
      const o = emp(s, a.con);
      if (o.id === e.id) no('No puedes aliarte contigo misma');
      const g = validarPct(a.pctGan);
      const sa = validarPct(a.pctSan);
      if (s.alianzas.some((x) => x.estado !== 'rota' && ((x.a === e.id && x.b === o.id) || (x.a === o.id && x.b === e.id)))) no('Ya existe una alianza o propuesta con esa empresa');
      s.alianzas.push({ id: nuevoId(s, 'a'), a: e.id, b: o.id, pctGan: g, pctSan: sa, estado: 'propuesta', turnoDe: o.id });
      return;
    }
    case 'alianza_responder': {
      const al = s.alianzas.find((x) => x.id === a.alianzaId);
      if (!al || (al.estado !== 'propuesta' && al.estado !== 'renegociando')) no('Alianza no disponible');
      if (al.turnoDe !== e.id) no('No es tu turno de responder');
      const otroId = al.a === e.id ? al.b : al.a;
      if (a.accion === 'rechazar') {
        al.estado = 'rota';
      } else if (a.accion === 'renegociar') {
        al.pctGan = validarPct(a.pctGan);
        al.pctSan = validarPct(a.pctSan);
        al.estado = 'renegociando';
        al.turnoDe = otroId;
      } else {
        if (aliadosDe(s, e.id).length >= ECON.maxAlianzasActivas || aliadosDe(s, otroId).length >= ECON.maxAlianzasActivas) no('Demasiadas alianzas activas');
        al.estado = 'activa';
        ev(s, 'alianza', e.id, true, `Alianza comercial entre ${nom(s, al.a)} y ${nom(s, al.b)}`, `Business alliance between ${nom(s, al.a)} and ${nom(s, al.b)}`);
      }
      return;
    }
    case 'alianza_romper': {
      const al = s.alianzas.find((x) => x.id === a.alianzaId);
      if (!al || al.estado === 'rota' || (al.a !== e.id && al.b !== e.id)) no('Alianza no disponible');
      const activa = al.estado === 'activa';
      al.estado = 'rota';
      if (activa) ev(s, 'alianza_rota', e.id, true, `Se disolvió la alianza entre ${nom(s, al.a)} y ${nom(s, al.b)}`, `Alliance between ${nom(s, al.a)} and ${nom(s, al.b)} ended`);
      return;
    }
    case 'ayudar_aliado': {
      const o = emp(s, a.a);
      if (!aliadosDe(s, e.id).some((x) => x.otro.id === o.id)) no('Solo puedes ayudar a una aliada activa');
      const m = entero(a.monto, 1, 100000, 'Monto inválido');
      if (e.ancoins < m) no('No te alcanzan los AnCoins');
      trans(e, o, m);
      return;
    }
    case 'pujar': {
      const sub = s.subastas.find((x) => x.id === a.subastaId);
      if (!sub || sub.estado !== 'abierta' || ctx.ahora >= sub.cierra) no('Subasta no disponible');
      if (sub.deudor === e.id) no('No puedes pujar por tu propia propiedad');
      const maxima = Math.max(0, ...Object.values(sub.pujas));
      const monto = entero(a.monto, 1, 1000000, 'Monto inválido');
      if (monto < sub.base || monto <= maxima) no('Tu puja debe superar la actual');
      if (e.ancoins < monto) no('No te alcanzan los AnCoins');
      sub.pujas[e.id] = monto;
      return;
    }
    case 'examen_resultado': {
      if (!e.pendiente || e.pendiente.tipo !== 'examen') no('No hay un examen en curso');
      const pct = typeof a.pct === 'number' && Number.isFinite(a.pct) ? Math.min(100, Math.max(0, a.pct)) : no('Resultado inválido');
      if (e.fechaExtras !== ctx.hoy) {
        e.fechaExtras = ctx.hoy;
        e.extrasHoy = 0;
        e.examenesHoy = 0;
      }
      e.examenesHoy += 1;
      st(e).examenes += 1;
      st(e).examenPct += pct;
      let dados = 0;
      if (pct >= 70 && e.examenesHoy <= s.config.maxExamenesConDado) {
        const base = pct >= 100 ? 3 : 1;
        dados = Math.max(0, Math.min(base, s.config.maxExtraDiarios - e.extrasHoy));
        e.dadosExtra += dados;
        e.extrasHoy += dados;
      }
      e.pendiente = null;
      info.dados = dados;
      info.pct = pct;
      info.tope = dados === 0 && pct >= 70;
      return;
    }
    case 'sat_resultado': {
      if (!e.pendiente || e.pendiente.tipo !== 'preguntas_sat') no('No hay preguntas del SAT en curso');
      const total = e.pendiente.ids.length;
      const ac = entero(a.aciertos, 0, total, 'Resultado inválido');
      st(e).satResp += total;
      st(e).satAciertos += ac;
      e.pendiente = null;
      info.libre = ac === total;
      if (ac === total) {
        e.auditoria = 0;
        ev(s, 'sat_libre', e.id, false, 'Saliste del SAT respondiendo bien', 'You left the SAT by answering correctly');
      }
      return;
    }
    case 'carta_pregunta_resultado': {
      if (!e.pendiente || e.pendiente.tipo !== 'pregunta_carta') no('No hay pregunta sorpresa');
      const v = e.pendiente.valor;
      e.pendiente = null;
      info.correcta = !!a.correcta;
      if (a.correcta) ganar(s, e, v);
      return;
    }
    case 'fijar_pendiente': {
      const p = a.pendiente;
      if (p === null) {
        if (e.pendiente && e.pendiente.tipo !== 'comprar') e.pendiente = null;
        return;
      }
      if (p.tipo === 'examen') {
        if (e.pendiente && e.pendiente.tipo !== 'comprar') no('Resuelve primero lo pendiente');
        if (!p.ids.length || p.ids.length > 15) no('Examen inválido');
        e.pendiente = { tipo: 'examen', ids: p.ids.slice() };
      } else if (p.tipo === 'preguntas_sat') {
        if (e.auditoria <= 0) no('No estás en auditoría');
        if (e.auditoriaIntento === ctx.hoy) no('Ya intentaste hoy');
        if (e.pendiente) no('Resuelve primero lo pendiente');
        if (p.ids.length !== 2) no('Se requieren 2 preguntas');
        e.auditoriaIntento = ctx.hoy;
        e.pendiente = { tipo: 'preguntas_sat', ids: p.ids.slice() };
      } else if (p.tipo === 'pregunta_carta') {
        if (!e.pendiente || e.pendiente.tipo !== 'pregunta_carta' || e.pendiente.id !== '' || !p.id) no('No hay pregunta sorpresa por asignar');
        e.pendiente = { tipo: 'pregunta_carta', id: p.id, valor: e.pendiente.valor };
      } else no('Pendiente inválido');
      return;
    }
    case 'reaccion': {
      const r = REACCIONES.find((x) => x.codigo === a.codigo);
      if (!r) no('Reacción inválida');
      const x = st(e);
      if (ctx.ahora - x.ultimaReaccion < COOLDOWN_REACCION_MS) no('Espera unos segundos para reaccionar de nuevo');
      x.ultimaReaccion = ctx.ahora;
      x.reacciones += 1;
      const dest = typeof a.a === 'string' && a.a !== e.id && s.empresas[a.a] ? s.empresas[a.a] : null;
      ev(s, 'reaccion', e.id, true, `${r.emoji} ${e.nombre}${dest ? ` → ${dest.nombre}` : ''}: ${r.es}`, `${r.emoji} ${e.nombre}${dest ? ` → ${dest.nombre}` : ''}: ${r.en}`);
      return;
    }
    case 'cofre_aplicar': {
      if (!cofreValido(a.premio, a.valor)) no('Premio inválido');
      if (a.premio === 'xp') e.xp += a.valor;
      else dar(s, e, a.valor);
      info.premio = a.premio;
      info.valor = a.valor;
      return;
    }
    default:
      no('Acción desconocida');
  }
}

export function aplicar(estado: EstadoJuego, accion: Accion, ctx: Ctx): Resultado {
  const s = clonar(estado);
  const info: Record<string, unknown> = {};
  reloj = ctx.ahora;
  transicionEvento(s, ctx.hoy);
  try {
    ejecutar(s, accion, ctx, info);
  } catch (err) {
    if (err instanceof Falla) return { ok: false, estado, error: err.message };
    throw err;
  }
  liquidar(s);
  s.pozo = s.subastas.filter((x) => x.estado === 'abierta').reduce((t, x) => t + Math.max(x.base, ...Object.values(x.pujas)), 0);
  return { ok: true, estado: s, info };
}
