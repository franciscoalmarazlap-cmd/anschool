'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/api';
import type { EstadoResp } from './tipos';

export interface RespAccion {
  ok: boolean;
  error: string;
  codigo: string | null;
  resp: Record<string, unknown>;
}

export function useReducir(): boolean {
  const [r, setR] = useState(false);
  useEffect(() => {
    const html = document.documentElement.dataset.motion === 'reduce';
    const mq = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setR(html || mq);
  }, []);
  return r;
}

export function useSala(clave: string, activo: boolean = true) {
  const [data, setData] = useState<EstadoResp | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const version = useRef(-1);
  const offset = useRef(0);
  const vuelo = useRef(false);

  const leer = useCallback(
    async (forzar: boolean) => {
      if (!clave || vuelo.current) return;
      vuelo.current = true;
      try {
        const v = forzar ? -1 : version.current;
        const r = await apiFetch<EstadoResp & { error?: string }>(`/api/juego/estado?sala=${encodeURIComponent(clave)}&v=${v}`);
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
    [clave]
  );

  useEffect(() => {
    if (!activo) return;
    version.current = -1;
    void leer(true);
    const id = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void leer(false);
    }, 2000);
    return () => clearInterval(id);
  }, [clave, activo, leer]);

  const ahora = useCallback(() => Date.now() + offset.current, []);

  const accion = useCallback(
    async (cuerpo: Record<string, unknown>): Promise<RespAccion> => {
      const r = await apiFetch<{ resp?: Record<string, unknown>; codigo?: string | null; ahora?: number }>('/api/juego/accion', {
        method: 'POST',
        body: { sala: clave, ...cuerpo }
      });
      if (r.data && typeof r.data.ahora === 'number') offset.current = r.data.ahora - Date.now();
      version.current = -1;
      void leer(true);
      return { ok: r.ok, error: r.error, codigo: r.data?.codigo ?? null, resp: r.data?.resp ?? {} };
    },
    [clave, leer]
  );

  return { data, error, cargando, accion, ahora, refrescar: () => leer(true) };
}

export function useTick(debido: () => boolean, enviar: () => void, activo: boolean) {
  const ultimo = useRef(0);
  const jitter = useRef(Math.floor(Math.random() * 900));
  const fn = useRef({ debido, enviar });
  fn.current = { debido, enviar };
  useEffect(() => {
    if (!activo) return;
    const id = setInterval(() => {
      if (!fn.current.debido()) return;
      const t = Date.now();
      if (t - ultimo.current < 2500 + jitter.current) return;
      ultimo.current = t;
      fn.current.enviar();
    }, 700);
    return () => clearInterval(id);
  }, [activo]);
  return jitter.current;
}
