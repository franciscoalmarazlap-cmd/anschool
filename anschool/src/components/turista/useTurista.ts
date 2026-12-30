'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/api';
import type { EstadoResp, RachaResp, RespAccion } from './tipos';

export function useReducir(): boolean {
  const [r, setR] = useState(false);
  useEffect(() => {
    const html = document.documentElement.dataset.motion === 'reduce';
    const mq = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setR(html || mq);
  }, []);
  return r;
}

export function useRacha(activo: boolean) {
  const [racha, setRacha] = useState<RachaResp | null>(null);
  const cargar = useCallback(async () => {
    const r = await apiFetch<RachaResp>('/api/turista/racha');
    if (r.ok && r.data) setRacha(r.data);
  }, []);
  useEffect(() => {
    if (activo) void cargar();
  }, [activo, cargar]);
  return { racha, recargarRacha: cargar };
}

export function useTurista(partida: string) {
  const [data, setData] = useState<EstadoResp | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const version = useRef(-1);
  const offset = useRef(0);
  const vuelo = useRef(false);
  const { racha, recargarRacha } = useRacha(true);

  const leer = useCallback(
    async (forzar: boolean) => {
      if (!partida || vuelo.current) return;
      vuelo.current = true;
      try {
        const v = forzar ? -1 : version.current;
        const r = await apiFetch<EstadoResp>(`/api/turista/estado?partida=${encodeURIComponent(partida)}&v=${v}`);
        if (!r.ok || !r.data) {
          setError(r.error || 'Sin conexión');
          return;
        }
        setError('');
        offset.current = r.data.ahora - Date.now();
        if (!r.data.sinCambios) {
          version.current = r.data.version;
          setData(r.data);
        }
      } finally {
        vuelo.current = false;
        setCargando(false);
      }
    },
    [partida]
  );

  useEffect(() => {
    version.current = -1;
    void leer(true);
    const id = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void leer(false);
    }, 2500);
    return () => clearInterval(id);
  }, [leer]);

  const accion = useCallback(
    async (cuerpo: Record<string, unknown>): Promise<RespAccion> => {
      const r = await apiFetch<{ resp?: Record<string, unknown>; codigo?: string | null; ahora?: number }>('/api/turista/accion', {
        method: 'POST',
        body: { partida, ...cuerpo }
      });
      if (r.data && typeof r.data.ahora === 'number') offset.current = r.data.ahora - Date.now();
      version.current = -1;
      void leer(true);
      if (cuerpo.tipo === 'examen_responder' || cuerpo.tipo === 'cofre_abrir') void recargarRacha();
      return { ok: r.ok, error: r.error, codigo: (r.data as { codigo?: string | null } | null)?.codigo ?? null, resp: r.data?.resp ?? {} };
    },
    [partida, leer, recargarRacha]
  );

  const ahora = useCallback(() => Date.now() + offset.current, []);

  return { data, error, cargando, accion, ahora, racha, recargarRacha, refrescar: () => leer(true) };
}
