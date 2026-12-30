'use client';

import { useEffect, useRef, useState } from 'react';
import { esMiTurno, jugadorActual, unidadActual } from '@/modules/multi/engines/snakes';
import { participantesTrivia } from '@/modules/multi/engines/trivia';
import type { CarreraState, Dificultad, Modo, PublicQ, SerpState, TriviaState } from '@/modules/multi/types';
import { Aviso } from '@/components/admin/ui';
import PistaCarrera from './PistaCarrera';
import PreguntaCard from './PreguntaCard';
import TableroSerpientes from './TableroSerpientes';
import { BarraTiempo, Dado3D, NumeroAnimado } from './Visuales';
import { useTick, type RespAccion } from './useSala';
import { colorUnidad, etiquetaUnidad, type Tr } from './tipos';

interface Props<E> {
  estado: E;
  modo: Modo;
  yo: string;
  tr: Tr;
  nombres: Record<string, string>;
  ahora: () => number;
  accion: (b: Record<string, unknown>) => Promise<RespAccion>;
  participo: boolean;
}

export function VistaSerpientes({ estado: e, modo, yo, tr, nombres, ahora, accion, participo }: Props<SerpState>) {
  const [tirando, setTirando] = useState(false);
  const [err, setErr] = useState('');
  const u = unidadActual(e);
  const quien = jugadorActual(e);
  const miTurno = participo && esMiTurno(e, yo);
  const activo = e.fase !== 'fin';
  useTick(() => ahora() - e.turno_ms >= e.limite_turno_ms, () => void accion({ tipo: 'tick' }), activo);

  const tirar = async () => {
    setTirando(true);
    setErr('');
    const r = await accion({ tipo: 'tirar' });
    setTirando(false);
    if (!r.ok) setErr(r.error);
  };

  const valor = e.dado ?? e.ultimo?.dado ?? null;
  const giro = e.contador * 2 + (e.fase === 'responder' ? 1 : 0);
  const m = e.ultimo;
  const dificultad = e.dificultad === 'facil' ? tr('fácil', 'easy') : e.dificultad === 'media' ? tr('media', 'medium') : tr('difícil', 'hard');

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <TableroSerpientes unidades={e.unidades} ultimo={e.ultimo} actual={e.fase === 'fin' ? -1 : u.id} />
      <div className="space-y-3">
        <div className="card space-y-3 p-4 text-center">
          <Dado3D valor={valor && (e.fase === 'responder' || e.ultimo) ? valor : null} giro={giro} />
          {e.fase !== 'fin' ? (
            <>
              <p className="text-sm font-bold" aria-live="polite">
                <span className="mr-1.5 inline-block h-3 w-3 rounded-full align-middle" style={{ background: colorUnidad(u.id) }} />
                {tr('Turno de', 'Turn of')} {nombres[quien] ?? etiquetaUnidad(u, modo, tr)}
                {modo !== 'individual' ? <span className="text-muted"> ({etiquetaUnidad(u, modo, tr)})</span> : null}
              </p>
              {e.fase === 'tirar' && miTurno ? (
                <button type="button" onClick={() => void tirar()} disabled={tirando} className="btn btn-primary w-full">
                  {tr('Tirar dado', 'Roll dice')}
                </button>
              ) : null}
              {e.fase === 'responder' ? (
                <p className="text-xs text-muted">
                  {tr('Dado', 'Dice')} {e.dado} → {tr('pregunta', 'question')} {dificultad}
                </p>
              ) : null}
              <BarraTiempo iniciaMs={e.turno_ms} finMs={e.turno_ms + e.limite_turno_ms} ahora={ahora} />
            </>
          ) : null}
          {err ? <Aviso tipo="error">{err}</Aviso> : null}
          {m ? (
            <p className="rounded-xl bg-card-2 px-3 py-2 text-xs font-semibold" role="status">
              {m.tiempo
                ? tr('Se acabó el tiempo: turno saltado.', 'Time is up: turn skipped.')
                : `${nombres[m.usuario] ?? ''}: ${m.correcta ? tr('acertó', 'got it right') : tr('falló', 'missed')} (${m.dado})`}
              {m.salto ? ` · ${m.salto.tipo === 'escalera' ? '🪜' : '🐍'} ${m.desde}→${m.salto.a}` : ''}
              {m.rebote ? ` · ${tr('rebote', 'bounce')}` : ''}
            </p>
          ) : null}
        </div>
        {e.fase === 'responder' && e.pregunta ? (
          <PreguntaCard
            q={e.pregunta}
            tr={tr}
            puedeResponder={miTurno}
            onResponder={async (i) => {
              const r = await accion({ tipo: 'responder', indice: i, pregunta: e.pregunta?.id });
              return { ok: r.ok, error: r.error, resp: r.resp };
            }}
          />
        ) : null}
        <Marcador
          filas={e.unidades.map((x) => ({ id: x.id, etiqueta: etiquetaUnidad(x, modo, tr), valor: x.pos, mia: x.miembros.includes(yo) }))}
          sufijo="/100"
        />
      </div>
    </div>
  );
}

