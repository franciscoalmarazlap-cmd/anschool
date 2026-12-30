'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { useApp } from '@/lib/appContext';
import { useTr } from '@/components/admin/ui';
import { diasDelMes } from '@/modules/turista/engine/racha';
import type { RachaResp, RespAccion } from './tipos';

export function RachaCalendario({ racha }: { racha: RachaResp | null }) {
  const tr = useTr();
  const { lang } = useApp();
  const hoy = racha?.hoy ?? new Date().toISOString().slice(0, 10);
  const [anio, setAnio] = useState(parseInt(hoy.slice(0, 4), 10));
  const [mes, setMes] = useState(parseInt(hoy.slice(5, 7), 10) - 1);
  const hechos = new Map((racha?.dias ?? []).filter((d) => d.examen).map((d) => [d.fecha, d]));
  const dias = diasDelMes(anio, mes);
  const offset = (new Date(Date.UTC(anio, mes, 1)).getUTCDay() + 6) % 7;
  const nombreMes = new Date(Date.UTC(anio, mes, 1)).toLocaleDateString(lang === 'en' ? 'en-US' : 'es-MX', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const mover = (d: number) => {
    const f = new Date(Date.UTC(anio, mes + d, 1));
    setAnio(f.getUTCFullYear());
    setMes(f.getUTCMonth());
  };
  const cab = lang === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  return (
    <div className="rounded-2xl border border-emerald-500/25 bg-[#080808] p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" className="btn btn-ghost !px-2 !py-1" onClick={() => mover(-1)} aria-label={tr('Mes anterior', 'Previous month')}>
          <ChevronLeft size={14} aria-hidden="true" />
        </button>
        <p className="text-sm font-black capitalize">{nombreMes}</p>
        <button type="button" className="btn btn-ghost !px-2 !py-1" onClick={() => mover(1)} aria-label={tr('Mes siguiente', 'Next month')}>
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
        {cab.map((c, i) => (
          <span key={i}>{c}</span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={`o${i}`} />
        ))}
        {dias.map((f) => {
          const d = hechos.get(f);
          const esHoy = f === hoy;
          return (
            <span
              key={f}
              title={d?.recompensa ? `${d.recompensa.valor} ${d.recompensa.premio === 'xp' ? 'XP' : 'AnCoins'}` : undefined}
              className="flex aspect-square items-center justify-center rounded-md text-[11px] font-bold"
              style={{ background: d ? '#10B981' : '#111', color: d ? '#04130c' : '#94a3b8', outline: esHoy ? '2px solid #fbbf24' : 'none' }}
            >
              {parseInt(f.slice(8), 10)}
            </span>
          );
        })}
      </div>
      <p className="mt-2 flex items-center gap-1 text-xs text-slate-300">
        <Flame size={14} className="text-amber-400" aria-hidden="true" />
        {tr('Racha', 'Streak')}: <b className="text-emerald-300">{racha?.actual ?? 0}</b> · {tr('Mejor', 'Best')}: <b>{racha?.mejor ?? 0}</b>
      </p>
    </div>
  );
}

export function Cofre({ racha, onAbrir }: { racha: RachaResp | null; onAbrir: () => Promise<RespAccion> }) {
  const tr = useTr();
  const [abriendo, setAbriendo] = useState(false);
  const [premio, setPremio] = useState<{ premio: string; valor: number } | null>(null);
  const [error, setError] = useState('');
  const lista = !!racha?.cofreDisponible;
  const abrir = async () => {
    if (!lista || abriendo) return;
    setAbriendo(true);
    setError('');
    const r = await onAbrir();
    setAbriendo(false);
    if (r.ok) setPremio({ premio: String(r.resp.premio), valor: Number(r.resp.valor) });
    else setError(r.error);
  };
  return (
    <div className="rounded-2xl border border-amber-400/30 bg-[#0b0905] p-3 text-center">
      <button
        type="button"
        onClick={abrir}
        disabled={!lista || abriendo}
        className={`mx-auto flex h-20 w-20 items-center justify-center rounded-2xl text-5xl ${lista ? 'tt-chest cursor-pointer' : 'opacity-50'}`}
        style={{ filter: lista ? 'drop-shadow(0 0 12px #fbbf24)' : 'none' }}
        aria-label={tr('Abrir cofre diario', 'Open daily chest')}
      >
        {premio ? '🎉' : racha?.cofreAbierto ? '📭' : '🎁'}
      </button>
      <p className="mt-1 text-xs font-bold text-amber-200">
        {premio
          ? `+${premio.valor} ${premio.premio === 'xp' ? 'XP' : 'AnCoins'}`
          : lista
            ? tr('¡Tu cofre está listo!', 'Your chest is ready!')
            : racha?.cofreAbierto
              ? tr('Cofre de hoy abierto', "Today's chest opened")
              : tr('Haz 1 examen hoy para desbloquearlo', 'Take 1 exam today to unlock it')}
      </p>
      {error ? <p className="mt-1 text-xs text-red-400">{error}</p> : null}
    </div>
  );
}
