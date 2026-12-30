'use client';

import { Mail, MessageSquare, X } from 'lucide-react';
import { efectoATexto } from '@/modules/turista/engine/cartas';
import type { UltimaCarta } from '@/modules/turista/engine/types';
import { useApp } from '@/lib/appContext';
import { useTr } from '@/components/admin/ui';

export function MazosCentro() {
  const tr = useTr();
  return (
    <div className="flex items-center gap-3" aria-label={tr('Mazos de cartas', 'Card decks')}>
      <div className="relative h-14 w-11" title={tr('Mensaje de texto', 'Text message')}>
        <span className="absolute inset-0 translate-x-1 translate-y-1 rounded-md border border-emerald-500/30 bg-[#0b0b0b]" />
        <span className="absolute inset-0 flex items-center justify-center rounded-md border border-emerald-400/70 bg-[#0d1512] text-emerald-400">
          <MessageSquare size={18} aria-hidden="true" />
        </span>
      </div>
      <div className="relative h-14 w-11" title={tr('Correo', 'Email')}>
        <span className="absolute inset-0 translate-x-1 translate-y-1 rounded-md border border-slate-400/30 bg-[#0b0b0b]" />
        <span className="absolute inset-0 flex items-center justify-center rounded-md border border-slate-300/70 bg-[#101010] text-slate-300">
          <Mail size={18} aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}

const CAT: Record<string, { es: string; en: string; color: string }> = {
  castigo: { es: 'Sanción', en: 'Penalty', color: '#fb7185' },
  recompensa: { es: 'Recompensa', en: 'Reward', color: '#10B981' },
  tip: { es: 'Recomendación', en: 'Tip', color: '#38bdf8' },
  pregunta: { es: 'Pregunta sorpresa', en: 'Surprise question', color: '#fbbf24' }
};

export function TarjetaCarta({ carta }: { carta: Pick<UltimaCarta, 'tipo' | 'categoria' | 'titulo' | 'texto' | 'efecto'> }) {
  const { lang } = useApp();
  const cat = CAT[carta.categoria] ?? CAT.tip;
  const ef = efectoATexto(carta.efecto, lang === 'en' ? 'en' : 'es');
  if (carta.tipo === 'mensaje') {
    return (
      <div className="tt-pop relative w-full max-w-sm overflow-hidden rounded-3xl border border-emerald-500/40 bg-[#0a0f0d] p-4 shadow-[0_0_30px_rgba(16,185,129,.25)]">
        <span className="tt-holo" aria-hidden="true" />
        <div className="mb-3 flex items-center gap-2 text-xs text-emerald-300">
          <MessageSquare size={14} aria-hidden="true" />
          <span className="font-bold">{lang === 'en' ? 'Text message' : 'Mensaje de texto'}</span>
          <span className="ml-auto rounded-full px-2 py-0.5 text-[10px] font-black" style={{ background: `${cat.color}22`, color: cat.color }}>
            {lang === 'en' ? cat.en : cat.es}
          </span>
        </div>
        <div className="rounded-2xl rounded-bl-sm bg-emerald-500/15 px-3 py-2">
          <p className="text-sm font-black text-emerald-200">{carta.titulo}</p>
          <p className="mt-1 text-sm text-slate-200">{carta.texto}</p>
        </div>
        <p className="mt-3 text-right text-xs font-black text-amber-300">{ef}</p>
      </div>
    );
  }
  return (
    <div className="tt-pop relative w-full max-w-sm overflow-hidden rounded-md border border-slate-400/50 bg-[#f5f5f0] p-4 text-[#111] shadow-[0_0_30px_rgba(192,192,192,.25)]">
      <span className="tt-holo" aria-hidden="true" />
      <div className="mb-2 flex items-center gap-2 border-b border-slate-300 pb-2 text-xs text-slate-600">
        <Mail size={14} aria-hidden="true" />
        <span className="font-bold">{lang === 'en' ? 'Global Markets Office' : 'Oficina de Mercados Globales'}</span>
        <span className="ml-auto font-black" style={{ color: cat.color }}>
          {lang === 'en' ? cat.en : cat.es}
        </span>
      </div>
      <p className="text-[11px] uppercase tracking-wide text-slate-500">{lang === 'en' ? 'Subject' : 'Asunto'}</p>
      <p className="text-sm font-black">{carta.titulo}</p>
      <p className="mt-2 text-sm leading-snug">{carta.texto}</p>
      <p className="mt-3 border-t border-slate-300 pt-2 text-right text-xs font-black text-emerald-700">{ef}</p>
    </div>
  );
}

export function CartaModal({ carta, onCerrar }: { carta: UltimaCarta; onCerrar: () => void }) {
  const tr = useTr();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label={tr('Carta', 'Card')} onClick={onCerrar}>
      <div className="relative w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onCerrar} className="absolute -right-2 -top-2 z-10 rounded-full bg-black p-1.5 text-white" aria-label={tr('Cerrar', 'Close')}>
          <X size={16} aria-hidden="true" />
        </button>
        <TarjetaCarta carta={carta} />
      </div>
    </div>
  );
}
