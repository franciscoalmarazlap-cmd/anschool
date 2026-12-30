export const SEALED_PREFIX = 'enc1.';

const DB_NAME = 'anschool-vault';
const STORE = 'keys';
const MASTER_ID = 'master';

export interface VaultStore {
  get(id: string): Promise<unknown | undefined>;
  put(id: string, value: unknown): Promise<void>;
}

export interface VaultDeps {
  subtle: SubtleCrypto;
  getRandomValues: (array: Uint8Array) => Uint8Array;
  store: VaultStore;
}

export interface Vault {
  seal(plain: string): Promise<string>;
  open(stored: string): Promise<string>;
}

export function isSealed(value: unknown): boolean {
  return typeof value === 'string' && value.startsWith(SEALED_PREFIX);
}

export function bytesToB64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function b64ToBytes(text: string): Uint8Array {
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function createVault(deps: VaultDeps): Vault {
  let keyPromise: Promise<CryptoKey> | null = null;

  const masterKey = (): Promise<CryptoKey> => {
    if (!keyPromise) {
      keyPromise = (async () => {
        const existing = await deps.store.get(MASTER_ID);
        if (existing) return existing as CryptoKey;
        const fresh = await deps.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        await deps.store.put(MASTER_ID, fresh);
        return fresh;
      })();
      keyPromise.catch(() => {
        keyPromise = null;
      });
    }
    return keyPromise;
  };

  return {
    async seal(plain: string): Promise<string> {
      if (!plain || isSealed(plain)) return plain;
      const key = await masterKey();
      const iv = deps.getRandomValues(new Uint8Array(12));
      const data = new TextEncoder().encode(plain);
      const cipher = new Uint8Array(await deps.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, data));
      return `${SEALED_PREFIX}${bytesToB64(iv)}.${bytesToB64(cipher)}`;
    },
    async open(stored: string): Promise<string> {
      if (!isSealed(stored)) return stored;
      const parts = stored.slice(SEALED_PREFIX.length).split('.');
      if (parts.length !== 2) return '';
      try {
        const key = await masterKey();
        const plain = await deps.subtle.decrypt(
          { name: 'AES-GCM', iv: b64ToBytes(parts[0]) as BufferSource },
          key,
          b64ToBytes(parts[1]) as BufferSource
        );
        return new TextDecoder().decode(plain);
      } catch {
        return '';
      }
    }
  };
}

function idbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbStore(): VaultStore {
  return {
    async get(id) {
      const db = await openDb();
      try {
        return await idbRequest(db.transaction(STORE, 'readonly').objectStore(STORE).get(id));
      } finally {
        db.close();
      }
    },
    async put(id, value) {
      const db = await openDb();
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(value, id);
        await new Promise<void>((resolve, reject) => {
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
      } finally {
        db.close();
      }
    }
  };
}

export function vaultAvailable(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof indexedDB !== 'undefined' &&
      typeof crypto !== 'undefined' &&
      typeof crypto.subtle !== 'undefined' &&
      typeof crypto.getRandomValues === 'function'
    );
  } catch {
    return false;
  }
}

let browserVault: Vault | null = null;

function getBrowserVault(): Vault | null {
  if (!vaultAvailable()) return null;
  if (!browserVault) {
    browserVault = createVault({
      subtle: crypto.subtle,
      getRandomValues: (a) => crypto.getRandomValues(a as never) as unknown as Uint8Array,
      store: idbStore()
    });
  }
  return browserVault;
}

export async function sealSecret(plain: string): Promise<string> {
  const vault = getBrowserVault();
  if (!vault) return plain;
  try {
    return await vault.seal(plain);
  } catch {
    return plain;
  }
}

export async function openSecret(stored: string): Promise<string> {
  if (!isSealed(stored)) return stored;
  const vault = getBrowserVault();
  if (!vault) return '';
  return vault.open(stored);
}
