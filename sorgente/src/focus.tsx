import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Type, BookOpen, Play, Pause, Square, RotateCcw, SkipForward, Plus, Trash2, Pencil, GripVertical, Shield, Maximize, X, Check, ChevronLeft, ChevronRight, Pin, Flag, CalendarDays, Clock, ListChecks, Target, Lightbulb, Minus, Save, Archive, Award, ChevronDown, Focus as FocusI, PictureInPicture2, SlidersHorizontal, Link2, MoonStar, NotebookPen, ListFilter, FolderKanban, Repeat, StickyNote, BarChart3, TrendingUp, Gauge, ArrowRight, Bell, Coffee, Flower2 } from 'lucide-react';
import { pauseIn, mindIn, F, set, upd, useStore, today, addDays, uid, fmtMin, fmtClock, dayLabel, cap, range, mondayOf, parse, ymd, hm, toMin, pad, MODES, COLORS, elapsed, remaining, tStart, tPause, tReset, tSetMode, tSetDur, tFinish, tCheck, isToday, workedSet, isCorso, plannedOn, chiaveT, quote, pctTxt, abitudiniIn, newTimer, raggruppa, tempiDi, fasce, voltaTxt, Volta, conE, fatti, premi, prioToggle, prioPass, doneDays, doneCountIn, backupDue, exportBackup, snoozeBackup, projHours, projPct, goalProgress, goalSessions, goalLinks, GoalLink, LinkKind, score, secOn, streak, hStreak, habitDue, weekStats, SOUNDS, toggleSound, isPlaying, setVol, soundVol, Task, Project, Goal, Habit, Idea, Block, Prio, Session, setSessions, blocksOn, weeklyDue, estAccuracy, distrHours, REVIEW_Q, Review, T, addToCalendar, calURL, calIcs, inArtifact, calErr, obsURI, Passo, abitSett, budget, budgets, suonaAvvisi, serale, trackerDue, coloreLibero, statistiche, trk, numero, tPausa, setCustom, pausaMia, pausaAuto, avvisiPlanner, avvisiDi, primaTxt, notify, chimeAvviso, chiediNotifiche, statoNotifiche } from './lib';
import { Modal, ask, toast, Txt, Vasca, Conta, festa, Bars, Donut, Line, setQuiet, EmojiInp, MonthPick, nav, Altre, H1 as Tit1 } from './ui';
import { docx, salvaFile } from './documenti';
import { NextBadge, BadgesPage } from './premi';
import { Numeri, Grafici, Riquadro } from './progressi';
import { Rispetto, ChiudiGiornata, LeTre, Spinta } from './giornata';
import { Resoconto, Statistiche, GraficoTracker, resocontiPronti, tipoDi, titoloDi } from './resoconto';
import { leggi, campiDi, Pezzo } from './veloce';
import { Griglia, POSTI } from './riquadri';

export { nav, BadgesPage };
const useTick = (ms = 500) => { const [, s] = useState(0); useEffect(() => { const i = setInterval(() => s(x => x + 1), ms); return () => clearInterval(i); }, [ms]); };
const PRIO: Record<Prio, string> = { alta: 'var(--alta)', media: 'var(--media)', bassa: 'var(--bassa)' };
const proj = (id?: string) => F.projects.find(p => p.id === id);
const nomeP = (id?: string) => { const p = proj(id); return p ? conE(p) + p.name : 'Senza progetto'; };
const compito = (id?: string) => F.tasks.find(t => t.id === id);
/** il titolo di un blocco con l'emoji della sua attività */
const titB = (b: Block) => conE(compito(b.taskId)) + b.title;
const sortTasks = (a: Task, b: Task) => (+a.done - +b.done) || a.order - b.order;
const nextOrder = () => Math.max(0, ...F.tasks.map(t => t.order)) + 1;

function ProjSel({ value, onChange, none = 'Nessun progetto' }: any) {
  useStore();
  return <select className="inp" value={value || ''} onChange={e => onChange(e.target.value || undefined)} aria-label="Progetto">
    <option value="">{none}</option>{F.projects.filter(p => !p.archived).map(p => <option key={p.id} value={p.id}>{conE(p)}{p.name}</option>)}</select>;
}

