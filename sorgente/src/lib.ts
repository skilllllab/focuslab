import { ICONA } from './icona';
import { useSyncExternalStore } from 'react';
import * as Conto from './conto';
import { FREQ, SOFFI } from './soffi';
declare const claude: any;

/* ================= utilità ================= */
export const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const today = () => ymd();
export const mondayOf = (s: string) => { const d = parse(s); return addDays(s, -((d.getDay() + 6) % 7)); };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const fmtMin = (m: number) => { m = Math.round(m); const h = Math.floor(m / 60); return h ? `${h}h ${pad(m % 60)}m` : `${m}m`; };
export const fmtClock = (s: number) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(s % 60); };
export const dayLabel = (s: string, o: any = { weekday: 'short', day: 'numeric', month: 'short' }) => parse(s).toLocaleDateString('it-IT', o);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const range = (from: string, to: string) => { const r: string[] = []; for (let d = from; d <= to; d = addDays(d, 1)) r.push(d); return r; };
export const hm = (ts: number) => { const d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
export const toMin = (s: string) => { const [a, b] = s.split(':').map(Number); return a * 60 + b; };

/* ================= tipi ================= */
export type Prio = 'alta' | 'media' | 'bassa';
/** `desc` sono i dettagli di cosa va fatto: opzionale, le attività vecchie restano valide senza. */
/** `doneLog`: l'orario di ogni volta che l'attività è stata segnata come fatta. Serve a contare quante volte è stata fatta. */
export interface Task { id: string; title: string; emoji?: string; desc?: string; projectId?: string; goalId?: string; priority: Prio; due?: string; est?: number; today?: string; done: boolean; doneAt?: string; doneLog?: number[]; repeatOf?: string; order: number; created: string; /** i passi da spuntare uno per uno */ passi?: Passo[] }
export interface Passo { id: string; t: string; done?: boolean }
export interface Project { id: string; name: string; emoji?: string; desc: string; color: string; targetH: number; deadline?: string; archived?: boolean; /** ore a settimana: almeno e al massimo */ wMin?: number; wMax?: number }
export interface Session { id: string; date: string; start: number; end: number; sec: number; mode: string; name: string; projectId?: string; taskId?: string; habitId?: string; completed: boolean; pauses: number; rating?: number; pausa?: number /* secondi di pausa: interruzioni e pausa dopo la sessione */; stacchi?: [number, number][] /* da quando a quando, per ogni pausa */ }
/** `schedule` (0=domenica..6=sabato) limita l'abitudine a certi giorni della settimana: opzionale, se assente vale ogni giorno
 *  (comportamento di sempre). I giorni fuori schedule non contano né a favore né contro la serie o la percentuale. */
export interface Habit { id: string; name: string; emoji?: string; days: string[]; schedule?: number[]; ore?: Record<string, number> /* l'ora in cui l'hai spuntata, giorno per giorno */;
  /** quello che il timer trova già compilato quando parte da qui: tutto facoltativo */
  desc?: string; projectId?: string; taskId?: string; priority?: Prio; mode?: string; min?: number;
  /** quanto farne a settimana: giorni (volte) oppure ore */
  wk?: number; wkU?: 'volte' | 'ore' }
/** `links`: le cose su cui avanza un obiettivo a ore. Senza collegamento non avanza (lo chiede la pagina Obiettivi).
 *  `projectId` è il collegamento dei vecchi obiettivi e continua a valere. `doneOn` è il giorno in cui è stato raggiunto. */
export type LinkKind = 'project' | 'task' | 'habit' | 'all';
export interface GoalLink { k: LinkKind; id: string }
export interface Goal { id: string; name: string; emoji?: string; kind: 'ore' | 'attivita' | 'manuale'; target: number; unit?: string; projectId?: string; links?: GoalLink[]; deadline?: string; count?: number; created: string; doneOn?: string }
/** `days` (0=domenica..6=sabato) rende il blocco un modello ricorrente: non è mai un'occorrenza concreta su `date`,
 *  genera solo istanze virtuali (vedi blocksOn). `excl` sono le date della serie saltate/staccate. Campi opzionali
 *  e additivi: un blocco esistente senza questi campi resta un blocco concreto esattamente come prima. */
export interface Block { id: string; date: string; start: string; end: string; title: string; prio?: Prio; taskId?: string; projectId?: string; days?: number[]; excl?: string[]; cal?: boolean; desc?: string; /** la serie vale da questo giorno */ from?: string; /** e fino a questo compreso */ until?: string; /** avvisi suoi, in minuti prima dell'inizio (vuoto = nessuno). Se manca valgono quelli del Planner */ avv?: number[] }
export interface Note { id: string; text: string; title?: string; pinned?: boolean; updated: number }
/** `ts` è l'orario preciso in cui la distrazione è stata annotata: serve per capire in quali ore della
 *  giornata ti distrai. Campo opzionale e additivo: le distrazioni vecchie non ce l'hanno e restano valide. */
export interface Distr { id: string; text: string; date: string; done?: boolean; ts?: number }
export interface Timer { /** pausa scelta a mano dal pulsante «Pausa», senza una sessione prima */ sola?: boolean; mode: string; phase: 'work' | 'break'; total: number; startedAt: number | null; acc: number; name: string; projectId?: string; taskId?: string; habitId?: string; pauses: number; startTs: number | null; pausedAt?: number | null; hold?: number; after?: string; stacchi?: [number, number][]; fine?: number /* quando è finito davvero un timer rimasto aperto */ }

export const MODES: Record<string, { l: string; d: string }> = {
  pomodoro: { l: 'Pomodoro', d: '25 + 5' }, deep: { l: 'Profondo', d: '50 + 10' }, sprint: { l: 'Breve', d: '15 + 5' },
  long: { l: 'Lungo', d: '90 + 15' }, custom: { l: 'Personalizzato', d: 'scegli tu' }, stopwatch: { l: 'Cronometro', d: 'senza limite' },
};
export const COLORS = ['#2f5d8a', '#cf4a3c', '#e4b03a', '#73855a', '#7a6ea8', '#2f8a84', '#d9803f', '#9c5578', '#8a5a3b', '#5aa0c8', '#d47a9a', '#5b6573'];
/** il colore meno usato dai progetti: finché ce n'è uno libero, due progetti non si confondono */
export const coloreLibero = () => { const n = (c: string) => F.projects.filter(p => p.color === c).length; return COLORS.reduce((a, c) => n(c) < n(a) ? c : a); };
/* Tutto quello che l'app scrive nel vault sta sotto una cartella sola, divisa per tipo:
   FocusLab/{Focus, Tracker, Weekly Review, Note} */
export const DIR_NUOVI = '~/Documents/FocusLab';
export const SUB: Record<string, string> = { focus: 'Focus', tracker: 'Tracker', weekly: 'Weekly Review', nota: 'Note', monthly: 'Monthly Review', yearly: 'Yearly Review' };
/** la sottocartella giusta per il tipo di nota, attaccata alla cartella scelta nelle impostazioni */
export const subDir = (base: string, kind: string) => (base || DIR_NUOVI).replace(/[\\/]+$/, '') + '/' + (SUB[kind.split(':')[0]] || SUB.focus);

/** una cosa che vorresti fare: non è ancora un'attività, lo diventa quando premi «+» */
export interface Idea { id: string; text: string; emoji?: string; desc?: string; priority?: Prio; projectId?: string; due?: string; est?: number }
export interface Settings {
  idee?: Idea[];
  /** la pausa del Personalizzato l'hai scelta tu; se no segue la durata */
  pausaMia?: boolean;
  /** minuti del pulsante «Pausa» */
  pausaMin?: number;
  /** le meditazioni fatte: giorno, quando, secondi, quale respirazione */
  medi?: { d: string; ts: number; s: number; k: string }[];
  /** le pause prese da sole, col pulsante «Pausa»: quelle dopo una sessione stanno nella sessione */
  /** dove si salva: nota per Obsidian, documento di testo o foglio di calcolo */
  salvaIn?: 'obsidian' | 'testo' | 'foglio';
  /** i riquadri della Dashboard dove li hai messi tu; assente = com'era all'inizio */ dash?: Posto[]; /** 2 = salvati con le attività già dopo il timer */ dashV?: number;
  /** il menu come l'hai fatto tu */ menu?: MenuG[];
  soste?: { d: string; ts: number; s: number }[];
  /** false = il tutorial del primo accesso è ancora da mostrare */
  tut?: boolean;
  name: string; goalMin: number; mode: string; modes: Record<string, [number, number]>; autoBreak: boolean; autoNext: boolean;
  chime: boolean; chimeSound: string; avvSuono?: boolean; sites: string[]; dir: string; autoObs: boolean; onboarded: boolean; lastObs?: string; weeklySaved?: string; noteStamps?: Record<string, string>;
  /** avviso dei blocchi del Planner: -1 spento, 0 all'inizio (default), N = N minuti prima */
  blockAlert?: number;
  /** gli avvisi scelti nel Planner, anche più di uno: minuti prima dell'inizio. Se manca vale `blockAlert` */
  blockAlerts?: number[];
  /** true = niente spiegazioni passando sulle voci del menu di lato */
  noSpieg?: boolean;
  /** ora del promemoria serale del Tracker: se manca vale 21:00, vuota = spento. `trackCal`: ora con cui l'hai messo in Google Calendar */
  trackAlert?: string; trackCal?: string;
  /** ultimo resoconto del mese e dell'anno salvato: toglie il promemoria */
  recap?: { mese?: string; anno?: string };
  /** condizioni e privacy accettate: versione e giorno */
  cond?: { v: string; d: string };
  /** nome del vault e cartella per i link di Obsidian */
  vault?: string; vdir?: string;
  /** riflessione scritta a mano nella Weekly Review, una per settimana (chiave = lunedì) */
  reviews?: Record<string, Review>;
  /** la foto del profilo, già rimpicciolita (data URL) */
  photo?: string;
  /** suono di vittoria per traguardi e obiettivi: acceso se assente */
  win?: boolean;
  /** quante volte ogni traguardo è già stato annunciato: serve a suonare una volta sola */
  badgeSeen?: Record<string, number>;
  /** traguardi sbloccati con le versioni vecchie: id del traguardo → giorno in cui è scattato */
  badges?: Record<string, string>;
  /** traguardi scritti da te */
  myBadges?: MyBadge[];
  /** backup: giorno dell'ultimo backup scaricato, giorno da cui contare se non ne hai mai fatto uno,
   *  e giorno fino al quale hai rimandato il promemoria */
  lastBackup?: string; backupFrom?: string; backupSnooze?: string; prioF?: Prio[];
  /** le tre cose scelte la sera prima, per il giorno `d`, e l'ultima giornata chiusa */
  tre?: { d: string; ids: string[] }; chiusa?: string;
}
export type BadgeKind = 'giorno' | 'serie' | 'totale' | 'sessioni' | 'attivita' | 'giorni';
/** come si comporta: si rinnova ogni giorno, riparte da capo ogni volta che lo completi, oppure vale una volta sola */
export type BadgeMode = 'giorno' | 'ripeti' | 'una';
/** su cosa vale il traguardo: tutta l'app, oppure un progetto / obiettivo / abitudine preciso */
export type BadgeScope = 'all' | 'project' | 'goal' | 'habit';
/** `scope` e `refId` sono opzionali: i traguardi salvati prima valgono su tutta l'app, come sempre */
export interface MyBadge { id: string; name: string; kind: BadgeKind; target: number; scope?: BadgeScope; refId?: string; emoji?: string; mode?: BadgeMode }
export interface Review { good?: string; bad?: string; next?: string }
export interface Focus {
  settings: Settings; tasks: Task[]; projects: Project[]; sessions: Session[]; habits: Habit[]; goals: Goal[];
  blocks: Block[]; notes: Note[]; distr: Distr[]; timer: Timer; _u: Record<string, number>;
}
const defSettings = (): Settings => ({
  name: '', goalMin: 120, mode: 'pomodoro', modes: { pomodoro: [25, 5], deep: [50, 10], sprint: [15, 5], long: [90, 15], custom: [45, 10], stopwatch: [0, 5] },
  autoBreak: true, autoNext: false, chime: true, chimeSound: 'campanella', sites: [], dir: DIR_NUOVI, autoObs: true, onboarded: false, noteStamps: {},
});
export const newTimer = (mode: string, s: Settings, phase: 'work' | 'break' = 'work', keep?: Partial<Timer>): Timer => ({
  mode, phase, total: mode === 'stopwatch' && phase === 'work' ? 0 : (s.modes[mode]?.[phase === 'work' ? 0 : 1] ?? 25) * 60,
  startedAt: null, acc: 0, name: keep?.name || '', projectId: keep?.projectId, taskId: keep?.taskId, habitId: keep?.habitId, pauses: 0, startTs: null,
});
/** la pausa giusta per una durata, come negli altri timer: 25→5, 50→10, 90→15 */
export const pausaAuto = (min: number) => Math.max(1, Math.min(30, Math.round(min <= 50 ? min / 5 : 10 + (min - 50) / 8)));
export const pausaMia = () => F.settings.pausaMia ?? F.settings.modes.custom[1] !== 10;
/** durata e pausa del Personalizzato. `pausa` assente = resta quella scelta da te, o quella proporzionata; null = torna automatica */
export function setCustom(min: number, pausa?: number | null) {
  const mia = pausa === undefined ? pausaMia() : pausa !== null, p = pausa ?? (mia ? F.settings.modes.custom[1] : pausaAuto(min));
  upd('settings', s => ({ ...s, pausaMia: mia, modes: { ...s.modes, custom: [min, p] } }));
}
const seed = (): Focus => {
  const s = defSettings();
  return { settings: s, tasks: [], projects: [], sessions: [], habits: [], goals: [], blocks: [], notes: [], distr: [], timer: newTimer('pomodoro', s), _u: {} };
};

/* ================= archivio Focus (locale + database Claude) ================= */
const LSK = 'focuslab-v2', TLSK = 'focuslab-tracker';
const KEYS = ['settings', 'tasks', 'projects', 'habits', 'goals', 'blocks', 'notes', 'distr', 'timer'] as const;
/** `piena`: il browser non salva più. `rotta`: i dati salvati non si leggevano, la copia è stata messa da parte */
export const memoria = { piena: false, rotta: false };
function salvaRotto(k: string) { memoria.rotta = true; try { localStorage.setItem(k + '-rotto', localStorage.getItem(k) || ''); } catch (e) { } }
function scriviLs(k: string, v: any) {
  if (chiuso) return; let ok = true; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { ok = false; }
  if (memoria.piena === ok) { memoria.piena = !ok; setTimeout(emit); }
}
let chiuso = false;
/** toglie FocusLab da questo browser, senza toccare le altre app dello stesso indirizzo */
export function cancellaQui() { chiuso = true; esciSito(); Object.keys(localStorage).filter(k => k.startsWith('fl-') || k.startsWith('focuslab')).forEach(k => localStorage.removeItem(k)); location.reload(); }
export let F: Focus = (() => {
  try { const j = JSON.parse(localStorage.getItem(LSK) || 'null'); if (j) { const b = seed(); if (!Array.isArray(j.tasks ?? []) || !Array.isArray(j.sessions ?? [])) throw 0; return { ...b, ...j, settings: { ...b.settings, ...j.settings, modes: { ...b.settings.modes, ...(j.settings?.modes || {}) } } }; } } catch (e) { salvaRotto(LSK); }
  return seed();
})();
let ver = 0; const subs = new Set<() => void>();
const emit = () => { ver++; subs.forEach(f => f()); };
const sub = (f: () => void) => { subs.add(f); return () => subs.delete(f); };
export const useStore = () => { useSyncExternalStore(sub, () => ver); return F; };
const saveLocal = () => scriviLs(LSK, F);

/** `db` è il database di Claude (artifact), `sito` è vero quando sei entrato col tuo account sul sito. */
export const sync = { state: 'Salvato su questo dispositivo', db: null as any, uid: '', sito: false };
const LOCALE = 'Salvato su questo dispositivo';
const setSync = (t: string) => { sync.state = t; emit(); };
const dirty = new Set<string>(); let wt: any;
const monthKey = (d: string) => 'ses-' + d.slice(0, 7);
function markDirty(k: string) { F._u = { ...F._u, [k]: Date.now() }; dirty.add(k); clearTimeout(wt); wt = setTimeout(flush, 1200); }
let chain = Promise.resolve();
const online = () => !!sync.db || sync.sito;
const spedisci = (tipo: Conto.Tipo, k: string, d: any): Promise<void> => sync.sito ? Conto.scrivi({ tipo, chiave: k, u: d._u || 0, dati: d }) : sync.db.doc(`data/users/${sync.uid}/lists/${tipo}/${k}`).set(d);
const nonRiuscita = (e: any) => { console.error(e); if (e?.message === 'scaduto') { sync.sito = false; setSync('Accesso scaduto: entra di nuovo'); } else setSync(LOCALE + ' (sync non riuscita, riprovo)'); };
function flush() {
  saveLocal();
  if (!online()) return;
  const ks = [...dirty]; dirty.clear();
  ks.forEach(k => {
    chain = chain.then(() => online() ? spedisci('focus', k, { v: k.startsWith('ses-') ? F.sessions.filter(s => monthKey(s.date) === k) : (F as any)[k], _u: F._u[k] || 0 }) : undefined)
      .then(() => setSync('Sincronizzato ' + hm(Date.now()))).catch(e => { dirty.add(k); clearTimeout(wt); wt = setTimeout(flush, 30000); nonRiuscita(e); });
  });
}
export function set<K extends keyof Focus>(k: K, v: Focus[K]) { F = { ...F, [k]: v }; markDirty(k as string); saveLocal(); emit(); }
export const upd = <K extends keyof Focus>(k: K, fn: (v: Focus[K]) => Focus[K]) => set(k, fn(F[k]));
export function setSessions(list: Session[], changedDates: string[]) { F = { ...F, sessions: list }; new Set(changedDates.map(monthKey)).forEach(markDirty); saveLocal(); emit(); }
export function replaceAll(d: Focus) { F = { ...seed(), ...d }; KEYS.forEach(k => markDirty(k)); new Set(F.sessions.map(s => monthKey(s.date))).forEach(markDirty); saveLocal(); emit(); }

/* ================= archivio Tracker ================= */
export const T: { days: Record<string, any>; settings: any } = (() => {
  try { const j = JSON.parse(localStorage.getItem(TLSK) || '{}'); return { days: j.days || {}, settings: { dir: DIR_NUOVI, auto: true, last: {}, ...(j.settings || {}) } }; } catch (e) { salvaRotto(TLSK); return { days: {}, settings: { dir: DIR_NUOVI, auto: true, last: {} } }; }
})();
let tq: Record<string, any> = {};
export const tSaveLocal = () => scriviLs(TLSK, T);
export function tPersist(key: string) {
  if (key !== '_settings') T.days[key]._u = Date.now();
  tSaveLocal(); emit(); tSpedisci(key, 900);
}
/* Mentre scrivi, il dato va subito in memoria; salvataggio, resto dell'app e cloud aspettano che ti fermi.
   Così ogni lettera costa pochissimo, anche con anni di giorni salvati. */
const tSporchi = new Set<string>(); let tAtt: any;
export function tSvuota() { clearTimeout(tAtt); if (!tSporchi.size) return; const ks = [...tSporchi]; tSporchi.clear(); tSaveLocal(); emit(); ks.forEach(k => tSpedisci(k, 900)); }
export function tSegna(key: string, ms = 600) { if (key !== '_settings') T.days[key]._u = Date.now(); tSporchi.add(key); clearTimeout(tAtt); tAtt = setTimeout(tSvuota, ms); }
export function tScrivi(giorno: string, k: string, v: any, ms = 600) {
  const d = T.days[giorno] || (T.days[giorno] = {}); if (v === undefined || v === '') delete d[k]; else d[k] = v; tSegna(giorno, ms);
}
addEventListener('pagehide', tSvuota); document.addEventListener('visibilitychange', () => { if (document.hidden) tSvuota(); });
/* ---- com'è fatto il Tracker: lo decide chi lo usa, con «Costruisci tracker» ---- */
/** posto di un riquadro nella Dashboard: colonna, larghezza su quattro, nascosto */
export interface Posto { k: string; x: number; w: number; off?: boolean }
/** un gruppo del menu: `l` = nome scelto da te, `off` = nascosta, `tel` = sempre in vista sul telefono */
export interface MenuG { t: string; v: { k: string; l?: string; off?: boolean; tel?: boolean }[] }
export type Tipo = 'chk' | 'scale' | 'stelle' | 'facce' | 'perc' | 'num' | 'time' | 'arco' | 'text' | 'long' | 'dom' | 'deep' | 'yn' | 'one' | 'tags' | 'med' | 'info';
export interface Campo { k: string; ty: Tipo; l: string; ph?: string; /** unità */ u?: string; st?: number; mn?: number; mx?: number; /** opzioni: [valore, scritta] */ o?: [string, string][]; h?: string; q?: string; /** più è basso meglio è */ bad?: boolean; /** giorni della settimana; assente = sempre */ gg?: number[]; /** compare solo se quest'altra voce è compilata */ se?: string; dose?: string; base?: string }
export interface Sez { id: string; t: string; ic: string; c: string; note?: string; wide?: boolean; /** i farmaci della sezione: di ieri, o di oggi e di ieri; assente = di oggi */ far?: 'ieri' | 'due'; f: Campo[] }
/** `dal` = giorno in cui è stato creato; `arch` = voci tolte: servono a leggere i giorni vecchi */
export interface Schema { _u: number; dal: string; sez: Sez[]; arch: Campo[] }
export const schema = (): Schema | undefined => T.settings.schema;
/** Le voci usate prima di «Costruisci tracker». Non stanno nel codice: sono di chi le ha scritte, quindi arrivano dai suoi dati (Impostazioni → Ripristina backup). */
export interface Prima {
  sez: any[]; ieri: any[]; dose?: Record<string, string>; doseDal?: string; unica?: { imp: string; toglie: string[]; resta: string; l: string; base: string };
  /** proprietà in cima alla nota: 'sn' = sì o no, 'qta' = quantità */ testa?: [string, 'sn' | 'qta'][];
  soglie?: { k: string; t: string; c: string; peso: number; u: string; da: number; bene?: string; fino?: number }[];
  yn?: { k: string; t: string; min: number; c: string; senza: string }[]; segni?: { k: string; t: string; c: string }; focus?: { k: string; t: string; max: number; c: string }[];
}
export const prima = (): Prima | undefined => T.settings.prima;
let ded: { n: string; l: Campo[] } | undefined;
/** senza quelle definizioni, le voci vecchie si ricavano da quello che c'è scritto: i dati si leggono lo stesso */
export const dedotte = (): Campo[] => {
  const n = Object.keys(T.days).length + '|' + (schema()?._u || 0); if (ded?.n === n) return ded.l;
  const m = new Map<string, Tipo>();
  Object.values(T.days).forEach((d: any) => Object.keys(d || {}).forEach(x => { if (/^(_|v_)/.test(x) || d[x] == null || d[x] === '') return;
    const f = x.match(/^(.+)_(ok|mg|ora)$/); if (f && (f[2] !== 'ora' || d[f[1] + '_mg'] || d[f[1] + '_ok'])) { m.set(f[1], 'med'); return; }
    const a = x.match(/^(.+)_(qta|q)$/); if (a && d[a[1]] !== undefined) return;
    if (!m.has(x)) m.set(x, Array.isArray(d[x]) ? 'tags' : typeof d[x] === 'boolean' ? 'chk' : d[x] === 'si' || d[x] === 'no' ? 'yn' : /^-?\d+([.,]\d+)?$/.test(String(d[x])) ? 'num' : 'text'); }));
  const l = [...m.keys()].sort().map((k): Campo => { const t = k.replace(/^oggi_/, '').replace(/_/g, ' '); return { k, ty: m.get(k)!, l: t[0].toUpperCase() + t.slice(1) + (m.has('oggi_' + k) ? ' (giorno prima)' : '') }; });
  ded = { n, l }; return l;
};
/** i farmaci delle voci di prima, senza «oggi_» */
export const farmaciPrima = (): string[] => [...new Set((prima()?.ieri || dedotte()).filter((c: any) => c.ty === 'med').map((c: any) => c.k.replace(/^oggi_/, '')))] as string[];
export const campi = (): Campo[] => schema()?.sez.flatMap(s => s.f) || [];
export const NUMERICI: Tipo[] = ['scale', 'stelle', 'facce', 'perc', 'num', 'arco'];
export const unita = (c: Campo) => c.ty === 'scale' ? '/' + (c.mx ?? 10) : c.ty === 'stelle' || c.ty === 'facce' ? '/5' : c.ty === 'perc' ? '%' : c.ty === 'arco' ? ' ore' : c.u ? ' ' + c.u : '';
/** le voci a numeri del tuo Tracker: sono quelle che finiscono in grafici, medie e review */
export const trk = (): [string, string, string][] => { const n = campi().filter(c => NUMERICI.includes(c.ty)); return n.length ? n.map(c => [c.k, c.l, unita(c)]) : TRK; };
/** manda al cloud una giornata del Tracker così com'è, senza cambiarne la data di modifica */
function tSpedisci(key: string, ms: number) {
  if (!online()) return;
  clearTimeout(tq[key]); tq[key] = setTimeout(() => {
    delete tq[key];
    chain = chain.then(() => online() ? spedisci('tracker', key, key === '_settings' ? T.settings : T.days[key]) : undefined)
      .then(() => setSync('Sincronizzato ' + hm(Date.now()))).catch(e => { if (!tq[key]) tSpedisci(key, 30000); nonRiuscita(e); });
  }, ms);
}

/* ================= sincronizzazione ================= */
type Doc = { id: string; d: any };
/** Prende dal cloud solo quello che è più recente di qui; quello che qui è più recente resta e viene rimandato. */
function fondi(tipo: Conto.Tipo, docs: Doc[], primo = false) {
  let cambiato = false;
  if (tipo === 'focus') {
    let nf: any = { ...F }; const u = { ...F._u };
    docs.forEach(({ id: k, d }) => {
      if (!d) return;
      if ((d._u || 0) > (u[k] || 0)) {
        if (k.startsWith('ses-')) nf.sessions = [...nf.sessions.filter((x: Session) => monthKey(x.date) !== k), ...(d.v || [])];
        else nf[k] = k === 'settings' ? { ...defSettings(), ...d.v } : d.v;
        u[k] = d._u; dirty.delete(k); cambiato = true;
      } else if (primo && (u[k] || 0) > (d._u || 0)) dirty.add(k);
    });
    if (cambiato) { F = { ...nf, _u: u }; saveLocal(); }
  } else {
    docs.forEach(({ id: k, d }) => {
      if (!d) return;
      if (k === '_settings') { 
        // lo schema del Tracker viaggia con la sua data: vince sempre il più recente
        const mio = T.settings.schema, suo = d.schema; if (primo) { Object.assign(T.settings, d); cambiato = true; }
        if ((mio?._u || 0) > (suo?._u || 0)) { T.settings.schema = mio; if (primo) tSpedisci('_settings', 300); } else if (suo && (suo._u || 0) > (mio?._u || 0)) { T.settings.schema = suo; cambiato = true; }
        return; }
      const loc = T.days[k];
      if (!loc || (d._u || 0) > (loc._u || 0)) { T.days[k] = { ...d }; cambiato = true; } else if (primo && (loc._u || 0) > (d._u || 0)) tSpedisci(k, 300);
    });
    if (cambiato) tSaveLocal();
  }
  if (cambiato) emit();
}
/* due schede aperte: ognuna teneva la sua copia e l'ultima che salvava cancellava il lavoro dell'altra.
   Ora ogni scheda prende dall'altra quello che è più recente, pezzo per pezzo. */
addEventListener('storage', e => {
  if (chiuso || (e.key !== LSK && e.key !== TLSK)) return;
  if (e.newValue === null) { chiuso = true; location.reload(); return; } // cancellato dall'altra scheda
  try { const j = JSON.parse(e.newValue);
    if (e.key === LSK) { const u = j._u || {}, mio = Object.keys(F._u).some(k => (F._u[k] || 0) > (u[k] || 0));
      fondi('focus', Object.keys(u).map(k => ({ id: k, d: { _u: u[k], v: k.startsWith('ses-') ? (j.sessions || []).filter((s: Session) => monthKey(s.date) === k) : j[k] } }))); if (mio) saveLocal(); }
    else { const mio = Object.keys(T.days).some(k => (T.days[k]._u || 0) > (j.days?.[k]?._u || 0)), sc = T.settings.schema;
      fondi('tracker', Object.entries(j.days || {}).map(([id, d]) => ({ id, d })));
      T.settings = { ...j.settings }; if ((sc?._u || 0) > (j.settings?.schema?._u || 0)) T.settings.schema = sc; if (mio) tSaveLocal(); emit(); }
  } catch (x) { console.error(x); }
});
/** la prima volta: rimanda anche quello che nel cloud non c'è ancora */
function mancanti(fk: Set<string>, tk: Set<string>) {
  Object.keys(F._u).forEach(k => { if (!fk.has(k)) dirty.add(k); });
  Object.keys(T.days).forEach(k => { if (!tk.has(k) && T.days[k]._u) tSpedisci(k, 300); });
  stale = fermaVecchio() || (stale && !F.timer.startedAt && F.timer.acc === stale.sec ? stale : null);
  flush(); setSync('Sincronizzato'); emit();
}
export async function startSync() {
  if (typeof (globalThis as any).claude === 'undefined') { if (Conto.conto()) await avviaSito(); return; }
  try {
    const user = await claude.use('user'), db = await claude.use('db');
    if (!user || !db) return;
    const id = await user.id(); if (!id) return;
    const to = setTimeout(() => setSync('Sync lenta: intanto salvo su questo dispositivo'), 10000);
    const cf = db.collection(`data/users/${id}/lists/focus`), ct = db.collection(`data/users/${id}/lists/tracker`), docs = (s: any): Doc[] => s.docs.map((x: any) => ({ id: x.id, d: x.data() }));
    const [fs, ts] = await Promise.all([cf.get(), ct.get()]);
    clearTimeout(to);
    sync.db = db; sync.uid = id;
    fondi('focus', docs(fs), true); fondi('tracker', docs(ts), true);
    // da una copia in memoria non si può dire cosa manca davvero: in quel caso rimando solo quello che è cambiato qui
    const certo = !fs.metadata?.fromCache && !ts.metadata?.fromCache;
    mancanti(new Set(certo ? docs(fs).map(x => x.id) : Object.keys(F._u)), new Set(certo ? docs(ts).map(x => x.id) : Object.keys(T.days)));
    // da qui in poi le modifiche fatte su un altro dispositivo arrivano da sole
    try { cf.onSnapshot((s: any) => fondi('focus', docs(s)), (e: any) => console.error(e)); ct.onSnapshot((s: any) => fondi('tracker', docs(s)), (e: any) => console.error(e)); } catch (e) { console.error(e); }
  } catch (e) { console.error(e); setSync(LOCALE); }
}

/* ---- accesso dal sito ---- */
const K_DI = 'fl-conto-id'; // di quale account sono i dati che stanno in questo browser
const nDati = (f: any, t: any) => ({ sessioni: f.sessions.length, attivita: f.tasks.length, giorni: Object.keys(t).length, altro: f.habits.length + f.projects.length + f.notes.length + f.goals.length + f.blocks.length + f.distr.length });
export type Quanti = ReturnType<typeof nDati>;
const vuoto = (q: Quanti) => !(q.sessioni + q.attivita + q.giorni + q.altro);
const separa = (l: Conto.Riga[], t: Conto.Tipo): Doc[] => l.filter(r => r.tipo === t).map(r => ({ id: r.chiave, d: r.dati }));
let giro: any = null, staGirando = false;
async function guarda() {
  if (!sync.sito || staGirando || document.hidden) return; staGirando = true;
  try {
    const l = await Conto.elenco(), nuovi = await Conto.contenuti(l.filter(r => r.chiave !== '_settings' && r.u > ((r.tipo === 'focus' ? F._u[r.chiave] : T.days[r.chiave]?._u) || 0)));
    fondi('focus', separa(nuovi, 'focus')); fondi('tracker', separa(nuovi, 'tracker'));
    if (!/^Sincronizzato/.test(sync.state)) { setSync('Sincronizzato'); if (dirty.size) flush(); }
  } catch (e) { nonRiuscita(e); } finally { staGirando = false; }
}
function ascolta() {
  clearInterval(giro); giro = setInterval(guarda, 15000);
  document.addEventListener('visibilitychange', guarda); addEventListener('online', guarda);
}
/** Dopo l'accesso. Se sia qui sia nell'account ci sono dati di origine diversa non scelgo io: torno i due conteggi. */
export async function avviaSito(scelta?: 'account' | 'dispositivo'): Promise<{ qui: Quanti; account: Quanti } | null> {
  const c = Conto.conto(); if (!c) return null;
  try {
    let l = await Conto.elenco();
    if (localStorage.getItem(K_DI) !== c.id) {
      const cont = await Conto.contenuti(l), fd = separa(cont, 'focus'), g = (k: string) => fd.find(x => x.id === k)?.d?.v || [];
      const qui = nDati(F, T.days), account = nDati({ sessions: fd.filter(x => x.id.startsWith('ses-')).flatMap(x => x.d.v), tasks: g('tasks'), habits: g('habits'), projects: g('projects'), notes: g('notes'), goals: g('goals'), blocks: g('blocks'), distr: g('distr') }, Object.fromEntries(separa(cont, 'tracker').filter(x => x.id !== '_settings').map(x => [x.id, 1])));
      if (!scelta && !vuoto(qui) && !vuoto(account)) return { qui, account };
      if (scelta ? scelta === 'account' : !vuoto(account)) { // vince l'account: qui si riparte da zero e arriva tutto da lì
        F = seed(); T.days = {}; stale = null;
      } else { // vince questo dispositivo: tutto quello che c'è qui diventa la versione nuova
        await Conto.svuota(); l = [];
        const ora = Date.now(); F = { ...F, _u: Object.fromEntries([...KEYS, ...new Set(F.sessions.map(s => monthKey(s.date)))].map(k => [k, ora])) };
        Object.values(T.days).forEach(d => { d._u ||= ora; });
      }
      localStorage.setItem(K_DI, c.id); saveLocal(); tSaveLocal();
    }
    sync.sito = true; sync.uid = c.id;
    const tutto = await Conto.contenuti(l);
    fondi('focus', separa(tutto, 'focus'), true); fondi('tracker', separa(tutto, 'tracker'), true);
    mancanti(new Set(l.filter(r => r.tipo === 'focus').map(r => r.chiave)), new Set(l.filter(r => r.tipo === 'tracker').map(r => r.chiave)));
    ascolta();
  } catch (e: any) { if (localStorage.getItem(K_DI) === c.id && e?.message !== 'scaduto') { sync.sito = true; ascolta(); } nonRiuscita(e); throw e; }
  return null;
}
export function esciSito() { clearInterval(giro); sync.sito = false; Conto.esci(); setSync(LOCALE); }

/* ================= calcoli ================= */
/** Blocchi effettivi di un giorno: quelli concreti (senza `days`, come sempre) più le istanze virtuali generate
 *  al volo dai modelli ricorrenti per quel giorno della settimana, escluse quelle in `excl`. Le istanze virtuali
 *  non vengono mai scritte in F.blocks: esistono solo per la visualizzazione. */
export function blocksOn(date: string): Block[] {
  const dow = parse(date).getDay();
  const real = F.blocks.filter(b => b.date === date && !b.days);
  const virtual = F.blocks.filter(b => b.days?.includes(dow) && !(b.excl || []).includes(date) && (!b.from || date >= b.from) && (!b.until || date <= b.until))
    .map(b => ({ ...b, date, id: b.id + '#' + date, days: undefined, excl: undefined, from: undefined, until: undefined } as Block));
  return [...real, ...virtual].sort((a, b) => toMin(a.start) - toMin(b.start));
}
export const secOn = (d: string, list = F.sessions) => list.filter(s => s.date === d).reduce((a, s) => a + s.sec, 0);
export const minOn = (d: string) => secOn(d) / 60;
/** I giorni in cui l'attività è stata portata a termine: rifacendola può essere più di uno.
 *  Le attività vecchie, senza `doneLog`, continuano a valere per il loro `doneAt` di sempre. */
export const doneDays = (t: Task): string[] => t.doneLog?.length ? t.doneLog.map(ms => ymd(new Date(ms))) : (t.done && t.doneAt ? [t.doneAt] : []);
export const doneOn = (t: Task, d: string) => doneDays(t).includes(d);
/** Le attività portate a termine in quel giorno. Una chiusa due volte lo stesso giorno compare una volta sola. */
export const tasksDoneOn = (d: string) => F.tasks.filter(t => doneOn(t, d));
/** Quante volte, in tutto, sono state portate a termine delle attività in quei giorni: ogni volta conta. */
export const doneCountIn = (days: string[]) => F.tasks.reduce((a, t) => a + doneDays(t).filter(x => days.includes(x)).length, 0);
export const activeDay = (d: string) => F.sessions.some(s => s.date === d) || F.tasks.some(t => doneOn(t, d)) || F.habits.some(h => h.days.includes(d));
export function streak() { let n = 0, d = today(); if (!activeDay(d)) d = addDays(d, -1); while (activeDay(d)) { n++; d = addDays(d, -1); } return n; }
/** vero se `h` è prevista nel giorno `d` (sempre, se `schedule` non è impostato) */
export const habitDue = (h: Habit, d: string) => !h.schedule || h.schedule.includes(parse(d).getDay());
/** serie di giorni consecutivi fatti: i giorni non previsti da `schedule` vengono saltati senza interrompere né contare la serie */
export function hStreak(h: Habit) {
  let n = 0, d = today(), guard = 0;
  if (habitDue(h, d) && !h.days.includes(d)) d = addDays(d, -1);
  while (guard++ < 3660) {
    if (!habitDue(h, d)) { d = addDays(d, -1); continue; }
    if (!h.days.includes(d)) break;
    n++; d = addDays(d, -1);
  }
  return n;
}
export const isToday = (t: Task, d = today()) => t.done ? doneOn(t, d) : (t.today === d || (!!t.due && t.due <= d));
/** Le attività su cui è già stato registrato del tempo di focus (tutte, o solo in un giorno). */
export const workedSet = (d?: string) => {
  const s = new Set<string>();
  F.sessions.forEach(x => { if (x.taskId && x.sec > 0 && (!d || x.date === d)) s.add(x.taskId); });
  return s;
};
/** "In corso": solo quella su cui stai lavorando adesso, cioè quella collegata al timer acceso o in pausa.
 *  Ne esiste una sola per volta: una cosa iniziata ieri e lasciata lì torna "da fare". */
export const isCorso = (t: Task, _w?: Set<string>) => !t.done && F.timer.taskId === t.id && (!!F.timer.startedAt || F.timer.acc > 0);
/** Il filtro per priorita e uno solo in tutta l'app: scelto in Dashboard, vale anche in Attivita, e viceversa.
 *  Vuoto (o tutte e tre) vuol dire nessun filtro. */
export const prioToggle = (p: Prio) => {
  const cur = F.settings.prioF || [], next = cur.includes(p) ? cur.filter(x => x !== p) : [...cur, p];
  upd('settings', s => ({ ...s, prioF: next.length === 3 ? [] : next }));
};
export const prioPass = (t: { priority: Prio }) => { const f = F.settings.prioF; return !f || !f.length || f.includes(t.priority); };
/** Le copie della stessa attività (quelle nate da «Rifalla») si riconoscono dal titolo e contano come una sola. */
export const chiaveT = (t: { title: string }) => t.title.trim().toLowerCase();
/** Una riga sola per attività: vince quella ancora da fare, altrimenti l'ultima completata. Due copie entrambe
 *  da fare restano visibili tutte e due, così non se ne perde nessuna. */
export function raggruppa(list: Task[]): Task[] {
  const aperte = new Set(list.filter(t => !t.done).map(chiaveT)), viste = new Map<string, Task>();
  const ultima = (t: Task) => t.doneLog?.length ? t.doneLog[t.doneLog.length - 1] : t.doneAt ? +parse(t.doneAt) : 0;
  list.forEach(t => { const k = chiaveT(t), v = viste.get(k); if (t.done && !aperte.has(k) && (!v || ultima(t) > ultima(v))) viste.set(k, t); });
  return list.filter(t => !t.done || viste.get(chiaveT(t)) === t);
}
const somma = (ses: Session[]) => ({
  lavoro: ses.reduce((a, s) => a + s.sec, 0),
  pausa: ses.some(s => s.pausa !== undefined) ? ses.reduce((a, s) => a + (s.pausa || 0), 0) : null,
  sessioni: [...ses].sort((a, b) => a.start - b.start),
});
/** Focus, pausa e sessioni di un'attività con tutte le sue copie: sempre, o solo nei giorni indicati. */
export function tempiDi(t: Task, days?: string[]) {
  const ts = F.tasks.filter(x => chiaveT(x) === chiaveT(t)), ids = new Set(ts.map(x => x.id));
  return { ...somma(F.sessions.filter(s => s.taskId && ids.has(s.taskId) && s.sec > 0 && (!days || days.includes(s.date)))),
    volte: ts.reduce((a, x) => a + doneDays(x).filter(d => !days || days.includes(d)).length, 0), quando: spunte(ts, days) };
}
/** una volta che la cosa è stata fatta: il giorno, e l'ora se è stata registrata (le più vecchie non ce l'hanno) */
export interface Volta { d: string; ms?: number }
const spunte = (ts: Task[], days?: string[]): Volta[] => ts.flatMap((t): Volta[] => t.doneLog?.length ? t.doneLog.map(ms => ({ d: ymd(new Date(ms)), ms })) : doneDays(t).map(d => ({ d })))
  .filter(x => !days || days.includes(x.d)).sort((a, b) => a.d.localeCompare(b.d) || (a.ms || 0) - (b.ms || 0));
const giorno = (d: string) => dayLabel(d, { weekday: 'short', day: 'numeric', month: 'short' });
export const voltaTxt = (x: Volta) => giorno(x.d) + (x.ms ? ' alle ' + hm(x.ms) : '');
/** da che ora a che ora è durata una sessione */
export const dalleAlle = (s: Session) => hm(s.start) + '–' + hm(s.end || s.start + s.sec * 1000);
/** Di una sessione, da che ora a che ora sei stato in focus e da che ora a che ora in pausa. Nelle sessioni salvate prima
 *  l'ora delle pause non c'è: `pausa` resta vuota. */
export function fasce(s: Session): { focus: string; pausa: string } {
  const f = (l: [number, number][]) => l.map(([a, b]) => hm(a) + '–' + hm(b)).join(', '), fine = s.end || s.start + s.sec * 1000, st = s.stacchi || [], foc: [number, number][] = [];
  let da = s.start; st.filter(x => x[0] < fine).forEach(([a, b]) => { if (a > da) foc.push([da, a]); da = b; }); if (fine > da) foc.push([da, fine]);
  return { focus: f(foc), pausa: f(st) };
}
/** Quando è stata svolta una cosa, in una riga (serve alle note di Obsidian). In un giorno solo bastano le ore; su più giorni, giorno e ora di ogni volta
 *  che è stata fatta (o l'ultima sessione, se non è finita). Negli elenchi di sempre, senza `days`, solo l'ultima volta. */
export function orari(v: { sessioni: Session[]; quando: Volta[] }, days?: string[]): string {
  const q = v.quando, se = v.sessioni;
  if (days?.length === 1) { const ul = q[q.length - 1]?.ms; return [se.length ? (se.length > 3 ? `${se.length} sessioni, ` : '') + se.slice(-3).map(dalleAlle).join(', ') : '', ul ? 'fatta alle ' + hm(ul) : ''].filter(Boolean).join(' · '); }
  if (q.length) { const n = days ? 7 : 1; return (days ? 'fatta ' : 'ultima volta ') + (days && q.length > n ? `${q.length} volte, le ultime ` : '') + q.slice(-n).map(voltaTxt).join(', '); }
  const s = se[se.length - 1]; return s ? `ultima sessione ${giorno(s.date)}, ${dalleAlle(s)}` : '';
}
/** l'emoji davanti al nome, se c'è */
export const conE = (x?: { emoji?: string } | null) => x?.emoji ? x.emoji + ' ' : '';
/** Una riga di «Fatto»: un'attività completata o un'abitudine, nei giorni considerati. `pausa` è null se
 *  nessuna sessione ce l'ha registrata (quelle salvate prima): meglio non scrivere uno zero falso. */
export interface Voce { key: string; emoji?: string; nome: string; abit: boolean; fatta: boolean; volte: number; lavoro: number; pausa: number | null; sessioni: Session[]; quando: Volta[]; projectId?: string; prio?: Prio }
/** Con `anche` ci sono pure le cose su cui hai lavorato senza finirle: così la somma torna con le ore totali. */
export function fatti(days: string[], anche = false): Voce[] {
  const voce = (key: string, nome: string, abit: boolean, volte: number, ses: Session[], emoji?: string, quando: Volta[] = []): Voce => ({ key, nome, quando, emoji, abit, volte, fatta: volte > 0, ...somma(ses) });
  const nelPeriodo = F.sessions.filter(s => days.includes(s.date) && s.sec > 0);
  // le attività con lo stesso titolo (le copie di «Rifalla») finiscono in una riga sola
  const m = new Map<string, Task[]>();
  const toccate = new Set(nelPeriodo.map(s => s.taskId));
  F.tasks.filter(t => doneDays(t).some(d => days.includes(d)) || (anche && toccate.has(t.id))).forEach(t => m.set(chiaveT(t), []));
  F.tasks.forEach(t => m.get(chiaveT(t))?.push(t));
  const attivita = [...m].map(([k, ts]) => {
    const ids = new Set(ts.map(t => t.id));
    return voce('a:' + k, ts[0].title, false, ts.reduce((a, t) => a + doneDays(t).filter(d => days.includes(d)).length, 0),
      nelPeriodo.filter(s => s.taskId && ids.has(s.taskId)), ts.find(t => t.emoji)?.emoji, spunte(ts, days));
  }).map(v => { const ts = m.get(v.key.slice(2))!, u = ts[ts.length - 1]; return { ...v, projectId: u.projectId || ts.find(t => t.projectId)?.projectId || v.sessioni.find(s => s.projectId)?.projectId, prio: u.priority }; });
  const abitudini = F.habits.map(h => voce('h:' + h.id, h.name, true, h.days.filter(d => days.includes(d)).length, nelPeriodo.filter(s => s.habitId === h.id), h.emoji, h.days.filter(d => days.includes(d)).sort().map(d => ({ d, ms: h.ore?.[d] }))))
    .map((v, i) => ({ ...v, projectId: F.habits[i].projectId || v.sessioni.find(s => s.projectId)?.projectId, prio: F.habits[i].priority })).filter(v => v.volte || v.sessioni.length);
  if (!anche) return [...attivita, ...abitudini];
  // sessioni senza attività né abitudine (o collegate a cose cancellate), una riga per nome
  const noti = new Set([...F.tasks.map(t => t.id), ...F.habits.map(h => h.id)]), sciolte = new Map<string, Session[]>();
  nelPeriodo.filter(s => !(s.taskId && noti.has(s.taskId)) && !(s.habitId && noti.has(s.habitId)))
    .forEach(s => { const k = s.name || 'Senza attività'; sciolte.set(k, [...(sciolte.get(k) || []), s]); });
  return [...attivita, ...abitudini, ...[...sciolte].map(([k, ss]) => ({ ...voce('s:' + k, k, false, 0, ss), projectId: ss.find(s => s.projectId)?.projectId }))].sort((a, b) => b.lavoro - a.lavoro);
}
/** Percentuali intere che sommano a 100: i resti vanno a chi ne ha di più. */
export function cento(v: number[]): number[] {
  const tot = v.reduce((a, x) => a + x, 0); if (!tot) return v.map(() => 0);
  const q = v.map(x => x / tot * 100), out = q.map(Math.floor); let r = 100 - out.reduce((a, x) => a + x, 0);
  q.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (r-- > 0) out[i]++; }); return out;
}
export const pctTxt = (p: number) => p ? p + '%' : '<1%';
export interface Quota { k: string; nome: string; sec: number; pct: number; projectId?: string }
/** Come si divide il tempo di focus di quei giorni. Ogni sessione conta una volta sola: per l'attività, se no per l'abitudine, se no per il nome. */
export function quote(days: string[], per: 'attivita' | 'progetto'): Quota[] {
  const m = new Map<string, Quota>();
  F.sessions.filter(s => days.includes(s.date) && s.sec > 0).forEach(s => {
    const t = F.tasks.find(x => x.id === s.taskId), h = F.habits.find(x => x.id === s.habitId), p = F.projects.find(x => x.id === s.projectId);
    const [k, nome] = per === 'progetto' ? [p?.id || '', p ? conE(p) + p.name : 'Senza progetto'] : t ? ['a:' + chiaveT(t), conE(t) + t.title] : h ? ['h:' + h.id, conE(h) + h.name] : ['s:' + s.name, s.name || 'Senza attività'];
    const q = m.get(k) || { k, nome, sec: 0, pct: 0, projectId: p?.id }; q.sec += s.sec; m.set(k, q);
  });
  const l = [...m.values()].sort((a, b) => b.sec - a.sec), c = cento(l.map(x => x.sec)); return l.map((x, i) => ({ ...x, pct: c[i] }));
}
/** Le abitudini in quei giorni: tempo, giorni in cui l'hai fatta (spuntata o cronometrata), e a cosa erano collegate. */
export function abitudiniIn(days: string[]) {
  return F.habits.map(h => {
    const ss = F.sessions.filter(s => s.habitId === h.id && s.sec > 0 && days.includes(s.date)), fatti = days.filter(d => h.days.includes(d) || ss.some(s => s.date === d));
    const att = [...new Set([...ss.map(s => s.taskId), h.taskId])].map(id => F.tasks.find(t => t.id === id)).filter(Boolean) as Task[], pro = [...new Set([...ss.map(s => s.projectId), h.projectId])].map(id => F.projects.find(p => p.id === id)).filter(Boolean) as Project[];
    return { h, sec: ss.reduce((a, s) => a + s.sec, 0), giorni: fatti, previsti: days.filter(d => habitDue(h, d)).length, attivita: [...new Set(att.map(t => conE(t) + t.title))], progetti: pro.map(p => conE(p) + p.name) };
  }).sort((a, b) => b.sec - a.sec || b.giorni.length - a.giorni.length);
}
/** L'obiettivo settimanale di un'abitudine: a che punto sei. Null se non ne ha uno. */
export function abitSett(h: Habit, mon = mondayOf(today())) {
  if (!h.wk) return null;
  const days = range(mon, addDays(mon, 6)), ss = F.sessions.filter(s => s.habitId === h.id && s.sec > 0 && days.includes(s.date)), ore = h.wkU === 'ore';
  const val = ore ? ss.reduce((a, s) => a + s.sec, 0) / 3600 : days.filter(d => h.days.includes(d) || ss.some(s => s.date === d)).length;
  return { val, ok: val + 1e-6 >= h.wk, pct: Math.min(100, val / h.wk * 100), txt: ore ? `${fmtMin(val * 60)} su ${fmtMin(h.wk * 60)}` : `${val} su ${h.wk} ${h.wk === 1 ? 'volta' : 'volte'}` };
}
/** Spunta l'abitudine da sola quando il timer ha raggiunto i minuti previsti in quel giorno, sommando le sessioni.
 *  Se non ha una durata basta una sessione portata a termine. */
