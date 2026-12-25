import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { KeyRound, Lock } from 'lucide-react';
import { conto, entra } from './conto';
import { inArtifact } from './lib';
import { toast } from './ui';

/* PIN facoltativo, solo su questo dispositivo. È una tenda sullo schermo: non cifra i dati, quindi non va raccontato come tale.
   Del PIN tengo solo l'impronta. Non passa dal backup né dall'account. */
interface Pin { sale: string; impr: string; n: number; dopo: number; err: number; fino: number; togli?: number }
const K = 'fl-pin', GIRI = 200000, ATTESA = 24 * 3600e3;
const leggi = (): Pin | null => { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } };
const scrivi = (p: Pin | null) => { if (p) localStorage.setItem(K, JSON.stringify(p)); else localStorage.removeItem(K); avvisa(); };
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map(x => x.toString(16).padStart(2, '0')).join('');
async function impronta(pin: string, sale: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sale), iterations: GIRI }, k, 256));
}
const giusto = (s: string) => /^\d{4,6}$/.test(s), cifre = (s: string) => s.replace(/\D/g, '').slice(0, 6);
/** '' se è quello giusto. Dopo 5 errori si aspetta: 30 secondi, poi il doppio, fino a 15 minuti */
async function prova(pin: string): Promise<string> {
  const p = leggi(); if (!p) return '';
  const resta = p.fino - Date.now(); if (resta > 0) return `Troppi tentativi: riprova tra ${tra(resta)}`;
  if (await impronta(pin, p.sale) === p.impr) { scrivi({ ...p, err: 0, fino: 0, togli: undefined }); return ''; }
  const err = p.err + 1, stop = err >= 5 ? Math.min(900, 30 * 2 ** (err - 5)) * 1000 : 0; scrivi({ ...p, err, fino: stop ? Date.now() + stop : 0 });
  return stop ? `PIN sbagliato. Riprova tra ${tra(stop)}` : 'PIN sbagliato';
}
const tra = (ms: number) => { const s = Math.ceil(ms / 1000); return s < 60 ? `${s} secondi` : s < 3600 ? `${Math.ceil(s / 60)} minuti` : `${Math.ceil(s / 3600)} ore`; };

/* ---- chiusa o aperta: deciso prima che l'app si disegni, così non si intravede niente ---- */
let chiusa = false; const chi = new Set<() => void>(), avvisa = () => chi.forEach(f => f());
const metti = (v: boolean) => { chiusa = v; document.documentElement.classList.toggle('bloccata', v); avvisa(); };
export const bloccaOra = () => { if (leggi()) metti(true); };
const usa = () => { const [, r] = useState(0); useEffect(() => { const f = () => r(x => x + 1); chi.add(f); return () => { chi.delete(f); }; }, []); };
{ const p = leggi(); if (p) { if (p.togli && Date.now() >= p.togli) { localStorage.removeItem(K); setTimeout(() => toast('PIN tolto, come avevi chiesto')); } else metti(true); } }
addEventListener('keydown', e => { if (chiusa) e.stopPropagation(); }, true); // le scorciatoie dell'app non devono funzionare da dietro
let via = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { via = Date.now(); return; } const p = leggi(); if (p && p.dopo && via && Date.now() - via >= p.dopo * 60000) metti(true); });

const Campo = ({ l, v, set, fuoco, nuovo }: { l: string; v: string; set: (s: string) => void; fuoco?: boolean; nuovo?: boolean }) =>
  <label className="f">{l}<input className="inp pinc" type="password" inputMode="numeric" autoComplete={nuovo ? 'new-password' : 'off'} maxLength={6} autoFocus={fuoco} value={v} onChange={e => set(cifre(e.target.value))} /></label>;

