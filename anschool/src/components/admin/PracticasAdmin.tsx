'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/lib/appContext';
import { CALIFICACION_MINIMA_DEFAULT, enlaceVinculacion, rubricaValida, type CriterioRubrica } from '@/lib/practicas';
import { Aviso, Campo, Vacio, useTr } from '@/components/admin/ui';

interface Practica {
  id: string;
  codigo_practica: string;
  titulo: string;
  materia: string;
  tipo: 'estudio' | 'proyecto';
  instrucciones: string;
  calificacion_minima: number;
  estado: 'activa' | 'pausada';
  rubrica: CriterioRubrica[];
  juego: string | null;
  curso: string;
  tema: string;
}

interface Borrador {
  id: string;
  codigo_practica: string;
  titulo: string;
  materia: string;
  curso: string;
  tema: string;
  tipo: 'estudio' | 'proyecto';
  instrucciones: string;
  calificacion_minima: string;
  estado: 'activa' | 'pausada';
  juego: string;
  rubrica: CriterioRubrica[];
}

function vacio(codigo: string): Borrador {
  return { id: '', codigo_practica: codigo, titulo: '', materia: '', curso: '', tema: '', tipo: 'estudio', instrucciones: '', calificacion_minima: String(CALIFICACION_MINIMA_DEFAULT), estado: 'activa', juego: '', rubrica: [] };
}

function desde(p: Practica): Borrador {
  return {
    id: p.id,
    codigo_practica: p.codigo_practica,
    titulo: p.titulo,
    materia: p.materia,
    curso: p.curso,
    tema: p.tema,
    tipo: p.tipo,
    instrucciones: p.instrucciones,
    calificacion_minima: String(p.calificacion_minima),
    estado: p.estado,
    juego: p.juego ?? '',
    rubrica: Array.isArray(p.rubrica) ? p.rubrica : []
  };
}

