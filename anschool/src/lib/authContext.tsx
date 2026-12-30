'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useApp } from '@/lib/appContext';
import { restFetch } from '@/lib/api';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  clearSession,
  getAccessToken,
  loadSession,
  requestRecovery,
  signIn as sbSignIn,
  signOut as sbSignOut,
  signUp as sbSignUp,
  type AuthResult,
  type SignUpInput
} from '@/lib/supabase/session';
import type { Perfil, SessionUser } from '@/types/cuenta';

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  user: SessionUser | null;
  perfil: Perfil | null;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  recover: (email: string) => Promise<AuthResult>;
  refreshPerfil: () => Promise<void>;
  updatePerfil: (patch: Partial<Pick<Perfil, 'nombre' | 'idioma' | 'avatar' | 'genero' | 'nivel'>>) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchPerfil(userId: string): Promise<Perfil | null> {
  const r = await restFetch<Perfil[]>(`perfiles?id=eq.${encodeURIComponent(userId)}&select=*`);
  return r.ok && r.data && r.data[0] ? r.data[0] : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { setLang } = useApp();
  const configured = isSupabaseConfigured();
  const [loading, setLoading] = useState(configured);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const beat = useRef<ReturnType<typeof setInterval> | null>(null);

  const applyPerfil = useCallback(
    (p: Perfil | null) => {
      setPerfil(p);
      if (p && (p.idioma === 'es' || p.idioma === 'en')) setLang(p.idioma);
    },
    [setLang]
  );

  const bootstrap = useCallback(async () => {
    if (!configured) {
      setLoading(false);
      return;
    }
    const token = await getAccessToken();
    const session = loadSession();
    if (!token || !session) {
      setUser(null);
      setPerfil(null);
      setLoading(false);
      return;
    }
    setUser(session.user);
    applyPerfil(await fetchPerfil(session.user.id));
    setLoading(false);
  }, [applyPerfil, configured]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (!user) return undefined;
    const ping = () => {
      if (document.visibilityState === 'hidden') return;
      void restFetch('presencia', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=minimal',
        body: { user_id: user.id, visto_en: new Date().toISOString() }
      });
    };
    ping();
    beat.current = setInterval(ping, 60000);
    return () => {
      if (beat.current) clearInterval(beat.current);
    };
  }, [user]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const r = await sbSignIn(email, password);
      if (r.ok && r.session) {
        setUser(r.session.user);
        applyPerfil(await fetchPerfil(r.session.user.id));
      }
      return r;
    },
    [applyPerfil]
  );

  const signUp = useCallback(
    async (input: SignUpInput) => {
      const r = await sbSignUp(input);
      if (r.ok && r.session) {
        setUser(r.session.user);
        applyPerfil(await fetchPerfil(r.session.user.id));
      }
      return r;
    },
    [applyPerfil]
  );

  const signOut = useCallback(async () => {
    await sbSignOut();
    clearSession();
    setUser(null);
    setPerfil(null);
  }, []);

  const recover = useCallback((email: string) => requestRecovery(email, `${window.location.origin}/recuperar`), []);

  const refreshPerfil = useCallback(async () => {
    if (!user) return;
    applyPerfil(await fetchPerfil(user.id));
  }, [applyPerfil, user]);

  const updatePerfil = useCallback(
    async (patch: Partial<Pick<Perfil, 'nombre' | 'idioma' | 'avatar' | 'genero' | 'nivel'>>) => {
      if (!user) return false;
      const r = await restFetch<Perfil[]>(`perfiles?id=eq.${encodeURIComponent(user.id)}`, {
        method: 'PATCH',
        prefer: 'return=representation',
        body: patch
      });
      if (r.ok && r.data && r.data[0]) {
        applyPerfil(r.data[0]);
        return true;
      }
      return false;
    },
    [applyPerfil, user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      configured,
      loading,
      user,
      perfil,
      isAdmin: perfil?.rol === 'admin',
      signIn,
      signUp,
      signOut,
      recover,
      refreshPerfil,
      updatePerfil
    }),
    [configured, loading, user, perfil, signIn, signUp, signOut, recover, refreshPerfil, updatePerfil]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
