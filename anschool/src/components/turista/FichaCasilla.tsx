'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useTr } from '@/components/admin/ui';
import { TABLERO } from '@/modules/turista/engine/board';
import { analizarCasilla, type Analisis } from '@/modules/turista/engine/analisis';
import type { EstadoJuego } from '@/modules/turista/engine/types';
import TarjetaCasilla from './TarjetaCasilla';
import { fmt } from './tipos';

function Caja({ tono, titulo, grande, children }: { tono: 'verde' | 'rojo' | 'azul' | 'ambar'; titulo: string; grande?: string; children?: React.ReactNode }) {
  const t = {
    verde: 'border-emerald-400/60 from-emerald-600/30 to-emerald-900/30 text-emerald-100',
    rojo: 'border-rose-400/60 from-rose-600/30 to-rose-900/30 text-rose-100',
    azul: 'border-sky-400/60 from-sky-600/30 to-sky-900/30 text-sky-100',
    ambar: 'border-amber-400/60 from-amber-500/30 to-amber-900/30 text-amber-100'
  }[tono];
  return (
    <div className={`tt-pop rounded-2xl border-2 bg-gradient-to-br p-3 ${t}`}>
      <p className="text-[10px] font-black uppercase tracking-widest opacity-90">{titulo}</p>
      {grande ? <p className="tt-latido text-3xl font-black tabular-nums">{grande}</p> : null}
      <div className="mt-1 space-y-1 text-xs leading-5">{children}</div>
    </div>
  );
}

function Escenarios({ a, yo, enJuego }: { a: Analisis; yo: boolean; enJuego: boolean }) {
  const tr = useTr();
  if (!a.esPais || !yo) return null;
  const prob = Math.round(a.probabilidad * 100);
  return (
    <div className="space-y-2">
      <div className="rounded-2xl border border-white/15 bg-[#0a1640] p-3 text-white">
        <div className="flex items-center justify-between text-xs font-bold">
          <span>{a.distancia === 0 ? tr('Estás aquí', 'You are here') : `${tr('A', 'At')} ${a.distancia} ${tr('casillas de ti', 'squares from you')}`}</span>
          <span className={a.alcance ? 'text-amber-300' : 'text-slate-400'}>{a.alcance ? `${prob}% ${tr('de caer en tu próxima tirada', 'to land on your next roll')}` : tr('Fuera del alcance de un dado', 'Out of range of one die')}</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/40">
          <div className="tt-llena h-full rounded-full bg-gradient-to-r from-amber-300 to-rose-400" style={{ width: `${a.alcance ? prob : 0}%` }} />
        </div>
      </div>
      {a.relacion === 'libre' ? (
        <Caja tono="ambar" titulo={tr('Si la compras', 'If you buy it')} grande={`🪙 ${fmt(a.precio)}`}>
          <p>
            {tr('Te quedarían', 'You would have')} <b>{fmt(a.quedaria - a.precio)}</b> AnCoins.
          </p>
          <p>
            {tr('Bono por vuelta', 'Lap bonus')}: <b>+{fmt(a.niveles[0].bono)}</b> · {tr('Renta N1', 'N1 rent')}: <b>{fmt(a.niveles[0].renta)}</b>
          </p>
          {a.vueltasRecuperar ? (
            <p>
              {tr('Recuperas lo invertido en', 'You recover your investment in')} <b>≈{a.vueltasRecuperar}</b> {tr('vueltas solo con el bono', 'laps from the bonus alone')}.
            </p>
          ) : null}
          <p className="font-bold">
            {tr('Grupo', 'Group')}: {a.miosEnGrupo}/{a.totalGrupo} {a.completariaGrupo ? `· 🏆 ${tr('¡Completarías el grupo: renta ×2!', 'You would complete the group: rent ×2!')}` : ''}
          </p>
          {enJuego && a.quedaria < a.precio ? <p className="font-black text-rose-300">{tr('Hoy no te alcanzan los AnCoins.', 'You cannot afford it today.')}</p> : null}
        </Caja>
      ) : null}
      {a.relacion === 'mia' ? (
        <>
          <Caja tono="verde" titulo={tr('Si una jugadora cae aquí, ganas', 'If a player lands here, you earn')} grande={a.hipotecado ? tr('Hipotecada', 'Mortgaged') : `+${fmt(a.gana)}`}>
            <p>
              {tr('Bono por vuelta', 'Lap bonus')}: <b>+{fmt(a.bonoActual)}</b> {tr('cada vez que cruzas la Salida', 'each time you pass Start')}.
            </p>
            <p>
              {tr('Con el grupo completo tu renta se duplica', 'With the full group your rent doubles')} (<b>{fmt(a.rentaGrupo)}</b>).
            </p>
          </Caja>
          {a.mejora ? (
            <Caja tono="azul" titulo={`${tr('Evolucionar a', 'Upgrade to')} N${a.mejora.nivel}`} grande={`🪙 ${fmt(a.mejora.costo)}`}>
              <p>
                {tr('Renta nueva', 'New rent')}: <b>{fmt(a.mejora.rentaNueva)}</b> · {tr('Bono', 'Bonus')}: <b>+{fmt(a.mejora.bonoNuevo)}</b>
              </p>
              <p className={a.mejora.alcanza ? 'font-black text-emerald-300' : 'font-black text-rose-300'}>{a.mejora.alcanza ? tr('Hoy puedes pagarlo.', 'You can afford it today.') : tr('Aún te faltan AnCoins.', 'You still need more AnCoins.')}</p>
            </Caja>
          ) : null}
        </>
      ) : null}
      {a.relacion === 'rival' ? (
        <Caja tono="rojo" titulo={tr('Si caes aquí, pagas', 'If you land here, you pay')} grande={a.hipotecado ? tr('Nada (hipotecada)', 'Nothing (mortgaged)') : `-${fmt(a.paga)}`}>
          {a.hipotecado ? null : (
            <>
              <p>
                {tr('Te quedarían', 'You would have')} <b>{fmt(Math.max(0, a.quedaria))}</b> AnCoins.
              </p>
              {a.sinFondos ? <p className="font-black text-rose-200">⚠️ {tr('No te alcanza: quedarías con una deuda.', 'You cannot cover it: you would owe a debt.')}</p> : null}
            </>
          )}
        </Caja>
      ) : null}
    </div>
  );
}

export default function FichaCasilla({ estado, idx, yo, onCerrar }: { estado: EstadoJuego; idx: number; yo: string; onCerrar: () => void }) {
  const tr = useTr();
  const c = TABLERO[idx];
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [onCerrar]);
  if (!c) return null;
  const a = analizarCasilla(estado, idx, yo);
  const tengoEmpresa = !!estado.empresas[yo];
  return (
    <div className="tt-fade fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-2 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" onClick={onCerrar}>
      <div className="tt-sheet relative max-h-[92vh] w-full max-w-md space-y-2 overflow-y-auto rounded-3xl pb-1" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="absolute right-2 top-2 z-10 rounded-full bg-black/60 p-1.5 text-white" onClick={onCerrar} aria-label={tr('Cerrar', 'Close')}>
          <X size={16} aria-hidden="true" />
        </button>
        <TarjetaCasilla estado={estado} idx={idx} yo={yo} />
        {a && tengoEmpresa ? <Escenarios a={a} yo={tengoEmpresa} enJuego={estado.estado === 'en_juego'} /> : null}
      </div>
    </div>
  );
}
