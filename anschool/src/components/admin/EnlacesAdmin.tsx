'use client';

import { useState } from 'react';
import { Copy, Link2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/lib/appContext';
import { Aviso, Campo, useTr } from '@/components/admin/ui';

export default function EnlacesAdmin() {
  const tr = useTr();
  const { notify } = useApp();
  const [idAlumno, setIdAlumno] = useState('');
  const [curso, setCurso] = useState('');
  const [gen, setGen] = useState('');
  const [tema, setTema] = useState('');
  const [practica, setPractica] = useState('');
  const [dias, setDias] = useState('7');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  const generar = async () => {
    const body: Record<string, unknown> = { id_alumno: idAlumno.trim(), curso: curso.trim(), dias: Number(dias) || 7 };
    if (gen.trim()) body.gen = gen.trim();
    if (tema.trim()) body.tema = tema.trim();
    if (practica.trim()) body.practica = practica.trim();
    const r = await apiFetch<{ ruta: string; base: string }>('/api/admin/enlaces', { method: 'POST', body });
    if (!r.ok || !r.data) {
      setError(r.error);
      setUrl('');
      return;
    }
    setError('');
    const base = r.data.base || window.location.origin;
    setUrl(`${base}${r.data.ruta}`);
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url);
      notify(tr('Enlace copiado', 'Link copied'));
    } catch {
      window.prompt(tr('Copia el enlace:', 'Copy the link:'), url);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black tracking-tight">{tr('Enlaces de vinculación firmados', 'Signed linking URLs')}</h1>
      <p className="text-sm text-muted">{tr('Vinculan la cuenta del alumno con su ID de Almaraz Academy. Vencen en los días indicados.', 'They link the student account with their Almaraz Academy ID. They expire after the given days.')}</p>
      {error ? <Aviso tipo="error">{error}</Aviso> : null}
      <section className="card space-y-3 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Campo etiqueta="ID (An_XXXXX)">
            <input className="input w-full" value={idAlumno} maxLength={14} onChange={(e) => setIdAlumno(e.target.value)} />
          </Campo>
          <Campo etiqueta={tr('Curso', 'Course')}>
            <input className="input w-full" value={curso} maxLength={80} onChange={(e) => setCurso(e.target.value)} />
          </Campo>
          <Campo etiqueta={tr('Generación', 'Cohort')}>
            <input className="input w-full" value={gen} maxLength={80} onChange={(e) => setGen(e.target.value)} />
          </Campo>
          <Campo etiqueta={tr('Tema', 'Topic')}>
            <input className="input w-full" value={tema} maxLength={80} onChange={(e) => setTema(e.target.value)} />
          </Campo>
          <Campo etiqueta={tr('Práctica (código)', 'Practice (code)')}>
            <input className="input w-full" value={practica} maxLength={40} placeholder="PRAC-001" onChange={(e) => setPractica(e.target.value)} />
          </Campo>
          <Campo etiqueta={tr('Vigencia (días)', 'Validity (days)')}>
            <input className="input w-full" type="number" min={1} max={30} value={dias} onChange={(e) => setDias(e.target.value)} />
          </Campo>
        </div>
        <button type="button" className="btn btn-primary" disabled={!idAlumno.trim() || !curso.trim()} onClick={() => void generar()}>
          <Link2 size={16} aria-hidden="true" />
          {tr('Generar enlace', 'Generate link')}
        </button>
        {url ? (
          <div className="space-y-2">
            <textarea readOnly className="input w-full font-mono text-xs" rows={3} value={url} aria-label={tr('Enlace generado', 'Generated link')} />
            <button type="button" className="btn btn-ghost" onClick={() => void copiar()}>
              <Copy size={16} aria-hidden="true" />
              {tr('Copiar', 'Copy')}
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
