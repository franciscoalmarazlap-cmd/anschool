import type { Forma } from '@/modules/turista/engine/types';
import { EdificioArte } from '@/modules/turista/arte/EdificioArte';
import { DefsTech } from '@/modules/turista/arte/DefsTech';

export function dimensiones(forma: Forma, nivel: number): { w: number; h: number } {
  const n = Math.min(4, Math.max(1, nivel));
  if (forma === 'torre') return { w: 14 + n * 2, h: 16 + n * 11 };
  if (forma === 'cuadrada') return { w: 16 + n * 5, h: 14 + n * 6 };
  return { w: 24 + n * 6, h: 12 + n * 5 };
}

export function EdificioG({ forma, color, nivel, x, y, escala = 1, opaco = false }: { forma: Forma; color: string; nivel: number; x: number; y: number; escala?: number; opaco?: boolean }) {
  const n = Math.min(4, Math.max(1, nivel));
  const { w, h } = dimensiones(forma, n);
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`} opacity={opaco ? 0.45 : 1}>
      <g key={n} className="tt-crece">
        <EdificioArte forma={forma} color={color} nivel={n} w={w} h={h} />
      </g>
    </g>
  );
}

export default function EdificioIcono({ forma, color, nivel, tam = 56 }: { forma: Forma; color: string; nivel: number; tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="-34 -84 68 90" aria-hidden="true">
      <DefsTech />
      <EdificioG forma={forma} color={color} nivel={nivel} x={0} y={0} />
    </svg>
  );
}
