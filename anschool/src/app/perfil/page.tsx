'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Flame, Sparkles, Trophy, UserRound } from 'lucide-react';
import ProfileForm from '@/components/ProfileForm';
import { LEVEL_META } from '@/components/LevelSelector';
import { AvisoError, AvisoInfo } from '@/components/CamposCuenta';
import { useApp } from '@/lib/appContext';
import { useAuth } from '@/lib/authContext';
import { apiFetch } from '@/lib/api';
import { isAlumnoId, normalizeAlumnoId } from '@/lib/almaraz';
import { pick } from '@/lib/i18n';
import type { Lang } from '@/types/anschool';
import type { Vinculacion } from '@/types/cuenta';
import Avatar from '@/components/Avatar';

export default function ProfilePage() {
  const router = useRouter();
  const { profile, level, progress, streak, memory, resetProgress, notify } = useApp();
  const { configured } = useAuth();
  const meta = LEVEL_META[level];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className="card anim-fade-up p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <span
            className="flex h-16 w-16 items-center justify-center rounded-3xl text-4xl"
            style={{ backgroundColor: 'color-mix(in srgb, var(--accent) 18%, transparent)', boxShadow: 'var(--glow)' }}
            aria-hidden="true"
          >
            {profile?.avatar ? <Avatar value={profile.avatar} size={64} /> : <UserRound size={30} />}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-black tracking-tight">{profile?.name || 'Mi perfil'}</h1>
            <p className="text-sm text-muted">
              {meta.label}
              {profile?.grade ? ` · ${profile.grade}` : ''}
            </p>
          </div>
        </div>
        <div className="mb-5 grid grid-cols-3 gap-2 text-center">
          <Stat icon={<Sparkles size={16} aria-hidden="true" />} label="XP" value={progress.xp} />
          <Stat icon={<Flame size={16} aria-hidden="true" />} label="Racha" value={`${streak} d`} />
          <Stat icon={<Trophy size={16} aria-hidden="true" />} label="Resueltos" value={memory?.totalSolved ?? 0} />
        </div>
        <p className="mb-4 rounded-xl border border-line bg-card-2 px-3 py-2 text-xs text-muted">
          Tu nivel se registra aquí, una sola vez. El tutor, los ejercicios, los cuadernos, la pizarra, la videollamada
          y los desafíos se adaptan a él automáticamente. Puedes cambiarlo cuando avances.
        </p>
        <ProfileForm onSaved={() => router.push('/')} submitLabel={profile ? 'Guardar cambios' : 'Crear mi perfil'} />
      </section>

      {configured ? <SeccionCuenta /> : null}
      {configured ? <SeccionVinculacion /> : null}
      {configured ? <SeccionIA /> : null}

      <section className="card p-4">
        <h2 className="mb-2 text-sm font-extrabold">Datos en este dispositivo</h2>
        <p className="mb-3 text-xs text-muted">
          Todo se guarda localmente en tu navegador (funciona sin internet). Puedes reiniciar tu progreso, XP y cuadernos.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-danger !min-h-10"
            onClick={async () => {
              if (!window.confirm('¿Borrar XP, racha, cuadernos y ejercicios de este dispositivo?')) return;
              await resetProgress();
              notify('Progreso reiniciado');
            }}
          >
            Reiniciar progreso
          </button>
          <Link href="/" className="btn btn-ghost !min-h-10">
            Volver al inicio
          </Link>
        </div>
      </section>

      {configured ? <SeccionEliminar /> : null}
    </div>
  );
}

