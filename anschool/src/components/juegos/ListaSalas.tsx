'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, LogIn } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/authContext';
import { Aviso, Vacio, useTr } from '@/components/admin/ui';
import type { Juego, Modo } from '@/modules/multi/types';
import { JUEGO_ICONO, nombreJuego, nombreModo } from './tipos';

interface SalaLista {
  id: string;
  codigo: string;
  nombre: string;
  juego: Juego;
  curso: string;
  tema: string;
  modo: Modo;
  max_participantes: number;
  tamano_equipo: number;
  estado: string;
  participantes: number;
  unido: boolean;
  sin_preguntas: boolean;
}

export default function ListaSalas() {
  const tr = useTr();
  const router = useRouter();
  const { configured, loading, user } = useAuth();
  const [salas, setSalas] = useState<SalaLista[] | null>(null);
  const [error, setError] = useState('');
  const [codigo, setCodigo] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    const r = await apiFetch<{ salas: SalaLista[] }>('/api/juego/salas');
    if (r.ok && r.data) {
      setSalas(r.data.salas);
      setError('');
    } else setError(r.error);
  }, []);

  useEffect(() => {
    if (!configured || !user) return;
    void cargar();
    const id = setInterval(() => {
      if (!document.hidden) void cargar();
    }, 4000);
    return () => clearInterval(id);
  }, [configured, user, cargar]);

  const unir = async (clave: string, esCodigo: boolean) => {
    setOcupado(true);
    setError('');
    const r = await apiFetch<{ sala: string }>('/api/juego/accion', { body: esCodigo ? { tipo: 'unirse', codigo: clave } : { tipo: 'unirse', sala: clave } });
    setOcupado(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    router.push(`/juegos/${r.data?.sala ?? clave}`);
  };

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
        <h1 className="text-lg font-black">{tr('Juegos', 'Games')}</h1>
        <p className="text-sm text-muted">
          {!configured
            ? tr('La cuenta en la nube no está configurada en este despliegue.', 'Cloud accounts are not configured in this deployment.')
            : tr('Inicia sesión para ver las salas abiertas.', 'Sign in to see the open rooms.')}
        </p>
        {configured ? (
          <Link href="/entrar" className="btn btn-primary inline-flex">
            {tr('Iniciar sesión', 'Sign in')}
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-xl font-black">{tr('Salas de juego', 'Game rooms')}</h1>
      <form
        className="card flex flex-col gap-2 p-3 sm:flex-row"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (codigo.trim().length >= 4) void unir(codigo.trim(), true);
        }}
      >
        <input
          className="input flex-1 font-mono uppercase tracking-widest"
          value={codigo}
          maxLength={8}
          onChange={(ev) => setCodigo(ev.target.value.toUpperCase())}
          placeholder={tr('Código de sala', 'Room code')}
          aria-label={tr('Código de sala', 'Room code')}
        />
        <button type="submit" disabled={ocupado || codigo.trim().length < 4} className="btn btn-primary">
          <LogIn size={16} aria-hidden="true" />
          {tr('Unirme con código', 'Join with code')}
        </button>
      </form>
      {error ? <Aviso tipo="error">{error}</Aviso> : null}
      {salas === null ? (
        <Vacio>{tr('Buscando salas…', 'Looking for rooms…')}</Vacio>
      ) : salas.length === 0 ? (
        <Vacio>{tr('No hay salas abiertas. Pide a tu docente que cree una.', 'No open rooms. Ask your teacher to create one.')}</Vacio>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {salas.map((s) => {
            const llena = s.participantes >= s.max_participantes;
            return (
              <li key={s.id} className="card space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-2xl" aria-hidden="true">
                      {JUEGO_ICONO[s.juego]}
                    </p>
                    <h2 className="font-black">{s.nombre}</h2>
                    <p className="text-xs text-muted">
                      {nombreJuego(s.juego, tr)} · {nombreModo(s.modo, tr)}
                      {s.modo !== 'individual' ? ` (${s.tamano_equipo})` : ''}
                    </p>
                    <p className="text-xs text-muted">
                      {s.curso}
                      {s.tema ? ` / ${s.tema}` : ''}
                    </p>
                  </div>
                  <span className="chip font-mono">{s.codigo}</span>
                </div>
                <p className="text-sm font-bold">
                  {s.participantes}/{s.max_participantes} {tr('jugadores', 'players')}
                  {s.estado === 'en_juego' ? <span className="ml-2 text-accent">{tr('En juego', 'In play')}</span> : null}
                </p>
                {s.sin_preguntas ? (
                  <Aviso tipo="error">{tr('Esta sala aún no tiene preguntas en el banco.', 'This room has no questions in the bank yet.')}</Aviso>
                ) : null}
                {s.unido ? (
                  <Link href={`/juegos/${s.id}`} className="btn btn-primary w-full">
                    {tr('Entrar', 'Enter')}
                  </Link>
                ) : (
                  <button type="button" disabled={ocupado || llena || s.estado !== 'espera'} onClick={() => void unir(s.id, false)} className="btn btn-primary w-full">
                    {llena ? tr('Sala llena', 'Room full') : tr('Unirme', 'Join')}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
