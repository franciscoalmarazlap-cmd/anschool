'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/lib/appContext';
import { parsearImportacion, validarPregunta, type DificultadBanco } from '@/lib/bancoPreguntas';
import { Aviso, Campo, DIFICULTADES, Vacio, useTr } from '@/components/admin/ui';

interface Pregunta {
  id: string;
  curso: string;
  tema: string;
  dificultad: DificultadBanco;
  enunciado: string;
  opciones: string[];
  correcta: number;
  explicacion: string;
  activa: boolean;
}

interface Borrador {
  id: string;
  curso: string;
  tema: string;
  dificultad: DificultadBanco;
  enunciado: string;
  opciones: string[];
  correcta: number;
  explicacion: string;
}

const NUEVA: Borrador = { id: '', curso: '', tema: '', dificultad: 'media', enunciado: '', opciones: ['', '', '', ''], correcta: 0, explicacion: '' };

const EJEMPLO = `[
  {
    "curso": "gen01",
    "tema": "modulo2",
    "dificultad": "facil",
    "enunciado": "¿Qué es un modelo de lenguaje?",
    "opciones": ["Un predictor de texto", "Una hoja de cálculo", "Un navegador"],
    "correcta": 0,
    "explicacion": "Predice la siguiente palabra."
  }
]`;

