import React, { useEffect, useRef, useState } from 'react';
import { Check, MoonStar, Play, Plus, Star, CalendarDays, Flame } from 'lucide-react';
import { F, upd, useStore, today, addDays, uid, fmtMin, dayLabel, cap, conE, isToday, plannedOn, raggruppa, secOn, fatti, rispetto, giornoDaChiudere, Task, Prio, streak, activeDay, range, mondayOf } from './lib';
import { Modal, Txt, toast, festa } from './ui';
import { leggi, campiDi } from './veloce';

const COL = { fatto: 'var(--olive)', parte: 'var(--yellow)', saltato: 'var(--red)' }, NOME = { fatto: 'rispettato', parte: 'in parte', saltato: 'saltato' };
/** Previsto contro fatto: ogni blocco del Planner già passato, confrontato con quello che hai fatto quel giorno. */
export function Rispetto({ days, style }: { days: string[]; style?: React.CSSProperties }) {
  useStore(); const r = rispetto(days), piu = days.length > 1;
  return <div className="card" style={style}><div className="ch"><CalendarDays size={18} /><h2>Previsto contro fatto</h2>{r.n > 0 && <span className="r">{r.pct}%</span>}</div>
    {r.n ? <><p style={{ margin: '0 0 8px' }}><b>{r.ok} {r.ok === 1 ? 'blocco' : 'blocchi'} su {r.n}</b> {r.ok === 1 ? 'rispettato' : 'rispettati'} · {fmtMin(r.fatto)} di focus su {fmtMin(r.prev)} previste</p>
      <div className="bar"><i style={{ width: r.pct + '%' }} /></div>
      <div className="risp">{r.voci.map(v => <div key={v.d + v.b.id}><span className="dot" style={{ background: COL[v.stato] }} />
        <span className="grow" style={{ minWidth: 0 }}><Txt style={{ fontWeight: 600 }}>{v.b.title}</Txt><span className="dim">{piu ? cap(dayLabel(v.d, { weekday: 'short', day: 'numeric' })) + ', ' : ''}{v.b.start}–{v.b.end}</span></span>
        <span className="dim" style={{ textAlign: 'right' }}>{NOME[v.stato]}<br />{fmtMin(v.fatto)} / {fmtMin(v.prev)}</span></div>)}</div></>
      : <p className="empty">Qui vedi quanto del Planner hai rispettato, man mano che i blocchi passano.</p>}
    {r.fuori > 0 && <p className="dim" style={{ margin: '8px 0 0' }}>{r.fuori} {r.fuori === 1 ? 'blocco senza attività né progetto non è contato' : 'blocchi senza attività né progetto non sono contati'}.</p>}</div>;
}

