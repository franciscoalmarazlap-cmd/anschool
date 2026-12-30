'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Aviso, Vacio, fechaCorta, useTr } from '@/components/admin/ui';
import { useApp } from '@/lib/appContext';
import Avatar from '@/components/Avatar';

interface Alumno {
  id: string;
  nombre: string;
  id_alumno: string | null;
  avatar: string;
  nivel: string;
  idioma: string;
  visto_en: string | null;
  conectado: boolean;
}

export default function AlumnosAdmin() {
  const tr = useTr();
  const { lang } = useApp();
  const [alumnos, setAlumnos] = useState<Alumno[]>([]);
  const [conectados, setConectados] = useState(0);
  const [q, setQ] = useState('');
  const [soloConectados, setSoloConectados] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (soloConectados) p.set('conectados', '1');
    const r = await apiFetch<{ alumnos: Alumno[]; conectados: number }>(`/api/admin/alumnos?${p.toString()}`);
    if (r.ok && r.data) {
      setAlumnos(r.data.alumnos);
      setConectados(r.data.conectados);
      setError('');
    } else setError(r.error);
    setCargando(false);
  }, [q, soloConectados]);

  useEffect(() => {
    const id = window.setTimeout(() => void cargar(), 250);
    return () => window.clearTimeout(id);
  }, [cargar]);

  useEffect(() => {
    const id = window.setInterval(() => void cargar(), 30000);
    return () => window.clearInterval(id);
  }, [cargar]);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-black tracking-tight">{tr('Alumnos y conectados', 'Students and online')}</h1>
          <p className="text-sm text-muted">
            {tr(`${conectados} conectados ahora`, `${conectados} online now`)} · {tr(`${alumnos.length} en la lista`, `${alumnos.length} listed`)}
          </p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={() => void cargar()}>
          <RefreshCw size={16} aria-hidden="true" />
          {tr('Actualizar', 'Refresh')}
        </button>
      </header>
      {error ? <Aviso tipo="error">{error}</Aviso> : null}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[14rem] flex-1">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input className="input w-full pl-8" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Nombre o ID An_XXXXX', 'Name or ID An_XXXXX')} aria-label={tr('Buscar alumno', 'Search student')} />
        </div>
        <label className="flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={soloConectados} onChange={(e) => setSoloConectados(e.target.checked)} />
          {tr('Solo conectados', 'Online only')}
        </label>
      </div>
      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm font-bold text-muted">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          {tr('Cargando…', 'Loading…')}
        </div>
      ) : alumnos.length === 0 ? (
        <Vacio>{tr('No hay alumnos con ese criterio.', 'No students match.')}</Vacio>
      ) : (
        <div className="card-flat overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="p-3">{tr('Alumno', 'Student')}</th>
                <th className="p-3">ID</th>
                <th className="p-3">{tr('Nivel', 'Level')}</th>
                <th className="p-3">{tr('Estado', 'Status')}</th>
                <th className="p-3">{tr('Visto', 'Last seen')}</th>
              </tr>
            </thead>
            <tbody>
              {alumnos.map((a) => (
                <tr key={a.id} className="border-t border-line">
                  <td className="p-3 font-bold">
                    <Avatar value={a.avatar} size={24} className="mr-2 align-middle" />
                    {a.nombre}
                  </td>
                  <td className="p-3 font-mono text-xs">{a.id_alumno ?? '—'}</td>
                  <td className="p-3">{a.nivel || '—'}</td>
                  <td className="p-3">
                    <span className={`chip ${a.conectado ? 'text-emerald-400' : 'text-muted'}`}>{a.conectado ? tr('Conectado', 'Online') : tr('Desconectado', 'Offline')}</span>
                  </td>
                  <td className="p-3 text-xs text-muted">{fechaCorta(a.visto_en, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