export default function BancoAdmin() {
  const tr = useTr();
  const { lang, notify } = useApp();
  const [preguntas, setPreguntas] = useState<Pregunta[]>([]);
  const [cursos, setCursos] = useState<string[]>([]);
  const [temas, setTemas] = useState<string[]>([]);
  const [fCurso, setFCurso] = useState('');
  const [fTema, setFTema] = useState('');
  const [fDif, setFDif] = useState('');
  const [fQ, setFQ] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState<Borrador | null>(null);
  const [importando, setImportando] = useState(false);
  const [json, setJson] = useState('');
  const [impCurso, setImpCurso] = useState('');
  const [impTema, setImpTema] = useState('');
  const [impDif, setImpDif] = useState('');
  const [resumen, setResumen] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    const p = new URLSearchParams();
    if (fCurso) p.set('curso', fCurso);
    if (fTema) p.set('tema', fTema);
    if (fDif) p.set('dificultad', fDif);
    if (fQ.trim()) p.set('q', fQ.trim());
    const r = await apiFetch<{ preguntas: Pregunta[]; cursos: string[]; temas: string[] }>(`/api/admin/preguntas?${p.toString()}`);
    if (r.ok && r.data) {
      setPreguntas(r.data.preguntas);
      setCursos(r.data.cursos);
      setTemas(r.data.temas);
      setError('');
    } else setError(r.error);
    setCargando(false);
  }, [fCurso, fTema, fDif, fQ]);

  useEffect(() => {
    const id = window.setTimeout(() => void cargar(), 250);
    return () => window.clearTimeout(id);
  }, [cargar]);

  const guardar = async () => {
    if (!form) return;
    const opciones = form.opciones.map((o) => o.trim()).filter(Boolean);
    const correctaTexto = form.opciones[form.correcta]?.trim();
    const correcta = correctaTexto ? opciones.indexOf(correctaTexto) : -1;
    const candidata = { curso: form.curso.trim(), tema: form.tema.trim(), dificultad: form.dificultad, enunciado: form.enunciado.trim(), opciones, correcta, explicacion: form.explicacion.trim() };
    const msg = validarPregunta(candidata);
    if (msg) {
      setError(msg);
      return;
    }
    const r = form.id
      ? await apiFetch('/api/admin/preguntas', { method: 'PATCH', body: { id: form.id, ...candidata } })
      : await apiFetch('/api/admin/preguntas', { method: 'POST', body: candidata });
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError('');
    setForm(null);
    notify(tr('Pregunta guardada', 'Question saved'));
    void cargar();
  };

  const alternar = async (p: Pregunta) => {
    const r = await apiFetch('/api/admin/preguntas', { method: 'PATCH', body: { id: p.id, activa: !p.activa } });
    if (!r.ok) setError(r.error);
    void cargar();
  };

  const borrar = async (p: Pregunta) => {
    if (!window.confirm(tr('¿Eliminar esta pregunta?', 'Delete this question?'))) return;
    const r = await apiFetch(`/api/admin/preguntas?id=${p.id}`, { method: 'DELETE' });
    if (!r.ok) setError(r.error);
    void cargar();
  };

  const importar = async () => {
    const defaults = { curso: impCurso.trim() || undefined, tema: impTema.trim() || undefined, dificultad: (impDif || undefined) as DificultadBanco | undefined };
    const previo = parsearImportacion(json, defaults);
    if (previo.error) {
      setError(previo.error);
      return;
    }
    const buenas = previo.items.filter((i) => i.ok).length;
    if (buenas === 0) {
      setError(tr('Ninguna pregunta es válida', 'No question is valid'));
      return;
    }
    const datos: unknown = JSON.parse(json);
    const lista: unknown[] = Array.isArray(datos) ? datos : (datos as { preguntas: unknown[] }).preguntas;
    const r = await apiFetch<{ insertadas: number; errores: Array<{ indice: number; error: string }> }>('/api/admin/preguntas', {
      method: 'POST',
      body: { preguntas: lista, ...defaults }
    });
    if (!r.ok || !r.data) {
      setError(r.error);
      return;
    }
    setError('');
    const fallos = r.data.errores.map((e) => `#${e.indice + 1}: ${e.error}`).join(' · ');
    setResumen(tr(`Importadas ${r.data.insertadas}. ${fallos ? `Con error: ${fallos}` : ''}`, `Imported ${r.data.insertadas}. ${fallos ? `Errors: ${fallos}` : ''}`));
    if (r.data.errores.length === 0) setJson('');
    void cargar();
  };

  const cambiarOpcion = (i: number, v: string) => setForm((f) => (f ? { ...f, opciones: f.opciones.map((o, j) => (j === i ? v : o)) } : f));

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-black tracking-tight">{tr('Banco de preguntas', 'Question bank')}</h1>
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => setImportando((v) => !v)}>
            <Upload size={16} aria-hidden="true" />
            {tr('Importar JSON', 'Import JSON')}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setForm({ ...NUEVA, curso: fCurso, tema: fTema })}>
            <Plus size={16} aria-hidden="true" />
            {tr('Nueva', 'New')}
          </button>
        </div>
      </header>
      {error ? <Aviso tipo="error">{error}</Aviso> : null}
      {resumen ? <Aviso tipo="ok">{resumen}</Aviso> : null}

      {importando ? (
        <section className="card space-y-3 p-4" aria-label={tr('Importación', 'Import')}>
          <p className="text-sm text-muted">
            {tr('Pega una lista JSON (máx. 200). Curso, tema y dificultad vacíos se rellenan con los valores de abajo.', 'Paste a JSON list (max 200). Empty course, topic and difficulty are filled with the values below.')}
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Campo etiqueta={tr('Curso por defecto', 'Default course')}>
              <input className="input w-full" value={impCurso} onChange={(e) => setImpCurso(e.target.value)} />
            </Campo>
            <Campo etiqueta={tr('Tema por defecto', 'Default topic')}>
              <input className="input w-full" value={impTema} onChange={(e) => setImpTema(e.target.value)} />
            </Campo>
            <Campo etiqueta={tr('Dificultad por defecto', 'Default difficulty')}>
              <select className="input w-full" value={impDif} onChange={(e) => setImpDif(e.target.value)}>
                <option value="">—</option>
                {DIFICULTADES.map((d) => (
                  <option key={d.valor} value={d.valor}>
                    {lang === 'en' ? d.en : d.es}
                  </option>
                ))}
              </select>
            </Campo>
          </div>
          <textarea className="input min-h-[10rem] w-full font-mono text-xs" value={json} placeholder={EJEMPLO} onChange={(e) => setJson(e.target.value)} aria-label="JSON" />
          <button type="button" className="btn btn-primary" disabled={!json.trim()} onClick={() => void importar()}>
            <Upload size={16} aria-hidden="true" />
            {tr('Importar', 'Import')}
          </button>
        </section>
      ) : null}

      {form ? (
        <section className="card space-y-3 p-4" aria-label={tr('Formulario de pregunta', 'Question form')}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Campo etiqueta={tr('Curso', 'Course')}>
              <input className="input w-full" list="bancos-cursos" value={form.curso} maxLength={80} onChange={(e) => setForm({ ...form, curso: e.target.value })} />
            </Campo>
            <Campo etiqueta={tr('Tema', 'Topic')}>
              <input className="input w-full" list="bancos-temas" value={form.tema} maxLength={80} onChange={(e) => setForm({ ...form, tema: e.target.value })} />
            </Campo>
            <Campo etiqueta={tr('Dificultad', 'Difficulty')}>
              <select className="input w-full" value={form.dificultad} onChange={(e) => setForm({ ...form, dificultad: e.target.value as DificultadBanco })}>
                {DIFICULTADES.map((d) => (
                  <option key={d.valor} value={d.valor}>
                    {lang === 'en' ? d.en : d.es}
                  </option>
                ))}
              </select>
            </Campo>
          </div>
          <Campo etiqueta={tr('Enunciado', 'Question')}>
            <textarea className="input min-h-[5rem] w-full" value={form.enunciado} maxLength={1000} onChange={(e) => setForm({ ...form, enunciado: e.target.value })} />
          </Campo>
          <fieldset className="space-y-2">
            <legend className="text-xs font-bold uppercase tracking-wide text-muted">{tr('Opciones (marca la correcta)', 'Options (mark the correct one)')}</legend>
            {form.opciones.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="radio" name="correcta" checked={form.correcta === i} onChange={() => setForm({ ...form, correcta: i })} aria-label={tr(`Correcta: opción ${i + 1}`, `Correct: option ${i + 1}`)} />
                <input className="input min-w-0 flex-1" value={o} maxLength={300} onChange={(e) => cambiarOpcion(i, e.target.value)} aria-label={tr(`Opción ${i + 1}`, `Option ${i + 1}`)} />
              </div>
            ))}
            {form.opciones.length < 6 ? (
              <button type="button" className="btn btn-ghost" onClick={() => setForm({ ...form, opciones: [...form.opciones, ''] })}>
                <Plus size={16} aria-hidden="true" />
                {tr('Agregar opción', 'Add option')}
              </button>
            ) : null}
          </fieldset>
          <Campo etiqueta={tr('Explicación', 'Explanation')}>
            <textarea className="input w-full" value={form.explicacion} maxLength={1000} onChange={(e) => setForm({ ...form, explicacion: e.target.value })} />
          </Campo>
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary" onClick={() => void guardar()}>
              <Check size={16} aria-hidden="true" />
              {tr('Guardar', 'Save')}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>
              {tr('Cancelar', 'Cancel')}
            </button>
          </div>
        </section>
      ) : null}

      <datalist id="bancos-cursos">
        {cursos.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <datalist id="bancos-temas">
        {temas.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      <section className="card-flat grid gap-2 p-3 sm:grid-cols-4" aria-label={tr('Filtros', 'Filters')}>
        <select className="input" value={fCurso} onChange={(e) => setFCurso(e.target.value)} aria-label={tr('Curso', 'Course')}>
          <option value="">{tr('Todos los cursos', 'All courses')}</option>
          {cursos.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select className="input" value={fTema} onChange={(e) => setFTema(e.target.value)} aria-label={tr('Tema', 'Topic')}>
          <option value="">{tr('Todos los temas', 'All topics')}</option>
          {temas.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select className="input" value={fDif} onChange={(e) => setFDif(e.target.value)} aria-label={tr('Dificultad', 'Difficulty')}>
          <option value="">{tr('Toda dificultad', 'Any difficulty')}</option>
          {DIFICULTADES.map((d) => (
            <option key={d.valor} value={d.valor}>
              {lang === 'en' ? d.en : d.es}
            </option>
          ))}
        </select>
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input className="input w-full pl-8" value={fQ} onChange={(e) => setFQ(e.target.value)} placeholder={tr('Buscar enunciado', 'Search question')} aria-label={tr('Buscar', 'Search')} />
        </div>
      </section>

      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm font-bold text-muted">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          {tr('Cargando…', 'Loading…')}
        </div>
      ) : preguntas.length === 0 ? (
        <Vacio>{tr('No hay preguntas con esos filtros.', 'No questions match those filters.')}</Vacio>
      ) : (
        <ul className="space-y-2">
          {preguntas.map((p) => (
            <li key={p.id} className={`card-flat space-y-1 p-3 ${p.activa ? '' : 'opacity-60'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip">{p.curso}</span>
                {p.tema ? <span className="chip">{p.tema}</span> : null}
                <span className="chip">{(DIFICULTADES.find((d) => d.valor === p.dificultad) ?? DIFICULTADES[1])[lang === 'en' ? 'en' : 'es']}</span>
                <span className="ml-auto flex gap-1.5">
                  <button type="button" className="chip" onClick={() => void alternar(p)}>
                    {p.activa ? tr('Activa', 'Active') : tr('Oculta', 'Hidden')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    aria-label={tr('Editar', 'Edit')}
                    onClick={() => setForm({ id: p.id, curso: p.curso, tema: p.tema, dificultad: p.dificultad, enunciado: p.enunciado, opciones: p.opciones, correcta: p.correcta, explicacion: p.explicacion })}
                  >
                    <Pencil size={16} aria-hidden="true" />
                  </button>
                  <button type="button" className="btn btn-ghost" aria-label={tr('Eliminar', 'Delete')} onClick={() => void borrar(p)}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </span>
              </div>
              <p className="font-bold">{p.enunciado}</p>
              <ol className="list-[upper-alpha] pl-6 text-sm text-muted">
                {p.opciones.map((o, i) => (
                  <li key={i} className={i === p.correcta ? 'font-black text-emerald-400' : ''}>
                    {o}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