export function Blocco() {
  usa(); const [v, setV] = useState(''), [err, setErr] = useState(''), [perso, setPerso] = useState(false), [pw, setPw] = useState(''), att = useRef(false);
  const p = leggi(); if (!chiusa || !p) return null;
  const apri = () => { setV(''); setErr(''); setPerso(false); setPw(''); metti(false); };
  const vai = async (s: string) => { if (att.current || !giusto(s)) return; att.current = true; const m = await prova(s); att.current = false; if (m) { setErr(m); setV(''); } else apri(); };
  const c = inArtifact() ? null : conto();
  const conPw = async () => { if (!c || att.current) return; att.current = true; try { await entra(c.email, pw); scrivi(null); apri(); toast('PIN tolto. Puoi sceglierne uno nuovo in Impostazioni'); } catch (e: any) { setErr(e?.message || 'Non riuscito'); } finally { att.current = false; } };
  return createPortal(<div className="pinov" role="dialog" aria-label="Scrivi il PIN" aria-modal="true"><div className="modal stack" style={{ width: 'min(360px,100%)', gap: 14 }}>
    <div className="row" style={{ gap: 10 }}><Lock size={20} /><h3 style={{ margin: 0 }}>{perso ? 'PIN dimenticato' : 'FocusLab è bloccato'}</h3></div>
    {!perso ? <form className="stack" style={{ gap: 12 }} onSubmit={e => { e.preventDefault(); vai(v); }}><Campo l="PIN" v={v} fuoco set={s => { setV(s); if (s) setErr(''); if (s.length === p.n) vai(s); }} />
      {err && <p className="errt" role="alert">{err}</p>}{p.togli && <p className="mut" style={{ margin: 0 }}>Hai chiesto di togliere il PIN: succede tra {tra(p.togli - Date.now())}. Se lo scrivi giusto, la richiesta si annulla.</p>}
      <div className="row"><button type="submit" className="btn w" disabled={!giusto(v)}>Apri</button><button type="button" className="btn ghost" onClick={() => { setPerso(true); setErr(''); }}>PIN dimenticato?</button></div></form>
      : <form className="stack" style={{ gap: 12 }} onSubmit={e => { e.preventDefault(); conPw(); }}>
        {c && <><p className="mut" style={{ margin: 0 }}>Scrivi la password dell'account {c.email}: il PIN viene tolto.</p><label className="f">Password<input className="inp" type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} /></label></>}
        <p className="mut" style={{ margin: 0 }}>{c ? 'Non ricordi neanche quella? Puoi' : 'Puoi'} chiedere di toglierlo: succede dopo 24 ore. I tuoi dati restano al loro posto.</p>
        {err && <p className="errt" role="alert">{err}</p>}
        <div className="row wrap">{c && <button type="submit" className="btn w" disabled={!pw}>Togli il PIN</button>}{!p.togli && <button type="button" className={'btn' + (c ? '' : ' w')} onClick={() => { scrivi({ ...p, togli: Date.now() + ATTESA }); setPerso(false); setErr(''); }}>Toglilo tra 24 ore</button>}
          <button type="button" className="btn ghost" onClick={() => { setPerso(false); setErr(''); }}>Indietro</button></div></form>}
  </div></div>, document.body);
}

/** in Impostazioni: metterlo, cambiarlo, toglierlo */
export function PinCard() {
  usa(); const p = leggi(), [che, setChe] = useState<'' | 'metti' | 'cambia' | 'togli'>(''), [v, setV] = useState(''), [a, setA] = useState(''), [b, setB] = useState(''), [err, setErr] = useState('');
  const apri = (x: typeof che) => { setChe(x); setV(''); setA(''); setB(''); setErr(''); };
  const salva = async () => {
    if (che !== 'togli') { if (!giusto(a)) return setErr('Il PIN deve avere da 4 a 6 cifre'); if (a !== b) return setErr('I due PIN non sono uguali'); }
    try { if (che !== 'metti') { const m = await prova(v); if (m) { setV(''); return setErr(m); } }
      if (che === 'togli') { scrivi(null); toast('PIN tolto'); } else { const sale = hex(crypto.getRandomValues(new Uint8Array(16))); scrivi({ sale, impr: await impronta(a, sale), n: a.length, dopo: p?.dopo ?? 5, err: 0, fino: 0 }); toast('PIN salvato'); }
      apri('');
    } catch (e) { setErr('Questo browser non permette di usare il PIN qui'); }
  };
  return <div className="card stack" style={{ gap: 12 }}><div className="ch" style={{ margin: 0 }}><KeyRound size={18} /><h2>PIN</h2></div>
    <p className="mut" style={{ margin: 0 }}>{p ? 'Attivo: FocusLab chiede il PIN quando lo apri.' : 'Se vuoi, FocusLab può chiederti da 4 a 6 cifre per aprirsi.'} Vale solo su questo dispositivo.</p>
    {che ? <form className="stack" style={{ gap: 10 }} onSubmit={e => { e.preventDefault(); salva(); }}>
      {che !== 'metti' && <Campo l="PIN attuale" v={v} set={setV} fuoco />}{che !== 'togli' && <><Campo l="PIN nuovo (da 4 a 6 cifre)" v={a} set={setA} nuovo fuoco={che === 'metti'} /><Campo l="Ripeti il PIN" v={b} set={setB} nuovo /></>}
      {err && <p className="errt" role="alert">{err}</p>}
      <div className="row"><button type="submit" className="btn w">{che === 'togli' ? 'Togli PIN' : 'Salva PIN'}</button><button type="button" className="btn ghost" onClick={() => apri('')}>Annulla</button></div></form>
      : p ? <><label className="f">Chiedilo di nuovo<select className="inp" value={p.dopo} onChange={e => scrivi({ ...p, dopo: +e.target.value })}><option value={0}>Solo quando riapro l'app</option><option value={1}>Se la lascio per 1 minuto</option><option value={5}>Se la lascio per 5 minuti</option><option value={15}>Se la lascio per 15 minuti</option></select></label>
        <div className="row wrap"><button className="btn w" onClick={bloccaOra}><Lock size={15} />Blocca ora</button><button className="btn" onClick={() => apri('cambia')}>Cambia PIN</button><button className="btn ghost" onClick={() => apri('togli')}>Togli PIN</button></div></>
        : <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => apri('metti')}><KeyRound size={15} />Imposta PIN</button>}
    <p className="dim" style={{ margin: 0 }}>Serve a fermare chi prende in mano il tuo telefono o PC. I dati però non li cifra, quindi tieni attivo anche il blocco del dispositivo.</p></div>;
}
