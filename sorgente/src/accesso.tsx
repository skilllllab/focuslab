import React, { useState } from 'react';
import { Cloud, LogOut, ShieldCheck } from 'lucide-react';
import { F, T, useStore, sync, avviaSito, esciSito, exportBackup, controllaPremi, inArtifact, Quanti } from './lib';
import { nuovaChiave, cassa } from './cifra';
import { Link, Spunta, SALUTE, LETTI, VERS, accetta } from './termini';
import { eliminaAccount, comeStaOnline, ricominciaChiave, base, baseFissa, setBase, conto, entra, registra, dimenticata, cambiaPw, nuovaPw, recupero, SQL } from './conto';
import { ask, Modal, toast } from './ui';

const conta = (q: Quanti) => `${q.sessioni} sessioni, ${q.attivita} attività, ${q.giorni} ${q.giorni === 1 ? 'giorno' : 'giorni'} di Tracker`;
/** la password nuova, scritta due volte; `vecchia` se la cambi da dentro */
function PwNuova({ vecchia, email, fatto, annulla }: { vecchia?: boolean; email: string; fatto: () => void; annulla?: () => void }) {
  const [v, setV] = useState(''), [a, setA] = useState(''), [b, setB] = useState(''), [err, setErr] = useState(''), [att, setAtt] = useState(false);
  const salva = async () => { if (a.length < 8) return setErr('La password deve avere almeno 8 caratteri'); if (a !== b) return setErr('Le due password non sono uguali');
    setAtt(true); setErr(''); try { await (vecchia ? cambiaPw(v, a) : nuovaPw(a)); fatto(); } catch (e: any) { const m = e?.message || 'Non riuscito'; setErr(/Email o password/.test(m) ? 'La password attuale non è giusta' : m === 'scaduto' ? 'Accesso scaduto: entra di nuovo' : e?.status === 401 || e?.status === 403 ? 'Il link è scaduto: chiedine un altro' : m); } finally { setAtt(false); } };
  return <form className="stack" style={{ gap: 10 }} onSubmit={e => { e.preventDefault(); salva(); }}>
    <input type="email" autoComplete="username" value={email} readOnly hidden />
    {vecchia && <label className="f">Password attuale<input className="inp" type="password" autoComplete="current-password" value={v} onChange={e => setV(e.target.value)} /></label>}
    <label className="f">Password nuova<input className="inp" type="password" autoComplete="new-password" value={a} onChange={e => setA(e.target.value)} /></label>
    <label className="f">Ripeti la password nuova<input className="inp" type="password" autoComplete="new-password" value={b} onChange={e => setB(e.target.value)} /></label>
    {err && <p className="errt" role="alert">{err}</p>}
    <div className="row"><button type="submit" className="btn w" disabled={att}>{att ? 'Un attimo…' : 'Salva password'}</button>{annulla && <button type="button" className="btn ghost" onClick={annulla}>Annulla</button>}</div></form>;
}
/** Entrare con lo stesso account su PC e telefono per avere gli stessi dati, timer compreso. */
export function Accesso({ imp }: { /** true in Impostazioni: solo lì si cambia la password */ imp?: boolean }) {
  useStore(); const c = inArtifact() ? null : conto();
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState(''), [att, setAtt] = useState(false), [due, setDue] = useState<{ qui: Quanti; account: Quanti } | null>(null);
  const [b, setB] = useState(!!base()), [url, setUrl] = useState(base()?.url || ''), [key, setKey] = useState(''), [cambia, setCambia] = useState(false), [perso, setPerso] = useState(false), [ok, setOk] = useState(''), [vecchio, setVecchio] = useState(false), [crea, setCrea] = useState(false), [c1, setC1] = useState(false), [c2, setC2] = useState(false), [persa, setPersa] = useState(false);
  if (inArtifact()) return <div className="stack" style={{ gap: 8 }}><p style={{ margin: 0 }}>Qui vale il tuo account Claude: non serve un'altra password.</p>
    <p className="mut" style={{ margin: 0 }}>Sul telefono entra in Claude con lo stesso account e apri FocusLab dai tuoi artifact. Trovi gli stessi dati, e il timer avviato su un dispositivo si vede anche sull'altro.</p><span className="dim">{sync.state}.</span></div>;
  const prova = async (f: () => Promise<any>) => { setAtt(true); setErr(''); try { await f(); } catch (e: any) { if (e?.message === 'chiave') { setPersa(true); return; } setErr(e?.message === 'scaduto' ? 'Accesso scaduto: entra di nuovo' : e?.message || 'Non riuscito'); } finally { setAtt(false); } };
  const collega = async (scelta?: 'account' | 'dispositivo') => { const r = await avviaSito(scelta); setDue(r); if (!r) { controllaPremi(true); toast('Sei dentro: i dati ora si sincronizzano'); } };
  const vai = (nuovo: boolean) => prova(async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Scrivi un\'email valida'); if (pw.length < 8) throw new Error('La password deve avere almeno 8 caratteri');
    if (nuovo) { if (!(await registra(email, pw, VERS))) { accetta(); setErr('Account creato. Apri il link che ti è arrivato per email, poi torna qui e premi «Entra».'); return; } accetta(); } else await entra(email, pw, vecchio);
    setPw(''); setVecchio(false); await collega();
  });
  if (recupero.gett) return <div className="stack" style={{ gap: 10 }}><p style={{ margin: 0 }}>Scegli una password nuova{recupero.email && <> per <b>{recupero.email}</b></>}.</p>
    <PwNuova email={recupero.email} fatto={() => { setPerso(false); setOk('Password cambiata. Ora entra con quella nuova.'); toast('Password cambiata'); }} /></div>;
  if (persa) return <div className="stack" style={{ gap: 10 }}><p style={{ margin: 0 }}><b>La password è giusta, ma non apre i dati online.</b> Sono chiusi con quella di prima, e nessuno può aprirli al posto tuo.</p>
    <p style={{ margin: 0 }}><b>Se hai un altro dispositivo dove usavi l'account</b>, aprilo, esci e rientra lì con la password nuova: rimette tutto a posto. Poi torna qui.</p>
    <p className="mut" style={{ margin: 0 }}>Se non ce l'hai, puoi ripartire: i dati online illeggibili vengono eliminati per sempre e restano quelli di questo dispositivo ({conta({ sessioni: F.sessions.length, attivita: F.tasks.length, giorni: Object.keys(T.days).length, altro: 0 })}).</p>
    <button className="btn w" onClick={() => { esciSito(); setPersa(false); }}>Uso l'altro dispositivo</button>
    <button className="btn" disabled={att} onClick={() => { ask('Eliminare per sempre i dati online?', 'Sono quelli che non si possono più aprire. Non si torna indietro.', 'Elimina').then(ok => ok && prova(async () => { await ricominciaChiave(); setPersa(false); await collega(); })); }}>Elimina quelli online e riparti</button>
    {err && <p className="errt" role="alert">{err}</p>}</div>;
  if (due) return <div className="stack" style={{ gap: 10 }}><p style={{ margin: 0 }}><b>Ci sono dati sia qui sia nell'account.</b> Quali vuoi tenere? Gli altri vengono sostituiti.</p>
    <p className="mut" style={{ margin: 0 }}>Su questo dispositivo: {conta(due.qui)}.<br />Nell'account: {conta(due.account)}.</p>
    <button className="btn w" disabled={att} onClick={() => prova(async () => { if (!(await exportBackup())) throw new Error('Non riesco a scaricare il backup di sicurezza: non ho cambiato niente'); await collega('account'); })}>Tieni quelli dell'account</button>
    <button className="btn" disabled={att} onClick={() => prova(() => collega('dispositivo'))}>Tieni quelli di questo dispositivo</button>
    <button className="btn ghost" disabled={att} onClick={() => { esciSito(); setDue(null); }}>Annulla</button>
    <span className="dim">Se tieni quelli dell'account, prima scarico un backup di quelli che stanno qui.</span>{err && <p className="errt" role="alert">{err}</p>}</div>;
  if (c && sync.sito) return <div className="stack" style={{ gap: 10 }}><p style={{ margin: 0 }}>Sei dentro come <b>{c.email}</b>.</p>{recupero.err && <p className="errt" role="alert">{recupero.err}</p>}<p className="mut" style={{ margin: 0 }}>{sync.state}. Entra con la stessa email dal telefono: trovi gli stessi dati, timer compreso.</p>
    {cambia ? <PwNuova vecchia email={c.email} annulla={() => setCambia(false)} fatto={() => { setCambia(false); toast('Password cambiata'); }} />
      : <div className="row">{imp && <button className="btn" onClick={() => setCambia(true)}>Cambia password</button>}<button className="btn" onClick={() => { esciSito(); toast('Sei uscito. I dati restano su questo dispositivo'); }}><LogOut size={15} />Esci</button>
        {imp && <button className="btn danger" disabled={att} onClick={async () => { if (!(await ask('Eliminare l\'account?', 'I dati online vengono cancellati per sempre, da tutti i dispositivi collegati. Restano quelli salvati su questo dispositivo.', 'Elimina account'))) return; prova(async () => { const tutto = await eliminaAccount(); esciSito(); toast(tutto ? 'Account eliminato' : 'Dati online eliminati. Per togliere anche l\'email scrivi a chi gestisce il sito', true); }); }}>Elimina account</button>}</div>}{err && <p className="errt" role="alert">{err}</p>}</div>;
  if (!b) return <div className="stack" style={{ gap: 10 }}><p style={{ margin: 0 }}>Per usare gli stessi dati su PC e telefono serve un posto dove tenerli: un progetto gratuito su Supabase, tuo. Si prepara una volta sola.</p>
    <ol className="mut" style={{ margin: 0, paddingLeft: 20 }}><li>Crea un progetto su <a href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a>.</li>
      <li>Apri «SQL Editor», incolla lo script e premi Run. <button className="btn sm" onClick={() => navigator.clipboard.writeText(SQL).then(() => toast('Script copiato'), () => toast('Copia non riuscita'))}>Copia lo script</button></li>
      <li>In «Project Settings» → «API Keys» prendi la chiave «publishable»; l'indirizzo è il «Project URL».</li></ol>
    <label className="f">Project URL<input className="inp" value={url} placeholder="https://nome.supabase.co" autoCapitalize="none" onChange={e => setUrl(e.target.value)} /></label>
    <label className="f">Chiave publishable<input className="inp" value={key} autoCapitalize="none" autoComplete="off" onChange={e => setKey(e.target.value)} /></label>
    <button className="btn w" onClick={() => { const e = setBase(url, key); setErr(e); if (!e) setB(true); }}>Collega</button>{err && <p className="errt" role="alert">{err}</p>}</div>;
  const manda = () => prova(async () => { if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Scrivi un\'email valida'); await dimenticata(email); recupero.err = ''; setPerso(false); setOk('Se c\'è un account con questa email, tra poco ti arriva un link per scegliere una password nuova. Guarda anche nello spam. I dati online si riaprono solo da un dispositivo dove usavi già l\'account.'); });
  const avviso = <>{ok && <p className="card2" role="status" style={{ margin: 0 }}>{ok}</p>}{(err || (!ok && recupero.err)) && <p className="errt" role="alert">{err || recupero.err}</p>}</>;
  if (perso) return <form className="stack" style={{ gap: 10 }} onSubmit={e => { e.preventDefault(); manda(); }}><p className="mut" style={{ margin: 0 }}>Scrivi la tua email: ti arriva un link per scegliere una password nuova.</p>
    <label className="f">Email<input className="inp" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></label>{avviso}
    <div className="row"><button type="submit" className="btn w" disabled={att}>{att ? 'Un attimo…' : 'Manda il link'}</button><button type="button" className="btn ghost" onClick={() => { setPerso(false); setErr(''); }}>Indietro</button></div></form>;
  return <form className="stack" style={{ gap: 10 }} onSubmit={e => { e.preventDefault(); setOk(''); if (!crea) vai(false); }}>
    <p className="mut" style={{ margin: 0 }}>Entra con la stessa email su PC e telefono. I dati, compresi quelli del Tracker, partono da qui già cifrati: online non li può leggere nessuno, nemmeno chi gestisce il sito. Per questo la password non si può recuperare al posto tuo: tienila da parte.</p>
    <label className="f">Email<input className="inp" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></label>
    <label className="f">Password<input className="inp" type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} /></label>
    <button type="button" className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => { setPerso(true); setErr(''); setOk(''); }}>Password dimenticata?</button>
    {(vecchio || /Email o password/.test(err)) && <label className="row" style={{ gap: 8, alignItems: 'flex-start' }}><input type="checkbox" checked={vecchio} onChange={e => setVecchio(e.target.checked)} /><span className="mut">Il mio account è nato prima della cifratura. Solo per questa volta la password va al server com'è, poi viene sostituita.</span></label>}
    {avviso}
    {crea && <div className="stack" style={{ gap: 12 }}><Link /><Spunta v={c1} set={setC1}>{LETTI}</Spunta><Spunta v={c2} set={setC2}>{SALUTE}</Spunta></div>}
    <div className="row">{crea ? <><button type="button" className="btn w" disabled={att || !c1 || !c2} onClick={() => vai(true)}>{att ? 'Un attimo…' : 'Crea account'}</button><button type="button" className="btn ghost" onClick={() => setCrea(false)}>Ho già un account</button></>
      : <><button type="submit" className="btn w" disabled={att}>{att ? 'Un attimo…' : 'Entra'}</button><button type="button" className="btn" disabled={att} onClick={() => { setErr(''); setCrea(true); }}>Crea account</button></>}
      {!baseFissa && <button type="button" className="btn ghost sm" onClick={() => { setB(false); setErr(''); }}>Cambia database</button>}</div></form>;
}
export const AccessoModal = ({ onClose }: { onClose: () => void }) => <Modal title="Accesso" onClose={onClose}><div style={{ marginTop: 8 }}><Accesso /></div></Modal>;
export const AccessoCard = () => <div className="card stack" style={{ gap: 12 }}><div className="ch" style={{ margin: 0 }}><Cloud size={18} /><h2>Accesso da PC e telefono</h2></div><Accesso imp /></div>;

