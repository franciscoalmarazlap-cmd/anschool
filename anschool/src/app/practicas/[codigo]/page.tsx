'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Loader2, Send } from 'lucide-react';
import SocraticChat from '@/components/SocraticChat';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/lib/appContext';
import { useAuth } from '@/lib/authContext';
import { pick } from '@/lib/i18n';
import { enlaceProyectoValido, etiquetaEstado } from '@/lib/practicas';
import { INCREMENTO_MAXIMO } from '@/lib/puntajePractica';
import type { ChatMessage } from '@/types/anschool';

interface Entrega {
  estado: string;
  calificacion: number | null;
  enlace: string;
  texto: string;
  retroalimentacion: string;
  puntaje_juego: number;
}

interface Practica {
  codigo_practica: string;
  titulo: string;
  materia: string;
  tipo: 'estudio' | 'proyecto';
  instrucciones: string;
  calificacion_minima: number;
  rubrica: Array<{ criterio: string; peso: number }>;
  entrega: Entrega | null;
}

export default function PracticaPage() {
  const params = useParams();
  const raw = params?.codigo;
  const codigo = decodeURIComponent(Array.isArray(raw) ? raw[0] : raw ?? '');
  const { lang, level, notify } = useApp();
  const { configured, loading, user } = useAuth();
  const tr = (es: string, en: string) => pick(lang, { es, en });
  const [practica, setPractica] = useState<Practica | null>(null);
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'no_encontrada'>('cargando');
  const [error, setError] = useState('');
  const [enlace, setEnlace] = useState('');
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [claveChat, setClaveChat] = useState(0);
  const puntaje = useRef(0);

  const cargar = useCallback(async () => {
    const r = await apiFetch<{ practicas: Practica[] }>(`/api/practicas?codigo=${encodeURIComponent(codigo)}`);
    if (!r.ok || !r.data) {
      setError(r.error);
      setEstado('listo');
      return;
    }
    const p = r.data.practicas[0] ?? null;
    setPractica(p);
    if (p?.entrega) {
      setEnlace(p.entrega.enlace);
      setTexto(p.entrega.texto);
      puntaje.current = Number(p.entrega.puntaje_juego);
    }
    setEstado(p ? 'listo' : 'no_encontrada');
  }, [codigo]);

  useEffect(() => {
    if (loading || !user) return;
    void cargar();
  }, [loading, user, cargar]);

  const registrar = useCallback(async () => {
    if (!practica) return;
    const siguiente = Math.min(100, puntaje.current + INCREMENTO_MAXIMO);
    const r = await apiFetch<{ puntaje: number; calificacion: number; estado: string; aprobada: boolean }>('/api/practicas/puntaje', {
      method: 'POST',
      body: { codigo: practica.codigo_practica, puntaje: siguiente }
    });
    if (!r.ok || !r.data) {
      setError(r.error);
      return;
    }
    puntaje.current = r.data.puntaje;
    setPractica((p) => (p ? { ...p, entrega: { estado: r.data!.estado, calificacion: r.data!.calificacion, enlace: '', texto: '', retroalimentacion: p.entrega?.retroalimentacion ?? '', puntaje_juego: r.data!.puntaje } } : p));
    if (r.data.aprobada) notify(tr('¡Práctica aprobada!', 'Practice passed!'));
  }, [practica, notify, lang]);

  const entregar = async () => {
    if (!practica) return;
    if (enlace.trim() && !enlaceProyectoValido(enlace)) {
      setError(tr('El enlace debe empezar con http:// o https://', 'The link must start with http:// or https://'));
      return;
    }
    if (!enlace.trim() && !texto.trim()) {
      setError(tr('Agrega un enlace o una descripción', 'Add a link or a description'));
      return;
    }
    setEnviando(true);
    const r = await apiFetch('/api/practicas', { method: 'POST', body: { codigo: practica.codigo_practica, enlace: enlace.trim(), texto: texto.trim() } });
    setEnviando(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError('');
    notify(tr('Proyecto enviado a revisión', 'Project sent for review'));
    void cargar();
  };

  if (loading || (user && estado === 'cargando')) {
    return (
      <div className="flex h-48 items-center justify-center gap-2 text-sm font-bold text-muted">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" />
        {tr('Cargando…', 'Loading…')}
      </div>
    );
  }

  if (!configured || !user) {
    return (
      <div className="card mx-auto max-w-md space-y-3 p-6 text-center">
        <p className="text-sm text-muted">
          {configured ? tr('Inicia sesión para abrir la práctica. Tu enlace se conserva.', 'Sign in to open the practice. Your link is kept.') : tr('Las prácticas requieren la cuenta en la nube, que no está configurada.', 'Practices need the cloud account, which is not configured.')}
        </p>
        {configured ? (
          <Link href="/entrar" className="btn btn-primary inline-flex">
            {tr('Iniciar sesión', 'Sign in')}
          </Link>
        ) : null}
      </div>
    );
  }

  if (!practica) {
    return (
      <div className="card mx-auto max-w-md space-y-3 p-6 text-center">
        <p className="text-sm text-muted">{error || tr('Esta práctica no existe o está pausada.', 'This practice does not exist or is paused.')}</p>
        <Link href="/practicas" className="btn btn-ghost inline-flex">
          <ArrowLeft size={16} aria-hidden="true" />
          {tr('Mis prácticas', 'My practices')}
        </Link>
      </div>
    );
  }

  const e = practica.entrega;
  const etiqueta = etiquetaEstado(e ? e.estado : 'en_progreso', practica.calificacion_minima);
  const aprobado = e?.estado === 'aprobado';
  const intro: ChatMessage[] = [
    {
      id: `prac-${practica.codigo_practica}-${claveChat}`,
      role: 'tutor',
      content: tr(
        `Práctica: ${practica.titulo}.\n\nCuéntame qué entiendes del tema y te guiaré con preguntas. Cada problema que resuelvas suma a tu calificación.`,
        `Practice: ${practica.titulo}.\n\nTell me what you understand about the topic and I will guide you with questions. Each problem you solve adds to your grade.`
      ),
      timestamp: Date.now()
    }
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/practicas" className="inline-flex items-center gap-1 text-sm font-bold text-muted hover:text-ink">
        <ArrowLeft size={14} aria-hidden="true" />
        {tr('Mis prácticas', 'My practices')}
      </Link>
      <header className="card space-y-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">{practica.codigo_practica}</span>
          <span className="chip">{practica.tipo === 'estudio' ? tr('Estudio', 'Study') : tr('Proyecto', 'Project')}</span>
          <span className={`chip ml-auto ${aprobado ? 'text-emerald-400' : ''}`}>{lang === 'en' ? etiqueta.en : etiqueta.es}</span>
        </div>
        <h1 className="text-xl font-black">{practica.titulo}</h1>
        <p className="text-xs text-muted">
          {tr('Calificación mínima', 'Minimum grade')}: {practica.calificacion_minima} / 10
          {e && e.calificacion !== null ? ` · ${tr('Tu calificación', 'Your grade')}: ${e.calificacion}` : ''}
        </p>
        {practica.instrucciones ? <p className="whitespace-pre-wrap text-sm">{practica.instrucciones}</p> : null}
        {error ? (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        ) : null}
      </header>

      {practica.tipo === 'estudio' ? (
        <section className="card h-[32rem] overflow-hidden" aria-label={tr('Tutoría', 'Tutoring')}>
          <SocraticChat
            key={claveChat}
            sessionId={`prac-${practica.codigo_practica}`}
            nivel={level}
            initialMessages={intro}
            initialIntentos={0}
            currentVisual={null}
            onVisualChange={() => undefined}
            onReset={() => setClaveChat((n) => n + 1)}
            exerciseContext={practica.instrucciones || practica.titulo}
            onTutorResult={(info) => {
              if (info.resolved) void registrar();
            }}
          />
        </section>
      ) : (
        <section className="card space-y-3 p-4" aria-label={tr('Entrega', 'Submission')}>
          {practica.rubrica.length > 0 ? (
            <div>
              <h2 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">{tr('Rúbrica', 'Rubric')}</h2>
              <ul className="space-y-0.5 text-sm">
                {practica.rubrica.map((r, i) => (
                  <li key={i} className="flex justify-between gap-2">
                    <span>{r.criterio}</span>
                    <span className="font-bold">{r.peso}%</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {e?.retroalimentacion ? <p className="rounded-xl bg-card-2 p-3 text-sm">💬 {e.retroalimentacion}</p> : null}
          {aprobado ? (
            <p className="text-sm font-bold text-emerald-400">{tr('Tu proyecto fue aprobado.', 'Your project was approved.')}</p>
          ) : (
            <>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted">{tr('Enlace (GitHub, demo, PDF)', 'Link (GitHub, demo, PDF)')}</span>
                <input className="input w-full" value={enlace} maxLength={500} placeholder="https://" onChange={(ev) => setEnlace(ev.target.value)} />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted">{tr('Descripción', 'Description')}</span>
                <textarea className="input min-h-[7rem] w-full" value={texto} maxLength={4000} onChange={(ev) => setTexto(ev.target.value)} />
              </label>
              <button type="button" className="btn btn-primary" disabled={enviando} onClick={() => void entregar()}>
                {enviando ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
                {e && e.estado !== 'en_progreso' ? tr('Reenviar proyecto', 'Resubmit project') : tr('Enviar proyecto', 'Submit project')}
              </button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