function SeccionCuenta() {
  const router = useRouter();
  const { lang, setLang, notify } = useApp();
  const { user, perfil, loading, signOut, updatePerfil } = useAuth();
  const [nombre, setNombre] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setNombre(perfil?.nombre ?? '');
  }, [perfil?.nombre]);

  const guardarNombre = async () => {
    const limpio = nombre.trim();
    if (limpio.length < 2 || busy) return;
    setBusy(true);
    const ok = await updatePerfil({ nombre: limpio });
    setBusy(false);
    notify(ok ? pick(lang, { es: 'Nombre actualizado', en: 'Name updated' }) : pick(lang, { es: 'No se pudo guardar', en: 'Could not save' }));
  };

  const cambiarIdioma = async (id: Lang) => {
    setLang(id);
    if (user) await updatePerfil({ idioma: id });
  };

  if (loading) return null;

  if (!user) {
    return (
      <section className="card space-y-3 p-4">
        <h2 className="text-sm font-extrabold">{pick(lang, { es: 'Cuenta', en: 'Account' })}</h2>
        <p className="text-xs text-muted">
          {pick(lang, {
            es: 'Estás usando Anschool como invitado. Crea una cuenta para guardar tu avance, vincular Almaraz Academy y competir en ligas.',
            en: 'You are using Anschool as a guest. Create an account to save your progress, link Almaraz Academy and join leagues.'
          })}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/entrar" className="btn btn-primary !min-h-10">
            {pick(lang, { es: 'Entrar', en: 'Sign in' })}
          </Link>
          <Link href="/registro" className="btn btn-ghost !min-h-10">
            {pick(lang, { es: 'Registrarme', en: 'Sign up' })}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-sm font-extrabold">{pick(lang, { es: 'Cuenta', en: 'Account' })}</h2>
      <div>
        <label htmlFor="cuenta-nombre" className="mb-1 block text-xs font-bold">
          {pick(lang, { es: 'Nombre completo', en: 'Full name' })}
        </label>
        <div className="flex gap-2">
          <input id="cuenta-nombre" className="input min-w-0 flex-1" value={nombre} maxLength={80} onChange={(e) => setNombre(e.target.value)} />
          <button type="button" className="btn btn-primary !min-h-10" disabled={busy || nombre.trim().length < 2} onClick={guardarNombre}>
            {pick(lang, { es: 'Guardar', en: 'Save' })}
          </button>
        </div>
      </div>
      <div>
        <span className="mb-1 block text-xs font-bold">{pick(lang, { es: 'Correo', en: 'Email' })}</span>
        <p className="card-flat truncate px-3 py-2 text-sm">{perfil?.email || user.email}</p>
      </div>
      <div>
        <span className="mb-1 block text-xs font-bold">{pick(lang, { es: 'Idioma', en: 'Language' })}</span>
        <div role="radiogroup" className="grid grid-cols-2 gap-1.5">
          {(['es', 'en'] as Lang[]).map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={lang === id}
              onClick={() => void cambiarIdioma(id)}
              className={`h-10 rounded-xl border px-2 text-sm font-bold transition-colors ${
                lang === id ? 'border-transparent bg-accent text-accent-ink' : 'border-line bg-card text-muted hover:text-ink'
              }`}
            >
              {id === 'es' ? 'Español' : 'English'}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="btn btn-ghost !min-h-10"
        onClick={async () => {
          await signOut();
          router.push('/');
        }}
      >
        {pick(lang, { es: 'Cerrar sesión', en: 'Sign out' })}
      </button>
    </section>
  );
}

interface VinculacionRespuesta {
  id_alumno: string | null;
  vinculacion: Vinculacion | null;
}

function SeccionVinculacion() {
  const { lang, notify } = useApp();
  const { user, loading } = useAuth();
  const [datos, setDatos] = useState<VinculacionRespuesta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [idEscrito, setIdEscrito] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const urlAlmaraz = (process.env.NEXT_PUBLIC_ALMARAZ_ACADEMY_URL ?? '').trim();

  const cargar = useCallback(async () => {
    const r = await apiFetch<VinculacionRespuesta>('/api/vinculacion');
    setDatos(r.ok && r.data ? { id_alumno: r.data.id_alumno ?? null, vinculacion: r.data.vinculacion ?? null } : null);
    setCargando(false);
  }, []);

  useEffect(() => {
    if (loading || !user) return;
    void cargar();
  }, [cargar, loading, user]);

  if (loading || !user) return null;

  const vinculado = datos?.vinculacion?.estado === 'vinculado';
  const pendiente = datos?.vinculacion?.estado === 'pendiente';

  const enviar = async () => {
    if (busy) return;
    const id = normalizeAlumnoId(idEscrito);
    if (!isAlumnoId(id)) {
      setError(pick(lang, { es: 'El ID debe verse como An_XXXXX.', en: 'The ID must look like An_XXXXX.' }));
      return;
    }
    setBusy(true);
    setError('');
    const r = await apiFetch<VinculacionRespuesta>('/api/vinculacion', { method: 'POST', body: { id_almaraz: id } });
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    notify(pick(lang, { es: 'ID registrado. Falta la confirmación de Almaraz Academy.', en: 'ID saved. Almaraz Academy confirmation is pending.' }));
    await cargar();
  };

  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-sm font-extrabold">{pick(lang, { es: 'Vinculación con Almaraz Academy', en: 'Link with Almaraz Academy' })}</h2>
      {cargando ? (
        <p className="text-xs text-muted">{pick(lang, { es: 'Cargando…', en: 'Loading…' })}</p>
      ) : vinculado && datos?.vinculacion ? (
        <>
          <AvisoInfo>{pick(lang, { es: 'Tu cuenta está vinculada.', en: 'Your account is linked.' })}</AvisoInfo>
          <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
            <div className="card-flat p-3">
              <dt className="text-[0.65rem] font-extrabold uppercase tracking-wide text-muted">
                {pick(lang, { es: 'ID de alumno', en: 'Student ID' })}
              </dt>
              <dd className="font-black tabular-nums">{datos.id_alumno ?? '—'}</dd>
            </div>
            <div className="card-flat p-3">
              <dt className="text-[0.65rem] font-extrabold uppercase tracking-wide text-muted">{pick(lang, { es: 'Curso', en: 'Course' })}</dt>
              <dd className="font-bold">{datos.vinculacion.curso || '—'}</dd>
            </div>
            <div className="card-flat p-3">
              <dt className="text-[0.65rem] font-extrabold uppercase tracking-wide text-muted">
                {pick(lang, { es: 'Generación', en: 'Cohort' })}
              </dt>
              <dd className="font-bold">{datos.vinculacion.generacion || '—'}</dd>
            </div>
          </dl>
          {urlAlmaraz ? (
            <a href={urlAlmaraz} className="btn btn-primary !min-h-10 w-full sm:w-auto">
              {pick(lang, { es: 'Volver a Almaraz Academy', en: 'Back to Almaraz Academy' })}
            </a>
          ) : null}
        </>
      ) : (
        <>
          {datos?.id_alumno ? (
            <p className="text-xs text-muted">
              {pick(lang, { es: 'Tu ID de alumno en Anschool: ', en: 'Your Anschool student ID: ' })}
              <strong className="text-ink">{datos.id_alumno}</strong>
            </p>
          ) : null}
          {pendiente ? (
            <AvisoInfo>
              {pick(lang, {
                es: `ID ${datos?.vinculacion?.id_almaraz ?? ''} registrado. Para confirmar la vinculación usa el enlace seguro que te envía Almaraz Academy.`,
                en: `ID ${datos?.vinculacion?.id_almaraz ?? ''} saved. To confirm the link use the secure link sent by Almaraz Academy.`
              })}
            </AvisoInfo>
          ) : (
            <AvisoInfo>
              {pick(lang, {
                es: 'Aún no estás vinculada(o). Escribe tu ID de Almaraz Academy o, mejor, usa el enlace seguro que te envió Almaraz.',
                en: 'You are not linked yet. Enter your Almaraz Academy ID or, better, use the secure link Almaraz sent you.'
              })}
            </AvisoInfo>
          )}
          <div>
            <label htmlFor="vinc-id" className="mb-1 block text-xs font-bold">
              {pick(lang, { es: 'ID de Almaraz Academy', en: 'Almaraz Academy ID' })}
            </label>
            <div className="flex gap-2">
              <input
                id="vinc-id"
                className="input min-w-0 flex-1"
                placeholder="An_XXXXX"
                value={idEscrito}
                maxLength={20}
                autoCapitalize="none"
                onChange={(e) => setIdEscrito(e.target.value)}
              />
              <button type="button" className="btn btn-primary !min-h-10" disabled={busy} onClick={enviar}>
                {pick(lang, { es: 'Vincular', en: 'Link' })}
              </button>
            </div>
          </div>
          {error ? <AvisoError>{error}</AvisoError> : null}
        </>
      )}
    </section>
  );
}

