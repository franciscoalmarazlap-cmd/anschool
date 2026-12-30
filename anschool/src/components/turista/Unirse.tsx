'use client';

import { useState } from 'react';
import { useTr } from '@/components/admin/ui';
import type { Forma } from '@/modules/turista/engine/types';
import EdificioIcono from './Edificio';
import { COLORES_EMPRESA } from './tipos';

export default function Unirse({ ocupado, onUnirse }: { ocupado: boolean; onUnirse: (nombre: string, forma: Forma, color: string) => void }) {
  const tr = useTr();
  const [nombre, setNombre] = useState('');
  const [forma, setForma] = useState<Forma>('torre');
  const [color, setColor] = useState(COLORES_EMPRESA[0]);
  const formas: Array<[Forma, string]> = [
    ['rectangular', tr('Rectangular', 'Rectangular')],
    ['cuadrada', tr('Cuadrada', 'Square')],
    ['torre', tr('Torre', 'Tower')]
  ];
  return (
    <div className="tt-root mx-auto max-w-md space-y-4 rounded-3xl border border-emerald-500/40 bg-[#050505] p-5">
      <h2 className="text-lg font-black text-emerald-300">{tr('¡Crea tu Empresa!', 'Create your Company!')}</h2>
      <label className="block text-xs font-bold uppercase text-slate-400">
        {tr('Nombre', 'Name')}
        <input className="input mt-1" maxLength={30} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder={tr('Mi Empresa Global', 'My Global Company')} />
      </label>
      <div>
        <p className="mb-1 text-xs font-bold uppercase text-slate-400">{tr('Forma del edificio', 'Building shape')}</p>
        <div className="grid grid-cols-3 gap-2">
          {formas.map(([f, n]) => (
            <button key={f} type="button" onClick={() => setForma(f)} className="flex flex-col items-center rounded-xl border p-2 text-xs font-bold" style={{ borderColor: forma === f ? color : '#262626', background: forma === f ? `${color}15` : 'transparent' }} aria-pressed={forma === f}>
              <EdificioIcono forma={f} color={color} nivel={3} tam={52} />
              {n}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1 text-xs font-bold uppercase text-slate-400">{tr('Color', 'Color')}</p>
        <div className="flex flex-wrap items-center gap-2">
          {COLORES_EMPRESA.map((c) => (
            <button key={c} type="button" onClick={() => setColor(c)} aria-label={c} aria-pressed={color === c} className="h-8 w-8 rounded-full border-2" style={{ background: c, borderColor: color === c ? '#fff' : 'transparent' }} />
          ))}
          <input type="color" value={color} onChange={(e) => setColor(e.target.value.toUpperCase())} aria-label={tr('Color personalizado', 'Custom color')} className="h-8 w-10 rounded bg-transparent" />
        </div>
      </div>
      <button type="button" className="btn btn-primary w-full" disabled={ocupado || nombre.trim().length < 1} onClick={() => onUnirse(nombre.trim(), forma, color)}>
        {tr('Entrar al tablero (500 AnCoins de capital)', 'Join the board (500 AnCoins capital)')}
      </button>
    </div>
  );
}
