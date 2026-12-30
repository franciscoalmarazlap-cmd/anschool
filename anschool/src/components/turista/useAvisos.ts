'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { dadosDisponibles } from '@/modules/turista/engine/economia';
import { logros } from '@/modules/turista/engine/logros';
import { fechaLocal } from '@/modules/turista/engine/racha';
import type { EstadoJuego } from '@/modules/turista/engine/types';
import { notificar, sfx } from './sonidos';
import { fmt } from './tipos';

export interface Aviso {
  id: number;
  icono: string;
  texto: string;
  tono: 'ok' | 'mal' | 'info';
}

export function useAvisos(estado: EstadoJuego | null, yo: string, ahora: number, lang: 'es' | 'en'): { avisos: Aviso[]; cerrar: (id: number) => void } {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const cont = useRef(0);
  const previo = useRef<EstadoJuego | null>(null);
  const dadosPrev = useRef<number | null>(null);
  const logrosPrev = useRef<Set<string> | null>(null);
  const eventosVistos = useRef<number>(-1);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const emitir = useCallback((a: Omit<Aviso, 'id'>, ms = 6000) => {
    const id = ++cont.current;
    setAvisos((l) => [...l.slice(-3), { ...a, id }]);
    timers.current.push(setTimeout(() => setAvisos((l) => l.filter((x) => x.id !== id)), ms));
  }, []);

  const cerrar = useCallback((id: number) => setAvisos((l) => l.filter((x) => x.id !== id)), []);

  useEffect(
    () => () => {
      timers.current.forEach((t) => clearTimeout(t));
    },
    []
  );

  useEffect(() => {
    if (!estado) return;
    const e = estado.empresas[yo];
    const p = previo.current;
    previo.current = estado;
    const L = (es: string, en: string) => (lang === 'en' ? en : es);
    if (eventosVistos.current < 0) eventosVistos.current = estado.seq;
    if (e) {
      const dados = dadosDisponibles(e, fechaLocal(ahora));
      if (dadosPrev.current !== null && dadosPrev.current === 0 && dados > 0 && estado.estado === 'en_juego') {
        emitir({ icono: '🎲', texto: L(`Tienes ${dados} dado(s) para tirar`, `You have ${dados} dice to roll`), tono: 'info' });
        notificar('Global Tech Tour', L(`Tienes ${dados} dado(s) disponibles`, `You have ${dados} dice available`));
        sfx.aviso();
      }
      dadosPrev.current = dados;
      const ganados = new Set(logros(estado, yo).filter((x) => x.ganado).map((x) => x.codigo));
      if (logrosPrev.current) {
        for (const l of logros(estado, yo)) {
          if (l.ganado && !logrosPrev.current.has(l.codigo)) {
            emitir({ icono: l.emoji, texto: L(`Logro desbloqueado: ${l.es}`, `Achievement unlocked: ${l.en}`), tono: 'ok' }, 7000);
            sfx.logro();
          }
        }
      }
      logrosPrev.current = ganados;
      if (p && p.empresas[yo]) {
        const a = p.empresas[yo];
        const dAn = e.ancoins - a.ancoins;
        if (dAn > 0) sfx.moneda();
        else if (dAn < 0) sfx.perder();
        if (e.pos !== a.pos) sfx.dado();
        const misAntes = Object.values(p.paises).filter((x) => x.owner === yo).length;
        const misAhora = Object.values(estado.paises).filter((x) => x.owner === yo).length;
        if (misAhora > misAntes) sfx.compra();
        const cobrado = (e.stats ? e.stats.rentasCobradas : 0) - (a.stats ? a.stats.rentasCobradas : 0);
        if (cobrado > 0) {
          emitir({ icono: '💰', texto: L(`Cobraste ${fmt(cobrado)} AnCoins de renta`, `You collected ${fmt(cobrado)} AnCoins in rent`), tono: 'ok' });
          notificar('Global Tech Tour', L(`Cobraste ${fmt(cobrado)} AnCoins de renta`, `You collected ${fmt(cobrado)} AnCoins in rent`));
          sfx.moneda();
        }
      }
    }
    if (p) {
      for (const ev of estado.eventos) {
        if (ev.seq <= eventosVistos.current) continue;
        if (ev.tipo === 'reaccion' && ev.empresa !== yo) emitir({ icono: '💬', texto: lang === 'en' ? ev.texto.en : ev.texto.es, tono: 'info' }, 4500);
        if (ev.tipo === 'premio_evento') {
          emitir({ icono: '🏆', texto: lang === 'en' ? ev.texto.en : ev.texto.es, tono: 'ok' }, 9000);
          sfx.logro();
        }
      }
    }
    eventosVistos.current = estado.seq;
  }, [estado, yo, ahora, lang, emitir]);

  return { avisos, cerrar };
}