export default function PracticasAdmin() {
  const tr = useTr();
  const { notify } = useApp();
  const [lista, setLista] = useState<Practica[]>([]);
  const [siguiente, setSiguiente] = useState('PRAC-001');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState<Borrador | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [copiado, setCopiado] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    const r = await apiFetch<{ practicas: Practica[]; siguiente_codigo: string }>('/api/admin/practicas');
    if (r.ok && r.data) {
      setLista(r.data.practicas);
      setSiguiente(r.data.siguiente_codigo);
      setError('');
    } else setError(r.error);
    setCargando(false);
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const cambiar = (patch: Partial<Borrador>) => setForm((f) => (f ? { ...f, ...patch } : f));

  const guardar = async () => {
    if (!form) return;
    const minima = Number(form.calificacion_minima);
    if (!form.titulo.trim() || !form.codigo_practica.trim()) {
      setError(tr('Título y código son obligatorios', 'Title and code are required'));
      return;
    }
    if (!Number.isFinite(minima) || minima < 0 || minima > 10) {
      setError(tr('La calificación mínima va de 0 a 10', 'The minimum grade goes from 0 to 10'));
      return;
    }
    const rubrica = form.tipo === 'proyecto' ? form.rubrica : [];
    const errorRubrica = rubricaValida(rubrica);
    if (errorRubrica) {
      setError(errorRubrica);
      return;
    }
    setGuardando(true);
    const cuerpo = {
      codigo_practica: form.codigo_practica.trim(),
      titulo: form.titulo.trim(),
      materia: form.materia.trim(),
      curso: form.curso.trim(),
      tema: form.tema.trim(),
      tipo: form.tipo,
      instrucciones: form.instrucciones,
      calificacion_minima: minima,
      estado: form.estado,
      juego: form.juego as '' | 'carrera' | 'trivia' | 'serpientes' | 'turista',
      rubrica
    };
    const r = form.id
      ? await apiFetch('/api/admin/practicas', { method: 'PATCH', body: { id: form.id, ...cuerpo } })
      : await apiFetch('/api/admin/practicas', { method: 'POST', body: cuerpo });
    setGuardando(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError('');
    setForm(null);
    notify(tr('Práctica guardada', 'Practice saved'));
    void cargar();
  };

  const cambiarEstado = async (p: Practica) => {
    const r = await apiFetch('/api/admin/practicas', { method: 'PATCH', body: { id: p.id, estado: p.estado === 'activa' ? 'pausada' : 'activa' } });
    if (!r.ok) setError(r.error);
    void cargar();
  };

  const borrar = async (p: Practica) => {
    if (!window.confirm(tr(`¿Eliminar ${p.codigo_practica}? Se borrarán sus entregas.`, `Delete ${p.codigo_practica}? Its submissions will be deleted.`))) return;
    const r = await apiFetch(`/api/admin/practicas?id=${p.id}`, { method: 'DELETE' });
    if (!r.ok) setError(r.error);
    void cargar();
  };

  const copiar = async (p: Practica) => {
    const base = (process.env.NEXT_PUBLIC_ANSCHOOL_URL ?? '').trim() || window.location.origin;
    const url = enlaceVinculacion(base, { curso: p.curso, tema: p.tema, practica: p.codigo_practica });
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(p.id);
      window.setTimeout(() => setCopiado(''), 2000);
      notify(tr('Enlace copiado', 'Link copied'));
    } catch {
      window.prompt(tr('Copia el enlace:', 'Copy the link:'), url);
    }
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-black tracking-tight">{tr('Prácticas', 'Practices')}</h1>
        {!form ? (
          <button type="button" className="btn btn-primary" onClick={() => setForm(vacio(siguiente))}>
            <Plus size={16} aria-hidden="true" />
            {tr('Nueva práctica', 'New practice')}
          </button>
        ) : null}
      </header>
      {error ? <Aviso tipo="error">{error}</Aviso> : null}

      {form ? (
        <section className="card space-y-3 p-4" aria-label={tr('Formulario de práctica', 'Practice form')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo etiqueta={tr('Título', 'Title')}>
              <input className="input w-full" value={form.titulo} maxLength={120} onChange={(e) => cambiar({ titulo: e.target.value })} />
            </Campo>
            <Campo etiqueta={tr('Código de práctica', 'Practice code')}>
              <input className="input w-full" value={form.codigo_practica} maxLength={40} onChange={(e) => cambiar({ codigo_practica: e.target.value })} />
            </Campo>
            <Campo etiqueta={tr('Materia / curso (nombre)', 'Subject / course (name)')}>
              <input className="input w-full" value={form.materia} maxLength={120} onChange={(e) => cambiar({ materia: e.target.value })} />
            </Campo>
            <Campo etiqueta={tr('Tipo', 'Type')}>
              <select className="input w-full" value={form.tipo} onChange={(e) => cambiar({ tipo: e.target.value as 'estudio' | 'proyecto' })}>
                <option value="estudio">{tr('Estudio / gamificada', 'Study / gamified')}</option>
                <option value="proyecto">{tr('Proyecto', 'Project')}</option>
              </select>
            </Campo>
            <Campo etiqueta={tr('Curso (clave para el enlace)', 'Course (link key)')}>
              <input className="input w-full" value={form.curso} maxLength={80} placeholder="gen01" onChange={(e) => cambiar({ curso: e.target.value })} />
            </Campo>
            <Campo etiqueta={tr('Tema (clave para el enlace)', 'Topic (link key)')}>
              <input className="input w-full" value={form.tema} maxLength={80} placeholder="modulo2" onChange={(e) => cambiar({ tema: e.target.value })} />
            </Campo>
            <Campo etiqueta={tr('Calificación mínima (0–10)', 'Minimum grade (0–10)')}>
              <input className="input w-full" type="number" min={0} max={10} step={0.1} value={form.calificacion_minima} onChange={(e) => cambiar({ calificacion_minima: e.target.value })} />
            </Campo>
            <Campo etiqueta={tr('Estado', 'Status')}>
              <select className="input w-full" value={form.estado} onChange={(e) => cambiar({ estado: e.target.value as 'activa' | 'pausada' })}>
                <option value="activa">{tr('Activa', 'Active')}</option>
                <option value="pausada">{tr('Pausada', 'Paused')}</option>
              </select>
            </Campo>
            {form.tipo === 'estudio' ? (
              <Campo etiqueta={tr('Juego vinculado', 'Linked game')}>
                <select className="input w-full" value={form.juego} onChange={(e) => cambiar({ juego: e.target.value })}>
                  <option value="">{tr('Tutoría con IA socrática', 'Socratic AI tutoring')}</option>
                  <option value="carrera">{tr('Carrera de Conocimiento', 'Knowledge Race')}</option>
                  <option value="trivia">Trivia</option>
                  <option value="serpientes">{tr('Serpientes y Escaleras', 'Snakes and Ladders')}</option>
                  <option value="turista">Global Tech Tour</option>
                </select>
              </Campo>
            ) : null}
          </div>
          <Campo etiqueta={tr('Instrucciones / contexto para la IA', 'Instructions / context for the AI')}>
            <textarea className="input min-h-[8rem] w-full" value={form.instrucciones} maxLength={8000} onChange={(e) => cambiar({ instrucciones: e.target.value })} />
          </Campo>

          {form.tipo === 'proyecto' ? (
            <fieldset className="space-y-2">
              <legend className="text-xs font-bold uppercase tracking-wide text-muted">{tr('Rúbrica (pesos suman 100)', 'Rubric (weights sum to 100)')}</legend>
              {form.rubrica.map((r, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    className="input min-w-0 flex-1"
                    aria-label={tr('Criterio', 'Criterion')}
                    value={r.criterio}
                    maxLength={160}
                    onChange={(e) => cambiar({ rubrica: form.rubrica.map((x, j) => (j === i ? { ...x, criterio: e.target.value } : x)) })}
                  />
                  <input
                    className="input w-24"
                    type="number"
                    min={0}
                    max={100}
                    aria-label={tr('Peso', 'Weight')}
                    value={r.peso}
                    onChange={(e) => cambiar({ rubrica: form.rubrica.map((x, j) => (j === i ? { ...x, peso: Number(e.target.value) } : x)) })}
                  />
                  <button type="button" className="btn btn-ghost" aria-label={tr('Quitar criterio', 'Remove criterion')} onClick={() => cambiar({ rubrica: form.rubrica.filter((_, j) => j !== i) })}>
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
              <button type="button" className="btn btn-ghost" onClick={() => cambiar({ rubrica: [...form.rubrica, { criterio: '', peso: 0 }] })}>
                <Plus size={16} aria-hidden="true" />
                {tr('Agregar criterio', 'Add criterion')}
              </button>
            </fieldset>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" disabled={guardando} onClick={() => void guardar()}>
              {guardando ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
              {tr('Guardar', 'Save')}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setForm(null);
                setError('');
              }}
            >
              {tr('Cancelar', 'Cancel')}
            </button>
          </div>
        </section>
      ) : null}

      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm font-bold text-muted">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          {tr('Cargando…', 'Loading…')}
        </div>
      ) : lista.length === 0 ? (
        <Vacio>{tr('Aún no hay prácticas. Crea la primera.', 'No practices yet. Create the first one.')}</Vacio>
      ) : (
        <ul className="space-y-2">
          {lista.map((p) => (
            <li key={p.id} className="card-flat flex flex-wrap items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-black">
                  <span className="mr-2 rounded-md bg-card-2 px-1.5 py-0.5 text-xs">{p.codigo_practica}</span>
                  {p.titulo}
                </p>
                <p className="text-xs text-muted">
                  {p.tipo === 'estudio' ? tr('Estudio', 'Study') : tr('Proyecto', 'Project')} · {p.curso || p.materia || '—'}
                  {p.tema ? ` · ${p.tema}` : ''} · ≥ {p.calificacion_minima}
                </p>
              </div>
              <button type="button" className={`chip ${p.estado === 'activa' ? 'text-emerald-400' : 'text-muted'}`} onClick={() => void cambiarEstado(p)} aria-label={tr('Cambiar estado', 'Change status')}>
                {p.estado === 'activa' ? tr('Activa', 'Active') : tr('Pausada', 'Paused')}
              </button>
              <div className="flex gap-1.5">
                <button type="button" className="btn btn-ghost" onClick={() => void copiar(p)}>
                  {copiado === p.id ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                  <span className="hidden sm:inline">{tr('Copiar enlace de vinculación', 'Copy linking URL')}</span>
                  <span className="sm:hidden">{tr('Enlace', 'Link')}</span>
                </button>
                <button type="button" className="btn btn-ghost" aria-label={tr('Editar', 'Edit')} onClick={() => setForm(desde(p))}>
                  <Pencil size={16} aria-hidden="true" />
                </button>
                <button type="button" className="btn btn-ghost" aria-label={tr('Eliminar', 'Delete')} onClick={() => void borrar(p)}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
