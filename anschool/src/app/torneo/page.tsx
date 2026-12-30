'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, Trophy } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/lib/appContext';
import { useAuth } from '@/lib/authContext';
import { pick } from '@/lib/i18n';
import { cuentaRegresiva } from '@/lib/torneo';
import Avatar from '@/components/Avatar';

interface Datos {
  liga: { id: string; nombre: string; modo: string; inicia: string; termina: string } | null;
  ahora: string;
  modo_dia: { modo: string; esJefe: boolean; multiplicador: number } | null;
  ranking: Array<{ puesto: number; nombre: string; avatar: string; puntos: number; yo: boolean }>;
  tu: { puesto: number; puntos: number } | null;
  participantes?: number;
  premios_definidos: Array<{ id: string; puesto: number; puntaje_minimo: number | null; tipo: string; descripcion: string; valor: string }>;
  mis_premios: Array<{ id: string; puesto: number; tipo: string; descripcion: string; valor: string; estado: string; codigo: string | null }>;
}

export default function TorneoPage() {
  const { lang } = useApp();
  const { configured, loading, user } = useAuth();
  const tr = (es: string, en: string) => pick(lang, { es, en });
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState('');
  const [desfase, setDesfase] = useState(0);
  const [reloj, setReloj] = useState(0);

  const cargar = useCallback(async () => {
    const r = await apiFetch<Datos>('/api/torneo');
    if (r.ok && r.data) {
      setDatos(r.data);
      setDesfase(Date.parse(r.data.ahora) - Date.now());
      setError('');
    } else setError(r.error);
  }, []);

  useEffect(() => {
    if (loading || !user) return;
    void cargar();
    const id = window.setInterval(() => void cargar(), 30000);
    return () => window.clearInterval(id);
  }, [loading, user, cargar]);

  useEffect(() => {
    const id = window.setInterval(() => setReloj((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center gap-2 text-sm font-bold text-muted">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" />
        {tr('Cargando…', 'Loading…')}
      </div>
    );
  }

  if (!configured || !user) {
    return (
      <div className="card mx-auto max-w-md space-y-3 p-6 text-center">
        <Trophy className="mx-auto text-muted" size={32} aria-hidden="true" />
        <p className="text-sm text-muted">{configured ? tr('Inicia sesión para ver el torneo de la semana.', 'Sign in to see this week’s tournament.') : tr('El torneo requiere la cuenta en la nube, que no está configurada.', 'The tournament needs the cloud account, which is not configured.')}</p>
        {configured ? (
          <Link href="/entrar" className="btn btn-primary inline-flex">
            {tr('Iniciar sesión', 'Sign in')}
          </Link>
        ) : null}
      </div>
    );
  }

  const cuenta = datos?.liga && reloj >= 0 ? cuentaRegresiva(new Date(Date.now() + desfase), new Date(datos.liga.termina)) : null;
  const nombresModo: Record<string, string> = {
    puntos: tr('Liga por puntos', 'Points league'),
    duelo: tr('Duelo relámpago 1v1', 'Lightning duel 1v1'),
    jefe: tr('Jefe final del viernes', 'Friday final boss')
  };
  const etiquetaPremio = (puesto: number, min: number | null) => (puesto > 0 ? `${puesto}.º` : `≥ ${min ?? 0} pts`);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight">
        <Trophy size={24} className="text-accent" aria-hidden="true" />
        {tr('Torneo de la semana', 'Tournament of the week')}
      </h1>
      {error ? (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      ) : null}
      {!datos ? (
        !error ? (
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin text-muted" aria-hidden="true" />
          </div>
        ) : null
      ) : !datos.liga ? (
        <p className="card-flat p-4 text-center text-sm text-muted">{tr('No hay una liga activa en este momento.', 'There is no active league right now.')}</p>
      ) : (
        <>
          <section className="card space-y-2 p-4">
            <p className="font-black">{datos.liga.nombre}</p>
            {cuenta ? (
              <p className="text-sm" aria-live="off">
                {cuenta.terminado
                  ? tr('La semana terminó.', 'The week is over.')
                  : `${tr('Termina en', 'Ends in')} ${cuenta.dias}d ${String(cuenta.horas).padStart(2, '0')}h ${String(cuenta.minutos).padStart(2, '0')}m ${String(cuenta.segundos).padStart(2, '0')}s`}
              </p>
            ) : null}
            {datos.modo_dia ? (
              <p className="text-sm">
                <span className="chip mr-2">{nombresModo[datos.modo_dia.modo] ?? datos.modo_dia.modo}</span>
                {datos.modo_dia.esJefe ? tr(`Hoy los puntos valen ×${datos.modo_dia.multiplicador}`, `Today points are worth ×${datos.modo_dia.multiplicador}`) : tr('Modo de hoy', 'Today’s mode')}
              </p>
            ) : null}
            <p className="text-sm font-bold">
              {datos.tu
                ? tr(`Tu puesto: ${datos.tu.puesto}.º con ${datos.tu.puntos} pts`, `Your place: ${datos.tu.puesto} with ${datos.tu.puntos} pts`)
                : tr('Aún no tienes puntos esta semana. ¡Practica para entrar al ranking!', 'You have no points this week yet. Practice to join the ranking!')}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-black">{tr('Ranking', 'Ranking')}</h2>
            {datos.ranking.length === 0 ? (
              <p className="card-flat p-4 text-center text-sm text-muted">{tr('Nadie tiene puntos todavía.', 'Nobody has points yet.')}</p>
            ) : (
              <ol className="card-flat divide-y divide-line">
                {datos.ranking.map((f, i) => (
                  <li key={i} className={`flex items-center gap-3 p-2.5 text-sm ${f.yo ? 'bg-card-2 font-black' : ''}`}>
                    <span className="w-8 text-center font-black">{f.puesto}</span>
                    <Avatar value={f.avatar} size={24} />
                    <span className="min-w-0 flex-1 truncate">
                      {f.nombre}
                      {f.yo ? ` (${tr('tú', 'you')})` : ''}
                    </span>
                    <span className="font-black">{f.puntos}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}

      {datos && datos.premios_definidos.length > 0 ? (
        <section className="space-y-2">
          <h2 className="font-black">{tr('Premios', 'Prizes')}</h2>
          <ul className="space-y-1.5">
            {datos.premios_definidos.map((p) => (
              <li key={p.id} className="card-flat flex items-center gap-2 p-2.5 text-sm">
                <span className="chip font-black">{etiquetaPremio(p.puesto, p.puntaje_minimo)}</span>
                <span className="min-w-0 flex-1">
                  {p.descripcion}
                  {p.valor ? ` · ${p.valor}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {datos && datos.mis_premios.length > 0 ? (
        <section className="space-y-2">
          <h2 className="font-black">{tr('Mis premios', 'My prizes')}</h2>
          <ul className="space-y-1.5">
            {datos.mis_premios.map((p) => (
              <li key={p.id} className="card flex flex-wrap items-center gap-2 p-3 text-sm">
                <span className="chip font-black">{p.puesto}.º</span>
                <span className="min-w-0 flex-1">{p.descripcion}</span>
                {p.codigo ? <span className="font-mono text-xs font-black">{p.codigo}</span> : <span className="chip">{tr('En revisión', 'Under review')}</span>}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
