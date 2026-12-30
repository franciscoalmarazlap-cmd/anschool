'use client';

import { useId, useState, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { pick } from '@/lib/i18n';
import { useApp } from '@/lib/appContext';

interface CampoProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  required?: boolean;
  placeholder?: string;
  hint?: ReactNode;
}

function Ojito({ shown, onToggle, label }: { shown: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={shown}
      className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-ink"
    >
      {shown ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
    </button>
  );
}

export function CampoContrasena({ label, value, onChange, autoComplete, required = true, placeholder, hint }: CampoProps) {
  const { lang } = useApp();
  const id = useId();
  const [shown, setShown] = useState(false);
  const toggleLabel = shown
    ? pick(lang, { es: `Ocultar ${label.toLowerCase()}`, en: `Hide ${label.toLowerCase()}` })
    : pick(lang, { es: `Mostrar ${label.toLowerCase()}`, en: `Show ${label.toLowerCase()}` });
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-bold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className="input w-full pr-12"
          type={shown ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required={required}
          placeholder={placeholder}
          autoCapitalize="none"
          spellCheck={false}
        />
        <Ojito shown={shown} onToggle={() => setShown((s) => !s)} label={toggleLabel} />
      </div>
      {hint ? <p className="mt-1 text-[0.7rem] text-muted">{hint}</p> : null}
    </div>
  );
}

export function CampoCorreo({ label, value, onChange, autoComplete = 'email', required = true, placeholder }: CampoProps) {
  const { lang } = useApp();
  const id = useId();
  const [hidden, setHidden] = useState(false);
  const toggleLabel = hidden
    ? pick(lang, { es: 'Mostrar correo', en: 'Show email' })
    : pick(lang, { es: 'Ocultar correo', en: 'Hide email' });
  const masked = { WebkitTextSecurity: hidden ? 'disc' : 'none' } as unknown as React.CSSProperties;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-bold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className="input w-full pr-12"
          style={masked}
          type="text"
          inputMode="email"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required={required}
          placeholder={placeholder}
          autoCapitalize="none"
          spellCheck={false}
        />
        <Ojito shown={!hidden} onToggle={() => setHidden((h) => !h)} label={toggleLabel} />
      </div>
    </div>
  );
}

export function CampoTexto({ label, value, onChange, autoComplete, required = true, placeholder }: CampoProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-bold">
        {label}
      </label>
      <input
        id={id}
        className="input w-full"
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        required={required}
        placeholder={placeholder}
      />
    </div>
  );
}

export function AvisoError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl border border-line bg-card-2 px-3 py-2 text-xs font-semibold" style={{ color: 'var(--danger)' }}>
      {children}
    </p>
  );
}

export function AvisoInfo({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-xl border border-line bg-card-2 px-3 py-2 text-xs text-muted">
      {children}
    </p>
  );
}

export function AvisoNoConfigurado() {
  const { lang } = useApp();
  return (
    <div className="space-y-2">
      <AvisoInfo>
        {pick(lang, {
          es: 'Las cuentas aún no están disponibles en esta instalación. Puedes usar Anschool como invitado: todo se guarda en tu dispositivo.',
          en: 'Accounts are not available on this installation yet. You can use Anschool as a guest: everything is saved on your device.'
        })}
      </AvisoInfo>
    </div>
  );
}
