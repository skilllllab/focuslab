/* Accesso con email e password sul sito, con un progetto Supabase come archivio. Tutto parte già cifrato: vedi cifra.ts.
   Nell'artifact non serve: lì vale già l'account Claude.
   La chiave «publishable»/«anon» è fatta per stare nella pagina: a proteggere i dati sono le regole della tabella (RLS). */
import { avvolgi, svolgi, nuovaChiave, sigla, cassa, deriva, b64, da64, Cassa, Busta } from './cifra';
const PRONTA = { url: 'https://erpnphxtoqiyshbawrji.supabase.co', key: 'sb_publishable_uCblREO_hecH4opBuNmWEQ_dLKJiKYU' }; // compilati qui, spariscono i due campi dalla finestra di accesso
const K_DB = 'fl-db', K_CONTO = 'fl-conto';
export interface Conto { access: string; refresh: string; exp: number; email: string; id: string }
const leggiLs = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
export const base = (): { url: string; key: string } | null => PRONTA.url ? PRONTA : leggiLs(K_DB);
export const baseFissa = !!PRONTA.url;
export const conto = (): Conto | null => leggiLs(K_CONTO);
/** Controlla e ricorda il progetto. Una chiave segreta qui aprirebbe i dati a chiunque: la rifiuto. */
export function setBase(url: string, key: string): string {
  url = url.trim().replace(/\/+$/, ''); key = key.trim();
  if (!/^https:\/\/[^/]+$/.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url)) return 'L\'indirizzo deve essere tipo https://nome.supabase.co';
  let ruolo = ''; try { ruolo = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role; } catch (e) { }
  if (!key || key.startsWith('sb_secret_') || ruolo === 'service_role') return 'Serve la chiave «publishable» (o «anon»), non quella segreta';
  localStorage.setItem(K_DB, JSON.stringify({ url, key })); return '';
}
const ERR: [RegExp, string][] = [[/invalid.*(login|credentials)/i, 'Email o password sbagliata'], [/not confirmed/i, 'Prima conferma l\'indirizzo: apri il link che hai ricevuto per email'], [/already (registered|exists)/i, 'Hai già un account con questa email: premi «Entra»'],
  [/different from the old/i, 'La nuova password deve essere diversa da quella vecchia'], [/security purposes/i, 'Hai appena chiesto un link: aspetta un minuto e riprova'],
  [/password/i, 'Password troppo debole: usa almeno 8 caratteri'], [/signups? not allowed|signup.*disabled/i, 'Le nuove registrazioni sono chiuse'], [/rate limit/i, 'Troppi tentativi: riprova tra qualche minuto']];
