'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Minus, Plus, Crosshair } from 'lucide-react';
import { useApp } from '@/lib/appContext';
import { pick } from '@/lib/i18n';
import { GRUPOS_ORDEN, GRUPO_INFO, N_CASILLAS, TABLERO } from '@/modules/turista/engine/board';
import { renta } from '@/modules/turista/engine/economia';
import { eventoActivo, ladoDe } from '@/modules/turista/engine/eventos';
import { fechaLocal } from '@/modules/turista/engine/racha';
import type { Continente, EstadoJuego } from '@/modules/turista/engine/types';
import { CentroArte } from '@/modules/turista/arte/CentroArte';
import { DefsTech } from '@/modules/turista/arte/DefsTech';
import { DefsTablero } from '@/modules/turista/arte/DefsTablero';
import { CasillaCarta, CasillaEsquina, CasillaPais } from './CasillaTurista';
import { centro, fichaPos, lado, rectCasilla, VIEW } from './geo';
import { useReducir } from './useTurista';

function useRecorrido(estado: EstadoJuego, reducir: boolean): Record<string, number> {
  const [vis, setVis] = useState<Record<string, number>>({});
  const real = useRef<Record<string, number>>({});
  const timers = useRef<Record<string, ReturnType<typeof setInterval>>>({});
  useEffect(() => {
    for (const e of Object.values(estado.empresas)) {
      const actual = vis[e.id];
      real.current[e.id] = e.pos;
      if (actual === undefined || reducir) {
        if (actual !== e.pos) setVis((v) => ({ ...v, [e.id]: e.pos }));
        continue;
      }
      if (actual === e.pos || timers.current[e.id]) continue;
      const pasos = (e.pos - actual + N_CASILLAS) % N_CASILLAS;
      if (pasos > 12) {
        setVis((v) => ({ ...v, [e.id]: e.pos }));
        continue;
      }
      timers.current[e.id] = setInterval(() => {
        setVis((v) => {
          const cur = v[e.id] ?? 0;
          const meta = real.current[e.id] ?? cur;
          if (cur === meta) {
            clearInterval(timers.current[e.id]);
            delete timers.current[e.id];
            return v;
          }
          return { ...v, [e.id]: (cur + 1) % N_CASILLAS };
        });
      }, 230);
    }
  }, [estado.empresas, reducir, vis]);
  useEffect(
    () => () => {
      Object.values(timers.current).forEach((t) => clearInterval(t));
    },
    []
  );
  return vis;
}

interface Efecto {
  id: number;
  idx: number;
  tipo: 'compra' | 'nivel' | 'renta' | 'venta';
  texto: string;
  color: string;
}

function useEfectos(estado: EstadoJuego, activo: boolean): Efecto[] {
  const prev = useRef<EstadoJuego | null>(null);
  const cont = useRef(0);
  const [fx, setFx] = useState<Efecto[]>([]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => {
    const p = prev.current;
    prev.current = estado;
    if (!p || !activo) return;
    const nuevos: Array<Omit<Efecto, 'id'>> = [];
    for (const k of Object.keys(estado.paises)) {
      const a = p.paises[k];
      const b = estado.paises[k];
      if (!a || !b) continue;
      const idx = Number(k);
      const col = b.owner ? estado.empresas[b.owner]?.color ?? '#fbbf24' : '#94a3b8';
      if (b.owner && a.owner !== b.owner) nuevos.push({ idx, tipo: 'compra', texto: '', color: col });
      else if (b.owner && b.nivel > a.nivel) nuevos.push({ idx, tipo: 'nivel', texto: `N${b.nivel}`, color: col });
      else if (a.owner && !b.owner) nuevos.push({ idx, tipo: 'venta', texto: '', color: '#94a3b8' });
    }
    for (const e of Object.values(estado.empresas)) {
      const pe = p.empresas[e.id];
      if (!pe || pe.pos === e.pos) continue;
      const c = TABLERO[e.pos];
      if (c.tipo !== 'pais') continue;
      const po = estado.paises[String(c.idx)];
      if (po.owner && po.owner !== e.id && !po.hipotecado && pe.ancoins > e.ancoins) nuevos.push({ idx: c.idx, tipo: 'renta', texto: `-${renta(estado, c.idx)}`, color: '#fb7185' });
    }
    if (!nuevos.length) return;
    const conId = nuevos.map((x) => ({ ...x, id: ++cont.current }));
    setFx((f) => [...f, ...conId]);
    const t = setTimeout(() => setFx((f) => f.filter((x) => !conId.some((y) => y.id === x.id))), 2800);
    timers.current.push(t);
  }, [estado.seq]);
  useEffect(
    () => () => {
      timers.current.forEach((t) => clearTimeout(t));
    },
    []
  );
  return fx;
}

