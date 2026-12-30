import type { ProviderKeyName } from '@/types/api';

export const AI_CATALOG_VERIFIED_AT = '2026-12-23';

export interface PaidModel {
  id: string;
  label: string;
}

export interface AiProviderEntry {
  id: string;
  key: ProviderKeyName | null;
  label: string;
  keyUrl: string;
  keyHint: string;
}

export const FREE_MODEL_DEFAULTS: Record<ProviderKeyName, string[]> = {
  'google-ai-studio': ['gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'],
  groq: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'],
  'nvidia-nim': ['meta/llama-3.3-70b-instruct', 'openai/gpt-oss-120b', 'google/gemma-4-31b-it'],
  openrouter: ['google/gemma-4-26b-a4b-it:free', 'nvidia/nemotron-3-ultra-550b-a55b:free', 'openrouter/free']
};

export const PAID_MODELS_VERIFIED_2026_12_23: Record<ProviderKeyName, PaidModel[]> = {
  'google-ai-studio': [{ id: 'gemini-4-argon', label: 'Gemini 4 Argon' }],
  groq: [
    { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile' },
    { id: 'minimaxai/minimax-m2.7', label: 'MiniMax M2.7 (preview)' }
  ],
  openrouter: [
    { id: 'anthropic/claude-sonnet-5.6', label: 'Claude Sonnet 5.6' },
    { id: 'anthropic/claude-opus-5.6', label: 'Claude Opus 5.6' },
    { id: 'openai/gpt-6.3-astra', label: 'GPT-6.3 Astra' },
    { id: 'google/gemini-4-neon', label: 'Gemini 4 Neon' },
    { id: 'deepseek/deepseek-v4.1-flash-1214', label: 'DeepSeek V4.1 Flash' },
    { id: 'qwen/qwen4-35b-a3b', label: 'Qwen4 35B A3B' }
  ],
  'nvidia-nim': [
    { id: 'nvidia/nemotron-3-ultra-550b-a55b', label: 'Nemotron 3 Ultra 550B' },
    { id: 'deepseek-ai/deepseek-v4-pro', label: 'DeepSeek V4 Pro' },
    { id: 'moonshotai/kimi-k3', label: 'Kimi K3' },
    { id: 'z-ai/glm-5.3', label: 'GLM 5.3' }
  ]
};

export const AI_PROVIDER_ENTRIES: AiProviderEntry[] = [
  {
    id: 'google-ai-studio',
    key: 'google-ai-studio',
    label: 'Google Gemini',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyHint: 'aistudio.google.com/apikey'
  },
  { id: 'groq', key: 'groq', label: 'Groq', keyUrl: 'https://console.groq.com/keys', keyHint: 'console.groq.com/keys' },
  { id: 'openrouter', key: 'openrouter', label: 'OpenRouter', keyUrl: 'https://openrouter.ai/keys', keyHint: 'openrouter.ai/keys' },
  {
    id: 'nvidia-nim',
    key: 'nvidia-nim',
    label: 'NVIDIA NIM',
    keyUrl: 'https://build.nvidia.com/settings/api-keys',
    keyHint: 'build.nvidia.com'
  }
];

export const AI_PROVIDERS_SOON: Array<{ id: string; label: string }> = [
  { id: 'anthropic', label: 'Anthropic' },
  { id: 'openai', label: 'OpenAI' }
];

export const PROVIDER_KEY_NAMES: ProviderKeyName[] = ['google-ai-studio', 'groq', 'nvidia-nim', 'openrouter'];

export function isProviderKeyName(value: unknown): value is ProviderKeyName {
  return typeof value === 'string' && (PROVIDER_KEY_NAMES as string[]).includes(value);
}

const MODEL_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:\/@+-]{0,119}$/;

export function isValidModelId(value: unknown): value is string {
  return typeof value === 'string' && MODEL_ID_PATTERN.test(value);
}

export function paidModelsFor(provider: ProviderKeyName): PaidModel[] {
  return PAID_MODELS_VERIFIED_2026_12_23[provider] ?? [];
}

export function modelKind(provider: ProviderKeyName, model: string, freeList?: string[]): 'free' | 'paid' | 'custom' {
  if ((freeList ?? FREE_MODEL_DEFAULTS[provider]).includes(model)) return 'free';
  if (paidModelsFor(provider).some((m) => m.id === model)) return 'paid';
  return 'custom';
}