/* =============================== TIMER =============================== */
function TimerRing({ size = 340 }: any) {
  useTick(); const t = F.timer, sw = t.mode === 'stopwatch' && t.phase === 'work';
  const el = elapsed(t), left = remaining(t), frac = sw ? (el % 3600) / 3600 : t.total ? left / t.total : 0;
  const running = !!t.startedAt;
  /* nel focus il liquido sale, nella pausa scende; quando il focus finisce, festa */
  const box = useRef<HTMLDivElement>(null), prima = useRef(t.phase);
  useEffect(() => { if (prima.current === 'work' && t.phase !== 'work' && box.current) { const r = box.current.getBoundingClientRect(); festa(r.left + r.width / 2, r.top + r.height / 2, 70); } prima.current = t.phase; }, [t.phase]);
  const pieno = sw ? frac : t.phase === 'work' ? (t.total ? 1 - frac : 0) : frac;
  return <div ref={box}><Vasca size={size} frac={pieno} va={running} pausa={t.phase !== 'work'} color={t.phase === 'work' ? 'var(--s-focus)' : 'var(--s-progetti)'} labels={t.sola ? ['Pausa'] : [MODES[t.mode]?.l, t.phase === 'work' ? 'Focus' : 'Pausa']}>
    <div className="big" style={{ fontSize: Math.round(size * (el >= 3600 || left >= 3600 ? .155 : .19)) }}>{fmtClock(sw ? el : left)}</div>
    <div className="mut" style={{ fontSize: Math.max(10, Math.min(20, size * .042)), maxWidth: size * .62 }}>{running ? (t.phase === 'work' ? 'Concentrazione' : 'Pausa in corso') : el > 0 ? 'In pausa' : 'Pronto'}{size >= 240 && el > 0 && !sw ? ' · ' + fmtClock(el) + ' trascorsi' : ''}</div>
    {size >= 200 && (t.name || t.taskId) && <Txt style={{ maxWidth: size * .55, fontWeight: 600, fontSize: Math.max(12, Math.min(24, size * .042)) }}>{conE(compito(t.taskId) || F.habits.find(h => h.id === t.habitId)) + (t.name || compito(t.taskId)?.title || '')}</Txt>}
  </Vasca></div>;
}
export function TimerControls() {
  useTick(); const t = F.timer, running = !!t.startedAt, el = elapsed(t);
  const reset = async () => { if (el > 60 && !(await ask('Azzerare il timer?', 'Il tempo di questa sessione non verrà salvato.', 'Azzera'))) return; tReset(); };
  return <div className="ctrls">
    <button className="cb" data-tip="Azzera senza salvare" aria-label="Reset" onClick={reset}><RotateCcw size={20} /></button>
    <button className="cb main" data-tip={running ? 'Pausa (spazio)' : el > 0 ? 'Riprendi (spazio)' : 'Avvia (spazio)'} aria-label={running ? 'Pausa' : 'Avvia'} onClick={() => running ? tPause() : tStart()}>{running ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" style={{ marginLeft: 3 }} />}<span className="cbt">{running ? 'Pausa' : el > 0 ? 'Riprendi' : 'Avvia'}</span></button>
    {t.phase === 'work'
      ? <button className="cb" data-tip="Ferma e salva il tempo fatto" aria-label="Stop" onClick={() => { if (el < 60) { toast('Meno di un minuto: niente da salvare'); tReset(); return; } tFinish(t.mode === 'stopwatch'); }}><Square size={18} fill="currentColor" /></button>
      : <button className="cb" data-tip="Salta la pausa" aria-label="Salta pausa" onClick={() => tFinish(false)}><SkipForward size={20} /></button>}
  </div>;
}
/** l'attività collegata a un'abitudine: se l'hai rifatta vale la copia ancora aperta */
const attivitaDi = (h: Habit) => { const t = compito(h.taskId); return t && (F.tasks.find(x => !x.done && chiaveT(x) === chiaveT(t)) || t); };
const progettoDi = (h: Habit) => h.projectId || attivitaDi(h)?.projectId;
/** Mette nel timer tutto quello che l'abitudine sa già: nome, attività, progetto, tipo di timer e durata. */
function preparaAbit(h: Habit) {
  const m = h.mode || (h.min && F.timer.mode === 'stopwatch' ? 'custom' : F.timer.mode), t = newTimer(m, F.settings);
  set('timer', { ...t, total: h.min && m !== 'stopwatch' ? h.min * 60 : t.total, name: h.name, habitId: h.id, taskId: attivitaDi(h)?.id, projectId: progettoDi(h) });
}
/** Prima di passare il timer a un'altra cosa chiedo, poi salvo il tempo già fatto: così non finisce sulla cosa nuova.
 *  Falso se hai annullato. */
async function libera(stessa: boolean, nome: string): Promise<boolean> {
  const t = F.timer, el = elapsed(t);
  if (t.phase === 'work' && !stessa && (t.startedAt || t.acc > 0)) {
    const ora = t.name || compito(t.taskId)?.title;
    if (!(await ask('Iniziare la nuova e concludere quella in corso?', `${ora ? `Stai lavorando su "${ora}"` : 'Hai una sessione in corso'} da ${fmtClock(el)}. ${el >= 60 ? 'Salvo questo tempo' : 'È meno di un minuto, quindi non viene salvata'}, poi faccio partire "${nome}".`, 'Concludi e avvia', false))) return false;
    if (F.timer.phase === 'work') tFinish(F.timer.mode === 'stopwatch');
  }
  if (F.timer.phase === 'break') tFinish(false);
  return true;
}
/** Il play fa partire il timer e ti lascia (o ti porta) sulla Dashboard, dove il timer si vede. */
async function parti(stessa: boolean, nome: string, p: Partial<typeof F.timer>) {
  if (!(await libera(stessa, nome))) return;
  if (!stessa) set('timer', { ...F.timer, taskId: undefined, habitId: undefined, projectId: undefined, ...p, name: nome });
  tStart(); nav.go('dash'); toast('Timer partito: ' + nome);
}
export function startOn(task?: Task, b?: Block) {
  const id = task?.id ?? b?.taskId, nome = task?.title || b?.title || 'Focus';
  return parti(id ? F.timer.taskId === id : !F.timer.taskId && F.timer.name === nome, nome, { taskId: id, projectId: task?.projectId ?? b?.projectId });
}
export async function startOnHabit(h: Habit) {
  const stessa = F.timer.phase === 'work' && F.timer.habitId === h.id;
  if (!(await libera(stessa, h.name))) return;
  if (!stessa || !(F.timer.startedAt || F.timer.acc)) preparaAbit(h);
  tStart(); nav.go('dash'); toast('Timer partito: ' + h.name);
}
const startOnProject = (p: Project) => parti(F.timer.projectId === p.id && !F.timer.taskId && !F.timer.habitId, p.name, { projectId: p.id });
/** minuti lavorati oggi su un'abitudine, sommando tutte le volte */
const oggiAbit = (id: string) => F.sessions.filter(x => x.habitId === id && x.date === today()).reduce((a, x) => a + x.sec, 0);

export function SoundsPanel() {
  useStore();
  return <div className="stack" style={{ gap: 10, maxHeight: '65vh', overflowY: 'auto', paddingRight: 6, paddingBottom: 4 }}>{Object.entries(SOUNDS).map(([k, l]) => <div key={k} className="row" style={{ flexWrap: 'nowrap' }}>
    <button className={'btn sm' + (isPlaying(k) ? ' w' : '')} style={{ width: 190, flex: 'none', justifyContent: 'flex-start', whiteSpace: 'nowrap' }} onClick={() => toggleSound(k)} aria-pressed={isPlaying(k)}>{isPlaying(k) ? <Pause size={14} /> : <Play size={14} />}{l}</button>
    <input type="range" min="0" max="1" step="0.05" value={soundVol[k] ?? .5} onChange={e => setVol(k, +e.target.value)} aria-label={'Volume ' + l} className="grow" style={{ minWidth: 0 }} />
  </div>)}<p className="dim" style={{ margin: 0 }}>Suoni generati dall'app: funzionano anche senza internet. Puoi mescolarli.</p></div>;
}

/** un numero di minuti con − e +: si può anche scrivere */
function Minuti({ l, v, set: dai, max, passo = 5, vuoto }: { l: string; v: number | undefined; set: (n: number) => void; max: number; passo?: number; vuoto?: string }) {
  const [t, setT] = useState<string | null>(null), vai = (n: number) => { setT(null); dai(Math.max(1, Math.min(max, Math.round(n)))); };
  return <div className="minu"><span>{l}</span><div><button type="button" className="ib" aria-label={'Meno, ' + l} onClick={() => vai((v || 0) <= passo ? (v || 1) - 1 : Math.ceil((v || 0) / passo) * passo - passo)}><Minus size={16} /></button>
    <input className="inp" inputMode="numeric" value={t ?? (v || '')} placeholder={vuoto} aria-label={l + ', minuti'} onFocus={e => e.target.select()} onChange={e => { const x = e.target.value.replace(/\D/g, '').slice(0, 3); setT(x); if (+x >= 1 && +x <= max) dai(+x); }} onBlur={() => setT(null)} onKeyDown={e => e.key === 'Enter' && (e.target as HTMLElement).blur()} />
    <button type="button" className="ib" aria-label={'Più, ' + l} onClick={() => vai(Math.floor((v || 0) / passo) * passo + passo)}><Plus size={16} /></button></div></div>;
}
const lavoro = (m: number, p?: number | null) => { setCustom(m, p); if (F.timer.mode === 'custom' && F.timer.phase === 'work') tSetDur(m); };
/** La durata a portata di mano, per il Personalizzato e per la Pausa: compare solo a timer fermo. */
function Durata() {
  const s = useStore(), t = s.timer, sola = !!t.sola;
  if (t.startedAt || t.acc > 0 || !(sola || (t.mode === 'custom' && t.phase === 'work'))) return null;
  const m = Math.round(t.total / 60), mia = pausaMia(), pv = mia ? s.settings.modes.custom[1] : pausaAuto(m), scegli = sola ? tPausa : (n: number) => lavoro(n);
  return <div className="durata"><div className="row" style={{ justifyContent: 'center', gap: 18 }}>
      <Minuti l={sola ? 'Pausa' : 'Durata'} v={m} max={sola ? 180 : 720} set={scegli} />
      {!sola && <Minuti l={mia ? 'Pausa' : 'Pausa (automatica)'} v={pv} max={180} passo={1} set={n => setCustom(m, n)} />}</div>
    <div className="row" style={{ justifyContent: 'center', gap: 6 }}>{(sola ? [5, 10, 15, 20, 30] : [20, 30, 45, 60, 90, 120]).map(n => <button key={n} className={'btn sm' + (n === m ? ' w' : '')} onClick={() => scegli(n)}>{fmtMin(n)}</button>)}
      {!sola && mia && <button className="btn sm ghost" onClick={() => setCustom(m, null)}>Pausa automatica ({pausaAuto(m)}m)</button>}</div></div>;
}
/** su cosa stai lavorando: si toglie con la X, si cambia dal pannello Attività */
function Collegato() {
  const s = useStore(), t = s.timer, a = compito(t.taskId), h = s.habits.find(x => x.id === t.habitId), p = proj(t.projectId), via = (x: Partial<typeof t>) => set('timer', { ...F.timer, ...x });
  const V: [string, string, () => void][] = []; if (a) V.push(['Attività', conE(a) + a.title, () => via({ taskId: undefined, name: '' })]); else if (t.name && t.name !== h?.name) V.push(['Nome', t.name, () => via({ name: '' })]);
  if (h) V.push(['Abitudine', conE(h) + h.name, () => via({ habitId: undefined, ...(t.name === h.name && { name: '' }) })]); if (p) V.push(['Progetto', conE(p) + p.name, () => via({ projectId: undefined })]);
  return V.length ? <div className="row colleg">{V.map(([k, l, f]) => <span key={k} className="tag"><span className="dim">{k}</span><span className="clamp">{l}</span><button aria-label={'Togli: ' + l} data-tip="Togli dal timer" onClick={f}><X size={12} /></button></span>)}</div> : null;
}
/** Mette nel timer quello che hai scelto nel pannello Attività, e se vuoi lo fa partire. */
async function nelTimer(p: { name: string; taskId?: string; projectId?: string; habitId?: string }, dur: { min?: number; pausa?: number } | null, avvia: boolean) {
  const x = F.timer, stessa = x.phase === 'work' && (!!p.taskId && x.taskId === p.taskId);
  if (!(await libera(stessa, p.name || 'la nuova sessione'))) return false;
  if (dur?.min && !F.timer.startedAt && !F.timer.acc) { setCustom(dur.min, dur.pausa); tSetMode('custom'); }
  set('timer', { ...F.timer, ...p }); if (avvia) { tStart(); nav.go('dash'); }
  toast(avvia ? 'Timer partito' + (p.name ? ': ' + p.name : '') : 'Pronto nel timer: premi play quando vuoi'); return true;
}
/** Quanto può essere grande l'anello in una finestra, lasciando posto ai tasti. */
const misura = (w: number, h: number) => { const k = Math.max(.5, Math.min(2.2, Math.min(w / 420, h / 560))); return { k, ring: Math.max(110, Math.min(w - 28, h - 96 * k - 30)) }; };
/** «Solo timer»: il timer riempie la finestra com'è, senza cambiarne la misura e senza schermo intero. */
export function SoloTimer({ onExit }: { onExit: () => void }) {
  const [d, setD] = useState([innerWidth, innerHeight]);
  useEffect(() => { const r = () => setD([innerWidth, innerHeight]); addEventListener('resize', r); return () => removeEventListener('resize', r); }, []);
  const { k, ring } = misura(d[0], d[1]);
  return <div className="solo" role="dialog" aria-label="Solo timer"><TimerRing size={ring} /><div style={{ zoom: k } as React.CSSProperties}><TimerControls /></div>
    <button className="ib esci" aria-label="Torna all'app" data-tip="Torna all'app (S o Esc)" onClick={onExit}><X size={18} /></button></div>;
}
/* ---- finestrella: una finestra a parte col timer, sempre sopra le altre dove il browser lo permette ---- */
let mini: { w: Window; el: HTMLElement } | null = null; let miniSet: (n: number) => void = () => { };
export async function apriMini() {
  if (mini && !mini.w.closed) { mini.w.close(); return; }
  try {
    const pip = (window as any).documentPictureInPicture;
    let w: Window | null = null;
    if (pip?.requestWindow) try { w = await pip.requestWindow({ width: 300, height: 380 }); } catch (e) { }
    const sopra = !!w; w ||= window.open('', 'focuslab-mini', 'popup,width=300,height=400');
    if (!w) throw 0;
    w.document.title = 'FocusLab'; w.document.head.querySelectorAll('style,link').forEach(x => x.remove()); w.document.body.innerHTML = '';
    document.querySelectorAll('style,link[rel=stylesheet]').forEach(x => w!.document.head.appendChild(w!.document.importNode(x, true)));
    w.document.documentElement.dataset.tema = 'scuro'; const pal = document.documentElement.dataset.palette; if (pal) w.document.documentElement.dataset.palette = pal; w.document.documentElement.style.background = w.document.body.style.background = 'var(--paper)'; // sempre scura, così non distrae: la sfera resta la stessa
    const el = w.document.createElement('div'); el.style.height = '100%'; w.document.body.appendChild(el);
    mini = { w, el };
    w.addEventListener('keydown', e => { const c = e.key.toLowerCase(); if (c === 't' || c === 'escape') w!.close(); else if (e.code === 'Space' && !(e.target as HTMLElement).closest?.('button')) { e.preventDefault(); F.timer.startedAt ? tPause() : tStart(); } });
    w.addEventListener('pagehide', () => { mini = null; miniSet(Math.random()); }); miniSet(Math.random());
    if (!sopra) toast('Finestrella aperta. In questo browser non resta sempre sopra le altre');
  } catch (e) { toast('Qui la finestrella non si può aprire: prova dal sito con Chrome o Edge, oppure usa «Solo timer»'); }
}
/** Sta in App. Si aggiorna con l'orologio della finestrella, che continua anche quando l'app è nascosta dietro. */
export function MiniHost() {
  const [, s] = useState(0); miniSet = s; const w = mini?.w;
  useEffect(() => { if (!w) return; const f = () => { tCheck(); s(Math.random()); }, i = w.setInterval(f, 500), via = () => w.close(); w.addEventListener('resize', f); addEventListener('pagehide', via); return () => { w.clearInterval(i); w.removeEventListener('resize', f); removeEventListener('pagehide', via); }; }, [w]);
  if (!mini || !w) return null;
  const { k, ring } = misura(w.innerWidth, w.innerHeight);
  return createPortal(<div className="solo"><TimerRing size={ring} /><div style={{ zoom: k } as React.CSSProperties}><TimerControls /></div></div>, mini.el);
}

export function ShieldView({ onExit }: any) {
  const s = useStore(); const [txt, setTxt] = useState('');
  useEffect(() => { setQuiet(true); document.documentElement.requestFullscreen?.().catch(() => { }); return () => { setQuiet(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); }; }, []);
  const add = () => { const v = txt.trim(); if (!v) return; upd('distr', d => [{ id: uid(), text: v, date: today(), ts: Date.now() }, ...d]); setTxt(''); toast('Messo da parte. Lo ritrovi in Note → Distrazioni.', true); };
  return <div className="shield">
    <button className="btn sm ghost" style={{ position: 'absolute', top: 20, right: 20 }} onClick={onExit}><X size={16} />Esci</button>
    {s.settings.sites.length > 0 && <p className="dim" style={{ position: 'absolute', top: 24, left: 24, maxWidth: 360 }}>Oggi stai lontano da: {s.settings.sites.join(', ')}</p>}
    <TimerRing size={Math.min(420, innerHeight * .5)} />
    <TimerControls />
    <div style={{ width: 'min(520px,100%)' }}>
      <div className="row" style={{ flexWrap: 'nowrap' }}><input className="inp" value={txt} onChange={e => setTxt(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder="Ti viene in mente altro? Scrivilo qui e torna al lavoro" /><button className="btn" onClick={add}>Parcheggia</button></div>
    </div>
    <button className="btn sm ghost" onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()}><Maximize size={15} />Schermo intero</button>
  </div>;
}

/* =============================== ATTIVITÀ =============================== */
/** campo vuoto: lo dico e ci porto il cursore, invece di non fare niente */
const manca = (m: string, campo: string) => { toast(m); document.querySelector<HTMLElement>(campo)?.focus(); };
/** I passi di un'attività mentre la modifichi. Quello che stai scrivendo sta in `nuovo`: si salva anche senza Invio. */
function PassiEdit({ v, onChange, nuovo, setNuovo }: { v: Passo[]; onChange: (p: Passo[]) => void; nuovo: string; setNuovo: (s: string) => void }) {
  const add = () => { if (!nuovo.trim()) return; onChange([...v, { id: uid(), t: nuovo.trim() }]); setNuovo(''); };
  return <div className="f"><span>Passi</span>
    {v.map((x, i) => <div key={x.id} className="row" style={{ flexWrap: 'nowrap' }}><button type="button" className={'chk' + (x.done ? ' on' : '')} aria-label={'Passo fatto: ' + x.t} onClick={() => onChange(v.map(y => y.id === x.id ? { ...y, done: !y.done } : y))}>{x.done && <Check size={14} strokeWidth={3} />}</button>
      <input className="inp" style={{ minWidth: 0 }} value={x.t} aria-label={'Passo ' + (i + 1)} onChange={e => onChange(v.map(y => y.id === x.id ? { ...y, t: e.target.value } : y))} /><button type="button" className="ib del" aria-label={'Togli il passo ' + x.t} onClick={() => onChange(v.filter(y => y.id !== x.id))}><X size={15} /></button></div>)}
    <div className="row" style={{ flexWrap: 'nowrap' }}><input className="inp" style={{ minWidth: 0 }} value={nuovo} onChange={e => setNuovo(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} placeholder="Scrivi un passo e premi Invio" aria-label="Nuovo passo" /><button type="button" className="ib" aria-label="Aggiungi passo" onClick={add}><Plus size={16} /></button></div></div>;
}
const spuntaPasso = (t: Task, id: string) => {
  const l = (t.passi || []).map(x => x.id === id ? { ...x, done: !x.done } : x);
  upd('tasks', ts => ts.map(x => x.id === t.id ? { ...x, passi: l } : x));
  if (!t.done && l.every(x => x.done)) toast('Tutti i passi fatti: ora puoi spuntare l\'attività');
};
/** `timer`: dalla Dashboard il pannello serve anche a preparare la sessione (attività già in lista, abitudine, durata, pausa). */
/* ---------- «Inserisci nel Planner»: giorno, ora e durata, da qualunque punto dell'app ---------- */
type Piano = { date: string; start: string; dur: number };
const oraTxt = (m: number) => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
/** il primo posto libero: oggi da adesso (mai prima delle 8), negli altri giorni dalle 9 */
const primoLibero = (d: string, dur: number, list = blocksOn(d)) => { let st = Math.max(toMin(d === today() ? hm(Date.now()) : '09:00'), 8 * 60); st = Math.ceil(st / 15) * 15; for (const b of [...list].sort((a, b) => toMin(a.start) - toMin(b.start))) { if (toMin(b.start) < st + dur && toMin(b.end) > st) st = toMin(b.end); } return st; };
const nuovoPiano = (dur = 50, date = today()): Piano => { let st = primoLibero(date, dur); if (st + dur >= 1440) { date = addDays(date, 1); st = primoLibero(date, dur); } return { date, start: oraTxt(Math.min(st, 1439 - dur)), dur }; };
/** controlla il piano; se non va dice perché. Con `days` guarda le prossime due settimane */
const pianoOk = (p: Piano, days?: number[]) => {
  if (!p.date || !p.start) { toast('Scegli giorno e ora'); return false; }
  if (p.date < today()) { toast('Quel giorno è già passato: scegline un altro'); return false; }
  if (!(p.dur >= 5)) { toast('La durata deve essere di almeno 5 minuti'); return false; }
  const a = toMin(p.start), z = a + p.dur; if (z >= 1440) { toast('Finirebbe dopo mezzanotte: comincia prima o accorcia'); return false; }
  for (const g of days ? range(p.date, addDays(p.date, 13)).filter(x => days.includes(parse(x).getDay())) : [p.date]) { const x = blocksOn(g).find(y => toMin(y.start) < z && toMin(y.end) > a);
    if (x) { toast(`${cap(dayLabel(g, { weekday: 'long', day: 'numeric' }))}: si sovrappone a "${x.title}" (${x.start}–${x.end})`); return false; } }
  return true;
};
/** aggiunge un blocco nuovo: quelli che ci sono già non si toccano */
const pianifica = (p: Piano, b: Partial<Block>, days?: number[]) => {
  const date = days ? range(p.date, addDays(p.date, 6)).find(x => days.includes(parse(x).getDay())) || p.date : p.date;
  upd('blocks', bs => [...bs, { title: '', ...b, id: uid(), date, start: p.start, end: oraTxt(toMin(p.start) + p.dur), ...(days ? { days: [...days].sort(), from: date } : {}) } as Block]);
  toast(`Nel Planner: ${days ? 'ogni settimana' : dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' })} alle ${p.start}`);
};
function PianoCampi({ v, onChange }: { v: Piano; onChange: (p: Piano) => void }) {
  const [mia, setMia] = useState(false); // l'ora l'hai scelta tu: cambiando giorno resta quella
  return <div className="pianoc"><label className="f">Giorno<input className="inp" type="date" min={today()} value={v.date} onChange={e => { const g = e.target.value; onChange({ ...v, date: g, start: mia || !g ? v.start : oraTxt(Math.min(primoLibero(g, v.dur), 1439 - v.dur)) }); }} /></label>
    <label className="f">Ora<input className="inp" type="time" value={v.start} onChange={e => { setMia(true); onChange({ ...v, start: e.target.value }); }} /></label>
    <label className="f">Durata (min)<input className="inp" type="number" min="5" step="5" value={v.dur || ''} onChange={e => onChange({ ...v, dur: Math.round(+e.target.value) || 0 })} /></label></div>;
}
/** la scelta degli avvisi per un blocco solo */
function AvvisiBlocco({ v, onChange }: { v?: number[]; onChange: (v?: number[]) => void }) {
  return <div className="f"><span>Avvisi</span><div className="seg" style={{ alignSelf: 'flex-start' }}><button type="button" className={v ? '' : 'on'} onClick={() => onChange(undefined)}>Come il Planner</button><button type="button" className={v ? 'on' : ''} onClick={() => onChange(v || avvisiPlanner())}>Solo per questo</button></div>
    {v ? <Quando v={v} onChange={onChange} /> : <span className="dim">{cap(elencoAvv(avvisiPlanner()))}</span>}</div>;
}
/** quando quell'attività è già in agenda, da oggi in poi */
const giaMessi = (id?: string) => id ? range(today(), addDays(today(), 13)).flatMap(g => blocksOn(g).filter(b => b.taskId === id)).slice(0, 3) : [];
const GiaMessi = ({ id }: { id?: string }) => { const l = giaMessi(id); return l.length ? <p className="dim" style={{ margin: 0 }}>Già nel Planner: {l.map(b => `${dayLabel(b.date, { weekday: 'short', day: 'numeric', month: 'short' })} ${b.start}`).join(', ')}.</p> : null; };
export function NelPlanner({ b, dur, giorni, nota, onFatto, onClose }: { b: Partial<Block>; dur?: number; /** giorni in cui può ripetersi (abitudini) */ giorni?: number[]; nota?: string; onFatto?: (p: Piano) => void; onClose: () => void }) {
  const [p, setP] = useState(() => nuovoPiano(dur || 50)), [avv, setAvv] = useState<number[] | undefined>(), [rip, setRip] = useState(!!giorni);
  const ok = () => { const days = rip ? giorni : undefined; if (!pianoOk(p, days)) return; onFatto?.(p); pianifica(p, { ...b, avv }, days); onClose(); };
  return <Modal title="Inserisci nel Planner" sub={b.title} onClose={onClose}><div className="stack" style={{ gap: 14, marginTop: 10 }}><GiaMessi id={b.taskId} /><PianoCampi v={p} onChange={setP} />
    {giorni && <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={rip} onChange={e => setRip(e.target.checked)} />{giorni.length > 6 ? 'Ripeti ogni giorno' : 'Ripeti ogni ' + [...giorni].sort((a, z) => (a + 6) % 7 - (z + 6) % 7).map(i => DOWFULL[i]).join(', ')}</label>}
    <Altre c={'Avvisi: ' + elencoAvv(avvisiPlanner())} scritte={[avv && 'avvisi: ' + elencoAvv(avv)]}><AvvisiBlocco v={avv} onChange={setAvv} /></Altre>{nota && <p className="dim" style={{ margin: 0 }}>{nota}</p>}</div>
    <div className="acts"><button className="btn ghost" onClick={onClose}>Annulla</button><button className="btn w" onClick={ok}><CalendarDays size={15} />Inserisci</button></div></Modal>;
}
/** un'attività spostata a un altro giorno non resta tra quelle di oggi */
const attNelPlanner = (t: Task) => ({ b: { title: t.title, desc: t.desc, taskId: t.id, projectId: t.projectId }, dur: t.est, onFatto: (p: Piano) => { if (t.today) upd('tasks', ts => ts.map(x => x.id === t.id ? { ...x, today: p.date } : x)); } });
export function TaskEditor({ task: dato, onClose, defaults = {}, onSaved, timer }: { task?: Task; onClose: () => void; defaults?: Partial<Task>; onSaved?: (id: string) => void; timer?: boolean }) {
  const [task, setTask] = useState(dato), [che, setChe] = useState<'nuova' | 'lista' | 'nome'>('nuova'), st = useStore(), solo = che === 'nome';
  const base = () => F.timer.mode === 'stopwatch' ? undefined : F.settings.modes[F.timer.mode][0];
  const [hab, setHab] = useState(st.timer.habitId || ''), [min, setMin] = useState<number | undefined>(base), [pau, setPau] = useState<number | undefined>(() => F.settings.modes[F.timer.mode]?.[1]), [tocc, setTocc] = useState(false), [ptocc, setPtocc] = useState(false);
  const [d, setD] = useState<Partial<Task>>(task || { priority: 'media', today: today(), ...defaults }), [nuovo, setNuovo] = useState(''), [piano, setPiano] = useState<Piano | null>(null);
  const scegliPiano = (p: Piano | null) => { setPiano(p); setD(x => ({ ...x, today: p ? p.date || x.today : piano && piano.date !== today() ? today() : x.today })); };
  /* «Quando»: niente data, una scadenza (entro quando) oppure un posto preciso nel Planner */
  const [entro, setEntro] = useState(!!d.due), [reg, setReg] = useState(false), quando = piano ? 'ora' : entro ? 'entro' : 'no';
  const scegliQuando = (k: 'no' | 'entro' | 'ora') => { if (k === quando) return; if (k === 'ora') return scegliPiano(nuovoPiano(d.est || 50)); if (piano) scegliPiano(null); setEntro(k === 'entro'); if (k === 'no') setD(x => ({ ...x, due: undefined })); };
  const scritte = [d.desc?.trim() && 'dettagli', d.passi?.length && (d.passi.length === 1 ? '1 passo' : d.passi.length + ' passi'), d.est && 'stima ' + fmtMin(d.est), d.goalId && 'obiettivo'];
  const save = (chiudi = true): string | undefined => {
    if (!d.title?.trim()) { toast(che === 'lista' && !task ? 'Scegli prima un\'attività dalla lista' : 'Scrivi il nome dell\'attività'); return; }
    if (piano && !pianoOk(piano)) return;
    let id = task?.id;
    const clean = { title: d.title!.trim(), desc: d.desc?.trim() || undefined, emoji: d.emoji, passi: (p => p.length ? p : undefined)([...(d.passi || []), ...(nuovo.trim() ? [{ id: uid(), t: nuovo.trim() }] : [])].filter(x => x.t.trim())) };
    // nome ed emoji valgono per tutte le volte che l'hai fatta: altrimenti la riga si spezzerebbe in due
    if (task) { const k = chiaveT(task); upd('tasks', ts => ts.map(x => x.id === task.id ? { ...x, ...d, ...clean } as Task : chiaveT(x) === k ? { ...x, title: clean.title, emoji: clean.emoji } : x)); onSaved?.(task.id); }
    else { id = uid(); upd('tasks', ts => [...ts, { id, done: false, order: nextOrder(), created: today(), priority: 'media', ...d, ...clean } as Task]); onSaved?.(id!); }
    if (piano) { pianifica(piano, { title: clean.title, desc: clean.desc, taskId: id, projectId: d.projectId }); setPiano(null); }
    if (chiudi) onClose(); return id;
  };
  const metti = async (avvia: boolean) => {
    if (che === 'lista' && !task) return void toast('Scegli prima un\'attività dalla lista');
    const id = solo ? undefined : save(false); if (!solo && !id) return; if (!solo && !task) { setTask(F.tasks.find(x => x.id === id)); setChe('lista'); }
    if (await nelTimer({ name: d.title?.trim() || '', taskId: id, projectId: d.projectId, habitId: hab || undefined }, tocc && min ? { min, pausa: ptocc ? pau : undefined } : null, avvia)) onClose();
  };
  const cambia = (x: typeof che) => { setChe(x); setTask(undefined); setPiano(null); setEntro(false); setD({ priority: 'media', today: today(), ...(x === 'nuova' ? defaults : {}), ...(x === 'nome' ? { title: F.timer.taskId ? '' : F.timer.name, projectId: F.timer.projectId } : {}) }); };
  /* il timer si regola già dalla Dashboard: qui sta dietro un «+» piccolo */
  const cartaT = <div className="card2 stack" style={{ gap: 12 }}><div className="row" style={{ gap: 8 }}><Clock size={16} /><b className="grow">Timer</b><button type="button" className="ib" aria-label="Chiudi le impostazioni del timer" onClick={() => setReg(false)}><X size={16} /></button></div>
        <div className="row" style={{ gap: 18, alignItems: 'flex-end' }}><Minuti l="Durata" v={min} vuoto="∞" max={720} set={n => { setMin(n); setTocc(true); if (!ptocc) setPau(pausaAuto(n)); }} /><Minuti l={ptocc ? 'Pausa' : 'Pausa (automatica)'} v={pau} passo={1} max={180} set={n => { setPau(n); setPtocc(true); setTocc(true); if (!min) setMin(25); }} /></div>
        <p className="dim" style={{ margin: 0 }}>{tocc ? 'Con una durata scelta da te il timer passa a Personalizzato.' : `Resta la modalità ${MODES[st.timer.mode]?.l}, se non cambi la durata.`}</p>
        <label className="f">Abitudine<select className="inp" value={hab} onChange={e => { const h = F.habits.find(x => x.id === e.target.value); setHab(e.target.value); if (h) { if (!d.projectId && progettoDi(h)) setD({ ...d, projectId: progettoDi(h) }); if (h.min) { setMin(h.min); setPau(pausaAuto(h.min)); setTocc(true); } } }}><option value="">Nessuna abitudine</option>{st.habits.map(h => <option key={h.id} value={h.id}>{conE(h)}{h.name}</option>)}</select></label>
        <div className="row"><label className="row" style={{ gap: 6 }}><input type="checkbox" checked={st.settings.autoBreak} onChange={e => upd('settings', x => ({ ...x, autoBreak: e.target.checked }))} />Avvia la pausa da sola</label>
          <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={st.settings.autoNext} onChange={e => upd('settings', x => ({ ...x, autoNext: e.target.checked }))} />Riparti dopo la pausa</label></div></div>;
  const carta = reg ? cartaT : <button type="button" className="btn sm" style={{ alignSelf: 'flex-start' }} aria-expanded={false} onClick={() => setReg(true)}><Plus size={14} />Imposta timer</button>;
  const quandoB = <>
      <div className="f"><span>Quando</span><div className="seg" style={{ alignSelf: 'flex-start' }}>{([['no', 'Senza data'], ['entro', 'Scadenza'], ['ora', 'Nel Planner']] as const).map(([k, l]) => <button key={k} type="button" className={quando === k ? 'on' : ''} aria-pressed={quando === k} onClick={() => scegliQuando(k)}>{l}</button>)}</div></div>
      {quando === 'entro' && <label className="f">Hai tempo fino a<input className="inp" type="date" style={{ maxWidth: 220 }} value={d.due || ''} onChange={e => setD({ ...d, due: e.target.value || undefined })} /></label>}
      {piano && <><PianoCampi v={piano} onChange={scegliPiano} /><p className="dim" style={{ margin: 0 }}>Entra in agenda quando salvi. Avvisi: {elencoAvv(avvisiPlanner())}.{d.due ? ` La scadenza resta il ${dayLabel(d.due, { day: 'numeric', month: 'long' })}.` : ''}</p></>}
      <GiaMessi id={task?.id} />
      <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={d.today === today()} onChange={e => setD({ ...d, today: e.target.checked ? today() : undefined })} />Da fare oggi</label>
  </>;
  return <Modal wide={timer} title={timer ? 'Attività e timer' : task ? 'Modifica attività' : 'Nuova attività'} onClose={onClose}>
    <div className="stack" style={{ gap: 12, marginTop: 10 }}>
      {timer && <div className="seg" style={{ alignSelf: 'flex-start' }}>{([['nuova', 'Nuova attività'], ['lista', 'Già in lista'], ['nome', 'Solo un nome']] as const).map(([k, l]) => <button key={k} className={che === k ? 'on' : ''} onClick={() => che !== k && cambia(k)}>{l}</button>)}</div>}
      {che === 'lista' && <label className="f">Quale<select className="inp" value={task?.id || ''} onChange={e => { const k = F.tasks.find(x => x.id === e.target.value); setTask(k); setPiano(null); if (k) { setD(k); setEntro(!!k.due); } }}><option value="">Scegli un'attività…</option>{st.tasks.filter(x => !x.done).sort(sortTasks).map(x => <option key={x.id} value={x.id}>{conE(x)}{x.title.length > 60 ? x.title.slice(0, 60) + '…' : x.title}</option>)}</select></label>}
      {solo ? <><label className="f">Nome della sessione (facoltativo)<input className="inp" maxLength={120} value={d.title || ''} placeholder="es. Scrivere il post" onChange={e => setD({ ...d, title: e.target.value })} /></label>
        <label className="f">Progetto<ProjSel value={d.projectId} onChange={(v: string) => setD({ ...d, projectId: v })} /></label>{carta}</> : che === 'lista' && !task ? null : <>
      <div className="nomee"><label className="f">Emoji<EmojiInp value={d.emoji} onChange={v => setD({ ...d, emoji: v })} /></label>
        <label className="f">Cosa devi fare<textarea className="inp" rows={2} autoFocus value={d.title || ''} onChange={e => setD({ ...d, title: e.target.value })} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), save())} /></label></div>
      {quandoB}
      <div className="g2" style={{ gap: 12 }}>
        <label className="f">Priorità<select className="inp" value={d.priority} onChange={e => setD({ ...d, priority: e.target.value as Prio })}><option value="alta">Alta</option><option value="media">Media</option><option value="bassa">Bassa</option></select></label>
        <label className="f">Progetto<ProjSel value={d.projectId} onChange={(v: string) => setD({ ...d, projectId: v })} /></label></div>
      <Altre c="Dettagli, passi, tempo stimato, obiettivo" scritte={scritte}>
      <label className="f">Dettagli<textarea className="inp" rows={3} value={d.desc || ''} placeholder="Come va fatta, cosa serve, link… Lo rileggi quando ci metti mano." onChange={e => setD({ ...d, desc: e.target.value })} /></label>
      <PassiEdit v={d.passi || []} onChange={passi => setD({ ...d, passi })} nuovo={nuovo} setNuovo={setNuovo} />
      <div className="g2" style={{ gap: 12 }}>
        <label className="f">Tempo stimato (min)<input className="inp" type="number" min="0" step="5" value={d.est || ''} onChange={e => setD({ ...d, est: +e.target.value || undefined })} /></label>
        <label className="f">Obiettivo<select className="inp" value={d.goalId || ''} onChange={e => setD({ ...d, goalId: e.target.value || undefined })}><option value="">Nessuno</option>{F.goals.map(g => <option key={g.id} value={g.id}>{conE(g)}{g.name}</option>)}</select></label></div></Altre>
      {timer && carta}
      </>}
    </div>
    <div className="acts">{task && <button className="btn ghost danger" style={{ marginRight: 'auto' }} onClick={async () => { if (await ask('Eliminare l\'attività?', task.title, 'Elimina')) { upd('tasks', ts => ts.filter(x => x.id !== task.id)); onClose(); } }}><Trash2 size={15} />Elimina</button>}
      <button className="btn ghost" onClick={onClose}>Annulla</button>{!solo && <button className={'btn' + (timer ? '' : ' w')} onClick={() => save()}>Salva</button>}
      {timer && <><button className="btn" onClick={() => metti(false)}>Metti nel timer</button><button className="btn w" onClick={() => metti(true)}><Play size={15} />Avvia</button></>}</div>
  </Modal>;
}
export function toggleTask(t: Task) {
  // Togliendo la spunta sto correggendo un errore, non ricominciando: cancello quella volta, così non risulta
  // fatta due volte. Per rifarla davvero c'è "Rifalla".
  upd('tasks', ts => ts.map(x => x.id === t.id ? {
    ...x, done: !x.done, doneAt: !x.done ? today() : undefined,
    doneLog: !x.done ? [...(x.doneLog || []), Date.now()] : (x.doneLog || []).slice(0, -1),
  } : x));
  if (!t.done && t.today === today() && !F.tasks.some(x => !x.done && x.today === today())) setTimeout(() => festa(innerWidth / 2, innerHeight * .4, 80), 250);
  if (!t.done) { const n = tempiDi(t).volte; toast(n > 1 ? `Fatto ✓ · ${n} volte in tutto` : 'Fatto ✓'); }
}
/** Rifare un'attività già fatta: quella finita resta salvata, intatta, e ne nasce una copia da fare oggi.
 *  Nelle liste le vedi come una riga sola. */
export function repeatTask(t: Task) {
  if (F.tasks.some(x => !x.done && chiaveT(x) === chiaveT(t))) return toast('È già tra quelle da fare');
  upd('tasks', ts => [...ts, {
    id: uid(), title: t.title, emoji: t.emoji, desc: t.desc, projectId: t.projectId, goalId: t.goalId, priority: t.priority,
    est: t.est, passi: t.passi?.map(x => ({ id: x.id, t: x.t })), today: today(), done: false, order: nextOrder(), created: today(), repeatOf: t.repeatOf || t.id,
  } as Task]);
  toast('Di nuovo da fare oggi. Le volte già fatte restano contate ✓');
}
const min0 = (sec: number) => fmtMin(sec / 60);
/** i due valori sempre in vista su ogni riga: focus e pausa */
const Chips = ({ v }: { v: { lavoro: number; pausa: number | null; sessioni: Session[] } }) => <>
  <span>{min0(v.lavoro)} focus</span>
  <span data-tip={v.pausa === null && v.sessioni.length ? 'Pausa non registrata' : undefined}>{v.pausa === null ? (v.sessioni.length ? '—' : '0m') : min0(v.pausa)} pausa</span></>;
/** Quello che si apre con la freccetta: per ogni sessione la data, quando eri in focus e quando in pausa; in fondo quando l'hai completata. */
function Dettagli({ v, children }: { v: { sessioni: Session[]; volte: number; quando: Volta[] }; children?: React.ReactNode }) {
  return <div className="fd">{children}
    {v.sessioni.map(x => { const o = fasce(x); return <div key={x.id} className="fs">
      <div className="row" style={{ gap: 8 }}><b>{cap(dayLabel(x.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</b><span className="tag">{MODES[x.mode]?.l || x.mode}</span>{x.rating ? <span className="dim">voto {x.rating}/5</span> : null}
        <button className="ib del" aria-label="Elimina sessione" data-tip="Elimina questa sessione" onClick={async () => { if (await ask('Eliminare questa sessione?', 'Il tempo verrà tolto dalle statistiche.', 'Elimina')) setSessions(F.sessions.filter(y => y.id !== x.id), [x.date]); }}><Trash2 size={14} /></button></div>
      <div className="fas"><span>Focus</span><b>{min0(x.sec)}</b><span>{o.focus}</span>
        <span>Pausa</span><b>{x.pausa === undefined ? '—' : min0(x.pausa)}</b><span>{o.pausa || (x.pausa === undefined ? 'non registrata' : x.pausa ? 'ora non registrata' : 'nessuna')}</span></div></div>; })}
    {!v.sessioni.length && <span className="dim">Nessuna sessione cronometrata.</span>}
    <span className="dim">{v.volte ? `Fatta ${v.volte} ${v.volte === 1 ? 'volta' : 'volte'}: ${v.quando.length > 10 ? 'le ultime ' : ''}${v.quando.slice(-10).map(voltaTxt).join(', ')}` : 'Non ancora completata'}</span></div>;
}
/** Una riga per attività, come in «Fatto questa settimana». `days` limita focus e pausa a quei giorni; senza, vale il totale di sempre. */
export function TaskList({ tasks: lista, days, compact = false, empty = 'Nessuna attività.' }: { tasks: Task[]; days?: string[]; compact?: boolean; empty?: React.ReactNode }) {
  const st = useStore(); const [edit, setEdit] = useState<Task | null>(null), [pia, setPia] = useState<Task | null>(null), [open, setOpen] = useState<string | null>(null), [drag, setDrag] = useState<string | null>(null), [over, setOver] = useState<string | null>(null);
  const tasks = useMemo(() => raggruppa(lista), [lista]);
  const worked = useMemo(() => workedSet(today()), [st.sessions.length, st.timer.taskId, st.timer.startedAt, st.timer.acc]);
  const drop = (target: string) => {
    if (!drag || drag === target) return; const ids = tasks.map(t => t.id).filter(i => i !== drag); ids.splice(ids.indexOf(target), 0, drag);
    const base = Math.min(...tasks.map(t => t.order)); upd('tasks', ts => ts.map(x => ids.includes(x.id) ? { ...x, order: base + ids.indexOf(x.id) } : x));
  };
  if (!tasks.length) return <p className="empty">{empty}</p>;
  return <>
    <ul className="fatti">{tasks.map(t => { const p = proj(t.projectId), late = !t.done && t.due && t.due < today(), v = tempiDi(t, days), ap = open === t.id, corso = isCorso(t, worked);
      return <li key={t.id} className={'fatto att' + (t.done ? ' done' : '') + (drag === t.id ? ' drag' : '') + (over === t.id ? ' over' : '')} style={{ '--c': PRIO[t.priority] } as React.CSSProperties}
        draggable={!compact} onDragStart={() => setDrag(t.id)} onDragEnd={() => { setDrag(null); setOver(null); }} onDragOver={e => { e.preventDefault(); setOver(t.id); }} onDrop={() => { drop(t.id); setOver(null); }}>
        <div className="fh">
          {!compact && <span className="grip" data-tip="Trascina per riordinare"><GripVertical size={16} /></span>}
          <button className={'chk' + (t.done ? ' on' : '')} aria-label={t.done ? 'Segna da fare' : 'Segna come fatta'} onClick={() => toggleTask(t)}>{t.done && <Check size={14} strokeWidth={3} />}</button>
          <button className="nm" aria-expanded={ap} onClick={() => setOpen(ap ? null : t.id)}><span className="nt"><span>{conE(t)}{t.title}</span></span>
            <small>{corso && <span style={{ color: 'var(--s-focus)', fontWeight: 600 }}>In corso</span>}{late && <span className="rosso">Scaduta il {dayLabel(t.due!, { day: 'numeric', month: 'short' })}</span>}<Chips v={v} />{t.passi?.length ? <span>{t.passi.filter(x => x.done).length} di {t.passi.length} passi</span> : null}{p && !compact && <span><i className="dot" style={{ background: p.color }} />{p.name}</span>}</small></button>
          <span className="az">{!t.done ? <button className="ib via1" data-tip="Avvia il timer" aria-label={'Avvia il timer su ' + t.title} onClick={() => startOn(t)}><Play size={15} /></button>
            : <button className="ib" data-tip="Rifalla: torna tra quelle da fare" aria-label="Rifalla" onClick={() => repeatTask(t)}><RotateCcw size={15} /></button>}
            {!t.done && !compact && <button className="ib solopc" data-tip="Inserisci nel Planner" aria-label={'Inserisci nel Planner: ' + t.title} onClick={() => setPia(t)}><CalendarDays size={15} /></button>}
            <button className="ib" aria-label={ap ? 'Chiudi dettagli' : 'Apri dettagli'} onClick={() => setOpen(ap ? null : t.id)}><ChevronDown size={16} className={'chev' + (ap ? ' up' : '')} /></button></span>
        </div>
        {ap && <Dettagli v={v}>
          {t.desc && <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{t.desc}</p>}
          {t.passi?.length ? <div className="passi">{t.passi.map(x => <button key={x.id} aria-pressed={!!x.done} onClick={() => spuntaPasso(t, x.id)}><span className={'chk' + (x.done ? ' on' : '')}>{x.done && <Check size={14} strokeWidth={3} />}</span><span className={x.done ? 'via' : ''}>{x.t}</span></button>)}</div> : null}
          <div className="row" style={{ gap: 6 }}><span className="tag">priorità {t.priority}</span>{p && <button className="tag" data-tip="Vai ai progetti" onClick={() => nav.go('projects')}><span className="dot" style={{ background: p.color }} />{conE(p)}{p.name}</button>}{t.goalId && F.goals.some(g => g.id === t.goalId) && <button className="tag" data-tip="Vai agli obiettivi" onClick={() => nav.go('goals')}><Target size={12} />{F.goals.find(g => g.id === t.goalId)!.name}</button>}
            {t.due && <span className="tag" style={late ? { background: 'var(--red)', color: 'var(--dark)' } : undefined}>{late ? 'scaduta ' : 'entro '}{dayLabel(t.due, { day: 'numeric', month: 'short' })}</span>}
            {t.est ? <span className="tag">stima {fmtMin(t.est)}</span> : null}{!t.done && t.today && t.today > today() ? <span className="tag">per {dayLabel(t.today)}</span> : null}<span className="row" style={{ gap: 6, marginLeft: 'auto' }}>{!t.done && <button className="btn sm" aria-label="Inserisci nel Planner" onClick={() => setPia(t)}><CalendarDays size={14} />Planner</button>}<button className="btn sm" aria-label="Modifica" onClick={() => setEdit(t)}><Pencil size={14} />Modifica</button></span></div></Dettagli>}
      </li>; })}</ul>
    {pia && <NelPlanner {...attNelPlanner(pia)} onClose={() => setPia(null)} />}
    {edit && <TaskEditor task={edit} onClose={() => setEdit(null)} />}
  </>;
}
export function QuickAdd({ defaults = {}, placeholder = 'Aggiungi un\'attività…', timer }: { defaults?: Partial<Task>; placeholder?: string; timer?: boolean }) {
  const [v, setV] = useState(''), [p, setP] = useState<Prio>('media'), [more, setMore] = useState(false), [salta, setSalta] = useState<Pezzo[]>([]);
  useStore(); const c = leggi(v, salta), scrivi = (x: string) => { setV(x); if (!x.trim()) setSalta([]); };
  const add = () => { if (!v.trim()) return manca('Scrivi prima il nome dell\'attività', '[aria-label="Nuova attività"]'); upd('tasks', ts => [...ts, { id: uid(), priority: p, done: false, order: nextOrder(), created: today(), today: today(), ...defaults, ...campiDi(c) } as Task]); if (c.due) toast('Aggiunta, entro ' + dayLabel(c.due)); scrivi(''); };
  return <div style={{ marginBottom: 12 }}><div className="qa">
    {/* la barra si stringe quanto serve, il menu della priorita resta largo abbastanza da leggere la parola intera */}
    <input className="inp" style={{ flex: '1 1 0', minWidth: 0 }} value={v} onChange={e => scrivi(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} data-tip="Puoi scrivere anche quando, priorità, durata e #progetto: «Studiare domani alta 45m»" placeholder={placeholder} aria-label="Nuova attività" />
    <select className="inp" value={p} onChange={e => setP(e.target.value as Prio)} aria-label="Priorità"><option value="alta">Alta</option><option value="media">Media</option><option value="bassa">Bassa</option></select>
    <button className="ib" data-tip={timer ? 'Opzioni: dettagli, durata del timer, abitudine, attività già in lista' : 'Più dettagli (scadenza, stima, progetto)'} aria-label={timer ? 'Opzioni' : 'Più dettagli'} onClick={() => setMore(true)}><SlidersHorizontal size={16} /></button>
    <button className="piu" data-tip="Aggiungi" aria-label="Aggiungi attività" onClick={add}><Plus size={18} /></button>
    {more && <TaskEditor timer={timer} onClose={() => setMore(false)} onSaved={() => scrivi('')} defaults={{ ...defaults, priority: p, ...campiDi(c) }} />}</div>
    {c.pezzi.length > 0 && <div className="row capito"><span className="dim">Ho capito:</span>{c.pezzi.map(x => <button key={x.k} className="tag" aria-label={'Lascia nel titolo: ' + x.l} data-tip="Tocca per lasciarlo nel titolo" onClick={() => setSalta([...salta, x.k])}>{x.l}<X size={11} /></button>)}</div>}
  </div>;
}
/** Filtro per priorita: A alta, M media, B bassa. E lo stesso in Dashboard e in Attivita, cosi quello che scegli
 *  da una parte vale anche dall'altra. Nessuna lettera accesa = le mostro tutte. */
export function PrioFilter() {
  const s = useStore(); const f = s.settings.prioF || [];
  return <div className="seg mini" aria-label="Filtra per priorita">
    {(['alta', 'media', 'bassa'] as Prio[]).map(p => <button key={p} className={f.includes(p) ? 'on' : ''}
      style={f.includes(p) ? { background: PRIO[p], color: 'var(--dark)' } : { color: PRIO[p] }}
      data-tip={'Solo priorita ' + p} aria-pressed={f.includes(p)} onClick={() => prioToggle(p)}>{p[0].toUpperCase()}</button>)}
  </div>;
}
/** progetto da cui arrivi: Attività si apre già filtrata su quello */
let daProg: string | undefined;
export function TasksPage() {
  const s = useStore(); const [tab, setTab] = useState(daProg ? 'tutte' : 'oggi'), [pf, setPf] = useState<string | undefined>(daProg), [q, setQ] = useState(''), [chiudi, setChiudi] = useState(false), [filtri, setFiltri] = useState(false);
  const wOggi = useMemo(() => workedSet(today()), [s.sessions.length, s.timer.taskId, s.timer.startedAt, s.timer.acc]);
  useEffect(() => { daProg = undefined; }, []);
  const plan = useMemo(() => plannedOn(), [s.blocks]);
  const inOggi = (t: Task) => isToday(t) || isCorso(t, wOggi) || plan.has(t.id);
  let list = s.tasks.filter(t => tab === 'oggi' ? inOggi(t) : tab === 'fatte' ? t.done : !t.done);
  if (pf) list = list.filter(t => t.projectId === pf);
  list = list.filter(prioPass);
  if (q) list = list.filter(t => (t.title + ' ' + (t.desc || '')).toLowerCase().includes(q.toLowerCase()));
  list = [...list].sort(tab === 'fatte' ? (a, b) => (doneDays(b).slice(-1)[0] || '').localeCompare(doneDays(a).slice(-1)[0] || '') : sortTasks);
  const td = raggruppa(s.tasks.filter(inOggi)), pct = td.length ? Math.round(td.filter(t => t.done).length / td.length * 100) : 0;
  const est = td.filter(t => !t.done).reduce((a, t) => a + (t.est || 0), 0);
  return <div className="page">
    <div className="row"><div className="grow"><Tit1 ic={ListChecks}>Attività</Tit1><p className="sub">Oggi completato al {pct}%{est ? ` · restano circa ${fmtMin(est)} di lavoro stimato` : ''}.</p></div><button className="btn" onClick={() => setChiudi(true)}><MoonStar size={16} />Chiudi la giornata</button></div>
    {chiudi && <ChiudiGiornata onClose={() => setChiudi(false)} />}
    <div className="card">
      <div className="row" style={{ marginBottom: 16 }}>
        <div className="seg">{[['oggi', 'Oggi'], ['tutte', 'Da fare'], ['fatte', 'Completate']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
        <input className="inp grow cercaT" placeholder="Cerca…" value={q} onChange={e => setQ(e.target.value)} aria-label="Cerca attività" />
        <button className={'ib' + (filtri || pf || s.settings.prioF?.length ? ' acceso' : '')} aria-label="Filtri" data-tip="Filtra per priorità o progetto" aria-expanded={filtri} onClick={() => setFiltri(!filtri)}><ListFilter size={17} /></button>
      </div>
      {(filtri || pf || !!s.settings.prioF?.length) && <div className="row" style={{ marginBottom: 14 }}><PrioFilter /><div style={{ width: 200 }}><ProjSel value={pf} onChange={setPf} none="Tutti i progetti" /></div></div>}
      {tab === 'oggi' && <div className="bar" style={{ marginBottom: 16 }}><i style={{ width: pct + '%' }} /></div>}
      {tab !== 'fatte' && <QuickAdd defaults={{ projectId: pf, today: tab === 'oggi' ? today() : undefined }} />}
      <TaskList tasks={list} days={tab === 'oggi' ? [today()] : undefined} empty={tab === 'oggi' ? 'Niente per oggi. Scrivi qui sopra le 3 cose più importanti.' : 'Nessuna attività qui.'} />
    </div>
  </div>;
}

/* =============================== PROGETTI =============================== */
/** Eliminare un progetto o un obiettivo, dalla scheda o dalla finestra: chiedo sempre conferma. Vero se l'hai eliminato. */
const viaProgetto = async (p: Project) => { if (!(await ask(`Eliminare il progetto «${p.name}»?`, 'Le attività e le sessioni restano, ma senza progetto. Se ti serve ancora per le statistiche, archivialo.', 'Elimina'))) return false;
  upd('projects', ps => ps.filter(x => x.id !== p.id)); upd('tasks', ts => ts.map(t => t.projectId === p.id ? { ...t, projectId: undefined } : t)); toast('Progetto eliminato'); return true; };
const viaObiettivo = async (g: Goal) => { if (!(await ask(`Eliminare l'obiettivo «${g.name}»?`, 'Le attività e le ore già fatte restano. Non si può annullare.', 'Elimina'))) return false;
  upd('goals', gs => gs.filter(x => x.id !== g.id)); toast('Obiettivo eliminato'); return true; };
function ProjectEditor({ p, onClose }: { p?: Project; onClose: () => void }) {
  const [d, setD] = useState<Partial<Project>>(p || { color: coloreLibero(), targetH: 20, desc: '' });
  const save = () => { if (!d.name?.trim()) return toast('Dai un nome al progetto'); if (d.wMin && d.wMax && d.wMin > d.wMax) return toast('Le ore minime a settimana superano le massime'); p ? upd('projects', ps => ps.map(x => x.id === p.id ? { ...x, ...d } as Project : x)) : upd('projects', ps => [...ps, { id: uid(), name: '', desc: '', targetH: 0, color: COLORS[0], ...d } as Project]); onClose(); };
  return <Modal title={p ? 'Modifica progetto' : 'Nuovo progetto'} onClose={onClose}>
    <div className="stack" style={{ gap: 12, marginTop: 10 }}>
      <div className="nomee"><label className="f">Emoji<EmojiInp value={d.emoji} onChange={v => setD({ ...d, emoji: v })} /></label>
        <label className="f">Nome<input className="inp" autoFocus value={d.name || ''} onChange={e => setD({ ...d, name: e.target.value })} maxLength={60} /></label></div>
      <label className="f">Obiettivo (ore)<input className="inp" type="number" min="0" style={{ maxWidth: 220 }} value={d.targetH || ''} onChange={e => setD({ ...d, targetH: +e.target.value })} /></label>
      <div className="f" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><span className="mut" style={{ fontSize: 14, fontWeight: 500 }}>Colore</span><div className="row">{COLORS.map(c => <button key={c} aria-label={'Colore ' + c} onClick={() => setD({ ...d, color: c })} style={{ width: 32, height: 32, borderRadius: '50%', background: c, border: '2px solid var(--line)', boxShadow: d.color === c ? '0 0 0 3px var(--ink)' : 'none' }} />)}</div></div>
      <Altre c="Descrizione, scadenza, ore a settimana" scritte={[d.desc?.trim() && 'descrizione', d.deadline && 'scadenza', (d.wMin || d.wMax) && 'ore a settimana']}>
      <label className="f">Descrizione<textarea className="inp" rows={2} value={d.desc} onChange={e => setD({ ...d, desc: e.target.value })} /></label>
      <div className="g2"><label className="f">Scadenza<input className="inp" type="date" value={d.deadline || ''} onChange={e => setD({ ...d, deadline: e.target.value || undefined })} /></label>
        <label className="f">Minimo a settimana (ore)<input className="inp" type="number" min="0" step="0.5" value={d.wMin || ''} placeholder="nessuno" onChange={e => setD({ ...d, wMin: +e.target.value || undefined })} /></label>
        <label className="f">Massimo a settimana (ore)<input className="inp" type="number" min="0" step="0.5" value={d.wMax || ''} placeholder="nessuno" onChange={e => setD({ ...d, wMax: +e.target.value || undefined })} /></label></div>
      <p className="dim" style={{ margin: 0 }}>Ti avviso se in settimana resta indietro o prende troppo spazio.</p></Altre>
    </div>
    <div className="acts">{p && <button className="btn ghost danger" style={{ marginRight: 'auto' }} onClick={async () => { if (await viaProgetto(p)) onClose(); }}><Trash2 size={15} />Elimina</button>}
      {p && <button className="btn ghost" onClick={() => { upd('projects', ps => ps.map(x => x.id === p.id ? { ...x, archived: !x.archived } : x)); toast(p.archived ? 'Progetto riattivato' : 'Archiviato: resta nelle statistiche, sparisce dagli elenchi'); onClose(); }}><Archive size={15} />{p.archived ? 'Riattiva' : 'Archivia'}</button>}
      <button className="btn ghost" onClick={onClose}>Annulla</button><button className="btn w" onClick={save}>Salva</button></div>
  </Modal>;
}
export function ProjectsPage() {
  const s = useStore(); const [ed, setEd] = useState<Project | null | 0>(0), [open, setOpen] = useState<Project | null>(null), [showArch, setShowArch] = useState(false);
  const live = s.projects.filter(p => !p.archived), arch = s.projects.filter(p => p.archived);
  const card = (p: Project) => { const h = projHours(p.id), pc = projPct(p.id), n = s.tasks.filter(t => t.projectId === p.id && !t.done).length, bu = p.archived ? null : budget(p);
    return <div key={p.id} className="card hov" style={{ cursor: 'pointer', opacity: p.archived ? .72 : 1 }} onClick={() => setOpen(p)}>
      <div className="ch"><span className="dot" style={{ background: p.color, width: 12, height: 12 }} /><h2 style={{ minWidth: 0 }}><Txt>{conE(p) + p.name}</Txt></h2><span className="r">{p.archived && <span className="tag">archiviato</span>}<button className="ib" aria-label={'Modifica progetto: ' + p.name} data-tip="Modifica" onClick={e => { e.stopPropagation(); setEd(p); }}><Pencil size={15} /></button><button className="ib del" aria-label={'Elimina progetto: ' + p.name} data-tip="Elimina" onClick={e => { e.stopPropagation(); viaProgetto(p); }}><Trash2 size={15} /></button></span></div>
      {p.desc && <Txt className="mut" style={{ marginBottom: 12, fontSize: 14 }}>{p.desc}</Txt>}
      <div className="row" style={{ alignItems: 'baseline', marginTop: 8 }}><span className="mid">{h.toFixed(1)}h</span><span className="mut">{p.targetH ? `di ${p.targetH}h` : 'dedicate'}</span></div>
      {p.targetH > 0 && <div className="bar" style={{ margin: '8px 0 14px' }}><i style={{ width: Math.min(100, h / p.targetH * 100) + '%' }} /></div>}
      {bu && <div className={'bud ' + bu.stato}><span className="grow"><b>{fmtMin(bu.ore * 60)}</b> questa settimana <span className="dim">({bu.lim})</span></span><b>{bu.txt}</b></div>}
      <div className="row dim"><button className="lnk" style={{ fontWeight: 600 }} aria-label={'Attività di ' + p.name} onClick={() => { daProg = p.id; nav.go('tasks'); }}>{n} attività da fare</button><span>·</span><span>{pc}% completate</span>{p.deadline && <><span>·</span><span>entro {dayLabel(p.deadline, { day: 'numeric', month: 'short' })}</span></>}</div>
    </div>; };
  return <div className="page">
    <div className="row"><div className="grow"><Tit1 ic={FolderKanban}>Progetti</Tit1><p className="sub">Ore dedicate (dalle sessioni) e completamento (dalle attività), per ogni progetto.</p></div><button className="btn w" onClick={() => setEd(null)}><Plus size={16} />Nuovo progetto</button></div>
    {live.length ? <div className="g3">{live.map(card)}</div>
      : <div className="card"><p className="empty">{arch.length ? 'Nessun progetto attivo: li hai archiviati tutti.' : 'Nessun progetto. Creane uno per vedere quante ore ci dedichi (es. Il mio sito, Esame di storia).'}</p></div>}
    {arch.length > 0 && <div style={{ marginTop: 20 }}>
      <button className="btn sm" onClick={() => setShowArch(!showArch)}><Archive size={15} />Archiviati ({arch.length}){showArch ? ' — nascondi' : ''}</button>
      {showArch && <><p className="dim" style={{ margin: '10px 0' }}>Restano nelle statistiche e nelle sessioni passate, ma non compaiono più quando scegli un progetto.</p><div className="g3">{arch.map(card)}</div></>}
    </div>}
    {ed !== 0 && <ProjectEditor p={ed || undefined} onClose={() => setEd(0)} />}
    {open && <Modal wide title={conE(open) + open.name} sub={open.desc} onClose={() => setOpen(null)}>
      <div className="row" style={{ margin: '6px 0 14px' }}><span className="tag">{projHours(open.id).toFixed(1)}h dedicate</span><span className="tag">{projPct(open.id)}% attività</span><button className="btn sm" style={{ marginLeft: 'auto' }} onClick={() => { const x = open; setOpen(null); startOnProject(x); }}><Play size={14} />Focus su questo progetto</button></div>
      <QuickAdd defaults={{ projectId: open.id, today: undefined }} placeholder="Aggiungi un'attività al progetto" />
      <TaskList tasks={s.tasks.filter(t => t.projectId === open.id).sort(sortTasks)} empty="Nessuna attività in questo progetto." />
    </Modal>}
  </div>;
}

/* =============================== PLANNER =============================== */
const DOW = ['Do', 'Lu', 'Ma', 'Me', 'Gi', 'Ve', 'Sa'];
/** La priorita da mostrare sul blocco: la sua, o quella dell'attivita collegata. */
/** quando avvisare: si toccano uno o più momenti, o si scrivono i minuti */
export function Quando({ v, onChange }: { v: number[]; onChange: (v: number[]) => void }) {
  const [x, setX] = useState(''), tutti = [...new Set([0, 5, 10, 15, 30, 60, 1440, ...v])].sort((a, z) => a - z), n = Math.round(+x);
  const togli = (m: number) => { if (!v.includes(m) && v.length >= 5) return toast('Al massimo cinque avvisi'); onChange(v.includes(m) ? v.filter(y => y !== m) : [...v, m].sort((a, z) => a - z)); };
  const metti = () => { if (!(n >= 1 && n <= 1440)) return toast('Scrivi un numero di minuti tra 1 e 1440 (un giorno)'); if (!v.includes(n)) togli(n); setX(''); };
  return <div className="stack" style={{ gap: 9 }}><div className="opts">{tutti.map(m => <button key={m} type="button" className={v.includes(m) ? 'on' : ''} aria-pressed={v.includes(m)} onClick={() => togli(m)}>{primaTxt(m)}</button>)}</div>
    <div className="row" style={{ gap: 8 }}><input className="inp" type="number" min="1" max="1440" inputMode="numeric" value={x} placeholder="Altri minuti" aria-label="Altri minuti prima" style={{ width: 130 }} onChange={e => setX(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); metti(); } }} /><button type="button" className="btn sm" disabled={!x} onClick={metti}><Plus size={14} />Aggiungi</button>
      <span className="dim">{v.length ? '' : 'Nessun avviso'}</span></div></div>;
}
const setAvvisi = (l: number[]) => upd('settings', x => ({ ...x, blockAlerts: l }));
const elencoAvv = (l: number[]) => l.length ? l.map(primaTxt).join(', ').toLowerCase() : 'nessun avviso';
/** gli avvisi del Planner, uguali qui e nelle Impostazioni */
export const AvvisiPlanner = () => { useStore(); return <Quando v={avvisiPlanner()} onChange={setAvvisi} />; };
function AvvisiModal({ onClose }: { onClose: () => void }) {
  const s = useStore(), st = statoNotifiche();
  return <Modal title="Avvisi del Planner" sub="Quando vuoi essere avvisato? Puoi sceglierne più di uno." onClose={onClose}><div className="stack" style={{ gap: 14, marginTop: 10 }}>
    <AvvisiPlanner /><label className="row" style={{ gap: 8 }}><input type="checkbox" checked={suonaAvvisi()} onChange={e => { const on = e.target.checked; upd('settings', x => ({ ...x, avvSuono: on })); }} />Suono delle notifiche</label>
    <p className="dim" style={{ margin: 0 }}>Valgono per tutti i blocchi. Aprendo un blocco puoi dargli avvisi diversi. Arrivano se FocusLab è aperto, anche in secondo piano.</p>
    {st !== 'granted' && <p className="dim" style={{ margin: 0 }}>{st === 'denied' ? 'Le notifiche sono bloccate dal browser: sbloccale dalle impostazioni del sito, accanto all\'indirizzo.' : st === 'default' ? 'Le notifiche del browser non sono ancora attive: premi «Prova una notifica» e consenti.' : 'Qui il browser non permette le notifiche: resta il suono.'}</p>}
    </div><div className="acts"><button className="btn ghost" onClick={async () => { await chiediNotifiche(); chimeAvviso(); notify('Prova: gli avvisi del Planner arrivano così.', true); }}>Prova una notifica</button><button className="btn w" onClick={onClose}>Fatto</button></div></Modal>;
}
const blkPrio = (b: Block): Prio | undefined => b.prio || F.tasks.find(t => t.id === b.taskId)?.priority;
function BlockEditor({ b, onClose }: { b: Partial<Block>; onClose: () => void }) {
  const virtual = typeof b.id === 'string' && b.id.includes('#');
  const tplId = virtual ? b.id!.slice(0, b.id!.indexOf('#')) : undefined, instDate = virtual ? b.id!.slice(b.id!.indexOf('#') + 1) : undefined;
  const tpl = virtual ? F.blocks.find(x => x.id === tplId) : undefined;
  const [d, setD] = useState<Partial<Block>>(b);
  /* i giorni: date precise toccate sul calendario, oppure (ogni settimana) i giorni della settimana di quelle date */
  const [sett, setSett] = useState(virtual), [dates, setDates] = useState<string[]>([b.date!]), [days, setDays] = useState<number[]>(tpl?.days || []);
  const [chiedi, setChiedi] = useState<null | 'salva' | 'elimina'>(null);
  const [calOk, setCalOk] = useState(false), [calBusy, setCalBusy] = useState(false);
  const dow = (x: string) => parse(x).getDay(), ord = [...dates].sort(), dal = tpl ? tpl.from || '' : ord[0] || b.date!;
  const on = (x: string) => sett ? days.includes(dow(x)) && x >= dal && !tpl?.excl?.includes(x) : dates.includes(x);
  const toggle = (x: string) => sett ? setDays(l => l.includes(dow(x)) ? l.filter(y => y !== dow(x)) : [...l, dow(x)]) : setDates(l => l.includes(x) ? l.filter(y => y !== x) : [...l, x]);
  const cambiaSett = (v: boolean) => { setChiedi(null); if (v) setDays(tpl?.days || [...new Set(dates.map(dow))]); else if (virtual) setDates([instDate!]); setSett(v); };
  const titolo = d.title?.trim() || compito(d.taskId)?.title || '';
  const evento = { date: virtual ? instDate! : ord[0] || b.date!, start: d.start!, end: d.end!, title: titolo || 'Blocco', desc: d.desc }, ricorre = sett && days.length ? [...days].sort() : undefined;
  const valid = () => {
    if (!titolo) { toast('Scrivi cosa farai in questo blocco'); return false; }
    if (!d.start || !d.end || toMin(d.end) <= toMin(d.start)) { toast('La fine deve essere dopo l\'inizio'); return false; }
    if (!(sett ? days.length : dates.length)) { toast('Scegli almeno un giorno sul calendario'); return false; }
    return true;
  };
  const toCal = async () => {
    if (!valid()) return; setCalBusy(true);
    try {
      const r = await addToCalendar(evento, ricorre, avvisiDi(d));
      if (r !== 'google') { setCalOk(true); const id = virtual ? tplId : b.id; if (id) upd('blocks', bs => bs.map(x => x.id === id ? { ...x, cal: true } : x)); setD({ ...d, cal: true }); }
      toast('Aggiunto a Google Calendar ✓', true);
    } catch (e: any) { toast(calErr(e), true); }
    setCalBusy(false);
  };
  /** true se in uno di quei giorni l'orario è già occupato (e lo dice) */
  const occupato = (l: string[]) => {
    for (const g of l) {
      const x = blocksOn(g).find(y => y.id !== b.id && !(tplId && y.id.startsWith(tplId + '#')) && toMin(y.start) < toMin(d.end!) && toMin(y.end) > toMin(d.start!));
      if (x) { toast(`${cap(dayLabel(g, { weekday: 'long', day: 'numeric' }))}: si sovrappone a "${x.title}" (${x.start}–${x.end})`); return true; }
    }
    return false;
  };
  const prossimi = () => { const i = dal > today() ? dal : today(); return range(i, addDays(i, 13)).filter(x => days.includes(dow(x))); };
  /** quello che si salva, uguale per blocchi singoli e ripetuti */
  const campi = () => ({ start: d.start!, end: d.end!, title: titolo, desc: d.desc?.trim() || undefined, taskId: d.taskId, projectId: d.projectId, prio: d.prio, avv: d.avv });
  const chiudi = () => {
    // la priorita e una sola: se il blocco ha un'attivita collegata, la cambio anche li, cosi i filtri coincidono
    if (d.taskId && d.prio) upd('tasks', ts => ts.map(x => x.id === d.taskId ? { ...x, priority: d.prio! } : x));
    onClose();
  };
  const salvaSerie = () => { if (occupato(prossimi())) return; upd('blocks', bs => bs.map(x => x.id === tplId ? { ...x, ...campi(), days: [...days].sort() } : x)); chiudi(); };
  /** l'occorrenza si stacca: un'eccezione sulla serie e un blocco concreto nuovo, il resto non si tocca */
  const salvaGiorno = () => { if (occupato([instDate!])) return; upd('blocks', bs => bs.map(x => x.id === tplId ? { ...x, excl: [...(x.excl || []), instDate!] } : x).concat([{ ...campi(), id: uid(), date: instDate! }])); chiudi(); };
  const save = async () => {
    if (!valid()) return;
    if (virtual && sett) {
      if ([...days].sort().join() !== [...(tpl?.days || [])].sort().join()) return salvaSerie();
      const era = b as any, ora = { ...campi() } as any;
      if (Object.keys(ora).every(k => JSON.stringify(ora[k] || '') === JSON.stringify(era[k] || ''))) return onClose();
      return setChiedi('salva');
    }
    if (virtual) {
      if (occupato(ord)) return;
      if (!(await ask('Fermare la ripetizione?', `Dal ${dayLabel(instDate!, { day: 'numeric', month: 'long' })} non si ripete più: restano i giorni prima e quelli scelti sul calendario.`, 'Ferma e salva', false))) return;
      upd('blocks', bs => bs.map(x => x.id === tplId ? { ...x, until: addDays(instDate!, -1) } : x).concat(ord.map(g => ({ ...campi(), id: uid(), date: g }))));
      return chiudi();
    }
    if (occupato(sett ? prossimi() : ord)) return;
    if (sett) { const v = { ...campi(), id: b.id || uid(), date: dal, days: [...days].sort(), from: dal, cal: d.cal } as Block; upd('blocks', bs => b.id ? bs.map(x => x.id === b.id ? v : x) : [...bs, v]); }
    else {
      const primo = b.id ? (ord.includes(b.date!) ? b.date! : ord[0]) : '';
      upd('blocks', bs => [...bs.map(x => x.id === b.id ? { ...x, ...campi(), date: primo } : x), ...ord.filter(g => g !== primo).map(g => ({ ...campi(), id: uid(), date: g }))]);
      if (ord.length > 1) toast(`Messo in ${ord.length} giorni`);
    }
    chiudi();
  };
  const del = (tutta: boolean) => {
    if (virtual && tutta) upd('blocks', bs => bs.filter(x => x.id !== tplId));
    else if (virtual) upd('blocks', bs => bs.map(x => x.id === tplId ? { ...x, excl: [...(x.excl || []), instDate!] } : x));
    else upd('blocks', bs => bs.filter(x => x.id !== b.id));
    onClose();
  };
  const soloQuel = instDate ? 'Solo ' + dayLabel(instDate, { weekday: 'long', day: 'numeric' }) : '';
  return <Modal title={b.id ? 'Blocco di tempo' : 'Nuovo blocco'} onClose={onClose}>
    <div className="stack" style={{ gap: 12, marginTop: 10 }}>
      <label className="f">Attività da fare<select className="inp" value={d.taskId || ''} onChange={e => { const t = compito(e.target.value), vecchia = compito(d.taskId); setD({ ...d, taskId: t?.id, title: t ? t.title : d.title, projectId: t?.projectId ?? d.projectId, prio: t ? t.priority : d.prio, desc: t && (!d.desc?.trim() || d.desc === vecchia?.desc) ? t.desc : d.desc }); }}><option value="">— scegli o scrivi sotto —</option>{F.tasks.filter(t => !t.done || t.id === d.taskId).sort(sortTasks).map(t => <option key={t.id} value={t.id}>{conE(t)}{t.title.length > 60 ? t.title.slice(0, 60) + '…' : t.title}</option>)}</select></label>
      <label className="f">Titolo<input className="inp" value={d.title || ''} onChange={e => setD({ ...d, title: e.target.value })} placeholder="es. Studio Python" /></label>
      <div className="g2" style={{ gap: 12 }}><label className="f">Dalle<input className="inp" type="time" value={d.start} onChange={e => setD({ ...d, start: e.target.value })} /></label>
        <label className="f">Alle<input className="inp" type="time" value={d.end} onChange={e => setD({ ...d, end: e.target.value })} /></label></div>
      <div className="f"><span>In quali giorni</span><MonthPick start={b.date!} on={on} toggle={toggle} />
        <div className="row aiuto"><label className="row" style={{ gap: 7 }}><input type="checkbox" checked={sett} onChange={e => cambiaSett(e.target.checked)} />Ripeti ogni settimana</label>
          <span className="dim" style={{ marginLeft: 'auto' }}>{sett ? (days.length ? 'ogni ' + [...days].sort((a, z) => (a + 6) % 7 - (z + 6) % 7).map(i => DOWFULL[i]).join(', ') : 'nessun giorno') : `${dates.length} ${dates.length === 1 ? 'giorno selezionato' : 'giorni selezionati'}`}</span></div></div>
      <Altre c="Avvisi, descrizione, progetto, priorità, calendario" scritte={['avvisi: ' + elencoAvv(avvisiDi(d)), d.desc?.trim() && 'descrizione', d.projectId && 'progetto', d.cal && 'nel calendario']}>
      <AvvisiBlocco v={d.avv} onChange={avv => setD({ ...d, avv })} />
      <label className="f">Descrizione<textarea className="inp" rows={2} value={d.desc || ''} onChange={e => setD({ ...d, desc: e.target.value })} placeholder="Cosa farai in questo blocco. Finisce anche in Google Calendar." /></label>
      <div className="g2" style={{ gap: 12 }}><label className="f">Progetto<ProjSel value={d.projectId} onChange={(v: string) => setD({ ...d, projectId: v })} /></label>
        <label className="f">Priorità<select className="inp" value={d.prio || compito(d.taskId)?.priority || ''} onChange={e => setD({ ...d, prio: (e.target.value || undefined) as Prio })}>
          <option value="">— nessuna —</option><option value="alta">Alta</option><option value="media">Media</option><option value="bassa">Bassa</option></select></label></div>
      <div className="row"><a className="btn sm" style={{ textDecoration: 'none' }} href={calURL(evento, ricorre)} target="_blank" rel="noopener" onClick={e => { if (!valid()) e.preventDefault(); }}><CalendarDays size={14} />Aggiungi a Google Calendar</a>
        {inArtifact() ? <button className="btn ghost sm" disabled={calBusy || calOk || !!d.cal} data-tip="Lo crea subito, senza aprire la pagina" onClick={toCal}>{calOk || d.cal ? 'Aggiunto ✓' : calBusy ? 'Aggiungo…' : 'Aggiungi senza aprirlo'}</button>
          : <button className="btn ghost sm" data-tip="Per un calendario diverso da Google" onClick={() => { if (!valid()) return; calIcs(evento, ricorre, avvisiDi(d)); toast('File scaricato: aprilo col tuo calendario', true); }}>File .ics</button>}</div></Altre>
    </div>
    {chiedi ? <div className="card" style={{ marginTop: 16, background: 'var(--card2)' }} role="alertdialog" aria-label="Solo questo giorno o tutti?"><b>{chiedi === 'salva' ? 'Cambio' : 'Elimino'} solo questo giorno, o tutti i giorni in cui si ripete?</b>
      <div className="row" style={{ marginTop: 12 }}><button className="btn w" onClick={() => chiedi === 'salva' ? salvaGiorno() : del(false)}>{soloQuel}</button><button className="btn" onClick={() => chiedi === 'salva' ? salvaSerie() : del(true)}>Tutti i giorni</button><button className="btn ghost" onClick={() => setChiedi(null)}>Indietro</button></div></div>
      : <div className="acts">{b.id && <><button className="btn ghost danger" style={{ marginRight: 'auto' }} onClick={() => virtual ? setChiedi('elimina') : del(false)}><Trash2 size={15} />Elimina</button>
        <button className="btn" onClick={() => { onClose(); startOn(compito(d.taskId), { ...d, title: titolo } as Block); }}><Play size={15} />Avvia focus</button></>}
        <button className="btn ghost" onClick={onClose}>Annulla</button><button className="btn w" onClick={save}>Salva</button></div>}
  </Modal>;
}
const H0 = 6, H1 = 24, HH = 56;
/** sul telefono la settimana scorre di lato: parte dal giorno di oggi (0 = lunedì) */
const inVista = (n: HTMLDivElement | null) => { if (n && !n.dataset.ok) { n.dataset.ok = '1'; n.scrollLeft = Math.max(0, (n.scrollWidth - 52) / 7 * ((new Date().getDay() + 6) % 7) - 20); } };
export function PlannerPage() {
  const s = useStore(); useTick(60000); const [view, setView] = useState('giorno'), [day, setDay] = useState(today()), [ed, setEd] = useState<Partial<Block> | null>(null), [avvisi, setAvvisi1] = useState(false);
  const blocks = useMemo(() => blocksOn(day), [day, s]);
  const unplanned = s.tasks.filter(t => !t.done && isToday(t, day) && !blocks.some(b => b.taskId === t.id)).sort(sortTasks);
  const freeSlot = (dur: number, list = blocks, d = day) => primoLibero(d, dur, list);
  const tm = oraTxt;
  const place = (t: Task, list: Block[]) => { const dur = t.est || 50, st = freeSlot(dur, list); if (st + dur > 24 * 60) return null; return { id: uid(), date: day, start: tm(st), end: tm(st + dur), title: t.title, desc: t.desc, taskId: t.id, projectId: t.projectId } as Block; };
  const plan = (t: Task) => { const b = place(t, blocks); if (!b) return toast('Non c\'è più spazio in questo giorno'); upd('blocks', bs => [...bs, b]); toast('Messo alle ' + b.start); };
  /* pianifica in un colpo solo tutte le attività del giorno che non hanno ancora un orario */
  const planAll = () => {
    const acc = [...blocks], out: Block[] = [];
    for (const t of unplanned) { const b = place(t, acc); if (!b) break; acc.push(b); out.push(b); }
    if (!out.length) return toast('Non c\'è spazio libero per le attività rimaste');
    upd('blocks', bs => [...bs, ...out]);
    toast(`${out.length} ${out.length === 1 ? 'attività messa' : 'attività messe'} in agenda${out.length < unplanned.length ? ', per le altre non c\'era spazio' : ''}`, true);
  };
  /* trascinamento: un'attività diventa un blocco, un blocco si sposta di ora o di giorno */
  const drag = React.useRef<{ task?: Task; blk?: Block } | null>(null);
  const [overDay, setOverDay] = useState<string | null>(null);
  const clashOn = (d: string, a: number, z: number, skip?: string) => blocksOn(d).find(x => x.id !== skip && toMin(x.start) < z && toMin(x.end) > a);
  /** Sposta un blocco. Un'istanza virtuale viene staccata dalla serie (eccezione + blocco concreto nuovo):
   *  il modello ricorrente e tutti gli altri blocchi restano intatti. */
  const moveBlock = (b: Block, d: string, st: number, dur: number) => {
    const virtual = b.id.includes('#');
    if (virtual) {
      const tpl = b.id.slice(0, b.id.indexOf('#')), inst = b.id.slice(b.id.indexOf('#') + 1);
      upd('blocks', bs => bs.map(x => x.id === tpl ? { ...x, excl: [...(x.excl || []), inst] } : x)
        .concat([{ ...b, id: uid(), date: d, start: tm(st), end: tm(st + dur), days: undefined, excl: undefined, cal: undefined }]));
      toast('Spostato solo in questo giorno: la serie resta com\'era', true);
    } else { upd('blocks', bs => bs.map(x => x.id === b.id ? { ...x, date: d, start: tm(st), end: tm(st + dur) } : x)); toast('Spostato alle ' + tm(st)); }
  };
  const dropAt = (d: string, min: number) => {
    const g = drag.current; drag.current = null; setOverDay(null); if (!g) return;
    const snap = (m: number) => Math.max(0, Math.round(m / 15) * 15);
    if (g.task) {
      const dur = g.task.est || 50, st = Math.min(snap(min), 24 * 60 - dur), cl = clashOn(d, st, st + dur);
      if (cl) return toast(`Si sovrappone a "${cl.title}" (${cl.start}–${cl.end})`);
      upd('blocks', bs => [...bs, { id: uid(), date: d, start: tm(st), end: tm(st + dur), title: g.task!.title, desc: g.task!.desc, taskId: g.task!.id, projectId: g.task!.projectId }]);
      toast('Messo alle ' + tm(st));
    } else if (g.blk) {
      const dur = toMin(g.blk.end) - toMin(g.blk.start), st = Math.min(snap(min), 24 * 60 - dur);
      if (d === g.blk.date && st === toMin(g.blk.start)) return;
      const cl = clashOn(d, st, st + dur, g.blk.id);
      if (cl) return toast(`Si sovrappone a "${cl.title}" (${cl.start}–${cl.end})`);
      moveBlock(g.blk, d, st, dur);
    }
  };
  const dayDrop = (d: string) => ({
    onDragOver: (e: React.DragEvent) => { if (drag.current) { e.preventDefault(); if (overDay !== d) setOverDay(d); } },
    onDragLeave: () => setOverDay(o => o === d ? null : o),
    onDrop: (e: React.DragEvent) => { const r = e.currentTarget.getBoundingClientRect(); dropAt(d, H0 * 60 + (e.clientY - r.top) / HH * 60); },
  });
  const blkDrag = (b: Block) => ({ draggable: true, onDragStart: (e: React.DragEvent) => { drag.current = { blk: b }; e.dataTransfer.effectAllowed = 'move'; }, onDragEnd: () => { drag.current = null; setOverDay(null); } });
  const mon = mondayOf(day), week = range(mon, addDays(mon, 6)), n = new Date(), nowM = n.getHours() * 60 + n.getMinutes();
  return <div className="page">
    <div className="row" style={{ marginBottom: 18 }}><div className="grow"><Tit1 ic={CalendarDays}>Planner</Tit1><p className="sub" style={{ margin: 0 }}>{view === 'giorno' ? cap(dayLabel(day, { weekday: 'long', day: 'numeric', month: 'long' })) : `Settimana dal ${dayLabel(mon, { day: 'numeric', month: 'long' })}`}</p></div>
      <div className="seg">{['giorno', 'settimana'].map(v => <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{cap(v)}</button>)}</div>
      <div className="row" style={{ flexWrap: 'nowrap', gap: 6 }}><button className="ib" aria-label="Precedente" onClick={() => setDay(addDays(day, view === 'giorno' ? -1 : -7))}><ChevronLeft size={18} /></button><button className="btn sm" onClick={() => setDay(today())}>Oggi</button><button className="ib" aria-label="Successivo" onClick={() => setDay(addDays(day, view === 'giorno' ? 1 : 7))}><ChevronRight size={18} /></button></div>
      <button className="btn" data-tip={'Avvisi: ' + elencoAvv(avvisiPlanner())} onClick={() => setAvvisi1(true)}><Bell size={16} />Avvisi</button>
      <button className="btn w" onClick={() => setEd({ date: day, start: tm(freeSlot(60)), end: tm(freeSlot(60) + 60) })}><Plus size={16} />Blocco</button></div>
    {view === 'giorno' ? <div className="dash pl">
      <div className="card" style={{ paddingLeft: 80, maxHeight: '72vh', overflow: 'auto' }}>
        <div className="day" {...dayDrop(day)} style={overDay === day ? { outline: '2px dashed var(--ink)', outlineOffset: 2 } : undefined}>{Array.from({ length: H1 - H0 }, (_, i) => <div key={i} className="hour" onClick={() => setEd({ date: day, start: pad(H0 + i) + ':00', end: pad(Math.min(23, H0 + i + 1)) + ':' + (H0 + i + 1 > 23 ? '59' : '00') })}><span>{pad(H0 + i)}:00</span></div>)}
          {blocks.map(b => { const st = Math.max(toMin(b.start), H0 * 60), en = toMin(b.end), p = proj(b.projectId);
            return <div key={b.id} className="blk" {...blkDrag(b)} style={{ top: (st - H0 * 60) / 60 * HH, height: Math.max(26, (en - st) / 60 * HH - 4), borderLeft: p ? `4px solid ${p.color}` : undefined, cursor: 'grab' }} onClick={() => setEd(b)}><b className="clamp" data-tip={b.desc}>{blkPrio(b) && <span className="pdot" style={{ background: PRIO[blkPrio(b)!] }} />}{titB(b)}</b><span className="dim">{b.start}–{b.end}</span></div>; })}
          {day === today() && nowM >= H0 * 60 && <div className="now" style={{ top: (nowM - H0 * 60) / 60 * HH }} />}
        </div></div>
      <div className="stack" style={{ alignSelf: 'start', gap: 16, minWidth: 0 }}><div className="card"><div className="ch"><ListChecks size={18} /><h2>Da pianificare</h2>{unplanned.length > 1 && <span className="r"><button className="btn sm w" onClick={planAll}>Pianifica la giornata</button></span>}</div>
        {unplanned.length ? <div className="stack" style={{ gap: 4 }}>{unplanned.map(t => <div key={t.id} className="task" draggable style={{ cursor: 'grab' }}
          onDragStart={e => { drag.current = { task: t }; e.dataTransfer.effectAllowed = 'copy'; }} onDragEnd={() => { drag.current = null; setOverDay(null); }}>
          <span className="grip"><GripVertical size={16} /></span><span className="prio" style={{ background: PRIO[t.priority] }} /><Txt className="t">{conE(t) + t.title}</Txt><span className="tag">{fmtMin(t.est || 50)}</span><button className="btn sm" onClick={() => plan(t)}>Pianifica</button></div>)}</div>
          : <p className="empty">Tutte le attività di questo giorno hanno un orario.</p>}
        <p className="dim" style={{ marginBottom: 0 }}><b>Trascina</b> un'attività sull'agenda per metterla all'ora che vuoi, oppure trascina un blocco già messo per spostarlo (anche in un altro giorno, dalla vista settimana). "Pianifica la giornata" sistema tutto da sé nei primi spazi liberi.</p></div>
        {day <= today() && <Rispetto days={[day]} />}</div>
    </div>
      : <><div ref={inVista} className="card setg" style={{ maxHeight: '72vh', overflow: 'auto' }}>
        <div className="row" style={{ marginBottom: 6 }}><div style={{ width: 52, flex: 'none' }} />
          {week.map(d => <button key={d} className="grow row" style={{ flexDirection: 'column', gap: 0, color: d === today() ? 'var(--ink)' : 'var(--mut)' }} onClick={() => { setDay(d); setView('giorno'); }}>
            <b style={{ fontWeight: 500 }}>{cap(dayLabel(d, { weekday: 'short' }))}</b><span className="mid" style={{ fontSize: 18 }}>{parse(d).getDate()}</span></button>)}</div>
        <div className="row" style={{ alignItems: 'stretch', gap: 0 }}>
          <div className="oreg" style={{ width: 52, flex: 'none' }}>{Array.from({ length: H1 - H0 }, (_, i) => <div key={i} style={{ height: HH, fontSize: 11, color: 'var(--mut)', textAlign: 'right', paddingRight: 8, boxSizing: 'border-box', borderTop: '1.5px solid var(--glass2)' }}>{pad(H0 + i)}:00</div>)}</div>
          {week.map(d => { const wb = blocksOn(d);
            return <div key={d} className="day" {...dayDrop(d)} style={{ flex: 1, borderLeft: '1px solid var(--line)', background: overDay === d ? 'var(--glass)' : undefined }}>
              {Array.from({ length: H1 - H0 }, (_, i) => <div key={i} className="hour" onClick={() => setEd({ date: d, start: pad(H0 + i) + ':00', end: pad(Math.min(23, H0 + i + 1)) + ':' + (H0 + i + 1 > 23 ? '59' : '00') })} />)}
              {wb.map(b => { const st = Math.max(toMin(b.start), H0 * 60), en = toMin(b.end), p = proj(b.projectId);
                return <div key={b.id} className="blk" {...blkDrag(b)} style={{ top: (st - H0 * 60) / 60 * HH, height: Math.max(22, (en - st) / 60 * HH - 4), borderLeft: p ? `4px solid ${p.color}` : undefined, cursor: 'grab' }} onClick={() => setEd(b)}><b className="clamp" data-tip={b.desc || titB(b)} style={{ fontSize: 12 }}>{blkPrio(b) && <span className="pdot" style={{ background: PRIO[blkPrio(b)!] }} />}{titB(b)}</b></div>; })}
              {d === today() && nowM >= H0 * 60 && <div className="now" style={{ top: (nowM - H0 * 60) / 60 * HH }} />}
            </div>; })}
        </div></div>{mon <= today() && <Rispetto days={week} style={{ marginTop: 16 }} />}</>}
    {ed && <BlockEditor b={ed} onClose={() => setEd(null)} />}{avvisi && <AvvisiModal onClose={() => setAvvisi1(false)} />}
  </div>;
}

/* =============================== ABITUDINI =============================== */
export const toggleHabit = (id: string, d: string) => upd('habits', hs => hs.map(h => {
  if (h.id !== id) return h; const via = h.days.includes(d), ore = { ...h.ore }; delete ore[d];
  if (!via && d === today()) ore[d] = Date.now(); // spuntando un giorno passato l'ora vera non la so, quindi non la invento
  return { ...h, days: via ? h.days.filter(x => x !== d) : [...h.days, d], ore };
}));
type CampiAbit = Pick<Habit, 'desc' | 'projectId' | 'taskId' | 'priority' | 'mode' | 'min' | 'wk' | 'wkU'>;
/** I dati che il timer trova già compilati quando parte dall'abitudine. */
function HabitCampi({ v, onChange }: { v: CampiAbit; onChange: (p: CampiAbit) => void }) {
  const s = useStore();
  return <><div className="g2" style={{ gap: 12 }}>
    <label className="f">Attività collegata<select className="inp" value={v.taskId || ''} onChange={e => { const t = compito(e.target.value); onChange({ taskId: t?.id, ...(t && !v.projectId ? { projectId: t.projectId } : {}), ...(t && !v.priority ? { priority: t.priority } : {}) }); }}>
      <option value="">Nessuna</option>{raggruppa(s.tasks).filter(t => !t.done || t.id === v.taskId).map(t => <option key={t.id} value={t.id}>{conE(t)}{t.title.slice(0, 60)}</option>)}
      {v.taskId && compito(v.taskId) && !raggruppa(s.tasks).some(t => t.id === v.taskId) && <option value={v.taskId}>{conE(compito(v.taskId))}{compito(v.taskId)!.title.slice(0, 60)}</option>}</select></label>
    <label className="f">Progetto<ProjSel value={v.projectId} onChange={(x: string) => onChange({ projectId: x || undefined })} /></label>
    <label className="f">Priorità<select className="inp" value={v.priority || ''} onChange={e => onChange({ priority: (e.target.value || undefined) as Prio })}><option value="">Nessuna</option><option value="alta">Alta</option><option value="media">Media</option><option value="bassa">Bassa</option></select></label>
    <label className="f">Tipo di timer<select className="inp" value={v.mode || ''} onChange={e => onChange({ mode: e.target.value || undefined })}><option value="">Quello già scelto</option>{Object.entries(MODES).map(([k, m]) => <option key={k} value={k}>{m.l}</option>)}</select></label>
    <label className="f">Durata (minuti)<input className="inp" type="number" min="1" max="720" value={v.mode === 'stopwatch' ? '' : v.min || ''} disabled={v.mode === 'stopwatch'} placeholder={v.mode === 'stopwatch' ? 'senza limite' : 'quella del timer'} onChange={e => onChange({ min: Math.min(720, Math.max(0, Math.round(+e.target.value))) || undefined })} /></label>
    <div className="f"><span>Obiettivo a settimana</span><div className="row" style={{ flexWrap: 'nowrap' }}><input className="inp" style={{ minWidth: 0 }} type="number" min="0" max={v.wkU === 'ore' ? 80 : 7} step={v.wkU === 'ore' ? .5 : 1} value={v.wk || ''} placeholder="nessuno" aria-label="Obiettivo a settimana" onChange={e => onChange({ wk: Math.min(v.wkU === 'ore' ? 80 : 7, Math.max(0, v.wkU === 'ore' ? +e.target.value : Math.round(+e.target.value))) || undefined })} />
      <select className="inp" value={v.wkU || 'volte'} aria-label="Unità dell'obiettivo" onChange={e => { const u = e.target.value as 'volte' | 'ore'; onChange({ wkU: u, wk: v.wk && u === 'volte' ? Math.max(1, Math.min(7, Math.round(v.wk))) : v.wk }); }}><option value="volte">volte</option><option value="ore">ore</option></select></div></div></div>
    <p className="dim" style={{ margin: 0 }}>Quando avvii il timer dall'abitudine trovi già tutto compilato, e raggiunta la durata si spunta da sola.</p></>;
}
function HabitEditor({ h, onClose }: { h: Habit; onClose: () => void }) {
  const [d, setD] = useState<Habit>(h), [sched, setSched] = useState<number[]>(h.schedule || [0, 1, 2, 3, 4, 5, 6]);
  const save = () => {
    if (!d.name.trim()) return toast('Scrivi il nome dell\'abitudine');
    if (!sched.length) return toast('Scegli almeno un giorno della settimana');
    const { emoji, projectId, taskId, priority, mode, min, wkU } = d, wk = d.wk && (wkU === 'ore' ? d.wk : Math.max(1, Math.round(d.wk)));
    upd('habits', hs => hs.map(x => x.id === h.id ? { ...x, emoji, projectId, taskId, priority, mode, min, wk, wkU, desc: d.desc?.trim() || undefined, name: d.name.trim(), schedule: sched.length === 7 ? undefined : [...sched].sort() } : x));
    onClose();
  };
  return <Modal title="Modifica abitudine" onClose={onClose}>
    <div className="stack" style={{ gap: 12, marginTop: 10 }}>
      <div className="nomee"><label className="f">Emoji<EmojiInp value={d.emoji} onChange={v => setD({ ...d, emoji: v })} /></label>
        <label className="f">Nome<input className="inp" autoFocus value={d.name} onChange={e => setD({ ...d, name: e.target.value })} onKeyDown={e => e.key === 'Enter' && save()} /></label></div>
      <div className="f"><span>Giorni della settimana</span><div className="seg" style={{ flexWrap: 'wrap' }}>{DOW.map((l, i) => <button key={i} className={sched.includes(i) ? 'on' : ''} onClick={() => setSched(sched.includes(i) ? sched.filter(x => x !== i) : [...sched, i])}>{l}</button>)}</div></div>
      <p className="dim" style={{ margin: 0 }}>{sched.length === 7 ? 'Prevista ogni giorno.' : 'I giorni non scelti non contano né a favore né contro la serie.'}</p>
      <Altre c="Descrizione, progetto, timer, obiettivo a settimana" scritte={[d.desc?.trim() && 'descrizione', d.taskId && 'attività collegata', d.projectId && 'progetto', d.priority && 'priorità', d.mode && 'tipo di timer', d.min && 'durata', d.wk && 'obiettivo a settimana']}>
      <label className="f">Descrizione<textarea className="inp" rows={2} value={d.desc || ''} placeholder="Come la fai, perché ci tieni, cosa ti serve…" onChange={e => setD({ ...d, desc: e.target.value })} /></label>
      <HabitCampi v={d} onChange={p => setD({ ...d, ...p })} />
      </Altre>
    </div>
    <div className="acts"><button className="btn ghost" onClick={onClose}>Annulla</button><button className="btn w" onClick={save}>Salva</button></div>
  </Modal>;
}
/** Per ogni giorno in cui l'hai fatta: quanto tempo, a che ora e su quale attività. */
function HabitStorico({ h }: { h: Habit }) {
  const s = useStore(), [tutti, setTutti] = useState(false);
  const ss = s.sessions.filter(x => x.habitId === h.id && x.sec > 0), giorni = [...new Set([...ss.map(x => x.date), ...h.days])].sort().reverse();
  const tot = (da: string) => fmtMin(ss.filter(x => x.date >= da).reduce((a, x) => a + x.sec, 0) / 60), p = proj(progettoDi(h)), t = compito(h.taskId);
  return <div className="hst">
    {h.desc && <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{h.desc}</p>}
    {(p || t || h.priority || h.mode || h.min) && <div className="row" style={{ gap: 6 }}>{t && <span className="tag">{conE(t)}{t.title}</span>}{p && <span className="tag"><span className="dot" style={{ background: p.color }} />{conE(p)}{p.name}</span>}{h.priority && <span className="tag"><span className="dot" style={{ background: PRIO[h.priority] }} />priorità {h.priority}</span>}
      {(h.mode || h.min) && <span className="tag">{[h.mode && MODES[h.mode]?.l, h.min && h.mode !== 'stopwatch' && fmtMin(h.min)].filter(Boolean).join(' · ')}</span>}</div>}
    <div className="row" style={{ gap: '4px 18px' }}><span>Questa settimana <b>{tot(mondayOf(today()))}</b></span><span>Questo mese <b>{tot(today().slice(0, 8) + '01')}</b></span><span>In tutto <b>{tot('')}</b> in {giorni.length} {giorni.length === 1 ? 'giorno' : 'giorni'}</span></div>
    {giorni.slice(0, tutti ? undefined : 10).map(d => { const l = ss.filter(x => x.date === d).sort((a, b) => a.start - b.start), nomi = [...new Set(l.map(x => compito(x.taskId)).filter(Boolean).map(x => conE(x) + x!.title))];
      return <div key={d} className="hsr"><b>{cap(dayLabel(d, { weekday: 'short', day: 'numeric', month: 'long', ...(d.slice(0, 4) !== today().slice(0, 4) ? { year: 'numeric' } : {}) }))}</b>
        <span className="num">{l.length ? fmtMin(l.reduce((a, x) => a + x.sec, 0) / 60) : '—'}</span>
        <span className="dim">{[l.length ? l.map(x => fasce(x).focus).join(', ') : 'spuntata, senza timer', ...nomi].join(' · ')}{l.length > 0 && !h.days.includes(d) ? ' · non spuntata' : ''}</span></div>; })}
    {!giorni.length && <span className="dim">Ancora mai fatta. Avvia il timer o spunta un giorno: la trovi qui con data e durata.</span>}
    {giorni.length > 10 && <button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setTutti(!tutti)}>{tutti ? 'Mostra solo gli ultimi 10' : `Mostra tutti i ${giorni.length} giorni`}</button>}
  </div>;
}
export function HabitsPage() {
  const s = useStore(); const [v, setV] = useState(''), [em, setEm] = useState<string | undefined>(), [edit, setEdit] = useState<Habit | null>(null), [ap, setAp] = useState<string | null>(null), [piu, setPiu] = useState(false), [campi, setCampi] = useState<CampiAbit>({}), [pia, setPia] = useState<Habit | null>(null);
  const days = range(addDays(today(), -6), today()), last30 = range(addDays(today(), -29), today());
  const add = () => { if (!v.trim()) return manca('Scrivi prima il nome dell\'abitudine', '[placeholder^="Nuova abitudine"]'); const id = uid(); toast(`Abitudine aggiunta: ${v.trim()}`); setTimeout(() => document.getElementById('ab-' + id)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60); upd('habits', hs => [...hs, { id, name: v.trim(), emoji: em, days: [], ...campi, desc: campi.desc?.trim() || undefined }]); setV(''); setEm(undefined); setCampi({}); setPiu(false); };
  const due30 = (h: Habit) => last30.filter(d => habitDue(h, d)).length;
  const tot = s.habits.reduce((a, h) => a + due30(h), 0), done = s.habits.reduce((a, h) => a + h.days.filter(d => last30.includes(d) && habitDue(h, d)).length, 0);
  return <div className="page">
    <Tit1 ic={Repeat}>Abitudini</Tit1><p className="sub">Tocca il cerchio del giorno in cui l'hai fatta, o il nome per vedere quanto tempo e quando. Ultimi 30 giorni: {tot ? Math.round(done / tot * 100) : 0}% di costanza.</p>
    <div className="card">
      <div className="row" style={{ flexWrap: 'nowrap', marginBottom: 10 }}><EmojiInp value={em} onChange={setEm} /><input className="inp" value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder="Nuova abitudine, es. Leggere 20 pagine" /><button className="btn w" style={{ flex: 'none' }} onClick={add}><Plus size={16} />Aggiungi</button></div>
      <div className="stack" style={{ gap: 10, marginBottom: 18 }}><button className="btn sm" style={{ alignSelf: 'flex-start' }} aria-expanded={piu} onClick={() => setPiu(!piu)}><SlidersHorizontal size={14} />Descrizione, progetto e altro<ChevronDown size={14} className={'chev' + (piu ? ' up' : '')} /></button>
        {piu && <><label className="f">Descrizione<textarea className="inp" rows={2} value={campi.desc || ''} onChange={e => setCampi({ ...campi, desc: e.target.value })} /></label><HabitCampi v={campi} onChange={p => setCampi({ ...campi, ...p })} /></>}</div>
      {s.habits.length ? <div className="hgrid">
        <span className="h" style={{ textAlign: 'left' }}>Abitudine</span>{days.map(d => <span key={d} className="h">{dayLabel(d, { weekday: 'short' })}<br />{parse(d).getDate()}</span>)}<span className="h">Serie</span><span className="h hx">30 gg</span><span />
        {s.habits.map(h => { const sett = abitSett(h), str = hStreak(h), dd = due30(h), pct = dd ? Math.round(h.days.filter(d => last30.includes(d) && habitDue(h, d)).length / dd * 100) : 0;
          return <React.Fragment key={h.id}><button id={'ab-' + h.id} className="hnm" aria-expanded={ap === h.id} onClick={() => setAp(ap === h.id ? null : h.id)}><ChevronDown size={15} className={'chev' + (ap === h.id ? ' up' : '')} /><span style={{ minWidth: 0 }}><Txt style={{ fontWeight: 600, display: 'block' }}>{conE(h) + h.name}</Txt>
              <span className="dim">{oggiAbit(h.id) > 0 ? `oggi ${fmtMin(oggiAbit(h.id) / 60)} · ` : ''}in tutto {fmtMin(s.sessions.filter(x => x.habitId === h.id).reduce((a, x) => a + x.sec, 0) / 60)}</span></span></button>
            {days.map(d => { const due = habitDue(h, d);
              return <button key={d} className={'hd' + (h.days.includes(d) ? ' on' : '')} style={!due ? { opacity: .3 } : undefined} data-tip={due ? undefined : 'Non prevista questo giorno'} aria-label={`${h.name} ${d}`} aria-pressed={h.days.includes(d)} onClick={() => toggleHabit(h.id, d)}>{h.days.includes(d) && <Check size={15} strokeWidth={3} />}</button>; })}
            <span className="hse" style={{ textAlign: 'center', fontWeight: 500 }}><span>serie </span>{str} gg</span><span className="hx dim" style={{ textAlign: 'center' }}>{pct}%</span>
            <div className="row hbt" style={{ gap: 2, flexWrap: 'nowrap' }}>
              <button className="ib" aria-label="Avvia focus su questa abitudine" data-tip="Avvia il timer" onClick={() => startOnHabit(h)}><Play size={14} /></button>
              <button className="ib" aria-label="Inserisci nel Planner" data-tip="Inserisci nel Planner" onClick={() => setPia(h)}><CalendarDays size={14} /></button>
              <button className="ib" aria-label="Modifica abitudine" data-tip="Modifica" onClick={() => setEdit(h)}><Pencil size={14} /></button>
              <button className="ib del" aria-label="Elimina abitudine" onClick={async () => { if (await ask('Eliminare "' + h.name + '"?', 'Si perde anche lo storico.', 'Elimina')) upd('habits', hs => hs.filter(x => x.id !== h.id)); }}><Trash2 size={14} /></button>
            </div>
            <div style={{ gridColumn: '1/-1', margin: '2px 0 12px' }}><div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
              <div className="bar" style={{ flex: 1 }}><i style={{ width: Math.min(100, str / 21 * 100) + '%' }} /></div>
              <span className="dim" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{str >= 21 ? '✓ 21 giorni raggiunti' : `${str}/21 giorni per farla diventare automatica`}</span>
            </div>{sett && <div className="row" style={{ gap: 8, flexWrap: 'nowrap', marginTop: 6 }}><div className="bar" style={{ flex: 1 }}><i style={{ width: sett.pct + '%', background: 'var(--olive)' }} /></div><span className="dim" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{sett.ok ? '✓ ' : ''}questa settimana {sett.txt}</span></div>}
            {ap === h.id && <HabitStorico h={h} />}</div>
          </React.Fragment>; })}
      </div> : <p className="empty">Nessuna abitudine. Aggiungine una o due: poche, ma ogni giorno.</p>}
    </div>
    {edit && <HabitEditor h={edit} onClose={() => setEdit(null)} />}
    {pia && <NelPlanner b={{ title: conE(pia) + pia.name, desc: pia.desc, taskId: pia.taskId, projectId: progettoDi(pia), prio: pia.priority }} dur={pia.min || 30} giorni={pia.schedule?.length ? pia.schedule : [0, 1, 2, 3, 4, 5, 6]} onClose={() => setPia(null)} />}
  </div>;
}

/* =============================== OBIETTIVI =============================== */
/** Le cose su cui avanza un obiettivo a ore: se ne può scegliere più di una. */
const nomeLink = (l: GoalLink) => l.k === 'all' ? 'Tutto il focus' : l.k === 'project' ? (proj(l.id) ? nomeP(l.id) : 'progetto eliminato') : l.k === 'habit' ? (h => h ? conE(h) + h.name : 'abitudine eliminata')(F.habits.find(x => x.id === l.id)) : (t => t ? conE(t) + t.title : 'attività eliminata')(compito(l.id));
function LinkSel({ value, onChange }: { value: GoalLink[]; onChange: (v: GoalLink[]) => void }) {
  const s = useStore(), ha = (k: LinkKind, id: string) => value.some(l => l.k === k && l.id === id);
  const add = (v: string) => { if (!v) return; const i = v.indexOf(':'), l = { k: v.slice(0, i) as LinkKind, id: v.slice(i + 1) }; onChange(l.k === 'all' ? [l] : [...value.filter(x => x.k !== 'all'), l]); };
  return <div className="stack" style={{ gap: 6 }}>
    {value.length > 0 && <div className="row" style={{ gap: 6 }}>{value.map(l => <span key={l.k + l.id} className="tag lk">{nomeLink(l)}<button aria-label={'Togli ' + nomeLink(l)} onClick={() => onChange(value.filter(x => x !== l))}><X size={12} /></button></span>)}</div>}
    <select className="inp" value="" onChange={e => add(e.target.value)} aria-label="Cosa fa avanzare l'obiettivo">
      <option value="">{value.length ? 'Aggiungi un\'altra cosa…' : 'Scegli un\'attività, un\'abitudine o un progetto…'}</option>
      <optgroup label="Attività">{raggruppa(s.tasks).filter(t => !ha('task', t.id)).map(t => <option key={t.id} value={'task:' + t.id}>{conE(t)}{t.title.slice(0, 60)}</option>)}</optgroup>
      <optgroup label="Abitudini">{s.habits.filter(h => !ha('habit', h.id)).map(h => <option key={h.id} value={'habit:' + h.id}>{conE(h)}{h.name}</option>)}</optgroup>
      <optgroup label="Progetti">{s.projects.filter(x => !x.archived && !ha('project', x.id)).map(x => <option key={x.id} value={'project:' + x.id}>{conE(x)}{x.name}</option>)}</optgroup>
      <optgroup label="Tutto"><option value="all:">Tutto il focus, qualunque cosa faccia</option></optgroup></select></div>;
}
function GoalEditor({ g, onClose }: { g?: Goal; onClose: () => void }) {
  const [d, setD] = useState<Partial<Goal>>(g ? { ...g, links: goalLinks(g) } : { kind: 'ore', target: 100, created: today(), links: [] }), [prova, setProva] = useState(false), box = React.useRef<HTMLDivElement>(null);
  /* cosa manca: si legge accanto al campo dopo il primo «Salva», e sparisce appena lo sistemi */
  const err = { nome: !d.name?.trim() && 'Dai un nome all\'obiettivo.', link: d.kind === 'ore' && !d.links?.length && 'Non posso ancora salvare: scegli qui almeno una cosa. Senza, le ore non avanzano mai. Se non sai cosa scegliere, prendi «Tutto il focus».', meta: !(d.target! > 0) && 'Scrivi un numero più grande di zero.' };
  const Err = (k: keyof typeof err) => prova && err[k] ? <span className="errore" role="alert">{err[k]}</span> : null;
  const save = () => {
    if (err.nome || err.link || err.meta) { setProva(true); setTimeout(() => { const e = box.current?.querySelector<HTMLElement>('.errore'); e?.scrollIntoView({ block: 'center' }); e?.closest('.f')?.querySelector<HTMLElement>('input,select')?.focus({ preventScroll: true }); }); return; }
    const v = { ...d, name: d.name.trim(), projectId: undefined, links: d.kind === 'ore' ? d.links : undefined };
    g ? upd('goals', gs => gs.map(x => x.id === g.id ? { ...x, ...v } as Goal : x)) : upd('goals', gs => [...gs, { id: uid(), count: 0, ...v } as Goal]); onClose();
  };
  return <Modal title={g ? 'Modifica obiettivo' : 'Nuovo obiettivo'} onClose={onClose}>
    <div ref={box} className="stack" style={{ gap: 12, marginTop: 10 }}>
      <div className="nomee"><label className="f">Emoji<EmojiInp value={d.emoji} onChange={v => setD({ ...d, emoji: v })} /></label>
        <label className="f">Obiettivo<input className="inp" autoFocus value={d.name || ''} onChange={e => setD({ ...d, name: e.target.value })} placeholder="es. Studiare 100 ore" />{Err('nome')}</label></div>
      <label className="f">Come vuoi contare i progressi?<select className="inp" value={d.kind} onChange={e => setD({ ...d, kind: e.target.value as any })}><option value="ore">In ore: le conta il timer, da solo</option><option value="attivita">In attività finite</option><option value="manuale">A mano: aggiungo io 1 ogni volta (es. libri letti)</option></select></label>
      {d.kind === 'ore' && <div className="f"><span>Cosa lo fa avanzare?</span><LinkSel value={d.links || []} onChange={links => setD({ ...d, links })} />{Err('link') || <span className="dim aiuto">Quando usi il timer su queste cose, le ore si aggiungono da sole.</span>}</div>}
      {d.kind === 'attivita' && !g && <p className="dim" style={{ margin: 0 }}>Dopo averlo salvato, tocca «Attività collegate» sulla sua scheda e aggiungi le attività da finire.</p>}
      <div className="g2" style={{ gap: 12 }}><label className="f">{d.kind === 'ore' ? 'Quante ore in tutto?' : 'A quanto vuoi arrivare?'}<input className="inp" type="number" min="1" value={d.target || ''} onChange={e => setD({ ...d, target: +e.target.value })} />{Err('meta')}</label>
        {d.kind === 'manuale' && <label className="f">Di cosa?<input className="inp" value={d.unit || ''} onChange={e => setD({ ...d, unit: e.target.value })} placeholder="libri" /></label>}
        </div>
      <Altre c={d.kind === 'ore' ? 'Scadenza, da quando contare' : 'Scadenza'} scritte={[d.deadline && 'scadenza ' + dayLabel(d.deadline, { day: 'numeric', month: 'long' })]}><div className="g2" style={{ gap: 12 }}><label className="f">Scadenza<input className="inp" type="date" value={d.deadline || ''} onChange={e => setD({ ...d, deadline: e.target.value || undefined })} /></label>
        {d.kind === 'ore' && <label className="f">Conta le ore dal<input className="inp" type="date" value={d.created} onChange={e => e.target.value && setD({ ...d, created: e.target.value })} /></label>}</div></Altre>
    </div>
    <div className="acts">{g && <button className="btn ghost danger" style={{ marginRight: 'auto' }} onClick={async () => { if (await viaObiettivo(g)) onClose(); }}><Trash2 size={15} />Elimina</button>}
      <button className="btn ghost" onClick={onClose}>Annulla</button><button className="btn w" onClick={save}>Salva</button></div>
  </Modal>;
}
export function GoalsPage() {
  const s = useStore(); const [ed, setEd] = useState<Goal | null | 0>(0), [open, setOpen] = useState<Goal | null>(null);
  return <div className="page">
    <div className="row"><div className="grow"><Tit1 ic={Target}>Obiettivi</Tit1><p className="sub">Dove vuoi arrivare. Quelli a ore avanzano solo col timer sulle cose collegate.</p></div><button className="btn w" onClick={() => setEd(null)}><Plus size={16} />Nuovo obiettivo</button></div>
    {s.goals.length ? <div className="g3">{s.goals.map(g => { const pr = goalProgress(g), pc = Math.min(100, pr / g.target * 100), left = g.deadline ? Math.ceil((+parse(g.deadline) - +parse(today())) / 864e5) : null;
      const unit = g.kind === 'ore' ? 'h' : g.kind === 'attivita' ? ' attività' : ' ' + (g.unit || ''), per = left && left > 0 && pr < g.target ? (g.target - pr) / left : 0;
      const lk = goalLinks(g), oggiS = g.kind === 'ore' ? goalSessions(g).filter(x => x.date === today()).reduce((a, x) => a + x.sec, 0) : 0;
      return <div key={g.id} className="card hov">
        <div className="ch"><Target size={18} /><h2 style={{ minWidth: 0 }}><Txt>{conE(g) + g.name}</Txt></h2><span className="r"><button className="ib" aria-label={'Modifica obiettivo: ' + g.name} data-tip="Modifica" onClick={() => setEd(g)}><Pencil size={15} /></button><button className="ib del" aria-label={'Elimina obiettivo: ' + g.name} data-tip="Elimina" onClick={() => viaObiettivo(g)}><Trash2 size={15} /></button></span></div>
        <div className="row" style={{ alignItems: 'baseline' }}><span className="mid">{g.kind === 'ore' ? fmtMin(pr * 60) : pr}</span><span className="mut">/ {g.target}{unit}</span><span style={{ marginLeft: 'auto', fontWeight: 500 }}>{Math.round(pc)}%</span></div>
        <div className="bar" style={{ margin: '10px 0 12px' }}><i style={{ width: pc + '%' }} /></div>
        <p className="dim" style={{ margin: '0 0 10px' }}>{pc >= 100 ? 'Raggiunto 🎉' : left == null ? 'Senza scadenza' : left < 0 ? 'Scadenza passata' : `${left} giorni rimasti${per ? ` · ${g.kind === 'ore' ? fmtMin(per * 60) : per.toFixed(1) + unit} al giorno` : ''}`}</p>
        {g.kind === 'ore' && (lk.length ? <div className="row" style={{ gap: 6 }}><span className="tag" style={oggiS ? { background: 'var(--olive)', color: 'var(--su)' } : undefined}>oggi +{fmtMin(oggiS / 60)}</span>{lk.map(l => <span key={l.k + l.id} className="tag lk"><Link2 size={12} />{nomeLink(l)}</span>)}</div>
          : <div className="manca"><span>Non è collegato a niente, quindi non avanza.</span><button className="btn sm w" onClick={() => setEd(g)}><Link2 size={14} />Collega</button></div>)}
        {g.kind === 'manuale' && <div className="row"><button className="ib" aria-label="Meno uno" onClick={() => upd('goals', gs => gs.map(x => x.id === g.id ? { ...x, count: Math.max(0, (x.count || 0) - 1) } : x))}><Minus size={16} /></button><button className="btn sm" onClick={() => { upd('goals', gs => gs.map(x => x.id === g.id ? { ...x, count: (x.count || 0) + 1 } : x)); toast('+1 ' + (g.unit || '')); }}><Plus size={14} />Aggiungi 1</button></div>}
        {g.kind === 'attivita' && <button className="btn sm" onClick={() => setOpen(g)}><ListChecks size={14} />Attività collegate ({s.tasks.filter(t => t.goalId === g.id).length})</button>}
      </div>; })}</div>
      : <div className="card"><p className="empty">Nessun obiettivo. Esempi: "Studiare 100 ore", "Leggere 20 libri", "Pubblicare l'app".</p></div>}
    {ed !== 0 && <GoalEditor g={ed || undefined} onClose={() => setEd(0)} />}
    {open && <Modal wide title={conE(open) + open.name} onClose={() => setOpen(null)}><div style={{ marginTop: 10 }}><QuickAdd defaults={{ goalId: open.id, today: undefined }} placeholder="Aggiungi un'attività per questo obiettivo" /><TaskList tasks={s.tasks.filter(t => t.goalId === open.id).sort(sortTasks)} empty="Nessuna attività collegata." /></div></Modal>}
  </div>;
}

/* =============================== NOTE + DISTRAZIONI =============================== */
const noteObs = (n: any, txt: string, ttl: string) => {
  const d = new Date(n.updated), day = ymd(d), bad = /[\\/:*?"<>|#^\[\]]/g;
  const title = (ttl || '').replace(bad, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || ((txt.trim().split('\n')[0] || 'Nota').replace(bad, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Nota') + ' ' + String(n.id).slice(0, 4);
  return obsURI(`Note/${title}.md`, `---\ntipo: nota\ndata: ${day}T${hm(n.updated)}\norigine: FocusLab\n---\n\n${txt.trim()}\n`);
};
function NoteCard({ n }: any) {
  const [txt, setTxt] = useState(n.text), [ttl, setTtl] = useState(n.title || ''), [te, setTe] = useState(false);
  useEffect(() => { const t = setTimeout(() => txt !== n.text && upd('notes', ns => ns.map(x => x.id === n.id ? { ...x, text: txt, updated: Date.now() } : x)), 600); return () => clearTimeout(t); }, [txt]);
  return <div className="card hov" style={{ padding: 16 }}>
    {(te || ttl) && <input className="inp" autoFocus={te && !ttl} style={{ background: 'transparent', border: 0, padding: 4, fontWeight: 700, fontSize: 16 }} value={ttl} placeholder="Titolo…" aria-label="Titolo nota" onChange={e => setTtl(e.target.value)} onBlur={() => { setTe(false); upd('notes', ns => ns.map(x => x.id === n.id ? { ...x, title: ttl.trim() } : x)); }} />}
    <textarea className="inp" style={{ background: 'transparent', border: 0, minHeight: 110, padding: 4 }} value={txt} onChange={e => setTxt(e.target.value)} placeholder="Scrivi…" aria-label="Nota" />
    <div className="row"><span className="dim grow">{dayLabel(ymd(new Date(n.updated)), { day: 'numeric', month: 'short' })} {hm(n.updated)}</span>
      <button className={'ib'} data-tip={n.pinned ? 'Togli da in alto' : 'Fissa in alto'} aria-label="Fissa" style={n.pinned ? { color: 'var(--dark)', background: 'var(--ink)', borderColor: 'var(--ink)' } : undefined} onClick={() => upd('notes', ns => ns.map(x => x.id === n.id ? { ...x, pinned: !x.pinned } : x))}><Pin size={15} /></button>
      <button className="ib" data-tip="Aggiungi titolo" aria-label="Aggiungi titolo" onClick={() => setTe(true)}><Type size={15} /></button>
      <button className="ib" data-tip="Salva come documento di testo" aria-label="Salva come documento di testo" disabled={!txt.trim()} onClick={async () => { const t = (ttl || txt.trim().split('\n')[0] || 'Nota').replace(/[\\/:*?"<>|#^\[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Nota'; toast(await salvaFile(t + '.docx', docx((ttl ? '# ' + ttl + '\n\n' : '') + txt)) ? 'Documento salvato' : 'Non salvato'); }}><Save size={15} /></button>
      <a className="ib" data-tip="Apri in Obsidian" aria-label="Apri in Obsidian" href={noteObs(n, txt, ttl)} target="_blank" rel="noopener" style={{ textDecoration: 'none' }}><BookOpen size={15} /></a>
      <button className="ib" data-tip="Copia" aria-label="Copia" onClick={() => navigator.clipboard.writeText(txt).then(() => toast('Copiata'), () => toast('Copia non riuscita'))}><Save size={15} /></button>
      <button className="ib del" aria-label="Elimina nota" onClick={async () => { if (await ask('Eliminare la nota?', '', 'Elimina')) upd('notes', ns => ns.filter(x => x.id !== n.id)); }}><Trash2 size={15} /></button></div>
  </div>;
}
/** priorità, progetto, scadenza e stima di un'idea: gli stessi campi che avrà da attività */
function IdeaCampi({ v, onChange }: { v: Partial<Idea>; onChange: (p: Partial<Idea>) => void }) {
  const [open, setOpen] = useState(false);
  return <div className="stack" style={{ gap: 8 }}>
    <button type="button" className="btn sm" style={{ alignSelf: 'flex-start' }} aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal size={14} />Priorità, progetto e altro<ChevronDown size={14} className={'chev' + (open ? ' up' : '')} /></button>
    {open && <div className="g2" style={{ gap: 8 }}>
    <label className="f">Priorità<select className="inp" value={v.priority || 'media'} onChange={e => onChange({ priority: e.target.value as Prio })}><option value="alta">Alta</option><option value="media">Media</option><option value="bassa">Bassa</option></select></label>
    <label className="f">Progetto<ProjSel value={v.projectId} onChange={(x: string) => onChange({ projectId: x || undefined })} /></label>
    <label className="f">Scadenza (entro quando)<input className="inp" type="date" value={v.due || ''} onChange={e => onChange({ due: e.target.value || undefined })} /></label>
    <label className="f">Stima (min)<input className="inp" type="number" min="0" step="5" value={v.est || ''} onChange={e => onChange({ est: +e.target.value || undefined })} /></label></div>}</div>;
}
/** Le cose che vuoi fare, tenute fuori dalle attività finché non decidi di farle. */
export function IdeasPage() {
  const s = useStore(); const idee = s.settings.idee || [];
  const [v, setV] = useState(''), [em, setEm] = useState<string | undefined>(), [de, setDe] = useState(''), [altro, setAltro] = useState<Partial<Idea>>({}), [pia, setPia] = useState<{ i: Idea; id: string } | null>(null);
  const salva = (l: (x: Idea[]) => Idea[]) => upd('settings', x => ({ ...x, idee: l(x.idee || []) }));
  const add = () => { const t = v.trim(); if (!t) return manca('Scrivi prima la tua idea', '.nidea'); salva(l => [{ id: uid(), text: t, emoji: em, desc: de.trim() || undefined, ...altro }, ...l]); setV(''); setEm(undefined); setDe(''); setAltro({}); };
  const cambia = (id: string, p: Partial<Idea>) => salva(l => l.map(x => x.id === id ? { ...x, ...p } : x));
  const attiva = (i: Idea, id = uid(), quando?: string) => {
    const text = i.text.trim(); if (!text) return toast('Scrivi prima cosa vuoi fare');
    upd('tasks', ts => [...ts, { id, today: quando, title: text, emoji: i.emoji, desc: i.desc?.trim() || undefined, priority: i.priority || 'media', projectId: i.projectId, due: i.due, est: i.est, done: false, order: nextOrder(), created: today() } as Task]);
    salva(l => l.filter(x => x.id !== i.id)); if (!quando) toast('Ora è un\'attività: la trovi in «Da fare»');
  };
  return <div className="page">
    <Tit1 ic={Lightbulb}>Idee</Tit1><p className="sub">Le cose che vorresti fare. Non sono ancora attività: lo diventano quando premi «+».</p>
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="row" style={{ flexWrap: 'nowrap', marginBottom: 12 }}><EmojiInp value={em} onChange={setEm} /><input className="inp nidea" autoFocus value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder="Cosa ti è venuto in mente di fare?" aria-label="Nuova idea" /><button className="btn w" onClick={add}><Plus size={16} />Aggiungi</button></div>
      <textarea className="inp" rows={2} style={{ marginBottom: 8 }} value={de} onChange={e => setDe(e.target.value)} placeholder="Descrizione (facoltativa)" aria-label="Descrizione della nuova idea" />
      <IdeaCampi v={altro} onChange={p => setAltro(x => ({ ...x, ...p }))} />
    </div>
      {idee.length ? <div className="g2" style={{ alignItems: 'start' }}>{idee.map(i => <div key={i.id} className="card stack" style={{ gap: 6, minWidth: 0 }}><div className="row" style={{ flexWrap: 'nowrap' }}>
        <EmojiInp value={i.emoji} onChange={x => cambia(i.id, { emoji: x })} />
        <input className="inp grow" value={i.text} aria-label="Idea" onChange={e => cambia(i.id, { text: e.target.value })} />
        <button className="btn sm" data-tip="Diventa un'attività da fare" aria-label={'Fai diventare attività: ' + i.text} onClick={() => attiva(i)}><Plus size={16} />Attività</button>
        <button className="ib" data-tip="Inserisci nel Planner" aria-label={'Inserisci nel Planner: ' + i.text} onClick={() => i.text.trim() ? setPia({ i, id: uid() }) : toast('Scrivi prima cosa vuoi fare')}><CalendarDays size={15} /></button>
        <button className="ib del" aria-label="Elimina idea" data-tip="Elimina" onClick={async () => { if (await ask('Eliminare questa idea?', i.text, 'Elimina')) salva(l => l.filter(x => x.id !== i.id)); }}><Trash2 size={15} /></button></div>
        <textarea className="inp" rows={1} value={i.desc || ''} placeholder="Descrizione (facoltativa)" aria-label={'Descrizione di ' + i.text} onChange={e => cambia(i.id, { desc: e.target.value })} />
        <IdeaCampi v={i} onChange={p => cambia(i.id, p)} /></div>)}</div>
        : <div className="card"><p className="empty">Ancora niente. Scrivi la prima qui sopra.</p></div>}
    {pia && <NelPlanner b={{ title: pia.i.text.trim(), desc: pia.i.desc?.trim() || undefined, taskId: pia.id, projectId: pia.i.projectId }} dur={pia.i.est} nota="L'idea diventa un'attività." onFatto={p => attiva(pia.i, pia.id, p.date)} onClose={() => setPia(null)} />}
  </div>;
}
export function NotesPage() {
  const s = useStore(); const [tab, setTab] = useState('note'), [q, setQ] = useState(''), [d, setD] = useState('');
  const notes = [...s.notes].filter(n => n.text.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (+!!b.pinned - +!!a.pinned) || b.updated - a.updated);
  const addD = () => { if (!d.trim()) return manca('Scrivi prima cosa ti ha distratto', '.ndistr'); upd('distr', x => [{ id: uid(), text: d.trim(), date: today(), ts: Date.now() }, ...x]); setD(''); };
  const openD = s.distr.filter(x => !x.done), doneD = s.distr.filter(x => x.done);
  return <div className="page">
    <div className="row" style={{ marginBottom: 18 }}><div className="grow"><Tit1 ic={StickyNote}>Note</Tit1><p className="sub" style={{ margin: 0 }}>{tab === 'note' ? 'Pensieri, idee e promemoria. Si salvano da sole.' : 'Il parcheggio delle distrazioni: annota e torna al lavoro, le riprendi dopo.'}</p></div>
      <div className="seg"><button className={tab === 'note' ? 'on' : ''} onClick={() => setTab('note')}>Note</button><button className={tab === 'd' ? 'on' : ''} onClick={() => setTab('d')}>Distrazioni{openD.length ? ` (${openD.length})` : ''}</button></div></div>
    {tab === 'note' ? <>
      <div className="row" style={{ marginBottom: 16 }}><input className="inp" style={{ maxWidth: 300 }} aria-label="Cerca nelle note" placeholder="Cerca nelle note…" value={q} onChange={e => setQ(e.target.value)} /><button className="btn w" style={{ marginLeft: 'auto' }} onClick={() => upd('notes', ns => [{ id: uid(), text: '', updated: Date.now() }, ...ns])}><Plus size={16} />Nuova nota</button></div>
      {notes.length ? <div className="g3">{notes.map(n => <NoteCard key={n.id} n={n} />)}</div> : <div className="card"><p className="empty">Nessuna nota.</p></div>}
    </> : <div className="card">
      <div className="row" style={{ flexWrap: 'nowrap', marginBottom: 16 }}><input className="inp ndistr" value={d} onChange={e => setD(e.target.value)} onKeyDown={e => e.key === 'Enter' && addD()} placeholder="Cosa ti è venuto in mente?" /><button className="btn w" onClick={addD}>Parcheggia</button></div>
      {[...openD, ...doneD].length ? <div className="stack" style={{ gap: 2 }}>{[...openD, ...doneD].map(x => <div key={x.id} className={'task' + (x.done ? ' done' : '')}>
        <button className={'chk' + (x.done ? ' on' : '')} aria-label="Fatto" onClick={() => upd('distr', ds => ds.map(y => y.id === x.id ? { ...y, done: !y.done } : y))}>{x.done && <Check size={14} strokeWidth={3} />}</button>
        <Txt className="t">{x.text}</Txt><span className="dim">{dayLabel(x.date, { day: 'numeric', month: 'short' })}</span>
        {!x.done && <button className="btn sm" onClick={() => { upd('tasks', ts => [...ts, { id: uid(), title: x.text, priority: 'media', done: false, order: nextOrder(), created: today(), today: today() }]); upd('distr', ds => ds.map(y => y.id === x.id ? { ...y, done: true } : y)); toast('Diventata un\'attività di oggi'); }}><Flag size={14} />Diventa attività</button>}
        <button className="ib del" aria-label="Elimina" onClick={() => upd('distr', ds => ds.filter(y => y.id !== x.id))}><Trash2 size={15} /></button></div>)}</div>
        : <p className="empty">Nessuna distrazione annotata. Durante il focus apri «Senza distrazioni» e scrivile lì.</p>}
    </div>}
  </div>;
}

/* =============================== ANALISI + WEEKLY REVIEW =============================== */
const pcol = (id: string) => proj(id)?.color || '#bcc0a8';
const DOWFULL = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
/** le voci a numeri del Tracker, col massimo che serve al grafico */
const metriche = (days: string[]): [string, string, number, string][] => trk().map(([k, l, u]) => [k, l, u[0] === '/' ? +u.slice(1) : u === '%' ? 100 : Math.max(1, ...days.map(d => numero(T.days[d]?.[k]) || 0)), u]);
/** Un riquadro che si apre e si chiude: si ricorda com'era, su questo dispositivo. */
function Apribile({ id, icona, titolo, r, children, style }: { id: string; icona: React.ReactNode; titolo: string; r?: React.ReactNode; children: React.ReactNode; style?: React.CSSProperties }) {
  const k = 'fl-ap-' + id, [ap, setAp] = useState(() => { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } });
  return <div className="card" style={style}><button className={'ch apr' + (ap ? '' : ' giu')} aria-expanded={ap} onClick={() => { setAp(!ap); try { localStorage.setItem(k, ap ? '0' : '1'); } catch (e) { } }}>{icona}<h2>{titolo}</h2><span className="r">{r}<ChevronDown size={18} className={'chev' + (ap ? ' up' : '')} /></span></button>{ap && children}</div>;
}
/** «Fatto oggi» e compagni: in vista focus e pausa, toccando la riga le singole sessioni.
 *  Con `anche` ci sono pure le cose su cui hai lavorato senza finirle. */
function FattiList({ days, anche }: { days: string[]; anche?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const voci = fatti(days, anche);
  return <div className="fatti">{voci.map(v => <div key={v.key} className="fatto" style={{ '--c': v.prio ? PRIO[v.prio] : 'var(--ok)' } as React.CSSProperties}>
    <button className="fh" aria-expanded={open === v.key} onClick={() => setOpen(open === v.key ? null : v.key)}>
      <span className={'ck' + (v.fatta ? ' on' : '')} aria-label={v.fatta ? 'Fatta' : 'Non completata'}>{v.fatta && <Check size={13} strokeWidth={3.5} />}</span>
      <span className="nm"><span>{conE(v)}{v.nome}</span><small>{v.abit && <span>Abitudine</span>}<Chips v={v} />{proj(v.projectId) && <span><i className="dot" style={{ background: proj(v.projectId)!.color }} />{proj(v.projectId)!.name}</span>}</small></span>
      <ChevronDown size={16} className="fr" />
    </button>
    {open === v.key && <Dettagli v={v}><div className="row" style={{ gap: 6 }}>{proj(v.projectId) && <button className="tag" data-tip="Vai ai progetti" onClick={() => nav.go('projects')}><span className="dot" style={{ background: proj(v.projectId)!.color }} />{nomeP(v.projectId)}</button>}{v.prio && <span className="tag"><span className="dot" style={{ background: PRIO[v.prio] }} />priorità {v.prio}</span>}</div></Dettagli>}
  </div>)}</div>;
}
export function AnalyticsPage() {
  const s = useStore(); const [tab, setTab] = useState('analisi'), [per, setPer] = useState('settimana'), [anchor, setAnchor] = useState(today()), [from, setFrom] = useState(addDays(today(), -13)), [to, setTo] = useState(today()), [wk, setWk] = useState(mondayOf(today())), [mese, setMese] = useState(today().slice(0, 7)), [anno, setAnno] = useState(today().slice(0, 4)), [tMet, setTMet] = useState(trk()[0][0]), [tDate, setTDate] = useState(today());
  const monthStart = (dt: string) => dt.slice(0, 8) + '01';
  const monthEnd = (dt: string) => { const d = parse(dt); return ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
  const shiftMonth = (dt: string, n: number) => { const d = parse(dt); return ymd(new Date(d.getFullYear(), d.getMonth() + n, 1)); };
  const days = useMemo(() => per === 'oggi' ? [anchor] : per === 'settimana' ? range(mondayOf(anchor), addDays(mondayOf(anchor), 6)) : per === 'mese' ? range(monthStart(anchor), monthEnd(anchor)) : range(from <= to ? from : to, to >= from ? to : from).slice(-366), [per, anchor, from, to, s]);
  /* navigazione avanti/indietro del periodo scelto */
  const canFwd = per === 'oggi' ? anchor < today() : per === 'settimana' ? mondayOf(anchor) < mondayOf(today()) : monthStart(anchor) < monthStart(today());
  const shiftPeriod = (n: number) => setAnchor(per === 'mese' ? shiftMonth(anchor, n) : addDays(anchor, n * (per === 'settimana' ? 7 : 1)));
  const periodLabel = per === 'oggi' ? cap(dayLabel(anchor, { weekday: 'long', day: 'numeric', month: 'long' }))
    : per === 'settimana' ? `${dayLabel(mondayOf(anchor), { day: 'numeric', month: 'short' })} – ${dayLabel(addDays(mondayOf(anchor), 6), { day: 'numeric', month: 'short' })}`
    : cap(parse(monthStart(anchor)).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }));
  const ss = s.sessions.filter(x => days.includes(x.date)), sec = ss.reduce((a, x) => a + x.sec, 0);
  const tk = s.tasks.filter(t => doneDays(t).some(x => days.includes(x)) || (!t.done && t.due && days.includes(t.due))), tkd = doneCountIn(days);
  const sc = score(days), goalDays = days.filter(d => secOn(d) / 60 >= s.settings.goalMin).length;
  const byP: Record<string, number> = {}; ss.forEach(x => byP[x.projectId || ''] = (byP[x.projectId || ''] || 0) + x.sec);
  const dayBars = days.length > 31 ? Object.values(days.reduce((a: any, d) => { const m = mondayOf(d); (a[m] ||= { l: dayLabel(m, { day: 'numeric', month: 'short' }), v: 0 }).v += secOn(d) / 3600; return a; }, {})) as any : days.map(d => ({ l: days.length > 7 ? String(parse(d).getDate()) : cap(dayLabel(d, { weekday: 'short' })), v: secOn(d) / 3600, tip: dayLabel(d) }));
  const weeks = Array.from({ length: 8 }, (_, i) => mondayOf(addDays(today(), -7 * (7 - i)))).map(m => ({ l: dayLabel(m, { day: 'numeric', month: 'short' }), v: range(m, addDays(m, 6)).reduce((a, d) => a + secOn(d), 0) / 3600, tip: 'Settimana del ' + dayLabel(m, { day: 'numeric', month: 'short' }) }));
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i); const k = ymd(d).slice(0, 7); return { l: cap(d.toLocaleDateString('it-IT', { month: 'short' })), v: s.sessions.filter(x => x.date.startsWith(k)).reduce((a, x) => a + x.sec, 0) / 3600 }; });
  const trendDays = days.length < 7 ? range(addDays(today(), -13), today()) : days;
  const tiles: [string, string, number, string][] = [['Ore di focus', fmtMin(sec / 60), sec / 60 / (s.settings.goalMin * days.length), `dell'obiettivo del periodo (${fmtMin(s.settings.goalMin * days.length)})`], ['Sessioni di focus', `${ss.length} avviate, ${ss.filter(x => x.completed).length} portate a termine`, ss.filter(x => x.completed).length / Math.max(1, ss.length), 'portate a termine'], ['Attività completate', tk.length ? `${tkd} · ${Math.round(tkd / Math.max(tk.length, tkd) * 100)}%` : String(tkd), tkd / Math.max(1, tk.length, tkd), 'delle attività previste'], ['Punteggio focus', sc.total + '/100', sc.total / 100, ''], ['Giorni con obiettivo', `${goalDays} / ${days.length}`, goalDays / days.length, 'dei giorni']];
  /* elenco attività reali per giorno */
  const byDay = days.filter(d => secOn(d) || fatti([d]).length).sort().reverse().map(d => ({ d, min: secOn(d) / 60, done: fatti([d]).length }));
  /* incrocio focus + tracker */
  const TMETRICS = metriche(days), [tKey, tLabel, tMax] = TMETRICS.find(m => m[0] === tMet) || TMETRICS[0];
  const tVal = (d: string) => { return numero(T.days[d]?.[tKey]); };
  const pairs = days.map(d => ({ d, min: secOn(d) / 60, t: tVal(d) })).filter(x => x.t !== undefined) as { d: string; min: number; t: number }[];
  const med = pairs.length ? [...pairs].map(x => x.t).sort((a, b) => a - b)[Math.floor(pairs.length / 2)] : 0;
  const above = pairs.filter(x => x.t >= med), below = pairs.filter(x => x.t < med);
  const avgMin = (arr: typeof pairs) => arr.length ? arr.reduce((a, x) => a + x.min, 0) / arr.length : 0;
  const focusMax = Math.max(1, ...days.map(d => secOn(d) / 60));
  const focusLine = days.map(d => ({ l: cap(dayLabel(d, { weekday: days.length <= 14 ? 'short' : 'narrow' })), v: d > today() ? null : secOn(d) / 60 / focusMax * 100, t: `${dayLabel(d)}: ${fmtMin(secOn(d) / 60)} di focus` }));
  const metricLine = days.map(d => { const v = tVal(d); return v === undefined ? null : v / tMax * 100; });
  /* racconto del giorno */
  const td = T.days[tDate] || {}, has = (v: any) => v !== undefined && v !== null && v !== '';
  const daySessions = s.sessions.filter(x => x.date === tDate);
  const tFacts = TMETRICS.filter(([k]) => has(td[k])).map(([k, l, , u]) => `${l} ${td[k]}${u}`);
  /* pattern automatici */
  const byDow = Array.from({ length: 7 }, (_, i) => ({ i, tot: 0, n: 0 })); days.forEach(d => { const w = byDow[parse(d).getDay()]; w.tot += secOn(d); w.n++; });
  const bestDow = [...byDow].filter(x => x.n && x.tot).sort((a, b) => b.tot / b.n - a.tot / a.n)[0];
  const prevDays = range(addDays(days[0], -days.length), addDays(days[0], -1)), prevSec = prevDays.reduce((a, d) => a + secOn(d), 0);
  const trendPct = prevSec ? Math.round((sec - prevSec) / prevSec * 100) : null;
  const pa = useMemo(() => pauseIn(days), [days, s]), mi = useMemo(() => mindIn(days), [days, s]), paP = pauseIn(prevDays).sec, miP = mindIn(prevDays).sec, pg = pauseIn([tDate]), mg = mindIn([tDate]);
  /** i minuti al giorno, o alla settimana se il periodo è lungo */
  const barreMin = (per: Map<string, number>) => days.length > 31 ? Object.values(days.reduce((a: any, d) => { const m = mondayOf(d); (a[m] ||= { l: dayLabel(m, { day: 'numeric', month: 'short' }), v: 0 }).v += (per.get(d) || 0) / 60; return a; }, {})) as any : days.map(d => ({ l: days.length > 7 ? String(parse(d).getDate()) : cap(dayLabel(d, { weekday: 'short' })), v: (per.get(d) || 0) / 60, tip: dayLabel(d) }));
  const prima = (x: number) => x ? <p className="dim" style={{ margin: 0 }}>Nel periodo precedente: {fmtMin(x / 60)}.</p> : null;
  const ea = useMemo(() => estAccuracy(days), [days, s]), dh = useMemo(() => distrHours(days), [days, s]);
  return <div className="page">
    <div className="row" style={{ marginBottom: 18 }}><div className="grow"><Tit1 ic={BarChart3}>Analisi</Tit1><p className="sub" style={{ margin: 0 }}>Come stai usando il tuo tempo, e se migliori.</p></div>
      <div className="seg"><button className={tab === 'analisi' ? 'on' : ''} onClick={() => setTab('analisi')}>Statistiche</button><button className={tab === 'wr' ? 'on' : ''} onClick={() => setTab('wr')}>Resoconto settimana</button><button className={tab === 'mr' ? 'on' : ''} onClick={() => setTab('mr')}>Mese</button><button className={tab === 'yr' ? 'on' : ''} onClick={() => setTab('yr')}>Anno</button></div></div>
    {tab === 'analisi' ? <>
      <div className="row" style={{ marginBottom: 16 }}><div className="seg">{['oggi', 'settimana', 'mese', 'periodo'].map(p => <button key={p} className={per === p ? 'on' : ''} onClick={() => { setPer(p); setAnchor(today()); }}>{cap(p)}</button>)}</div>
        {per !== 'periodo' && <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
          <button className="ib" aria-label="Periodo precedente" onClick={() => shiftPeriod(-1)}><ChevronLeft size={18} /></button>
          <b style={{ fontWeight: 500, minWidth: 150, textAlign: 'center' }}>{periodLabel}</b>
          <button className="ib" aria-label="Periodo successivo" style={!canFwd ? { opacity: .35, pointerEvents: 'none' } : undefined} onClick={() => shiftPeriod(1)}><ChevronRight size={18} /></button>
        </div>}
        {per === 'periodo' && <><input className="inp" style={{ width: 170 }} type="date" value={from} onChange={e => setFrom(e.target.value)} aria-label="Dal" /><span className="mut">→</span><input className="inp" style={{ width: 170 }} type="date" value={to} onChange={e => setTo(e.target.value)} aria-label="Al" /></>}</div>
      <div className="g4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', marginBottom: 16 }}>{tiles.map(([l, v, p, di]) => <Riquadro key={l} l={l} v={v} p={p} di={di} />)}</div>

      <div className="card" style={{ marginBottom: 16 }}><div className="ch"><Lightbulb size={18} /><h2>Cosa noto</h2></div>
        <div className="stack" style={{ gap: 6 }}>
          {bestDow && <p style={{ margin: 0 }}>Il giorno con più focus in media: <b>{cap(DOWFULL[bestDow.i])}</b>.</p>}
          {trendPct != null && <p className="mut" style={{ margin: 0 }}>{trendPct >= 0 ? `+${trendPct}%` : `${trendPct}%`} di focus rispetto al periodo precedente di pari durata.</p>}
          {pairs.length >= 4 && <p className="mut" style={{ margin: 0 }}>Nei giorni con {tLabel.toLowerCase()} più alto il focus cambia del {Math.round((avgMin(above) - avgMin(below)) / Math.max(1, avgMin(below)) * 100)}% rispetto ai giorni con {tLabel.toLowerCase()} più basso.</p>}
          {!bestDow && trendPct == null && pairs.length < 4 && <p className="empty">Servono più dati per delle osservazioni.</p>}
        </div></div>
      <h3 className="gruppo">Quanto e quando lavori</h3>
      <div className="g2" style={{ marginBottom: 16 }}>
        <div className="card"><div className="ch"><BarChart3 size={18} /><h2>Ore {days.length > 31 ? 'per settimana' : 'al giorno'}</h2><span className="r">obiettivo {fmtMin(s.settings.goalMin)}/giorno</span></div><Bars data={dayBars} fmt={v => fmtMin(v * 60)} hl={per !== 'periodo' && days.length <= 31 ? days.indexOf(today()) : undefined} /></div>
        <div className="card"><div className="ch"><FolderKanban size={18} /><h2>Tempo per progetto</h2></div><Donut data={Object.entries(byP).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ l: nomeP(k), v: v / 3600, c: pcol(k) }))} fmt={v => fmtMin(v * 60)} /></div>
        <div className="card"><div className="ch"><BarChart3 size={18} /><h2>Ore settimanali</h2><span className="r">ultime 8</span></div><Bars data={weeks} fmt={v => fmtMin(v * 60)} hl={7} /></div>
        <div className="card"><div className="ch"><BarChart3 size={18} /><h2>Ore mensili</h2><span className="r">ultimi 6 mesi</span></div><Bars data={months} fmt={v => fmtMin(v * 60)} hl={5} /></div>
        <div className="card"><div className="ch"><Check size={18} /><h2>Sessioni completate</h2></div><Bars data={(days.length > 31 ? trendDays.slice(-31) : days).map(d => ({ l: days.length > 7 ? String(parse(d).getDate()) : cap(dayLabel(d, { weekday: 'short' })), v: s.sessions.filter(x => x.date === d && x.completed).length, tip: dayLabel(d) }))} fmt={v => v + ' sessioni'} /></div>
        <div className="card"><div className="ch"><TrendingUp size={18} /><h2>Andamento del punteggio focus</h2></div><Line data={trendDays.map(d => ({ l: String(parse(d).getDate()), v: s.sessions.some(x => x.date === d) ? score([d]).total : null }))} /></div>
      </div>
      <h3 className="gruppo">Pause e Mindfulness</h3>
      <div className="g2" style={{ marginBottom: 16 }}>
        <div className="card stack" style={{ gap: 10 }}><div className="ch" style={{ margin: 0 }}><Coffee size={18} /><h2>Pause</h2>{pa.n > 0 && <span className="r">{fmtMin(pa.sec / 60)}</span>}</div>
          {pa.n ? <>{days.length > 1 && <Bars data={barreMin(pa.per)} fmt={fmtMin} />}
            <p style={{ margin: 0 }}><b>{pa.n}</b> {pa.n === 1 ? 'pausa' : 'pause'}, in media <b>{fmtMin(pa.media / 60)}</b>.{pa.ogniOra !== null && <> Per ogni ora di focus ti fermi <b>{fmtMin(pa.ogniOra / 60)}</b>.</>}</p>{prima(paP)}</>
            : <p className="empty">Nessuna pausa in questo periodo. Contano quelle del timer e quelle avviate col pulsante «Pausa».</p>}</div>
        <div className="card stack" style={{ gap: 10 }}><div className="ch" style={{ margin: 0 }}><Flower2 size={18} /><h2>Mindfulness</h2>{mi.n > 0 && <span className="r">{fmtMin(mi.sec / 60)}</span>}</div>
          {mi.n ? <>{days.length > 1 && <Bars data={barreMin(mi.per)} fmt={fmtMin} />}
            <p style={{ margin: 0 }}><b>{mi.n}</b> {mi.n === 1 ? 'sessione' : 'sessioni'} in <b>{mi.giorni}</b> {mi.giorni === 1 ? 'giorno' : 'giorni'}: {mi.tipi.map(x => `${x.nome} ${fmtMin(x.s / 60)}`).join(', ')}.</p>
            {mi.focus && <p className="mut" style={{ margin: 0 }}>Nei giorni in cui mediti fai in media {fmtMin(mi.focus.con / 60)} di focus, negli altri giorni di lavoro {fmtMin(mi.focus.senza / 60)}.</p>}{prima(miP)}</>
            : <><p className="empty">Nessuna sessione in questo periodo. Si salvano da un minuto in su.</p><button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => nav.go('medita')}>Apri Mindfulness</button></>}</div>
      </div>
      <h3 className="gruppo">Cosa hai fatto</h3>
      <div className="card" style={{ marginBottom: 16 }}><div className="ch"><CalendarDays size={18} /><h2>Il racconto del giorno</h2>
        <input className="inp" style={{ width: 170, marginLeft: 'auto' }} type="date" value={tDate} onChange={e => setTDate(e.target.value)} aria-label="Giorno" /></div>
        <div className="stack" style={{ gap: 10, marginTop: 4 }}>
          {tFacts.length ? <p style={{ margin: 0 }}>Tracker: {tFacts.join(' · ')}{has(td.nota) ? ` — “${td.nota}”` : ''}</p> : null}
          {fatti([tDate], true).length > 0 && <><b>{fmtMin(secOn(tDate) / 60)} di focus in {daySessions.length} {daySessions.length === 1 ? 'sessione' : 'sessioni'}</b><FattiList days={[tDate]} anche /></>}
          {(pg.n > 0 || mg.n > 0) && <p style={{ margin: 0 }}>{[pg.n ? `Pausa ${fmtMin(pg.sec / 60)}` : '', mg.n ? `Mindfulness ${fmtMin(mg.sec / 60)}` : ''].filter(Boolean).join(' · ')}</p>}
          {!tFacts.length && !pg.n && !mg.n && !fatti([tDate], true).length && <p className="empty">Nessun dato per questo giorno.</p>}
        </div></div>

      <div className="card"><div className="ch"><ListChecks size={18} /><h2>Cosa hai fatto</h2></div>
        {byDay.length ? <div className="stack" style={{ gap: 12 }}>{days.length > 1 && fatti(days).length > 0 && <div style={{ borderBottom: '1.5px solid var(--glass2)', paddingBottom: 10 }}><b style={{ fontWeight: 500 }}>{per === 'settimana' ? 'Totale della settimana' : 'Totale del periodo'}</b><FattiList days={days} /></div>}{byDay.map(x => <div key={x.d}>
          <div className="row" style={{ justifyContent: 'space-between' }}><b style={{ fontWeight: 500 }}>{cap(dayLabel(x.d, { weekday: 'long', day: 'numeric', month: 'long' }))}</b><span className="dim">{fmtMin(x.min)}</span></div>
          {x.done ? <FattiList days={[x.d]} /> : <p className="dim" style={{ margin: '4px 0 0' }}>Nessuna attività completata.</p>}
        </div>)}</div> : <p className="empty">Nessuna attività o sessione in questo periodo.</p>}</div>

      <h3 className="gruppo">Come hai lavorato</h3>
      {sc.parts && <div className="card" style={{ marginBottom: 16 }}><div className="ch"><Gauge size={18} /><h2>Da cosa nasce il tuo punteggio focus</h2><span className="r">{sc.total}/100</span></div>
        <div className="g4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', alignItems: 'end' }}>{[['Concentrazione (tuo voto)', sc.parts.quality, 20], ['Sessioni completate', sc.parts.completion, 25], ['Poche interruzioni', sc.parts.interr, 15], ['Obiettivo ore', sc.parts.goal, 30], ['Costanza 7 giorni', sc.parts.consistency, 10]].map(([l, v, w]: any) =>
          <div key={l}><div className="row" style={{ justifyContent: 'space-between' }}><span className="mut" style={{ fontSize: 14 }}>{l}</span><b style={{ fontWeight: 500 }}>{Math.round(v * w)}/{w}</b></div><div className="bar" style={{ marginTop: 6 }}><i style={{ width: v * 100 + '%' }} /></div></div>)}</div></div>}

      <div className="due">
      <div className="card"><div className="ch"><Clock size={18} /><h2>Stime contro tempo reale</h2>{ea.n ? <span className="r">{ea.n} {ea.n === 1 ? 'attività' : 'attività'}</span> : null}</div>
        {ea.n ? <>
          <p style={{ margin: '0 0 10px' }}>Avevi stimato <b>{fmtMin(ea.est)}</b>, ne hai impiegati <b>{fmtMin(ea.real)}</b>: {ea.pct > 5 ? <>di solito <b>sottostimi del {ea.pct}%</b>.</> : ea.pct < -5 ? <>di solito <b>sovrastimi del {-ea.pct}%</b>.</> : <>le tue stime sono precise.</>}</p>
          <div className="row dim" style={{ flexWrap: 'nowrap', fontSize: 13 }}><span className="grow">Attività</span><span style={{ width: 80, textAlign: 'right' }}>stima</span><span style={{ width: 80, textAlign: 'right' }}>reale</span><span style={{ width: 62, textAlign: 'right' }}>diff.</span></div>
          {ea.rows.slice(0, 8).map(r => <div key={r.id} className="row" style={{ padding: '7px 0', borderTop: '1.5px solid var(--glass2)', flexWrap: 'nowrap' }}>
            <Txt className="grow">{r.title}</Txt><span className="dim" style={{ width: 80, textAlign: 'right' }}>{fmtMin(r.est)}</span><b style={{ width: 80, textAlign: 'right', fontWeight: 600 }}>{fmtMin(r.real)}</b>
            <span style={{ width: 62, textAlign: 'right', fontWeight: 600, color: r.real > r.est ? 'var(--red)' : 'var(--olive)' }}>{(r.real >= r.est ? '+' : '') + Math.round((r.real - r.est) / r.est * 100)}%</span></div>)}
        </> : <p className="empty">Serve qualche attività completata che avesse una stima e su cui hai cronometrato il tempo: allora qui vedi di quanto sbagli le previsioni.</p>}</div>

      <div className="card"><div className="ch"><Flag size={18} /><h2>Quando ti distrai</h2>{dh.n ? <span className="r">{dh.n} annotate</span> : null}</div>
        {dh.n && dh.top ? <>
          <Bars data={dh.buckets.map(b => ({ l: b.l, v: b.v }))} fmt={v => v + (v === 1 ? ' distrazione' : ' distrazioni')} hl={dh.buckets.indexOf(dh.top)} />
          <p style={{ margin: '10px 0 0' }}>Ti distrai soprattutto tra le <b>{pad(dh.top.from)}:00</b> e le <b>{pad(dh.top.from + 4)}:00</b>.</p>
        </> : <p className="empty">Nessuna distrazione con l'orario in questo periodo. Ogni distrazione che parcheggi da adesso viene segnata con l'ora, così qui si vede quando ti succede.</p>}</div>

      </div>
      <div className="card" style={{ marginTop: 16 }}><div className="ch"><NotebookPen size={18} /><h2>Focus e Tracker</h2>
        <select className="inp" style={{ width: 170, marginLeft: 'auto' }} value={tMet} onChange={e => setTMet(e.target.value)} aria-label="Metrica del Tracker">{TMETRICS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <Line data={focusLine} max={100} data2={metricLine} max2={100} tip2={days.map(d => tVal(d) === undefined ? undefined : `${dayLabel(d)}: ${tLabel.toLowerCase()} ${tVal(d)}`)} />
        <p className="dim" style={{ margin: '10px 0 0' }}>Linea piena: focus (normalizzato sul giorno migliore del periodo). Linea tratteggiata: {tLabel.toLowerCase()}.</p>
        {pairs.length >= 4 ? <p style={{ margin: '8px 0 0' }}>Nei giorni con {tLabel.toLowerCase()} più alto hai fatto in media <b>{fmtMin(avgMin(above))}</b> di focus, contro <b>{fmtMin(avgMin(below))}</b> nei giorni con {tLabel.toLowerCase()} più basso.</p>
          : <p className="dim" style={{ margin: '8px 0 0' }}>Servono più giorni con dati del Tracker in questo periodo per un confronto.</p>}</div>

    </> : tab === 'mr' ? <Resoconto key="m" k={mese} setK={setMese} salva={nav.obs} /> : tab === 'yr' ? <Resoconto key="y" k={anno} setK={setAnno} salva={nav.obs} /> : <WeeklyReview mon={wk} setMon={setWk} />}
  </div>;
}
/** Le tre domande della settimana. Si salvano da sole e finiscono nella nota di Obsidian. */
function ReviewBox({ mon }: { mon: string }) {
  const s = useStore(); const [v, setV] = useState<Review>(() => s.settings.reviews?.[mon] || {});
  useEffect(() => { setV(F.settings.reviews?.[mon] || {}); }, [mon]);
  useEffect(() => {
    const t = setTimeout(() => {
      const now = F.settings.reviews?.[mon] || {};
      if (REVIEW_Q.every(([k]) => (now[k] || '') === (v[k] || ''))) return;
      upd('settings', x => ({ ...x, reviews: { ...(x.reviews || {}), [mon]: v } }));
    }, 700); return () => clearTimeout(t);
  }, [v, mon]);
  const filled = REVIEW_Q.filter(([k]) => v[k]?.trim()).length;
  return <div className="card" style={{ marginTop: 16 }}><div className="ch"><Pencil size={18} /><h2>La mia riflessione</h2><span className="r">{filled}/3</span></div>
    <p className="dim" style={{ margin: '0 0 6px' }}>Tre righe, non di più: sono la parte che i numeri non possono scrivere. Si salvano da sole e finiscono nella nota che salvi, insieme alle statistiche.</p>
    <div className="g3">{REVIEW_Q.map(([k, q, ph]) => <label key={k} className="f">{q}
      <textarea className="inp" rows={3} value={v[k] || ''} placeholder={ph} onChange={e => setV(p => ({ ...p, [k]: e.target.value }))} /></label>)}</div>
  </div>;
}
/** Ricerca in tutta l'app: attività, note, distrazioni, progetti, obiettivi, abitudini e blocchi. */
/** evidenzia in giallo la parola cercata dentro l'estratto */
function Hi({ s, q }: { s: string; q: string }) {
  const i = q ? s.toLowerCase().indexOf(q) : -1;
  if (i < 0) return <>{s}</>;
  return <>{s.slice(0, i)}<mark>{s.slice(i, i + q.length)}</mark>{s.slice(i + q.length)}</>;
}
export function SearchModal({ onClose }: { onClose: () => void }) {
  const s = useStore(); const [q, setQ] = useState('');
  const n = q.trim().toLowerCase(), hit = (t?: string) => !!t && t.toLowerCase().includes(n);
  /** un pezzo di testo intorno alla parola cercata, per capire al volo di cosa si tratta */
  const snip = (txt?: string) => {
    if (!txt) return '';
    const f = txt.replace(/\s+/g, ' ').trim(), i = f.toLowerCase().indexOf(n);
    if (i < 0) return f.length > 100 ? f.slice(0, 100) + '…' : f;
    const a = Math.max(0, i - 40), b = Math.min(f.length, i + n.length + 70);
    return (a ? '…' : '') + f.slice(a, b) + (b < f.length ? '…' : '');
  };
  const res: any[] = !n ? [] : [
    ...raggruppa(s.tasks.filter(t => hit(t.title) || hit(t.desc))).slice(0, 10).map(t => ({ k: 'Attività', t: conE(t) + t.title, sub: t.done ? 'completata' : proj(t.projectId)?.name || 'da fare', ex: snip(t.desc), go: 'tasks' })),
    ...s.notes.filter(x => hit(x.text) || hit(x.title)).slice(0, 10).map(x => ({ k: 'Nota', t: x.title || x.text.trim().split('\n')[0] || '(vuota)', sub: dayLabel(ymd(new Date(x.updated))), ex: snip(x.text), go: 'notes' })),
    ...s.distr.filter(x => hit(x.text)).slice(0, 6).map(x => ({ k: 'Distrazione', t: x.text, sub: dayLabel(x.date), ex: '', go: 'notes' })),
    ...s.projects.filter(x => hit(x.name) || hit(x.desc)).map(x => ({ k: 'Progetto', t: conE(x) + x.name, sub: x.archived ? 'archiviato' : projHours(x.id).toFixed(1) + 'h', ex: snip(x.desc), go: 'projects' })),
    ...s.goals.filter(x => hit(x.name)).map(x => ({ k: 'Obiettivo', t: conE(x) + x.name, sub: '', go: 'goals' })),
    ...(s.settings.idee || []).filter(x => hit(x.text) || hit(x.desc)).map(x => ({ k: 'Idea', t: conE(x) + x.text, sub: 'non ancora un\'attività', go: 'ideas' })),
    ...s.habits.filter(x => hit(x.name) || hit(x.desc)).map(x => ({ k: 'Abitudine', t: conE(x) + x.name, sub: hStreak(x) + ' giorni di serie', ex: snip(x.desc), go: 'habits' })),
    ...s.blocks.filter(x => hit(x.title) || hit(x.desc)).slice(0, 6).map(x => ({ k: 'Blocco', t: titB(x), sub: x.days?.length ? 'si ripete' : dayLabel(x.date), ex: snip(x.desc), go: 'planner' })),
  ];
  return <Modal wide title="Cerca in tutta l'app" onClose={onClose}>
    <input className="inp" autoFocus placeholder="Attività, note, distrazioni, progetti, obiettivi, abitudini, blocchi…" value={q} onChange={e => setQ(e.target.value)} aria-label="Cerca" />
    <div className="stack" style={{ gap: 2, marginTop: 12, maxHeight: '50vh', overflow: 'auto' }}>
      {res.length ? res.map((r, i) => <button key={i} className="mi res" onClick={() => { nav.go(r.go); onClose(); }}><span style={{ minWidth: 0 }}><b>{r.t}</b>
        {r.ex ? <small className="ex"><Hi s={r.ex} q={n} /></small> : null}<small>{r.k}{r.sub ? ' · ' + r.sub : ''}</small></span></button>)
        : <p className="empty">{n ? 'Nessun risultato per "' + q.trim() + '".' : 'Scrivi qualcosa: cerco ovunque, anche nelle note vecchie.'}</p>}
    </div></Modal>;
}
/** Quanto pesa ogni cosa sul totale della settimana: le percentuali sommano a 100. */
const Quote = ({ l }: { l: ReturnType<typeof quote> }) => l.length ? <div className="stack" style={{ gap: 10 }}>{l.map((x, i) => <div key={x.k}><div className="row" style={{ flexWrap: 'nowrap', gap: 8 }}><span className="dot" style={{ background: proj(x.projectId)?.color || 'var(--glass3)' }} /><Txt className="grow">{x.nome}</Txt><span className="dim">{fmtMin(x.sec / 60)}</span><b style={{ minWidth: 44, textAlign: 'right' }}>{pctTxt(x.pct)}</b></div>
  <div className="bar" style={{ marginTop: 5 }}><i style={{ width: Math.max(1, x.pct) + '%', background: proj(x.projectId)?.color || 'var(--mut)' }} /></div></div>)}</div> : <p className="empty">Nessuna sessione in questa settimana.</p>;
function WeeklyReview({ mon, setMon }: any) {
  useStore(); const w = weekStats(mon), pm = premi(w.days), voci = fatti(w.days, true), ab = abitudiniIn(w.days), bu = budgets(mon);
  return <>
    <div className="row" style={{ marginBottom: 16 }}><button className="ib" aria-label="Settimana precedente" onClick={() => setMon(addDays(mon, -7))}><ChevronLeft size={18} /></button>
      <b style={{ fontWeight: 500 }}>{dayLabel(mon, { day: 'numeric', month: 'long' })} – {dayLabel(addDays(mon, 6), { day: 'numeric', month: 'long' })}</b>
      <button className="ib" aria-label="Settimana successiva" onClick={() => setMon(addDays(mon, 7))}><ChevronRight size={18} /></button>
      <button className="btn w" style={{ marginLeft: 'auto' }} onClick={() => nav.obs('weekly:' + mon)}><Save size={15} />Salva</button></div>
    <Numeri days={w.days} />
    <h3 className="gruppo">Dove è andato il tempo</h3>
    <div className="g2" style={{ marginBottom: 16, alignItems: 'start' }}>
      <div className="card"><div className="ch"><ListChecks size={18} /><h2>Attività sul totale della settimana</h2><span className="r">100% = {fmtMin(w.sec / 60)}</span></div><Quote l={quote(w.days, 'attivita')} /></div>
      <div className="card"><div className="ch"><FocusI size={18} /><h2>Progetti sul totale della settimana</h2><span className="r">100% = {fmtMin(w.sec / 60)}</span></div><Quote l={quote(w.days, 'progetto')} /></div></div>
    <div className="g2" style={{ marginBottom: 16, alignItems: 'start' }}><Rispetto days={w.days} />
      <div className="card"><div className="ch"><Clock size={18} /><h2>Ore a settimana per progetto</h2></div>{bu.length ? bu.map(b => <div key={b.p.id} className={'bud ' + b.stato}><span className="grow"><b>{conE(b.p)}{b.p.name}</b> {fmtMin(b.ore * 60)} <span className="dim">({b.lim})</span></span><b>{b.txt}</b></div>) : <p className="empty">Dai a un progetto un minimo o un massimo di ore a settimana: qui vedi se lo rispetti.</p>}</div></div>
    {voci.length > 0 && <div className="card" style={{ marginBottom: 16 }}><div className="ch"><ListChecks size={18} /><h2>Attività della settimana</h2><span className="r">{fmtMin(w.sec / 60)}</span></div><FattiList days={w.days} anche /></div>}
    <h3 className="gruppo">Abitudini e traguardi</h3>
    <div className="card" style={{ marginBottom: 16 }}><div className="ch"><Check size={18} /><h2>Abitudini della settimana</h2><span className="r">{fmtMin(ab.reduce((a, x) => a + x.sec, 0) / 60)}</span></div>
      {ab.length ? <div className="stack" style={{ gap: 0 }}>{ab.map(x => <div key={x.h.id} className="abw"><div className="row" style={{ gap: '4px 14px' }}><b className="grow">{conE(x.h)}{x.h.name}</b><span><b>{fmtMin(x.sec / 60)}</b> di focus</span><span><b>{x.giorni.length}</b> {x.giorni.length === 1 ? 'giorno' : 'giorni'} su {x.previsti} {x.previsti === 1 ? 'previsto' : 'previsti'}</span>{abitSett(x.h, mon) && <span className="tag">{abitSett(x.h, mon)!.ok ? '✓ ' : ''}obiettivo {abitSett(x.h, mon)!.txt}</span>}</div>
        <span className="dim">{[x.giorni.length ? x.giorni.map(d => dayLabel(d, { weekday: 'short', day: 'numeric' })).join(', ') : 'Mai fatta questa settimana', x.attivita.length ? 'attività: ' + x.attivita.join(', ') : 'nessuna attività collegata', x.progetti.length ? 'progetto: ' + x.progetti.join(', ') : ''].filter(Boolean).join(' · ')}</span></div>)}</div> : <p className="empty">Nessuna abitudine da seguire.</p>}</div>
    <div className="card" style={{ marginBottom: 16 }}><div className="ch"><Award size={18} /><h2>Traguardi e obiettivi</h2>{pm.stelle > 0 && <span className="r">+{pm.stelle} ⭐</span>}</div>
      {pm.tr.length || pm.ob.length ? <div className="g2">
        <div className="stack" style={{ gap: 8 }}><b>Traguardi completati</b>{pm.tr.map(({ b, n }) => <div key={b.id} className="row premio"><span className="grow">{conE(b) || '🏆 '}{b.name}</span>{n > 1 && <span className="tag">{n} volte</span>}<span className="tag">+{n * b.stars} ⭐</span></div>)}{!pm.tr.length && <span className="dim">Nessuno in questa settimana.</span>}</div>
        <div className="stack" style={{ gap: 8 }}><b>Obiettivi avanzati</b>{pm.ob.map(({ g, pr, piu, raggiunto }) => <div key={g.id} className="premio"><div className="row"><span className="grow">{conE(g) || '🎯 '}{g.name}</span>{raggiunto ? <span className="tag" style={{ background: 'var(--olive)', color: 'var(--su)' }}>raggiunto 🎉</span> : <span className="tag">+{g.kind === 'ore' ? fmtMin(piu / 60) : piu}</span>}</div>
          <div className="bar" style={{ marginTop: 6 }}><i style={{ width: Math.min(100, pr / g.target * 100) + '%' }} /></div></div>)}{!pm.ob.length && <span className="dim">Nessuno in questa settimana.</span>}</div>
      </div> : <p className="empty">Nessun traguardo completato in questa settimana.</p>}</div>
    <h3 className="gruppo">Andamento e punteggio</h3>
    <Grafici days={w.days} />
    <div style={{ marginTop: 16 }}><GraficoTracker days={w.days} /></div>
    <div className="g2" style={{ margin: '16px 0', alignItems: 'start' }}><Statistiche l={statistiche(w.days, ['piani'])} /></div>
    <h3 className="gruppo">La tua riflessione</h3>
    <ReviewBox mon={mon} />
  </>;
}

/* =============================== AVVISI =============================== */
interface Avviso { id: string; ic: any; t: string; d: string; b: string; f: () => void; poi?: () => void }
/** tutto quello che l'app ha da ricordarti in questo momento, dal più urgente */
function avvisi(chiudi: () => void): Avviso[] {
  const out: Avviso[] = [], wk = weeklyDue();
  if (serale()) out.push({ id: 'sera', ic: MoonStar, t: 'Chiudi la giornata', d: 'Sposta quello che è rimasto e scegli le tre cose di domani.', b: 'Chiudi la giornata', f: chiudi });
  if (trackerDue()) out.push({ id: 'trk', ic: NotebookPen, t: 'Compila il Tracker', d: 'Quello di oggi è ancora da compilare.', b: 'Compila', f: () => nav.go('tracker') });
  if (wk) out.push({ id: 'wk' + wk, ic: CalendarDays, t: 'Il resoconto della settimana è pronto', d: `Settimana del ${dayLabel(wk, { day: 'numeric', month: 'long' })}.`, b: 'Salva', f: () => nav.obs('weekly:' + wk) });
  resocontiPronti().forEach(k => out.push({ id: 'rec' + k, ic: Award, t: `Il resoconto ${k.length === 4 ? 'dell\'anno' : 'del mese'} è pronto`, d: `${titoloDi(k)}.`, b: 'Salva', f: () => nav.obs(tipoDi(k)) }));
  budgets().filter(b => b.stato !== 'ok').forEach(b => out.push({ id: 'bud' + b.p.id + b.stato, ic: FolderKanban, t: `${conE(b.p)}${b.p.name} ${b.stato === 'troppo' ? 'prende troppo spazio' : 'è rimasto indietro'}`, d: `Questa settimana ${fmtMin(b.ore * 60)} ${b.lim}.`, b: 'Apri i progetti', f: () => nav.go('projects') }));
  if (backupDue()) out.push({ id: 'bk', ic: Save, t: 'È ora di un backup', d: 'Sono passate due settimane dall\'ultimo: scaricane una copia.', b: 'Scarica', poi: snoozeBackup,
    f: async () => { const r = await exportBackup(); toast(r === 'file' ? 'Backup salvato ✓' : r === 'appunti' ? 'Backup copiato negli appunti: incollalo in un file .json' : 'Backup non riuscito'); } });
  return out;
}
const letti = (): string[] => { try { const j = JSON.parse(localStorage.getItem('fl-avv') || '{}'); return j.d === today() ? j.ids : []; } catch (e) { return []; } };
/** La notifica che spunta al centro: una sola. Chiusa quella, le altre restano nella campanella e non spuntano a loro volta;
 *  ne spunta un'altra solo se arriva un avviso nuovo, o il giorno dopo. Mentre il timer va non spunta niente. */
export function Avvisi({ zitto }: { zitto: boolean }) {
  const s = useStore(), [chiudi, setChiudi] = useState(false), [via, setVia] = useState(letti), [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => { setVia(letti()); tick(x => x + 1); }, 60000); return () => clearInterval(i); }, []);
  const tutti = avvisi(() => setChiudi(true)), a = tutti.find(x => !via.includes(x.id)), Ic = a?.ic;
  const togli = () => { const ids = [...new Set([...via, ...tutti.map(x => x.id)])]; setVia(ids); try { localStorage.setItem('fl-avv', JSON.stringify({ d: today(), ids })); } catch (e) { } };
  const lavoro = !!s.timer.startedAt && s.timer.phase === 'work';
  return <>{chiudi && <ChiudiGiornata onClose={() => setChiudi(false)} />}
    {a && !zitto && !lavoro && !chiudi && <div className="avvz"><div className="anot" role="status"><Ic size={18} /><div><b>{a.t}</b><p>{a.d}</p></div>
      <button className="ib" aria-label="Chiudi avviso" onClick={togli}><X size={16} /></button>
      <div className="acts">{tutti.length > 1 && <span className="dim">{tutti.length - 1 === 1 ? 'Un\'altra' : `Altre ${tutti.length - 1}`} nella campanella</span>}<button className="btn sm ghost" onClick={() => { a.poi?.(); togli(); }}>Più tardi</button><button className="btn sm w" onClick={() => { togli(); a.f(); }}>{a.b}</button></div></div></div>}</>;
}
/** La campanella in alto: una tendina con tutti gli avvisi insieme. Si chiude toccando fuori, con Esc o ripremendo la campanella. */
export function Campanella({ aperta, onAperta }: { aperta: boolean; onAperta: (v: boolean) => void }) {
  useStore(); const [chiudi, setChiudi] = useState(false), ref = React.useRef<HTMLDivElement>(null);
  useEffect(() => { if (!aperta) return; const c = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) onAperta(false); }, k = (e: KeyboardEvent) => e.key === 'Escape' && onAperta(false);
    addEventListener('mousedown', c); addEventListener('keydown', k); return () => { removeEventListener('mousedown', c); removeEventListener('keydown', k); }; }, [aperta]);
  const l = avvisi(() => setChiudi(true));
  return <div ref={ref} className="campw"><button className="chipbtn camp" aria-label={`Avvisi: ${l.length}`} aria-expanded={aperta} data-tip={aperta ? undefined : 'Notifiche'} onClick={() => onAperta(!aperta)}><Bell size={16} />{l.length > 0 && <i>{l.length}</i>}</button>
    <input type="checkbox" className="mini" checked={suonaAvvisi()} aria-label="Suono delle notifiche" data-tip={'Suono delle notifiche: ' + (suonaAvvisi() ? 'acceso' : 'spento')} onChange={e => { const on = e.target.checked; upd('settings', x => ({ ...x, avvSuono: on })); toast(on ? 'Le notifiche suonano' : 'Notifiche in silenzio'); }} />
    {aperta && <div className="menu tend" role="region" aria-label="Notifiche"><b className="tendt">Notifiche</b>
      {l.length ? l.map(a => { const Ic = a.ic; return <div key={a.id} className="tr1"><span className="mic"><Ic size={18} /></span><div className="grow"><b>{a.t}</b><p>{a.d}</p>
        <div className="row" style={{ gap: 6 }}><button className="btn sm" onClick={() => { onAperta(false); a.f(); }}>{a.b}</button>{a.poi && <button className="btn sm ghost" onClick={a.poi}>Più tardi</button>}</div></div></div>; })
        : <p className="empty" style={{ margin: 0 }}>Nessuna notifica: sei in pari.</p>}
      <div className="solotel" style={{ padding: 0 }}><label className="row" style={{ gap: 10, flexWrap: 'nowrap', marginTop: 8 }}><input type="checkbox" checked={suonaAvvisi()} onChange={e => { const on = e.target.checked; upd('settings', x => ({ ...x, avvSuono: on })); }} />Suono delle notifiche</label></div></div>}
    {chiudi && <ChiudiGiornata onClose={() => setChiudi(false)} />}</div>;
}