function spuntaDaSola(s: Session) {
  const h = F.habits.find(x => x.id === s.habitId); if (!h || h.days.includes(s.date)) return;
  const min = h.mode !== 'stopwatch' && h.min, fatto = F.sessions.filter(x => x.habitId === h.id && x.date === s.date).reduce((a, x) => a + x.sec, 0);
  if (min ? fatto + 1 < min * 60 : !s.completed) return;
  upd('habits', hs => hs.map(x => x.id === h.id ? { ...x, days: [...x.days, s.date], ore: { ...x.ore, [s.date]: s.end } } : x));
  events.toast(`Abitudine spuntata: ${h.name} ✓`);
}
/** Le ore della settimana su un progetto rispetto a quelle che gli hai dato. «Indietro» guarda solo i giorni già passati. */
export function budget(p: Project, mon = mondayOf(today())) {
  if (!p.wMin && !p.wMax) return null;
  const ore = F.sessions.filter(s => s.projectId === p.id && s.date >= mon && s.date <= addDays(mon, 6)).reduce((a, s) => a + s.sec, 0) / 3600;
  const g = mon === mondayOf(today()) ? (parse(today()).getDay() + 6) % 7 : mon > today() ? 0 : 7, atteso = (p.wMin || 0) * g / 7;
  const stato: 'troppo' | 'indietro' | 'ok' = p.wMax && ore > p.wMax + 1e-6 ? 'troppo' : p.wMin && ore + 1e-6 < p.wMin && (g === 7 || ore < atteso * .8) ? 'indietro' : 'ok';
  const lim = p.wMin && p.wMax ? `tra ${fmtMin(p.wMin * 60)} e ${fmtMin(p.wMax * 60)}` : p.wMin ? `almeno ${fmtMin(p.wMin * 60)}` : `al massimo ${fmtMin(p.wMax! * 60)}`;
  return { p, ore, stato, lim, txt: stato === 'troppo' ? `${fmtMin((ore - p.wMax!) * 60)} oltre il massimo` : stato === 'indietro' ? `${g === 7 ? 'mancavano' : 'mancano'} ${fmtMin((p.wMin! - ore) * 60)}` : p.wMin && ore + 1e-6 >= p.wMin ? 'minimo raggiunto' : 'in linea' };
}
export const budgets = (mon?: string) => F.projects.filter(p => !p.archived).map(p => budget(p, mon)).filter(Boolean) as NonNullable<ReturnType<typeof budget>>[];
/** Previsto contro fatto: i blocchi già finiti di quei giorni e quanto tempo hai fatto davvero su quella cosa, quel giorno.
 *  Ogni sessione si conta una volta sola. I blocchi senza attività né progetto (es. «Pranzo») non si possono verificare: restano `fuori`. */