export function Marcador({ filas, sufijo }: { filas: Array<{ id: number; etiqueta: string; valor: number; mia: boolean }>; sufijo?: string }) {
  const orden = filas.slice().sort((a, b) => b.valor - a.valor || a.id - b.id);
  return (
    <ul className="card space-y-1 p-3 text-sm">
      {orden.map((f) => (
        <li key={f.id} className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-semibold">
            <span className="h-3 w-3 rounded-full" style={{ background: colorUnidad(f.id) }} />
            {f.etiqueta}
          </span>
          <span className={`font-black ${f.mia ? 'text-accent' : ''}`}>
            <NumeroAnimado valor={f.valor} />
            {sufijo ? <span className="text-xs text-muted">{sufijo}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function VistaTrivia({ estado: e, modo, yo, tr, nombres, ahora, accion, participo }: Props<TriviaState>) {
  const previa = useRef<PublicQ | null>(null);
  const [revelada, setRevelada] = useState<PublicQ | null>(null);
  const [seg, setSeg] = useState(0);
  const total = participantesTrivia(e).length;
  const activo = e.fase === 'pregunta';
  const fin = e.abierta_ms + e.limite_ms;
  const jit = useTick(
    () => ahora() >= fin || (Object.keys(e.resp).length >= total && ahora() >= e.abierta_ms),
    () => void accion({ tipo: 'tick' }),
    activo
  );

  useEffect(() => {
    const id = setInterval(() => setSeg(Math.ceil((e.abierta_ms - ahora()) / 1000)), 200);
    return () => clearInterval(id);
  }, [e.abierta_ms, ahora]);

  useEffect(() => {
    if (e.pregunta && previa.current && previa.current.id !== e.pregunta.id) setRevelada(previa.current);
    if (e.fase === 'fin' && previa.current) setRevelada(previa.current);
    if (e.pregunta) previa.current = e.pregunta;
  }, [e.pregunta ? e.pregunta.id : '', e.fase]);

  const abierta = seg <= 0;
  const miResp = e.resp[yo];
  const puede = participo && abierta && !miResp && activo;
  const unaMia = e.unidades.find((x) => x.miembros.includes(yo));
  void jit;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-3">
        {activo ? (
          <>
            <div className="flex items-center justify-between text-sm font-bold">
              <span>
                {tr('Pregunta', 'Question')} {Math.min(e.idx + 1, e.total)}/{e.total}
              </span>
              <span className="text-muted">{Object.keys(e.resp).length}/{total} {tr('respondieron', 'answered')}</span>
            </div>
            {abierta ? (
              <BarraTiempo iniciaMs={e.abierta_ms} finMs={fin} ahora={ahora} />
            ) : (
              <p className="card p-3 text-center text-lg font-black" role="status">
                {tr('Prepárate…', 'Get ready…')} {seg}
              </p>
            )}
            {revelada && e.anterior && !abierta ? (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm">
                <b>{tr('La respuesta correcta era', 'The correct answer was')}:</b> {revelada.opciones[e.anterior.correcta] ?? ''}
                {e.anterior.explicacion ? <span className="text-muted"> — {e.anterior.explicacion}</span> : null}
              </div>
            ) : null}
            {e.pregunta && abierta ? (
              miResp ? (
                <div className="card space-y-1 p-4 text-center" role="status">
                  <p className="text-lg font-black">{tr('Respuesta enviada', 'Answer sent')} ✔</p>
                  <p className="text-sm text-muted">
                    {miResp.pts > 0 ? `+${miResp.pts} ${tr('puntos', 'points')}` : tr('Sin puntos esta vez', 'No points this time')}
                  </p>
                  <p className="text-xs text-muted">{tr('Esperando a los demás…', 'Waiting for the others…')}</p>
                </div>
              ) : (
                <PreguntaCard
                  q={e.pregunta}
                  tr={tr}
                  puedeResponder={puede}
                  onResponder={async (i) => {
                    const r = await accion({ tipo: 'responder', indice: i, pregunta: e.pregunta?.id });
                    return { ok: r.ok, error: r.error, resp: r.resp };
                  }}
                />
              )
            ) : null}
          </>
        ) : (
          <p className="card p-4 text-center font-bold">{tr('Trivia terminada', 'Trivia finished')}</p>
        )}
      </div>
      <div className="space-y-3">
        <Marcador filas={e.unidades.map((x) => ({ id: x.id, etiqueta: etiquetaUnidad(x, modo, tr), valor: x.puntos, mia: x.miembros.includes(yo) }))} />
        {unaMia && modo !== 'individual' ? (
          <ul className="card space-y-1 p-3 text-xs">
            {unaMia.miembros.map((m) => (
              <li key={m} className="flex justify-between">
                <span>{nombres[m] ?? ''}</span>
                <b>{e.pts_usuario[m] ?? 0}</b>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

const DIFS: Dificultad[] = ['facil', 'media', 'dificil'];

export function VistaCarrera({ estado: e, modo, yo, tr, nombres, ahora, accion, participo }: Props<CarreraState>) {
  const [siguiente, setSiguiente] = useState<Dificultad>('media');
  const [flash, setFlash] = useState<{ ok: boolean; avance: number; nitro: boolean } | null>(null);
  const activo = e.fase === 'carrera';
  useTick(() => e.fin_ms !== null && ahora() >= e.fin_ms, () => void accion({ tipo: 'tick' }), activo && e.fin_ms !== null);
  const q = e.actual[yo] ?? null;
  const etq = (d: Dificultad) => (d === 'facil' ? tr('Fácil +6', 'Easy +6') : d === 'media' ? tr('Media +10', 'Medium +10') : tr('Difícil +15', 'Hard +15'));
  const feed = e.eventos.slice().reverse().slice(0, 5);

  return (
    <div className="space-y-4">
      {e.fin_ms !== null && activo ? <BarraTiempo iniciaMs={e.fin_ms - 1} finMs={e.fin_ms} ahora={ahora} /> : null}
      <PistaCarrera estado={e} modo={modo} tr={tr} yo={yo} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-3">
          {participo && activo && q ? (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="text-muted">{tr('Siguiente pregunta', 'Next question')}:</span>
                {DIFS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSiguiente(d)}
                    aria-pressed={siguiente === d}
                    className={`chip ${siguiente === d ? 'font-black text-accent' : ''}`}
                  >
                    {etq(d)}
                  </button>
                ))}
              </div>
              <PreguntaCard
                q={q}
                tr={tr}
                puedeResponder
                onResponder={async (i) => {
                  const r = await accion({ tipo: 'responder', indice: i, pregunta: q.id, siguiente });
                  if (r.ok) setFlash({ ok: r.resp.correcta === true, avance: Number(r.resp.avance ?? 0), nitro: r.resp.nitro === true });
                  return { ok: r.ok, error: r.error, resp: r.resp };
                }}
              />
              {flash ? (
                <p className="text-center text-sm font-black" role="status">
                  {flash.nitro ? '⚡ NITRO! ' : ''}
                  {flash.avance > 0 ? `+${flash.avance}` : flash.avance < 0 ? String(flash.avance) : tr('Sin avance', 'No progress')}
                </p>
              ) : null}
            </>
          ) : participo && activo ? (
            <Aviso tipo="info">{tr('Cargando tu siguiente pregunta…', 'Loading your next question…')}</Aviso>
          ) : null}
        </div>
        <ul className="card space-y-1 p-3 text-xs">
          {feed.length === 0 ? <li className="text-muted">{tr('Aún no hay jugadas', 'No plays yet')}</li> : null}
          {feed.map((f) => (
            <li key={f.n} className="flex justify-between gap-2">
              <span className="truncate">
                {f.ok ? '✅' : '❌'} {nombres[f.usuario] ?? ''}
                {f.nitro ? ' ⚡' : ''}
              </span>
              <b>{f.avance !== 0 ? (f.avance > 0 ? `+${f.avance}` : f.avance) : ''}</b>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
