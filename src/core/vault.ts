/**
 * Encrypted on-device storage.
 *
 * A random 256-bit data key encrypts everything (AES-GCM). That key is stored only in
 * wrapped form: once under a key derived from the passphrase (PBKDF2), and optionally
 * once under a key the phone's fingerprint/face unlock releases (WebAuthn PRF).
 * Without one of the two, the stored bytes cannot be read - by us or anyone else.
 */
import { emptyData, type Data } from './types';

type Bytes = Uint8Array<ArrayBuffer>;
interface Box { iv: Bytes; ct: Bytes }
interface Meta { v: 1; salt: Bytes; iter: number; wrapped: Box; bio?: { cred: Bytes; salt: Bytes; wrapped: Box } }
export interface StoredFile { bytes: Bytes; type: string }

export const MIN_PASS = 8;
const ITER = 600_000;
const rnd = (n: number): Bytes => crypto.getRandomValues(new Uint8Array(n));

/* ---------- tiny key/value store over IndexedDB, memory if it is unavailable ---------- */
let mem: Map<string, unknown> | null = null;
let dbp: Promise<IDBDatabase> | null = null;
const open = () => dbp ??= new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('vitalis', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open();
  return new Promise((ok, no) => {
    const tx = db.transaction('kv', mode); const r = f(tx.objectStore('kv'));
    tx.oncomplete = () => ok(r ? r.result : undefined); tx.onerror = tx.onabort = () => no(tx.error);
  });
}
const get = async <T>(k: string) => (mem ? mem.get(k) : await run('readonly', s => s.get(k))) as T | undefined;
const put = async (all: Record<string, unknown>) => {
  if (mem) { for (const k in all) mem.set(k, all[k]); return; }
  await run('readwrite', s => { for (const k in all) s.put(all[k], k); });
};
const del = async (k: string) => { if (mem) mem.delete(k); else await run('readwrite', s => s.delete(k) as IDBRequest); };
const keys = async () => mem ? [...mem.keys()] : (await run('readonly', s => s.getAllKeys()) ?? []).map(String);

/** Returns false when this browser cannot keep data after the page closes. */
export async function initStore() {
  try { await open(); } catch { mem = new Map(); return false; }
  navigator.storage?.persist?.().catch(() => {});
  return true;
}

/* ---------- one open page at a time: each page saves everything it holds, so a second one would undo the first ---------- */
let letGo: (() => void) | null = null;
/** False when another tab or window has the records open. The browser frees the claim by itself when a page closes. */
// shortcut: a browser without Web Locks (before 2022) is let through unguarded; compare a saved version number if those matter.
export const claim = () => new Promise<boolean>(ok => {
  if (!navigator.locks) return ok(true);
  navigator.locks.request('vitalis', { ifAvailable: true }, l => { ok(!!l); return l ? new Promise<void>(done => { letGo = done; }) : undefined; }).catch(() => ok(true));
});
export const release = () => { letGo?.(); letGo = null; };

/* ---------- crypto ---------- */
const aes = (raw: Bytes) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
const seal = async (k: CryptoKey, b: Bytes): Promise<Box> => {
  const iv = rnd(12);
  return { iv, ct: new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, b)) };
};
const unseal = async (k: CryptoKey, b: Box): Promise<Bytes> =>
  new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.iv }, k, b.ct));
const enc = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)) as Bytes;
const dec = (b: Bytes) => JSON.parse(new TextDecoder().decode(b));

async function passKey(pass: string, salt: Bytes, iterations: number) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/** An unlocked vault. Dropping the object drops the only usable copy of the key. */
export class Vault {
  private queue: Promise<unknown> = Promise.resolve();
  /** Set only for a passing vault: everything stays in this page's memory. */
  private memo: { data: Data; files: Map<string, StoredFile> } | null = null;
  private constructor(private raw: Bytes, private key: CryptoKey) {}
  /** A vault that ends with the page: the demo on a device that already holds someone's own records, which it never touches. */
  static async passing(data: Data) { const raw = rnd(32), v = new Vault(raw, await aes(raw)); v.memo = { data, files: new Map() }; return v; }
  get temporary() { return !!this.memo; }

  static exists = async () => !!(await get<Meta>('meta'));
  static hasBiometric = async () => !!(await get<Meta>('meta'))?.bio;

  static async create(pass: string, data: Data = emptyData()) {
    const raw = rnd(32), salt = rnd(16);
    const wrapped = await seal(await passKey(pass, salt, ITER), raw);
    const v = new Vault(raw, await aes(raw));
    await put({ meta: { v: 1, salt, iter: ITER, wrapped } satisfies Meta, data: await seal(v.key, enc(data)) });
    return v;
  }
  /** Rejects when the passphrase is wrong. */
  static async unlock(pass: string) {
    const m = (await get<Meta>('meta'))!;
    const raw = await unseal(await passKey(pass, m.salt, m.iter), m.wrapped);
    return new Vault(raw, await aes(raw));
  }
  /** The records stay as they are; only the lock on their key is replaced. Rejects when the present passphrase is wrong. */
  static async changePass(now: string, next: string) {
    const m = (await get<Meta>('meta'))!, raw = await unseal(await passKey(now, m.salt, m.iter), m.wrapped), salt = rnd(16);
    await put({ meta: { ...m, salt, iter: ITER, wrapped: await seal(await passKey(next, salt, ITER), raw) } });
  }
  async load(): Promise<Data> { if (this.memo) return this.memo.data; return dec(await unseal(this.key, (await get<Box>('data'))!)); }
  /** Writes happen strictly in order, so an older state can never land last. */
  save(data: Data) {
    if (this.memo) { this.memo.data = data; return Promise.resolve(); }
    const job = this.queue.then(async () => put({ data: await seal(this.key, enc(data)) }));
    this.queue = job.catch(() => {});
    return job;
  }
  settled() { return this.queue; }

