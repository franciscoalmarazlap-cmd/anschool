'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { Download, Globe, KeyRound, Palette, UserRound, X } from 'lucide-react';
import type { Lang, ThemeMode } from '@/types/anschool';
import { useApp } from '@/lib/appContext';
import { useAuth } from '@/lib/authContext';
import type { TKey } from '@/lib/i18n';
import Avatar from '@/components/Avatar';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenKeys: () => void;
  canInstall: boolean;
  onInstall: () => void;
}

const THEMES: ThemeMode[] = ['pro-tech', 'pastel-study', 'libreta-clasica'];
const LANG_OPTIONS: Array<{ id: Lang; label: string }> = [
  { id: 'es', label: 'Español' },
  { id: 'en', label: 'English' }
];

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="card-flat p-3.5">
      <h3 className="mb-2.5 flex items-center gap-2 text-sm font-extrabold">
        <span style={{ color: 'var(--accent)' }} aria-hidden="true">
          {icon}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className="settings-switch"
        onClick={() => onChange(!checked)}
      />
    </div>
  );
}

export default function SettingsDrawer({ open, onClose, onOpenKeys, canInstall, onInstall }: SettingsDrawerProps) {
  const { t, lang, setLang, theme, setTheme, a11y, setA11y, profile } = useApp();
  const { configured, user, perfil, signOut } = useAuth();
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="settings-backdrop fixed inset-0 z-[85] flex items-end justify-center bg-black/60 sm:items-stretch sm:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t('settings.title')}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="settings-panel flex max-h-[92dvh] w-full flex-col rounded-t-[1.25rem] border border-line bg-card sm:max-h-none sm:w-[26rem] sm:rounded-none sm:rounded-l-[1.25rem]">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          {profile?.avatar ? <Avatar value={profile.avatar} size={32} /> : <span className="text-xl">⚙️</span>}
          <h2 className="text-lg font-extrabold">{t('settings.title')}</h2>
          <button
            ref={closeRef}
            type="button"
            className="btn btn-ghost ml-auto !min-h-9 !w-9 !px-0"
            onClick={onClose}
            aria-label={t('settings.close')}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 safe-bottom">
          <Section icon={<Palette size={16} />} title={t('settings.appearance')}>
            <div role="radiogroup" aria-label={t('settings.theme')} className="mb-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {THEMES.map((id) => {
                const active = theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTheme(id)}
                    className={`h-10 rounded-xl border px-2 text-xs font-bold transition-colors ${
                      active ? 'border-transparent bg-accent text-accent-ink' : 'border-line bg-card text-muted hover:text-ink'
                    }`}
                  >
                    {t(`theme.${id}` as TKey)}
                  </button>
                );
              })}
            </div>
            <Switch label={t('settings.reduceMotion')} checked={a11y.reduceMotion} onChange={(v) => setA11y({ reduceMotion: v })} />
            <Switch label={t('settings.largeText')} checked={a11y.largeText} onChange={(v) => setA11y({ largeText: v })} />
            <Switch label={t('settings.highContrast')} checked={a11y.highContrast} onChange={(v) => setA11y({ highContrast: v })} />
          </Section>

          <Section icon={<KeyRound size={16} />} title={t('settings.ai')}>
            <p className="mb-2.5 text-xs text-muted">{t('settings.aiDesc')}</p>
            <button
              type="button"
              className="btn btn-ghost w-full"
              onClick={() => {
                onClose();
                onOpenKeys();
              }}
            >
              {t('settings.aiOpen')}
            </button>
          </Section>

          <Section icon={<Globe size={16} />} title={t('settings.language')}>
            <div role="radiogroup" aria-label={t('settings.language')} className="grid grid-cols-2 gap-1.5">
              {LANG_OPTIONS.map(({ id, label }) => {
                const active = lang === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setLang(id)}
                    className={`h-10 rounded-xl border px-2 text-sm font-bold transition-colors ${
                      active ? 'border-transparent bg-accent text-accent-ink' : 'border-line bg-card text-muted hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </Section>

          <Section icon={<Download size={16} />} title={t('settings.install')}>
            <p className="mb-2.5 text-xs text-muted">{canInstall ? t('settings.installDesc') : t('settings.installNA')}</p>
            {canInstall && (
              <button type="button" className="btn btn-primary w-full" onClick={onInstall}>
                {t('settings.installBtn')}
              </button>
            )}
          </Section>

          <Section icon={<UserRound size={16} />} title={t('settings.profile')}>
            <p className="mb-2.5 text-xs text-muted">{t('settings.profileDesc')}</p>
            <Link href="/perfil" className="btn btn-ghost w-full" onClick={onClose}>
              {t('settings.profileOpen')}
            </Link>
            {configured ? (
              <div className="mt-3 space-y-2 border-t border-line pt-3">
                <p className="truncate text-xs text-muted">
                  {user
                    ? perfil?.nombre || user.email
                    : lang === 'en'
                      ? 'Guest'
                      : 'Invitado'}
                  {user && perfil?.nombre ? ` · ${user.email}` : ''}
                </p>
                {user ? (
                  <button
                    type="button"
                    className="btn btn-ghost w-full !min-h-9"
                    onClick={async () => {
                      await signOut();
                      onClose();
                    }}
                  >
                    {lang === 'en' ? 'Sign out' : 'Cerrar sesión'}
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    <Link href="/entrar" className="btn btn-primary !min-h-9" onClick={onClose}>
                      {lang === 'en' ? 'Sign in' : 'Entrar'}
                    </Link>
                    <Link href="/registro" className="btn btn-ghost !min-h-9" onClick={onClose}>
                      {lang === 'en' ? 'Sign up' : 'Registrarme'}
                    </Link>
                  </div>
                )}
              </div>
            ) : null}
          </Section>
        </div>
      </div>
    </div>
  );
}
