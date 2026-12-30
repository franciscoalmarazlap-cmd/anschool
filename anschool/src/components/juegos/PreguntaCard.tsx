'use client';

import { useEffect, useState } from 'react';
import type { PublicQ } from '@/modules/multi/types';
import { useReducir } from './useSala';
import s from './juegos.module.css';
import type { Tr } from './tipos';

export interface Resultado {
  correcta?: boolean;
  correctaIndice?: number;
  explicacion?: string;
  pts?: number;
}

export default function PreguntaCard({
  q,
  tr,
  puedeResponder,
  onResponder,
  etiqueta
}: {
  q: PublicQ;
  tr: Tr;
  puedeResponder: boolean;
  onResponder: (indice: number) => Promise<{ ok: boolean; error: string; resp: Resultado }>;
  etiqueta?: string;
}) {
  const reducir = useReducir();
  const [sel, setSel] = useState<number | null>(null);
  const [res, setRes] = useState<Resultado | null>(null);
  const [err, setErr] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    setSel(null);
    setRes(null);
    setErr('');
    setEnviando(false);
  }, [q.id]);

  const enviar = async (i: number) => {
    if (!puedeResponder || enviando || sel !== null) return;
    setSel(i);
    setEnviando(true);
    const r = await onResponder(i);
    setEnviando(false);
    if (!r.ok) {
      setErr(r.error);
      setSel(null);
      return;
    }
    setRes(r.resp);
  };

  const dif = q.dificultad === 'facil' ? tr('Fácil', 'Easy') : q.dificultad === 'media' ? tr('Media', 'Medium') : tr('Difícil', 'Hard');
  return (
    <div className={`card space-y-3 p-4 ${reducir ? '' : s.pop}`}>
      <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wide text-muted">
        <span>{etiqueta ?? tr('Pregunta', 'Question')}</span>
        <span className="chip">{dif}</span>
      </div>
      <p className="text-base font-bold leading-snug">{q.enunciado}</p>
      <div className="grid gap-2">
        {q.opciones.map((o, i) => {
          let borde = 'border-line';
          if (res && res.correctaIndice !== undefined) {
            if (i === res.correctaIndice) borde = 'border-emerald-500 bg-emerald-500/15';
            else if (i === sel) borde = 'border-red-500 bg-red-500/15';
          } else if (i === sel) borde = 'border-accent bg-card-2';
          return (
            <button
              key={i}
              type="button"
              disabled={!puedeResponder || sel !== null}
              onClick={() => void enviar(i)}
              className={`flex min-h-[44px] items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition disabled:cursor-default ${borde} ${puedeResponder && sel === null ? 'hover:bg-card-2' : ''}`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-card-2 text-xs font-black">{String.fromCharCode(65 + i)}</span>
              <span>{o}</span>
            </button>
          );
        })}
      </div>
      {!puedeResponder && sel === null ? <p className="text-xs text-muted">{tr('Solo lectura: no te toca responder.', 'Read only: it is not your turn to answer.')}</p> : null}
      {err ? <p role="alert" className="text-sm font-bold text-red-400">{err}</p> : null}
      {res ? (
        <p role="status" className={`text-sm font-bold ${res.correcta ? 'text-emerald-400' : 'text-red-400'}`}>
          {res.correcta ? tr('¡Correcto!', 'Correct!') : tr('Incorrecto', 'Incorrect')}
          {typeof res.pts === 'number' && res.pts > 0 ? ` +${res.pts}` : ''}
          {res.explicacion ? <span className="ml-1 font-normal text-muted">{res.explicacion}</span> : null}
        </p>
      ) : null}
    </div>
  );
}
