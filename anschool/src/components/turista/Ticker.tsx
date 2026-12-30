'use client';

import { useApp } from '@/lib/appContext';
import { pick } from '@/lib/i18n';
import type { EstadoJuego } from '@/modules/turista/engine/types';

const ICONO: Record<string, string> = {
  compra: '🏢',
  renta: '💸',
  evolucion: '⬆️',
  vuelta: '🏁',
  carta: '✉️',
  sat: '🏛️',
  auditoria: '🏛️',
  sat_libre: '🔓',
  sat_multa: '🧾',
  impuesto: '🧾',
  alianza: '🤝',
  alianza_rota: '💔',
  quiebra: '💥',
  subasta: '🔨',
  subasta_fin: '🔨',
  embargo: '⚖️',
  prestamo: '🏦',
  incumplimiento: '⚠️',
  venta: '🏷️',
  unirse: '👋',
  inicio: '🚀',
  fin: '🏆',
  reaccion: '💬',
  premio_evento: '🥇'
};

export function iconoEvento(tipo: string): string {
  return ICONO[tipo] ?? '📣';
}

export default function Ticker({ estado, yo }: { estado: EstadoJuego; yo: string }) {
  const { lang } = useApp();
  const lista = estado.eventos.filter((x) => x.publico || x.empresa === yo).slice(-3).reverse();
  if (!lista.length) return null;
  return (
    <ul className="overflow-hidden rounded-xl border border-sky-400/30 bg-[#0a1640] px-3 py-1.5 text-xs text-sky-50" aria-live="polite" aria-label="Noticias">
      {lista.map((x, i) => (
        <li key={x.seq} className={`flex items-center gap-2 truncate ${i === 0 ? 'tt-slide font-bold' : 'opacity-60'}`}>
          <span className="shrink-0">{iconoEvento(x.tipo)}</span>
          <span className="truncate">{pick(lang, x.texto)}</span>
        </li>
      ))}
    </ul>
  );
}

export function Leyenda() {
  return (
    <details className="rounded-xl border border-line bg-[#0a1640]/60 px-3 py-1.5 text-[11px] text-sky-100">
      <summary className="cursor-pointer select-none font-bold">ℹ️ Leyenda del tablero · Board legend</summary>
      <ul className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
        <li>🪙 Precio de compra · Purchase price</li>
        <li>N1–N4 · número = renta actual · number = current rent</li>
        <li>●●●● Categoría: Emergente → Élite · Tier: Emerging → Elite</li>
        <li>🏢 Tu empresa crece con cada nivel · Your company grows with each level</li>
        <li>🏆 Grupo de color completo = renta ×2 · Full color group = rent ×2</li>
        <li>Toca cualquier casilla para ver costos · Tap any square to see costs</li>
      </ul>
    </details>
  );
}
