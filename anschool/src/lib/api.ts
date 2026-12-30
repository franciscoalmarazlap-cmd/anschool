import { getAccessToken } from '@/lib/supabase/session';
import { supabaseAnonKey, supabaseUrl } from '@/lib/supabase/config';

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string;
}

export async function apiFetch<T = Record<string, unknown>>(
  path: string,
  init: { method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'; body?: unknown; signal?: AbortSignal } = {}
): Promise<ApiResult<T>> {
  const token = await getAccessToken();
  try {
    const res = await fetch(path, {
      method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init.signal,
      cache: 'no-store'
    });
    let data: (T & { ok?: boolean; error?: string }) | null = null;
    try {
      data = (await res.json()) as T & { ok?: boolean; error?: string };
    } catch {
      data = null;
    }
    const failed = !res.ok || (data !== null && data.ok === false);
    return { ok: !failed, status: res.status, data, error: failed ? data?.error ?? `HTTP ${res.status}` : '' };
  } catch {
    return { ok: false, status: 0, data: null, error: 'Sin conexión' };
  }
}

export async function restFetch<T>(
  path: string,
  init: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown; prefer?: string } = {}
): Promise<ApiResult<T>> {
  const token = await getAccessToken();
  const base = supabaseUrl();
  if (!base || !token) return { ok: false, status: 401, data: null, error: 'Sin sesión' };
  try {
    const res = await fetch(`${base}/rest/v1/${path}`, {
      method: init.method ?? 'GET',
      headers: {
        apikey: supabaseAnonKey(),
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(init.prefer ? { Prefer: init.prefer } : {})
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body)
    });
    const text = await res.text();
    const data = text ? (JSON.parse(text) as T) : null;
    return { ok: res.ok, status: res.status, data, error: res.ok ? '' : `HTTP ${res.status}` };
  } catch {
    return { ok: false, status: 0, data: null, error: 'Sin conexión' };
  }
}
