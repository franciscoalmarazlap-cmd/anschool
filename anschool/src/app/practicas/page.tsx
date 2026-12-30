'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClipboardList, Loader2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/lib/appContext';
import { useAuth } from '@/lib/authContext';
import { etiquetaEstado } from '@/lib/practicas';
import { pick } from '@/lib/i18n';
import { practicaPath } from '@/lib/almaraz';

interface Item {
  codigo_practica: string;
  titulo: string;
  materia: string;
  tipo: 'estudio' | 'proyecto';
  curso: string;
  calificacion_minima: number;
  entrega: { estado: string; calificacion: number | null } | null;
}

export default function PracticasPage() {
  const { lang } = useApp();
  const { configured, loading, user } = useAuth();
  const tr = (es: string, en: string) => pick(lang, { es, en });
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (loading || !user) return;
    void (async () => {
      const r = await apiFetch<{ practicas: Item[] }>('/api/practicas');
      if (r.ok && r.data) setItems(r.data.practicas);
      else setError(r.error);
    })();
  }, [loading, user]);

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
        <ClipboardList className="mx-auto text-muted" size={32} aria-hidden="true" />
        <p className="text-sm text-muted">
          {configured ? tr('Inicia sesión para ver tus prácticas.', 'Sign in to see your practices.') : tr('Las prácticas requieren la cuenta en la nube, que no está configurada.', 'Practices need the cloud account, which is not configured.')}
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
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-black tracking-tight">{tr('Mis prácticas', 'My practices')}</h1>
      {error ? <p role="alert" className="text-sm text-red-400">{error}</p> : null}
      {items === null && !error ? (
        <div className="flex justify-center py-8">
          <Loader2 className="animate-spin text-muted" aria-hidden="true" />
        </div>
      ) : items && items.length === 0 ? (
        <p className="card-flat p-4 text-center text-sm text-muted">{tr('No hay prácticas activas por ahora.', 'No active practices right now.')}</p>
      ) : (
        <ul className="space-y-2">
          {(items ?? []).map((p) => {
            const e = etiquetaEstado(p.entrega ? p.entrega.estado : 'en_progreso', p.calificacion_minima);
            return (
              <li key={p.codigo_practica}>
                <Link href={practicaPath(p.codigo_practica)} className="card block space-y-1 p-4 transition-transform hover:-translate-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="chip">{p.codigo_practica}</span>
                    <span className="chip">{p.tipo === 'estudio' ? tr('Estudio', 'Study') : tr('Proyecto', 'Project')}</span>
                    <span className="chip ml-auto">{lang === 'en' ? e.en : e.es}</span>
                  </div>
                  <p className="font-black">{p.titulo}</p>
                  <p className="text-xs text-muted">
                    {p.curso || p.materia} {p.entrega && p.entrega.calificacion !== null ? `· ${tr('Calificación', 'Grade')}: ${p.entrega.calificacion}` : ''}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
