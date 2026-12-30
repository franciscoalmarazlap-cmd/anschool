'use client';

import { useMemo, useState } from 'react';
import { useApp } from '@/lib/appContext';
import { pick } from '@/lib/i18n';
import { useTr } from '@/components/admin/ui';
import { CASILLAS_PAIS, GRUPO_INFO, GRUPOS_ORDEN, LADOS, paisesDeGrupo, TABLERO } from '@/modules/turista/engine/board';
import { monopolio, propsDe } from '@/modules/turista/engine/economia';
import type { EstadoJuego } from '@/modules/turista/engine/types';
import EdificioIcono from './Edificio';
import FichaCasilla from './FichaCasilla';

type Filtro = 'mios' | 'todos' | 'libres';

export default function Pasaporte({ estado, yo }: { estado: EstadoJuego; yo: string }) {
  const tr = useTr();
  const { lang } = useApp();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [abierto, setAbierto] = useState<number | null>(null);
  const mios = propsDe(estado, yo);
  const duenos = useMemo(() => {
    const m: Record<string, number> = {};
    for (const k of Object.keys(estado.paises)) {
      const o = estado.paises[k].owner;
      if (o) m[o] = (m[o] ?? 0) + 1;
    }
    return m;
  }, [estado.paises]);
  const libres = CASILLAS_PAIS.filter((i) => !estado.paises[String(i)].owner).length;
  const gruposMios = GRUPOS_ORDEN.filter((g) => {
    const ps = paisesDeGrupo(g);
    return ps.every((x) => estado.paises[String(x.idx)].owner === yo);
  });
  const pasa = (i: number) => {
    const o = estado.paises[String(i)].owner;
    if (filtro === 'mios') return o === yo;
    if (filtro === 'libres') return !o;
    return true;
  };
  const filtros: Array<[Filtro, string]> = [
    ['mios', `${tr('Míos', 'Mine')} (${mios.length})`],
    ['todos', `${tr('Todos', 'All')} (${CASILLAS_PAIS.length})`],
    ['libres', `${tr('Disponibles', 'Available')} (${libres})`]
  ];
  const ranking = Object.values(estado.empresas)
    .map((e) => ({ e, n: duenos[e.id] ?? 0 }))
    .sort((a, b) => b.n - a.n);
  return (
    <section className="space-y-3" aria-label={tr('Mis países', 'My countries')}>
      <div className="rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-[#1e3a8a] to-[#0a1640] p-3 text-white">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-sky-200">{tr('Mi pasaporte', 'My passport')}</p>
            <p className="text-2xl font-black text-amber-300">
              🌍 {mios.length}
              <span className="text-sm text-sky-100"> / {CASILLAS_PAIS.length} {tr('países', 'countries')}</span>
            </p>
          </div>
          <div className="text-right text-xs font-bold text-sky-100">
            <p>
              🏆 {gruposMios.length} {tr('grupos completos', 'complete groups')}
            </p>
            <p className="text-[10px] font-normal text-sky-200">{tr('Grupo completo = renta ×2', 'Full group = rent ×2')}</p>
          </div>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/40">
          <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-400 transition-all" style={{ width: `${(mios.length / CASILLAS_PAIS.length) * 100}%` }} />
        </div>
        {ranking.length > 1 ? (
          <ul className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
            {ranking.map(({ e, n }) => (
              <li key={e.id} className="flex items-center gap-1 rounded-full border border-white/20 bg-black/25 px-2 py-0.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: e.color }} />
                {e.id === yo ? tr('Tú', 'You') : e.nombre} · {n}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="flex gap-1.5" role="tablist">
        {filtros.map(([k, n]) => (
          <button key={k} type="button" role="tab" aria-selected={filtro === k} onClick={() => setFiltro(k)} className={`chip whitespace-nowrap ${filtro === k ? 'font-black text-accent' : ''}`}>
            {n}
          </button>
        ))}
      </div>
      {LADOS.map((l) => {
        const idxs = TABLERO.slice(l.desde, l.hasta + 1).filter((c) => c.tipo === 'pais' && pasa(c.idx));
        const todos = TABLERO.slice(l.desde, l.hasta + 1).filter((c) => c.tipo === 'pais');
        const mias = todos.filter((c) => estado.paises[String(c.idx)].owner === yo).length;
        return (
          <div key={l.continente} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-black" style={{ color: l.color }}>
              <span>{pick(lang, l)}</span>
              <span className="text-[10px] text-slate-400">
                {mias}/{todos.length}
              </span>
            </div>
            {idxs.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line px-2 py-3 text-center text-[11px] text-muted">{tr('Nada en este filtro.', 'Nothing in this filter.')}</p>
            ) : (
              <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {idxs.map((c, n) => {
                  const p = estado.paises[String(c.idx)];
                  const o = p.owner ? estado.empresas[p.owner] : null;
                  const mio = p.owner === yo;
                  const g = GRUPO_INFO[c.grupo ?? ''];
                  const mono = monopolio(estado, c.idx);
                  return (
                    <li key={c.idx} className="tt-pop" style={{ animationDelay: `${n * 35}ms` }}>
                      <button
                        type="button"
                        onClick={() => setAbierto(c.idx)}
                        className="relative flex h-full w-full flex-col items-center gap-0.5 overflow-hidden rounded-xl border-2 px-1 pb-1.5 pt-3 text-center transition hover:-translate-y-0.5"
                        style={{ borderColor: o ? o.color : '#475569', background: mio ? '#fffbea' : o ? '#e2e8f0' : '#0f172a', color: mio || o ? '#0f1b45' : '#cbd5e1', borderStyle: o ? 'solid' : 'dashed' }}
                      >
                        <span className="absolute inset-x-0 top-0 h-2" style={{ background: g.color }} />
                        {mio ? <span className="tt-holo" aria-hidden="true" /> : null}
                        <span className="text-2xl" style={{ filter: o ? 'none' : 'grayscale(1)', opacity: o ? 1 : 0.6 }}>
                          {c.bandera}
                        </span>
                        <span className="text-[10px] font-black leading-tight">{pick(lang, c.nombre)}</span>
                        {o ? (
                          <>
                            <EdificioIcono forma={o.forma} color={o.color} nivel={Math.max(1, p.nivel)} tam={34} />
                            <span className="rounded-full px-1.5 text-[9px] font-black" style={{ background: o.color, color: '#0f172a' }}>
                              {mio ? tr('Mío', 'Mine') : o.nombre.slice(0, 9)} · N{p.nivel}
                            </span>
                            {mono ? <span className="text-[9px] font-black text-amber-600">×2</span> : null}
                          </>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-300">🪙 {c.valor}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
      {abierto !== null ? <FichaCasilla estado={estado} idx={abierto} yo={yo} onCerrar={() => setAbierto(null)} /> : null}
    </section>
  );
}