export function rispetto(days: string[]) {
  const n = new Date(), ora = n.getHours() * 60 + n.getMinutes(), oggi = today(), voci: { b: Block; d: string; prev: number; fatto: number; stato: 'fatto' | 'parte' | 'saltato' }[] = []; let fuori = 0;
  days.filter(d => d <= oggi).forEach(d => {
    const ss = F.sessions.filter(s => s.date === d && s.sec > 0).map(s => ({ s, resto: s.sec / 60 }));
    blocksOn(d).filter(b => d < oggi || toMin(b.end) <= ora).forEach(b => {
      const tpl = b.id.includes('#') && F.blocks.find(x => x.id === b.id.slice(0, b.id.indexOf('#'))); if (tpl && d < tpl.date) return; // prima che la serie esistesse
      const k = chiaveT(F.tasks.find(t => t.id === b.taskId) || b), ts = F.tasks.filter(t => chiaveT(t) === k), h = F.habits.find(x => x.name.trim().toLowerCase() === k);
      const mie = ss.filter(({ s }) => (s.taskId && (s.taskId === b.taskId || ts.some(t => t.id === s.taskId))) || (h && s.habitId === h.id) || (s.name || '').trim().toLowerCase() === k || (!ts.length && !h && !b.taskId && b.projectId && s.projectId === b.projectId));
      const chiusa = ts.some(t => doneOn(t, d)) || !!h?.days.includes(d);
      if (!mie.length && !chiusa && !ts.length && !h && !b.taskId && !b.projectId) { fuori++; return; }
      const prev = toMin(b.end) - toMin(b.start); let fatto = 0;
      mie.forEach(x => { const q = Math.min(x.resto, prev - fatto); x.resto -= q; fatto += q; });
      voci.push({ b, d, prev, fatto, stato: chiusa || fatto >= prev * .8 ? 'fatto' : fatto >= 1 ? 'parte' : 'saltato' });
    });
  });
  const ok = voci.filter(v => v.stato === 'fatto').length;
  return { voci, n: voci.length, ok, fuori, pct: voci.length ? Math.round(ok / voci.length * 100) : 0, prev: voci.reduce((a, v) => a + v.prev, 0), fatto: voci.reduce((a, v) => a + v.fatto, 0) };
}
/** fino alle 5 del mattino la giornata da chiudere è ancora quella di ieri */
export const giornoDaChiudere = () => new Date().getHours() < 5 ? addDays(today(), -1) : today();
/** vero la sera (dalle 18) finché non l'hai chiusa, se quel giorno c'era qualcosa */
export const serale = () => { const h = new Date().getHours(), g = giornoDaChiudere(); return (h >= 18 || h < 5) && (F.settings.chiusa || '') < g && (activeDay(g) || F.tasks.some(t => !t.done && isToday(t, g))); };
/** Le attività che hanno un blocco nel Planner in quel giorno (anche le istanze virtuali delle serie ricorrenti). */
export const plannedOn = (d = today()) => new Set(blocksOn(d).map(b => b.taskId).filter(Boolean) as string[]);
export const projHours = (pid: string) => F.sessions.filter(s => s.projectId === pid).reduce((a, s) => a + s.sec, 0) / 3600;
export const projPct = (pid: string) => { const ts = F.tasks.filter(t => t.projectId === pid); return ts.length ? Math.round(ts.filter(t => t.done).length / ts.length * 100) : 0; };
/** i collegamenti di un obiettivo a ore, compreso il vecchio `projectId` */
export const goalLinks = (g: Partial<Goal>): GoalLink[] => g.links ?? (g.projectId ? [{ k: 'project', id: g.projectId }] : []);
/** le sessioni cronometrate che fanno avanzare un obiettivo a ore: nessun collegamento, nessuna sessione */
export function goalSessions(g: Goal): Session[] {
  const ls = goalLinks(g); if (!ls.length) return [];
  const chiavi = new Set(F.tasks.filter(t => ls.some(l => l.k === 'task' && l.id === t.id)).map(chiaveT));
  const tid = new Set(F.tasks.filter(t => chiavi.has(chiaveT(t))).map(t => t.id));
  return F.sessions.filter(s => s.date >= g.created && ls.some(l => l.k === 'all' || (l.k === 'project' && s.projectId === l.id) || (l.k === 'habit' && s.habitId === l.id) || (l.k === 'task' && !!s.taskId && tid.has(s.taskId))));
}
export function goalProgress(g: Goal) {
  if (g.kind === 'ore') return goalSessions(g).reduce((a, x) => a + x.sec, 0) / 3600;
  // un'attività rifatta conta una volta per ogni volta che l'hai chiusa
  if (g.kind === 'attivita') return F.tasks.filter(t => t.goalId === g.id).reduce((a, t) => a + doneDays(t).length, 0);
  return g.count || 0;
}
/** Focus Score 0-100 di un periodo, con le parti che lo compongono */
export function score(days: string[]) {
  const ss = F.sessions.filter(s => days.includes(s.date) && s.mode !== 'break');
  if (!ss.length) return { total: 0, parts: null as any };
  const rated = ss.filter(s => s.rating);
  const quality = rated.length ? rated.reduce((a, s) => a + s.rating!, 0) / rated.length / 5 : 0.6;
  const completion = ss.filter(s => s.completed).length / ss.length;
  // la prima pausa di ogni sessione è gratis; il punteggio si azzera solo a 6 di media
  const interr = 1 - Math.min(1, Math.max(0, ss.reduce((a, s) => a + (s.pauses || 0), 0) / ss.length - 1) / 5);
  const act = days.filter(d => ss.some(s => s.date === d));
  const goal = Math.min(1, ss.reduce((a, s) => a + s.sec, 0) / 60 / Math.max(1, act.length) / F.settings.goalMin);
  const last = days[days.length - 1], wk = range(addDays(last, -6), last);
  const consistency = wk.filter(d => F.sessions.some(s => s.date === d)).length / 7;
  const parts = { quality, completion, interr, goal, consistency };
  const total = Math.round(quality * 20 + completion * 25 + interr * 15 + goal * 30 + consistency * 10);
  return { total, parts };
}

