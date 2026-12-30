'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookMarked, FlaskConical, GraduationCap, Home, PenTool, ScanLine, Settings, Swords, Video } from 'lucide-react';
import { useApp } from '@/lib/appContext';
import ApiKeyModal from '@/components/ApiKeyModal';
import SettingsDrawer from '@/components/SettingsDrawer';
import Avatar from '@/components/Avatar';
import { useAuth } from '@/lib/authContext';
import ProfileGate from '@/components/ProfileGate';
import AuthGate from '@/components/AuthGate';
import StreakAndXPBar from '@/components/StreakAndXPBar';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { toast, notify, t, lang } = useApp();
  const { configured, loading, user, perfil } = useAuth();
  const [keysOpen, setKeysOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      notify(t('install.done'));
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [notify, t]);

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
    setSettingsOpen(false);
  };

  const navLink = (href: string, label: string, Icon: typeof Home, active: boolean) => (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-sm font-bold transition-colors ${
        active ? 'bg-card-2 text-accent' : 'text-muted hover:text-ink'
      }`}
    >
      <Icon size={17} aria-hidden="true" />
      <span className="hidden md:inline">{label}</span>
    </Link>
  );

  return (
    <>
      <header className="safe-top sticky top-0 z-40 border-b border-line bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 sm:px-4">
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={t('brand.home')}>
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }}
            >
              <GraduationCap size={20} aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span className="block text-base font-black tracking-tight">Anschool</span>
              <span className="hidden text-[0.65rem] font-bold uppercase tracking-widest text-muted sm:block">
                by A.N.A.H.I.
              </span>
            </span>
          </Link>

          <nav className="flex items-center gap-1" aria-label={t('nav.main')}>
            {navLink('/', t('nav.home'), Home, pathname === '/')}
            {navLink('/scanner', t('nav.scanner'), ScanLine, pathname.startsWith('/scanner'))}
            {navLink('/cuaderno', t('nav.notebooks'), BookMarked, pathname.startsWith('/cuaderno'))}
            {navLink('/pizarra', t('nav.board'), PenTool, pathname.startsWith('/pizarra'))}
            {navLink('/llamada', t('nav.call'), Video, pathname.startsWith('/llamada'))}
            {navLink('/desafios', t('nav.challenges'), Swords, pathname.startsWith('/desafios'))}
            {navLink('/laboratorio', t('nav.lab'), FlaskConical, pathname.startsWith('/laboratorio'))}
          </nav>

          <div className="order-last w-full min-w-0 sm:order-none sm:w-auto sm:flex-1">
            <StreakAndXPBar />
          </div>

          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            {!loading && !user ? (
              <>
                <Link href="/entrar" className="btn btn-primary !min-h-10 !px-3 text-sm">
                  {lang === 'en' ? 'Sign in' : 'Iniciar sesión'}
                </Link>
                <Link href="/registro" className="btn btn-ghost !min-h-10 !px-3 text-sm">
                  {lang === 'en' ? 'Create account' : 'Crear cuenta'}
                </Link>
              </>
            ) : null}
            {user ? (
              <Link href="/perfil" className="flex items-center gap-1.5 rounded-full border border-line px-1.5 py-1 text-sm font-bold" aria-label={lang === 'en' ? 'My profile' : 'Mi perfil'}>
                {perfil?.avatar ? <Avatar value={perfil.avatar} size={28} /> : null}
                <span className="hidden max-w-[7rem] truncate sm:inline">{perfil?.nombre || user.email}</span>
              </Link>
            ) : null}
            <button
              type="button"
              className="btn btn-ghost !min-h-10 !w-10 !px-0"
              onClick={() => setSettingsOpen(true)}
              aria-label={t('settings.open')}
              aria-haspopup="dialog"
              title={t('settings.title')}
            >
              <Settings size={19} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {!configured && process.env.NODE_ENV !== 'production' ? (
        <p className="bg-amber-500/20 px-3 py-2 text-center text-xs font-bold text-amber-200">
          Supabase no está configurado: revisa .env.local, reinicia npm run dev y abre /api/diagnostico
        </p>
      ) : null}

      <main className="mx-auto w-full max-w-6xl px-3 py-4 sm:px-4">{children}</main>

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenKeys={() => setKeysOpen(true)}
        canInstall={installEvent !== null}
        onInstall={install}
      />
      <ApiKeyModal open={keysOpen} onClose={() => setKeysOpen(false)} />
      <AuthGate />
      <ProfileGate />

      {toast && (
        <div
          role="status"
          className="anim-slide-down fixed bottom-4 left-1/2 z-[90] max-w-[92vw] -translate-x-1/2 rounded-2xl border border-line bg-card px-4 py-2.5 text-sm font-bold shadow-xl"
        >
          {toast}
        </div>
      )}
    </>
  );
}
