'use client';

import { useState } from 'react';
import { useTr } from '@/components/admin/ui';
import { fmt, type EstadoResp, type FilaLider } from './tipos';

type Clave = 'xp' | 'ancoins' | 'neto' | 'racha' | 'deuda' | 'alianzas';

export default function Lideres({ lideres, equipos, yo, modo }: { lideres: FilaLider[]; equipos: EstadoResp['equipos']; yo: string; modo: string }) {
  const tr = useTr();
  const [k, setK] = useState<Clave>('neto');
  const tabs: Array<[Clave, string]> = [
    ['neto', tr('Valor neto', 'Net worth')],
    ['xp', 'XP'],
    ['ancoins', tr('AnCoins líquidos', 'Liquid AnCoins')],
    ['racha', tr('Racha', 'Streak')],
    ['deuda', tr('Deudas', 'Debts')],
    ['alianzas', tr('Alianzas', 'Alliances')]
  ];
  const orden = lideres.slice().sort((a, b) => (k === 'deuda' ? a[k] - b[k] : b[k] - a[k]));
  return (
    <section className="space-y-2" aria-label={tr('Tabla de líderes', 'Leaderboard')}>
      <div className="flex gap-1 overflow-x-auto pb-1">
        {tabs.map(([c, n]) => (
          <button key={c} type="button" onClick={() => setK(c)} className={`chip whitespace-nowrap ${k === c ? 'font-black text-accent' : ''}`}>
            {n}
          </button>
        ))}
      </div>
      <ol className="space-y-1">
        {orden.map((f, i) => (
          <li key={f.id} className="flex items-center gap-2 rounded-xl border bg-[#080808] px-3 py-2 text-sm" style={{ borderColor: f.id === yo ? '#10B981' : '#1f2937' }}>
            <span className="w-6 text-center font-black text-amber-300">{i + 1}</span>
            <span className="h-3 w-3 rounded-full" style={{ background: f.color }} />
            <span className="flex-1 truncate font-bold">{f.nombre}</span>
            <span className="text-xs text-slate-400">
              {fmt(f.neto)} · {f.xp} XP · {fmt(f.ancoins)} · 🔥{f.racha} · 🤝{f.alianzas} · {f.deuda ? `−${fmt(f.deuda)}` : '0'}
            </span>
          </li>
        ))}
      </ol>
      {modo !== 'individual' && equipos.length ? (
        <div>
          <p className="mt-2 text-xs font-bold uppercase text-slate-400">{tr('Equipos', 'Teams')}</p>
          <ul className="text-xs text-slate-300">
            {equipos.map((q) => (
              <li key={q.equipo}>
                #{q.equipo + 1} {q.miembros.join(' + ')} — {fmt(q.neto)} · {q.xp} XP
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
