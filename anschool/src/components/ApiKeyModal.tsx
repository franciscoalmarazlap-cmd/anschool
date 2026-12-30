'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, X, XCircle } from 'lucide-react';
import type { ProviderKeyName, ProviderStatus } from '@/types/api';
import {
  AI_NOTICE_EVENT,
  ensureKeysLoaded,
  fetchFreeModels,
  fetchProviderStatus,
  getStoredKeys,
  saveStoredKeys,
  testProviderKey,
  type StoredKeys
} from '@/lib/aiAdapter';
import { useApp } from '@/lib/appContext';
import { useAuth } from '@/lib/authContext';
import { pick } from '@/lib/i18n';
import {
  AI_PROVIDERS_SOON,
  AI_PROVIDER_ENTRIES,
  FREE_MODEL_DEFAULTS,
  isProviderKeyName,
  isValidModelId,
  modelKind,
  paidModelsFor
} from '@/lib/aiCatalog';
import { getAiPrefs, pullRemotePrefs, pushRemotePrefs, saveAiPrefs, type AiPrefs } from '@/lib/aiPrefs';

export const OPEN_AI_SETTINGS_EVENT = 'anschool:open-ai-settings';

export const PROVIDER_LABEL: Record<ProviderKeyName | 'offline-fallback', string> = {
  'google-ai-studio': 'Gemini',
  groq: 'Groq',
  'nvidia-nim': 'NVIDIA NIM',
  openrouter: 'OpenRouter',
  'offline-fallback': 'Offline'
};

const PROVIDERS: Array<{ id: ProviderKeyName; title: string; hint: string; url: string }> = [
  {
    id: 'google-ai-studio',
    title: 'Google AI Studio (Gemini)',
    hint: 'aistudio.google.com/apikey',
    url: 'https://aistudio.google.com/apikey'
  },
  { id: 'groq', title: 'Groq', hint: 'console.groq.com/keys', url: 'https://console.groq.com/keys' },
  {
    id: 'nvidia-nim',
    title: 'NVIDIA NIM',
    hint: 'build.nvidia.com',
    url: 'https://build.nvidia.com/settings/api-keys'
  },
  { id: 'openrouter', title: 'OpenRouter', hint: 'openrouter.ai/keys', url: 'https://openrouter.ai/keys' }
];

type TestState = { status: 'idle' | 'testing' | 'ok' | 'fail'; text?: string };

interface ApiKeyModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ApiKeyModal({ open: openProp, onClose: onCloseProp }: ApiKeyModalProps) {
  const { notify, bumpKeys, t, lang } = useApp();
  const { configured, user } = useAuth();
  const [eventOpen, setEventOpen] = useState(false);
  const open = openProp || eventOpen;
  const onClose = useCallback(() => {
    setEventOpen(false);
    onCloseProp();
  }, [onCloseProp]);
  const [prefs, setPrefs] = useState<AiPrefs>({ modo: 'gratis', proveedor: null, modelo: '' });
  const [freeModels, setFreeModels] = useState<Partial<Record<ProviderKeyName, string[]>>>({});
  const [mainShow, setMainShow] = useState(false);
  const [mainTest, setMainTest] = useState<TestState>({ status: 'idle' });
  const [keys, setKeys] = useState<StoredKeys>({});
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [tests, setTests] = useState<Record<string, TestState>>({});
  const [status, setStatus] = useState<ProviderStatus[]>([]);

  const refreshStatus = useCallback(async () => {
    setStatus(await fetchProviderStatus());
  }, []);

