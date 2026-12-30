'use client';

import { useEffect, useState } from 'react';
import { useTr } from '@/components/admin/ui';
import { eventoActivo, textoEvento } from '@/modules/turista/engine/eventos';
import { fechaLocal } from '@/modules/turista/engine/racha';
import type { EstadoJuego, EventoProgramado, LadoTablero } from '@/modules/turista/engine/types';
import { useApp } from '@/lib/appContext';
import { pick } from '@/lib/i18n';
import { fmt } from './tipos';

const LADOS_OPC: Array<[LadoTablero, string, string]> = [
  ['africa', 'África', 'Africa'],
  ['asia', 'Asia y Oceanía', 'Asia & Oceania'],
  ['europa', 'Europa', 'Europe'],
  ['america', 'América', 'Americas']
];

function nuevo(): EventoProgramado {
  const hoy = fechaLocal(Date.now());
  const fin = fechaLocal(Date.now() + 6 * 86400000);
  return { id: '', desde: hoy, hasta: fin, tipo: 'renta', lado: 'africa', mult: 1.5, titulo: '', premio: { texto: '', xp: 0, ancoins: 0 } };
}

export default function EventosAdmin({ estado, guardar }: { estado: EstadoJuego; guardar: (eventos: EventoProgramado[], auto: boolean) => Promise<void> }) {
  const tr = useTr();
  const { lang } = useApp();
  const [lista, setLista] = useState<EventoProgramado[]>(estado.config.eventos);
  const [auto, setAuto] = useState<boolean>(estado.config.eventosAuto !== false);
  const [guardando, setGuardando] = useState(false);
  useEffect(() => {
    setLista(estado.config.eventos);
    setAuto(estado.config.eventosAuto !== false);
  }, [estado.config.eventos, estado.config.eventosAuto]);
  const cambiar = (i: number, p: Partial<EventoProgramado>) => setLista((l) => l.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const premio = (i: number, p: Partial<EventoProgramado['premio']>) => setLista((l) => l.map((x, k) => (k === i ? { ...x, premio: { ...x.premio, ...p } } : x)));
  const activo = eventoActivo(estado.config, fechaLocal(Date.now()));
  const enviar = async () => {
    setGuardando(true);
    await guardar(lista, auto);
    setGuardando(false);
  };
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-black">🎉 {tr('Eventos semanales y premios', 'Weekly events and prizes')}</h3>
      <p className="text-xs text-muted">{tr('Un evento programado multiplica la renta o el bono de vuelta de un lado del tablero. Al terminar, gana quien más haya aumentado su valor neto y recibe el premio que definas.', 'A scheduled event multiplies rent or lap bonus on one side of the board. When it ends, whoever grew net worth the most wins the prize you set.')}</p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
        {tr('Rotación automática cuando no haya evento programado (sin premio)', 'Automatic rotation when nothing is scheduled (no prize)')}
      </label>
      {activo ? (
        <p className="rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/10 px-3 py-1.5 text-xs font-bold">
          ▶ {tr('Activo ahora', 'Active now')}: {pick(lang, textoEvento(activo))}
        </p>
      ) : null}
      <ul className="space-y-2">
        {lista.map((ev, i) => (
          <li key={`${ev.id}-${i}`} className="space-y-2 rounded-xl border border-line p-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <label className="text-xs">
                {tr('Desde', 'From')}
                <input className="input" type="date" value={ev.desde} onChange={(e) => cambiar(i, { desde: e.target.value })} />
              </label>
              <label className="text-xs">
                {tr('Hasta', 'To')}
                <input className="input" type="date" value={ev.hasta} onChange={(e) => cambiar(i, { hasta: e.target.value })} />
              </label>
              <label className="text-xs">
                {tr('Tipo', 'Type')}
                <select className="input" value={ev.tipo} onChange={(e) => cambiar(i, { tipo: e.target.value as 'renta' | 'bono' })}>
                  <option value="renta">{tr('Renta', 'Rent')}</option>
                  <option value="bono">{tr('Bono de vuelta', 'Lap bonus')}</option>
                </select>
              </label>
              <label className="text-xs">
                {tr('Lado', 'Side')}
                <select className="input" value={ev.lado} onChange={(e) => cambiar(i, { lado: e.target.value as LadoTablero })}>
                  {LADOS_OPC.map(([v, es, en]) => (
                    <option key={v} value={v}>
                      {lang === 'en' ? en : es}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <label className="col-span-2 text-xs">
                {tr('Título', 'Title')}
                <input className="input" maxLength={60} value={ev.titulo} onChange={(e) => cambiar(i, { titulo: e.target.value })} />
              </label>
              <label className="text-xs">
                {tr('Multiplicador (1.1–3)', 'Multiplier (1.1–3)')}
                <input className="input" type="number" step="0.1" min={1.1} max={3} value={ev.mult} onChange={(e) => cambiar(i, { mult: Number(e.target.value) })} />
              </label>
              <label className="col-span-2 text-xs sm:col-span-1">
                {tr('Premio (texto)', 'Prize (text)')}
                <input className="input" maxLength={80} value={ev.premio.texto} onChange={(e) => premio(i, { texto: e.target.value })} />
              </label>
              <label className="text-xs">
                {tr('Premio XP', 'Prize XP')}
                <input className="input" type="number" min={0} max={5000} value={ev.premio.xp} onChange={(e) => premio(i, { xp: Number(e.target.value) })} />
              </label>
              <label className="text-xs">
                {tr('Premio AnCoins', 'Prize AnCoins')}
                <input className="input" type="number" min={0} max={5000} value={ev.premio.ancoins} onChange={(e) => premio(i, { ancoins: Number(e.target.value) })} />
              </label>
              <div className="flex items-end">
                <button type="button" className="btn btn-ghost !text-red-400" onClick={() => setLista((l) => l.filter((_, k) => k !== i))}>
                  {tr('Quitar', 'Remove')}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-ghost" disabled={lista.length >= 20} onClick={() => setLista((l) => [...l, nuevo()])}>
          + {tr('Agregar evento', 'Add event')}
        </button>
        <button type="button" className="btn btn-primary" disabled={guardando} onClick={() => void enviar()}>
          {tr('Guardar eventos', 'Save events')}
        </button>
      </div>
      <div>
        <h4 className="mb-1 text-xs font-black uppercase text-muted">{tr('Premios entregados', 'Prizes awarded')}</h4>
        {(estado.premiosEvento ?? []).length === 0 ? <p className="text-xs text-muted">{tr('Aún no hay premios entregados.', 'No prizes awarded yet.')}</p> : null}
        <ul className="space-y-1 text-xs">
          {[...(estado.premiosEvento ?? [])].reverse().map((p) => (
            <li key={`${p.evento}-${p.t}`} className="rounded-lg bg-black/20 px-2 py-1">
              🥇 {p.nombre} · {p.titulo || p.evento} · +{fmt(p.ganancia)} {tr('valor neto', 'net worth')}
              {p.premio.xp ? ` · +${fmt(p.premio.xp)} XP` : ''}
              {p.premio.ancoins ? ` · +${fmt(p.premio.ancoins)} AnCoins` : ''}
              {p.premio.texto ? ` · ${p.premio.texto}` : ''}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
