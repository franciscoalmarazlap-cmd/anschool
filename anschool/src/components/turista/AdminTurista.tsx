'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Aviso, Campo, Vacio, fechaCorta, useTr } from '@/components/admin/ui';
import { useApp } from '@/lib/appContext';
import { pick } from '@/lib/i18n';
import { TABLERO } from '@/modules/turista/engine/board';
import type { ConfigPartida, EstadoJuego } from '@/modules/turista/engine/types';
import type { FilaLider } from '@/modules/turista/engine/lideres';
import CartasAdmin from './CartasAdmin';
import EventosAdmin from './EventosAdmin';
import { fmt } from './tipos';

interface ItemPartida {
  id: string;
  nombre: string;
  estado: string;
  config: ConfigPartida;
  archivada: boolean;
  creada_en: string;
  jugadores: number;
  pendientes: number;
}

interface Detalle {
  id: string;
  nombre: string;
  archivada: boolean;
  estado: EstadoJuego;
  lideres: FilaLider[];
  preguntas: number;
}

const NUEVA = {
  nombre: 'Global Tech Tour',
  curso: '',
  tema: '',
  modo: 'individual' as 'individual' | 'parejas' | 'equipos',
  tamanoEquipo: 2,
  maxParticipantes: 12,
  duracion: 'semana' as 'semana' | 'mes' | 'curso' | 'fechas',
  inicia: '',
  termina: '',
  capitalInicial: 500,
  maxExtraDiarios: 3,
  maxExamenesConDado: 2,
  examenPreguntas: 5
};

