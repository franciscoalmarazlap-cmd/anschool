'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { useTr } from '@/components/admin/ui';
import type { PreguntaPublica, RespAccion } from './tipos';

interface Detalle {
  id: string;
  correcta: boolean;
  correctaIndice: number;
  explicacion: string;
}

export default function PreguntasModal({
  titulo,
  subtitulo,
  preguntas,
  onEnviar,
  onCerrar
}: {
  titulo: string;
  subtitulo?: string;
  preguntas: PreguntaPublica[];
  onEnviar: (respuestas: number[]) => Promise<RespAccion>;
  onCerrar: (cancelar: boolean) => void;
}) {
  const tr = useTr();
  const [resp, setResp] = useState<number[]>(() => preguntas.map(() => -1));
  const [enviando, setEnviando] = useState(false);
  const [final, setFinal] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');
  const completo = resp.every((r) => r >= 0);
  const enviar = async () => {
    if (!completo || enviando) return;
    setEnviando(true);
    setError('');
    const r = await onEnviar(resp);
    setEnviando(false);
    if (r.ok) setFinal(r.resp);
    else setError(r.error);
  };
  const detalle = (final?.detalle as Detalle[] | undefined) ?? [];
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-2 sm:items-center" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-emerald-500/40 bg-[#050505] p-4">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-black text-emerald-300">{titulo}</h2>
            {subtitulo ? <p className="text-xs text-slate-400">{subtitulo}</p> : null}
          </div>
          <button type="button" onClick={() => onCerrar(!final)} aria-label={tr('Cerrar', 'Close')} className="text-slate-400 hover:text-white">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <ol className="space-y-4">
          {preguntas.map((q, qi) => {
            const d = detalle.find((x) => x.id === q.id);
            return (
              <li key={q.id} className="rounded-xl border border-line bg-[#0a0a0a] p-3">
                <p className="text-sm font-bold">
                  {qi + 1}. {q.enunciado}
                </p>
                <div className="mt-2 grid gap-1.5">
                  {q.opciones.map((o, oi) => {
                    const elegida = resp[qi] === oi;
                    const correcta = d && d.correctaIndice === oi;
                    const mala = d && elegida && !d.correcta;
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={!!final}
                        onClick={() => setResp((r) => r.map((v, k) => (k === qi ? oi : v)))}
                        className="rounded-lg border px-3 py-2 text-left text-sm"
                        style={{ borderColor: correcta ? '#10B981' : mala ? '#fb7185' : elegida ? '#C0C0C0' : '#262626', background: correcta ? '#10B98122' : mala ? '#fb718522' : elegida ? '#ffffff0f' : 'transparent' }}
                      >
                        {o}
                      </button>
                    );
                  })}
                </div>
                {d && d.explicacion ? <p className="mt-2 text-xs text-slate-400">{d.explicacion}</p> : null}
              </li>
            );
          })}
        </ol>
        {error ? <p className="mt-2 text-sm text-red-400">{error}</p> : null}
        {final ? (
          <div className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
            {typeof final.pct === 'number' ? (
              <p className="font-black text-emerald-300">
                {String(final.aciertos)}/{String(final.total)} · {String(final.pct)}%
                {Number(final.dados) > 0 ? ` · +${String(final.dados)} ${tr('dados', 'dice')}` : ''}
                {final.tope ? ` · ${tr('tope diario de dados alcanzado', 'daily dice cap reached')}` : ''}
              </p>
            ) : typeof final.libre === 'boolean' ? (
              <p className="font-black text-emerald-300">{final.libre ? tr('¡Saliste del SAT!', 'You left the SAT!') : tr('No lograste salir del SAT esta vez', 'You did not leave the SAT this time')}</p>
            ) : (
              <p className="font-black text-emerald-300">{final.correcta ? tr('¡Correcto! Recibes el bono', 'Correct! Bonus earned') : tr('Respuesta incorrecta', 'Wrong answer')}</p>
            )}
            <button type="button" className="btn btn-primary mt-2" onClick={() => onCerrar(false)}>
              {tr('Continuar', 'Continue')}
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-primary mt-3 w-full" disabled={!completo || enviando} onClick={enviar}>
            {enviando ? tr('Calificando…', 'Grading…') : tr('Enviar respuestas', 'Submit answers')}
          </button>
        )}
      </div>
    </div>
  );
}
