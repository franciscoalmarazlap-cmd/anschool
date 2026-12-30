import type {
  ChatMessage,
  EducationLevel,
  Lang,
  TutorResponse,
  Visual3DConfig
} from '@/types/anschool';
import type {
  HistoryItem,
  ProviderAttempt,
  ProviderKeyName,
  ProviderStatus,
  TestKeyResult,
  TutorApiResult,
  TutorRequestBody
} from '@/types/api';
import { enqueueSync, getSyncQueue, removeSyncItem, type SyncItem } from '@/lib/db';
import { offlineTutor } from '@/lib/offlineTutor';
import { safeRegexTest } from '@/lib/textUtils';
import { isProviderKeyName } from '@/lib/aiCatalog';
import { getAiPrefer } from '@/lib/aiPrefs';
import { isSealed, openSecret, sealSecret } from '@/lib/keyVault';

export const MAX_IMAGE_SIDE = 1024;
export const IMAGE_QUALITY = 0.8;
const KEYS_STORAGE = 'anschool-api-keys';

export type StoredKeys = Partial<Record<ProviderKeyName, string>>;

function readRawKeys(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(KEYS_STORAGE);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, string> = {};
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) if (typeof v === 'string' && v) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

let keyCache: StoredKeys | null = null;
let keyLoad: Promise<StoredKeys> | null = null;

async function persistKeys(clean: StoredKeys): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const sealed: Record<string, string> = {};
    for (const name of Object.keys(clean) as ProviderKeyName[]) {
      sealed[name] = await sealSecret(clean[name] ?? '');
    }
    window.localStorage.setItem(KEYS_STORAGE, JSON.stringify(sealed));
  } catch {
    return;
  }
}

export function getStoredKeys(): StoredKeys {
  if (keyCache) return { ...keyCache };
  const out: StoredKeys = {};
  for (const [k, v] of Object.entries(readRawKeys())) {
    if (isProviderKeyName(k) && !isSealed(v) && v.trim()) out[k] = v.trim();
  }
  return out;
}

export function ensureKeysLoaded(): Promise<StoredKeys> {
  if (typeof window === 'undefined') return Promise.resolve({});
  if (!keyLoad) {
    keyLoad = (async () => {
      const out: StoredKeys = {};
      let migrate = false;
      for (const [k, v] of Object.entries(readRawKeys())) {
        if (!isProviderKeyName(k)) continue;
        const plain = (await openSecret(v)).trim();
        if (!plain) continue;
        out[k] = plain;
        if (!isSealed(v)) migrate = true;
      }
      keyCache = out;
      if (migrate) await persistKeys(out);
      return { ...out };
    })();
  }
  return keyLoad;
}

export async function saveStoredKeys(keys: StoredKeys): Promise<void> {
  const clean: StoredKeys = {};
  (Object.keys(keys) as ProviderKeyName[]).forEach((name) => {
    const value = (keys[name] ?? '').trim();
    if (value) clean[name] = value;
  });
  keyCache = clean;
  keyLoad = Promise.resolve({ ...clean });
  await persistKeys(clean);
}

if (typeof window !== 'undefined') void ensureKeysLoaded();

export const AI_NOTICE_EVENT = 'anschool:ai-notice';
let lastNoticeAt = 0;

export function notifyOwnKeyFailure(text: string): void {
  if (typeof window === 'undefined' || !text) return;
  const now = Date.now();
  if (now - lastNoticeAt < 60_000) return;
  lastNoticeAt = now;
  window.dispatchEvent(new CustomEvent(AI_NOTICE_EVENT, { detail: text }));
}

export { getAiPrefer };

export async function fetchFreeModels(): Promise<Partial<Record<ProviderKeyName, string[]>>> {
  try {
    const res = await fetch('/api/ai', { cache: 'no-store' });
    if (!res.ok) return {};
    const data = (await res.json()) as { freeModels?: Partial<Record<ProviderKeyName, string[]>> };
    return data.freeModels ?? {};
  } catch {
    return {};
  }
}

function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen'));
    };
    img.src = url;
  });
}

export async function compressImage(
  file: Blob,
  maxSide: number = MAX_IMAGE_SIDE,
  quality: number = IMAGE_QUALITY
): Promise<string> {
  let source: CanvasImageSource;
  let width: number;
  let height: number;
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      source = bitmap;
      width = bitmap.width;
      height = bitmap.height;
    } catch {
      const img = await loadImageElement(file);
      source = img;
      width = img.naturalWidth;
      height = img.naturalHeight;
    }
  } else {
    const img = await loadImageElement(file);
    source = img;
    width = img.naturalWidth;
    height = img.naturalHeight;
  }
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(source, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', quality);
}

export function evaluateMicro(
  lastMicro: { respuesta_esperada_patron: string } | null | undefined,
  text: string
): 'correct' | 'incorrect' | null {
  if (!lastMicro || !text.trim()) return null;
  return safeRegexTest(lastMicro.respuesta_esperada_patron, text.trim().replace(/\$/g, ''))
    ? 'correct'
    : 'incorrect';
}

