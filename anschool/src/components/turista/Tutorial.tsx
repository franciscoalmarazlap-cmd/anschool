'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTr } from '@/components/admin/ui';

const PASOS: Array<{ icono: string; es: [string, string]; en: [string, string]; anim: string }> = [
  { icono: '🏢', es: ['¡Crea tu Empresa!', 'Elige nombre, forma de edificio y color.'], en: ['Create your Company!', 'Pick a name, building shape and color.'], anim: 'tt-float' },
  { icono: '🌍', es: ['Un tablero, cuatro continentes', 'África, Asia y Oceanía, Europa y América: cada lado tiene países de colores. Junta todo un grupo de color y su renta se duplica.'], en: ['One board, four continents', 'Africa, Asia & Oceania, Europe and the Americas: each side has color-coded countries. Own a full color group and its rent doubles.'], anim: 'tt-float' },
  { icono: '🎲', es: ['Avanza por el Mundo', '1 dado gratis al día + extras por examen: ≥70% = 1, 100% = 3.'], en: ['Travel the World', '1 free die a day + exam extras: ≥70% = 1, 100% = 3.'], anim: 'tt-float' },
  { icono: '📈', es: ['Compra y Evoluciona', 'Invierte AnCoins para subir de nivel y cobrar más renta.'], en: ['Buy and Upgrade', 'Invest AnCoins to level up and earn more rent.'], anim: 'tt-pulse' },
  { icono: '🏛️', es: ['Cuidado con el SAT', 'Aquí no hay cárcel: el SAT te audita. Sal respondiendo 2 preguntas, esperando turnos o pagando la multa.'], en: ['Beware of the SAT', 'Taxes and audits: exit with questions, waiting or a fine.'], anim: 'tt-pulse' },
  { icono: '🤝', es: ['Alianzas, Préstamos y Subastas', 'Negocia porcentajes o pide préstamos para no quebrar.'], en: ['Alliances, Loans and Auctions', 'Negotiate shares or borrow to avoid bankruptcy.'], anim: 'tt-float' },
  { icono: '🪙', es: ['Tu cartera es solo tuya', 'Arriba del tablero ves tus AnCoins, XP, dados y países. En Mis países ves qué compraste y quién tiene el resto.'], en: ['Your wallet is yours', 'Above the board you see your AnCoins, XP, dice and countries. In My countries you see what you bought and who owns the rest.'], anim: 'tt-float' },
  { icono: '🎁', es: ['Recompensas y Racha', 'Conéctate a diario, haz un examen y gana bonos al azar.'], en: ['Rewards and Streak', 'Log in daily, take an exam and win random bonuses.'], anim: 'tt-chest' }
];

export default function Tutorial({ onCerrar }: { onCerrar: () => void }) {
  const tr = useTr();
  const [i, setI] = useState(0);
  const p = PASOS[i];
  const ultimo = i === PASOS.length - 1;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label={tr('Tutorial', 'Tutorial')}>
      <div className="tt-root relative w-full max-w-sm overflow-hidden rounded-3xl border border-emerald-500/40 bg-[#050505] p-6 text-center shadow-[0_0_40px_rgba(16,185,129,.25)]">
        <button type="button" onClick={onCerrar} className="absolute right-3 top-3 text-slate-400 hover:text-white" aria-label={tr('Cerrar tutorial', 'Close tutorial')}>
          <X size={18} aria-hidden="true" />
        </button>
        <div key={i} className="tt-slide">
          <div className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/10 text-5xl ${p.anim}`}>{p.icono}</div>
          <h2 className="mt-4 text-lg font-black text-emerald-300">{tr(p.es[0], p.en[0])}</h2>
          <p className="mt-1 min-h-[2.5rem] text-sm text-slate-300">{tr(p.es[1], p.en[1])}</p>
        </div>
        <div className="mt-4 flex justify-center gap-1.5" aria-hidden="true">
          {PASOS.map((_, k) => (
            <span key={k} className="h-1.5 rounded-full transition-all" style={{ width: k === i ? 22 : 8, background: k === i ? '#10B981' : '#334155' }} />
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between gap-2">
          <button type="button" className="btn btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)} aria-label={tr('Anterior', 'Previous')}>
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <span className="text-xs text-slate-400">
            {i + 1} / {PASOS.length}
          </span>
          {ultimo ? (
            <button type="button" className="btn btn-primary" onClick={onCerrar}>
              {tr('¡A jugar!', "Let's play!")}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setI(i + 1)} aria-label={tr('Siguiente', 'Next')}>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
