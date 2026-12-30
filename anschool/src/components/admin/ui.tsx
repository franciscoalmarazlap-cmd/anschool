'use client';

import type { ReactNode } from 'react';
import { pick } from '@/lib/i18n';
import { useApp } from '@/lib/appContext';

export function useTr() {
  const { lang } = useApp();
  return (es: string, en: string): string => pick(lang, { es, en });
}

export function Campo({ etiqueta, children, ayuda }: { etiqueta: string; children: ReactNode; ayuda?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted">{etiqueta}</span>
      {children}
      {ayuda ? <span className="mt-1 block text-xs text-muted">{ayuda}</span> : null}
    </label>
  );
}

export function Aviso({ tipo, children }: { tipo: 'error' | 'ok' | 'info'; children: ReactNode }) {
  const color = tipo === 'error' ? 'border-red-500/40 text-red-400' : tipo === 'ok' ? 'border-emerald-500/40 text-emerald-400' : 'border-line text-muted';
  return (
    <p role={tipo === 'error' ? 'alert' : 'status'} className={`rounded-xl border bg-card-2 px-3 py-2 text-sm ${color}`}>
      {children}
    </p>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-sm text-muted">{children}</p>;
}

export function fechaCorta(iso: string | null | undefined, lang: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(lang === 'en' ? 'en-US' : 'es-MX', { dateStyle: 'short', timeStyle: 'short' });
}

export const DIFICULTADES: Array<{ valor: 'facil' | 'media' | 'dificil'; es: string; en: string }> = [
  { valor: 'facil', es: 'Fácil', en: 'Easy' },
  { valor: 'media', es: 'Media', en: 'Medium' },
  { valor: 'dificil', es: 'Difícil', en: 'Hard' }
];
