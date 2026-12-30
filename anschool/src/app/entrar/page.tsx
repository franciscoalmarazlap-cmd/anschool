'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/appContext';
import { useAuth } from '@/lib/authContext';
import { authErrorText, isEmail } from '@/lib/authErrors';
import { pick } from '@/lib/i18n';
import { marcarInvitado } from '@/components/AuthGate';
import { AvisoError, AvisoNoConfigurado, CampoContrasena, CampoCorreo } from '@/components/CamposCuenta';

export default function EntrarPage() {
  const router = useRouter();
  const { lang } = useApp();
  const { configured, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!isEmail(email)) {
      setError(pick(lang, { es: 'Escribe un correo válido.', en: 'Enter a valid email.' }));
      return;
    }
    if (!password) {
      setError(pick(lang, { es: 'Escribe tu contraseña.', en: 'Enter your password.' }));
      return;
    }
    setBusy(true);
    setError('');
    const r = await signIn(email, password);
    setBusy(false);
    if (!r.ok) {
      setError(authErrorText(lang, r.error));
      return;
    }
    router.push('/');
  };

  return (
    <div className="mx-auto max-w-md space-y-4">
      <section className="card anim-fade-up space-y-4 p-4 sm:p-6">
        <h1 className="text-xl font-black tracking-tight">{pick(lang, { es: 'Entrar', en: 'Sign in' })}</h1>
        {!configured ? (
          <>
            <AvisoNoConfigurado />
            <Link href="/" className="btn btn-primary w-full" onClick={marcarInvitado}>
              {pick(lang, { es: 'Seguir como invitado', en: 'Continue as guest' })}
            </Link>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-3" noValidate>
            <CampoCorreo label={pick(lang, { es: 'Correo electrónico', en: 'Email' })} value={email} onChange={setEmail} />
            <CampoContrasena
              label={pick(lang, { es: 'Contraseña', en: 'Password' })}
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
            />
            {error ? <AvisoError>{error}</AvisoError> : null}
            <button type="submit" className="btn btn-primary w-full" disabled={busy}>
              {busy ? pick(lang, { es: 'Entrando…', en: 'Signing in…' }) : pick(lang, { es: 'Entrar', en: 'Sign in' })}
            </button>
            <div className="flex flex-col gap-1.5 text-center text-sm">
              <Link href="/recuperar" className="font-bold" style={{ color: 'var(--accent)' }}>
                {pick(lang, { es: '¿Olvidaste tu contraseña?', en: 'Forgot your password?' })}
              </Link>
              <Link href="/registro" className="font-bold" style={{ color: 'var(--accent)' }}>
                {pick(lang, { es: '¿No tienes cuenta? Regístrate', en: "Don't have an account? Sign up" })}
              </Link>
              <Link href="/" className="text-muted hover:text-ink" onClick={marcarInvitado}>
                {pick(lang, { es: 'Seguir como invitado', en: 'Continue as guest' })}
              </Link>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
