import { authHeader, supabaseAnonKey, supabaseUrl } from '@/lib/supabase/config';
import type { SessionUser, StoredSession } from '@/types/cuenta';

const SESSION_KEY = 'anschool-session';

export function loadSession(): StoredSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed.access_token || !parsed.refresh_token || !parsed.user?.id) return null;
    return {
      access_token: parsed.access_token,
      refresh_token: parsed.refresh_token,
      expires_at: typeof parsed.expires_at === 'number' ? parsed.expires_at : 0,
      user: { id: parsed.user.id, email: parsed.user.email ?? '' }
    };
  } catch {
    return null;
  }
}

export function saveSession(session: StoredSession): void {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    return;
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    return;
  }
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  session?: StoredSession;
  needsConfirmation?: boolean;
}

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  expires_at?: number;
  user?: { id?: string; email?: string };
  id?: string;
  email?: string;
  msg?: string;
  message?: string;
  error_description?: string;
  error?: string;
}

function readError(data: TokenResponse, fallback: string): string {
  return data.msg || data.error_description || data.message || data.error || fallback;
}

function toSession(data: TokenResponse): StoredSession | null {
  if (!data.access_token || !data.refresh_token || !data.user?.id) return null;
  const expires = data.expires_at ?? Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600);
  const user: SessionUser = { id: data.user.id, email: data.user.email ?? '' };
  return { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: expires, user };
}

async function authCall(path: string, init: { method?: string; body?: unknown; token?: string }): Promise<{ ok: boolean; status: number; data: TokenResponse }> {
  const base = supabaseUrl();
  if (!base) return { ok: false, status: 503, data: { msg: 'Supabase no está configurado' } };
  try {
    const res = await fetch(`${base}/auth/v1/${path}`, {
      method: init.method ?? 'POST',
      headers: {
        apikey: supabaseAnonKey(),
        ...authHeader(supabaseAnonKey(), init.token),
        'Content-Type': 'application/json'
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body)
    });
    const text = await res.text();
    let data: TokenResponse = {};
    try {
      data = text ? (JSON.parse(text) as TokenResponse) : {};
    } catch {
      data = {};
    }
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { msg: 'Sin conexión con el servidor de cuentas' } };
  }
}

export interface SignUpInput {
  email: string;
  password: string;
  nombre: string;
  idioma: 'es' | 'en';
  mayorDeEdad: boolean;
  aceptoTerminos: boolean;
}

export async function signUp(input: SignUpInput): Promise<AuthResult> {
  const r = await authCall('signup', {
    body: {
      email: input.email.trim().toLowerCase(),
      password: input.password,
      data: {
        nombre: input.nombre.trim(),
        idioma: input.idioma,
        mayor_de_edad: input.mayorDeEdad,
        acepto_terminos: input.aceptoTerminos
      }
    }
  });
  if (!r.ok) return { ok: false, error: readError(r.data, 'No se pudo crear la cuenta') };
  const session = toSession(r.data);
  if (session) {
    saveSession(session);
    return { ok: true, session };
  }
  return { ok: true, needsConfirmation: true };
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const r = await authCall('token?grant_type=password', { body: { email: email.trim().toLowerCase(), password } });
  if (!r.ok) return { ok: false, error: readError(r.data, 'Correo o contraseña incorrectos') };
  const session = toSession(r.data);
  if (!session) return { ok: false, error: 'Respuesta inesperada del servidor' };
  saveSession(session);
  return { ok: true, session };
}

export async function refreshSession(current: StoredSession): Promise<StoredSession | null> {
  const r = await authCall('token?grant_type=refresh_token', { body: { refresh_token: current.refresh_token } });
  if (!r.ok) {
    if (r.status === 400 || r.status === 401 || r.status === 403) clearSession();
    return null;
  }
  const session = toSession(r.data);
  if (!session) return null;
  saveSession(session);
  return session;
}

export async function signOut(): Promise<void> {
  const current = loadSession();
  clearSession();
  if (current) await authCall('logout', { token: current.access_token });
}

export async function requestRecovery(email: string, redirectTo: string): Promise<AuthResult> {
  const r = await authCall(`recover?redirect_to=${encodeURIComponent(redirectTo)}`, { body: { email: email.trim().toLowerCase() } });
  if (!r.ok) return { ok: false, error: readError(r.data, 'No se pudo enviar el correo') };
  return { ok: true };
}

export async function verifyRecoveryCode(email: string, code: string): Promise<AuthResult> {
  const r = await authCall('verify', { body: { type: 'recovery', email: email.trim().toLowerCase(), token: code.trim() } });
  if (!r.ok) return { ok: false, error: readError(r.data, 'Código inválido o vencido') };
  const session = toSession(r.data);
  if (!session) return { ok: false, error: 'Código inválido o vencido' };
  saveSession(session);
  return { ok: true, session };
}

export function sessionFromHash(hash: string): StoredSession | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const access = params.get('access_token');
  const refresh = params.get('refresh_token');
  if (!access || !refresh) return null;
  try {
    const payload = JSON.parse(atob(access.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { sub?: string; email?: string; exp?: number };
    if (!payload.sub) return null;
    const session: StoredSession = {
      access_token: access,
      refresh_token: refresh,
      expires_at: payload.exp ?? Math.floor(Date.now() / 1000) + 3600,
      user: { id: payload.sub, email: payload.email ?? '' }
    };
    saveSession(session);
    return session;
  } catch {
    return null;
  }
}

export async function updatePassword(token: string, password: string): Promise<AuthResult> {
  const r = await authCall('user', { method: 'PUT', token, body: { password } });
  if (!r.ok) return { ok: false, error: readError(r.data, 'No se pudo cambiar la contraseña') };
  return { ok: true };
}

export async function getAccessToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const current = loadSession();
  if (!current) return null;
  const now = Math.floor(Date.now() / 1000);
  if (current.expires_at - now > 60) return current.access_token;
  const renewed = await refreshSession(current);
  return renewed ? renewed.access_token : null;
}
