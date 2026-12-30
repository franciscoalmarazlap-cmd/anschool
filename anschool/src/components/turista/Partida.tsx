'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, HelpCircle } from 'lucide-react';
import { useApp } from '@/lib/appContext';
import { pick } from '@/lib/i18n';
import { useAuth } from '@/lib/authContext';
import { Aviso, useTr } from '@/components/admin/ui';
import { TABLERO } from '@/modules/turista/engine/board';
import { dadosDisponibles } from '@/modules/turista/engine/economia';
import { fechaLocal } from '@/modules/turista/engine/racha';
import type { Forma, UltimaCarta } from '@/modules/turista/engine/types';
import Alianzas from './Alianzas';
import Dado3D from './Dado3D';
import Estilos from './Estilos';
import Finanzas from './Finanzas';
import Lideres from './Lideres';
import { CartaModal } from './Mazos';
import Billetera from './Billetera';
import BannerEvento from './BannerEvento';
import Logros from './Logros';
import Reacciones from './Reacciones';
import { useAvisos } from './useAvisos';
import { guardarSonido, pedirPermisoAvisos, sonidoActivo } from './sonidos';
import Pasaporte from './Pasaporte';
import FichaCasilla from './FichaCasilla';
import Ticker, { iconoEvento, Leyenda } from './Ticker';
import Portafolio from './Portafolio';
import PreguntasModal from './Preguntas';
import { Cofre, RachaCalendario } from './Racha';
import Subastas from './Subastas';
import Tablero from './Tablero';
import { fmt, type RespAccion } from './tipos';
import Tutorial from './Tutorial';
import Unirse from './Unirse';
import { useTurista } from './useTurista';

const LLAVE_TUTO = 'turista_tuto_v2';
type Tab = 'resumen' | 'paises' | 'finanzas' | 'alianzas' | 'subastas' | 'lideres';

function restanteTxt(ms: number): string {
  if (ms <= 0) return '0';
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  return d > 0 ? `${d}d ${h}h` : `${h}h ${Math.floor((ms % 3600000) / 60000)}m`;
}

