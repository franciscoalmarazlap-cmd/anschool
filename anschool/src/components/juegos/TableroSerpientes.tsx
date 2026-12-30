'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { coordenadas, ESCALERAS, SERPIENTES } from '@/modules/multi/engines/snakes';
import type { Movimiento, SerpUnidad } from '@/modules/multi/types';
import { useReducir } from './useSala';
import s from './juegos.module.css';
import { colorUnidad } from './tipos';
import { Casilla, CasillaActiva, EscaleraArte, FichaPieza, Inicio, Marco, Meta, SerpienteArte, TableroDefs } from './arte/TableroArte';

function centro(n: number): { x: number; y: number } {
  if (n <= 0) return { x: 5, y: 105 };
  const { fila, col } = coordenadas(n);
  return { x: col * 10 + 5, y: (9 - fila) * 10 + 5 };
}

function useFichas(unidades: SerpUnidad[], ultimo: Movimiento | null) {
  const reducir = useReducir();
  const inicial = useMemo(() => Object.fromEntries(unidades.map((u) => [u.id, u.pos])) as Record<number, number>, []);
  const [vis, setVis] = useState<Record<number, number>>(inicial);
  const [salto, setSalto] = useState(false);
  const visto = useRef(ultimo ? ultimo.n : 0);
  const animando = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const firma = unidades.map((u) => `${u.id}:${u.pos}`).join('|');

  useEffect(() => {
    const real = Object.fromEntries(unidades.map((u) => [u.id, u.pos])) as Record<number, number>;
    if (!ultimo || ultimo.n === visto.current) {
      if (!animando.current) setVis(real);
      return;
    }
    visto.current = ultimo.n;
    const nuevaSeq = ultimo.ruta.slice();
    if (reducir || ultimo.tiempo || (nuevaSeq.length === 0 && !ultimo.salto)) {
      setVis(real);
      return;
    }
    timers.current.forEach(clearTimeout);
    timers.current = [];
    animando.current = true;
    setVis((v) => ({ ...v, [ultimo.unidad]: ultimo.desde }));
    nuevaSeq.forEach((c, i) => {
      timers.current.push(setTimeout(() => setVis((v) => ({ ...v, [ultimo.unidad]: c })), 120 + i * 300));
    });
    let fin = 120 + nuevaSeq.length * 300;
    if (ultimo.salto) {
      const dest = ultimo.salto.a;
      timers.current.push(
        setTimeout(() => {
          setSalto(true);
          setVis((v) => ({ ...v, [ultimo.unidad]: dest }));
        }, fin + 150)
      );
      fin += 950;
    }
    timers.current.push(
      setTimeout(() => {
        setSalto(false);
        animando.current = false;
        setVis(real);
      }, fin + 150)
    );
  }, [firma, ultimo ? ultimo.n : 0]);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
    },
    []
  );

  return { vis, salto };
}

export default function TableroSerpientes({ unidades, ultimo, actual }: { unidades: SerpUnidad[]; ultimo: Movimiento | null; actual: number }) {
  const { vis, salto } = useFichas(unidades, ultimo);
  const celdas = useMemo(() => Array.from({ length: 100 }, (_, i) => i + 1), []);
  const activaPos = vis[actual] ?? 0;
  return (
    <svg viewBox="0 0 100 112" className="mx-auto w-full max-w-[520px] rounded-2xl border border-line bg-card" role="img" aria-label="Board">
      <TableroDefs />
      {celdas.map((n) => {
        const c = coordenadas(n);
        const tipo = n === 100 ? 'meta' : ESCALERAS[n] !== undefined ? 'escalera' : SERPIENTES[n] !== undefined ? 'serpiente' : 'normal';
        return <Casilla key={n} n={n} x={c.col * 10} y={(9 - c.fila) * 10} par={(c.fila + c.col) % 2 === 0} tipo={tipo} />;
      })}
      <Marco />
      <Inicio />
      <Meta x={centro(100).x - 5} y={centro(100).y - 5} />
      {activaPos > 0 ? <CasillaActiva x={centro(activaPos).x - 5} y={centro(activaPos).y - 5} /> : null}
      {Object.entries(ESCALERAS).map(([a, b]) => (
        <EscaleraArte key={a} a={centro(Number(a))} b={centro(b)} />
      ))}
      {Object.entries(SERPIENTES).map(([a, b], i) => (
        <SerpienteArte key={a} cabeza={centro(Number(a))} cola={centro(b)} i={i} />
      ))}
      {unidades.map((u, idx) => {
        const p = centro(vis[u.id] ?? u.pos);
        const ox = ((idx % 3) - 1) * 2.2;
        const oy = (Math.floor(idx / 3) - 0.5) * 2.4;
        const esActual = u.id === actual;
        return (
          <g
            key={u.id}
            className={salto && ultimo && ultimo.unidad === u.id ? s.fichaSalto : s.ficha}
            style={{ transform: `translate(${p.x + ox}px, ${p.y + oy}px)` }}
          >
            <FichaPieza color={colorUnidad(u.id)} numero={u.id + 1} activa={esActual} />
          </g>
        );
      })}
    </svg>
  );
}