  async putFile(id: string, f: StoredFile) {
    if (this.memo) { this.memo.files.set(id, f); return; }
    await put({ [`file:${id}`]: { type: f.type, box: await seal(this.key, f.bytes) } });
  }
  async getFile(id: string): Promise<StoredFile | null> {
    if (this.memo) return this.memo.files.get(id) ?? null;
    const f = await get<{ type: string; box: Box }>(`file:${id}`);
    return f ? { type: f.type, bytes: await unseal(this.key, f.box) } : null;
  }
  async deleteFile(id: string) { if (this.memo) this.memo.files.delete(id); else await del(`file:${id}`); }

  /* ----- fingerprint / face unlock ----- */
  static async biometricAvailable() {
    try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); }
    catch { return false; }
  }
  /** Returns false when the device has a sensor but cannot release a key with it. */
  async enableBiometric() {
    if (this.memo) return false;
    const salt = rnd(32);
    const c = await navigator.credentials.create({ publicKey: {
      challenge: rnd(32), rp: { name: 'Vitalis' },
      user: { id: rnd(16), name: 'Vitalis', displayName: 'Vitalis' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      extensions: { prf: {} } as AuthenticationExtensionsClientInputs,
    } }) as PublicKeyCredential | null;
    if (!c) return false;
    const cred = new Uint8Array(c.rawId);
    const secret = await prf(cred, salt);
    if (!secret) return false;
    const m = (await get<Meta>('meta'))!;
    await put({ meta: { ...m, bio: { cred, salt, wrapped: await seal(await aes(secret), this.raw) } } });
    return true;
  }
  static async disableBiometric() { const { bio: _, ...m } = (await get<Meta>('meta'))!; await put({ meta: m }); }
  static async unlockBiometric() {
    const b = (await get<Meta>('meta'))?.bio;
    const secret = b && await prf(b.cred, b.salt);
    if (!b || !secret) throw new Error('biometric');
    const raw = await unseal(await aes(secret), b.wrapped);
    return new Vault(raw, await aes(raw));
  }

  /* ----- backup: the same encrypted bytes, in a file ----- */
  static async exportBackup() {
    const { bio: _, ...meta } = (await get<Meta>('meta'))!;
    const files: Record<string, unknown> = {};
    for (const k of await keys()) if (k.startsWith('file:')) files[k] = await get(k);
    return JSON.stringify({ format: 'vitalis-backup', meta, data: await get('data'), files }, (_k, x) =>
      x instanceof Uint8Array ? { $b: b64(x) } : x);
  }
  /** Checks the passphrase against the backup before anything on the device is replaced. */
  static async importBackup(text: string, pass: string) {
    const b = JSON.parse(text, (_k, x) => (x && typeof x === 'object' && typeof x.$b === 'string' ? unb64(x.$b) : x));
    if (b?.format !== 'vitalis-backup' || b.meta?.v !== 1) throw new Error('format');
    const raw = await unseal(await passKey(pass, b.meta.salt, b.meta.iter), b.meta.wrapped);
    const v = new Vault(raw, await aes(raw));
    dec(await unseal(v.key, b.data));
    await Vault.erase();
    const files = Object.fromEntries(Object.entries(b.files ?? {}).filter(([k]) => k.startsWith('file:')));
    await put({ meta: b.meta, data: b.data, ...files });
    return v;
  }
  static async erase() { for (const k of await keys()) await del(k); }
}

/* ----- one person's records for a relative's phone ----- */
const SIGNS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // nothing that sounds or looks like something else
/** Twelve signs, about 59 bits, behind the same slow key derivation as the passphrase. */
export const newCode = () => {
  let s = '';
  while (s.length < 12) { const n = rnd(1)[0]; if (n < 248) s += SIGNS[n % 31]; }
  return s.replace(/(.{4})(?=.)/g, '$1-');
};
const plain = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');
export async function sealParcel(x: unknown, code: string) {
  const salt = rnd(16), { iv, ct } = await seal(await passKey(plain(code), salt, ITER), enc(x));
  return JSON.stringify({ format: 'vitalis-share', v: 1, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
}
/** Rejects when the code is wrong or the file was changed on the way. */
export async function openParcel(text: string, code: string): Promise<unknown> {
  const b = JSON.parse(text);
  if (b?.format !== 'vitalis-share' || b.v !== 1) throw new Error('format');
  return dec(await unseal(await passKey(plain(code), unb64(b.salt), ITER), { iv: unb64(b.iv), ct: unb64(b.ct) }));
}

async function prf(cred: Bytes, salt: Bytes): Promise<Bytes | null> {
  const a = await navigator.credentials.get({ publicKey: {
    challenge: rnd(32), userVerification: 'required', allowCredentials: [{ type: 'public-key', id: cred }],
    extensions: { prf: { eval: { first: salt } } } as AuthenticationExtensionsClientInputs,
  } }) as PublicKeyCredential | null;
  const out = (a?.getClientExtensionResults() as { prf?: { results?: { first?: ArrayBuffer } } } | undefined)?.prf?.results?.first;
  return out ? new Uint8Array(out) : null;
}
function b64(b: Uint8Array) {
  let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
const unb64 = (s: string): Bytes => Uint8Array.from(atob(s), c => c.charCodeAt(0));
