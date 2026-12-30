'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/appContext';
import { useAuth } from '@/lib/authContext';
import { authErrorText, isEmail, passwordProblem } from '@/lib/authErrors';
import { pick } from '@/lib/i18n';
import type { Lang } from '@/types/anschool';
import { AvisoError, AvisoInfo, AvisoNoConfigurado, CampoContrasena, CampoCorreo, CampoTexto } from '@/components/CamposCuenta';

type Edad = 'si' | 'no' | '';
type Fin = 'ninguno' | 'confirmar' | 'listo';

export default function RegistroPage() {
  const router = useRouter();
  const { lang, setLang } = useApp();
  const { configured, signUp } = useAuth();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [idioma, setIdioma] = useState<Lang>(lang);
  const [edad, setEdad] = useState<Edad>('');
  const [acepto, setAcepto] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [fin, setFin] = useState<Fin>('ninguno');

  const menor = edad === 'no';

  const elegirIdioma = (value: Lang) => {
    setIdioma(value);
    setLang(value);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (nombre.trim().length < 2) {
      setError(pick(lang, { es: 'Escribe tu nombre completo.', en: 'Enter your full name.' }));
      return;
    }
    if (!isEmail(email)) {
      setError(pick(lang, { es: 'Escribe un correo válido.', en: 'Enter a valid email.' }));
      return;
    }
    const problem = passwordProblem(lang, password, confirm);
    if (problem) {
      setError(problem);
      return;
    }
    if (!edad) {
      setError(pick(lang, { es: 'Indica si eres mayor de edad.', en: 'Tell us if you are of legal age.' }));
      return;
    }
    if (!acepto) {
      setError(
        pick(lang, {
          es: 'Debes aceptar los Términos y el Aviso de Privacidad.',
          en: 'You must accept the Terms and the Privacy Notice.'
        })
      );
      return;
    }
    setBusy(true);
    setError('');
    const r = await signUp({
      email,
      password,
      nombre,
      idioma,
      mayorDeEdad: edad === 'si',
      aceptoTerminos: true
    });
    setBusy(false);
    if (!r.ok) {
      setError(authErrorText(lang, r.error));
      return;
    }
    if (r.needsConfirmation) {
      setFin('confirmar');
      return;
    }
    if (menor) {
      setFin('listo');
      return;
    }
    router.push('/');
  };

  const avisoMenor = (
    <AvisoInfo>
      {pick(lang, {
        es: 'Gracias por decirnos. Puedes seguir usando todo el laboratorio como siempre. Guardamos este dato solo para cuidar tu experiencia; te recomendamos usar Anschool con el acompañamiento de tu madre, padre o tutor.',
        en: 'Thanks for letting us know. You can keep using the whole lab as usual. We store this only to care for your experience; we recommend using Anschool with the support of a parent or guardian.'
      })}
    </AvisoInfo>
  );

  if (fin !== 'ninguno') {
    return (
      <div className="mx-auto max-w-md">
        <section className="card anim-fade-up space-y-4 p-4 sm:p-6" role="status">
          <h1 className="text-xl font-black tracking-tight">
            {fin === 'confirmar'
              ? pick(lang, { es: 'Revisa tu correo', en: 'Check your email' })
              : pick(lang, { es: '¡Cuenta creada!', en: 'Account created!' })}
          </h1>
          {fin === 'confirmar' ? (
            <AvisoInfo>
              {pick(lang, {
                es: 'Te enviamos un mensaje para confirmar tu correo. Ábrelo y después inicia sesión.',
                en: 'We sent you a message to confirm your email. Open it and then sign in.'
              })}
            </AvisoInfo>
          ) : null}
          {menor ? avisoMenor : null}
          <Link href={fin === 'confirmar' ? '/entrar' : '/'} className="btn btn-primary w-full">
            {fin === 'confirmar' ? pick(lang, { es: 'Ir a entrar', en: 'Go to sign in' }) : pick(lang, { es: 'Continuar', en: 'Continue' })}
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <section className="card anim-fade-up space-y-4 p-4 sm:p-6">
        <h1 className="text-xl font-black tracking-tight">{pick(lang, { es: 'Crear cuenta', en: 'Create account' })}</h1>
        {!configured ? (
          <>
            <AvisoNoConfigurado />
            <Link href="/" className="btn btn-primary w-full">
              {pick(lang, { es: 'Seguir como invitado', en: 'Continue as guest' })}
            </Link>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-3" noValidate>
            <CampoTexto label={pick(lang, { es: 'Nombre completo', en: 'Full name' })} value={nombre} onChange={setNombre} autoComplete="name" />
            <CampoCorreo label={pick(lang, { es: 'Correo electrónico', en: 'Email' })} value={email} onChange={setEmail} />
            <CampoContrasena
              label={pick(lang, { es: 'Contraseña', en: 'Password' })}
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

            <fieldset>
              <legend className="mb-1 text-xs font-bold">{pick(lang, { es: 'Idioma', en: 'Language' })}</legend>
              <div role="radiogroup" className="grid grid-cols-2 gap-1.5">
                {(['es', 'en'] as Lang[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={idioma === id}
                    onClick={() => elegirIdioma(id)}
                    className={`h-10 rounded-xl border px-2 text-sm font-bold transition-colors ${
                      idioma === id ? 'border-transparent bg-accent text-accent-ink' : 'border-line bg-card text-muted hover:text-ink'
                    }`}
                  >
                    {id === 'es' ? 'Español' : 'English'}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-1 text-xs font-bold">{pick(lang, { es: '¿Eres mayor de edad?', en: 'Are you of legal age?' })}</legend>
              <div role="radiogroup" className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'si', label: pick(lang, { es: 'Sí', en: 'Yes' }) },
                    { id: 'no', label: pick(lang, { es: 'No', en: 'No' }) }
                  ] as Array<{ id: Edad; label: string }>
                ).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={edad === o.id}
                    onClick={() => setEdad(o.id)}
                    className={`h-10 rounded-xl border px-2 text-sm font-bold transition-colors ${
                      edad === o.id ? 'border-transparent bg-accent text-accent-ink' : 'border-line bg-card text-muted hover:text-ink'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </fieldset>
            {menor ? avisoMenor : null}

            <label className="flex items-start gap-2 text-xs">
              <input type="checkbox" className="mt-0.5 h-4 w-4" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} required />
              <span>
                {pick(lang, { es: 'Acepto los ', en: 'I accept the ' })}
                <Link href="/terminos" target="_blank" className="font-bold underline">
                  {pick(lang, { es: 'Términos y Condiciones', en: 'Terms and Conditions' })}
                </Link>
                {pick(lang, { es: ' y el ', en: ' and the ' })}
                <Link href="/privacidad" target="_blank" className="font-bold underline">
                  {pick(lang, { es: 'Aviso de Privacidad', en: 'Privacy Notice' })}
                </Link>
                .
              </span>
            </label>

            {error ? <AvisoError>{error}</AvisoError> : null}
            <button type="submit" className="btn btn-primary w-full" disabled={busy}>
              {busy ? pick(lang, { es: 'Creando…', en: 'Creating…' }) : pick(lang, { es: 'Crear cuenta', en: 'Create account' })}
            </button>
            <div className="flex flex-col gap-1.5 text-center text-sm">
              <Link href="/entrar" className="font-bold" style={{ color: 'var(--accent)' }}>
                {pick(lang, { es: '¿Ya tienes cuenta? Entrar', en: 'Already have an account? Sign in' })}
              </Link>
              <Link href="/" className="text-muted hover:text-ink">
                {pick(lang, { es: 'Seguir como invitado', en: 'Continue as guest' })}
              </Link>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