const spiega = (m: string) => ERR.find(([r]) => r.test(m))?.[1] || m || 'Accesso non riuscito';
async function auth(via: string, corpo: any, gett?: string) {
  const b = base(); if (!b) throw new Error('Manca il collegamento al database');
  let r: Response; try { r = await fetch(b.url + '/auth/v1/' + via, { method: gett ? 'PUT' : 'POST', headers: { apikey: b.key, 'Content-Type': 'application/json', ...(gett && { Authorization: 'Bearer ' + gett }) }, body: JSON.stringify(corpo) }); } catch (e) { throw new Error('Non riesco a collegarmi: controlla la rete'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(spiega(j.msg || j.error_description || j.message || '')), { status: r.status }); return j;
}
const tieni = (j: any): Conto => { const c = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, email: j.user?.email || conto()?.email || '', id: j.user?.id || conto()?.id || '' }; localStorage.setItem(K_CONTO, JSON.stringify(c)); return c; };
/* ---- la chiave dei dati: sta in questo browser, e online solo chiusa con la password ---- */
const K_CH = 'fl-chiave';
const chiaveQui = (id: string): Uint8Array | null => { const c = leggiLs(K_CH); return c?.id === id ? da64(c.k) : null; };
let aperta: { id: string; k: string; c: Cassa } | null = null;
async function miaCassa(): Promise<Cassa> {
  const id = conto()?.id, c = leggiLs(K_CH); if (!id || c?.id !== id) throw scaduto();
  if (aperta?.id !== id || aperta.k !== c.k) aperta = { id, k: c.k, c: await cassa(da64(c.k)) }; return aperta.c;
}
/** senza chiave, o con una chiave cambiata altrove, serve la password: si rientra */
const scaduto = () => { localStorage.removeItem(K_CONTO); return new Error('scaduto'); };
interface Chiusa { pw: Busta; pw2?: Busta }
const leggiChiusa = async (): Promise<Chiusa | null> => (await (await tab('?select=dati&tipo=eq.k&chiave=in.("k")')).json())[0]?.dati || null;
const manda1 = (r: Riga) => tab('?on_conflict=utente,tipo,chiave', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([r]) }).then(() => { });
async function salvaChiusa(k: Uint8Array, dati: Chiusa) { await manda1({ tipo: 'k' as any, chiave: 'k', u: await sigla(k), dati }); }
const ricorda = (k: Uint8Array) => localStorage.setItem(K_CH, JSON.stringify({ id: conto()!.id, k: b64(k) }));
async function apriChiave(apri: Uint8Array) {
  const id = conto()!.id, on = await leggiChiusa();
  if (!on) { // primo accesso: nasce la chiave
    const k = chiaveQui(id) || nuovaChiave(); await salvaChiusa(k, { pw: await avvolgi(k, apri) }); ricorda(k); return; }
  const k = await svolgi(on.pw, apri) || (on.pw2 && await svolgi(on.pw2, apri)); if (k) { ricorda(k); return; }
  // password rifatta dal link dell'email: se questo dispositivo ha ancora la chiave, la richiudo con quella nuova
  const mia = chiaveQui(id); if (mia) { await salvaChiusa(mia, { pw: await avvolgi(mia, apri) }); return; }
  perPoco = apri; throw new Error('chiave');
}
let perPoco: Uint8Array | null = null;
/** la chiave è persa: quello che c'è online non si può più aprire. Si riparte da una nuova e lo si toglie */
export async function ricominciaChiave() { if (!perPoco) throw new Error('scaduto'); const k = nuovaChiave(); await svuota(); await salvaChiusa(k, { pw: await avvolgi(k, perPoco) }); ricorda(k); perPoco = null; }
/** `vecchio`: account nato prima della cifratura, che manda ancora la password com'è. Una volta sola, poi la cambia */
export async function entra(email: string, password: string, vecchio = false) {
  const d = await deriva(email, password), c = tieni(await auth('token?grant_type=password', { email: email.trim(), password: vecchio ? password : d.accesso }));
  try { if (vecchio) await auth('user', { password: d.accesso }, c.access); await apriChiave(d.apri); } catch (e: any) { if (e?.message !== 'chiave') localStorage.removeItem(K_CONTO); throw e; }
  return c;
}
/** la prova del consenso va tenuta (GDPR art. 7): versione dei testi e momento, accanto all'account */
const consenso = (v: string) => ({ condizioni: v, salute: v, quando: new Date().toISOString() });
export const segnaConsenso = async (v: string) => { await auth('user', { data: consenso(v) }, await gettone()); };
/** elimina i dati online e l'account. false: i dati sono spariti, ma nel database manca la funzione che toglie anche l'email */
export async function eliminaAccount(): Promise<boolean> {
  const b = base()!, g = await gettone(); await tab('?tipo=in.(c,k,focus,tracker)', { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
  const r = await fetch(b.url + '/rest/v1/rpc/elimina_account', { method: 'POST', headers: { apikey: b.key, Authorization: 'Bearer ' + g, 'Content-Type': 'application/json' }, body: '{}' }).catch(() => null);
  localStorage.removeItem(K_CH); return !!r?.ok;
}
/** null: account creato, ma prima di entrare va confermata l'email */
export const registra = async (email: string, password: string, vers: string) => { const d = await deriva(email, password), j = await auth('signup', { email: email.trim(), password: d.accesso, data: consenso(vers) }); if (!j.access_token) return null; const c = tieni(j); await apriChiave(d.apri); return c; };
/** manda per email il link per scegliere una password nuova. Non dice se l'indirizzo esiste */
export const dimenticata = (email: string) => auth('recover', { email: email.trim() });
/** cambio da dentro: prima controllo quella vecchia, così un telefono lasciato aperto non basta */
export async function cambiaPw(vecchia: string, nuova: string) {
  const c = conto(); if (!c) throw new Error('scaduto'); const v = await deriva(c.email, vecchia), n = await deriva(c.email, nuova);
  if (v.accesso === n.accesso) throw new Error('La nuova password deve essere diversa da quella vecchia');
  const s = tieni(await auth('token?grant_type=password', { email: c.email, password: v.accesso })), k = chiaveQui(c.id); if (!k) throw scaduto();
  // prima metto online la chiave chiusa in tutti e due i modi: se qualcosa si ferma a metà, una delle due password apre sempre
  const pv = await avvolgi(k, v.apri), pn = await avvolgi(k, n.apri); await salvaChiusa(k, { pw: pv, pw2: pn });
  await auth('user', { password: n.accesso }, s.access); await salvaChiusa(k, { pw: pn }).catch(() => { });
}
/** aperto il link dell'email: di chi è l'account e il permesso, valido poco, per scegliere la password nuova */
export const recupero: { gett: string; email: string; err: string } = { gett: '', email: '', err: '' };
export async function nuovaPw(nuova: string) { const b = base(); let em = recupero.email;
  if (!em && b) em = (await (await fetch(b.url + '/auth/v1/user', { headers: { apikey: b.key, Authorization: 'Bearer ' + recupero.gett } })).json().catch(() => ({}))).email || '';
  if (!em) throw Object.assign(new Error('scaduto'), { status: 401 }); await auth('user', { password: (await deriva(em, nuova)).accesso }, recupero.gett); recupero.gett = ''; }
export function esci() { const c = conto(), b = base(); localStorage.removeItem(K_CONTO); if (c && b) fetch(b.url + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: b.key, Authorization: 'Bearer ' + c.access } }).catch(() => { }); }
let rinnovo: Promise<Conto> | null = null;
async function gettone() {
  const c = conto(); if (!c) throw new Error('scaduto');
  if (c.exp - Date.now() > 60000) return c.access;
  rinnovo ||= auth('token?grant_type=refresh_token', { refresh_token: c.refresh }).then(tieni).catch(e => {
    const ora = conto(); if (ora && ora.refresh !== c.refresh) return ora; // l'ha già rinnovato un'altra scheda
    if (e.status >= 400 && e.status < 500 && e.status !== 429) { localStorage.removeItem(K_CONTO); throw new Error('scaduto'); } throw e;
  }).finally(() => { rinnovo = null; });
  return (await rinnovo).access;
}
async function tab(q: string, init: RequestInit = {}) {
  const b = base(); if (!b) throw new Error('Manca il collegamento al database');
  const r = await fetch(b.url + '/rest/v1/focuslab' + q, { ...init, headers: { apikey: b.key, Authorization: 'Bearer ' + await gettone(), 'Content-Type': 'application/json', ...(init.headers || {}) } });
  if (!r.ok) throw new Error(r.status === 404 ? 'Nel database manca la tabella: esegui lo script SQL' : 'Database: errore ' + r.status); return r;
}
export type Tipo = 'focus' | 'tracker';
export interface Riga { tipo: Tipo; chiave: string; u: number; dati?: any; /** il nome cifrato con cui sta online */ cif?: string }
async function righe(q: string): Promise<any[]> { const out: any[] = []; for (let da = 0; ; da += 1000) { const l = await (await tab(`${q}&order=tipo,chiave&limit=1000&offset=${da}`)).json(); out.push(...l); if (l.length < 1000) return out; } }
/** l'elenco di cosa c'è, senza i contenuti: pesa poco, quindi si può chiedere spesso */
export async function elenco(): Promise<Riga[]> {
  const c = await miaCassa(); let l = await righe('?select=tipo,chiave,u');
  if (l.find(r => r.tipo === 'k')?.u !== c.sigla) throw scaduto();
  if (l.some(r => r.tipo === 'focus' || r.tipo === 'tracker')) { await cifraVecchi(l, c); l = await righe('?select=tipo,chiave,u'); }
  const out: Riga[] = []; for (const r of l) if (r.tipo === 'c') { const n = await c.leggiNome(r.chiave), i = n?.indexOf(' ') ?? -1; if (n && i > 0) out.push({ tipo: n.slice(0, i) as Tipo, chiave: n.slice(i + 1), u: r.u, cif: r.chiave }); }
  return out;
}
const grezzi = async (tipo: string, ks: string[]) => { const out: any[] = []; for (let i = 0; i < ks.length; i += 40) out.push(...await (await tab(`?select=tipo,chiave,u,dati&tipo=eq.${tipo}&chiave=in.(${ks.slice(i, i + 40).map(k => encodeURIComponent('"' + k + '"')).join(',')})`)).json()); return out; };
export async function contenuti(l: Riga[]): Promise<Riga[]> {
  if (!l.length) return []; const c = await miaCassa(), per = new Map((await grezzi('c', l.map(r => r.cif!))).map(r => [r.chiave, r])), out: Riga[] = [];
  for (const r of l) { const g = per.get(r.cif!); if (g) out.push({ tipo: r.tipo, chiave: r.chiave, u: g.u, dati: JSON.parse(await c.apri(g.dati, g.chiave + ' ' + g.u)) }); }
  return out;
}
export async function scrivi(r: Riga) { const c = await miaCassa(), n = await c.nome(r.tipo + ' ' + r.chiave); await manda1({ tipo: 'c' as any, chiave: n, u: r.u, dati: await c.chiudi(JSON.stringify(r.dati), n + ' ' + r.u) }); }
/** dati messi online prima della cifratura: li chiudo, li rileggo per sicurezza e solo dopo tolgo la copia leggibile */
async function cifraVecchi(l: any[], c: Cassa) {
  const gia = new Map(l.filter(r => r.tipo === 'c').map(r => [r.chiave, r.u]));
  for (const t of ['focus', 'tracker'] as Tipo[]) for (const g of await grezzi(t, l.filter(r => r.tipo === t).map(r => r.chiave))) {
    const n = await c.nome(t + ' ' + g.chiave);
    if (!gia.has(n) || (gia.get(n) as number) < g.u) {
      await scrivi({ tipo: t, chiave: g.chiave, u: g.u, dati: g.dati });
      const [x] = await grezzi('c', [n]); if (!x || x.u !== g.u || await c.apri(x.dati, n + ' ' + x.u) !== JSON.stringify(g.dati)) throw new Error('Cifratura non riuscita: i dati online sono rimasti com\'erano');
    }
    await tab(`?tipo=eq.${t}&u=eq.${g.u}&chiave=eq.${encodeURIComponent(g.chiave)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
  }
}
export const svuota = () => tab('?tipo=in.(c,focus,tracker)', { method: 'DELETE', headers: { Prefer: 'return=minimal' } }).then(() => { });
/** per «Verifica tu stesso»: tutto quello che il server ha di te, così com'è, e la prima voce aperta qui */
export async function comeStaOnline() { const c = await miaCassa(), l = await righe('?select=tipo,chiave,u,dati'); let nome = '', aperto = ''; const v = l.filter(x => x.tipo === 'c').sort((a, b) => b.u - a.u); let r = v[0];
  // come esempio va meglio una cosa scritta da te che le impostazioni
  for (const x of v) if (!/ (_?settings|timer)$/.test(await c.leggiNome(x.chiave) || '')) { r = x; break; }
  if (r) { nome = await c.leggiNome(r.chiave) || ''; aperto = await c.apri(r.dati, r.chiave + ' ' + r.u); } return { l, r, nome, aperto }; }
export const SQL = `create table if not exists public.focuslab (
  utente uuid not null default auth.uid() references auth.users on delete cascade,
  tipo text not null,
  chiave text not null,
  u bigint not null default 0,
  dati jsonb not null,
  primary key (utente, tipo, chiave)
);
alter table public.focuslab enable row level security;
drop policy if exists "solo i miei dati" on public.focuslab;
create policy "solo i miei dati" on public.focuslab for all to authenticated
  using ((select auth.uid()) = utente) with check ((select auth.uid()) = utente);
revoke all on public.focuslab from anon;
grant select, insert, update, delete on public.focuslab to authenticated;
create or replace function public.elimina_account() returns void language sql security definer set search_path = ''
  as $$ delete from auth.users where id = (select auth.uid()); $$;
revoke all on function public.elimina_account() from public, anon;
grant execute on function public.elimina_account() to authenticated;`;

// i link delle email tornano qui con un gettone nell'indirizzo: lo tolgo subito. Mi serve solo quello della password dimenticata
{ const h = new URLSearchParams(location.hash.slice(1)), g = h.get('access_token');
  if (g && h.get('type') === 'recovery') { recupero.gett = g; try { recupero.email = JSON.parse(atob(g.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email || ''; } catch (e) { } }
  else if (h.get('error_code') || h.get('error')) recupero.err = 'Il link è scaduto o è già stato usato. Chiedine un altro.'; }
if (/access_token=|error=|error_code=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
