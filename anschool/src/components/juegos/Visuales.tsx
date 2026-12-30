'use client';

import { useEffect, useRef, useState } from 'react';
import Confetti from '@/modules/challenge-zone/ui/Confetti';
import { useReducir } from './useSala';
import s from './juegos.module.css';
import type { Cierre, Modo } from '@/modules/multi/types';
import { colorUnidad, etiquetaUnidad, type Tr } from './tipos';
import { EscenarioPodio, Medalla, Trofeo } from './arte/PodioArte';

const PIPS: Record<number, Array<[number, number]>> = {
  1: [[2, 2]],
  2: [[1, 1], [3, 3]],
  3: [[1, 1], [2, 2], [3, 3]],
  4: [[1, 1], [1, 3], [3, 1], [3, 3]],
  5: [[1, 1], [1, 3], [2, 2], [3, 1], [3, 3]],
  6: [[1, 1], [2, 1], [3, 1], [1, 3], [2, 3], [3, 3]]
};

const ROT: Record<number, [number, number]> = {
  1: [0, 0],
  6: [0, 180],
  2: [0, -90],
  5: [0, 90],
  3: [-90, 0],
  4: [90, 0]
};

export function Dado3D({ valor, giro, tam = 72 }: { valor: number | null; giro: number; tam?: number }) {
  const v = valor && valor >= 1 && valor <= 6 ? valor : 1;
  const [rx, ry] = ROT[v];
  const extra = giro * 720;
  const transform = valor ? `rotateX(${rx + extra}deg) rotateY(${ry + extra}deg)` : 'rotateX(-24deg) rotateY(32deg)';
  return (
    <div aria-label={valor ? String(valor) : ''} role="img">
      <div className={`${s.escena} ${valor ? '' : s.flota}`} style={{ ['--s' as string]: `${tam}px` }}>
        <div className={s.cubo} style={{ transform }}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className={`${s.cara} ${s['f' + n]}`}>
              {PIPS[n].map(([r, c], i) => (
                <span key={i} className={s.pip} style={{ gridRow: r, gridColumn: c }} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className={s.sombra} />
    </div>
  );
}

export function NumeroAnimado({ valor, ms = 600 }: { valor: number; ms?: number }) {
  const reducir = useReducir();
  const [mostrado, setMostrado] = useState(valor);
  const previo = useRef(valor);
  useEffect(() => {
    if (reducir || previo.current === valor) {
      previo.current = valor;
      setMostrado(valor);
      return;
    }
    const desde = previo.current;
    const t0 = performance.now();
    let raf = 0;
    const paso = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      setMostrado(Math.round(desde + (valor - desde) * e));
      if (k < 1) raf = requestAnimationFrame(paso);
      else previo.current = valor;
    };
    raf = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(raf);
      previo.current = valor;
    };
  }, [valor, ms, reducir]);
  return <span className="tabular-nums">{mostrado}</span>;
}

export function BarraTiempo({ iniciaMs, finMs, ahora }: { iniciaMs: number; finMs: number; ahora: () => number }) {
  const [pct, setPct] = useState(100);
  const [seg, setSeg] = useState(0);
  useEffect(() => {
    const calc = () => {
      const total = Math.max(1, finMs - iniciaMs);
      const resto = Math.max(0, finMs - ahora());
      setPct(Math.min(100, (resto / total) * 100));
      setSeg(Math.ceil(resto / 1000));
    };
    calc();
    const id = setInterval(calc, 150);
    return () => clearInterval(id);
  }, [iniciaMs, finMs, ahora]);
  const color = pct > 50 ? '#10b981' : pct > 25 ? '#f59e0b' : '#ef4444';
  return (
    <div className="flex items-center gap-2" role="timer" aria-live="off">
      <div className={`${s.barra} flex-1`}>
        <div className={s.barraRel} style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="w-9 text-right text-sm font-black tabular-nums">{seg}s</span>
    </div>
  );
}

export function Podio({ cierre, modo, nombres, yo, tr, miembros }: { cierre: Cierre; modo: Modo; nombres: Record<string, string>; yo: string; tr: Tr; miembros: Record<number, string[]> }) {
  const top = cierre.ranking.slice(0, 3);
  const orden = [top[1], top[0], top[2]].filter(Boolean);
  const alturas: Record<number, string> = { 1: 'h-28', 2: 'h-20', 3: 'h-14' };
  const mios = cierre.liga[yo];
  const soyTop = cierre.ranking.some((r) => r.puesto <= 3 && (miembros[r.equipo] ?? []).includes(yo));
  return (
    <section className="card relative isolate space-y-4 overflow-hidden p-4 text-center" aria-live="polite">
      <EscenarioPodio />
      <Confetti run={soyTop ? 1 : 0} />
      <Trofeo />
      <h2 className="text-xl font-black">{tr('¡Podio final!', 'Final podium!')}</h2>
      <div className="flex items-end justify-center gap-2">
        {orden.map((r) => (
          <div key={r.equipo} className="w-24 sm:w-28">
            <div className="mb-1 truncate text-xs font-bold">
              {etiquetaUnidad({ id: r.equipo, nombre: r.nombre, miembros: miembros[r.equipo] ?? [] }, modo, tr)}
            </div>
            <div
              className={`${s.sube} ${alturas[Math.min(3, r.puesto)] ?? 'h-10'} flex flex-col items-center justify-start rounded-t-xl pt-1 shadow-lg`}
              style={{ backgroundColor: colorUnidad(r.equipo), backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,.38), rgba(255,255,255,0) 35%, rgba(0,0,0,.28))', boxShadow: 'inset 0 2px 0 rgba(255,255,255,.55)' }}
            >
              <Medalla puesto={r.puesto} />
              <span className="text-sm font-black text-white">
                <NumeroAnimado valor={r.puntaje} />
              </span>
            </div>
          </div>
        ))}
      </div>
      <ol className="space-y-1 text-left text-sm">
        {cierre.ranking.map((r) => (
          <li key={r.equipo} className="flex items-center justify-between rounded-lg bg-card-2 px-3 py-1.5">
            <span className="flex items-center gap-2">
              <span className="font-black">{r.puesto}.</span>
              <span className="h-3 w-3 rounded-full" style={{ background: colorUnidad(r.equipo) }} />
              {etiquetaUnidad({ id: r.equipo, nombre: r.nombre, miembros: miembros[r.equipo] ?? [] }, modo, tr)}
              <span className="text-xs text-muted">{(miembros[r.equipo] ?? []).map((m) => nombres[m] ?? '').filter(Boolean).join(', ')}</span>
            </span>
            <span className="font-black tabular-nums">{r.puntaje}</span>
          </li>
        ))}
      </ol>
      {typeof mios === 'number' ? (
        <p className="rounded-xl border border-line bg-card-2 px-3 py-2 text-sm font-bold">
          {tr('Puntos de liga ganados', 'League points earned')}: +{mios}
        </p>
      ) : null}
    </section>
  );
}