function SeccionIA() {
  const { lang } = useApp();
  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-sm font-extrabold">{pick(lang, { es: 'Mi Proveedor y API de IA', en: 'My AI Provider and API' })}</h2>
      <p className="text-xs text-muted">
        {pick(lang, {
          es: 'Usa el modo gratuito de Anschool o agrega tu propia API Key y modelo.',
          en: 'Use Anschool’s free mode or add your own API Key and model.'
        })}
      </p>
      <button
        type="button"
        className="btn btn-ghost !min-h-10"
        onClick={() => window.dispatchEvent(new CustomEvent('anschool:open-ai-settings'))}
      >
        {pick(lang, { es: 'Configurar mi IA', en: 'Set up my AI' })}
      </button>
    </section>
  );
}

function SeccionEliminar() {
  const router = useRouter();
  const { lang, notify } = useApp();
  const { user, loading, signOut } = useAuth();
  const [texto, setTexto] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!confirmando) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) setConfirmando(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmando, busy]);

  if (loading || !user) return null;

  const listo = texto.trim() === 'ELIMINAR';

  const eliminar = async () => {
    if (busy || !listo) return;
    setBusy(true);
    setError('');
    const r = await apiFetch('/api/cuenta/eliminar', { method: 'DELETE', body: { confirmar: 'ELIMINAR' } });
    if (!r.ok) {
      setBusy(false);
      setConfirmando(false);
      setError(r.error);
      return;
    }
    await signOut();
    setBusy(false);
    setConfirmando(false);
    notify(pick(lang, { es: 'Tu cuenta fue eliminada', en: 'Your account was deleted' }));
    router.push('/');
  };

  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-sm font-extrabold">{pick(lang, { es: 'Eliminar cuenta', en: 'Delete account' })}</h2>
      <p className="text-xs text-muted">
        {pick(lang, {
          es: 'Esto borra tu cuenta y sus datos de forma permanente. No se puede deshacer. Escribe ELIMINAR para continuar.',
          en: 'This permanently deletes your account and its data. It cannot be undone. Type ELIMINAR to continue.'
        })}
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          className="input min-w-0 flex-1"
          aria-label={pick(lang, { es: 'Escribe ELIMINAR para confirmar', en: 'Type ELIMINAR to confirm' })}
          placeholder="ELIMINAR"
          value={texto}
          autoCapitalize="characters"
          onChange={(e) => setTexto(e.target.value)}
        />
        <button type="button" className="btn btn-danger !min-h-10" disabled={!listo || busy} onClick={() => setConfirmando(true)}>
          {pick(lang, { es: 'Eliminar mi cuenta', en: 'Delete my account' })}
        </button>
      </div>
      {error ? <AvisoError>{error}</AvisoError> : null}
      {confirmando ? (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="eliminar-titulo"
          aria-describedby="eliminar-desc"
        >
          <div className="card w-full max-w-sm space-y-3 p-5">
            <h3 id="eliminar-titulo" className="text-base font-black">
              {pick(lang, { es: '¿Eliminar tu cuenta definitivamente?', en: 'Delete your account for good?' })}
            </h3>
            <p id="eliminar-desc" className="text-sm text-muted">
              {pick(lang, {
                es: 'Última confirmación: se perderán tu perfil, vinculación y progreso en la nube.',
                en: 'Final confirmation: your profile, link and cloud progress will be lost.'
              })}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="btn btn-ghost !min-h-10" disabled={busy} onClick={() => setConfirmando(false)} autoFocus>
                {pick(lang, { es: 'Cancelar', en: 'Cancel' })}
              </button>
              <button type="button" className="btn btn-danger !min-h-10" disabled={busy} onClick={eliminar}>
                {busy ? pick(lang, { es: 'Eliminando…', en: 'Deleting…' }) : pick(lang, { es: 'Sí, eliminar', en: 'Yes, delete' })}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="card-flat p-3">
      <div className="mb-0.5 flex items-center justify-center gap-1 text-[0.65rem] font-extrabold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
        {icon}
        {label}
      </div>
      <div className="text-lg font-black tabular-nums">{value}</div>
    </div>
  );
}