function continentesCompletos(estado: EstadoJuego): Record<Continente, boolean> {
  const r = { america: false, europa: false, africa: false, asia: false, oceania: false } as Record<Continente, boolean>;
  for (const g of GRUPOS_ORDEN) {
    const ps = TABLERO.filter((x) => x.tipo === 'pais' && x.grupo === g);
    const o = estado.paises[String(ps[0].idx)]?.owner;
    if (o && ps.every((x) => estado.paises[String(x.idx)]?.owner === o)) r[GRUPO_INFO[g].continente] = true;
  }
  return r;
}

interface Vista {
  k: number;
  x: number;
  y: number;
}

export default function Tablero({
  estado,
  yo,
  seleccion,
  onSeleccion,
  centroUI
}: {
  estado: EstadoJuego;
  yo: string;
  seleccion: number | null;
  onSeleccion: (idx: number) => void;
  centroUI: ReactNode;
}) {
  const { lang } = useApp();
  const reducir = useReducir();
  const ev = estado.estado === 'en_juego' ? eventoActivo(estado.config, fechaLocal(Date.now())) : null;
  const cont = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(600);
  const [vista, setVista] = useState<Vista>({ k: 1, x: 0, y: 0 });
  const punteros = useRef(new Map<number, { x: number; y: number }>());
  const ultimo = useRef<{ d: number; cx: number; cy: number } | null>(null);
  const arrastre = useRef(false);
  const origen = useRef({ x: 0, y: 0 });
  const vis = useRecorrido(estado, reducir);
  const efectos = useEfectos(estado, !reducir);
  const movio = useRef(false);

  const limitar = useCallback(
    (v: Vista): Vista => {
      const k = Math.min(3.5, Math.max(1, v.k));
      return { k, x: Math.min(0, Math.max(ancho - ancho * k, v.x)), y: Math.min(0, Math.max(ancho - ancho * k, v.y)) };
    },
    [ancho]
  );

  const centrarEn = useCallback(
    (idx: number, k: number) => {
      const c = centro(idx);
      const px = (c.x / VIEW) * ancho;
      const py = (c.y / VIEW) * ancho;
      setVista(limitar({ k, x: ancho / 2 - px * k, y: ancho / 2 - py * k }));
    },
    [ancho, limitar]
  );

  useEffect(() => {
    const el = cont.current;
    if (!el) return;
    const medir = () => setAncho(Math.max(280, el.clientWidth));
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const yoPos = estado.empresas[yo]?.pos ?? 0;
  const chico = ancho < 700;
  const primera = useRef(true);
  useEffect(() => {
    if (chico) {
      if (arrastre.current) return;
      centrarEn(vis[yo] ?? yoPos, primera.current ? 2.3 : Math.max(vista.k, 2.3));
    } else if (primera.current) setVista({ k: 1, x: 0, y: 0 });
    primera.current = false;
  }, [chico, vis[yo], yoPos, ancho]);

  const zoom = (f: number) => setVista((v) => limitar({ k: v.k * f, x: ancho / 2 - ((ancho / 2 - v.x) / v.k) * v.k * f, y: ancho / 2 - ((ancho / 2 - v.y) / v.k) * v.k * f }));

  const alBajar = (e: React.PointerEvent) => {
    movio.current = false;
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    origen.current = { x: e.clientX, y: e.clientY };
    if (punteros.current.size === 2) {
      const [a, b] = Array.from(punteros.current.values());
      ultimo.current = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    }
  };
  const alMover = (e: React.PointerEvent) => {
    const p = punteros.current.get(e.pointerId);
    if (!p) return;
    const prev = { ...p };
    if (Math.hypot(e.clientX - origen.current.x, e.clientY - origen.current.y) > 7) movio.current = true;
    p.x = e.clientX;
    p.y = e.clientY;
    if (punteros.current.size === 2 && ultimo.current) {
      const [a, b] = Array.from(punteros.current.values());
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const f = d / Math.max(1, ultimo.current.d);
      ultimo.current = { ...ultimo.current, d };
      arrastre.current = true;
      setVista((v) => limitar({ k: v.k * f, x: v.x, y: v.y }));
    } else if (punteros.current.size === 1 && vista.k > 1) {
      arrastre.current = true;
      setVista((v) => limitar({ ...v, x: v.x + (e.clientX - prev.x), y: v.y + (e.clientY - prev.y) }));
    }
  };
  const alSoltar = (e: React.PointerEvent) => {
    punteros.current.delete(e.pointerId);
    if (punteros.current.size < 2) ultimo.current = null;
    if (punteros.current.size === 0) setTimeout(() => (arrastre.current = false), 4000);
  };

  const ocupantes = useMemo(() => {
    const m: Record<number, string[]> = {};
    for (const e of Object.values(estado.empresas)) (m[vis[e.id] ?? e.pos] ??= []).push(e.id);
    return m;
  }, [estado.empresas, vis]);

  const nombre = (n: { es: string; en: string }) => pick(lang, n);
  const completos = useMemo(() => continentesCompletos(estado), [estado.paises]);

  return (
    <div className="tt-root relative w-full select-none overflow-hidden rounded-2xl border-2 border-amber-400/70 shadow-[0_0_30px_rgba(251,191,36,.18)]" style={{ background: '#0a1640', touchAction: vista.k > 1 ? 'none' : 'pan-y' }}>
      <div
        ref={cont}
        className="relative w-full"
        style={{ height: ancho, cursor: vista.k > 1 ? 'grab' : 'default' }}
        onPointerDown={alBajar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        onWheel={(e) => {
          if (e.ctrlKey) zoom(e.deltaY < 0 ? 1.15 : 0.87);
        }}
      >
        <div className="absolute left-0 top-0" style={{ width: ancho, height: ancho, transformOrigin: '0 0', transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.k})`, transition: reducir || punteros.current.size ? 'none' : 'transform .5s ease' }}>
          <svg viewBox={`0 0 ${VIEW} ${VIEW}`} width={ancho} height={ancho} role="img" aria-label={pick(lang, { es: 'Tablero del Global Tech Tour', en: 'Global Tech Tour board' })}>
            <DefsTech />
            <DefsTablero />
            <rect width={VIEW} height={VIEW} rx={26} fill="url(#ttMarco)" />
            <rect x={8} y={8} width={VIEW - 16} height={VIEW - 16} rx={20} fill="#0a1640" />
            <CentroArte dueno={completos} lang={lang === 'en' ? 'en' : 'es'} />
            {TABLERO.map((c) => {
              const r = rectCasilla(c.idx);
              const l = lado(c.idx);
              const sel = seleccion === c.idx;
              const p = c.tipo === 'pais' ? estado.paises[String(c.idx)] : null;
              const dueño = p && p.owner ? estado.empresas[p.owner] ?? null : null;
              const L = lang === 'en' ? 'en' : 'es';
              return (
                <g key={c.idx} className="tt-entra" style={{ '--d': c.idx } as React.CSSProperties}>
                  <g className="tt-tile" onClick={() => !movio.current && onSeleccion(c.idx)} role="button" aria-label={nombre(c.nombre)}>
                    {c.tipo === 'pais' ? <CasillaPais c={c} r={r} lado={l} lang={L} pais={p} dueno={dueño} sel={sel} rentaActual={dueño ? renta(estado, c.idx) : 0} /> : null}
                    {c.tipo === 'mensaje' || c.tipo === 'correo' ? <CasillaCarta c={c} r={r} lang={L} sel={sel} /> : null}
                    {l === 'esquina' ? <CasillaEsquina c={c} r={r} lang={L} sel={sel} /> : null}
                  </g>
                </g>
              );
            })}
            {efectos.map((x) => {
              const r = rectCasilla(x.idx);
              const cx = r.x + r.w / 2;
              const cy = r.y + r.h / 2;
              return (
                <g key={x.id} pointerEvents="none">
                  <circle cx={cx} cy={cy} r={42} fill="none" stroke={x.color} strokeWidth={6} className="tt-onda" />
                  {x.tipo === 'compra' ? (
                    <g className="tt-flota">
                      <text x={cx} y={cy - 6} textAnchor="middle" fontSize={26} fontWeight={900} fill="#fde047" stroke="#0a1640" strokeWidth={5} paintOrder="stroke">
                        {lang === 'en' ? 'New company!' : '¡Nueva empresa!'}
                      </text>
                    </g>
                  ) : null}
                  {x.tipo === 'nivel' ? (
                    <g className="tt-flota">
                      <text x={cx} y={cy - 6} textAnchor="middle" fontSize={30} fontWeight={900} fill="#86efac" stroke="#0a1640" strokeWidth={5} paintOrder="stroke">
                        ⬆ {x.texto}
                      </text>
                    </g>
                  ) : null}
                  {x.tipo === 'renta' ? (
                    <g className="tt-flota">
                      <text x={cx} y={cy - 6} textAnchor="middle" fontSize={32} fontWeight={900} fill="#fecaca" stroke="#7f1d1d" strokeWidth={6} paintOrder="stroke">
                        💸 {x.texto}
                      </text>
                    </g>
                  ) : null}
                  {x.tipo === 'venta' ? (
                    <g className="tt-flota">
                      <text x={cx} y={cy - 6} textAnchor="middle" fontSize={26} fontWeight={900} fill="#e2e8f0" stroke="#0a1640" strokeWidth={5} paintOrder="stroke">
                        {lang === 'en' ? 'For sale' : 'En venta'}
                      </text>
                    </g>
                  ) : null}
                </g>
              );
            })}
            {Object.values(estado.empresas).map((e) => {
              const pos = vis[e.id] ?? e.pos;
              const grupo = ocupantes[pos] ?? [e.id];
              const i = grupo.indexOf(e.id);
              const c = fichaPos(pos, Math.max(0, i), grupo.length);
              const mio = e.id === yo;
              return (
                <g key={e.id} style={{ transform: `translate(${c.x}px, ${c.y}px)`, transition: reducir ? 'none' : 'transform .22s ease' }} pointerEvents="none">
                  {mio && !reducir && vis[e.id] === e.pos ? <circle key={`o${pos}`} r={14} fill="none" stroke="#fde047" strokeWidth={4} className="tt-onda" /> : null}
                  <g key={`s${pos}`} className={reducir ? undefined : 'tt-salto'}>
                    {mio ? <circle r={19} fill="none" stroke="#ffffff" strokeOpacity={0.95} strokeWidth={2.5} className="tt-pulse" /> : null}
                    <circle r={12} fill={e.color} stroke="#ffffff" strokeWidth={2.5} filter="url(#ttSombra)" />
                    <text textAnchor="middle" y={4.2} fontSize={12} fontWeight={900} fill="#050505">
                      {e.nombre.slice(0, 1).toUpperCase()}
                    </text>
                  </g>
                </g>
              );
            })}
            {ev ? (
              <g pointerEvents="none">
                {TABLERO.map((c) => {
                  if (ladoDe(c) !== ev.lado) return null;
                  const r = rectCasilla(c.idx);
                  return <rect key={`ev${c.idx}`} className="tt-latido" x={r.x + 2} y={r.y + 2} width={r.w - 4} height={r.h - 4} rx={6} fill="rgba(250,204,21,.10)" stroke="#facc15" strokeWidth={4} />;
                })}
                {TABLERO.filter((c) => ladoDe(c) === ev.lado).slice(0, 1).map((c) => {
                  const r = rectCasilla(c.idx);
                  return (
                    <g key="evchip" transform={`translate(${r.x + r.w / 2} ${r.y + r.h / 2})`}>
                      <rect x={-34} y={-14} width={68} height={28} rx={14} fill="#a21caf" stroke="#facc15" strokeWidth={3} />
                      <text textAnchor="middle" y={6} fontSize={16} fontWeight={900} fill="#fff">
                        {ev.tipo === 'renta' ? '💥' : '🚀'}×{ev.mult}
                      </text>
                    </g>
                  );
                })}
              </g>
            ) : null}
          </svg>
          <div className="absolute flex flex-col items-center justify-center" style={{ left: '27%', top: '35%', width: '46%', height: '45%' }}>
            {centroUI}
          </div>
        </div>
      </div>
      <div className="absolute bottom-2 right-2 flex gap-1">
        <button type="button" className="btn btn-ghost !px-2 !py-1" onClick={() => zoom(1.25)} aria-label="Zoom +">
          <Plus size={16} aria-hidden="true" />
        </button>
        <button type="button" className="btn btn-ghost !px-2 !py-1" onClick={() => zoom(0.8)} aria-label="Zoom -">
          <Minus size={16} aria-hidden="true" />
        </button>
        <button type="button" className="btn btn-ghost !px-2 !py-1" onClick={() => centrarEn(vis[yo] ?? yoPos, Math.max(vista.k, 2))} aria-label={pick(lang, { es: 'Centrar en mi casilla', en: 'Center on my square' })}>
          <Crosshair size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
