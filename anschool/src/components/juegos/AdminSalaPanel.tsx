'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Play, Shuffle, Square, UserMinus, Wand2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Aviso, useTr } from '@/components/admin/ui';
import { maxEquipos, tamanoEquipo } from '@/modules/multi/engines/teams';
import SalaJuego from './SalaJuego';
import { useSala } from './useSala';
import { colorUnidad, nombreJuego, nombreModo } from './tipos';

interface Alumno {
  id: string;
  nombre: string;
  id_alumno: string | null;
  conectado: boolean;
}

export default function AdminSalaPanel({ id }: { id: string }) {
  const tr = useTr();
  const { data, accion } = useSala(id, true);
  const [alumnos, setAlumnos] = useState<Alumno[]>([]);
  const [asig, setAsig] = useState<Record<string, number | null>>({});
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const cargarAlumnos = useCallback(async () => {
    const r = await apiFetch<{ alumnos: Alumno[] }>('/api/admin/alumnos?conectados=1');
    if (r.ok && r.data) setAlumnos(r.data.alumnos);
  }, []);

  useEffect(() => {
    void cargarAlumnos();
    const t = setInterval(() => {
      if (!document.hidden) void cargarAlumnos();
    }, 8000);
    return () => clearInterval(t);
  }, [cargarAlumnos]);

  const sala = data?.sala;
  const version = sala ? sala.version : -1;
  useEffect(() => {
    if (!sala) return;
    const m: Record<string, number | null> = {};
    for (const p of sala.participantes) m[p.user_id] = p.equipo;
    setAsig(m);
  }, [version]);

  const patch = async (cuerpo: Record<string, unknown>, exito: string) => {
    setOcupado(true);
    setMsg('');
    setOk('');
    const r = await apiFetch('/api/admin/salas', { method: 'PATCH', body: { id, ...cuerpo } });
    setOcupado(false);
    if (!r.ok) setMsg(r.error);
    else setOk(exito);
    await accion({ tipo: 'tick' });
  };

  if (!sala) return <SalaJuego clave={id} observador />;

  const size = tamanoEquipo(sala.modo, sala.tamano_equipo);
  const nEq = maxEquipos(sala.max_participantes, size);
  const enEspera = sala.estado === 'espera';
  const dentro = new Set(sala.participantes.map((p) => p.user_id));
  const fuera = alumnos.filter((a) => a.conectado && !dentro.has(a.id));

  const aplicarManual = () => {
    const asignaciones = Object.entries(asig)
      .filter(([, e]) => e !== null && e !== undefined)
      .map(([user_id, equipo]) => ({ user_id, equipo: equipo as number }));
    void patch({ accion: 'equipos_manual', asignaciones }, tr('Equipos guardados', 'Teams saved'));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link href="/admin/salas" className="text-xs font-bold text-muted underline">
            {tr('Volver a salas', 'Back to rooms')}
          </Link>
          <h1 className="text-xl font-black">{sala.nombre}</h1>
          <p className="text-xs text-muted">
            {nombreJuego(sala.juego, tr)} · {nombreModo(sala.modo, tr)} · {sala.codigo}
          </p>
        </div>
        <div className="flex gap-2">
          {enEspera ? (
            <button type="button" disabled={ocupado || sala.participantes.length < 1 || data?.sin_preguntas} onClick={() => void patch({ accion: 'iniciar' }, tr('Partida iniciada', 'Game started'))} className="btn btn-primary">
              <Play size={16} aria-hidden="true" />
              {tr('Iniciar', 'Start')}
            </button>
          ) : null}
          {sala.estado !== 'terminada' ? (
            <button type="button" disabled={ocupado} onClick={() => void patch({ accion: 'terminar' }, tr('Sala terminada', 'Room ended'))} className="btn btn-ghost">
              <Square size={16} aria-hidden="true" />
              {tr('Terminar', 'End')}
            </button>
          ) : null}
        </div>
      </div>
      {msg ? <Aviso tipo="error">{msg}</Aviso> : null}
      {ok ? <Aviso tipo="ok">{ok}</Aviso> : null}
      {data?.sin_preguntas && enEspera ? (
        <Aviso tipo="error">{tr('El banco no tiene preguntas para este curso/tema: agrégalas antes de iniciar.', 'The bank has no questions for this course/topic: add some before starting.')}</Aviso>
      ) : null}
      {enEspera ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card space-y-3 p-4">
            <h2 className="font-black">
              {tr('Participantes', 'Participants')} ({sala.participantes.length}/{sala.max_participantes})
            </h2>
            {sala.participantes.length === 0 ? <p className="text-sm text-muted">{tr('Nadie se ha unido todavía.', 'Nobody has joined yet.')}</p> : null}
            <ul className="space-y-1.5">
              {sala.participantes.map((p) => (
                <li key={p.user_id} className="flex items-center gap-2 rounded-xl bg-card-2 px-3 py-1.5 text-sm font-semibold">
                  <span className="flex-1 truncate">{p.nombre}</span>
                  {sala.modo !== 'individual' ? (
                    <select
                      aria-label={tr('Equipo', 'Team')}
                      className="input py-1 text-xs"
                      value={asig[p.user_id] ?? ''}
                      style={asig[p.user_id] !== null && asig[p.user_id] !== undefined ? { borderColor: colorUnidad(asig[p.user_id] as number) } : undefined}
                      onChange={(e) => setAsig((a) => ({ ...a, [p.user_id]: e.target.value === '' ? null : parseInt(e.target.value, 10) }))}
                    >
                      <option value="">—</option>
                      {Array.from({ length: nEq }, (_, i) => (
                        <option key={i} value={i}>
                          {tr('Equipo', 'Team')} {i + 1}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  <button type="button" aria-label={tr('Expulsar', 'Remove')} onClick={() => void patch({ accion: 'expulsar', user_id: p.user_id }, tr('Alumno retirado', 'Student removed'))} className="btn btn-ghost px-2 py-1">
                    <UserMinus size={14} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            {sala.modo !== 'individual' ? (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={ocupado} onClick={aplicarManual} className="btn btn-primary text-xs">
                    {tr('Guardar equipos manuales', 'Save manual teams')}
                  </button>
                  <button type="button" disabled={ocupado} onClick={() => void patch({ accion: 'equipos_aleatorio' }, tr('Equipos al azar', 'Random teams'))} className="btn btn-ghost text-xs">
                    <Shuffle size={14} aria-hidden="true" />
                    {tr('Aleatorio', 'Random')}
                  </button>
                  <button type="button" disabled={ocupado} onClick={() => void patch({ accion: 'equipos_completar' }, tr('Equipos completados', 'Teams completed'))} className="btn btn-ghost text-xs">
                    <Wand2 size={14} aria-hidden="true" />
                    {tr('Completar pendientes', 'Fill unassigned')}
                  </button>
                  <button type="button" disabled={ocupado} onClick={() => void patch({ accion: 'equipos_limpiar' }, tr('Equipos limpiados', 'Teams cleared'))} className="btn btn-ghost text-xs">
                    {tr('Limpiar', 'Clear')}
                  </button>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input type="checkbox" checked={sala.config.elegir_equipo} onChange={(e) => void patch({ accion: 'permitir_elegir', valor: e.target.checked }, tr('Preferencia guardada', 'Preference saved'))} />
                  {tr('Que los alumnos elijan su equipo', 'Let students pick their team')}
                </label>
                <p className="text-xs text-muted">
                  {tr('Tamaño de equipo', 'Team size')}: {size} · {tr('Al iniciar, los pendientes se asignan solos.', 'On start, unassigned players are placed automatically.')}
                </p>
              </div>
            ) : null}
          </section>
          <section className="card space-y-2 p-4">
            <h2 className="font-black">{tr('Alumnos conectados', 'Connected students')}</h2>
            {fuera.length === 0 ? <p className="text-sm text-muted">{tr('No hay otros alumnos conectados.', 'No other connected students.')}</p> : null}
            <ul className="space-y-1.5 text-sm">
              {fuera.map((a) => (
                <li key={a.id} className="flex items-center justify-between rounded-xl bg-card-2 px-3 py-1.5">
                  <span className="font-semibold">{a.nombre}</span>
                  <span className="text-xs text-muted">{a.id_alumno ?? ''}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted">{tr('Comparte el código o pídeles abrir Juegos para unirse.', 'Share the code or ask them to open Games to join.')}</p>
          </section>
        </div>
      ) : null}
      {enEspera ? null : <SalaJuego clave={id} observador />}
    </div>
  );
}