/* ================= traguardi ================= */
/** `hits` sono i giorni in cui è stato completato, uno per ogni volta: si ricavano sempre dallo storico,
 *  quindi restano veri anche se cancelli o aggiungi una sessione. `val` è a che punto sei adesso. */
export interface Badge { id: string; name: string; emoji?: string; desc: string; target: number; unit: Unit; mode: BadgeMode; stars: number; val: number; hits: string[]; mine?: string; gone?: boolean; giorno?: (d: string) => number }
export type Unit = 'h' | 'gg' | 'n';
/** le sessioni che contano per questo traguardo */
function sesOf(sc: BadgeScope = 'all', ref?: string): Session[] {
  if (sc === 'project') return F.sessions.filter(s => s.projectId === ref);
  if (sc === 'habit') return F.sessions.filter(s => s.habitId === ref);
  if (sc === 'goal') {
    const g = F.goals.find(x => x.id === ref), ids = new Set(F.tasks.filter(t => t.goalId === ref).map(t => t.id));
    const suoi = new Set(g ? goalSessions(g).map(s => s.id) : []);
    return F.sessions.filter(s => (s.taskId && ids.has(s.taskId)) || suoi.has(s.id));
  }
  return F.sessions;
}
/** le attività che contano per questo traguardo */
function tasksOf(sc: BadgeScope = 'all', ref?: string): Task[] {
  if (sc === 'project') return F.tasks.filter(t => t.projectId === ref);
  if (sc === 'goal') return F.tasks.filter(t => t.goalId === ref);
  if (sc === 'habit') return [];
  return F.tasks;
}
type Ev = { d: string; v: number };
/** le misure su cui si costruisce un traguardo: etichetta, unità, dove hanno senso e gli eventi che le fanno salire */
export const KINDS: Record<BadgeKind, { l: string; unit: Unit; scopes: BadgeScope[]; modes: BadgeMode[]; ev: (sc?: BadgeScope, ref?: string) => Ev[]; say: (n: number, m: BadgeMode) => string }> = {
  giorno: {
    l: 'Ore di focus in un giorno', unit: 'h', scopes: ['all', 'project', 'goal', 'habit'], modes: ['giorno', 'una'],
    ev: (sc, ref) => sesOf(sc, ref).map(s => ({ d: s.date, v: s.sec / 3600 })), say: n => `${n} ore di focus in una giornata`,
  },
  totale: {
    l: 'Ore di focus in totale', unit: 'h', scopes: ['all', 'project', 'goal', 'habit'], modes: ['ripeti', 'una'],
    ev: (sc, ref) => sesOf(sc, ref).map(s => ({ d: s.date, v: s.sec / 3600 })), say: (n, m) => m === 'ripeti' ? `ogni ${n} ore di focus` : `${n} ore di focus in totale`,
  },
  serie: {
    l: 'Giorni di fila', unit: 'gg', scopes: ['all', 'habit'], modes: ['ripeti', 'una'],
    ev: (sc, ref) => (sc === 'habit' ? F.habits.find(h => h.id === ref)?.days || [] : sesOf(sc, ref).map(s => s.date)).map(d => ({ d, v: 1 })), say: n => `${n} giorni di fila`,
  },
  giorni: {
    l: 'Giorni fatti in tutto', unit: 'gg', scopes: ['all', 'project', 'goal', 'habit'], modes: ['ripeti', 'una'],
    ev: (sc, ref) => [...new Set(sc === 'habit' ? F.habits.find(h => h.id === ref)?.days || [] : sesOf(sc, ref).map(s => s.date))].map(d => ({ d, v: 1 })),
    say: (n, m) => m === 'ripeti' ? `ogni ${n} giorni fatti` : `${n} giorni fatti in tutto`,
  },
  sessioni: {
    l: 'Sessioni di focus', unit: 'n', scopes: ['all', 'project', 'goal', 'habit'], modes: ['giorno', 'ripeti', 'una'],
    ev: (sc, ref) => sesOf(sc, ref).map(s => ({ d: s.date, v: 1 })), say: (n, m) => m === 'giorno' ? `${n} sessioni in una giornata` : m === 'ripeti' ? `ogni ${n} sessioni di focus` : `${n} sessioni di focus`,
  },
  attivita: {
    l: 'Attività completate', unit: 'n', scopes: ['all', 'project', 'goal'], modes: ['giorno', 'ripeti', 'una'],
    ev: (sc, ref) => tasksOf(sc, ref).flatMap(t => doneDays(t).map(d => ({ d, v: 1 }))), say: (n, m) => m === 'giorno' ? `${n} attività completate in una giornata` : m === 'ripeti' ? `ogni ${n} attività completate` : `${n} attività completate`,
  },
};
export const BMODES: Record<BadgeMode, [string, string]> = {
  giorno: ['Ogni giorno', 'Si rinnova ogni mattina e conta ogni giorno in cui ci riesci.'],
  ripeti: ['Riparte da solo', 'Appena lo completi riparte da zero e conta quante volte l\'hai fatto.'],
  una: ['Una volta sola', 'Si sblocca una volta e resta tuo.'],
};
/** I traguardi tuoi salvati prima di questa scelta si comportano come hanno sempre fatto. */
export const modeOf = (b: { kind: BadgeKind; mode?: BadgeMode }): BadgeMode => { const ms = KINDS[b.kind].modes; return b.mode && ms.includes(b.mode) ? b.mode : b.kind === 'giorno' ? 'giorno' : 'una'; };
const EPS = 1e-6;
/** Conta quante volte (e quando) un traguardo è stato completato, e a che punto sei adesso. */
export function conta(kind: BadgeKind, target: number, mode: BadgeMode, sc: BadgeScope = 'all', ref?: string): { hits: string[]; val: number; giorno?: (d: string) => number } {
  if (!(target > 0)) return { hits: [], val: 0 };
  const ev = KINDS[kind].ev(sc, ref).sort((a, b) => a.d.localeCompare(b.d)), hits: string[] = [];
  const g = new Map<string, number>(); ev.forEach(e => g.set(e.d, (g.get(e.d) || 0) + e.v));
  if (mode === 'giorno' || kind === 'giorno') {
    g.forEach((v, d) => { if (v + EPS >= target) hits.push(d); });
    return mode === 'una' ? { hits: hits.slice(0, 1), val: Math.max(0, ...g.values()) } : { hits, val: g.get(today()) || 0, giorno: d => g.get(d) || 0 };
  }
  if (kind === 'serie') {
    // per un'abitudine i giorni non previsti non interrompono la serie
    const h = sc === 'habit' ? F.habits.find(x => x.id === ref) : undefined;
    const dopo = (d: string) => { let x = addDays(d, 1), n = 0; while (h && !habitDue(h, x) && n++ < 7) x = addDays(x, 1); return x; };
    let run = 0, prev = '', best = 0;
    [...g.keys()].forEach(d => {
      run = prev && d <= dopo(prev) ? run + 1 : 1; prev = d; best = Math.max(best, run);
      if (run % target === 0) hits.push(d);
    });
    if (mode === 'una') return { hits: hits.slice(0, 1), val: best };
    return { hits, val: prev && dopo(prev) >= today() ? run % target : 0 };
  }
  let tot = 0;
  for (const e of ev) { tot += e.v; while (tot + EPS >= target * (hits.length + 1)) hits.push(e.d); }
  return mode === 'una' ? { hits: hits.slice(0, 1), val: tot } : { hits, val: Math.max(0, tot - target * hits.length) };
}
/** Quante stelle vale completarlo una volta: più è difficile, più ne dà. */
export const stelleDi = (kind: BadgeKind, target: number) => Math.max(1, Math.round(target * { giorno: .36, totale: .1, serie: .45, giorni: .2, sessioni: .05, attivita: .1 }[kind]));
export const SCOPES: Record<BadgeScope, string> = { all: "Tutta l'app", project: 'Un progetto', goal: 'Un obiettivo', habit: "Un'abitudine" };
/** il nome della cosa a cui è puntato il traguardo; '' se è su tutta l'app, undefined se non esiste più */
export function refName(sc: BadgeScope = 'all', ref?: string): string | undefined {
  if (sc === 'all') return '';
  const l: any[] = sc === 'project' ? F.projects : sc === 'goal' ? F.goals : F.habits;
  return l.find(x => x.id === ref)?.name;
}
/** quanto vale un numero in quell'unità, scritto per essere letto */
export const sayVal = (v: number, u: Unit) => u === 'h' ? fmtMin(Math.floor(v * 60 + EPS)) : u === 'gg' ? Math.floor(v) + (Math.floor(v) === 1 ? ' giorno' : ' giorni') : String(Math.floor(v));
const FIXED: { id: string; emoji: string; name: string; desc: string; kind: BadgeKind; target: number; mode: BadgeMode }[] = [
  { id: 'd3', emoji: '🌱', name: 'Tre ore in un giorno', desc: 'Una giornata con 3 ore di focus.', kind: 'giorno', target: 3, mode: 'giorno' },
  { id: 'd6', emoji: '🔥', name: 'Sei ore di focus', desc: 'Sei ore di concentrazione in un giorno solo. Una giornata bella piena.', kind: 'giorno', target: 6, mode: 'giorno' },
  { id: 'd8', emoji: '⚡', name: 'Otto ore di focus', desc: 'Otto ore in un giorno solo, come un\'intera giornata di lavoro.', kind: 'giorno', target: 8, mode: 'giorno' },
  { id: 's7', emoji: '📅', name: 'Sette giorni di fila', desc: 'Una settimana intera senza saltare un giorno.', kind: 'serie', target: 7, mode: 'ripeti' },
  { id: 's30', emoji: '🗓️', name: 'Trenta giorni di fila', desc: 'Un mese di seguito, ogni giorno almeno una sessione.', kind: 'serie', target: 30, mode: 'ripeti' },
  { id: 't50', emoji: '⏳', name: 'Cinquanta ore', desc: 'Ogni cinquanta ore di focus.', kind: 'totale', target: 50, mode: 'ripeti' },
  { id: 't100', emoji: '💯', name: 'Cento ore', desc: 'Ogni cento ore di focus.', kind: 'totale', target: 100, mode: 'ripeti' },
  { id: 's100', emoji: '🏔️', name: 'Cento giorni di fila', desc: 'Più di tre mesi senza saltare un giorno. Si conquista una volta sola.', kind: 'serie', target: 100, mode: 'una' },
  { id: 't500', emoji: '🏆', name: 'Cinquecento ore', desc: 'Cinquecento ore di focus in totale. Si conquista una volta sola.', kind: 'totale', target: 500, mode: 'una' },
  { id: 't1000', emoji: '👑', name: 'Mille ore', desc: 'Mille ore di focus in totale. Si conquista una volta sola.', kind: 'totale', target: 1000, mode: 'una' },
];
/** la frase che descrive un traguardo tuo, es. "20 ore di focus in totale su Il mio sito" */
export function sayBadge(b: MyBadge) {
  const k = KINDS[b.kind], sc = b.scope || 'all', n = refName(sc, b.refId);
  return cap(k.say(b.target, modeOf(b))) + (sc === 'all' ? '' : ` su ${n || 'una cosa che non c\'è più'}`);
}
let bCache: { f: Focus; d: string; l: Badge[] } | null = null;
/** I traguardi dell'app più i tuoi: prima quelli di ogni giorno, poi quelli che ripartono, poi quelli unici. */
export function badges(): Badge[] {
  if (bCache && bCache.f === F && bCache.d === today()) return bCache.l;
  const vecchi = F.settings.badges || {};
  const mk = (id: string, kind: BadgeKind, target: number, mode: BadgeMode, sc?: BadgeScope, ref?: string) => {
    const c = conta(kind, target, mode, sc, ref);
    // uno unico già sbloccato con le versioni vecchie resta tuo, qualunque cosa dica lo storico
    if (mode === 'una' && !c.hits.length && vecchi[id]) c.hits = [vecchi[id]];
    return { id, target, mode, unit: KINDS[kind].unit, stars: stelleDi(kind, target), ...c };
  };
  const mine: Badge[] = (F.settings.myBadges || []).filter(b => KINDS[b.kind]).map(b => {
    const sc = b.scope || 'all';
    return { ...mk('my:' + b.id, b.kind, b.target, modeOf(b), sc, b.refId), name: b.name, emoji: b.emoji, mine: b.id, desc: sayBadge(b) + '. Traguardo tuo.', gone: sc !== 'all' && refName(sc, b.refId) === undefined };
  });
  const w = { giorno: 0, ripeti: 1, una: 2 }, u = { h: 0, gg: 1, n: 2 };
  const l = [...FIXED.map(b => ({ ...mk(b.id, b.kind, b.target, b.mode), name: b.name, emoji: b.emoji, desc: b.desc })), ...mine]
    .sort((a, b) => w[a.mode] - w[b.mode] || u[a.unit] - u[b.unit] || a.target - b.target);
  bCache = { f: F, d: today(), l };
  return l;
}
/** completato adesso: oggi per quelli di ogni giorno, per sempre per quelli unici */
export const preso = (b: Badge) => b.mode === 'giorno' ? b.val + EPS >= b.target : b.mode === 'una' && b.hits.length > 0;
/* ---- stelle e livelli ---- */
export const LIVELLI: { n: string; da: number; c: string }[] = [
  { n: 'Distratto', da: 0, c: '#8c5a3c' }, { n: 'Sprovveduto', da: 5, c: '#a5673f' }, { n: 'Curioso', da: 15, c: '#b87333' },
  { n: 'Sveglio', da: 35, c: '#8e8f94' }, { n: 'Brillante', da: 70, c: '#a9abb1' }, { n: 'Ingegnoso', da: 120, c: '#c3c5ca' },
  { n: 'Geniale', da: 200, c: '#d1a544' }, { n: 'Fuoriclasse', da: 320, c: '#e4b03a' }, { n: 'Genio', da: 500, c: '#f5c518' },
];
export const stelle = () => badges().reduce((a, b) => a + b.hits.length * b.stars, 0);
export function livello(st = stelle()) {
  let i = 0; LIVELLI.forEach((l, k) => { if (st >= l.da) i = k; });
  const next = LIVELLI[i + 1];
  return { i, ...LIVELLI[i], next, frac: next ? (st - LIVELLI[i].da) / (next.da - LIVELLI[i].da) : 1 };
}
/** Traguardi completati e obiettivi avanzati in certi giorni, per la Weekly Review. */
export function premi(days: string[]) {
  const tr = badges().map(b => ({ b, n: b.hits.filter(d => days.includes(d)).length })).filter(x => x.n);
  const ob = F.goals.map(g => ({ g, pr: goalProgress(g), raggiunto: !!g.doneOn && days.includes(g.doneOn),
    piu: g.kind === 'ore' ? goalSessions(g).filter(s => days.includes(s.date)).reduce((a, s) => a + s.sec, 0)
      : g.kind === 'attivita' ? F.tasks.filter(t => t.goalId === g.id).reduce((a, t) => a + doneDays(t).filter(d => days.includes(d)).length, 0) : 0 }))
    .filter(x => x.piu || x.raggiunto);
  return { tr, ob, stelle: tr.reduce((a, x) => a + x.n * x.b.stars, 0) };
}
/** Controlla cosa è arrivato al 100% e lo annuncia una volta sola. In silenzio all'avvio e dopo un ripristino:
 *  quello che avevi già completato non deve suonare tutto insieme. */
