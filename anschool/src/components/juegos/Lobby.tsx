'use client';

import { useState } from 'react';
import { Copy, LogOut, Users } from 'lucide-react';
import { maxEquipos, tamanoEquipo } from '@/modules/multi/engines/teams';
import { Aviso } from '@/components/admin/ui';
import type { RespAccion } from './useSala';
import { colorUnidad, nombreJuego, nombreModo, type SalaPub, type Tr } from './tipos';

export default function Lobby({
  sala,
  yo,
  tr,
  sinPreguntas,
  accion,
  observador
}: {
  sala: SalaPub;
  yo: string;
  tr: Tr;
  sinPreguntas: boolean;
  accion: (b: Record<string, unknown>) => Promise<RespAccion>;
  observador: boolean;
}) {
  const [msg, setMsg] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const dentro = sala.participantes.some((p) => p.user_id === yo);
  const size = tamanoEquipo(sala.modo, sala.tamano_equipo);
  const nEquipos = maxEquipos(sala.max_participantes, size);
  const llena = sala.participantes.length >= sala.max_participantes;

  const ir = async (b: Record<string, unknown>) => {
    setOcupado(true);
    setMsg('');
    const r = await accion(b);
    setOcupado(false);
    if (!r.ok) setMsg(r.error);
  };

  const copiar = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) void navigator.clipboard.writeText(sala.codigo);
  };

  return (
    <section className="card space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black">{sala.nombre}</h2>
          <p className="text-xs text-muted">
            {nombreJuego(sala.juego, tr)} · {nombreModo(sala.modo, tr)} · {sala.curso}
            {sala.tema ? ` / ${sala.tema}` : ''}
          </p>
        </div>
        <button type="button" onClick={copiar} className="btn btn-ghost font-mono text-lg tracking-widest" aria-label={tr('Copiar código', 'Copy code')}>
          {sala.codigo}
          <Copy size={14} aria-hidden="true" />
        </button>
      </div>
      {sinPreguntas ? (
        <Aviso tipo="error">
          {tr(
            'El banco de preguntas no tiene preguntas para este curso/tema. El administrador debe agregarlas antes de iniciar.',
            'The question bank has no questions for this course/topic. The administrator must add some before starting.'
          )}
        </Aviso>
      ) : null}
      <p className="flex items-center gap-2 text-sm font-bold">
        <Users size={16} aria-hidden="true" />
        {sala.participantes.length}/{sala.max_participantes} {tr('participantes', 'participants')}
        {sala.modo !== 'individual' ? <span className="text-muted">· {tr('tamaño de equipo', 'team size')} {size}</span> : null}
      </p>
      {sala.modo === 'individual' ? (
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {sala.participantes.map((p) => (
            <li key={p.user_id} className="rounded-xl bg-card-2 px-3 py-2 text-sm font-semibold">
              {p.nombre} {p.user_id === yo ? <span className="chip ml-1">{tr('Tú', 'You')}</span> : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {Array.from({ length: nEquipos }, (_, e) => {
            const miembros = sala.participantes.filter((p) => p.equipo === e);
            const lleno = miembros.length >= size;
            const miEquipo = sala.participantes.find((p) => p.user_id === yo)?.equipo === e;
            return (
              <div key={e} className="rounded-xl border border-line p-2.5" style={{ borderLeft: `4px solid ${colorUnidad(e)}` }}>
                <div className="mb-1 flex items-center justify-between text-xs font-black uppercase tracking-wide text-muted">
                  <span>
                    {sala.modo === 'parejas' ? tr('Pareja', 'Pair') : tr('Equipo', 'Team')} {e + 1}
                  </span>
                  <span>
                    {miembros.length}/{size}
                  </span>
                </div>
                <ul className="min-h-[24px] space-y-1 text-sm">
                  {miembros.map((p) => (
                    <li key={p.user_id} className="font-semibold">
                      {p.nombre}
                    </li>
                  ))}
                </ul>
                {dentro && sala.config.elegir_equipo && !miEquipo && !lleno ? (
                  <button type="button" disabled={ocupado} onClick={() => void ir({ tipo: 'elegir_equipo', equipo: e })} className="btn btn-ghost mt-2 w-full text-xs">
                    {tr('Unirme aquí', 'Join here')}
                  </button>
                ) : null}
              </div>
            );
          })}
          {sala.participantes.some((p) => p.equipo === null) ? (
            <div className="rounded-xl border border-dashed border-line p-2.5">
              <div className="mb-1 text-xs font-black uppercase tracking-wide text-muted">{tr('Sin equipo', 'No team')}</div>
              <ul className="space-y-1 text-sm">
                {sala.participantes
                  .filter((p) => p.equipo === null)
                  .map((p) => (
                    <li key={p.user_id} className="font-semibold">
                      {p.nombre}
                    </li>
                  ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
      {sala.modo !== 'individual' ? (
        <p className="text-xs text-muted">
          {sala.config.elegir_equipo
            ? tr('Elige tu equipo; quien no elija será asignado al iniciar.', 'Pick your team; anyone who does not will be assigned at start.')
            : tr('El administrador arma los equipos.', 'The administrator builds the teams.')}
        </p>
      ) : null}
      {msg ? <Aviso tipo="error">{msg}</Aviso> : null}
      {!observador ? (
        <div className="flex flex-wrap gap-2">
          {!dentro ? (
            <button type="button" disabled={ocupado || llena} onClick={() => void ir({ tipo: 'unirse' })} className="btn btn-primary">
              {llena ? tr('Sala llena', 'Room full') : tr('Unirme a la sala', 'Join room')}
            </button>
          ) : (
            <button type="button" disabled={ocupado} onClick={() => void ir({ tipo: 'salir' })} className="btn btn-ghost">
              <LogOut size={16} aria-hidden="true" />
              {tr('Salir', 'Leave')}
            </button>
          )}
        </div>
      ) : null}
      <p className="text-sm text-muted">{tr('Esperando a que el administrador inicie la partida…', 'Waiting for the administrator to start the game…')}</p>
    </section>
  );
}
