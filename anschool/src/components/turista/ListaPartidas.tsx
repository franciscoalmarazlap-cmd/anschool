'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { HelpCircle, Loader2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/authContext';
import { Aviso, Vacio, useTr } from '@/components/admin/ui';
import Estilos from './Estilos';
import Tutorial from './Tutorial';

interface Item {
  id: string;
  nombre: string;
  estado: string;
  curso: string;
  tema: string;
  modo: string;
  maxParticipantes: number;
  jugadores: number;
  unido: boolean;
  sinPreguntas: boolean;
  termina: string | null;
}

export default function ListaPartidas() {
  const tr = useTr();
  const { configured, loading, user } = useAuth();
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState('');
  const [tuto, setTuto] = useState(false);

  const cargar = useCallback(async () => {
    const r = await apiFetch<{ partidas: Item[] }>('/api/turista/partidas');
    if (r.ok && r.data) {
      setItems(r.data.partidas);
      setError('');
    } else setError(r.error);
  }, []);

  useEffect(() => {
    if (!configured || !user) return;
    void cargar();
    const id = setInterval(() => {
      if (!document.hidden) void cargar();
    }, 5000);
    return () => clearInterval(id);
  }, [configured, user, cargar]);

  if (loading) return <Loader2 className="mx-auto mt-10 animate-spin" aria-label="Loading" />;
  if (!configured || !user) {
    return (
      <div className="card mx-auto max-w-md space-y-3 p-6 text-center">
        <h1 className="text-lg font-black">Global Tech Tour</h1>
        <p className="text-sm text-muted">{!configured ? tr('La cuenta en la nube no está configurada en este despliegue.', 'Cloud accounts are not configured in this deployment.') : tr('Inicia sesión para jugar.', 'Sign in to play.')}</p>
        {configured ? (
          <Link href="/entrar" className="btn btn-primary inline-flex">
            {tr('Iniciar sesión', 'Sign in')}
          </Link>
        ) : null}
      </div>
    );
  }
  return (
    <div className="tt-root mx-auto max-w-3xl space-y-4">
      <Estilos />
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <h1 className="text-2xl font-black text-emerald-300">🌍 Turista Mundial Empresarial</h1>
          <p className="text-sm text-muted">Global Tech Tour</p>
        </div>
        <button type="button" className="btn btn-ghost !px-2" onClick={() => setTuto(true)} aria-label={tr('Tutorial', 'Tutorial')}>
          <HelpCircle size={18} aria-hidden="true" />
        </button>
      </div>
      {error ? <Aviso tipo="error">{error}</Aviso> : null}
      {items === null && !error ? <Loader2 className="mx-auto animate-spin" aria-label="Loading" /> : null}
      {items && items.length === 0 ? <Vacio>{tr('No hay partidas abiertas. Pide al administrador que cree una.', 'No open games. Ask the administrator to create one.')}</Vacio> : null}
      <ul className="space-y-2">
        {(items ?? []).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-500/25 bg-[#080808] p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-black">{p.nombre}</p>
              <p className="text-xs text-slate-400">
                {p.curso}
                {p.tema ? ` · ${p.tema}` : ''} · {p.jugadores}/{p.maxParticipantes} · {p.estado === 'espera' ? tr('En espera', 'Waiting') : p.estado === 'en_juego' ? tr('En juego', 'Playing') : tr('Terminada', 'Finished')}
                {p.sinPreguntas ? ` · ${tr('sin preguntas', 'no questions')}` : ''}
              </p>
            </div>
            <Link href={`/turista/${p.id}`} className="btn btn-primary">
              {p.unido ? tr('Continuar', 'Continue') : tr('Entrar', 'Join')}
            </Link>
          </li>
        ))}
      </ul>
      {tuto ? <Tutorial onCerrar={() => setTuto(false)} /> : null}
    </div>
  );
}
