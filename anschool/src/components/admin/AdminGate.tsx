'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/authContext';
import { useTr } from '@/components/admin/ui';

export default function AdminGate({ children }: { children: ReactNode }) {
  const tr = useTr();
  const { configured, loading, user, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center gap-2 text-sm font-bold text-muted">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" />
        {tr('Cargando…', 'Loading…')}
      </div>
    );
  }

  if (!configured || !user || !isAdmin) {
    return (
      <div className="card mx-auto max-w-md space-y-3 p-6 text-center">
        <ShieldCheck className="mx-auto text-muted" size={32} aria-hidden="true" />
        <h1 className="text-lg font-black">{tr('Área de administración', 'Administration area')}</h1>
        <p className="text-sm text-muted">
          {!configured
            ? tr('La cuenta en la nube no está configurada en este despliegue.', 'Cloud accounts are not configured in this deployment.')
            : !user
              ? tr('Inicia sesión con una cuenta de administrador para continuar.', 'Sign in with an administrator account to continue.')
              : tr('Tu cuenta no tiene permisos de administrador.', 'Your account does not have administrator permissions.')}
        </p>
        <Link href={user ? '/' : '/entrar'} className="btn btn-primary inline-flex">
          <ArrowLeft size={16} aria-hidden="true" />
          {user ? tr('Volver al inicio', 'Back home') : tr('Iniciar sesión', 'Sign in')}
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
