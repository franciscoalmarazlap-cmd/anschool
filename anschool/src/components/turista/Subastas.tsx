'use client';

import { useState } from 'react';
import { useApp } from '@/lib/appContext';
import { pick } from '@/lib/i18n';
import { useTr } from '@/components/admin/ui';
import { TABLERO } from '@/modules/turista/engine/board';
import type { EstadoJuego } from '@/modules/turista/engine/types';
import { fmt, type Enviar } from './tipos';

function restante(ms: number): string {
  if (ms <= 0) return '0m';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function Subastas({ estado, yo, enviar, ocupado, ahora }: { estado: EstadoJuego; yo: string; enviar: Enviar; ocupado: boolean; ahora: number }) {
  const tr = useTr();
  const { lang } = useApp();
  const [montos, setMontos] = useState<Record<string, number>>({});
  const abiertas = estado.subastas.filter((s) => s.estado === 'abierta');
  const cerradas = estado.subastas.filter((s) => s.estado === 'cerrada').slice(-4).reverse();
  const e = estado.empresas[yo];
  return (
    <section className="space-y-3" aria-label={tr('Subastas', 'Auctions')}>
      <p className="text-xs text-slate-400">
        {tr('Pozo de subastas', 'Auction pot')}: <b className="text-amber-300">{fmt(estado.pozo)}</b>
      </p>
      {abiertas.length === 0 ? <p className="rounded-xl border border-dashed border-line px-3 py-5 text-center text-sm text-muted">{tr('No hay subastas abiertas.', 'No open auctions.')}</p> : null}
      {abiertas.map((s) => {
        const c = TABLERO[s.casilla];
        const maxima = Math.max(0, ...Object.values(s.pujas));
        const lider = Object.entries(s.pujas).sort((a, b) => b[1] - a[1])[0];
        const minimo = Math.max(s.base, maxima + 1);
        const val = montos[s.id] ?? minimo;
        return (
          <div key={s.id} className="rounded-2xl border border-amber-400/30 bg-[#0b0905] p-3 text-sm">
            <p className="font-black">
              {c.bandera} {pick(lang, c.nombre)} <span className="ml-1 text-xs text-amber-300">{s.origen === 'embargo' ? tr('Embargo', 'Foreclosure') : tr('Libre', 'Open')}</span>
            </p>
            <p className="text-xs text-slate-300">
              {tr('Base', 'Base')} {fmt(s.base)} · {tr('Puja actual', 'Current bid')} {maxima ? `${fmt(maxima)} (${lider ? estado.empresas[lider[0]]?.nombre : ''})` : '—'} · {tr('Cierra en', 'Closes in')} {restante(s.cierra - ahora)}
            </p>
            {s.deudor === yo ? (
              <p className="mt-1 text-xs text-slate-400">{tr('Es tu propiedad: recibirás 15% del precio final.', 'This is your property: you get 15% of the final price.')}</p>
            ) : (
              <div className="mt-2 flex items-center gap-2">
                <input className="input w-28" type="number" min={minimo} value={val} onChange={(ev) => setMontos({ ...montos, [s.id]: parseInt(ev.target.value, 10) || 0 })} aria-label={tr('Puja', 'Bid')} />
                <button type="button" className="btn btn-primary" disabled={ocupado || !e || e.ancoins < val || val < minimo} onClick={() => void enviar({ tipo: 'pujar', subastaId: s.id, monto: val })}>
                  {tr('Pujar', 'Bid')}
                </button>
              </div>
            )}
          </div>
        );
      })}
      {cerradas.length ? (
        <ul className="text-xs text-slate-400">
          {cerradas.map((s) => (
            <li key={s.id}>
              {TABLERO[s.casilla].bandera} {pick(lang, TABLERO[s.casilla].nombre)} → {s.ganador ? `${estado.empresas[s.ganador]?.nombre} (${fmt(s.precio)})` : tr('sin ganador', 'no winner')}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
