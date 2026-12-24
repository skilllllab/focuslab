/* Cifratura sul dispositivo. Al server non arrivano mai né la password né la chiave.
   password + email --PBKDF2--> radice --HKDF--> `accesso` (fa da password per Supabase) e `apri` (resta qui)
   I dati sono chiusi con una chiave a caso; quella chiave sta online solo chiusa con `apri`.
   Così cambiare password non obbliga a rifare tutto. AES-256-GCM, chiave diversa per nomi e contenuti. */
export const GIRI = 600000;
const B = (s: string) => new TextEncoder().encode(s), T = (b: ArrayBuffer) => new TextDecoder().decode(b), S = () => crypto.subtle;
export const b64 = (b: ArrayBuffer | Uint8Array) => { const u = new Uint8Array(b as any); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export const da64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const url64 = (u: Uint8Array) => b64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), daUrl = (s: string) => da64(s.replace(/-/g, '+').replace(/_/g, '/'));
const hkdf = async (seme: Uint8Array, uso: string) => new Uint8Array(await S().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: B('focuslab') as any, info: B(uso) as any }, await S().importKey('raw', seme as any, 'HKDF', false, ['deriveBits']), 256));
const aes = (k: Uint8Array) => S().importKey('raw', k as any, 'AES-GCM', false, ['encrypt', 'decrypt']);

/** da email e password: quello che va al server per entrare, e quello che apre i dati e non va da nessuna parte */
export async function deriva(email: string, pw: string): Promise<{ accesso: string; apri: Uint8Array }> {
  const base = await S().importKey('raw', B(pw.normalize('NFKC')) as any, 'PBKDF2', false, ['deriveBits']);
  const radice = new Uint8Array(await S().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: B('focuslab:' + email.trim().toLowerCase()) as any, iterations: GIRI }, base, 256));
  return { accesso: 'Fl1!' + url64(await hkdf(radice, 'accesso')), apri: await hkdf(radice, 'apri') };
}
export interface Busta { v: 1; n: string; x: string }
export async function chiudi(k: CryptoKey, testo: string, legato: string): Promise<Busta> {
  const n = crypto.getRandomValues(new Uint8Array(12)); return { v: 1, n: b64(n), x: b64(await S().encrypt({ name: 'AES-GCM', iv: n, additionalData: B(legato) as any }, k, B(testo) as any)) };
}
export const apri = async (k: CryptoKey, b: Busta, legato: string) => T(await S().decrypt({ name: 'AES-GCM', iv: da64(b.n), additionalData: B(legato) as any }, k, da64(b.x)));

/** la chiave a caso dei dati, chiusa con quella che viene dalla password */
export const nuovaChiave = () => crypto.getRandomValues(new Uint8Array(32));
export const avvolgi = async (dati: Uint8Array, conCosa: Uint8Array) => chiudi(await aes(conCosa), b64(dati), 'chiave');
export const svolgi = async (b: Busta, conCosa: Uint8Array) => { try { return da64(await apri(await aes(conCosa), b, 'chiave')); } catch (e) { return null; } };
/** riconosce la chiave senza rivelarla: serve a capire se un altro dispositivo ne ha fatta una nuova */
export const sigla = async (dati: Uint8Array) => [...(await hkdf(dati, 'sigla')).subarray(0, 6)].reduce((a, b) => a * 256 + b, 0);

export interface Cassa { sigla: number; nome: (s: string) => Promise<string>; leggiNome: (s: string) => Promise<string | null>; chiudi: (s: string, legato: string) => Promise<Busta>; apri: (b: Busta, legato: string) => Promise<string> }
export async function cassa(dati: Uint8Array): Promise<Cassa> {
  const kd = await aes(await hkdf(dati, 'dati')), kn = await aes(await hkdf(dati, 'nomi')), hm = await S().importKey('raw', await hkdf(dati, 'indice') as any, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const di = new Map<string, string>(), da = new Map<string, string | null>();
  return {
    sigla: await sigla(dati),
    // lo stesso nome dà sempre lo stesso codice, così la riga si aggiorna invece di moltiplicarsi
    async nome(s) { let c = di.get(s); if (!c) { const n = new Uint8Array(await S().sign('HMAC', hm, B(s) as any)).slice(0, 12), t = B(s.padEnd(32)), x = new Uint8Array(await S().encrypt({ name: 'AES-GCM', iv: n }, kn, t as any)), u = new Uint8Array(12 + x.length); u.set(n); u.set(x, 12); c = url64(u); di.set(s, c); da.set(c, s); } return c; },
    async leggiNome(c) { if (!da.has(c)) { let s: string | null = null; try { const u = daUrl(c); s = T(await S().decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, kn, u.slice(12))).trimEnd(); } catch (e) { } da.set(c, s); } return da.get(c)!; },
    chiudi: (s, l) => chiudi(kd, s, l), apri: (b, l) => apri(kd, b, l),
  };
}
