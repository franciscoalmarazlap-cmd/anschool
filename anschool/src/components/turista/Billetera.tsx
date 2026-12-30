'use client';

import { useEffect, useRef, useState } from 'react';
import { useTr } from '@/components/admin/ui';
import { CASILLAS_PAIS } from '@/modules/turista/engine/board';
import { bonoTotalVuelta, dadosDisponibles, deudaPrestamos, propsDe, valorNeto } from '@/modules/turista/engine/economia';
import { fechaLocal } from '@/modules/turista/engine/racha';
import type { EstadoJuego } from '@/modules/turista/engine/types';
import { fmt } from './tipos';

function Moneda({ tam = 28 }: { tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="#fbbf24" stroke="#92400e" strokeWidth="2" />
      <circle cx="16" cy="16" r="10.5" fill="none" stroke="#fde68a" strokeWidth="1.6" />
      <text x="16" y="21" textAnchor="middle" fontSize="14" fontWeight="900" fill="#92400e" fontFamily="system-ui, sans-serif">
        A
      </text>
    </svg>
  );
}

function useContar(valor: number): number {
  const [v, setV] = useState(valor);
  const ref = useRef(valor);
  useEffect(() => {
    const reduce = typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduce';
    if (reduce || typeof requestAnimationFrame === 'undefined') {
      ref.current = valor;
      setV(valor);
      return;
    }
    const desde = ref.current;
    const t0 = performance.now();
    let raf = 0;
    const paso = (t: number) => {
      const k = Math.min(1, (t - t0) / 700);
      const e = 1 - Math.pow(1 - k, 3);
      const x = Math.round(desde + (valor - desde) * e);
      ref.current = x;
      setV(x);
      if (k < 1) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [valor]);
  return v;
}

function useDelta(valor: number): number {
  const prev = useRef(valor);
  const [delta, setDelta] = useState(0);
  useEffect(() => {
    if (prev.current !== valor) {
      setDelta(valor - prev.current);
      prev.current = valor;
      const t = setTimeout(() => setDelta(0), 3200);
      return () => clearTimeout(t);
    }
  }, [valor]);
  return delta;
}

export default function Billetera({ estado, yo, ahora, variante }: { estado: EstadoJuego; yo: string; ahora: number; variante: 'barra' | 'completa' }) {
  const tr = useTr();
  const e = estado.empresas[yo];
  const delta = useDelta(e ? e.ancoins : 0);
  const mostrado = useContar(e ? e.ancoins : 0);
  if (!e) return null;
  const props = propsDe(estado, yo);
  const dados = dadosDisponibles(e, fechaLocal(ahora));
  const deudas = e.deudas.reduce((a, d) => a + d.monto, 0) + deudaPrestamos(estado, yo);
  const pasivo = bonoTotalVuelta(estado, yo) + 100;
  const neto = valorNeto(estado, yo);
  const moneda = (
    <div className="relative flex items-center gap-2">
      <span className="tt-float">
        <Moneda tam={variante === 'barra' ? 30 : 40} />
      </span>
      <div className="leading-none">
        <p className="text-[10px] font-black uppercase tracking-widest text-amber-200/80">{tr('Mis AnCoins', 'My AnCoins')}</p>
        <p className={`font-black tabular-nums text-amber-300 ${variante === 'barra' ? 'text-2xl' : 'text-4xl'}`}>{fmt(mostrado)}</p>
      </div>
      {delta !== 0 ? (
        <span key={delta + e.ancoins} className={`tt-pop absolute -top-2 left-24 rounded-full px-2 py-0.5 text-xs font-black ${delta > 0 ? 'bg-emerald-400 text-emerald-950' : 'bg-rose-500 text-white'}`}>
          {delta > 0 ? '+' : ''}
          {fmt(delta)}
        </span>
      ) : null}
    </div>
  );
  if (variante === 'barra') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border-2 border-amber-400/60 bg-gradient-to-r from-[#1e3a8a] to-[#0a1640] px-3 py-2 text-white shadow-[0_0_22px_rgba(251,191,36,.18)]" aria-label={tr('Mi cartera', 'My wallet')}>
        {moneda}
        <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold">
          <li>
            ⭐ <span className="tabular-nums">{fmt(e.xp)}</span> XP
          </li>
          <li>
            🎲 <span className="tabular-nums">{dados}</span>
          </li>
          <li>
            🌍 <span className="tabular-nums">{props.length}</span>/{CASILLAS_PAIS.length}
          </li>
          {deudas > 0 ? <li className="text-rose-300">⚠️ {tr('Debes', 'Owed')} {fmt(deudas)}</li> : null}
        </ul>
      </div>
    );
  }
  const celdas: Array<[string, string, string]> = [
    [tr('Valor neto', 'Net worth'), fmt(neto), '#34d399'],
    [tr('Ingreso por vuelta', 'Income per lap'), `+${fmt(pasivo)}`, '#fbbf24'],
    ['XP', fmt(e.xp), '#e2e8f0'],
    [tr('Dados', 'Dice'), String(dados), '#38bdf8'],
    [tr('Vueltas', 'Laps'), String(e.vueltas), '#c4b5fd'],
    [tr('Países', 'Countries'), `${props.length}/${CASILLAS_PAIS.length}`, '#fb923c']
  ];
  return (
    <section className="space-y-2 rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-[#1e3a8a] via-[#162a6b] to-[#0a1640] p-3 text-white shadow-[0_0_24px_rgba(251,191,36,.15)]" aria-label={tr('Mi cartera', 'My wallet')}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-sky-200">{e.nombre}</p>
          {moneda}
        </div>
        <span className="rounded-full border border-white/20 bg-white/10 px-2 py-1 text-[10px] font-bold text-sky-100">{tr('Tu cartera personal', 'Your personal wallet')}</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5 text-center">
        {celdas.map(([k, v, c]) => (
          <div key={k} className="rounded-xl border border-white/10 bg-black/25 p-1.5">
            <p className="text-[9px] font-bold uppercase leading-tight text-sky-100/80">{k}</p>
            <p className="text-base font-black tabular-nums" style={{ color: c }}>
              {v}
            </p>
          </div>
        ))}
      </div>
      {deudas > 0 ? (
        <p className="rounded-lg border border-rose-400/50 bg-rose-500/15 px-2 py-1 text-xs font-bold text-rose-200">
          ⚠️ {tr('Deudas y préstamos pendientes', 'Pending debts and loans')}: {fmt(deudas)} AnCoins
        </p>
      ) : (
        <p className="text-[11px] text-sky-100/80">{tr('Sin deudas. Cada vuelta cobras 100 AnCoins más el bono de tus países.', 'No debts. Each lap you earn 100 AnCoins plus your countries’ bonus.')}</p>
      )}
    </section>
  );
}
