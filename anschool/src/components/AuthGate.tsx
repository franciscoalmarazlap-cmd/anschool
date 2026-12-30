'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/authContext';

export const GUEST_KEY = 'anschool-guest';
const PUBLICAS = ['/entrar', '/registro', '/recuperar', '/terminos', '/privacidad'];

export function marcarInvitado(): void {
  try {
    window.sessionStorage.setItem(GUEST_KEY, '1');
  } catch {
    return;
  }
}

export default function AuthGate() {
  const { loading, user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (loading || user) return;
    if (PUBLICAS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return;
    let invitado = false;
    try {
      invitado = window.sessionStorage.getItem(GUEST_KEY) === '1';
    } catch {
      invitado = false;
    }
    if (!invitado) router.replace('/entrar');
  }, [loading, user, pathname, router]);
  return null;
}
