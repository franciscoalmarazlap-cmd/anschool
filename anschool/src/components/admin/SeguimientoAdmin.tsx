'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, ExternalLink, Loader2, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/lib/appContext';
import { etiquetaEstado } from '@/lib/practicas';
import { Aviso, Vacio, fechaCorta, useTr } from '@/components/admin/ui';
import Avatar from '@/components/Avatar';

interface Fila {
  id: string;
  estado: string;
  categoria: string;
  calificacion: number | null;
  enlace: string;
  texto: string;
  retroalimentacion: string;
  puntaje_juego: number;
  actualizado_en: string;
  practica: { codigo_practica: string; titulo: string; curso: string; tipo: string; calificacion_minima: number } | null;
  alumno: { nombre: string; id_alumno: string | null; avatar: string } | null;
}

interface PracticaMin {
  codigo_practica: string;
  titulo: string;
  curso: string;
}

function enlaceSeguro(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

export default function SeguimientoAdmin() {
  const tr = useTr();
  const { lang, notify } = useApp();
  const [filas, setFilas] = useState<Fila[]>([]);
  const [practicas, setPracticas] = useState<PracticaMin[]>([]);
  const [fPractica, setFPractica] = useState('');
  const [fCurso, setFCurso] = useState('');
  const [fEstado, setFEstado] = useState('');
  const [q, setQ] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [revisando, setRevisando] = useState<string | null>(null);
  const [nota, setNota] = useState('');
  const [retro, setRetro] = useState('');

  const cargar = useCallback(async () => {
    const p = new URLSearchParams();
    if (fPractica) p.set('practica', fPractica);
    if (fCurso.trim()) p.set('curso', fCurso.trim());
    if (fEstado) p.set('estado', fEstado);
    if (q.trim()) p.set('q', q.trim());
    const r = await apiFetch<{ filas: Fila[]; practicas: PracticaMin[] }>(`/api/admin/seguimiento?${p.toString()}`);
    if (r.ok && r.data) {
      setFilas(r.data.filas);
      if (!fPractica && !fCurso) setPracticas(r.data.practicas);
      setError('');
    } else setError(r.error);
    setCargando(false);
  }, [fPractica, fCurso, fEstado, q]);

  useEffect(() => {
    const id = window.setTimeout(() => void cargar(), 250);
    return () => window.clearTimeout(id);
  }, [cargar]);

  const abrirRevision = (f: Fila) => {
    setRevisando(f.id);
    setNota(f.calificacion === null ? '' : String(f.calificacion));
    setRetro(f.retroalimentacion);
  };

  const enviarRevision = async (f: Fila) => {
    const n = Number(nota);
    if (!Number.isFinite(n) || n < 0 || n > 10) {
      setError(tr('La calificación va de 0 a 10', 'The grade goes from 0 to 10'));
      return;
    }
    const r = await apiFetch('/api/admin/seguimiento', { method: 'PATCH', body: { id: f.id, calificacion: n, retroalimentacion: retro } });
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError('');
    setRevisando(null);
    notify(tr('Revisión guardada', 'Review saved'));
    void cargar();
  };

  const estadoTexto = (f: Fila): string => {
    const e = etiquetaEstado(f.estado, f.practica ? Number(f.practica.calificacion_minima) : undefined);
    return lang === 'en' ? e.en : e.es;
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black tracking-tight">{tr('Seguimiento y calificaciones', 'Tracking and grades')}</h1>
      {error ? <Aviso tipo="error">{error}</Aviso> : null}
      <section className="card-flat grid gap-2 p-3 sm:grid-cols-4" aria-label={tr('Filtros', 'Filters')}>
        <select className="input" value={fPractica} onChange={(e) => setFPractica(e.target.value)} aria-label={tr('Práctica', 'Practice')}>
          <option value="">{tr('Todas las prácticas', 'All practices')}</option>
          {practicas.map((p) => (
            <option key={p.codigo_practica} value={p.codigo_practica}>
              {p.codigo_practica} · {p.titulo}
            </option>
          ))}
        </select>
        <input className="input" value={fCurso} onChange={(e) => setFCurso(e.target.value)} placeholder={tr('Curso', 'Course')} aria-label={tr('Curso', 'Course')} />
        <select className="input" value={fEstado} onChange={(e) => setFEstado(e.target.value)} aria-label={tr('Estado', 'Status')}>
          <option value="">{tr('Todos los estados', 'All statuses')}</option>
          <option value="en_progreso">{tr('En progreso', 'In progress')}</option>
          <option value="enviado">{tr('Enviado', 'Submitted')}</option>
          <option value="aprobado">{tr('Aprobado', 'Passed')}</option>
          <option value="reprobado">{tr('No aprobado', 'Not passed')}</option>
        </select>
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input className="input w-full pl-8" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Nombre o An_XXXXX', 'Name or An_XXXXX')} aria-label={tr('Buscar alumno', 'Search student')} />
        </div>
      </section>

      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm font-bold text-muted">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          {tr('Cargando…', 'Loading…')}
        </div>
      ) : filas.length === 0 ? (
        <Vacio>{tr('Sin resultados.', 'No results.')}</Vacio>
      ) : (
        <ul className="space-y-2">
          {filas.map((f) => {
            const url = f.enlace ? enlaceSeguro(f.enlace) : null;
            return (
              <li key={f.id} className="card-flat space-y-2 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Avatar value={f.alumno?.avatar} size={24} />
                  <p className="font-black">{f.alumno?.nombre ?? '—'}</p>
                  <span className="font-mono text-xs text-muted">{f.alumno?.id_alumno ?? ''}</span>
                  <span className={`chip ml-auto ${f.categoria === 'aprobado' ? 'text-emerald-400' : f.categoria === 'reprobado' ? 'text-red-400' : ''}`}>{estadoTexto(f)}</span>
                </div>
                <p className="text-sm text-muted">
                  {f.practica ? `${f.practica.codigo_practica} · ${f.practica.titulo}` : '—'} · {tr('Calificación', 'Grade')}: {f.calificacion ?? '—'} · {tr('Puntaje juego', 'Game score')}: {f.puntaje_juego} · {fechaCorta(f.actualizado_en, lang)}
                </p>
                {url ? (
                  <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-sm font-bold text-accent underline">
                    <ExternalLink size={14} aria-hidden="true" />
                    {f.enlace}
                  </a>
                ) : f.enlace ? (
                  <p className="break-all text-sm text-muted">{f.enlace}</p>
                ) : null}
                {f.texto ? <p className="whitespace-pre-wrap rounded-xl bg-card-2 p-2 text-sm">{f.texto}</p> : null}
                {f.retroalimentacion && revisando !== f.id ? <p className="text-sm italic text-muted">“{f.retroalimentacion}”</p> : null}
                {f.practica?.tipo === 'proyecto' ? (
                  revisando === f.id ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <input className="input w-28" type="number" min={0} max={10} step={0.1} value={nota} onChange={(e) => setNota(e.target.value)} aria-label={tr('Calificación 0–10', 'Grade 0–10')} />
                        <button type="button" className="btn btn-primary" onClick={() => void enviarRevision(f)}>
                          <Check size={16} aria-hidden="true" />
                          {tr('Guardar revisión', 'Save review')}
                        </button>
                        <button type="button" className="btn btn-ghost" onClick={() => setRevisando(null)}>
                          {tr('Cancelar', 'Cancel')}
                        </button>
                      </div>
                      <textarea className="input min-h-[5rem] w-full" value={retro} maxLength={4000} onChange={(e) => setRetro(e.target.value)} placeholder={tr('Retroalimentación para el alumno', 'Feedback for the student')} />
                    </div>
                  ) : (
                    <button type="button" className="btn btn-ghost" onClick={() => abrirRevision(f)}>
                      {tr('Revisar proyecto', 'Review project')}
                    </button>
                  )
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
