import type { AiPrefer, ProviderKeyName } from '@/types/api';
import { isProviderKeyName, isValidModelId } from '@/lib/aiCatalog';

export const PREFS_STORAGE = 'anschool-ai-prefs';

export interface AiPrefs {
  modo: 'gratis' | 'propia';
  proveedor: ProviderKeyName | null;
  modelo: string;
}

export const DEFAULT_PREFS: AiPrefs = { modo: 'gratis', proveedor: null, modelo: '' };

export function sanitizePrefs(raw: unknown): AiPrefs {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PREFS };
  const r = raw as Record<string, unknown>;
  const proveedor = isProviderKeyName(r.proveedor) ? r.proveedor : null;
  const modeloRaw = typeof r.modelo === 'string' ? r.modelo.trim() : '';
  const modelo = isValidModelId(modeloRaw) ? modeloRaw : '';
  const modo = r.modo === 'propia' && proveedor ? 'propia' : 'gratis';
  return { modo, proveedor, modelo };
}

export function toPrefer(prefs: AiPrefs): AiPrefer {
  if (prefs.modo !== 'propia' || !prefs.proveedor) return { modo: 'gratis' };
  return {
    modo: 'propia',
    proveedor: prefs.proveedor,
    ...(prefs.modelo ? { modelo: prefs.modelo } : {})
  };
}

export function getAiPrefs(): AiPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE);
    return raw ? sanitizePrefs(JSON.parse(raw)) : { ...DEFAULT_PREFS };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveAiPrefs(prefs: AiPrefs): AiPrefs {
  const clean = sanitizePrefs(prefs);
  if (typeof window === 'undefined') return clean;
  try {
    window.localStorage.setItem(PREFS_STORAGE, JSON.stringify(clean));
  } catch {
    return clean;
  }
  return clean;
}

export function getAiPrefer(): AiPrefer {
  return toPrefer(getAiPrefs());
}

export async function pullRemotePrefs(): Promise<AiPrefs | null> {
  try {
    const { apiFetch } = await import('@/lib/api');
    const res = await apiFetch<{ config: unknown }>('/api/ia/config');
    if (!res.ok || !res.data || !res.data.config) return null;
    return sanitizePrefs(res.data.config);
  } catch {
    return null;
  }
}

export async function pushRemotePrefs(prefs: AiPrefs): Promise<boolean> {
  try {
    const { apiFetch } = await import('@/lib/api');
    const clean = sanitizePrefs(prefs);
    const res = await apiFetch('/api/ia/config', {
      method: 'PUT',
      body: {
        modo: clean.modo,
        ...(clean.proveedor ? { proveedor: clean.proveedor } : {}),
        ...(clean.modelo ? { modelo: clean.modelo } : {})
      }
    });
    return res.ok;
  } catch {
    return false;
  }
}