export function controllaPremi(zitto = false) {
  const seen = F.settings.badgeSeen || {}, l = badges(), now = Object.fromEntries(l.map(b => [b.id, b.hits.length]));
  const nuovi = l.filter(b => b.hits.length > (seen[b.id] || 0));
  const prima = livello(l.reduce((a, b) => a + Math.min(b.hits.length, seen[b.id] || 0) * b.stars, 0)), dopo = livello();
  if (Object.keys(now).length !== Object.keys(seen).length || Object.entries(now).some(([k, v]) => seen[k] !== v)) upd('settings', s => ({ ...s, badgeSeen: now }));
  const pieno = (g: Goal) => g.target > 0 && goalProgress(g) + EPS >= g.target;
  const fine = F.goals.filter(g => !g.doneOn && pieno(g)), persi = F.goals.filter(g => g.doneOn && !pieno(g));
  if (fine.length || persi.length) upd('goals', gs => gs.map(g => fine.some(x => x.id === g.id) ? { ...g, doneOn: today() } : persi.some(x => x.id === g.id) ? { ...g, doneOn: undefined } : g));
  if (zitto || !(nuovi.length || fine.length)) return;
  if (F.settings.win !== false) setTimeout(playWin, 900); // dopo l'avviso di fine sessione, così non si sovrappongono
  nuovi.forEach(b => notify(`${b.emoji || '🏆'} Traguardo completato: ${b.name} · +${b.stars} ⭐`));
  fine.forEach(g => notify(`${g.emoji || '🎯'} Obiettivo raggiunto: ${g.name}`));
  if (dopo.i > prima.i) notify(`🎖️ Nuovo livello: ${dopo.n}`);
}

/* ================= timer ================= */
export const elapsed = (t = F.timer) => t.acc + (t.startedAt ? (Date.now() - t.startedAt) / 1000 : 0);
export const remaining = (t = F.timer) => t.total ? Math.max(0, t.total - elapsed(t)) : 0;
export const events = { onEnd: null as null | ((s: Session | null, wasWork: boolean) => void), toast: (_m: string) => { } };
/** Timer rimasto avviato mentre l'app era chiusa. All'avvio lo ferma senza salvare niente — così l'app
 *  non si accredita da sola ore mai lavorate — e lascia decidere a te (vedi il riquadro di recupero).
 *  Null se sei rientrato entro la fine della sessione: in quel caso il timer prosegue normalmente. */
const fermaVecchio = () => {
  const t = F.timer;
  if (!t.startedAt) return null;
  const el = t.acc + (Date.now() - t.startedAt) / 1000;
  const limit = t.total || 4 * 3600; // cronometro: oltre 4 ore è di sicuro rimasto aperto per sbaglio
  if (el <= limit + 60) return null;
  const sec = Math.round(Math.min(el, limit));
  F = { ...F, timer: { ...t, startedAt: null, acc: sec, fine: t.startedAt + (sec - t.acc) * 1000 } }; saveLocal();
  return { sec, name: t.name || F.tasks.find(x => x.id === t.taskId)?.title || '', work: t.phase === 'work' };
};
export let stale = fermaVecchio();
export function tStart() {
  const t = F.timer; if (t.startedAt) return;
  chiediNotifiche();
  // quanto sei stato fermo in pausa (una pausa lasciata aperta fino a un altro giorno non conta)
  const fermo = t.phase === 'work' && t.pausedAt && ymd(new Date(t.pausedAt)) === today() ? (Date.now() - t.pausedAt) / 1000 : 0;
  set('timer', { ...t, startedAt: Date.now(), startTs: t.startTs || Date.now(), pausedAt: null, fine: undefined, hold: (t.hold || 0) + fermo, stacchi: fermo >= 1 ? [...(t.stacchi || []), [t.pausedAt!, Date.now()]] : t.stacchi }); unlockAudio();
  if (t.taskId && t.phase === 'work') upd('tasks', ts => ts.map(x => x.id === t.taskId && !x.done && x.today !== today() ? { ...x, today: today() } : x));
}
export function tPause() { const t = F.timer; if (!t.startedAt) return; set('timer', { ...t, acc: elapsed(t), startedAt: null, pausedAt: Date.now(), pauses: t.pauses + 1 }); }
/** il pulsante «Pausa»: un timer di pausa da solo. Finito, torna il timer di prima */
export function tPausa(min = F.settings.pausaMin || 10) { segnaPausa(F.timer); set('timer', { ...newTimer(F.timer.mode, F.settings, 'break', F.timer), total: min * 60, sola: true }); if (F.settings.pausaMin !== min) upd('settings', s => ({ ...s, pausaMin: min })); }
export function tReset() { const t = F.timer; if (t.sola) return tPausa(Math.round(t.total / 60)); set('timer', { ...newTimer(t.mode, F.settings, t.phase, t), after: t.after }); }
/** La pausa dopo una sessione si somma a quella sessione: non conta come lavoro. */
function segnaPausa(t: Timer) {
  const sec = Math.round(Math.min(elapsed(t), t.total || Infinity)), x = F.sessions.find(s => s.id === t.after);
  if (t.phase === 'break' && !x && sec >= 60) { // una pausa da sola: con PC e telefono aperti insieme ha lo stesso inizio, quindi conta una volta
    const ts = t.startTs || Date.now() - sec * 1000; upd('settings', s => ({ ...s, soste: [...(s.soste || []).filter(p => p.ts !== ts), { d: ymd(new Date(ts)), ts, s: sec }].slice(-3000) }));
  }
  if (t.phase === 'break' && x && sec > 0) setSessions(F.sessions.map(s => s.id === x.id ? { ...s, pausa: (s.pausa || 0) + sec, stacchi: t.startTs ? [...(s.stacchi || []), [t.startTs, t.startTs + sec * 1000] as [number, number]] : s.stacchi } : s), [x.date]);
}
export function tSetMode(m: string) { segnaPausa(F.timer); set('timer', newTimer(m, F.settings, 'work', F.timer)); upd('settings', s => ({ ...s, mode: m })); }
export function tSetDur(min: number) { const t = F.timer; set('timer', { ...t, total: Math.max(60, Math.round(min * 60)), acc: 0, startedAt: null }); }
/** salva la sessione di lavoro (anche se interrotta) e passa alla fase successiva */
export function tFinish(completed: boolean) {
  const t = F.timer, sec = Math.round(Math.min(elapsed(t), t.total || Infinity));
  // fermandolo mentre era in pausa, il lavoro è finito quando è iniziata la pausa; se l'avviso arriva tardi, conta la fine prevista
  const fine = t.startedAt ? Date.now() - Math.max(0, elapsed(t) - (t.total || Infinity)) * 1000 : t.fine ?? t.pausedAt ?? Date.now();
  let ses: Session | null = null;
  if (t.phase === 'work' && sec >= 60) {
    ses = { id: t.startTs ? 's' + t.startTs.toString(36) : uid(), date: ymd(new Date(t.startTs || Date.now())), start: t.startTs || Date.now() - sec * 1000, end: fine, sec, mode: t.mode, name: t.name || (F.tasks.find(x => x.id === t.taskId)?.title ?? ''), projectId: t.projectId, taskId: t.taskId, habitId: t.habitId, completed, pauses: t.pauses, pausa: Math.round(t.hold || 0), stacchi: t.stacchi };
    // con l'app aperta su PC e telefono il timer finisce su tutti e due: stesso inizio, stessa sessione
    const pj = F.projects.find(x => x.id === ses!.projectId), prima = pj && budget(pj)?.stato;
    setSessions([...F.sessions.filter(x => x.id !== ses!.id), ses], [ses.date]);
    spuntaDaSola(ses);
    if (pj && prima !== 'troppo' && budget(pj)?.stato === 'troppo') notify(`${pj.name}: hai superato le ${fmtMin(pj.wMax! * 60)} previste per questa settimana.`);
  }
  const wasWork = t.phase === 'work';
  if (!wasWork) segnaPausa(t);
  if (wasWork && completed && t.mode !== 'stopwatch') {
    const nt = newTimer(t.mode, F.settings, 'break', t); nt.after = ses?.id;
    if (t.mode === 'custom' && !pausaMia()) nt.total = pausaAuto(t.total / 60) * 60; // una durata presa da un'abitudine ha la sua pausa
    if (F.settings.autoBreak) nt.startedAt = Date.now(), nt.startTs = Date.now();
    set('timer', nt);
  } else if (!wasWork) {
    const nt = newTimer(t.mode, F.settings, 'work', t);
    if (completed && F.settings.autoNext && !t.sola) nt.startedAt = Date.now(), nt.startTs = Date.now();
    set('timer', nt);
  } else set('timer', newTimer(t.mode, F.settings, 'work', t));
  events.onEnd?.(ses, wasWork);
  return ses;
}
export function rateSession(id: string, r: number) { const s = F.sessions.find(x => x.id === id); if (!s) return; setSessions(F.sessions.map(x => x.id === id ? { ...x, rating: r } : x), [s.date]); }
// controllo continuo: il tempo si basa sull'orologio, quindi resta giusto anche cambiando pagina
export function tCheck() { const t = F.timer; if (t.startedAt && t.total && remaining(t) <= 0) { chime(); notify(t.phase === 'work' ? `Sessione completata${t.name ? ': ' + t.name : ''}. Ora una pausa.` : 'Pausa finita. Pronto a ripartire?', true, !F.settings.chime); tFinish(true); } }
setInterval(tCheck, 500);
// nelle schede in secondo piano il browser rallenta gli orologi anche a un minuto: quello di un worker no, così l'avviso arriva puntuale
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000)'], { type: 'text/javascript' }))); w.onmessage = tCheck; w.onerror = e => e.preventDefault(); } catch (e) { }
// avviso dei blocchi del Planner: scatta una volta sola, solo se l'app è aperta nei 2 minuti utili (niente avvisi vecchi alla riapertura)
export const avvisiPlanner = (): number[] => F.settings.blockAlerts ?? ((F.settings.blockAlert ?? 0) < 0 ? [] : [F.settings.blockAlert ?? 0]);
export const avvisiDi = (b: { avv?: number[] }): number[] => b.avv ?? avvisiPlanner();
const quantoTxt = (m: number) => m % 1440 === 0 ? (m === 1440 ? '1 giorno' : m / 1440 + ' giorni') : m % 60 === 0 ? (m === 60 ? '1 ora' : m / 60 + ' ore') : m === 1 ? '1 minuto' : m + ' minuti';
export const primaTxt = (m: number) => m ? quantoTxt(m) + ' prima' : 'All\'inizio';
/** gli avvisi da far scattare adesso (`now` = minuti dalla mezzanotte di `oggi`): guarda anche domani, per quelli che cadono la sera prima */
export function avvisiOra(oggi: string, now: number): { key: string; txt: string }[] {
  const out: { key: string; txt: string }[] = [];
  [oggi, addDays(oggi, 1)].forEach((d, i) => blocksOn(d).forEach(b => avvisiDi(b).forEach(m => {
    const at = i * 1440 + toMin(b.start) - m; if (now < at || now >= at + 2) return;
    out.push({ key: `${b.id}@${d} ${b.start}/${m}`, txt: `${!m ? 'Ora' : m === 1440 ? 'Domani' : 'Tra ' + quantoTxt(m)}: ${b.title} (${b.start}–${b.end})` });
  })));
  return out;
}
const alerted = new Set<string>();
setInterval(() => {
  const n = new Date(), now = n.getHours() * 60 + n.getMinutes() + n.getSeconds() / 60, d = ymd(n);
  for (const b of blocksOn(d)) {
    /* all'inizio del blocco il timer si posiziona sull'attività: vale anche con gli avvisi spenti */
    const sk = b.id + '@' + d + '/go';
    if (now >= toMin(b.start) && now < toMin(b.start) + 2 && !alerted.has(sk)) {
      alerted.add(sk);
      // un timer in pausa con del tempo già fatto non si tocca: quel tempo è di un'altra attività
      const tk = b.taskId ? F.tasks.find(x => x.id === b.taskId) : undefined, t = F.timer;
      if (!t.startedAt && !t.acc && t.phase === 'work') set('timer', { ...t, taskId: tk?.id ?? b.taskId, name: tk?.title || b.title, projectId: tk?.projectId || b.projectId || undefined, habitId: undefined });
    }
  }
  for (const a of avvisiOra(d, now)) if (!alerted.has(a.key)) { alerted.add(a.key); chimeAvviso(); notify(a.txt); }
}, 15000);