export default function Partida({ id }: { id: string }) {
  const tr = useTr();
  const { lang } = useApp();
  const { configured, loading, user } = useAuth();
  const activo = configured && !!user;
  const { data, error, cargando, accion, ahora, racha } = useTurista(activo ? id : '');
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState('');
  const [tab, setTab] = useState<Tab>('resumen');
  const [sel, setSel] = useState<number | null>(null);
  const [giro, setGiro] = useState(0);
  const [tuto, setTuto] = useState(false);
  const [carta, setCarta] = useState<UltimaCarta | null>(null);
  const [ocultarPreg, setOcultarPreg] = useState('');
  const [anuncio, setAnuncio] = useState('');
  const [toast, setToast] = useState<{ idx: number; texto: string; tipo: string } | null>(null);
  const posPrev = useRef<number | null>(null);
  const visto = useRef<number | null>(null);
  const vistoEv = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && !window.localStorage.getItem(LLAVE_TUTO)) setTuto(true);
  }, []);

  const estado = data?.estado ?? null;
  const yo = data?.yo ?? '';
  const e = estado?.empresas[yo] ?? null;

  useEffect(() => {
    if (!e) return;
    const s = e.ultimaCarta ? e.ultimaCarta.seq : 0;
    if (visto.current === null) {
      visto.current = s;
      return;
    }
    if (e.ultimaCarta && s > visto.current) {
      visto.current = s;
      setCarta(e.ultimaCarta);
    }
  }, [e?.ultimaCarta?.seq]);

  useEffect(() => {
    if (!e || !estado) return;
    if (posPrev.current === null) {
      posPrev.current = e.pos;
      return;
    }
    if (posPrev.current === e.pos) return;
    posPrev.current = e.pos;
    const ev = [...estado.eventos].reverse().find((x) => x.empresa === yo && ['renta', 'compra', 'sat', 'impuesto', 'carta', 'auditoria', 'vuelta', 'evolucion'].includes(x.tipo));
    setToast({ idx: e.pos, texto: ev ? pick(lang, ev.texto) : '', tipo: ev ? ev.tipo : '' });
    const t = setTimeout(() => setToast(null), 5200);
    return () => clearTimeout(t);
  }, [e?.pos]);

  useEffect(() => {
    if (!estado) return;
    const ult = estado.eventos[estado.eventos.length - 1];
    if (!ult) return;
    if (vistoEv.current === null) {
      vistoEv.current = ult.seq;
      return;
    }
    const nuevos = estado.eventos.filter((x) => x.seq > (vistoEv.current ?? 0) && x.publico && ['alianza', 'alianza_rota', 'quiebra', 'fin', 'embargo'].includes(x.tipo));
    vistoEv.current = ult.seq;
    if (nuevos.length) {
      setAnuncio(pick(lang, nuevos[nuevos.length - 1].texto));
      const t = setTimeout(() => setAnuncio(''), 7000);
      return () => clearTimeout(t);
    }
  }, [estado?.seq]);

  const cerrarTuto = () => {
    setTuto(false);
    try {
      window.localStorage.setItem(LLAVE_TUTO, '1');
    } catch {
      return;
    }
  };

  const enviar = async (cuerpo: Record<string, unknown>): Promise<RespAccion> => {
    setOcupado(true);
    setMsg('');
    const r = await accion(cuerpo);
    setOcupado(false);
    if (!r.ok) setMsg(r.error);
    return r;
  };

  const tirar = async () => {
    const r = await enviar({ tipo: 'tirar' });
    if (r.ok) setGiro((g) => g + 1);
  };

  const hoy = fechaLocal(ahora());
  const dados = e ? dadosDisponibles(e, hoy) : 0;
  const p = e?.pendiente ?? null;
  const preguntas = data?.preguntas ?? [];
  const modalPreg = useMemo(() => {
    if (!p || !preguntas.length) return null;
    if (p.tipo === 'examen' || p.tipo === 'preguntas_sat') return p.tipo;
    if (p.tipo === 'pregunta_carta' && p.id) return 'carta';
    return null;
  }, [p, preguntas.length]);

  const { avisos, cerrar: cerrarAviso } = useAvisos(estado ?? null, yo, ahora(), lang);
  const [sonido, setSonido] = useState(true);
  const [notif, setNotif] = useState(false);
  useEffect(() => {
    setSonido(sonidoActivo());
    setNotif(typeof Notification !== 'undefined' && Notification.permission === 'granted');
  }, []);

  if (loading) return <p className="p-6 text-center text-sm text-muted">{tr('Cargando…', 'Loading…')}</p>;
  if (!configured || !user) {
    return (
      <div className="card mx-auto max-w-md space-y-3 p-6 text-center">
        <h1 className="text-lg font-black">Global Tech Tour</h1>
        <p className="text-sm text-muted">{!configured ? tr('La cuenta en la nube no está configurada en este despliegue.', 'Cloud accounts are not configured in this deployment.') : tr('Inicia sesión para jugar.', 'Sign in to play.')}</p>
        {configured ? (
          <Link href="/entrar" className="btn btn-primary inline-flex">
            {tr('Iniciar sesión', 'Sign in')}
          </Link>
        ) : null}
      </div>
    );
  }
  if (cargando && !data) return <p className="p-6 text-center text-sm text-muted">{tr('Cargando partida…', 'Loading game…')}</p>;
  if (!data || !estado) {
    return (
      <div className="mx-auto max-w-md space-y-3">
        <Aviso tipo="error">{error || tr('No se pudo cargar la partida', 'Could not load the game')}</Aviso>
        <Link href="/turista" className="btn btn-ghost inline-flex">
          <ArrowLeft size={16} aria-hidden="true" /> {tr('Volver', 'Back')}
        </Link>
      </div>
    );
  }

  const faltan = estado.termina ? estado.termina - ahora() : null;
  const tabs: Array<[Tab, string]> = [
    ['resumen', tr('Resumen', 'Summary')],
    ['paises', tr('Mis países', 'My countries')],
    ['finanzas', tr('Finanzas', 'Finance')],
    ['alianzas', tr('Alianzas', 'Alliances')],
    ['subastas', tr('Subastas', 'Auctions')],
    ['lideres', tr('Líderes', 'Leaders')]
  ];

  const iniciarExamen = async () => {
    setOcultarPreg('');
    const r = await enviar({ tipo: 'examen_iniciar' });
    if (!r.ok && r.codigo === 'sin_preguntas') setMsg(tr('El banco de preguntas de este curso está vacío: el examen se omite.', 'This course question bank is empty: the exam is skipped.'));
  };
  const iniciarSat = async () => {
    setOcultarPreg('');
    await enviar({ tipo: 'sat_iniciar' });
  };

  const centroUI = e ? (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-center">
      <p className="rounded-full bg-black/55 px-2 text-[10px] font-black uppercase tracking-widest text-amber-300">{e.nombre}</p>
      <Dado3D valor={e.ultimaTirada} giro={giro} tam={56} />
      <button type="button" className="btn btn-primary tt-glow !px-4 !py-2 text-sm font-black" disabled={ocupado || estado.estado !== 'en_juego' || dados <= 0 || (!!p && p.tipo !== 'comprar') || e.deudas.length > 0} onClick={tirar}>
        {tr('Lanzar dado', 'Roll die')} ({dados})
      </button>
      {p && p.tipo === 'comprar' ? (
        <div className="rounded-xl border-2 border-amber-400/70 bg-[#0a1640]/95 p-2 text-xs text-white shadow-lg">
          <p className="font-black">
            {TABLERO[p.casilla].bandera} {pick(lang, TABLERO[p.casilla].nombre)} · {TABLERO[p.casilla].valor}
          </p>
          <div className="mt-1 flex justify-center gap-1.5">
            <button type="button" className="btn btn-primary !px-3 !py-1 text-xs" disabled={ocupado || e.ancoins < TABLERO[p.casilla].valor} onClick={() => void enviar({ tipo: 'comprar' })}>
              {tr('Comprar', 'Buy')}
            </button>
            <button type="button" className="btn btn-ghost !px-3 !py-1 text-xs" disabled={ocupado} onClick={() => void enviar({ tipo: 'omitir' })}>
              {tr('Subastar', 'Auction')}
            </button>
          </div>
        </div>
      ) : null}
      <p className="rounded-full bg-black/55 px-2 text-[10px] text-sky-100">
        {tr('Pozo de subastas', 'Auction pot')}: {fmt(estado.pozo)}
      </p>
    </div>
  ) : (
    <p className="text-xs text-slate-400">{tr('Únete para jugar', 'Join to play')}</p>
  );

  const sinEmpresa = !e;
  const cas = sel !== null ? TABLERO[sel] : null;

  return (
    <div className="tt-root space-y-3">
      <Estilos />
      {avisos.length ? (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-50 mx-auto flex max-w-sm flex-col gap-2 px-3" aria-live="polite">
          {avisos.map((a) => (
            <button key={a.id} type="button" onClick={() => cerrarAviso(a.id)} className={`tt-toast pointer-events-auto flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-bold shadow-xl ${a.tono === 'ok' ? 'border-emerald-400/60 bg-emerald-900/90 text-emerald-50' : a.tono === 'mal' ? 'border-red-400/60 bg-red-900/90 text-red-50' : 'border-sky-400/60 bg-slate-900/95 text-sky-50'}`}>
              <span className="text-xl">{a.icono}</span>
              <span>{a.texto}</span>
            </button>
          ))}
        </div>
      ) : null}
      <header className="flex flex-wrap items-center gap-2">
        <Link href="/turista" className="btn btn-ghost !px-2" aria-label={tr('Volver', 'Back')}>
          <ArrowLeft size={16} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-black text-emerald-300">{data.nombre}</h1>
          <p className="text-xs text-slate-400">
            {estado.estado === 'espera' ? tr('En espera de inicio', 'Waiting to start') : estado.estado === 'terminada' ? tr('Terminada', 'Finished') : faltan === null ? tr('Todo el curso', 'Whole course') : `${tr('Termina en', 'Ends in')} ${restanteTxt(faltan)}`} · {estado.config.curso}
          </p>
        </div>
        <button type="button" className="btn btn-ghost !px-2" onClick={() => { guardarSonido(!sonido); setSonido(!sonido); }} aria-label={tr('Sonido', 'Sound')} aria-pressed={sonido}>
          {sonido ? '🔊' : '🔇'}
        </button>
        {!notif ? (
          <button type="button" className="btn btn-ghost !px-2 text-xs" onClick={async () => setNotif(await pedirPermisoAvisos())}>
            🔔 {tr('Activar avisos', 'Enable alerts')}
          </button>
        ) : null}
        <button type="button" className="btn btn-ghost !px-2" onClick={() => setTuto(true)} aria-label={tr('Tutorial', 'Tutorial')}>
          <HelpCircle size={18} aria-hidden="true" />
        </button>
      </header>

      {anuncio ? (
        <p role="status" className="tt-pop rounded-xl border border-sky-400/50 bg-sky-400/10 px-3 py-2 text-sm font-bold text-sky-200">
          📣 {anuncio}
        </p>
      ) : null}
      {msg ? <Aviso tipo="error">{msg}</Aviso> : null}
      {data.sinPreguntas ? <Aviso tipo="info">{tr('El banco de preguntas de este curso está vacío: exámenes y preguntas del SAT se omiten por ahora.', 'This course question bank is empty: exams and SAT questions are skipped for now.')}</Aviso> : null}
      {data.archivada ? <Aviso tipo="info">{tr('Partida archivada.', 'Archived game.')}</Aviso> : null}

      {sinEmpresa && estado.estado !== 'terminada' ? (
        <Unirse
          ocupado={ocupado}
          onUnirse={(nombre, forma: Forma, color) => {
            void enviar({ tipo: 'unirse', nombre, forma, color });
          }}
        />
      ) : null}

      {estado.estado === 'terminada' && estado.ganadores ? (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-400/5 p-4">
          <h2 className="text-base font-black text-amber-300">🏆 {tr('Resultados finales', 'Final results')}</h2>
          <ol className="mt-2 space-y-1 text-sm">
            {estado.ganadores.slice(0, 10).map((g) => (
              <li key={g.empresa} className="flex justify-between">
                <span>
                  {g.puesto}. {g.nombre}
                </span>
                <span className="text-slate-300">
                  {fmt(g.neto)} · {g.xp} XP
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {estado.estado === 'espera' && e ? <Aviso tipo="info">{tr('Ya estás dentro. El administrador iniciará la partida pronto.', 'You are in. The admin will start the game soon.')}</Aviso> : null}

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-2">
          {e ? <Billetera estado={estado} yo={yo} ahora={ahora()} variante="barra" /> : null}
          <BannerEvento estado={estado} hoy={hoy} />
          <Ticker estado={estado} yo={yo} />
          <Tablero estado={estado} yo={yo} seleccion={sel} onSeleccion={setSel} centroUI={centroUI} />
          <Leyenda />
        </div>
        <div className="space-y-2">
          <div className="flex gap-1 overflow-x-auto pb-1" role="tablist">
            {tabs.map(([t, n]) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`chip whitespace-nowrap ${tab === t ? 'font-black text-accent' : ''}`}>
                {n}
              </button>
            ))}
          </div>
          {tab === 'resumen' && e ? <Reacciones estado={estado} yo={yo} enviar={enviar} ocupado={ocupado} /> : null}
          {tab === 'resumen' ? (
            <div className="space-y-3">
              {e ? <Billetera estado={estado} yo={yo} ahora={ahora()} variante="completa" /> : null}
              {e ? (
                <button type="button" className="btn btn-primary w-full" disabled={ocupado || estado.estado !== 'en_juego' || !!(e.pendiente && e.pendiente.tipo !== 'comprar')} onClick={iniciarExamen}>
                  {tr('Hacer examen (≥70% = 1 dado, 100% = 3)', 'Take exam (≥70% = 1 die, 100% = 3)')}
                </button>
              ) : null}
              <Cofre racha={racha} onAbrir={() => enviar({ tipo: 'cofre_abrir' })} />
              <RachaCalendario racha={racha} />
              <ul className="space-y-1 text-xs text-slate-300">
                {estado.eventos
                  .filter((x) => x.publico || x.empresa === yo)
                  .slice(-10)
                  .reverse()
                  .map((x) => (
                    <li key={x.seq}>• {pick(lang, x.texto)}</li>
                  ))}
              </ul>
            </div>
          ) : null}
          {tab === 'paises' ? (
            <>
              <Pasaporte estado={estado} yo={yo} />
              {e ? <Logros estado={estado} yo={yo} /> : null}
            </>
          ) : null}
          {tab === 'finanzas' && e ? <Finanzas estado={estado} yo={yo} enviar={enviar} ocupado={ocupado} onSatPreguntas={iniciarSat} /> : null}
          {tab === 'alianzas' && e ? <Alianzas estado={estado} yo={yo} enviar={enviar} ocupado={ocupado} /> : null}
          {tab === 'subastas' ? <Subastas estado={estado} yo={yo} enviar={enviar} ocupado={ocupado} ahora={ahora()} /> : null}
          {tab === 'lideres' ? <Lideres lideres={data.lideres} equipos={data.equipos} yo={yo} modo={estado.config.modo} /> : null}
        </div>
      </div>

      {e ? <Portafolio estado={estado} yo={yo} enviar={enviar} ocupado={ocupado} /> : null}

      {cas && sel !== null ? <FichaCasilla estado={estado} idx={sel} yo={yo} onCerrar={() => setSel(null)} /> : null}
      {toast ? (
        <div className="tt-toast pointer-events-none fixed inset-x-0 top-16 z-30 flex justify-center px-3" role="status">
          <div className="flex max-w-sm items-center gap-3 rounded-2xl border-2 border-amber-400/70 bg-gradient-to-r from-[#1e3a8a] to-[#0a1640] px-4 py-2 text-white shadow-[0_8px_30px_rgba(0,0,0,.5)]">
            <span className="text-3xl">{TABLERO[toast.idx].bandera}</span>
            <div className="min-w-0 text-xs">
              <p className="text-sm font-black">
                {tr('Caíste en', 'You landed on')} {pick(lang, TABLERO[toast.idx].nombre)}
              </p>
              {toast.texto ? (
                <p className="text-sky-100">
                  {iconoEvento(toast.tipo)} {toast.texto}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
      {tuto ? <Tutorial onCerrar={cerrarTuto} /> : null}
      {carta ? <CartaModal carta={carta} onCerrar={() => setCarta(null)} /> : null}
      {modalPreg && ocultarPreg !== modalPreg + (p ? p.tipo : '') ? (
        <PreguntasModal
          key={modalPreg + preguntas.map((q) => q.id).join('')}
          titulo={modalPreg === 'examen' ? tr('Examen del curso', 'Course exam') : modalPreg === 'preguntas_sat' ? tr('Auditoría del SAT: 2 preguntas', 'SAT audit: 2 questions') : tr('Pregunta sorpresa', 'Surprise question')}
          subtitulo={modalPreg === 'examen' ? tr('Solo el servidor califica tus respuestas.', 'Only the server grades your answers.') : undefined}
          preguntas={preguntas}
          onEnviar={(resp) => (modalPreg === 'examen' ? enviar({ tipo: 'examen_responder', respuestas: resp }) : modalPreg === 'preguntas_sat' ? enviar({ tipo: 'sat_responder', respuestas: resp }) : enviar({ tipo: 'carta_responder', respuesta: resp[0] }))}
          onCerrar={(cancelar) => {
            if (cancelar && modalPreg !== 'carta') void enviar({ tipo: 'examen_cancelar' });
            else if (cancelar) setOcultarPreg(modalPreg + (p ? p.tipo : ''));
          }}
        />
      ) : null}
    </div>
  );
}
