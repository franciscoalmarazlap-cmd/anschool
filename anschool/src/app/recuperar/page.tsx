'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useApp } from '@/lib/appContext';
import { useAuth } from '@/lib/authContext';
import { authErrorText, isEmail, passwordProblem } from '@/lib/authErrors';
import { pick } from '@/lib/i18n';
import { getAccessToken, sessionFromHash, updatePassword, verifyRecoveryCode } from '@/lib/supabase/session';
import { AvisoError, AvisoInfo, AvisoNoConfigurado, CampoContrasena, CampoCorreo, CampoTexto } from '@/components/CamposCuenta';

type Paso = 'pedir' | 'nueva';

export default function RecuperarPage() {
  const { lang } = useApp();
  const { configured, recover } = useAuth();
  const [paso, setPaso] = useState<Paso>('pedir');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    if (params.get('access_token')) {
      const session = sessionFromHash(hash);
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      if (session) {
        setPaso('nueva');
      } else {
        setError(authErrorText(lang, 'expired'));
      }
      return;
    }
    const desc = params.get('error_description') || params.get('error');
    if (desc) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      setError(authErrorText(lang, desc.replace(/\+/g, ' ')));
    }
  }, [lang]);

  const pedir = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!isEmail(email)) {
      setError(pick(lang, { es: 'Escribe un correo válido.', en: 'Enter a valid email.' }));
      return;
    }
    setBusy(true);
    setError('');
    const r = await recover(email);
    setBusy(false);
    if (!r.ok) {
      setError(authErrorText(lang, r.error));
      return;
    }
    setEnviado(true);
  };

  const verificar = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!isEmail(email)) {
      setError(pick(lang, { es: 'Escribe el correo al que pediste el código.', en: 'Enter the email you requested the code for.' }));
      return;
    }
    if (!codigo.trim()) {
      setError(pick(lang, { es: 'Escribe el código que recibiste.', en: 'Enter the code you received.' }));
      return;
    }
    setBusy(true);
    setError('');
    const r = await verifyRecoveryCode(email, codigo);
    setBusy(false);
    if (!r.ok) {
      setError(authErrorText(lang, r.error));
      return;
    }
    setPaso('nueva');
  };

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const problem = passwordProblem(lang, password, confirm);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError('');
    const token = await getAccessToken();
    if (!token) {
      setBusy(false);
      setError(authErrorText(lang, 'expired'));
      setPaso('pedir');
      return;
    }
    const r = await updatePassword(token, password);
    setBusy(false);
    if (!r.ok) {
      setError(authErrorText(lang, r.error));
      return;
    }
    window.location.assign('/');
  };

  return (
    <div className="mx-auto max-w-md space-y-4">
      <section className="card anim-fade-up space-y-4 p-4 sm:p-6">
        <h1 className="text-xl font-black tracking-tight">
          {paso === 'nueva'
            ? pick(lang, { es: 'Crea tu nueva contraseña', en: 'Create your new password' })
            : pick(lang, { es: 'Recuperar contraseña', en: 'Reset password' })}
        </h1>
        {!configured ? (
          <>
            <AvisoNoConfigurado />
            <Link href="/" className="btn btn-primary w-full">
              {pick(lang, { es: 'Seguir como invitado', en: 'Continue as guest' })}
            </Link>
          </>
        ) : paso === 'nueva' ? (
          <form onSubmit={guardar} className="space-y-3" noValidate>
            <CampoContrasena
              label={pick(lang, { es: 'Nueva contraseña', en: 'New password' })}
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              hint={pick(lang, { es: 'Mínimo 8 caracteres, con letras y números.', en: 'At least 8 characters, with letters and numbers.' })}
            />
            <CampoContrasena
              label={pick(lang, { es: 'Confirmar contraseña', en: 'Confirm password' })}
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
            />
            {error ? <AvisoError>{error}</AvisoError> : null}
            <button type="submit" className="btn btn-primary w-full" disabled={busy}>
              {busy ? pick(lang, { es: 'Guardando…', en: 'Saving…' }) : pick(lang, { es: 'Guardar contraseña', en: 'Save password' })}
            </button>
          </form>
        ) : (
          <div className="space-y-5">
            <form onSubmit={pedir} className="space-y-3" noValidate>
              <p className="text-xs text-muted">
                {pick(lang, {
                  es: 'Te enviaremos un código y un enlace seguro a tu correo. Tu progreso no se pierde.',
                  en: 'We will email you a code and a secure link. Your progress is not lost.'
                })}
              </p>
              <CampoCorreo label={pick(lang, { es: 'Correo electrónico', en: 'Email' })} value={email} onChange={setEmail} />
              <button type="submit" className="btn btn-primary w-full" disabled={busy}>
                {pick(lang, { es: 'Enviar código o enlace', en: 'Send code or link' })}
              </button>
              {enviado ? (
                <AvisoInfo>
                  {pick(lang, {
                    es: 'Si el correo tiene una cuenta, recibirás un mensaje en unos minutos. Abre el enlace o escribe el código abajo.',
                    en: 'If the email has an account, you will get a message in a few minutes. Open the link or type the code below.'
                  })}
                </AvisoInfo>
              ) : null}
            </form>
            <form onSubmit={verificar} className="space-y-3 border-t border-line pt-4" noValidate>
              <h2 className="text-sm font-extrabold">{pick(lang, { es: '¿Ya tienes un código?', en: 'Already have a code?' })}</h2>
              <CampoTexto
                label={pick(lang, { es: 'Código de verificación', en: 'Verification code' })}
                value={codigo}
                onChange={setCodigo}
                autoComplete="one-time-code"
                required={false}
              />
              <button type="submit" className="btn btn-ghost w-full" disabled={busy}>
                {pick(lang, { es: 'Verificar código', en: 'Verify code' })}
              </button>
            </form>
            {error ? <AvisoError>{error}</AvisoError> : null}
            <div className="flex flex-col gap-1.5 text-center text-sm">
              <Link href="/entrar" className="font-bold" style={{ color: 'var(--accent)' }}>
                {pick(lang, { es: 'Volver a entrar', en: 'Back to sign in' })}
              </Link>
              <Link href="/" className="text-muted hover:text-ink">
                {pick(lang, { es: 'Seguir como invitado', en: 'Continue as guest' })}
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
