'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducir } from './useTurista';

const PIPS: Record<number, Array<[number, number]>> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [1, 0], [2, 0], [0, 2], [1, 2], [2, 2]]
};

const CARAS: Array<{ n: number; t: string }> = [
  { n: 1, t: 'rotateY(0deg)' },
  { n: 6, t: 'rotateY(180deg)' },
  { n: 2, t: 'rotateY(90deg)' },
  { n: 5, t: 'rotateY(-90deg)' },
  { n: 3, t: 'rotateX(90deg)' },
  { n: 4, t: 'rotateX(-90deg)' }
];

const FINAL: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(0deg) rotateY(-90deg)',
  3: 'rotateX(-90deg) rotateY(0deg)',
  4: 'rotateX(90deg) rotateY(0deg)',
  5: 'rotateX(0deg) rotateY(90deg)',
  6: 'rotateX(0deg) rotateY(180deg)'
};

export default function Dado3D({ valor, giro, tam = 64 }: { valor: number | null; giro: number; tam?: number }) {
  const reducir = useReducir();
  const mitad = tam / 2;
  const [vueltas, setVueltas] = useState(0);
  const previo = useRef(giro);
  useEffect(() => {
    if (giro !== previo.current) {
      previo.current = giro;
      setVueltas((v) => v + 1);
    }
  }, [giro]);
  const v = valor && valor >= 1 && valor <= 6 ? valor : 1;
  const giroExtra = reducir ? '' : `rotateX(${vueltas * 720}deg) rotateY(${vueltas * 720}deg) `;
  return (
    <div style={{ width: tam, height: tam, perspective: tam * 5 }} role="img" aria-label={`Dado ${v}`}>
      <div
        className="tt-cubo relative"
        style={{
          width: tam,
          height: tam,
          transform: `${giroExtra}${FINAL[v]}`,
          transition: reducir ? 'none' : 'transform 1.1s cubic-bezier(.2,.8,.2,1)'
        }}
      >
        {CARAS.map((c) => (
          <div
            key={c.n}
            className="tt-cara grid grid-cols-3 grid-rows-3 gap-0.5 rounded-lg border border-emerald-400/60 bg-[#0b0b0b] p-1.5"
            style={{ transform: `${c.t} translateZ(${mitad}px)`, boxShadow: 'inset 0 0 12px rgba(16,185,129,.25)' }}
          >
            {Array.from({ length: 9 }, (_, i) => {
              const f = Math.floor(i / 3);
              const col = i % 3;
              const on = PIPS[c.n].some((p) => p[0] === f && p[1] === col);
              return <span key={i} className="m-auto block rounded-full" style={{ width: tam / 8, height: tam / 8, background: on ? '#10B981' : 'transparent', boxShadow: on ? '0 0 6px #10B981' : 'none' }} />;
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