/* ================= audio: avviso e suoni ambientali (generati, niente internet) ================= */
let ac: AudioContext | null = null;
const ctx = () => (ac ||= new AudioContext());
export function unlockAudio() { try { ctx().resume(); } catch (e) { } }
export const CHIMES: Record<string, string> = { campanella: 'Campanella', carillon: 'Carillon', arpa: 'Arpa', marimba: 'Marimba', cristallo: 'Cristallo' };
const MELODIES: Record<string, { f: number; t: number; d: number }[]> = {
  campanella: [{ f: 660, t: 0, d: .9 }, { f: 880, t: .16, d: .9 }, { f: 1046, t: .32, d: 1 }],
  carillon: [{ f: 784, t: 0, d: .7 }, { f: 988, t: .14, d: .7 }, { f: 1318, t: .28, d: .9 }, { f: 988, t: .52, d: .8 }],
  arpa: [{ f: 523, t: 0, d: 1.1 }, { f: 659, t: .09, d: 1.1 }, { f: 784, t: .18, d: 1.1 }, { f: 1047, t: .27, d: 1.3 }],
  marimba: [{ f: 392, t: 0, d: .5 }, { f: 494, t: .12, d: .5 }, { f: 587, t: .24, d: .5 }, { f: 784, t: .4, d: .8 }],
  cristallo: [{ f: 1046, t: 0, d: .5 }, { f: 1318, t: .1, d: .5 }, { f: 1568, t: .2, d: .7 }, { f: 2093, t: .35, d: .9 }],
};
const CHIME_WAVE: Record<string, OscillatorType> = { campanella: 'sine', carillon: 'triangle', arpa: 'sine', marimba: 'triangle', cristallo: 'sine' };
export function playChime(key: string) {
  try {
    const a = ctx(); a.resume(); // ctx si autosospende se resta inattivo a lungo: lo riattiva ad ogni suono
    const notes = MELODIES[key] || MELODIES.campanella, wave = CHIME_WAVE[key] || 'sine';
    notes.forEach(n => {
      const o = a.createOscillator(), g = a.createGain(); o.type = wave; o.frequency.value = n.f; o.connect(g); g.connect(a.destination);
      const s = a.currentTime + n.t;
      g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(.25, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + n.d);
      o.start(s); o.stop(s + n.d + .05);
    });
  } catch (e) { }
}
/** La fanfara dei traguardi: quattro note che salgono e un accordo finale. */
export function playWin() {
  try {
    const a = ctx(); a.resume();
    const nota = (f: number, t: number, d: number, v: number, w: OscillatorType) => {
      const o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t; o.type = w; o.frequency.value = f; o.connect(g); g.connect(a.destination);
      g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.start(s); o.stop(s + d + .05);
    };
    [523, 659, 784].forEach((f, i) => nota(f, i * .13, .28, .2, 'triangle'));
    [1047, 1319, 1568].forEach(f => nota(f, .42, 1.3, .13, 'triangle'));
    [2093, 2637, 3136].forEach((f, i) => nota(f, .62 + i * .09, .5, .05, 'sine'));
  } catch (e) { }
}
/** le notifiche (Planner, Tracker, Weekly Review…) suonano? Finché non lo scegli vale l'interruttore del timer, com'era prima */
export const suonaAvvisi = () => F.settings.avvSuono ?? F.settings.chime;
export function chimeAvviso() { if (suonaAvvisi()) playChime(F.settings.chimeSound || 'campanella'); }
export function chime() { if (F.settings.chime) playChime(F.settings.chimeSound || 'campanella'); }
function noiseBuf(kind: 'white' | 'pink' | 'brown') {
  const a = ctx(), n = a.sampleRate * 4, b = a.createBuffer(2, n, a.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let l = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'white') d[i] = w * .5;
      else if (kind === 'brown') { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; }
      else { b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926; }
    }
  }
  return b;
}
const bufs: any = {};
function loop(kind: 'white' | 'pink' | 'brown', out: AudioNode) { const s = ctx().createBufferSource(); s.buffer = bufs[kind] ||= noiseBuf(kind); s.loop = true; s.connect(out); s.start(); return s; }
function filt(type: BiquadFilterType, f: number, q = 1) { const x = ctx().createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; }
function lfo(target: AudioParam, rate: number, depth: number) { const o = ctx().createOscillator(), g = ctx().createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(target); o.start(); return o; }
function pings(out: AudioNode, opts: { min: number; max: number; f: () => number; dur: number; vol: number; sweep?: number }) {
  let alive = true;
  const fire = () => {
    if (!alive) return; const a = ctx(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    const f = opts.f(); o.frequency.setValueAtTime(f, t); if (opts.sweep) o.frequency.exponentialRampToValueAtTime(f * opts.sweep, t + opts.dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(opts.vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + opts.dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + opts.dur + .05);
    setTimeout(fire, opts.min + Math.random() * (opts.max - opts.min));
  };
  setTimeout(fire, 500); return { stop: () => { alive = false; } };
}
/** un tocco morbido, per chi tiene gli occhi chiusi */
export function rintocco() { try { const a = ctx(), t = a.currentTime; a.resume(); [[396, .1], [792, .025]].forEach(([f, v]) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + 2.4); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 2.5); }); } catch (e) { } }
/* Il respiro è quello di una persona vera, registrato (vedi soffi.ts). Ogni fase dura quanto dice l'esercizio,
 * quindi il soffio si allunga o si accorcia: tanti pezzetti della stessa registrazione, sovrapposti e presi
 * ogni volta un po' più avanti. Così la voce dell'aria non cambia tono e due respiri non sono mai identici. */
export type TipoRespiro = 'naturale' | 'profondo' | 'lieve';
export const VOCI: [TipoRespiro, string][] = [['naturale', 'Naturale'], ['profondo', 'Più profondo'], ['lieve', 'Leggero']];
/** chi respira: ognuno ha i suoi quattro soffi in soffi.ts */
export type Chi = 'classico' | 'donna' | 'uomo';
export const CHI: [Chi, string][] = [['classico', 'Classico'], ['donna', 'Donna'], ['uomo', 'Uomo']];
const soffiLetti: Record<string, Float32Array> = {};
function leggiSoffio(k: keyof typeof SOFFI) {
  if (soffiLetti[k]) return soffiLetti[k]; const b = atob(SOFFI[k]), c = new Float32Array(b.length);
  for (let i = 0; i < b.length; i++) { const u = b.charCodeAt(i); c[i] = (Math.pow(256, (u & 127) / 127) - 1) / 255 * (u & 128 ? 1 : -1); } return soffiLetti[k] = c;
}
/** la registrazione portata a durare `s` secondi */
export function tendi(k: keyof typeof SOFFI, s: number) {
  const x = leggiSoffio(k), n = Math.round(s * FREQ), y = new Float32Array(n), G = Math.round(Math.min(.14, s / 5) * FREQ), passo = Math.round(G / 4), scarto = .03 * FREQ;
  for (let o = -G + passo; o < n; o += passo) {
    const q = Math.max(0, Math.min(1, (o + G / 2) / n)), da = Math.round(Math.max(0, Math.min(x.length - G, q * (x.length - G) + (Math.random() * 2 - 1) * scarto)));
    for (let i = Math.max(0, -o); i < G && o + i < n; i++) y[o + i] += x[da + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / G)) * .72;
  }
  const f = Math.round(Math.min(.06, s / 10) * FREQ); for (let i = 0; i < f; i++) { y[i] *= i / f; y[n - 1 - i] *= i / f; } return y;
}
/** un solo soffio, dall'istante `t`: ritorna come spegnerlo */
export function soffio(x: BaseAudioContext, out: AudioNode, verso: 'in' | 'out', s: number, voce: TipoRespiro, t: number, chi: Chi = 'classico') {
  const durata = Math.max(.25, s * .98), y = tendi(((chi === 'classico' ? '' : chi + '_') + verso + (voce === 'profondo' ? 'B' : 'A')) as keyof typeof SOFFI, durata), b = x.createBuffer(1, y.length, FREQ), src = x.createBufferSource(), esce = x.createGain(); b.copyToChannel(y, 0); src.buffer = b;
  // un respiro lungo è più lento, quindi più piano; chi inspira si sente meno di chi espira
  const forza = (verso === 'in' ? .55 : .75) * (voce === 'lieve' ? .6 : 1) * Math.min(1.1, Math.pow(4 / s, .2)); esce.gain.value = forza;
  if (voce === 'lieve') { const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3200; f.Q.value = .5; src.connect(f); f.connect(esce); } else src.connect(esce);
  esce.connect(out); src.start(t); src.onended = () => esce.disconnect();
  return { spegni: () => { const n = x.currentTime; esce.gain.cancelScheduledValues(n); esce.gain.setValueAtTime(forza, n); esce.gain.linearRampToValueAtTime(0, n + .12); try { src.stop(n + .15); } catch (e) { } } };
}
export function respiro() {
  const a = ctx(); a.resume(); const m = a.createGain(); m.connect(a.destination); let ora: { spegni: () => void } | null = null;
  return {
    volume(v: number) { m.gain.setTargetAtTime(v, a.currentTime, .05); },
    fase(k: string, s: number, voce: TipoRespiro = 'naturale', chi: Chi = 'classico') { ora?.spegni(); ora = k === 'in' || k === 'out' ? soffio(a, m, k, s, voce, a.currentTime + .02, chi) : null; },
    stop() { ora?.spegni(); ora = null; setTimeout(() => m.disconnect(), 400); },
  };
}
export const SOUNDS: Record<string, string> = { pioggia: 'Pioggia', bianco: 'Rumore bianco', marrone: 'Rumore marrone', natura: 'Natura', caffe: 'Caffetteria', onde: 'Onde', fuoco: 'Camino', temporale: 'Temporale', vento: 'Vento', ruscello: 'Ruscello', notte: 'Notte coi grilli', treno: 'Treno', rosa: 'Rumore rosa' };
const playing: Record<string, { gain: GainNode; stop: () => void }> = {};
export const soundVol: Record<string, number> = (() => { try { return JSON.parse(localStorage.getItem('focuslab-vol') || '{}'); } catch (e) { return {}; } })();
export const isPlaying = (k: string) => !!playing[k];
export function setVol(k: string, v: number) { soundVol[k] = v; try { localStorage.setItem('focuslab-vol', JSON.stringify(soundVol)); } catch (e) { } if (playing[k]) playing[k].gain.gain.setTargetAtTime(v, ctx().currentTime, .1); emit(); }
export function toggleSound(k: string) {
  if (playing[k]) { const p = playing[k]; p.gain.gain.setTargetAtTime(0, ctx().currentTime, .3); setTimeout(p.stop, 1200); delete playing[k]; emit(); return; }
  const a = ctx(); a.resume(); const g = a.createGain(); g.gain.value = 0; g.connect(a.destination);
  g.gain.setTargetAtTime(soundVol[k] ?? .5, a.currentTime, .4);
  const st: any[] = [];
  if (k === 'bianco') { const f = filt('lowpass', 8000); f.connect(g); st.push(loop('white', f)); g.gain.value = 0; }
  if (k === 'marrone') { st.push(loop('brown', g)); }
  if (k === 'pioggia') { const hp = filt('highpass', 500), lp = filt('lowpass', 7000); hp.connect(lp); lp.connect(g); st.push(loop('pink', hp)); const dg = a.createGain(); dg.gain.value = .5; dg.connect(g); st.push(pings(dg, { min: 40, max: 260, f: () => 2500 + Math.random() * 3500, dur: .04, vol: .05 })); }
  if (k === 'onde') { const lp = filt('lowpass', 900), m = a.createGain(); m.gain.value = .55; lp.connect(m); m.connect(g); st.push(loop('pink', lp), lfo(m.gain, .09, .45), lfo(lp.frequency, .09, 500)); }
  if (k === 'natura') { const bp = filt('bandpass', 500, .6), m = a.createGain(); m.gain.value = .7; bp.connect(m); m.connect(g); st.push(loop('brown', bp), lfo(bp.frequency, .05, 250), lfo(m.gain, .07, .3)); st.push(pings(g, { min: 900, max: 4500, f: () => 2600 + Math.random() * 2400, dur: .18, vol: .06, sweep: 1.4 })); }
  if (k === 'caffe') { const bp = filt('bandpass', 650, .8), m = a.createGain(); m.gain.value = .8; bp.connect(m); m.connect(g); st.push(loop('pink', bp), lfo(m.gain, 2.3, .25), lfo(bp.frequency, .4, 200)); st.push(pings(g, { min: 1500, max: 7000, f: () => 3000 + Math.random() * 2500, dur: .35, vol: .025 })); }
  if (k === 'rosa') { const f = filt('lowpass', 9000); f.connect(g); st.push(loop('pink', f)); }
  if (k === 'fuoco') { const lp = filt('lowpass', 450), m = a.createGain(); m.gain.value = .8; lp.connect(m); m.connect(g); st.push(loop('brown', lp), lfo(m.gain, .3, .15), pings(g, { min: 30, max: 380, f: () => 700 + Math.random() * 2600, dur: .02, vol: .12, sweep: .4 })); }
  if (k === 'temporale') { const hp = filt('highpass', 400), lp = filt('lowpass', 6000), tuono = filt('lowpass', 130), m = a.createGain(); hp.connect(lp); lp.connect(g); m.gain.value = .9; tuono.connect(m); m.connect(g); st.push(loop('pink', hp), loop('brown', tuono), lfo(m.gain, .045, .85), lfo(tuono.frequency, .11, 60)); }
  if (k === 'vento') { const bp = filt('bandpass', 450, 1.4), m = a.createGain(); m.gain.value = .9; bp.connect(m); m.connect(g); st.push(loop('pink', bp), lfo(bp.frequency, .08, 260), lfo(m.gain, .13, .45)); }
  if (k === 'ruscello') { const bp = filt('bandpass', 1400, .7), m = a.createGain(); m.gain.value = .9; bp.connect(m); m.connect(g); st.push(loop('white', bp), lfo(bp.frequency, .7, 350), pings(g, { min: 50, max: 220, f: () => 450 + Math.random() * 800, dur: .07, vol: .035, sweep: 1.7 })); }
  if (k === 'notte') { const lp = filt('lowpass', 250), m = a.createGain(); m.gain.value = .35; lp.connect(m); m.connect(g); st.push(loop('brown', lp), pings(g, { min: 80, max: 130, f: () => 4500, dur: .05, vol: .035 }), pings(g, { min: 250, max: 900, f: () => 3900, dur: .06, vol: .02 })); }
  if (k === 'treno') { const lp = filt('lowpass', 320), m = a.createGain(); m.gain.value = .7; lp.connect(m); m.connect(g); st.push(loop('brown', lp), lfo(m.gain, 1.7, .3), lfo(m.gain, 3.4, .15)); }
  playing[k] = { gain: g, stop: () => { st.forEach(s => { try { s.stop(); } catch (e) { } }); g.disconnect(); } };
  emit();
}

/* ================= desktop: notifiche, file, icona ================= */
export const desk: { api: any; dl: any } = { api: null, dl: null };
export async function initDesktop() {
  try { desk.api = await claude.use('desktop'); desk.dl = await claude.use('downloads'); } catch (e) { }
  desk.api?.app?.dock?.setIcon(drawIcon()).catch(() => { });
  emit();
}
/* ================= backup ================= */
const BK_GIORNI = 14;
/** Scarica un file con tutti i dati (Focus + Tracker) e segna la data. Prova il salvataggio dell'app
 *  installata, poi il download normale del browser, e come ultima spiaggia gli appunti. */
