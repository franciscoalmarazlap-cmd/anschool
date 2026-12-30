'use client';

import { useState } from 'react';
import { useTr } from '@/components/admin/ui';
import type { EstadoJuego } from '@/modules/turista/engine/types';
import type { Enviar } from './tipos';

export default function Alianzas({ estado, yo, enviar, ocupado }: { estado: EstadoJuego; yo: string; enviar: Enviar; ocupado: boolean }) {
  const tr = useTr();
  const [con, setCon] = useState('');
  const [g, setG] = useState(10);
  const [s, setS] = useState(10);
  const [reneg, setReneg] = useState<Record<string, { g: number; s: number }>>({});
  const [ayuda, setAyuda] = useState(50);
  const nombre = (id: string) => estado.empresas[id]?.nombre ?? '?';
  const mias = estado.alianzas.filter((a) => a.estado !== 'rota' && (a.a === yo || a.b === yo));
  const otros = Object.values(estado.empresas).filter((x) => x.id !== yo && !mias.some((a) => a.a === x.id || a.b === x.id));
  return (
    <section className="space-y-3" aria-label={tr('Alianzas', 'Alliances')}>
      <div className="rounded-2xl border border-emerald-500/25 bg-[#080808] p-3">
        <p className="text-sm font-black">{tr('Proponer alianza comercial', 'Propose a business alliance')}</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          <select className="input" value={con} onChange={(ev) => setCon(ev.target.value)} aria-label={tr('Empresa', 'Company')}>
            <option value="">{tr('Elige empresa…', 'Pick company…')}</option>
            {otros.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nombre}
              </option>
            ))}
          </select>
          <label className="text-xs text-slate-400">
            {tr('% de ganancias', '% of profits')}: {g}
            <input type="range" min={0} max={50} value={g} onChange={(ev) => setG(parseInt(ev.target.value, 10))} className="w-full" />
          </label>
          <label className="text-xs text-slate-400">
            {tr('% de sanciones', '% of penalties')}: {s}
            <input type="range" min={0} max={50} value={s} onChange={(ev) => setS(parseInt(ev.target.value, 10))} className="w-full" />
          </label>
        </div>
        <button type="button" className="btn btn-primary mt-2" disabled={ocupado || !con} onClick={() => void enviar({ tipo: 'alianza_proponer', con, pctGan: g, pctSan: s })}>
          {tr('Enviar solicitud', 'Send request')}
        </button>
      </div>
      {mias.length === 0 ? <p className="rounded-xl border border-dashed border-line px-3 py-5 text-center text-sm text-muted">{tr('Sin alianzas por ahora.', 'No alliances yet.')}</p> : null}
      {mias.map((a) => {
        const otro = a.a === yo ? a.b : a.a;
        const miTurno = a.turnoDe === yo && a.estado !== 'activa';
        const r = reneg[a.id] ?? { g: a.pctGan, s: a.pctSan };
        return (
          <div key={a.id} className="rounded-2xl border bg-[#080808] p-3 text-sm" style={{ borderColor: a.estado === 'activa' ? '#10B981' : '#334155' }}>
            <p className="font-black">
              🤝 {nombre(a.a)} × {nombre(a.b)} <span className="ml-1 text-xs font-bold text-slate-400">({a.estado})</span>
            </p>
            <p className="text-xs text-slate-300">
              {tr('Ganancias', 'Profits')} {a.pctGan}% · {tr('Sanciones', 'Penalties')} {a.pctSan}%
            </p>
            {miTurno ? (
              <div className="mt-2 space-y-2">
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
                  <label>
                    {tr('% ganancias', '% profits')}: {r.g}
                    <input type="range" min={0} max={50} value={r.g} className="w-full" onChange={(ev) => setReneg({ ...reneg, [a.id]: { ...r, g: parseInt(ev.target.value, 10) } })} />
                  </label>
                  <label>
                    {tr('% sanciones', '% penalties')}: {r.s}
                    <input type="range" min={0} max={50} value={r.s} className="w-full" onChange={(ev) => setReneg({ ...reneg, [a.id]: { ...r, s: parseInt(ev.target.value, 10) } })} />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn btn-primary" disabled={ocupado} onClick={() => void enviar({ tipo: 'alianza_responder', alianzaId: a.id, accion: 'aceptar' })}>
                    {tr('Aceptar', 'Accept')}
                  </button>
                  <button type="button" className="btn btn-ghost" disabled={ocupado} onClick={() => void enviar({ tipo: 'alianza_responder', alianzaId: a.id, accion: 'renegociar', pctGan: r.g, pctSan: r.s })}>
                    {tr('Renegociar', 'Renegotiate')}
                  </button>
                  <button type="button" className="btn btn-ghost" disabled={ocupado} onClick={() => void enviar({ tipo: 'alianza_responder', alianzaId: a.id, accion: 'rechazar' })}>
                    {tr('Rechazar', 'Decline')}
                  </button>
                </div>
              </div>
            ) : a.estado !== 'activa' ? (
              <p className="mt-1 text-xs text-slate-400">{tr('Esperando respuesta de', 'Waiting for')} {nombre(a.turnoDe)}</p>
            ) : (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input className="input w-24" type="number" min={1} value={ayuda} onChange={(ev) => setAyuda(parseInt(ev.target.value, 10) || 0)} aria-label={tr('Monto de ayuda', 'Help amount')} />
                <button type="button" className="btn btn-ghost" disabled={ocupado || ayuda < 1} onClick={() => void enviar({ tipo: 'ayudar_aliado', a: otro, monto: ayuda })}>
                  {tr('Ayudar a', 'Help')} {nombre(otro)}
                </button>
                <button type="button" className="btn btn-ghost !text-red-300" disabled={ocupado} onClick={() => void enviar({ tipo: 'alianza_romper', alianzaId: a.id })}>
                  {tr('Romper', 'Break')}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
