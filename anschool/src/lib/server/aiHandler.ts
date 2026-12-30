import { getFreeModels, getProviderStatus, routeGenerate, routeTutor, testProviderKey } from '@/lib/providerRouter';
import { rateLimit } from '@/lib/server/rateLimit';
import { isProviderKeyName, isValidModelId } from '@/lib/aiCatalog';
import type { AiPrefer, ProviderKeyName, TutorRequestBody } from '@/types/api';

export const AI_RATE_MAX = 40;
export const AI_RATE_WINDOW_MS = 60_000;

const LEVELS = ['primaria', 'secundaria', 'preparatoria', 'universidad'];

export interface HandlerReply {
  status: number;
  json: unknown;
}

export function handleAiGet(): HandlerReply {
  return { status: 200, json: { providers: getProviderStatus(), freeModels: getFreeModels() } };
}

function cleanKeys(raw: unknown): Partial<Record<ProviderKeyName, string>> {
  const out: Partial<Record<ProviderKeyName, string>> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [name, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!isProviderKeyName(name) || typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (trimmed && trimmed.length <= 600) out[name] = trimmed;
  }
  return out;
}

function cleanPrefer(raw: unknown): AiPrefer | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  if (r.modo !== 'propia' || !isProviderKeyName(r.proveedor)) return { modo: 'gratis' };
  const modelo = typeof r.modelo === 'string' ? r.modelo.trim() : '';
  return {
    modo: 'propia',
    proveedor: r.proveedor,
    ...(modelo && isValidModelId(modelo) ? { modelo } : {})
  };
}

export async function handleAiPost(raw: unknown, ip: string): Promise<HandlerReply> {
  const lang = raw && typeof raw === 'object' && (raw as { lang?: unknown }).lang === 'en' ? 'en' : 'es';
  if (!rateLimit(`ai:${ip}`, AI_RATE_MAX, AI_RATE_WINDOW_MS)) {
    const msg =
      lang === 'en'
        ? 'Too many AI requests. Please wait a minute.'
        : 'Demasiadas solicitudes de IA. Espera un minuto.';
    return { status: 429, json: { ok: false, ms: 0, reason: msg, error: msg, attempts: [], configured: [] } };
  }
  if (!raw || typeof raw !== 'object') {
    return { status: 400, json: { ok: false, attempts: [], configured: [], error: 'JSON inválido' } };
  }
  const body = raw as TutorRequestBody;
  body.userKeys = cleanKeys(body.userKeys);
  body.prefer = cleanPrefer(body.prefer);

  if (body.action === 'test') {
    const name = body.testProvider;
    if (!name || !isProviderKeyName(name)) {
      return { status: 400, json: { ok: false, ms: 0, reason: 'proveedor inválido' } };
    }
    const model = typeof body.testModel === 'string' ? body.testModel.trim() : '';
    return { status: 200, json: await testProviderKey(name, body.userKeys[name], model || undefined) };
  }

  if (body.action === 'generate') {
    const req = body.generate;
    if (!req || typeof req.tema !== 'string') {
      return { status: 400, json: { ok: false, attempts: [], configured: [], error: 'solicitud inválida' } };
    }
    body.nivel = LEVELS.includes(req.nivel) ? req.nivel : 'secundaria';
    body.generate = { ...req, nivel: body.nivel, base: String(req.base ?? '').slice(0, 2500), tema: req.tema.slice(0, 120) };
    if (body.imageDataUrl && !body.imageDataUrl.startsWith('data:image/')) body.imageDataUrl = null;
    return { status: 200, json: await routeGenerate(body) };
  }

  if (!LEVELS.includes(body.nivel)) body.nivel = 'secundaria';
  if (![1, 2, 3].includes(body.hintLevel)) body.hintLevel = 1;
  body.userText = typeof body.userText === 'string' ? body.userText.slice(0, 4000) : '';
  body.history = Array.isArray(body.history) ? body.history : [];
  if (body.mode !== 'pizarra' && body.mode !== 'llamada') body.mode = 'chat';
  body.exerciseContext = typeof body.exerciseContext === 'string' ? body.exerciseContext.slice(0, 900) : null;
  body.memoryContext = typeof body.memoryContext === 'string' ? body.memoryContext.slice(0, 900) : null;
  if (body.imageDataUrl && !body.imageDataUrl.startsWith('data:image/')) body.imageDataUrl = null;
  return { status: 200, json: await routeTutor(body) };
}
