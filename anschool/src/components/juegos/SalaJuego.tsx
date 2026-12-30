'use client';

import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/authContext';
import { Aviso, useTr } from '@/components/admin/ui';
import Lobby from './Lobby';
import { Podio } from './Visuales';
import { VistaCarrera, VistaSerpientes, VistaTrivia } from './Vistas';
import { useSala } from './useSala';
import { nombreJuego, nombresDe } from './tipos';

export default function SalaJuego({ clave, observador = false }: { clave: string; observador?: boolean }) {
  const tr = useTr();
  const { configured, loading, user } = useAuth();
  const habilitado = configured && !loading && !!user;
  const { data, error, cargando, accion, ahora } = useSala(clave, habilitado);

  if (loading) {
    return (
      <div className="flex h-40 items-center justify-center gap-2 text-sm font-bold text-muted">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" />
        {tr('Cargando…', 'Loading…')}
      </div>
    );
  }
  if (!configured || !user) {
    return (
      <div className="card mx-auto max-w-md space-y-3 p-6 text-center">
        <h1 className="text-lg font-black">{tr('Juegos multijugador', 'Multiplayer games')}</h1>
        <p className="text-sm text-muted">
          {!configured
            ? tr('La cuenta en la nube no está configurada en este despliegue.', 'Cloud accounts are not configured in this deployment.')
            : tr('Inicia sesión para jugar con tu grupo.', 'Sign in to play with your group.')}
        </p>
        {configured ? (
          <Link href="/entrar" className="btn btn-primary inline-flex">
            {tr('Iniciar sesión', 'Sign in')}
          </Link>
        ) : null}
      </div>
    );
  }
  if (!data || !data.sala) {
    return error ? (
      <Aviso tipo="error">{error}</Aviso>
    ) : (
      <div className="flex h-40 items-center justify-center gap-2 text-sm font-bold text-muted">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" />
        {cargando ? tr('Conectando con la sala…', 'Connecting to the room…') : ''}
      </div>
    );
  }

  const sala = data.sala;
  const yo = data.yo ?? user.id;
  const nombres = nombresDe(sala);
  const participo = sala.participantes.some((p) => p.user_id === yo);
  const e = data.estado_juego;
  const comun = { modo: sala.modo, yo, tr, nombres, ahora, accion, participo };
  const miembros: Record<number, string[]> = {};
  if (e) for (const u of e.unidades) miembros[u.id] = u.miembros;

  return (
    <div className="space-y-4">
      {error ? <Aviso tipo="error">{error}</Aviso> : null}
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-black">{sala.nombre}</h1>
          <p className="text-xs text-muted">
            {nombreJuego(sala.juego, tr)} · {sala.codigo}
          </p>
        </div>
        {!observador ? (
          <Link href="/juegos" className="btn btn-ghost text-xs">
            {tr('Todas las salas', 'All rooms')}
          </Link>
        ) : null}
      </header>
      {sala.estado === 'espera' || !e ? (
        sala.estado === 'terminada' ? (
          <Aviso tipo="info">{tr('La sala terminó.', 'The room has ended.')}</Aviso>
        ) : (
          <Lobby sala={sala} yo={yo} tr={tr} sinPreguntas={data.sin_preguntas === true} accion={accion} observador={observador} />
        )
      ) : (
        <>
          {e.tipo === 'serpientes' ? <VistaSerpientes estado={e} {...comun} /> : null}
          {e.tipo === 'trivia' ? <VistaTrivia estado={e} {...comun} /> : null}
          {e.tipo === 'carrera' ? <VistaCarrera estado={e} {...comun} /> : null}
          {e.cierre ? <Podio cierre={e.cierre} modo={sala.modo} nombres={nombres} yo={yo} tr={tr} miembros={miembros} /> : null}
        </>
      )}
    </div>
  );
}