export function toHistory(messages: ChatMessage[]): HistoryItem[] {
  return messages
    .filter((m) => m.role !== 'system' && m.content.trim().length > 0)
    .map((m) => ({
      role: m.role === 'tutor' ? ('tutor' as const) : ('user' as const),
      content: m.content
    }));
}

let aiLanguage: Lang = 'es';

export function setAiLanguage(lang: Lang): void {
  aiLanguage = lang === 'en' ? 'en' : 'es';
}

export function getAiLanguage(): Lang {
  return aiLanguage;
}

let memoryContext = '';

export function setMemoryContext(text: string): void {
  memoryContext = text;
}

export interface AskTutorInput {
  mode?: 'chat' | 'pizarra' | 'llamada';
  exerciseContext?: string | null;
  nivel: EducationLevel;
  userText: string;
  imageDataUrl?: string | null;
  history: ChatMessage[];
  hintLevel: 1 | 2 | 3;
  intentos: number;
  sessionId: string;
  presetId?: string | null;
  microResult?: 'correct' | 'incorrect' | null;
  lastMicro?: { enunciado: string; respuesta_esperada_patron: string } | null;
  currentVisual?: Visual3DConfig | null;
  simulateFailNext?: boolean;
}

export interface AskTutorOutput {
  response: TutorResponse;
  attempts: ProviderAttempt[];
  queued: boolean;
  source: 'online' | 'offline';
  aviso?: string;
}

function isOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
}

async function postTutor(body: TutorRequestBody, timeoutMs: number): Promise<TutorApiResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as TutorApiResult;
  } finally {
    clearTimeout(timer);
  }
}

export async function askTutor(input: AskTutorInput): Promise<AskTutorOutput> {
  const baseBody: TutorRequestBody = {
    action: 'tutor',
    mode: input.mode ?? 'chat',
    exerciseContext: input.exerciseContext ?? null,
    memoryContext: memoryContext || null,
    lang: aiLanguage,
    nivel: input.nivel,
    userText: input.userText,
    imageDataUrl: input.imageDataUrl ?? null,
    history: toHistory(input.history).slice(-10),
    hintLevel: input.hintLevel,
    intentos: input.intentos,
    microResult: input.microResult ?? null,
    lastMicro: input.lastMicro ?? null,
    currentVisual: input.currentVisual ?? null
  };

  const runOffline = async (attempts: ProviderAttempt[]): Promise<AskTutorOutput> => {
    const response = offlineTutor({
      nivel: input.nivel,
      userText: input.userText,
      hasImage: Boolean(input.imageDataUrl),
      hintLevel: input.hintLevel,
      presetId: input.presetId,
      microResult: input.microResult ?? null
    });
    await enqueueSync({
      type: 'tutor_request',
      payload: baseBody,
      sessionId: input.sessionId
    });
    return { response, attempts, queued: true, source: 'offline' };
  };

  if (!isOnline()) {
    return runOffline([]);
  }

  try {
    await ensureKeysLoaded();
    const result = await postTutor(
      {
        ...baseBody,
        userKeys: getStoredKeys(),
        prefer: getAiPrefer(),
        simulateFailNext: input.simulateFailNext ?? false
      },
      35000
    );
    if (result.aviso_llave_propia) notifyOwnKeyFailure(result.aviso_llave_propia);
    if (result.ok && result.response) {
      return {
        response: result.response,
        attempts: result.attempts,
        queued: false,
        source: 'online',
        aviso: result.aviso_llave_propia
      };
    }
    return runOffline(result.attempts ?? []);
  } catch {
    return runOffline([]);
  }
}

export interface SyncedResult {
  item: SyncItem;
  result: TutorApiResult;
}

export async function flushSyncQueue(): Promise<SyncedResult[]> {
  if (!isOnline()) return [];
  await ensureKeysLoaded();
  const queue = await getSyncQueue();
  const synced: SyncedResult[] = [];
  for (const item of queue) {
    if (item.id === undefined) continue;
    if (item.type === 'progress_event') {
      await removeSyncItem(item.id);
      continue;
    }
    try {
      const payload = item.payload as TutorRequestBody;
      const result = await postTutor({ ...payload, userKeys: getStoredKeys() }, 35000);
      if (result.ok && result.response) {
        await removeSyncItem(item.id);
        synced.push({ item, result });
      }
    } catch {
      break;
    }
  }
  return synced;
}

export async function fetchProviderStatus(): Promise<ProviderStatus[]> {
  try {
    const res = await fetch('/api/tutor', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = (await res.json()) as { providers?: ProviderStatus[] };
    return data.providers ?? [];
  } catch {
    return [];
  }
}

export async function testProviderKey(name: ProviderKeyName, key: string, model?: string): Promise<TestKeyResult> {
  try {
    const res = await fetch('/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'test', testProvider: name, userKeys: { [name]: key }, ...(model ? { testModel: model } : {}) })
    });
    return (await res.json()) as TestKeyResult;
  } catch {
    return { ok: false, ms: 0, reason: 'sin conexión con el servidor' };
  }
}
