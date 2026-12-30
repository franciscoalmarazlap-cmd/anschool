'use client';

import { useTr } from '@/components/admin/ui';
import { useApp } from '@/lib/appContext';
import { logros } from '@/modules/turista/engine/logros';
import type { EstadoJuego } from '@/modules/turista/engine/types';

export default function Logros({ estado, yo }: { estado: EstadoJuego; yo: string }) {
  const tr = useTr();
  const { lang } = useApp();
  const lista = logros(estado, yo);
  const ganados = lista.filter((l) => l.ganado).length;
  return (
    <section className="space-y-2" aria-label={tr('Logros', 'Achievements')}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-black uppercase tracking-wide text-muted">🏅 {tr('Logros', 'Achievements')}</p>
        <p className="text-xs font-bold text-amber-400">
          {ganados}/{lista.length}
        </p>
      </div>
      <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {lista.map((l, i) => (
          <li
            key={l.codigo}
            className={`tt-pop relative flex flex-col items-center gap-0.5 rounded-xl border-2 px-1 py-2 text-center ${l.ganado ? 'border-amber-400/80 bg-gradient-to-b from-amber-300/20 to-amber-600/10' : 'border-dashed border-line opacity-70'}`}
            style={{ animationDelay: `${i * 30}ms` }}
            title={lang === 'en' ? l.descEn : l.descEs}
          >
            {l.ganado ? <span className="tt-holo" aria-hidden="true" /> : null}
            <span className="text-2xl" style={{ filter: l.ganado ? 'none' : 'grayscale(1)' }}>
              {l.emoji}
            </span>
            <span className="text-[10px] font-black leading-tight">{lang === 'en' ? l.en : l.es}</span>
            <span className="text-[9px] leading-tight text-muted">{lang === 'en' ? l.descEn : l.descEs}</span>
            {!l.ganado && l.meta > 1 ? (
              <span className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-black/30">
                <span className="block h-full rounded-full bg-amber-400" style={{ width: `${(l.actual / l.meta) * 100}%` }} />
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