/* =============================== DASHBOARD =============================== */
/** la freccia in alto a destra di un riquadro: porta alla sua pagina */
const Vai = ({ a, l }: { a: string; l: string }) => <button className="ib" aria-label={'Vai a ' + l} data-tip={'Vai a ' + l} onClick={e => { e.stopPropagation(); nav.go(a); }}><ChevronRight size={18} /></button>;
/** «Adesso», in cima al timer: una cosa sola da fare, con un tasto solo. Prima quella che il Planner prevede a quest'ora,
 *  poi le tre cose scelte la sera prima, poi le attività di oggi dalla più importante. Se non c'è niente, la scrivi qui e parte.
 *  Quando il timer ha già qualcosa (o corre) non serve più e sparisce. */
function Adesso({ oggi }: { oggi: Task[] }) {
  const s = useStore(), [v, setV] = useState(''), [n, setN] = useState(0), t = s.timer, a = compito(t.taskId);
  if (t.startedAt || t.acc > 0 || t.phase !== 'work' || t.habitId || (a ? !a.done : t.taskId || t.projectId || t.name)) return null;
  const nm = new Date().getHours() * 60 + new Date().getMinutes(), C: { id: string; t: string; perche: string; via: () => void }[] = [], peso = { alta: 0, media: 1, bassa: 2 };
  const metti = (x: Task, perche: string, b?: Block) => { if (!x.done && !C.some(c => c.id === x.id)) C.push({ id: x.id, t: conE(x) + x.title, perche, via: () => startOn(x, b) }); };
  blocksOn(today()).filter(b => b.taskId && toMin(b.start) <= nm && nm < toMin(b.end)).forEach(b => { const x = compito(b.taskId); if (x) metti(x, `Dal Planner, fino alle ${b.end}`, b); });
  if (s.settings.tre?.d === today()) s.settings.tre.ids.forEach(i => { const x = compito(i); if (x) metti(x, 'Una delle tre cose di oggi'); });
  [...oggi].sort((x, y) => peso[x.priority] - peso[y.priority]).forEach(x => metti(x, [x.due && x.due < today() ? 'Scadenza passata' : x.due === today() ? 'Scade oggi' : x.priority === 'alta' ? 'Priorità alta' : 'Tra le attività di oggi', x.est && 'circa ' + fmtMin(x.est)].filter(Boolean).join(' · ')));
  const c = C[n % (C.length || 1)];
  const crea = () => { if (!v.trim()) return manca('Scrivi prima cosa vuoi fare', '.adesso input'); const x = { id: uid(), priority: 'media', done: false, order: nextOrder(), created: today(), today: today(), ...campiDi(leggi(v, [])) } as Task; upd('tasks', ts => [...ts, x]); setV(''); startOn(x); };
  return <div className="adesso">{c ? <><div className="grow"><small>Adesso</small><Txt><b>{c.t}</b></Txt><span className="dim">{c.perche}{C.length > 1 && <> · <button className="lnk" onClick={() => setN(n + 1)}>Un'altra</button></>}</span></div>
      <button className="btn w" aria-label={'Inizia: ' + c.t} onClick={c.via}><Play size={15} fill="currentColor" />Inizia</button></>
    : <><label className="grow"><small>{oggi.length ? 'Per oggi hai finito. Altro da fare?' : 'Cosa vuoi fare adesso?'}</small><input className="inp" value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === 'Enter' && crea()} placeholder="es. Studiare storia" /></label>
      <button className="btn w" onClick={crea}><Play size={15} fill="currentColor" />Inizia</button></>}</div>;
}
export function Dashboard() {
  const s = useStore(); useTick(1000);
  const [qk, setQk] = useState<'nota' | 'distr'>('nota'), [qv, setQv] = useState(''), [filtri, setFiltri] = useState(false);
  const qRef = React.useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const e = qRef.current; if (e) { e.style.height = 'auto'; e.style.height = Math.max(96, e.scrollHeight) + 'px'; } }, [qv]);
  const lastNote = [...s.notes].filter(n => n.text.trim()).sort((a, b) => b.updated - a.updated)[0], lastD = s.distr[0];
  const quick = () => {
    const x = qv.trim(); if (!x) return manca('Scrivi prima qualcosa', '.dashq textarea');
    if (qk === 'nota') upd('notes', ns => [{ id: uid(), text: x, updated: Date.now() }, ...ns]);
    else upd('distr', ds => [{ id: uid(), text: x, date: today(), ts: Date.now() }, ...ds]);
    setQv(''); toast(qk === 'nota' ? 'Nota salvata' : 'Distrazione parcheggiata');
  };
  const [tf, setTf] = useState<'oggi' | 'tutte'>('oggi'), [tst, setTst] = useState<'tutte' | 'dafare' | 'corso' | 'fatte'>('tutte');
  const wOggi = useMemo(() => workedSet(today()), [s.sessions.length, s.timer.taskId, s.timer.startedAt, s.timer.acc]);
  const plan = useMemo(() => plannedOn(), [s.blocks]);
  // "Tutte" vuol dire tutte davvero: le da fare, poi le completate dalla piu recente, non solo quelle di oggi
  const all = [...s.tasks.filter(t => !t.done).sort(sortTasks),
    ...s.tasks.filter(t => t.done).sort((x, y) => (doneDays(y).slice(-1)[0] || '').localeCompare(doneDays(x).slice(-1)[0] || ''))];
  // in "Di oggi" compaiono anche quella su cui stai lavorando adesso e quelle che hai messo nel Planner di oggi
  const td = raggruppa(s.tasks.filter(t => isToday(t) || isCorso(t, wOggi) || plan.has(t.id)).sort(sortTasks));
  const lstAll = tf === 'tutte' ? raggruppa(all) : td;
  const lstP = lstAll.filter(prioPass);
  const lst = tst === 'tutte' ? lstP : lstP.filter(t => tst === 'fatte' ? t.done : tst === 'corso' ? isCorso(t, wOggi) : !t.done && !isCorso(t, wOggi));
  // quando la lista e vuota dico perche: spesso e un filtro rimasto acceso, non la mancanza di attivita
  const STATI = { tutte: 'Tutte', dafare: 'Da fare', corso: 'In corso', fatte: 'Completate' };
  const vuoto = lstAll.length === 0
    ? (tf === 'oggi' && s.tasks.length ? <>Niente in programma per oggi. <button className="lnk" onClick={() => setTf('tutte')}>Guarda tutte</button></> : 'Nessuna attività: scrivi qui sopra.')
    : lstP.length === 0
      ? <>Il filtro delle priorità sta nascondendo {lstAll.length} {lstAll.length === 1 ? 'attività' : 'attività'}. <button className="lnk" onClick={() => upd('settings', x => ({ ...x, prioF: undefined }))}>Mostra tutte</button></>
      : <>Niente in "{STATI[tst]}". <button className="lnk" onClick={() => setTst('tutte')}>Vedi tutte e {lstP.length}</button></>;
  const min = secOn(today()) / 60;
  const oggiV = fatti([today()]);
  const sc = score([today()]).total, scY = score([addDays(today(), -1)]).total;
  const nm = new Date().getHours() * 60 + new Date().getMinutes();
  // le prossime tre cose in Planner: quelle che restano oggi, poi quelle dei giorni dopo
  const next = Array.from({ length: 8 }, (_, i) => addDays(today(), i)).flatMap(d => blocksOn(d).filter(b => d !== today() || toMin(b.end) > nm)
    .sort((a, b) => toMin(a.start) - toMin(b.start)).map(b => ({ ...b, giorno: d }))).slice(0, 3);
  const week = range(mondayOf(today()), addDays(mondayOf(today()), 6));
  const setV = fatti(week);
  const R: Record<string, React.ReactNode> = {
    timer: <div className="hero" style={{ position: 'relative' }}>
        <Adesso oggi={td} />
        <div className="row viste"><button className="btn sm" data-tip="Schermo intero, senza avvisi (F)" onClick={() => nav.go('shield')}><Shield size={15} />Senza distrazioni</button>
          <button className="btn sm" data-tip="Il timer riempie questa finestra (S)" onClick={() => nav.go('solo')}><FocusI size={15} />Solo timer</button>
          <button className="btn sm" data-tip="Una finestra piccola a parte, sopra le altre (T)" onClick={apriMini}><PictureInPicture2 size={15} />Finestrella</button></div>
        <div className="modi"><div className="seg">{Object.entries(MODES).map(([k, m]) =>
          <button key={k} className={s.timer.mode === k && !s.timer.sola ? 'on' : ''} data-tip={m.d} disabled={!!s.timer.startedAt || (s.timer.phase === 'work' && s.timer.acc > 0)}
            onClick={() => tSetMode(k)}>{m.l}</button>)}</div>
          <div className="seg"><button className={s.timer.sola ? 'on' : ''} data-tip="Una pausa quando vuoi, lunga quanto vuoi" disabled={!!s.timer.startedAt || (s.timer.phase === 'work' && s.timer.acc > 0)} onClick={() => tPausa()}><Coffee size={14} />Pausa</button>
            <button data-tip="Due meditazioni e cinque respirazioni guidate" onClick={() => nav.go('medita')}><Flower2 size={14} />Mindfulness</button></div></div>
        <Durata />
        <TimerRing size={Math.min(400, Math.max(280, innerWidth * .26))} />
        <TimerControls />
        <Collegato />
        <Spinta min={min} fatte={td.filter(x => x.done).length} tot={td.length} mese={<><b>{fmtMin(s.sessions.filter(x => x.date.startsWith(today().slice(0, 7))).reduce((a, x) => a + x.sec, 0) / 60)}</b> a {parse(today()).toLocaleDateString('it-IT', { month: 'long' })}</>} />
      </div>,
    score: <div className="card hov"><div className="ch"><Gauge size={18} /><h2>Punteggio focus</h2><span className="r"><Vai a="analytics" l="Analisi" /></span></div>
          <div className="row" style={{ alignItems: 'baseline' }}><span className="big"><Conta v={sc} /></span><span className="mut">/100</span></div>
          <p className="dim" style={{ margin: '4px 0 6px' }}>{sc || scY ? sc === scY ? 'Come ieri' : `${sc > scY ? '↑ +' : '↓ '}${sc - scY} da ieri` : 'Fai una sessione per iniziare'}</p>
          <Bars h={90} data={week.map(d => ({ l: cap(dayLabel(d, { weekday: 'narrow' })), v: secOn(d) / 3600, tip: dayLabel(d) }))} fmt={v => fmtMin(v * 60)} hl={week.indexOf(today())} /></div>,
    badge: <NextBadge />,
    prossimo: <div className="card hov" style={{ cursor: 'pointer' }} onClick={() => nav.go('planner')}><div className="ch"><CalendarDays size={18} /><h2>Prossimo</h2><span className="r"><Vai a="planner" l="Planner" /></span></div>
            {next.length ? <div className="stack" style={{ gap: 8 }}>{next.map((b, i) => <div key={b.id + b.giorno} className="prox" style={{ '--c': COLORS[i] } as React.CSSProperties}>
              <b>{b.start}–{b.end}</b>{b.giorno !== today() && <span className="dim">{cap(dayLabel(b.giorno, { weekday: 'short', day: 'numeric' }))}</span>}<Txt className="mut">{titB(b)}</Txt>{b.desc && <Txt className="dim pd">{b.desc}</Txt>}</div>)}</div>
              : <p className="dim" style={{ margin: 0 }}>Nessun blocco in programma. Tocca per pianificare.</p>}</div>,
    abitudini: <div className="card hov"><div className="ch"><Repeat size={18} /><h2>Abitudini</h2><span className="r">{s.habits.filter(h => habitDue(h, today()) && h.days.includes(today())).length}/{s.habits.filter(h => habitDue(h, today())).length}<Vai a="habits" l="Abitudini" /></span></div>
            {s.habits.length ? <div className="stack" style={{ gap: 6 }}>{s.habits.filter(h => habitDue(h, today())).slice(0, 5).map(h => <div key={h.id} className="row" style={{ flexWrap: 'nowrap' }}><button className={'chk' + (h.days.includes(today()) ? ' on' : '')} aria-label={h.name} onClick={() => toggleHabit(h.id, today())}>{h.days.includes(today()) && <Check size={14} strokeWidth={3} />}</button><Txt className="grow">{conE(h) + h.name}</Txt>{oggiAbit(h.id) > 0 && <span className="tag">{fmtMin(oggiAbit(h.id) / 60)}</span>}{abitSett(h) && <span className="tag" data-tip="Obiettivo della settimana">{abitSett(h)!.ok ? '✓ ' : ''}{h.wkU === 'ore' ? fmtMin(abitSett(h)!.val * 60) + '/' + fmtMin(h.wk! * 60) : abitSett(h)!.val + '/' + h.wk}</span>}<span className="dim">{hStreak(h)}gg</span><button className="ib" aria-label={'Avvia il timer su ' + h.name} data-tip="Avvia il timer" onClick={() => startOnHabit(h)}><Play size={14} /></button></div>)}</div>
              : <button className="btn sm" onClick={() => nav.go('habits')}><Plus size={14} />Aggiungi abitudini</button>}</div>,
    tre: <LeTre toggle={toggleTask} avvia={startOn} />,
    attivita: <div className="card hov"><div className="ch"><ListChecks size={18} /><h2>Attività</h2><div className="seg" style={{ marginLeft: 6 }}><button className={tf === 'oggi' ? 'on' : ''} onClick={() => setTf('oggi')}>Di oggi</button><button className={tf === 'tutte' ? 'on' : ''} onClick={() => setTf('tutte')}>Tutte</button></div><span className="r">{lst.filter(x => x.done).length}/{lst.length}<button className={'ib' + (filtri || tst !== 'tutte' || s.settings.prioF?.length ? ' acceso' : '')} aria-label="Filtri" data-tip="Filtra per stato o priorità" aria-expanded={filtri} onClick={() => setFiltri(!filtri)}><ListFilter size={17} /></button><Vai a="tasks" l="Attività" /></span></div>
          {(filtri || tst !== 'tutte' || !!s.settings.prioF?.length) && <div className="row" style={{ marginBottom: 12, gap: 8 }}>
            <div className="seg">{([['tutte', 'Tutte'], ['dafare', 'Da fare'], ['corso', 'In corso'], ['fatte', 'Completate']] as const).map(([k, l]) =>
              <button key={k} className={tst === k ? 'on' : ''} onClick={() => setTst(k)}>{l}</button>)}</div>
            <PrioFilter />
          </div>}
          <div className="bar" style={{ marginBottom: 12 }}><i style={{ width: (lst.length ? lst.filter(x => x.done).length / lst.length * 100 : 0) + '%' }} /></div>
          <QuickAdd timer /><div style={{ maxHeight: 420, overflow: 'auto', paddingRight: 4 }}><TaskList compact tasks={lst.slice(0, 60)} days={tf === 'oggi' ? [today()] : undefined} empty={vuoto} /></div></div>,
    scrivi: <div className="card hov"><div className="ch"><StickyNote size={18} /><h2>Scrivi al volo</h2>
            <div className="seg" style={{ marginLeft: 6 }}><button className={qk === 'nota' ? 'on' : ''} onClick={() => setQk('nota')}>Nota</button><button className={qk === 'distr' ? 'on' : ''} onClick={() => setQk('distr')}>Distrazione</button></div>
            <span className="r"><Vai a="notes" l="Note" /></span></div>
          <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-end', marginBottom: 12 }}>
            <textarea ref={qRef} className="inp" rows={4} style={{ resize: 'none', minHeight: 96, overflow: 'hidden' }} value={qv} onChange={e => setQv(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); quick(); } }} placeholder={qk === 'nota' ? 'Scrivi un pensiero, un\'idea… Invio per salvare, Maiusc+Invio per andare a capo' : 'Cosa ti è venuto in mente? Parcheggiala e torna al lavoro (Invio per salvare)'} aria-label="Nuova nota o distrazione" />
            <button className="btn w" onClick={quick}>Salva</button></div>
          <div className="stack" style={{ gap: 8, borderTop: '1.5px solid var(--glass2)', paddingTop: 12 }}>
            <div className="row" style={{ flexWrap: 'nowrap', cursor: 'pointer', padding: '9px 13px', fontSize: 14, borderRadius: 14, background: 'var(--card2)' }} onClick={() => nav.go('notes')}><span className="dim" style={{ width: 'auto', minWidth: 100, flex: 'none', fontSize: 14, fontWeight: 600 }}>Ultima nota</span>{lastNote ? <Txt className="grow mut">{lastNote.text.trim().replace(/\s+/g, ' ')}</Txt> : <span className="dim">Nessuna nota.</span>}</div>
            <div className="row" style={{ flexWrap: 'nowrap', cursor: 'pointer', padding: '9px 13px', fontSize: 14, borderRadius: 14, background: 'var(--card2)' }} onClick={() => nav.go('notes')}><span className="dim" style={{ width: 'auto', minWidth: 100, flex: 'none', fontSize: 14, fontWeight: 600 }}>Distrazione</span>{lastD ? <Txt className="grow mut">{lastD.text}</Txt> : <span className="dim">Nessuna distrazione.</span>}</div></div></div>,
    oggi: <Apribile id="oggi" icona={<Check size={18} />} titolo="Fatto oggi" r={oggiV.filter(v => v.fatta).length}>
          {oggiV.length ? <FattiList days={[today()]} /> : <p className="dim" style={{ margin: 0 }}>Ancora niente di fatto oggi.</p>}</Apribile>,
    settimana: <Apribile id="settimana" icona={<CalendarDays size={18} />} titolo="Fatto questa settimana" r={setV.filter(v => v.fatta).length}>
      {setV.length ? <FattiList days={week} /> : <p className="dim" style={{ margin: 0 }}>Ancora niente di fatto questa settimana.</p>}</Apribile>,
  };
  return <div className="page"><Griglia r={POSTI.map(p => ({ ...p, el: R[p.k] }))} />
    <div className="pers"><button className="btn sm ghost" onClick={() => nav.pers('dash')}><SlidersHorizontal size={15} />Personalizza la Dashboard</button></div></div>;
}
