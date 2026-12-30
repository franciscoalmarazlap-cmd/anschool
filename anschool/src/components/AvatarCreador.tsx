'use client';

import { useState } from 'react';
import { Dices } from 'lucide-react';
import { useApp } from '@/lib/appContext';
import { pick } from '@/lib/i18n';
import {
  BARBAS,
  BOCAS,
  codificar,
  COLORES_LABIOS,
  COLORES_OJOS,
  COLORES_PELO,
  COLORES_PIEL,
  COLORES_ROPA,
  decodificar,
  FONDOS,
  LENTES,
  NOMBRES_LABIOS,
  NOMBRES_OJOS,
  NOMBRES_PELO,
  NOMBRES_PIEL,
  PEINADOS,
  personaAleatoria,
  personaPorDefecto,
  ROPAS,
  type GeneroAv,
  type PersonaAv
} from '@/lib/avatarPersona';
import { PersonaSvg } from '@/components/Avatar';

type Pestana = 'cabello' | 'barba' | 'rostro' | 'ropa' | 'extras';

function Muestras({ titulo, colores, actual, onElegir, nombres }: { titulo: string; colores: string[]; actual: number; onElegir: (i: number) => void; nombres?: string[] }) {
  return (
    <div>
      <p className="mb-1 text-[0.7rem] font-extrabold uppercase tracking-wide text-muted">{titulo}</p>
      <div className="flex flex-wrap gap-1.5">
        {colores.map((c, i) => (
          <button
            key={c}
            type="button"
            onClick={() => onElegir(i)}
            aria-pressed={actual === i}
            aria-label={nombres ? nombres[i] : `${titulo} ${i + 1}`}
            title={nombres ? nombres[i] : undefined}
            className="h-8 w-8 rounded-full border-2 transition-transform hover:scale-110"
            style={{ backgroundColor: c, borderColor: actual === i ? '#fff' : 'var(--line)', boxShadow: actual === i ? '0 0 0 2px var(--accent)' : 'none' }}
          />
        ))}
      </div>
    </div>
  );
}