export async function exportBackup(): Promise<'file' | 'appunti' | null> {
  const data = JSON.stringify({ app: 'FocusLab', v: 2, focus: F, tracker: T }, null, 1);
  const name = `focuslab-backup-${today()}.json`;
  const fatto = (r: 'file' | 'appunti') => { upd('settings', s => ({ ...s, lastBackup: today(), backupSnooze: undefined })); return r; };
  try { if (desk.dl?.save) { await desk.dl.save({ filename: name, data }); return fatto('file'); } } catch (e) { }
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return fatto('file');
  } catch (e) { }
  try { await navigator.clipboard.writeText(data); return fatto('appunti'); } catch (e) { }
  return null;
}
/** true quando sono passate due settimane dall'ultimo backup (o da quando hai iniziato a usarla). */
export function backupDue() {
  const s = F.settings;
  if (s.backupSnooze && s.backupSnooze > today()) return false;
  const base = s.lastBackup || s.backupFrom;
  return !!base && addDays(base, BK_GIORNI) <= today();
}
/** "Più tardi": il promemoria torna fra tre giorni. */
export const snoozeBackup = () => upd('settings', s => ({ ...s, backupSnooze: addDays(today(), 3) }));
const RRDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
/** crea l'evento su Google Calendar (connettore dell'utente); con `days` diventa ricorrente, dal primo giorno utile da oggi */
export const inArtifact = () => typeof (globalThis as any).claude !== 'undefined';
/** fuori dall'artifact: scarica un file .ics che il calendario del dispositivo apre e propone di aggiungere */
function downloadIcs(b: { title: string; desc?: string }, date: string, start: string, end: string, avv: number[], days?: number[]) {
  const dt = (d: string, t: string) => d.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FocusLab//IT', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${Date.now()}-${Math.random().toString(36).slice(2, 8)}@focuslab`, `DTSTAMP:${stamp}`,
    `DTSTART:${dt(date, start)}`, `DTEND:${dt(date, end)}`, `SUMMARY:${esc(b.title)}`, `DESCRIPTION:${esc(calDesc(b))}`,
    ...(days?.length ? ['RRULE:FREQ=WEEKLY;BYDAY=' + days.map(i => RRDAY[i]).join(',')] : []),
    ...(avv.length ? avv : [5]).flatMap(m => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(b.title)}`, `TRIGGER:-PT${m}M`, 'END:VALARM']), 'END:VEVENT', 'END:VCALENDAR'];
  const blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = (b.title.replace(/[^\w\- ]+/g, '').trim().slice(0, 40) || 'evento') + '.ics';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export type CalBlock = { date: string; start: string; end: string; title: string; desc?: string };
const calDesc = (b: { desc?: string }) => b.desc?.trim() || 'Blocco del Planner di FocusLab';
/** il primo giorno buono: mai nel passato, e se si ripete il primo giorno della settimana giusto */
function calDay(b: CalBlock, days?: number[]) {
  let date = b.date < today() ? today() : b.date;
  if (days?.length) for (let i = 0; i < 7 && !days.includes(parse(date).getDay()); i++) date = addDays(date, 1);
  return date;
}
/** la pagina di Google Calendar con l'evento già compilato: basta premere Salva */
export function calURL(b: CalBlock, days?: number[]) {
  const date = calDay(b, days), dt = (t: string) => date.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';
  const q: string[] = ['action=TEMPLATE', 'text=' + encodeURIComponent(b.title), 'dates=' + dt(b.start) + '/' + dt(b.end),
    'details=' + encodeURIComponent(calDesc(b))];
  try { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (tz) q.push('ctz=' + encodeURIComponent(tz)); } catch (e) { }
  if (days?.length) q.push('recur=' + encodeURIComponent('RRULE:FREQ=WEEKLY;BYDAY=' + days.map(i => RRDAY[i]).join(',')));
  return 'https://calendar.google.com/calendar/render?' + q.join('&');
}
/** scarica il file .ics, per chi usa un calendario diverso da Google */
export function calIcs(b: CalBlock, days?: number[], avv = avvisiPlanner()) {
  downloadIcs(b, calDay(b, days), b.start, b.end, avv, days);
  return 'ics';
}
export async function addToCalendar(b: CalBlock, days?: number[], avv = avvisiPlanner()): Promise<any> {
  const date = calDay(b, days);
  // fuori dall'artifact apro Google Calendar con l'evento pronto: lui preme Salva e finisce nel suo calendario
  if (!inArtifact()) { window.open(calURL(b, days), '_blank', 'noopener'); return 'google'; }
  const mcp = await claude.use('mcp'); if (!mcp) throw { code: 'not_granted' };
  return mcp.callTool('Google Calendar', 'create_event', {
    summary: b.title, startTime: `${date}T${b.start}:00`, endTime: `${date}T${b.end}:00`, description: calDesc(b),
    overrideReminders: (avv.length ? avv : [5]).slice(0, 5).map(minutes => ({ method: 'popup', minutes })), // Google ne accetta cinque
    ...(days?.length ? { recurrenceData: ['RRULE:FREQ=WEEKLY;BYDAY=' + days.map(i => RRDAY[i]).join(',')] } : {}),
  });
}
export const calErr = (e: any) => ['not_granted', 'capability_disabled', 'capability_removed', 'held_export', 'not_in_manifest'].includes(e?.code) || e instanceof ReferenceError ? 'Il collegamento a Calendar funziona aprendo l\'app da claude.ai'
  : e?.code === 'approval_required' || e?.code === 'consent_required' ? 'Serve il tuo consenso: riprova e premi Consenti'
  : e?.code === 'server_not_connected' || e?.code === 'needs_reauth' ? 'Collega Google Calendar in claude.ai → Impostazioni → Connettori'
  : 'Non sono riuscito ad aggiungerlo a Calendar';
/** `sempre`: la notifica parte anche se stai guardando l'app (fine del timer) */
export function notify(body: string, sempre = false, muta = !suonaAvvisi()) {
  events.toast(body);
  if (!sempre && document.hasFocus()) return;
  if (desk.api?.notification) { desk.api.notification.show({ body }).catch(() => { }); return; }
  if (statoNotifiche() !== 'granted') return;
  const o = { body, icon: 'icon-192.png', tag: sempre ? 'focuslab-timer' : undefined, renotify: sempre || undefined, silent: muta || undefined } as NotificationOptions;
  // sul telefono le notifiche passano solo dal service worker
  const diretta = () => { try { const n = new Notification('FocusLab', o); n.onclick = () => { window.focus(); n.close(); }; } catch (e) { } };
  const reg = 'serviceWorker' in navigator ? navigator.serviceWorker?.getRegistration?.() : undefined;
  reg ? reg.then(r => r?.active ? r.showNotification('FocusLab', o) : diretta()).catch(diretta) : diretta();
}
export const statoNotifiche = (): string => desk.api?.notification ? 'granted' : typeof Notification === 'undefined' ? 'assenti' : Notification.permission;
/** il permesso si può chiedere solo dopo un tocco: lo faccio al primo avvio del timer */
export async function chiediNotifiche() { try { if (statoNotifiche() === 'default') { await Notification.requestPermission(); emit(); } } catch (e) { } return statoNotifiche(); }
export const drawIcon = () => ICONA;
/** Aggiunge il collegamento alla nota gemella: un elenco "collegamenti" (tipo Lista, cliccabile in Obsidian) in cima
 *  e una riga a fine nota. Funziona anche senza accesso ai file (copia/incolla, link obsidian://). */
export function withLink(md: string, link?: string) {
  if (!link) return md;
  const wl = `"[[${link}]]"`, plain = `[[${link}]]`;
  const block = /^collegamenti:.*(?:\r?\n(?:[ \t]+.*|- .*))*/m;
  md = md.replace(block, m => m.includes(wl) ? m : m.replace(/\s*$/, '') + `\n  - ${wl}`);
  if (!md.includes('🔗 Vedi anche: ' + plain)) md = md.replace(/\s*$/, '') + `\n\n🔗 Vedi anche: ${plain}\n`;
  return md;
}
const nowStamp = () => { const d = new Date(); return `${ymd(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
/** "creata" e "aggiornata" per una nota: l'orario della primissima volta resta memorizzato nei dati dell'app
 *  (non nel file, così funziona anche copiando il testo o aprendo il link obsidian://, non solo scrivendo nel vault).
 *  Senza `commit` legge soltanto (sicuro da chiamare durante il render, per mostrare un'anteprima); con `commit: true`
 *  lo fissa per sempre la prima volta — da chiamare solo in risposta a un'azione vera dell'utente (click, salvataggio). */
const pendingStamp: Record<string, string> = {};
function noteCreated(scope: 'focus' | 'tracker', key: string, commit: boolean): string {
  const store = scope === 'tracker' ? T.settings.noteStamps : F.settings.noteStamps;
  if (store?.[key]) return store[key];
  const v = pendingStamp[key] || (pendingStamp[key] = nowStamp());
  if (commit) {
    if (scope === 'tracker') { (T.settings.noteStamps || (T.settings.noteStamps = {}))[key] = v; tPersist('_settings'); }
    else upd('settings', s => ({ ...s, noteStamps: { ...(s.noteStamps || {}), [key]: v } }));
    delete pendingStamp[key];
  }
  return v;
}
export function withStamps(md: string, scope: 'focus' | 'tracker', key: string, commit = false) {
  return md.replace(/^collegamenti:/m, `creata: ${noteCreated(scope, key, commit)}\naggiornata: ${nowStamp()}\ncollegamenti:`);
}
/** Scrive una nota nel vault, conservando ciò che l'utente ha aggiunto: altri "collegamenti" scritti a mano e il testo sotto "## Le mie aggiunte". */
export async function writeVault(dir: string, file: string, md: string) {
  const fs = desk.api?.fs; if (!fs) throw new Error('NOFS');
  dir = (dir || DIR_NUOVI).replace(/[\\/]+$/, ''); const path = dir + '/' + file;
  await fs.mkdir(dir, { recursive: true });
  let prev = ''; try { prev = await fs.readFile(path, 'utf8'); } catch (e) { }
  if (prev) {
    const fm = prev.match(/^---\r?\n([\s\S]*?)\r?\n---/); const lk = fm?.[1].match(/^collegamenti:.*(?:\r?\n(?:[ \t]+.*|- .*))*/m);
    if (lk) md = md.replace(/^collegamenti:.*(?:\r?\n(?:[ \t]+.*|- .*))*/m, lk[0].replace(/\r/g, ''));
    const mine = prev.match(/\n## Le mie aggiunte\r?\n([\s\S]*)$/);
    if (mine) { const t = mine[1].replace(/\r/g, '').replace(/\n*🔗 Vedi anche:.*\s*$/, '').replace(/\s*$/, ''); md = md.replace(/\n## Le mie aggiunte\n[\s\S]*$/, '\n## Le mie aggiunte\n' + t + '\n'); }
  }
  await fs.writeFile(path, md, 'utf8');
  return path;
}
/** se non li scrivi si ricavano dalla cartella: «~/Documents/Mio vault/Note/FocusLab» è il vault «Mio vault», cartella «Note/FocusLab» */
const daDir = () => F.settings.dir?.match(/\/Documents\/([^/]+)\/(.+?)\/*$/);
export const vaultNome = () => F.settings.vault ?? daDir()?.[1] ?? '', vaultDir = () => F.settings.vdir ?? daDir()?.[2] ?? 'FocusLab';
export const obsURI = (file: string, md: string) => 'obsidian://new?' + (vaultNome() ? 'vault=' + encodeURIComponent(vaultNome()) + '&' : '') + 'file=' + encodeURIComponent((vaultDir() ? vaultDir().replace(/\/+$/, '') + '/' : '') + file.replace(/\.md$/, '')) + '&content=' + encodeURIComponent(md) + '&overwrite=true';
export async function fullAccess() { try { return await desk.api?.permissions?.state('full-access'); } catch (e) { return 'unavailable'; } }

/* ================= note Markdown per Obsidian ================= */
const pname = (id?: string) => F.projects.find(p => p.id === id)?.name || '';
const tail = '\n## Le mie aggiunte\n\n';
export function focusMd(d: string) {
  const ss = F.sessions.filter(s => s.date === d).sort((a, b) => a.start - b.start), sec = ss.reduce((a, s) => a + s.sec, 0), sc = score([d]);
  const done = tasksDoneOn(d), open = F.tasks.filter(t => !t.done && isToday(t, d));
  const byP: Record<string, number> = {}; ss.forEach(s => byP[pname(s.projectId) || 'Senza progetto'] = (byP[pname(s.projectId) || 'Senza progetto'] || 0) + s.sec);
  const topP = Object.entries(byP).filter(([k]) => k !== 'Senza progetto').sort((a, b) => b[1] - a[1])[0]?.[0];
  const L = ['---', 'data: ' + d, 'tipo: focus', 'tags: [focus, produttivita]', `ore_focus: ${(sec / 3600).toFixed(2)}`, `sessioni: ${ss.length}`, `focus_score: ${sc.total}`,
    ...(topP ? [`progetto_principale: "${topP.replace(/"/g, '\\"')}"`] : []), 'collegamenti:', '---', '',
    `# Focus ${dayLabel(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`, '',
    `- **Tempo di focus:** ${fmtMin(sec / 60)} (obiettivo ${fmtMin(F.settings.goalMin)})`, `- **Sessioni:** ${ss.length} (${ss.filter(s => s.completed).length} completate)`, `- **Focus Score:** ${sc.total}/100`, `- **Attività completate:** ${done.length}`];
  if (ss.length) { L.push('', '## Sessioni', '', '| Ora | Durata | Attività | Progetto | Voto | Pause |', '|---|---|---|---|---|---|'); ss.forEach(s => L.push(`| ${dalleAlle(s)} | ${fmtMin(s.sec / 60)} | ${(s.name || '—').replace(/\|/g, '/')} | ${pname(s.projectId) || '—'} | ${s.rating ? s.rating + '/5' : '—'} | ${s.pauses} |`)); }
  if (Object.keys(byP).length) { L.push('', '## Tempo per progetto', ''); Object.entries(byP).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => L.push(`- ${k}: ${fmtMin(v / 60)}`)); }
  if (done.length || open.length) {
    L.push('', '## Attività', '');
    const line = (t: Task, x: string) => { L.push(`- [${x}] ${conE(t)}${t.title}${pname(t.projectId) ? ' · ' + pname(t.projectId) : ''}${x === 'x' && spunte([t], [d]).some(v => v.ms) ? ' · fatta alle ' + spunte([t], [d]).filter(v => v.ms).map(v => hm(v.ms!)).join(', ') : ''}`); if (t.desc?.trim()) t.desc.trim().split('\n').forEach(r => L.push('  ' + r)); t.passi?.forEach(q => L.push(`  - [${q.done ? 'x' : ' '}] ${q.t}`)); };
    done.forEach(t => line(t, 'x')); open.forEach(t => line(t, ' '));
  }
  const hb = F.habits.filter(h => h.days.includes(d)); if (F.habits.length) { L.push('', '## Abitudini', ''); F.habits.forEach(h => L.push(`- [${hb.includes(h) ? 'x' : ' '}] ${conE(h)}${h.name}${hb.includes(h) && h.ore?.[d] ? ' · alle ' + hm(h.ore[d]) : ''}`)); }
  const ds = F.distr.filter(x => x.date === d); if (ds.length) { L.push('', '## Distrazioni annotate', ''); ds.forEach(x => L.push(`- [${x.done ? 'x' : ' '}] ${x.text}`)); }
  const ns = F.notes.filter(n => n.text.trim() && ymd(new Date(n.updated)) === d).sort((a, b) => a.updated - b.updated);
  if (ns.length) { L.push('', '## Note del giorno', ''); ns.forEach(n => L.push(`**${n.title ? n.title + ' · ' : ''}${hm(n.updated)}**`, n.text.trim(), '')); }
  return L.join('\n') + '\n' + tail;
}
export function weekStats(mon: string) {
  const days = range(mon, addDays(mon, 6)), ss = F.sessions.filter(s => days.includes(s.date));
  const sec = ss.reduce((a, s) => a + s.sec, 0), perDay = days.map(d => ({ d, sec: secOn(d) }));
  const byP: Record<string, number> = {}; ss.forEach(s => { const k = s.projectId || ''; byP[k] = (byP[k] || 0) + s.sec; });
  const rated = ss.filter(s => s.rating);
  return { days, sec, sessions: ss.length, done: doneCountIn(days), perDay, byP, score: score(days).total, avgRating: rated.length ? rated.reduce((a, s) => a + s.rating!, 0) / rated.length : 0, best: [...perDay].sort((a, b) => b.sec - a.sec)[0] };
}
/** Stima contro tempo reale: solo attività completate che avevano una stima e su cui hai davvero cronometrato.
 *  Con `days` guarda solo le attività completate in quel periodo. */
export function estAccuracy(days?: string[]) {
  const sec = new Map<string, number>();
  F.sessions.forEach(s => { if (s.taskId) sec.set(s.taskId, (sec.get(s.taskId) || 0) + s.sec); });
  const rows = F.tasks.filter(t => t.done && t.est && sec.get(t.id) && (!days || doneDays(t).some(x => days.includes(x))))
    .map(t => ({ id: t.id, title: t.title, est: t.est!, real: Math.round(sec.get(t.id)! / 60), doneAt: t.doneAt || '' }))
    .sort((a, b) => b.doneAt.localeCompare(a.doneAt));
  const est = rows.reduce((a, x) => a + x.est, 0), real = rows.reduce((a, x) => a + x.real, 0);
  return { rows, n: rows.length, est, real, pct: est ? Math.round((real - est) / est * 100) : 0 };
}
/** In quali fasce orarie annoti le distrazioni (solo quelle con orario: quelle vecchie non ce l'hanno). */
export function distrHours(days: string[]) {
  const buckets = Array.from({ length: 6 }, (_, i) => ({ l: pad(i * 4) + '–' + pad(i * 4 + 4), v: 0, from: i * 4 }));
  let n = 0;
  F.distr.forEach(x => { if (!x.ts || !days.includes(x.date)) return; buckets[Math.min(5, Math.floor(new Date(x.ts).getHours() / 4))].v++; n++; });
  return { buckets, n, top: n ? [...buckets].sort((a, b) => b.v - a.v)[0] : null };
}
export const numero = (v: any) => { const x = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')); return isFinite(x) ? x : undefined; };
export const TRK: [string, string, string][] = [['umore', 'Umore', '/10'], ['energia', 'Energia', '/10'], ['sonno_ore', 'Sonno', ' ore'], ['dolore', 'Dolore', '/10']];
/** le medie del Tracker in quei giorni */
export const mediaTracker = (days: string[]) => trk().map(([c, nome, u]) => { const l = days.map(d => numero(T.days[d]?.[c])).filter((x): x is number => x !== undefined); return { nome, u, n: l.length, media: l.length ? l.reduce((s, x) => s + x, 0) / l.length : 0 }; }).filter(x => x.n);
/** l'andamento di focus e Tracker: un punto per giorno, o uno per mese (con le medie) quando si guarda un anno */
export interface Punto { l: string; tip: string; min: number; val: Record<string, number | undefined> }
export function andamento(days: string[], mesi = false): Punto[] {
  const min = new Map<string, number>(); F.sessions.forEach(s => min.set(s.date, (min.get(s.date) || 0) + s.sec / 60));
  const gr = new Map<string, string[]>(); days.forEach(d => { const k = mesi ? d.slice(0, 7) : d; gr.set(k, [...(gr.get(k) || []), d]); });
  return [...gr].map(([k, ds]) => { const dt = parse(mesi ? k + '-01' : k), val: Punto['val'] = {};
    trk().forEach(([c]) => { const l = ds.map(d => numero(T.days[d]?.[c])).filter((x): x is number => x !== undefined); val[c] = l.length ? l.reduce((a, x) => a + x, 0) / l.length : undefined; });
    return { l: mesi ? cap(dt.toLocaleDateString('it-IT', { month: 'short' })) : days.length > 7 ? String(dt.getDate()) : cap(dayLabel(k, { weekday: 'short' })), tip: mesi ? cap(dt.toLocaleDateString('it-IT', { month: 'long' })) : cap(dayLabel(k, { weekday: 'short', day: 'numeric' })), min: ds.reduce((a, d) => a + (min.get(d) || 0), 0), val }; });
}
/** lo stesso andamento in tabella, per le note: solo le righe e le colonne con qualcosa dentro */
export function andamentoMd(p: Punto[], mesi = false): string[] {
  const c = trk().filter(([k]) => p.some(x => x.val[k] !== undefined)), r = p.filter(x => c.some(([k]) => x.val[k] !== undefined)); if (!r.length) return [];
  return ['', '## Andamento del Tracker', '', `| ${mesi ? 'Mese' : 'Giorno'} | Focus | ${c.map(x => x[1]).join(' | ')} |`, '|---|---|' + c.map(() => '---|').join(''), ...r.map(x => `| ${x.tip} | ${fmtMin(x.min)} | ${c.map(([k]) => x.val[k] === undefined ? '—' : v1(x.val[k]!)).join(' | ')} |`)];
}
export const v1 = (x: number) => x.toFixed(1).replace('.0', '').replace('.', ',');
export interface Stat { id: 'score' | 'piani' | 'stime' | 'distr' | 'tracker' | 'medie' | 'pause' | 'mind'; t: string; l: string[] }
/** Le pause di quei giorni: quelle dentro e dopo le sessioni, più quelle prese da sole. `n` = quante volte ti sei fermato */
export function pauseIn(days: string[]) {
  const set = new Set(days), per = new Map<string, number>(); let sec = 0, n = 0, foc = 0; const piu = (d: string, s: number, v: number) => { sec += s; n += v; per.set(d, (per.get(d) || 0) + s); };
  F.sessions.forEach(s => { if (!set.has(s.date)) return; foc += s.sec; if (s.pausa) piu(s.date, s.pausa, s.stacchi?.length || 1); });
  (F.settings.soste || []).forEach(p => { if (set.has(p.d)) piu(p.d, p.s, 1); });
  return { sec, n, per, media: n ? sec / n : 0, ogniOra: foc >= 1800 ? sec / (foc / 3600) : null };
}
export const NOMI_MEDI: Record<string, string> = { presenza: 'Attenzione al respiro', corpo: 'Scansione del corpo', coerente: 'Respiro regolare', quadrata: 'Respiro quadrato', sonno: 'Respiro 4-7-8', sospiro: 'Doppio sospiro', wimhof: 'Wim Hof' };
/** Le sessioni di Mindfulness di quei giorni, e quanto focus fai nei giorni in cui mediti rispetto agli altri giorni lavorati */
export function mindIn(days: string[]) {
  const set = new Set(days), per = new Map<string, number>(), tipi = new Map<string, number>(), l = (F.settings.medi || []).filter(m => set.has(m.d));
  l.forEach(m => { per.set(m.d, (per.get(m.d) || 0) + m.s); tipi.set(m.k, (tipi.get(m.k) || 0) + m.s); });
  const lav = days.map(d => ({ d, s: secOn(d) })).filter(x => x.s), con = lav.filter(x => per.has(x.d)), senza = lav.filter(x => !per.has(x.d)), av = (a: typeof lav) => a.reduce((t, x) => t + x.s, 0) / a.length;
  return { sec: l.reduce((a, m) => a + m.s, 0), n: l.length, giorni: per.size, per, tipi: [...tipi].sort((a, b) => b[1] - a[1]).map(([k, s]) => ({ nome: NOMI_MEDI[k] || k, s })), focus: con.length >= 3 && senza.length >= 3 ? { con: av(con), senza: av(senza) } : null };
}
/** Quello che si vede in Analisi → Statistiche, a parole: lo usano le tre review, nella pagina e nella nota di Obsidian. */
export function statistiche(periodo: string[], senza: Stat['id'][] = []): Stat[] {
  const days = periodo.filter(d => d <= today()), out: Stat[] = [], si = (id: Stat['id']) => !senza.includes(id), set = new Set(days), min = new Map<string, number>();
  if (!days.length) return out;
  F.sessions.forEach(s => { if (set.has(s.date)) min.set(s.date, (min.get(s.date) || 0) + s.sec / 60); });
  const sc = si('score') ? score(days) : null;
  if (sc?.parts) { const p = sc.parts, ok = days.filter(d => (min.get(d) || 0) >= F.settings.goalMin).length;
    out.push({ id: 'score', t: 'Focus Score', l: [`Totale: ${sc.total}/100`, ...([['Concentrazione (tuo voto)', p.quality, 20], ['Sessioni completate', p.completion, 25], ['Poche interruzioni', p.interr, 15], ['Obiettivo ore', p.goal, 30], ['Costanza negli ultimi 7 giorni', p.consistency, 10]] as [string, number, number][]).map(([n, v, w]) => `${n}: ${Math.round(v * w)}/${w}`), `Giorni con obiettivo raggiunto: ${ok} su ${days.length}`] }); }
  const ri = si('piani') ? rispetto(days) : null;
  if (ri?.n) out.push({ id: 'piani', t: 'Previsto contro fatto', l: [`Blocchi del Planner rispettati: ${ri.ok} su ${ri.n} (${ri.pct}%)`, `${fmtMin(ri.fatto)} di focus su ${fmtMin(ri.prev)} previste`] });
  const ea = si('stime') ? estAccuracy(days) : null;
  if (ea?.n) out.push({ id: 'stime', t: 'Stime contro tempo reale', l: [`Avevi stimato ${fmtMin(ea.est)}, ne hai impiegati ${fmtMin(ea.real)} (${ea.pct >= 0 ? '+' : ''}${ea.pct}%)`, ...ea.rows.slice(0, 5).map(r => `${r.title}: stimati ${fmtMin(r.est)}, reali ${fmtMin(r.real)}`)] });
  const pa = si('pause') ? pauseIn(days) : null;
  if (pa?.n) out.push({ id: 'pause', t: 'Pause', l: [`${fmtMin(pa.sec / 60)} in ${pa.n} ${pa.n === 1 ? 'pausa' : 'pause'}, in media ${fmtMin(pa.media / 60)}`, ...(pa.ogniOra === null ? [] : [`${fmtMin(pa.ogniOra / 60)} di pausa per ogni ora di focus`])] });
  const mi = si('mind') ? mindIn(days) : null;
  if (mi?.n) out.push({ id: 'mind', t: 'Mindfulness', l: [`${fmtMin(mi.sec / 60)} in ${mi.n} ${mi.n === 1 ? 'sessione' : 'sessioni'}, ${mi.giorni} ${mi.giorni === 1 ? 'giorno' : 'giorni'}`, ...mi.tipi.slice(0, 4).map(x => `${x.nome}: ${fmtMin(x.s / 60)}`), ...(mi.focus ? [`Focus nei giorni con Mindfulness: ${fmtMin(mi.focus.con / 60)}, negli altri giorni di lavoro: ${fmtMin(mi.focus.senza / 60)}`] : [])] });
  const dh = si('distr') ? distrHours(days) : null;
  if (dh?.n && dh.top) out.push({ id: 'distr', t: 'Quando ti distrai', l: [`${dh.n} ${dh.n === 1 ? 'distrazione annotata' : 'distrazioni annotate'}`, `Soprattutto tra le ${pad(dh.top.from)}:00 e le ${pad(dh.top.from + 4)}:00`] });
  if (si('medie')) { const m = mediaTracker(days); if (m.length) out.push({ id: 'medie', t: 'Tracker, in media', l: m.map(x => `${x.nome}: ${v1(x.media)}${x.u} (${x.n} ${x.n === 1 ? 'giorno' : 'giorni'})`) }); }
  if (si('tracker')) {
    const l = trk().map(([k, nome]) => { const c = days.map(d => ({ m: min.get(d) || 0, t: numero(T.days[d]?.[k]) })).filter(x => x.t !== undefined) as { m: number; t: number }[]; if (c.length < 4) return '';
      const med = c.map(x => x.t).sort((a, b) => a - b)[Math.floor(c.length / 2)], su = c.filter(x => x.t >= med), giu = c.filter(x => x.t < med), av = (a: typeof c) => a.reduce((s, x) => s + x.m, 0) / a.length;
      return giu.length ? `Con ${nome.toLowerCase()} più alto: ${fmtMin(av(su))} di focus al giorno, più basso: ${fmtMin(av(giu))}` : ''; }).filter(Boolean);
    if (l.length) out.push({ id: 'tracker', t: 'Focus e Tracker', l });
  }
  return out;
}
export const REVIEW_Q: [keyof Review, string, string][] = [
  ['good', 'Cosa ha funzionato', 'es. le sessioni del mattino, senza telefono'],
  ['bad', 'Cosa non ha funzionato', 'es. ho rimandato lo studio ogni sera'],
  ['next', 'Una cosa per la prossima settimana', 'es. blocco fisso alle 9, tutti i giorni'],
];
export function weeklyMd(mon: string) {
  const w = weekStats(mon), p = weekStats(addDays(mon, -7)), diff = (a: number, b: number) => b ? `${a >= b ? '+' : ''}${Math.round((a - b) / b * 100)}%` : '—';
  const L = ['---', 'settimana: ' + mon, 'tipo: weekly-review', 'tags: [focus, weekly-review]', `ore_focus: ${(w.sec / 3600).toFixed(2)}`, `focus_score: ${w.score}`, 'collegamenti:', '---', '',
    `# Weekly Review ${dayLabel(mon, { day: 'numeric', month: 'long' })} – ${dayLabel(addDays(mon, 6), { day: 'numeric', month: 'long', year: 'numeric' })}`, '',
    '| | Questa settimana | Precedente | Variazione |', '|---|---|---|---|',
    `| Tempo di focus | ${fmtMin(w.sec / 60)} | ${fmtMin(p.sec / 60)} | ${diff(w.sec, p.sec)} |`, `| Sessioni | ${w.sessions} | ${p.sessions} | ${diff(w.sessions, p.sessions)} |`,
    `| Attività completate | ${w.done} | ${p.done} | ${diff(w.done, p.done)} |`, `| Focus Score | ${w.score} | ${p.score} | ${w.score - p.score >= 0 ? '+' : ''}${w.score - p.score} |`,
    `| Concentrazione media | ${w.avgRating ? w.avgRating.toFixed(1) + '/5' : '—'} | ${p.avgRating ? p.avgRating.toFixed(1) + '/5' : '—'} | |`,
    ...(([['Giorni lavorati', x => String(x.perDay.filter(d => d.sec).length)], ['Durata media di una sessione', x => fmtMin(x.sessions ? x.sec / x.sessions / 60 : 0)], ['Pause', x => fmtMin(pauseIn(x.days).sec / 60)]] as [string, (x: typeof w) => string][]).map(([n, f]) => `| ${n} | ${f(w)} | ${f(p)} | |`)), '', '## Giorni', ''];
  w.perDay.forEach(x => L.push(`- ${cap(dayLabel(x.d, { weekday: 'long', day: 'numeric' }))}: ${fmtMin(x.sec / 60)}${x === w.best && x.sec ? ' ⭐ il più produttivo' : ''}`));
  const voci = fatti(w.days, true), pm = premi(w.days);
  if (voci.length) { L.push('', '## Attività', ''); voci.forEach(v => L.push(`- [${v.fatta ? 'x' : ' '}] ${conE(v)}${v.nome} — focus ${fmtMin(v.lavoro / 60)}, pausa ${v.pausa === null ? '—' : fmtMin(v.pausa / 60)}${orari(v, w.days) ? ' · ' + orari(v, w.days) : ''}`)); }
  if (pm.tr.length || pm.ob.length) {
    L.push('', '## Traguardi e obiettivi', '');
    if (pm.stelle) L.push(`- **Stelle guadagnate:** ${pm.stelle} ⭐`);
    pm.tr.forEach(x => L.push(`- ${conE(x.b)}${x.b.name}${x.n > 1 ? ` ×${x.n}` : ''} (+${x.n * x.b.stars} ⭐)`));
    pm.ob.forEach(x => L.push(`- ${conE(x.g)}${x.g.name}: ${x.raggiunto ? 'raggiunto 🎉' : `+${x.g.kind === 'ore' ? fmtMin(x.piu / 60) : x.piu}`}`));
  }
  const qa = quote(w.days, 'attivita'), ab = abitudiniIn(w.days).filter(x => x.giorni.length);
  if (qa.length) { L.push('', '## Come si divide la settimana', ''); qa.forEach(x => L.push(`- ${x.nome}: ${pctTxt(x.pct)} (${fmtMin(x.sec / 60)})`)); }
  if (ab.length) { L.push('', '## Abitudini', ''); ab.forEach(x => L.push(`- ${conE(x.h)}${x.h.name}: ${fmtMin(x.sec / 60)} in ${x.giorni.length} ${x.giorni.length === 1 ? 'giorno' : 'giorni'} (previsti ${x.previsti})${abitSett(x.h, mon) ? ` · obiettivo: ${abitSett(x.h, mon)!.txt}${abitSett(x.h, mon)!.ok ? ' ✓' : ''}` : ''}${x.attivita.length ? ' · attività: ' + x.attivita.join(', ') : ''}${x.progetti.length ? ' · progetto: ' + x.progetti.join(', ') : ''}`)); }
  L.push('');
  L.push('## Progetti', ''); const pe = quote(w.days, 'progetto');
  pe.length ? pe.forEach(x => L.push(`- ${x.nome}: ${fmtMin(x.sec / 60)} (${pctTxt(x.pct)})`)) : L.push('- Nessuna sessione');
  const bu = budgets(mon); if (bu.length) { L.push('', '## Ore a settimana per progetto', ''); bu.forEach(b => L.push(`- ${conE(b.p)}${b.p.name}: ${fmtMin(b.ore * 60)} (${b.lim}) · ${b.txt}`)); }
  const ri = rispetto(w.days); if (ri.n) { L.push('', '## Previsto contro fatto', '', `- **${ri.ok} blocchi su ${ri.n} rispettati (${ri.pct}%)**, ${fmtMin(ri.fatto)} di focus su ${fmtMin(ri.prev)} previste`); ri.voci.filter(v => v.stato !== 'fatto').forEach(v => L.push(`- ${v.stato === 'parte' ? 'In parte' : 'Saltato'}: ${v.b.title}, ${giorno(v.d)} ${v.b.start}–${v.b.end} (${fmtMin(v.fatto)} su ${fmtMin(v.prev)})`)); }
  const ea = estAccuracy(w.days);
  if (ea.n) L.push('', '## Stime contro tempo reale', '', `- Avevi stimato ${fmtMin(ea.est)}, ne hai impiegati ${fmtMin(ea.real)} (${ea.pct >= 0 ? '+' : ''}${ea.pct}%)`,
    ...ea.rows.slice(0, 10).map(r => `  - ${r.title}: stimati ${fmtMin(r.est)} → reali ${fmtMin(r.real)}`));
  L.push(...andamentoMd(andamento(w.days)));
  statistiche(w.days, ['piani', 'stime']).forEach(x => L.push('', '## ' + x.t, '', ...x.l.map(r => '- ' + r)));
  const rv = F.settings.reviews?.[mon];
  if (rv && REVIEW_Q.some(([k]) => rv[k]?.trim())) { L.push('', '## La mia riflessione', ''); REVIEW_Q.forEach(([k, q]) => { if (rv[k]?.trim()) L.push(`**${q}**`, rv[k]!.trim(), ''); }); }
  return L.join('\n') + '\n' + tail;
}

/** Promemoria Weekly Review: domenica dalle 18 (e lunedì/martedì per la settimana appena finita) se non è ancora stata salvata. */
export function weeklyDue(now = new Date()) {
  const dow = now.getDay(), d = ymd(now);
  const mon = dow === 0 ? (now.getHours() >= 18 ? mondayOf(d) : '') : dow <= 2 ? addDays(mondayOf(d), -7) : '';
  return mon && F.settings.weeklySaved !== mon ? mon : '';
}
/** Promemoria serale del Tracker: dall'ora scelta a mezzanotte, finché per oggi non hai segnato l'umore (lo stesso segno usato nello storico). */
/** da quel giorno le dosi divise sono diventate una sola */
export const doseUnica = (d: string) => { const u = prima()?.unica, x = u && (F.settings as any)[u.imp]; return !!x && d >= x; };
/** se quel giorno il farmaco è da prendere: con la dose unica, quelle divise non ci sono più */
export const daPrendere = (f: string, d: string) => !(schema() && d >= schema()!.dal && !campi().some(c => c.k === 'oggi_' + f)) && !(doseUnica(d) && prima()!.unica!.toglie.includes(f));
export const oraTracker = () => F.settings.trackAlert ?? '21:00';
export function trackerDue(n = new Date()) {
  const ora = oraTracker(), d = T.days[ymd(n)] || {};
  return !!ora && !!(campi().length || Object.keys(T.days).length) && n.getHours() * 60 + n.getMinutes() >= toMin(ora) && !Object.keys(d).some(k => !k.startsWith('_') && d[k] !== '' && d[k] != null);
}
setInterval(() => {
  if (!F.settings.onboarded || !trackerDue()) return;
  const k = today() + ' ' + oraTracker();
  try { if (localStorage.getItem('fl-trk') === k) return; localStorage.setItem('fl-trk', k); } catch (e) { return; }
  chimeAvviso(); notify('È ora di compilare il Tracker di oggi.', true); emit();
}, 20000);
/** evento di ogni sera in Google Calendar: è il telefono ad avvisare, anche con FocusLab chiusa */
export async function trackerInCalendario() {
  const ora = oraTracker() || '21:00', fine = Math.min(toMin(ora) + 10, 1439), r = await addToCalendar({ date: today(), start: ora, end: pad(Math.floor(fine / 60)) + ":" + pad(fine % 60), title: 'Compila il Tracker (FocusLab)', desc: 'Apri FocusLab e compila il Tracker di oggi.' }, [0, 1, 2, 3, 4, 5, 6], [0]);
  upd('settings', s => ({ ...s, trackCal: ora })); return r;
}
const wkAlerted = new Set<string>();
setInterval(() => { const m = weeklyDue(); if (m && !wkAlerted.has(m)) { wkAlerted.add(m); chimeAvviso(); notify('Il resoconto della settimana è pronto: puoi salvarlo.'); } }, 60000);
