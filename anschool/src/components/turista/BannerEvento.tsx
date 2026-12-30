'use client';

import { useTr } from '@/components/admin/ui';
import { useApp } from '@/lib/appContext';
import { pick } from '@/lib/i18n';
import { eventoActivo, textoEvento } from '@/modules/turista/engine/eventos';
import type { EstadoJuego } from '@/modules/turista/engine/types';
import { fmt } from './tipos';

function diasRestantes(hoy: string, hasta: string): number {
  return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / 86400000) + 1;
}

export default function BannerEvento({ estado, hoy }: { estado: EstadoJuego; hoy: string }) {
  const tr = useTr();
  const { lang } = useApp();
  if (estado.estado !== 'en_juego') return null;
  const ev = eventoActivo(estado.config, hoy);
  const premios = (estado.premiosEvento ?? []).slice(-2).reverse();
  if (!ev && !premios.length) return null;
  return (
    <div className="space-y-1.5">
      {ev ? (
        <div className="tt-pop relative overflow-hidden rounded-2xl border-2 border-fuchsia-400/60 bg-gradient-to-r from-fuchsia-700/40 via-indigo-700/40 to-sky-700/40 px-3 py-2 text-white">
          <span className="tt-holo" aria-hidden="true" />
          <div className="flex items-center gap-3">
            <span className="tt-latido text-3xl">{ev.tipo === 'renta' ? '💥' : '🚀'}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-fuchsia-200">{ev.programado ? tr('Evento especial', 'Special event') : tr('Evento semanal', 'Weekly event')}</p>
              <p className="truncate text-sm font-black">{pick(lang, textoEvento(ev))}</p>
              {ev.hasta ? (
                <p className="text-[11px] text-sky-100">
                  {tr('Termina en', 'Ends in')} {Math.max(0, diasRestantes(hoy, ev.hasta))} {tr('día(s)', 'day(s)')}
                </p>
              ) : null}
            </div>
          </div>
          {ev.premio ? (
            <p className="mt-1 rounded-lg bg-black/30 px-2 py-1 text-[11px] font-bold text-amber-200">
              🏆 {tr('Premio al que más crezca', 'Prize for the biggest growth')}: {ev.premio.xp ? `+${fmt(ev.premio.xp)} XP ` : ''}
              {ev.premio.ancoins ? `+${fmt(ev.premio.ancoins)} AnCoins ` : ''}
              {ev.premio.texto ? `· ${ev.premio.texto}` : ''}
            </p>
          ) : null}
        </div>
      ) : null}
      {premios.map((p) => (
        <p key={`${p.evento}-${p.t}`} className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-1 text-[11px] font-bold text-amber-200">
          🥇 {p.nombre} · {p.titulo || tr('Evento semanal', 'Weekly event')} (+{fmt(p.ganancia)})
        </p>
      ))}
    </div>
  );
}
