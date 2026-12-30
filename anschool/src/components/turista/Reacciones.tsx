'use client';

import { useEffect, useState } from 'react';
import { useTr } from '@/components/admin/ui';
import { useApp } from '@/lib/appContext';
import { COOLDOWN_REACCION_MS, REACCIONES } from '@/modules/turista/engine/eventos';
import type { EstadoJuego } from '@/modules/turista/engine/types';

export default function Reacciones({ estado, yo, enviar, ocupado }: { estado: EstadoJuego; yo: string; enviar: (c: Record<string, unknown>) => Promise<unknown>; ocupado: boolean }) {
  const tr = useTr();
  const { lang } = useApp();
  const [destino, setDestino] = useState('');
  const [frio, setFrio] = useState(false);
  const otros = Object.values(estado.empresas).filter((x) => x.id !== yo);
  useEffect(() => {
    if (!frio) return;
    const t = setTimeout(() => setFrio(false), COOLDOWN_REACCION_MS);
    return () => clearTimeout(t);
  }, [frio]);
  const mandar = async (codigo: string) => {
    setFrio(true);
    await enviar({ tipo: 'reaccion', codigo, a: destino || undefined });
  };
  return (
    <section className="space-y-2 rounded-2xl border border-line bg-card p-3" aria-label={tr('Reacciones rápidas', 'Quick reactions')}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-black uppercase tracking-wide text-muted">💬 {tr('Reacciones rápidas', 'Quick reactions')}</p>
        <select className="input !w-auto !py-1 text-xs" value={destino} onChange={(e) => setDestino(e.target.value)} aria-label={tr('Dirigir a', 'Send to')}>
          <option value="">{tr('A todos', 'To everyone')}</option>
          {otros.map((o) => (
            <option key={o.id} value={o.id}>
              {o.nombre}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {REACCIONES.map((r) => (
          <button key={r.codigo} type="button" disabled={ocupado || frio} onClick={() => void mandar(r.codigo)} className="chip flex items-center justify-center gap-1 text-[11px] transition hover:-translate-y-0.5 disabled:opacity-50">
            <span className="text-base">{r.emoji}</span>
            <span className="truncate">{lang === 'en' ? r.en : r.es}</span>
          </button>
        ))}
      </div>
      {frio ? <p className="text-[10px] text-muted">{tr('Espera unos segundos para enviar otra.', 'Wait a few seconds before sending another.')}</p> : null}
    </section>
  );
}