function Opciones({ titulo, ops, actual, onElegir, previa, cols = 5 }: { titulo: string; ops: Array<{ id: string; es: string; en: string }>; actual: string; onElegir: (id: string) => void; previa: (id: string) => PersonaAv; cols?: number }) {
  const { lang } = useApp();
  return (
    <div>
      <p className="mb-1 text-[0.7rem] font-extrabold uppercase tracking-wide text-muted">{titulo}</p>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {ops.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => onElegir(o.id)}
            aria-pressed={actual === o.id}
            className="flex flex-col items-center gap-0.5 rounded-xl border p-1 text-[0.62rem] font-bold leading-tight transition-transform hover:scale-105"
            style={{ borderColor: actual === o.id ? 'var(--accent)' : 'var(--line)', backgroundColor: actual === o.id ? 'color-mix(in srgb, var(--accent) 18%, transparent)' : 'transparent' }}
          >
            <span className="overflow-hidden rounded-full">
              <PersonaSvg p={previa(o.id)} size={46} redondo />
            </span>
            {pick(lang, { es: o.es, en: o.en })}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function AvatarCreador({ genero, value, onChange }: { genero: GeneroAv; value: string; onChange: (v: string) => void }) {
  const { lang } = useApp();
  const [tab, setTab] = useState<Pestana>('cabello');
  const actual = decodificar(value);
  const p: PersonaAv = actual && actual.genero === genero ? actual : personaPorDefecto(genero);
  const cambiar = (patch: Partial<PersonaAv>) => onChange(codificar({ ...p, ...patch }));
  const L = (es: string, en: string) => pick(lang, { es, en });
  const tabs: Array<[Pestana, string]> = [
    ['cabello', L('Cabello', 'Hair')],
    ...(genero === 'hombre' ? ([['barba', L('Barba', 'Beard')]] as Array<[Pestana, string]>) : []),
    ['rostro', L('Rostro', 'Face')],
    ['ropa', L('Ropa', 'Clothes')],
    ['extras', L('Extras', 'Extras')]
  ];
  return (
    <div className="space-y-3 rounded-2xl border p-3" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--card-2)' }}>
      <div className="flex items-center gap-3">
        <div className="overflow-hidden rounded-full border-2" style={{ borderColor: 'var(--accent)' }}>
          <PersonaSvg p={p} size={120} />
        </div>
        <div className="flex-1 space-y-2">
          <p className="text-sm font-black">{L('Crea tu personaje', 'Create your character')}</p>
          <button type="button" className="btn btn-ghost !min-h-9 !px-3 text-xs" onClick={() => onChange(codificar(personaAleatoria(genero)))}>
            <Dices size={15} aria-hidden="true" /> {L('Sorpréndeme', 'Surprise me')}
          </button>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto" role="tablist">
        {tabs.map(([id, n]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`chip whitespace-nowrap ${tab === id ? 'font-black text-accent' : ''}`}>
            {n}
          </button>
        ))}
      </div>

      {tab === 'cabello' ? (
        <div className="space-y-3">
          <Opciones titulo={L('Corte de cabello', 'Haircut')} ops={PEINADOS[genero]} actual={p.peinado} onElegir={(id) => cambiar({ peinado: id })} previa={(id) => ({ ...p, peinado: id })} />
          <Muestras
            titulo={L('Color de cabello', 'Hair color')}
            colores={COLORES_PELO}
            nombres={NOMBRES_PELO}
            actual={p.pelo}
            onElegir={(i) => cambiar({ pelo: i, barbaColor: p.barbaColor === p.pelo ? i : p.barbaColor })}
          />
        </div>
      ) : null}

      {tab === 'barba' && genero === 'hombre' ? (
        <div className="space-y-3">
          <Opciones titulo={L('Estilo de barba', 'Beard style')} ops={BARBAS} actual={p.barba} onElegir={(id) => cambiar({ barba: id })} previa={(id) => ({ ...p, barba: id })} cols={4} />
          {p.barba !== 'ninguna' ? <Muestras titulo={L('Color de barba', 'Beard color')} colores={COLORES_PELO} nombres={NOMBRES_PELO} actual={p.barbaColor} onElegir={(i) => cambiar({ barbaColor: i })} /> : null}
        </div>
      ) : null}

      {tab === 'rostro' ? (
        <div className="space-y-3">
          <Muestras titulo={L('Tono de piel', 'Skin tone')} colores={COLORES_PIEL} nombres={NOMBRES_PIEL} actual={p.piel} onElegir={(i) => cambiar({ piel: i })} />
          <Muestras titulo={L('Color de ojos', 'Eye color')} colores={COLORES_OJOS} nombres={NOMBRES_OJOS} actual={p.ojos} onElegir={(i) => cambiar({ ojos: i })} />
          <Opciones titulo={L('Expresión', 'Expression')} ops={BOCAS} actual={p.boca} onElegir={(id) => cambiar({ boca: id })} previa={(id) => ({ ...p, boca: id })} cols={3} />
          {genero === 'mujer' ? <Muestras titulo={L('Color de labios', 'Lip color')} colores={COLORES_LABIOS} nombres={NOMBRES_LABIOS} actual={p.labios} onElegir={(i) => cambiar({ labios: i })} /> : null}
        </div>
      ) : null}

      {tab === 'ropa' ? (
        <div className="space-y-3">
          <Opciones titulo={L('Prenda', 'Garment')} ops={ROPAS} actual={p.ropa} onElegir={(id) => cambiar({ ropa: id })} previa={(id) => ({ ...p, ropa: id })} cols={3} />
          <Muestras titulo={L('Color de la prenda', 'Garment color')} colores={COLORES_ROPA} actual={p.ropaColor} onElegir={(i) => cambiar({ ropaColor: i })} />
          <Muestras titulo={L('Fondo', 'Background')} colores={FONDOS.map((f) => f[0])} actual={p.fondo} onElegir={(i) => cambiar({ fondo: i })} />
        </div>
      ) : null}

      {tab === 'extras' ? (
        <div className="space-y-3">
          <Opciones titulo={L('Lentes', 'Glasses')} ops={LENTES} actual={p.lentes} onElegir={(id) => cambiar({ lentes: id })} previa={(id) => ({ ...p, lentes: id })} cols={4} />
          <div className="flex flex-wrap gap-3 text-xs font-bold">
            {genero === 'mujer' ? (
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={p.aretes} onChange={(e) => cambiar({ aretes: e.target.checked })} /> {L('Aretes', 'Earrings')}
              </label>
            ) : null}
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={p.audifonos} onChange={(e) => cambiar({ audifonos: e.target.checked })} /> {L('Audífonos', 'Headphones')}
            </label>
          </div>
        </div>
      ) : null}
    </div>
  );
}