/** La sera: quello che è rimasto passa a domani e scegli le tre cose importanti. Niente cambia finché non confermi. */
export function ChiudiGiornata({ onClose }: { onClose: () => void }) {
  const s = useStore(), [g] = useState(giornoDaChiudere), dom = addDays(g, 1);
  const [via, setVia] = useState<string[]>([]), [nuova, setNuova] = useState('');
  const [tre, setTre] = useState<string[]>(() => F.settings.tre?.d === dom ? F.settings.tre.ids.filter(i => F.tasks.some(t => t.id === i && !t.done)) : []);
  const plan = plannedOn(g), resti = raggruppa(s.tasks.filter(t => !t.done && (isToday(t, g) || plan.has(t.id)))), altre = raggruppa(s.tasks.filter(t => !t.done && !resti.includes(t)));
  const scelte = tre.map(i => s.tasks.find(t => t.id === i)).filter(Boolean) as Task[];
  const stella = (id: string) => { if (tre.includes(id)) return setTre(tre.filter(x => x !== id)); if (tre.length >= 3) return toast('Tre bastano, prima togline una'); setTre([...tre, id]); setVia(via.filter(x => x !== id)); };
  const crea = () => {
    if (!nuova.trim()) return toast('Scrivi prima il nome dell\'attività'); if (tre.length >= 3) return toast('Tre bastano, prima togline una');
    const id = uid(); upd('tasks', ts => [...ts, { id, priority: 'media' as Prio, done: false, order: Math.max(0, ...ts.map(t => t.order)) + 1, created: today(), ...campiDi(leggi(nuova)), today: dom } as Task]); setTre([...tre, id]); setNuova('');
  };
  const chiudi = () => {
    const ids = new Set(resti.map(t => t.id));
    upd('tasks', ts => ts.map(t => tre.includes(t.id) || (ids.has(t.id) && !via.includes(t.id)) ? { ...t, today: dom } : ids.has(t.id) ? { ...t, today: undefined } : t));
    upd('settings', x => ({ ...x, chiusa: g, tre: tre.length ? { d: dom, ids: tre } : undefined }));
    toast('Giornata chiusa. A domani!'); onClose();
  };
  const riga = (t: Task, fine: React.ReactNode) => <div key={t.id} className="chi"><button className="ib" aria-pressed={tre.includes(t.id)} aria-label={'Tra le tre di domani: ' + t.title} data-tip="Una delle tre cose di domani" onClick={() => stella(t.id)}><Star size={16} fill={tre.includes(t.id) ? 'var(--yellow)' : 'none'} /></button>
    <span className="grow" style={{ minWidth: 0 }}><Txt style={{ fontWeight: 600 }}>{conE(t) + t.title}</Txt>{t.due && <span className="dim">scadenza {dayLabel(t.due, { day: 'numeric', month: 'short' })}</span>}</span>{fine}</div>;
  return <Modal wide title="Chiudi la giornata" sub={`${cap(dayLabel(g, { weekday: 'long', day: 'numeric', month: 'long' }))}: ${fmtMin(secOn(g) / 60)} di focus, ${fatti([g]).length} cose fatte.`} onClose={onClose}>
    <div className="stack" style={{ gap: 16, marginTop: 10 }}>
      <div><b>Rimaste da oggi{resti.length ? ` (${resti.length})` : ''}</b>
        {resti.length ? resti.map(t => riga(t, <div className="seg" style={{ flex: "none" }}><button className={via.includes(t.id) ? '' : 'on'} onClick={() => setVia(via.filter(x => x !== t.id))}>Domani</button><button className={via.includes(t.id) ? 'on' : ''} onClick={() => { setVia([...via, t.id]); setTre(tre.filter(x => x !== t.id)); }}>Più avanti</button></div>))
          : <p className="dim" style={{ margin: '4px 0 0' }}>Niente in sospeso.</p>}
        {resti.some(t => t.due && t.due <= g) && <p className="dim" style={{ margin: '6px 0 0' }}>Le scadenze non cambiano, quindi un'attività scaduta si vede ancora anche se scegli «Più avanti».</p>}</div>
      <div><b>Le tre cose di domani ({scelte.length}/3)</b>
        {scelte.length ? <ol style={{ margin: '6px 0 10px', paddingLeft: 22 }}>{scelte.map(t => <li key={t.id}>{conE(t)}{t.title} <button className="lnk" onClick={() => stella(t.id)}>togli</button></li>)}</ol> : <p className="dim" style={{ margin: '4px 0 10px' }}>Tocca la stella qui sopra, oppure scegline una qui sotto.</p>}
        {tre.length < 3 && <div className="stack" style={{ gap: 8 }}>{altre.some(t => !tre.includes(t.id)) && <select className="inp" value="" aria-label="Scegli tra le altre attività" onChange={e => e.target.value && stella(e.target.value)}><option value="">Scegli tra le altre attività…</option>{altre.filter(t => !tre.includes(t.id)).map(t => <option key={t.id} value={t.id}>{conE(t)}{t.title.slice(0, 60)}</option>)}</select>}
          <div className="row" style={{ flexWrap: 'nowrap' }}><input className="inp" style={{ minWidth: 0 }} value={nuova} onChange={e => setNuova(e.target.value)} onKeyDown={e => e.key === 'Enter' && crea()} placeholder="Oppure scrivine una nuova" aria-label="Nuova attività per domani" /><button className="btn sm" style={{ flex: 'none' }} onClick={crea}><Plus size={14} />Aggiungi</button></div></div>}</div>
    </div>
    <div className="acts"><button className="btn ghost" onClick={onClose}>Annulla</button><button className="btn w" onClick={chiudi}><MoonStar size={15} />{resti.length > via.length ? 'Sposta e chiudi' : 'Chiudi la giornata'}</button></div>
  </Modal>;
}
/** Le tre cose scelte la sera prima. */
export function LeTre({ toggle, avvia }: { toggle: (t: Task) => void; avvia: (t: Task) => void }) {
  const s = useStore(), l = s.settings.tre?.d === today() ? s.settings.tre.ids.map(i => s.tasks.find(t => t.id === i)).filter(Boolean) as Task[] : [];
  if (!l.length) return null;
  return <div className="card hov" style={{ gridColumn: '1/-1' }}><div className="ch"><Star size={18} /><h2>Le tre cose di oggi</h2><span className="r">{l.filter(t => t.done).length}/{l.length}</span></div>
    <div className="stack" style={{ gap: 6 }}>{l.map(t => <div key={t.id} className="row" style={{ flexWrap: 'nowrap' }}><button className={'chk' + (t.done ? ' on' : '')} aria-label={(t.done ? 'Segna da fare: ' : 'Segna come fatta: ') + t.title} onClick={() => toggle(t)}>{t.done && <Check size={14} strokeWidth={3} />}</button>
      <Txt className="grow" style={t.done ? { textDecoration: 'line-through', opacity: .6 } : { fontWeight: 600 }}>{conE(t) + t.title}</Txt>{!t.done && <button className="ib" aria-label={'Avvia il timer su ' + t.title} data-tip="Avvia il timer" onClick={() => avvia(t)}><Play size={14} /></button>}</div>)}</div></div>;
}

/** La spinta di oggi sotto il timer: obiettivo del giorno, serie e i giorni della settimana. Usa solo dati già salvati;
 *  in `fl-obj` resta il giorno in cui ha già festeggiato (solo su questo dispositivo). */
export function Spinta({ min, fatte, tot, mese }: { min: number; fatte: number; tot: number; mese: React.ReactNode }) {
  const s = useStore(), obj = s.settings.goalMin || 120, preso = min >= obj, pct = Math.min(100, Math.round(min / obj * 100));
  const serie = streak(), oggi = today(), settimana = range(mondayOf(oggi), addDays(mondayOf(oggi), 6)), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!preso) return;
    try { if (localStorage.getItem('fl-obj') === oggi) return; localStorage.setItem('fl-obj', oggi); } catch (e) { return; }
    const r = box.current?.getBoundingClientRect(); if (r) festa(r.left + r.width / 2, r.top + r.height / 2, 80); toast('Obiettivo di oggi raggiunto!');
  }, [preso, oggi]);
  return <div ref={box} className={'spinta' + (preso ? ' presa-ob' : '')}>
    <div className="sp-t"><span><b>{fmtMin(min)}</b> di focus oggi</span><span className="dim">{preso ? 'Obiettivo raggiunto ✓' : `ne mancano ${fmtMin(obj - min)}`}</span></div>
    <div className="bar" role="progressbar" aria-label="Obiettivo di focus di oggi" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: pct + '%' }} /></div>
    <div className="sp-g">{settimana.map(d => { const ok = d <= oggi && activeDay(d), nome = cap(dayLabel(d, { weekday: 'long' }));
      return <span key={d} className={'sp-d' + (ok ? ' ok' : '') + (d === oggi ? ' oggi-d' : '') + (d > oggi ? ' poi' : '')} role="img" aria-label={nome + (ok ? ': fatto' : d > oggi ? ': da venire' : ': niente')}>
        <i>{ok && <Check size={13} strokeWidth={3} />}</i>{cap(dayLabel(d, { weekday: 'narrow' }))}</span>; })}</div>
    <div className="sp-s"><span className="sp-f"><Flame size={17} />serie <b>{serie}</b> {serie === 1 ? 'giorno' : 'giorni'}</span><span><b>{fatte}/{tot}</b> attività</span><span>{mese}</span></div>
    {serie > 0 && !activeDay(oggi) && <p className="dim">Fai una sessione o spunta qualcosa oggi per non perdere la serie.</p>}
  </div>;
}