/** la prova che i dati online sono illeggibili: si guarda quello che il server ha davvero */
export function VerificaCard() {
  useStore(); const [d, setD] = useState<Awaited<ReturnType<typeof comeStaOnline>> & { altra: string } | null>(null), [q, setQ] = useState(''), [err, setErr] = useState(''), [att, setAtt] = useState(false);
  if (inArtifact() || !conto() || !sync.sito) return null;
  const guarda = async () => { setAtt(true); setErr(''); try { const r = await comeStaOnline(); let altra = 'Non si apre'; if (r.r) try { await (await cassa(nuovaChiave())).apri(r.r.dati, r.r.chiave + ' ' + r.r.u); altra = 'Si è aperto'; } catch (e) { } setD({ ...r, altra }); } catch (e: any) { setErr(e?.message === 'scaduto' ? 'Accesso scaduto: entra di nuovo' : 'Non riesco a leggere dal server. Riprova.'); } finally { setAtt(false); } };
  const grezzo = d ? JSON.stringify(d.l) : '', qui = JSON.stringify([F, T.days]).toLowerCase(), s = q.trim().toLowerCase(), volte = (t: string) => t.split(JSON.stringify(s).slice(1, -1)).length - 1, chiari = d ? d.l.filter(x => x.tipo !== 'c' && x.tipo !== 'k').length : 0;
  const scarica = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d!.l, null, 1)], { type: 'application/json' })); a.download = 'focuslab-come-sta-online.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const cod = { margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: 12, maxHeight: 150, overflow: 'auto' } as const;
  return <div className="card stack" style={{ gap: 12 }}><div className="ch" style={{ margin: 0 }}><ShieldCheck size={18} /><h2>Verifica tu stesso</h2></div>
    <p className="mut" style={{ margin: 0 }}>Qui vedi quello che c'è davvero nell'archivio online, cioè quello che vede anche chi gestisce il sito.</p>
    <button className="btn w" disabled={att} onClick={guarda}>{att ? 'Un attimo…' : d ? 'Guarda di nuovo' : 'Guarda i miei dati online'}</button>{err && <p className="errt" role="alert">{err}</p>}
    {d && <><p style={{ margin: 0 }} role="status"><b>{d.l.filter(x => x.tipo === 'c').length} voci online, {chiari ? chiari + ' ancora leggibili: riapri l\'app per cifrarle' : 'nessuna leggibile'}.</b></p>
      {d.r && <><div className="f">Come la vede il server<pre className="card2" style={cod}>{d.r.chiave + '\n' + d.r.dati.x.slice(0, 400)}</pre></div>
        <div className="f">La stessa voce, aperta qui con la tua chiave<pre className="card2" style={cod}>{d.nome + '\n' + d.aperto.slice(0, 400)}</pre></div>
        <p style={{ margin: 0 }}>Con una chiave diversa dalla tua: <b>{d.altra}</b>.</p></>}
      <label className="f">Cerca una parola che hai scritto nell'app<input className="inp" value={q} placeholder="Almeno 4 lettere" onChange={e => setQ(e.target.value)} /></label>
      {s.length > 3 && <p style={{ margin: 0 }} role="status">Su questo dispositivo: <b>{volte(qui)}</b>. Online: <b>{volte(grezzo.toLowerCase())}</b>.</p>}
      <button className="btn" onClick={scarica}>Scarica quello che ha il server</button></>}
    <details><summary>Controllare senza fidarti di questa pagina</summary><p className="mut">Da PC, premi F12, apri «Rete» (o «Network»), scrivi «focuslab» nel filtro e modifica qualcosa nell'app. Apri la richiesta e guarda il «Payload»: è tutto quello che parte dal tuo browser.</p></details>
    <details><summary>Cosa si vede comunque</summary><p className="mut">La tua email, quando entri e da quale indirizzo di rete, quante voci hai, quanto sono grandi e quando le modifichi. Mai cosa c'è scritto, né la password. Un limite vale per ogni sito: ti fidi del programma che scarichi. Chi lo gestisce potrebbe cambiarlo in futuro, e questa verifica vale per la versione che hai aperto.</p></details></div>;
}
