'use client';

import type { CarreraState, Modo } from '@/modules/multi/types';
import { NumeroAnimado } from './Visuales';
import s from './juegos.module.css';
import { CocheMini, LlamaMini } from './arte/CocheMini';
import { colorUnidad, etiquetaUnidad, type Tr } from './tipos';

export default function PistaCarrera({ estado, modo, tr, yo }: { estado: CarreraState; modo: Modo; tr: Tr; yo: string }) {
  const ultimo = estado.eventos[estado.eventos.length - 1];
  return (
    <div className="space-y-2">
      {estado.unidades.map((u) => {
        const nitro = ultimo && ultimo.unidad === u.id && ultimo.nitro && ultimo.n === estado.contador;
        const mia = u.miembros.includes(yo);
        return (
          <div key={u.id} className="space-y-1">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorUnidad(u.id) }} />
                {etiquetaUnidad(u, modo, tr)}
                {mia ? <span className="chip">{tr('Tú', 'You')}</span> : null}
              </span>
              <span className="flex items-center gap-2 tabular-nums">
                {u.racha >= 2 ? <span title="streak">🔥{u.racha}</span> : null}
                {u.nitros > 0 ? <span title="nitro">⚡{u.nitros}</span> : null}
                <NumeroAnimado valor={u.pos} />
                <span className="text-muted">/100</span>
              </span>
            </div>
            <div className={s.pista} style={{ borderColor: mia ? colorUnidad(u.id) : undefined }}>
              <div className="absolute inset-y-0 left-0 opacity-30" style={{ width: `${u.pos}%`, background: colorUnidad(u.id), transition: 'width .9s cubic-bezier(.3,.9,.3,1)' }} />
              <div className={s.meta} />
              <div className={s.coche} style={{ left: `calc(${Math.min(u.pos, 96)}% )` }}>
                {nitro ? (
                  <span className={s.llama}>
                    <LlamaMini />
                  </span>
                ) : null}
                <CocheMini color={colorUnidad(u.id)} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