  useEffect(() => {
    const onOpen = () => setEventOpen(true);
    const onNotice = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      if (typeof text === 'string' && text) notify(text);
    };
    window.addEventListener(OPEN_AI_SETTINGS_EVENT, onOpen);
    window.addEventListener(AI_NOTICE_EVENT, onNotice);
    return () => {
      window.removeEventListener(OPEN_AI_SETTINGS_EVENT, onOpen);
      window.removeEventListener(AI_NOTICE_EVENT, onNotice);
    };
  }, [notify]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setKeys(getStoredKeys());
    setTests({});
    setMainTest({ status: 'idle' });
    const local = getAiPrefs();
    setPrefs(local);
    void ensureKeysLoaded().then(() => {
      if (alive) setKeys(getStoredKeys());
    });
    void fetchFreeModels().then((m) => {
      if (alive) setFreeModels(m);
    });
    if (configured && user && local.modo === 'gratis' && !local.proveedor) {
      void pullRemotePrefs().then((remote) => {
        if (alive && remote) setPrefs(remote);
      });
    }
    void refreshStatus();
    return () => {
      alive = false;
    };
  }, [open, refreshStatus, configured, user]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const runTest = async (id: ProviderKeyName) => {
    setTests((t) => ({ ...t, [id]: { status: 'testing' } }));
    const result = await testProviderKey(id, keys[id] ?? '');
    setTests((t) => ({
      ...t,
      [id]: result.ok
        ? { status: 'ok', text: `Funciona · ${result.ms} ms` }
        : { status: 'fail', text: result.reason ?? 'Falló' }
    }));
    void refreshStatus();
  };

  const provider = prefs.proveedor;
  const providerKey = provider ? keys[provider] ?? '' : '';
  const freeList = provider ? freeModels[provider] ?? FREE_MODEL_DEFAULTS[provider] : [];
  const paidList = provider ? paidModelsFor(provider) : [];
  const kind = provider && prefs.modelo ? modelKind(provider, prefs.modelo, freeList) : null;
  const customInvalid = prefs.modelo.length > 0 && !isValidModelId(prefs.modelo);
  const missingKey = prefs.modo === 'propia' && (!provider || !providerKey.trim());

  const runMainTest = async () => {
    if (!provider) return;
    setMainTest({ status: 'testing' });
    const result = await testProviderKey(provider, providerKey, prefs.modelo || undefined);
    setMainTest(
      result.ok
        ? { status: 'ok', text: `${pick(lang, { es: 'Funciona', en: 'Works' })} · ${result.ms} ms${result.model ? ` · ${result.model}` : ''}` }
        : { status: 'fail', text: result.reason ?? pick(lang, { es: 'Falló', en: 'Failed' }) }
    );
  };

  const save = async () => {
    await saveStoredKeys(keys);
    const saved = saveAiPrefs(prefs);
    if (configured && user) void pushRemotePrefs(saved);
    bumpKeys();
    notify(
      missingKey
        ? pick(lang, { es: 'Guardado, pero falta tu llave: se usará el modo gratuito', en: 'Saved, but your key is missing: free mode will be used' })
        : 'Llaves guardadas en este navegador'
    );
    onClose();
  };

  const clearAll = () => {
    setKeys({});
    void saveStoredKeys({});
    bumpKeys();
    notify('Llaves del navegador eliminadas');
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Configurar llaves de API"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="card anim-fade-up max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-b-none p-4 sm:rounded-b-[1.25rem] sm:p-6">
        <div className="mb-1 flex items-center gap-2">
          <KeyRound size={20} aria-hidden="true" style={{ color: 'var(--accent)' }} />
          <h2 className="text-lg font-extrabold">{t('api.title')}</h2>
          <button type="button" className="btn btn-ghost ml-auto !min-h-9 !w-9 !px-0" onClick={onClose} aria-label="Cerrar">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p className="mb-4 text-sm text-muted">
          Las llaves se guardan solo en este navegador y viajan únicamente a tu propio servidor local. También se leen de{' '}
          <code className="font-mono">.env.local</code>. Los proveedores sin llave se omiten en la rotación.
        </p>

        <section className="card-flat mb-4 space-y-3 p-3" aria-label={t('settings.ai')}>
          <h3 className="text-sm font-extrabold">{pick(lang, { es: 'Mi Proveedor y API de IA', en: 'My AI Provider and API' })}</h3>
          <div className="space-y-2">
            <label className="flex items-start gap-2 text-sm">
              <input
                type="radio"
                name="ai-mode"
                checked={prefs.modo === 'gratis'}
                onChange={() => setPrefs((p) => ({ ...p, modo: 'gratis' }))}
              />
              <span>{pick(lang, { es: 'Usar el modo gratuito por defecto de Anschool', en: "Use Anschool's default free mode" })}</span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="radio"
                name="ai-mode"
                checked={prefs.modo === 'propia'}
                onChange={() => setPrefs((p) => ({ ...p, modo: 'propia', proveedor: p.proveedor ?? 'google-ai-studio' }))}
              />
              <span>{pick(lang, { es: 'Usar mi propia API', en: 'Use my own API' })}</span>
            </label>
          </div>
          {prefs.modo === 'propia' && (
            <div className="space-y-3">
              <label className="block text-xs font-bold">
                {pick(lang, { es: 'Proveedor', en: 'Provider' })}
                <select
                  className="input mt-1"
                  value={provider ?? ''}
                  onChange={(e) => {
                    const v = e.target.value;
                    setMainTest({ status: 'idle' });
                    setPrefs((p) => ({ ...p, proveedor: isProviderKeyName(v) ? v : p.proveedor, modelo: '' }));
                  }}
                >
                  {AI_PROVIDER_ENTRIES.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.label}
                    </option>
                  ))}
                  {AI_PROVIDERS_SOON.map((e) => (
                    <option key={e.id} value={e.id} disabled>
                      {e.label} · {pick(lang, { es: 'próximamente', en: 'coming soon' })}
                    </option>
                  ))}
                </select>
              </label>
              {provider && (
                <>
                  <div>
                    <div className="flex items-center gap-2">
                      <input
                        className="input font-mono text-sm"
                        type={mainShow ? 'text' : 'password'}
                        placeholder={pick(lang, { es: 'Pega tu API key', en: 'Paste your API key' })}
                        autoComplete="off"
                        spellCheck={false}
                        value={providerKey}
                        onChange={(e) => setKeys((k) => ({ ...k, [provider]: e.target.value }))}
                        aria-label={pick(lang, { es: 'API key de tu proveedor', en: 'Your provider API key' })}
                      />
                      <button
                        type="button"
                        className="btn btn-ghost !min-h-10 !w-10 shrink-0 !px-0"
                        onClick={() => setMainShow((v) => !v)}
                        aria-label={mainShow ? t('api.hide') : t('api.show')}
                      >
                        {mainShow ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost shrink-0"
                        onClick={runMainTest}
                        disabled={mainTest.status === 'testing' || !providerKey.trim()}
                      >
                        {mainTest.status === 'testing' ? (
                          <Loader2 size={16} aria-hidden="true" className="anim-spin" />
                        ) : (
                          pick(lang, { es: 'Probar conexión', en: 'Test connection' })
                        )}
                      </button>
                    </div>
                    {mainTest.status === 'ok' && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--accent)' }}>
                        <CheckCircle2 size={14} aria-hidden="true" /> {mainTest.text}
                      </p>
                    )}
                    {mainTest.status === 'fail' && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--danger)' }}>
                        <XCircle size={14} aria-hidden="true" /> {mainTest.text}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted">
                      {pick(lang, {
                        es: 'Tu llave se cifra en este navegador (ofuscación local) y nunca se guarda en nuestro servidor.',
                        en: 'Your key is encrypted in this browser (local obfuscation) and never stored on our server.'
                      })}
                    </p>
                  </div>
                  <label className="block text-xs font-bold">
                    {pick(lang, { es: 'Modelo', en: 'Model' })}
                    <select
                      className="input mt-1"
                      value={kind === 'custom' ? '' : prefs.modelo}
                      onChange={(e) => {
                        setMainTest({ status: 'idle' });
                        setPrefs((p) => ({ ...p, modelo: e.target.value }));
                      }}
                    >
                      <option value="">{pick(lang, { es: 'Automático (primer modelo gratuito)', en: 'Automatic (first free model)' })}</option>
                      <optgroup label={`🟢 ${pick(lang, { es: 'Modelos gratuitos', en: 'Free models' })}`}>
                        {freeList.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </optgroup>
                      {paidList.length > 0 && (
                        <optgroup label={`🟡 ${pick(lang, { es: 'Modelos de paga', en: 'Paid models' })}`}>
                          {paidList.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label} ({m.id})
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </label>
                  {kind === 'paid' && (
                    <p className="text-xs font-bold" style={{ color: 'var(--warn)' }}>
                      🟡{' '}
                      {pick(lang, {
                        es: 'Los modelos de paga consumen créditos de TU cuenta del proveedor.',
                        en: "Paid models consume credits from YOUR provider account."
                      })}
                    </p>
                  )}
                  <label className="block text-xs font-bold">
                    {pick(lang, { es: 'Otro modelo (ID exacto)', en: 'Other model (exact ID)' })}
                    <input
                      className="input mt-1 font-mono text-sm"
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="proveedor/modelo"
                      value={kind === 'custom' ? prefs.modelo : ''}
                      onChange={(e) => setPrefs((p) => ({ ...p, modelo: e.target.value.trim() }))}
                    />
                  </label>
                  {customInvalid && (
                    <p className="text-xs font-bold" style={{ color: 'var(--danger)' }}>
                      {pick(lang, { es: 'ID de modelo inválido', en: 'Invalid model ID' })}
                    </p>
                  )}
                  {kind === 'custom' && !customInvalid && (
                    <p className="text-xs font-bold" style={{ color: 'var(--warn)' }}>
                      {pick(lang, {
                        es: 'Un modelo personalizado puede consumir créditos de tu cuenta.',
                        en: 'A custom model may consume credits from your account.'
                      })}
                    </p>
                  )}
                </>
              )}
              {missingKey && (
                <p className="text-xs text-muted">
                  {pick(lang, { es: 'Sin llave se usará el modo gratuito.', en: 'Without a key the free mode is used.' })}
                </p>
              )}
            </div>
          )}
        </section>

        <p className="mb-2 text-xs font-bold text-muted">
          {pick(lang, { es: 'Llaves de la rotación (avanzado)', en: 'Rotation keys (advanced)' })}
        </p>
        <div className="space-y-3">
          {PROVIDERS.map((p) => {
            const st = status.find((s) => s.provider === p.id);
            const test = tests[p.id] ?? { status: 'idle' as const };
            const show = visible[p.id] ?? false;
            return (
              <div key={p.id} className="card-flat p-3">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold">{p.title}</span>
                  {st?.configuredEnv && <span className="chip !py-0.5">.env.local ✓</span>}
                  {st && st.cooldownSeconds > 0 && (
                    <span className="chip !py-0.5" style={{ color: 'var(--warn)' }}>
                      cooldown {st.cooldownSeconds}s
                    </span>
                  )}
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-auto text-xs font-bold underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    {p.hint}
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    className="input font-mono text-sm"
                    type={show ? 'text' : 'password'}
                    placeholder={t('api.paste')}
                    autoComplete="off"
                    spellCheck={false}
                    value={keys[p.id] ?? ''}
                    onChange={(e) => setKeys((k) => ({ ...k, [p.id]: e.target.value }))}
                    aria-label={`API key de ${p.title}`}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost !min-h-10 !w-10 shrink-0 !px-0"
                    onClick={() => setVisible((v) => ({ ...v, [p.id]: !show }))}
                    aria-label={show ? t('api.hide') : t('api.show')}
                  >
                    {show ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost shrink-0"
                    onClick={() => runTest(p.id)}
                    disabled={test.status === 'testing'}
                  >
                    {test.status === 'testing' ? (
                      <Loader2 size={16} aria-hidden="true" className="anim-spin" />
                    ) : (
                      t('api.test')
                    )}
                  </button>
                </div>
                {test.status === 'ok' && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--accent)' }}>
                    <CheckCircle2 size={14} aria-hidden="true" /> {test.text}
                  </p>
                )}
                {test.status === 'fail' && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--danger)' }}>
                    <XCircle size={14} aria-hidden="true" /> {test.text}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={clearAll}>
            {t('api.clear')}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => void save()} disabled={customInvalid}>
            {t('api.save')}
          </button>
        </div>
      </div>
    </div>
  );
}