export default function AdminTurista() {
  const tr = useTr();
  const { lang } = useApp();
  const [vista, setVista] = useState<'partidas' | 'cartas'>('partidas');
  const [lista, setLista] = useState<ItemPartida[] | null>(null);
  const [det, setDet] = useState<Detalle | null>(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [n, setN] = useState(NUEVA);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    const r = await apiFetch<{ partidas: ItemPartida[] }>('/api/admin/turista/partidas');
    if (r.ok && r.data) setLista(r.data.partidas);
    else setError(r.error);
  }, []);

  const abrir = useCallback(async (id: string) => {
    const r = await apiFetch<Detalle>(`/api/admin/turista/partidas?id=${id}`);
    if (r.ok && r.data) setDet(r.data);
    else setError(r.error);
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useEffect(() => {
    if (!det) return;
    const t = setInterval(() => {
      if (!document.hidden) void abrir(det.id);
    }, 5000);
    return () => clearInterval(t);
  }, [det?.id, abrir]);

  const crear = async () => {
    setOcupado(true);
    setError('');
    setOk('');
    const duracion = n.duracion === 'fechas' ? { tipo: 'fechas', inicia: new Date(n.inicia).getTime(), termina: new Date(n.termina).getTime() } : { tipo: n.duracion };
    const r = await apiFetch<{ id: string; preguntas_disponibles: number }>('/api/admin/turista/partidas', {
      body: {
        nombre: n.nombre,
        curso: n.curso,
        tema: n.tema || undefined,
        modo: n.modo,
        tamanoEquipo: n.modo === 'equipos' ? n.tamanoEquipo : undefined,
        maxParticipantes: n.maxParticipantes,
        duracion,
        capitalInicial: n.capitalInicial,
        maxExtraDiarios: n.maxExtraDiarios,
        maxExamenesConDado: n.maxExamenesConDado,
        examenPreguntas: n.examenPreguntas
      }
    });
    setOcupado(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setOk(r.data && r.data.preguntas_disponibles === 0 ? tr('Partida creada. Aviso: el banco no tiene preguntas para este curso; exámenes y SAT con preguntas se omitirán.', 'Game created. Warning: the bank has no questions for this course; exams and SAT questions will be skipped.') : tr('Partida creada', 'Game created'));
    setN(NUEVA);
    void cargar();
  };

  const accion = async (id: string, a: string, extra: Record<string, unknown> = {}) => {
    if ((a === 'eliminar' || a === 'reiniciar' || a === 'cerrar') && !window.confirm(tr('¿Confirmas esta acción?', 'Confirm this action?'))) return;
    setError('');
    const r = await apiFetch('/api/admin/turista/partidas', { method: 'PATCH', body: { id, accion: a, ...extra } });
    if (!r.ok) setError(r.error);
    void cargar();
    if (a === 'eliminar') setDet(null);
    else if (det && det.id === id) void abrir(id);
  };

  const nombreEmp = (e: EstadoJuego, id: string) => e.empresas[id]?.nombre ?? '?';

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="flex-1 text-xl font-black">🌍 {tr('Turista Mundial Empresarial', 'World Tourist Business')}</h1>
        <button type="button" className={`chip ${vista === 'partidas' ? 'font-black text-accent' : ''}`} onClick={() => setVista('partidas')}>
          {tr('Partidas', 'Games')}
        </button>
        <button type="button" className={`chip ${vista === 'cartas' ? 'font-black text-accent' : ''}`} onClick={() => setVista('cartas')}>
          {tr('Cartas', 'Cards')}
        </button>
      </div>
      {error ? <Aviso tipo="error">{error}</Aviso> : null}
      {ok ? <Aviso tipo="ok">{ok}</Aviso> : null}
      {vista === 'cartas' ? <CartasAdmin /> : null}
      {vista === 'partidas' ? (
        <>
          <div className="card space-y-3 p-4">
            <h2 className="font-black">{tr('Crear partida', 'Create game')}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo etiqueta={tr('Nombre', 'Name')}>
                <input className="input" value={n.nombre} onChange={(e) => setN({ ...n, nombre: e.target.value })} />
              </Campo>
              <Campo etiqueta={tr('Curso (del banco de preguntas)', 'Course (question bank)')}>
                <input className="input" value={n.curso} onChange={(e) => setN({ ...n, curso: e.target.value })} />
              </Campo>
              <Campo etiqueta={tr('Tema (opcional)', 'Topic (optional)')}>
                <input className="input" value={n.tema} onChange={(e) => setN({ ...n, tema: e.target.value })} />
              </Campo>
              <Campo etiqueta={tr('Participantes', 'Participants')}>
                <select className="input" value={n.modo} onChange={(e) => setN({ ...n, modo: e.target.value as typeof n.modo })}>
                  <option value="individual">{tr('Individual', 'Individual')}</option>
                  <option value="parejas">{tr('Parejas', 'Pairs')}</option>
                  <option value="equipos">{tr('Equipos', 'Teams')}</option>
                </select>
              </Campo>
              {n.modo === 'equipos' ? (
                <Campo etiqueta={tr('Tamaño de equipo', 'Team size')}>
                  <input className="input" type="number" min={2} max={6} value={n.tamanoEquipo} onChange={(e) => setN({ ...n, tamanoEquipo: parseInt(e.target.value, 10) || 2 })} />
                </Campo>
              ) : null}
              <Campo etiqueta={tr('Máx. participantes', 'Max participants')}>
                <input className="input" type="number" min={1} max={40} value={n.maxParticipantes} onChange={(e) => setN({ ...n, maxParticipantes: parseInt(e.target.value, 10) || 1 })} />
              </Campo>
              <Campo etiqueta={tr('Duración', 'Duration')}>
                <select className="input" value={n.duracion} onChange={(e) => setN({ ...n, duracion: e.target.value as typeof n.duracion })}>
                  <option value="semana">{tr('1 semana', '1 week')}</option>
                  <option value="mes">{tr('1 mes', '1 month')}</option>
                  <option value="curso">{tr('Todo el curso', 'Whole course')}</option>
                  <option value="fechas">{tr('Fechas personalizadas', 'Custom dates')}</option>
                </select>
              </Campo>
              {n.duracion === 'fechas' ? (
                <>
                  <Campo etiqueta={tr('Inicia', 'Starts')}>
                    <input className="input" type="datetime-local" value={n.inicia} onChange={(e) => setN({ ...n, inicia: e.target.value })} />
                  </Campo>
                  <Campo etiqueta={tr('Termina', 'Ends')}>
                    <input className="input" type="datetime-local" value={n.termina} onChange={(e) => setN({ ...n, termina: e.target.value })} />
                  </Campo>
                </>
              ) : null}
              <Campo etiqueta={tr('Capital inicial (AnCoins)', 'Starting capital (AnCoins)')}>
                <input className="input" type="number" min={100} value={n.capitalInicial} onChange={(e) => setN({ ...n, capitalInicial: parseInt(e.target.value, 10) || 500 })} />
              </Campo>
              <Campo etiqueta={tr('Tope diario de dados extra', 'Daily extra dice cap')} ayuda={tr('Anti-farmeo por repetir exámenes', 'Anti-farming for repeated exams')}>
                <input className="input" type="number" min={0} max={10} value={n.maxExtraDiarios} onChange={(e) => setN({ ...n, maxExtraDiarios: parseInt(e.target.value, 10) || 0 })} />
              </Campo>
              <Campo etiqueta={tr('Exámenes con dado por día', 'Exams that grant dice per day')}>
                <input className="input" type="number" min={0} max={10} value={n.maxExamenesConDado} onChange={(e) => setN({ ...n, maxExamenesConDado: parseInt(e.target.value, 10) || 0 })} />
              </Campo>
              <Campo etiqueta={tr('Preguntas por examen', 'Questions per exam')}>
                <input className="input" type="number" min={3} max={15} value={n.examenPreguntas} onChange={(e) => setN({ ...n, examenPreguntas: parseInt(e.target.value, 10) || 5 })} />
              </Campo>
            </div>
            <button type="button" className="btn btn-primary" disabled={ocupado || !n.nombre.trim() || !n.curso.trim() || (n.duracion === 'fechas' && (!n.inicia || !n.termina))} onClick={crear}>
              {tr('Crear partida', 'Create game')}
            </button>
          </div>

          {lista && lista.length === 0 ? <Vacio>{tr('Aún no hay partidas', 'No games yet')}</Vacio> : null}
          <ul className="space-y-2">
            {(lista ?? []).map((p) => (
              <li key={p.id} className="card flex flex-wrap items-center gap-2 p-3" style={{ opacity: p.archivada ? 0.55 : 1 }}>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black">
                    {p.nombre} {p.archivada ? `· ${tr('archivada', 'archived')}` : ''}
                  </p>
                  <p className="text-xs text-muted">
                    {p.config?.curso} · {p.estado} · {p.jugadores}/{p.config?.maxParticipantes} · {fechaCorta(p.creada_en, lang)}
                    {p.pendientes ? ` · ⚠️ ${p.pendientes} ${tr('decisión(es)', 'decision(s)')}` : ''}
                  </p>
                </div>
                <button type="button" className="btn btn-ghost" onClick={() => abrir(p.id)}>
                  {tr('Gestionar', 'Manage')}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => accion(p.id, p.archivada ? 'desarchivar' : 'archivar')}>
                  {p.archivada ? tr('Restaurar', 'Restore') : tr('Archivar', 'Archive')}
                </button>
                <button type="button" className="btn btn-ghost !text-red-400" onClick={() => accion(p.id, 'eliminar')}>
                  {tr('Eliminar', 'Delete')}
                </button>
              </li>
            ))}
          </ul>

          {det ? (
            <div className="card space-y-4 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="flex-1 font-black">
                  {det.nombre} · {det.estado.estado}
                </h2>
                {det.estado.estado === 'espera' ? (
                  <button type="button" className="btn btn-primary" onClick={() => accion(det.id, 'iniciar')}>
                    {tr('Iniciar', 'Start')}
                  </button>
                ) : null}
                {det.estado.estado === 'en_juego' ? (
                  <button type="button" className="btn btn-ghost" onClick={() => accion(det.id, 'cerrar')}>
                    {tr('Cerrar y calcular ganadores', 'Close and compute winners')}
                  </button>
                ) : null}
                <button type="button" className="btn btn-ghost" onClick={() => accion(det.id, 'reiniciar')}>
                  {tr('Reiniciar y archivar ganadores', 'Restart and archive winners')}
                </button>
              </div>
              <EventosAdmin estado={det.estado} guardar={(eventos, auto) => accion(det.id, 'eventos', { eventos, auto })} />
              {det.preguntas === 0 ? <Aviso tipo="info">{tr('El banco no tiene preguntas para este curso/tema.', 'The bank has no questions for this course/topic.')}</Aviso> : null}

              <div>
                <h3 className="mb-1 text-sm font-black">{tr('Incumplimientos bancarios', 'Bank defaults')}</h3>
                {det.estado.decisiones.filter((d) => d.estado === 'pendiente').length === 0 ? <Vacio>{tr('Sin decisiones pendientes', 'No pending decisions')}</Vacio> : null}
                <ul className="space-y-2">
                  {det.estado.decisiones
                    .filter((d) => d.estado === 'pendiente')
                    .map((d) => {
                      const pr = det.estado.prestamos.find((x) => x.id === d.prestamoId);
                      return (
                        <li key={d.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-400/40 p-2 text-sm">
                          <span className="flex-1">
                            {nombreEmp(det.estado, d.empresa)} · {tr('debe', 'owes')} {pr ? fmt(pr.restante) : '?'} · {d.casilla >= 0 ? `${TABLERO[d.casilla].bandera} ${pick(lang, TABLERO[d.casilla].nombre)}` : tr('sin propiedades', 'no properties')}
                          </span>
                          <button type="button" className="btn btn-ghost" onClick={() => accion(det.id, 'decision', { decisionId: d.id, resolucion: 'banco' })}>
                            {tr('El banco se queda la propiedad', 'Bank keeps the property')}
                          </button>
                          <button type="button" className="btn btn-primary" onClick={() => accion(det.id, 'decision', { decisionId: d.id, resolucion: 'subastar' })} disabled={d.casilla < 0}>
                            {tr('Subastar (15% a la alumna)', 'Auction (15% to the student)')}
                          </button>
                        </li>
                      );
                    })}
                </ul>
              </div>

              <div>
                <h3 className="mb-1 text-sm font-black">{tr('Subastas abiertas', 'Open auctions')}</h3>
                {det.estado.subastas.filter((s) => s.estado === 'abierta').length === 0 ? <Vacio>{tr('Sin subastas abiertas', 'No open auctions')}</Vacio> : null}
                <ul className="space-y-1">
                  {det.estado.subastas
                    .filter((s) => s.estado === 'abierta')
                    .map((s) => (
                      <li key={s.id} className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="flex-1">
                          {TABLERO[s.casilla].bandera} {pick(lang, TABLERO[s.casilla].nombre)} · {s.origen} · {tr('base', 'base')} {s.base} · {tr('puja máx.', 'top bid')} {Math.max(0, ...Object.values(s.pujas))}
                        </span>
                        <button type="button" className="btn btn-ghost" onClick={() => accion(det.id, 'cerrar_subasta', { subastaId: s.id })}>
                          {tr('Cerrar ahora', 'Close now')}
                        </button>
                      </li>
                    ))}
                </ul>
              </div>

              <div>
                <h3 className="mb-1 text-sm font-black">{tr('Ranking', 'Ranking')}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-muted">
                      <tr>
                        <th className="p-1">#</th>
                        <th className="p-1">{tr('Empresa', 'Company')}</th>
                        <th className="p-1">{tr('Neto', 'Net')}</th>
                        <th className="p-1">XP</th>
                        <th className="p-1">AnCoins</th>
                        <th className="p-1">{tr('Deuda', 'Debt')}</th>
                        <th className="p-1">{tr('Alianzas', 'Alliances')}</th>
                        <th className="p-1">{tr('Props.', 'Props.')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {det.lideres.map((l, i) => (
                        <tr key={l.id} className="border-t border-line">
                          <td className="p-1">{i + 1}</td>
                          <td className="p-1 font-bold">{l.nombre}</td>
                          <td className="p-1">{fmt(l.neto)}</td>
                          <td className="p-1">{l.xp}</td>
                          <td className="p-1">{fmt(l.ancoins)}</td>
                          <td className="p-1">{fmt(l.deuda)}</td>
                          <td className="p-1">{l.alianzas}</td>
                          <td className="p-1">{l.propiedades}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {det.estado.historial.length ? (
                <div>
                  <h3 className="mb-1 text-sm font-black">{tr('Ganadores archivados', 'Archived winners')}</h3>
                  <ul className="space-y-1 text-xs text-muted">
                    {det.estado.historial
                      .slice()
                      .reverse()
                      .map((h, i) => (
                        <li key={i}>
                          {fechaCorta(new Date(h.fecha).toISOString(), lang)} · {h.nombre}: {h.ganadores.slice(0, 3).map((g) => `${g.puesto}. ${g.nombre} (${fmt(g.neto)})`).join(' · ')}
                        </li>
                      ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
