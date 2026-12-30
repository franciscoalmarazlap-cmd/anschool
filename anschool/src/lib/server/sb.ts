import { NextResponse } from 'next/server';
import { authHeader, supabaseAnonKey, supabaseUrl } from '@/lib/supabase/config';
import type { Perfil } from '@/types/cuenta';

export class SbError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export interface SbOptions {
  token?: string;
  service?: boolean;
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  prefer?: string;
}

export function serviceKey(): string {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? '').trim();
}

export function serverConfigured(): boolean {
  return supabaseUrl().length > 0 && supabaseAnonKey().length > 0 && serviceKey().length > 0;
}

export async function sbRest<T = unknown>(path: string, opts: SbOptions = {}): Promise<T> {
  const base = supabaseUrl();
  if (!base) throw new SbError('Supabase no está configurado', 503);
  const key = opts.service ? serviceKey() : supabaseAnonKey();
  if (!key) throw new SbError('Falta la llave de Supabase en el servidor', 503);
  const headers: Record<string, string> = {
    apikey: key,
    ...authHeader(key, opts.service ? undefined : opts.token),
    'Content-Type': 'application/json'
  };
  if (opts.prefer) headers.Prefer = opts.prefer;
  const res = await fetch(`${base}/rest/v1/${path}`, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    cache: 'no-store'
  });
  const text = await res.text();
  if (!res.ok) {
    let message = text.slice(0, 200) || `HTTP ${res.status}`;
    try {
      const parsed = JSON.parse(text) as { message?: string };
      if (parsed.message) message = parsed.message;
    } catch {
      message = text.slice(0, 200);
    }
    throw new SbError(message, res.status);
  }
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

export async function sbUserFromToken(token: string): Promise<{ id: string; email: string } | null> {
  const base = supabaseUrl();
  if (!base || !token) return null;
  try {
    const res = await fetch(`${base}/auth/v1/user`, {
      headers: { apikey: supabaseAnonKey(), Authorization: `Bearer ${token}` },
      cache: 'no-store'
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { id?: string; email?: string };
    return data.id ? { id: data.id, email: data.email ?? '' } : null;
  } catch {
    return null;
  }
}

export async function sbDeleteAuthUser(id: string): Promise<void> {
  const base = supabaseUrl();
  const res = await fetch(`${base}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { apikey: serviceKey(), ...authHeader(serviceKey()) },
    cache: 'no-store'
  });
  if (!res.ok) throw new SbError(`No se pudo eliminar (${res.status})`, res.status);
}

export interface AuthCtx {
  id: string;
  email: string;
  token: string;
  perfil: Perfil;
}

export function bearer(request: Request): string {
  const header = request.headers.get('authorization') ?? '';
  return header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
}

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export function jsonOk<T extends Record<string, unknown>>(data: T): NextResponse {
  return NextResponse.json({ ok: true, ...data });
}

export async function requireUser(request: Request): Promise<AuthCtx | NextResponse> {
  if (!serverConfigured()) return jsonError('Supabase no está configurado en el servidor', 503);
  const token = bearer(request);
  if (!token) return jsonError('Inicia sesión para continuar', 401);
  const user = await sbUserFromToken(token);
  if (!user) return jsonError('Sesión inválida o vencida', 401);
  try {
    const rows = await sbRest<Perfil[]>(`perfiles?id=eq.${encodeURIComponent(user.id)}&select=*`, { service: true });
    if (!rows[0]) return jsonError('Perfil no encontrado', 404);
    return { id: user.id, email: user.email, token, perfil: rows[0] };
  } catch (err) {
    const status = err instanceof SbError ? err.status : 500;
    return jsonError('No se pudo leer el perfil', status >= 400 ? status : 500);
  }
}

export async function requireAdmin(request: Request): Promise<AuthCtx | NextResponse> {
  const auth = await requireUser(request);
  if (auth instanceof NextResponse) return auth;
  if (auth.perfil.rol !== 'admin') return jsonError('Solo para administradores', 403);
  return auth;
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for') ?? '';
  return forwarded.split(',')[0].trim() || request.headers.get('x-real-ip') || 'local';
}

export function errorResponse(err: unknown): NextResponse {
  if (err instanceof SbError) return jsonError(err.message, err.status >= 400 && err.status < 600 ? err.status : 500);
  return jsonError('Error interno', 500);
}
