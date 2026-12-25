import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Timer as TimerI, NotebookPen, Settings as Gear, PanelLeftClose, PanelLeftOpen, BookMarked, Volume2, Download, Sparkles, Star, Cloud, LayoutGrid, ListChecks, CalendarDays, Target, FolderKanban, Repeat, StickyNote, BarChart3, Search, Keyboard, Award, TrendingUp, Lightbulb, Menu as MenuI, X, Plus, UserRound, Database, AppWindow, Smartphone, BellRing, GraduationCap, Wrench, Save, SlidersHorizontal, Mail, Globe, ChevronLeft } from 'lucide-react';
import { vaultNome, vaultDir, memoria, cancellaQui, addDays, F, T, set, upd, useStore, sync, startSync, initDesktop, desk, events, today, ymd, mondayOf, fmtClock, fmtMin, remaining, elapsed, tStart, tPause, tReset, tFinish, stale, controllaPremi, playWin, rateSession, focusMd, weeklyMd, writeVault, withLink, withStamps, obsURI, fullAccess, weeklyDue, oraTracker, trackerInCalendario, calErr, exportBackup, doneOn, dayLabel, DIR_NUOVI, SUB, subDir, MODES, replaceAll, tPersist, tSaveLocal, Session, isPlaying, SOUNDS, uid, COLORS, CHIMES, playChime, chimeAvviso, suonaAvvisi, notify, statoNotifiche, chiediNotifiche, drawIcon, setCustom, pausaMia } from './lib';
import { Overlays, Modal, toast, ask, H1, TemaScelta, TemaTasto, ColoriScelta, ColoriTasto } from './ui';
import { nav, Avvisi, AvvisiPlanner, Campanella, Dashboard, SoloTimer, MiniHost, apriMini, TasksPage, ProjectsPage, PlannerPage, HabitsPage, GoalsPage, IdeasPage, NotesPage, AnalyticsPage, ShieldView, TaskEditor, SoundsPanel, SearchModal } from './focus';
import { TrackerPage, trackerMd, tracker } from './tracker';
import { BadgesPage, Profilo } from './premi';
import { ProgressPage } from './progressi';
import { PinCard } from './pin';
import { Accetta, daAccettare, Link, TITOLARE, SITO, CODICE } from './termini';
import { AccessoCard, AccessoModal, VerificaCard } from './accesso';
import { conto, recupero } from './conto';
import { MeditaPage } from './medita';
import { Guida, Tutorial, Scheda } from './guida';
import { SEZIONI, CHE, useTrascina, nomeV, Personalizza } from './menu';
import { docx, xlsx, fogli, salvaFile } from './documenti';
import { resocontoMd, resocontiPronti, tipoDi, titoloDi } from './resoconto';

/** Ogni sezione ha il suo colore, sempre lo stesso: voce di menu, icona, titolo della pagina. */
const TINTE: Record<string, string> = { dash: 'focus', tasks: 'focus', planner: 'planner', ideas: 'idee', projects: 'progetti', goals: 'obiettivi', badges: 'traguardi', habits: 'abitudini', progress: 'analisi', notes: 'note', settings: 'imp', tracker: 'abitudini', analytics: 'analisi', medita: 'idee' };
const tinta = (k: string) => ({ '--sez': `var(--s-${TINTE[k] || 'focus'})`, '--sezt': k === 'badges' ? '#262a33' : 'var(--su)' } as React.CSSProperties);
/** titolo di un riquadro delle impostazioni con la sua icona */
const Tit = ({ ic: Ic, c, children }: any) => <div className="ch" style={{ margin: 0, '--ci': `var(--s-${c})` } as any}><Ic size={18} /><h2>{children}</h2></div>;

const PAGES: [string, string, any][] = [['dash', 'Dashboard', Dashboard], ['tasks', 'Attività', TasksPage], ['projects', 'Progetti', ProjectsPage], ['planner', 'Planner', PlannerPage],
  ['habits', 'Abitudini', HabitsPage], ['ideas', 'Idee', IdeasPage], ['goals', 'Obiettivi', GoalsPage], ['badges', 'Traguardi', BadgesPage], ['progress', 'Progressi', ProgressPage], ['notes', 'Note', NotesPage], ['settings', 'Impostazioni', SettingsPage], ['medita', 'Mindfulness', MeditaPage]];
const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Buonanotte' : h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera'; };
const ls = (k: string, d: string) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };

/* ---------- Obsidian ---------- */
// `commit` fissa per sempre l'orario "creata" la prima volta: usarlo solo quando l'utente salva/copia/apre davvero,
// mai durante il render (l'anteprima nel pannello usa il valore di default, solo lettura).
const noteOf = (kind: string, commit = false) => {
  const [k, d] = kind.split(':');
  if (k === 'weekly') return { file: `${d} - Weekly Review.md`, md: withStamps(weeklyMd(d), 'focus', 'weekly:' + d, commit), label: 'Resoconto della settimana' };
  if (k === 'monthly' || k === 'yearly') return { file: `${d} - ${SUB[k]}.md`, md: withStamps(resocontoMd(d), 'focus', kind, commit), label: titoloDi(d) };
  if (k === 'tracker') return { file: `${d} - Tracker.md`, md: withLink(withStamps(trackerMd(d), 'tracker', d, commit), `${d} - Focus`), label: 'Tracker' };
  const dd = d || today(); return { file: `${dd} - Focus.md`, md: withLink(withStamps(focusMd(dd), 'focus', 'focus:' + dd, commit), `${dd} - Tracker`), label: 'Focus' };
};
const dirOf = (kind: string) => subDir(kind.startsWith('tracker') ? (T.settings.dir || DIR_NUOVI) : (F.settings.dir || DIR_NUOVI), kind);
/** segna la Weekly Review come salvata (toglie il promemoria): solo dopo un salvataggio o un'apertura riusciti */
const markWeekly = (kind: string) => { const [k, d] = kind.split(':'); if (k === 'weekly') upd('settings', s => ({ ...s, weeklySaved: d })); if ((k === 'monthly' || k === 'yearly') && resocontiPronti().includes(d)) upd('settings', s => ({ ...s, recap: { ...s.recap, [k === 'yearly' ? 'anno' : 'mese']: d } })); };
async function saveNote(kind: string) { const n = noteOf(kind, true); const p = await writeVault(dirOf(kind), n.file, n.md); markWeekly(kind); if (!kind.startsWith('tracker')) upd('settings', s => ({ ...s, lastObs: p })); else { T.settings.lastExport = p; tPersist('_settings'); } return p; }
const periodo = (da: string, a: string) => ({ da, a });
/** il foglio di calcolo: si sceglie il periodo e quali pagine metterci */
function SalvaFoglio({ kind }: { kind: string }) {
  const s = useStore(), [k, d = ''] = kind.split(':'), oggi = today();
  const PER: Record<string, [string, { da: string; a: string }]> = { ...(k === 'weekly' ? { q: ['Questa settimana', periodo(d, addDays(d, 6))] } : k === 'monthly' || k === 'yearly' ? { q: [titoloDi(d).replace(/^Resoconto (di|del) /, '').replace(/^./, c => c.toUpperCase()), periodo(d, d + '-99')] } : { sett: ['Questa settimana', periodo(mondayOf(oggi), oggi)], mese: ['Questo mese', periodo(oggi.slice(0, 8) + '01', oggi)], anno: ['Quest\'anno', periodo(oggi.slice(0, 5) + '01-01', oggi)] }), tutto: ['Tutto', periodo('', '9999')] } as any;
  const [per, setPer] = useState(PER.q ? 'q' : 'mese'), [no, setNo] = useState<string[]>([]), tutti = useMemo(() => fogli(PER[per][1].da, PER[per][1].a), [per, s, T.days]), l = tutti.filter(f => !no.includes(f.nome));
  const salva = async () => { const nome = `FocusLab - dati ${PER[per][0].toLowerCase()} - ${oggi}.xlsx`; toast(await salvaFile(nome, xlsx(l)) ? 'Foglio di calcolo salvato' : 'Non salvato'); };
  return <div className="card stack" style={{ padding: 14, gap: 12 }}>
    <div className="f">Periodo<div className="seg" style={{ alignSelf: 'flex-start' }}>{Object.entries(PER).map(([x, [n]]) => <button key={x} className={per === x ? 'on' : ''} onClick={() => setPer(x)}>{n}</button>)}</div></div>
    {tutti.length ? <><div className="f">Cosa metterci: una pagina per ogni voce<div className="opts">{tutti.map(f => <button key={f.nome} aria-pressed={!no.includes(f.nome)} className={no.includes(f.nome) ? '' : 'on'} onClick={() => setNo(n => n.includes(f.nome) ? n.filter(x => x !== f.nome) : [...n, f.nome])}>{f.nome} · {f.righe.length}</button>)}</div></div>
      <button className="btn w" style={{ alignSelf: 'flex-start' }} disabled={!l.length} onClick={salva}><Download size={16} />Salva il foglio</button></> : <p className="empty">Nessun dato in questo periodo.</p>}</div>;
}
const DOVE: ['obsidian' | 'testo' | 'foglio', string, string][] = [['obsidian', 'Obsidian', ''], ['testo', 'Documento di testo', 'Un file .docx: si apre con Word e con LibreOffice Writer.'], ['foglio', 'Foglio di calcolo', 'Un file .xlsx con i dati a tabella: si apre con Excel e con LibreOffice Calc.']];
function ObsModal({ kind, onClose }: { kind: string; onClose: () => void }) {
  const s = useStore(); const [msg, setMsg] = useState(''), [st, setSt] = useState<string | null>(null);
  const fs = !!desk.api?.fs, opts = kind === 'menu' ? ['focus:' + today(), 'weekly:' + mondayOf(today()), tipoDi(today().slice(0, 7)), tipoDi(today().slice(0, 4)), 'tracker:' + tracker.cur] : [kind];
  useEffect(() => { if (!fs) desk.api?.install?.state?.().then(setSt).catch(() => { }); }, []);
  const go = async (k: string) => { setMsg('Scrivo…'); try { const p = await saveNote(k); setMsg('Salvata: ' + p); toast('Nota salvata in Obsidian'); } catch (e: any) { setMsg(e.message?.startsWith('EPERM') ? 'Permesso negato: consenti l\'accesso ai file quando Claude lo chiede.' : 'Non riesco a scrivere: ' + e.message); } };
  const dove = s.settings.salvaIn || 'obsidian', obs = dove === 'obsidian';
  const doc = async (k: string) => { const n = noteOf(k); if (await salvaFile(n.file.replace(/\.md$/, '.docx'), docx(n.md))) { markWeekly(k); toast('Documento salvato'); } else toast('Non salvato'); };
  return <Modal wide title="Salva" sub={!obs ? DOVE.find(x => x[0] === dove)![2] : fs ? 'La nota va nella cartella del vault. Se nella nota aggiungi testo sotto "## Le mie aggiunte" o nei collegamenti, viene conservato quando l\'app la aggiorna.' : 'Funziona al meglio nell\'app installata. Da qui puoi copiare il testo o aprirlo in Obsidian.'} onClose={onClose}>
    <div className="seg dove" role="group" aria-label="Dove salvare">{DOVE.map(([k, l]) => <button key={k} className={dove === k ? 'on' : ''} onClick={() => { setMsg(''); upd('settings', x => ({ ...x, salvaIn: k })); }}>{l}</button>)}</div>
    <div className="stack" style={{ gap: 10, marginTop: 12 }}>
      {dove === 'foglio' ? <SalvaFoglio kind={kind} /> : opts.map(k => { const n = noteOf(k); return <div key={k} className="card" style={{ padding: 14 }}><div className="row"><div className="grow"><b style={{ fontWeight: 500 }}>{n.label}</b><div className="dim">{obs ? n.file : n.file.replace(/\.md$/, '.docx')}</div></div>
        {!obs ? <button className="btn w sm" onClick={() => doc(k)}><Download size={15} />Salva il documento</button> : fs ? <button className="btn w sm" onClick={() => go(k)}>Scrivi la nota</button> : <><button className="btn sm" onClick={() => { const c = noteOf(k, true); navigator.clipboard.writeText(c.md).then(() => { markWeekly(k); toast('Testo copiato'); }, () => toast('Copia non riuscita')); }}>Copia testo</button><a className="btn w sm" style={{ textDecoration: 'none' }} href={obsURI((SUB[k.split(':')[0]] || SUB.focus) + '/' + n.file, n.md)} target="_blank" rel="noopener" onClick={() => { noteOf(k, true); markWeekly(k); }}>Apri in Obsidian</a></>}</div></div>; })}
      {obs && fs && <><label className="f">Cartella del vault — dentro ci vanno Focus, Tracker, i resoconti (Weekly, Monthly e Yearly Review) e Note<input className="inp" value={s.settings.dir} onChange={e => upd('settings', x => ({ ...x, dir: e.target.value }))} /></label>
        <div className="row dim"><label className="row" style={{ gap: 6 }}><input type="checkbox" checked={s.settings.autoObs} onChange={e => upd('settings', x => ({ ...x, autoObs: e.target.checked }))} />Aggiorna da sola le note Focus e della settimana</label>
          <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={!!T.settings.auto} onChange={e => { T.settings.auto = e.target.checked; tPersist('_settings'); }} />Aggiorna da sola la nota del Tracker</label></div>
        {s.settings.lastObs && <button className="btn sm ghost" style={{ alignSelf: 'flex-start' }} onClick={() => desk.api.shell.showItemInFolder(s.settings.lastObs).catch((e: any) => setMsg(e.message))}>Mostra nella cartella</button>}</>}
      {obs && !fs && st === 'available' && <button className="btn w" onClick={() => desk.api.install.request()}><Download size={16} />Installa come app (scrive da sola nel vault)</button>}
      {obs && !fs && st === 'installed' && desk.api.install.open && <button className="btn w" onClick={() => desk.api.install.open()}>Apri l'app installata</button>}
      {msg && <p className="mut" style={{ margin: 0 }}>{msg}</p>}
    </div></Modal>;
}
let autoT: any;
function autoSave() {
  clearTimeout(autoT); autoT = setTimeout(async () => {
    if (!desk.api?.fs || (await fullAccess()) !== 'granted') return;
    try {
      const d = today();
      if (F.settings.autoObs && (F.sessions.some(s => s.date === d) || F.tasks.some(t => doneOn(t, d)) || F.distr.some(x => x.date === d) || F.notes.some(n => n.text.trim() && ymd(new Date(n.updated)) === d))) {
        await saveNote('focus:' + d);
        if (F.sessions.some(s => s.date >= mondayOf(d))) await saveNote('weekly:' + mondayOf(d));
        const pend = weeklyDue(); if (pend && pend !== mondayOf(d)) await saveNote('weekly:' + pend);  // settimana appena finita, se non ancora salvata
      }
      const td = T.days[tracker.cur]; if (T.settings.auto && td && Object.keys(td).length > 1) await saveNote('tracker:' + tracker.cur);
    } catch (e) { console.error(e); }
  }, 5000);
}

/* ---------- impostazioni ---------- */
function SettingsPage() {
  const [calAtt, setCalAtt] = useState(false), [guida, setGuida] = useState<Scheda | null>(null);
  const [ico] = useState(() => { try { return drawIcon(); } catch (e) { return ''; } });
  const site = typeof (globalThis as any).claude === 'undefined'; // aperta dal sito, non dall'artifact
  const s = useStore(), st = s.settings; const [sites, setSites] = useState(st.sites.join('\n'));
  const S = (p: any) => upd('settings', x => ({ ...x, ...p }));
  const exportAll = async () => { const r = await exportBackup(); toast(r === 'file' ? 'Backup salvato ✓' : r === 'appunti' ? 'Backup copiato negli appunti: incollalo in un file .json' : 'Backup non riuscito'); };
  const importAll = async (f?: File) => { if (!f) return; try { const j = JSON.parse(await f.text()); if (j.prima?.sez && !j.focus) { T.settings.prima = j.prima; tPersist('_settings'); toast('Voci del tuo Tracker di prima aggiunte ✓'); return; } if (!j.focus?.settings) throw 0; if (!(await ask('Sostituire i dati con quelli del backup?', 'I dati attuali di Focus e Tracker verranno sostituiti.', 'Ripristina'))) return;
    replaceAll(j.focus); controllaPremi(true); if (j.tracker?.days) { T.days = j.tracker.days; T.settings = { ...T.settings, ...j.tracker.settings }; Object.keys(T.days).forEach(tPersist); tPersist('_settings'); } toast('Backup ripristinato'); } catch (e) { toast('File di backup non valido'); } };
  return <div className="page"><H1 ic={Gear}>Impostazioni</H1><p className="sub">Timer, obiettivi e preferenze. Tutto si salva da solo.</p>
    <div className="due">
    <div className="stack">
      <div className="card stack" style={{ gap: 12 }}><Tit ic={GraduationCap} c="focus">Guida</Tit><p className="mut" style={{ margin: 0 }}>Come funziona tutto, con qualche consiglio per usarlo bene.</p>
        <div className="row wrap"><button className="btn w" onClick={() => setGuida('tutorial')}><GraduationCap size={16} />Apri la guida</button><button className="btn" onClick={() => setGuida('doc')}><BookMarked size={16} />Documentazione</button></div>{guida && <Guida da={guida} onClose={() => setGuida(null)} />}</div>
      <div className="card stack" style={{ gap: 14 }}><Tit ic={UserRound} c="abitudini">Tu</Tit>
        <TemaScelta /><ColoriScelta />
        <div><label className="row" style={{ gap: 8 }}><input type="checkbox" checked={!st.noSpieg} onChange={e => S({ noSpieg: !e.target.checked })} />Spiegazioni sul menu a sinistra</label>
          <p className="dim" style={{ margin: '6px 0 0' }}>Fermandoti col mouse su una voce, un riquadro dice a cosa serve.{st.noSpieg ? ' Spente: a menu chiuso vedi solo il nome.' : ''}</p></div>
        <label className="f">Nome<input className="inp" value={st.name} onChange={e => S({ name: e.target.value })} /></label>
        <label className="f">Obiettivo di focus al giorno (minuti)<input className="inp" type="number" min="10" step="10" value={st.goalMin} onChange={e => S({ goalMin: Math.max(10, +e.target.value || 120) })} /></label>
        <label className="f">Siti e fonti di distrazione da evitare (uno per riga)<textarea className="inp" rows={4} value={sites} onChange={e => setSites(e.target.value)} onBlur={() => S({ sites: sites.split(/\n|,/).map(x => x.trim()).filter(Boolean) })} placeholder={'instagram.com\nYouTube\ntelefono'} /></label>
        <p className="dim" style={{ margin: 0 }}>«Senza distrazioni» te li ricorda all'inizio. Da qui però non si possono bloccare altri siti o app.</p></div>
      <div className="card stack" style={{ gap: 10 }}><Tit ic={TimerI} c="obiettivi">Timer</Tit>
        <div className="row dim" style={{ fontSize: 13 }}><span className="grow">Modalità</span><span style={{ width: 90 }}>Lavoro (min)</span><span style={{ width: 90 }}>Pausa (min)</span></div>
        {Object.entries(MODES).map(([k, v]) => <div key={k} className="row" style={{ flexWrap: 'nowrap' }}><span className="grow">{v.l}</span>
          {k === 'stopwatch' ? <span className="dim" style={{ width: 90 }}>senza limite</span> : <input className="inp" style={{ width: 90 }} type="number" min="1" value={st.modes[k][0]} onChange={e => k === 'custom' ? setCustom(Math.max(1, +e.target.value || 1)) : S({ modes: { ...st.modes, [k]: [Math.max(1, +e.target.value || 1), st.modes[k][1]] } })} aria-label={v.l + ' lavoro'} />}
          <input className="inp" style={{ width: 90 }} type="number" min="1" value={st.modes[k][1]} onChange={e => S({ ...(k === 'custom' && { pausaMia: true }), modes: { ...st.modes, [k]: [st.modes[k][0], Math.max(1, +e.target.value || 1)] } })} aria-label={v.l + ' pausa'} /></div>)}
        <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={st.autoBreak} onChange={e => S({ autoBreak: e.target.checked })} />Avvia la pausa da sola</label>
        <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={st.autoNext} onChange={e => S({ autoNext: e.target.checked })} />Dopo la pausa riparti da solo</label>
        <p className="dim" style={{ margin: 0 }}>Le nuove durate valgono dalla prossima sessione.</p></div>
      <div className="card stack" style={{ gap: 12 }}><Tit ic={BookMarked} c="planner">Salvataggio</Tit>
        <p className="dim" style={{ margin: 0 }}>Con «Salva» scegli tra Obsidian, documento di testo e foglio di calcolo. Le opzioni qui sotto valgono per Obsidian.</p>
        <label className="f">Cartella del vault<input className="inp" value={st.dir} onChange={e => { S({ dir: e.target.value }); T.settings.dir = e.target.value; tPersist('_settings'); }} /></label>
        {site && <><label className="f">Nome del vault, per «Apri in Obsidian»<input className="inp" value={vaultNome()} placeholder="Vuoto = quello aperto" onChange={e => S({ vault: e.target.value })} /></label>
        <label className="f">Cartella dentro il vault<input className="inp" value={vaultDir()} onChange={e => S({ vdir: e.target.value })} /></label></>}
        <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={st.autoObs} onChange={e => S({ autoObs: e.target.checked })} />Aggiorna da sola "data - Focus" e il resoconto della settimana</label>
        <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={!!T.settings.auto} onChange={e => { T.settings.auto = e.target.checked; tPersist('_settings'); }} />Aggiorna da sola la nota del Tracker</label>
        <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => nav.obs('menu')}><BookMarked size={16} />Salva adesso</button></div>
    </div><div className="stack">
      <div className="card stack" style={{ gap: 12 }}><Tit ic={BellRing} c="idee">Suoni e avvisi</Tit>
        <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={st.chime} onChange={e => S({ chime: e.target.checked })} />Suono quando finisce una sessione o una pausa</label>
        <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={suonaAvvisi()} onChange={e => S({ avvSuono: e.target.checked })} />Suono delle notifiche</label>
        <p className="dim" style={{ margin: '-6px 0 0' }}>Blocchi del Planner, promemoria del Tracker e resoconti. Se lo spegni arrivano lo stesso, ma in silenzio.</p>
        {(st.chime || suonaAvvisi()) && <div className="stack" style={{ gap: 6 }}>
          <p className="dim" style={{ margin: 0 }}>Suoneria</p>
          <div className="seg" style={{ flexWrap: 'wrap' }}>{Object.entries(CHIMES).map(([k, l]) => <button key={k} className={st.chimeSound === k ? 'on' : ''} onClick={() => { S({ chimeSound: k }); playChime(k); }}>{l}</button>)}</div>
        </div>}
        <div className="row" style={{ gap: 8 }}><label className="row" style={{ gap: 8 }}><input type="checkbox" checked={st.win !== false} onChange={e => S({ win: e.target.checked })} />Suono di vittoria per traguardi e obiettivi</label><button className="btn sm" onClick={playWin}>Ascolta</button></div>
        <div className="f">Avvisi dei blocchi del Planner<AvvisiPlanner /></div>
        <button className="btn sm ghost" style={{ alignSelf: 'flex-start' }} onClick={async () => { const st = await chiediNotifiche(); chimeAvviso(); const su = suonaAvvisi(); notify(st === 'granted' ? (su ? 'Prova di notifica: se la vedi e senti il suono, funziona tutto.' : 'Prova di notifica: arriva in silenzio, come hai scelto.') : (su ? 'Il suono funziona, ma le notifiche del browser non sono attive' : 'Suono spento, e le notifiche del browser non sono attive'), true); }}>Prova una notifica</button>
        <p className="dim" style={{ margin: 0 }}>{({ granted: 'Notifiche del browser: attive.', default: 'Notifiche del browser: te le chiedo al primo avvio del timer.', denied: 'Notifiche del browser: bloccate. Sbloccale dalle impostazioni del sito, accanto all\'indirizzo.' } as Record<string, string>)[statoNotifiche()] || 'Qui il browser non permette le notifiche: su iPhone aggiungi prima l\'app alla schermata Home.'} L'app deve restare aperta, anche in secondo piano.</p></div>
      <div className="card stack" style={{ gap: 14 }}><Tit ic={NotebookPen} c="abitudini">Tracker</Tit>
        <p className="dim" style={{ margin: 0 }}>Scegli tu cosa segnare ogni giorno: caselle, voti, orari, domande e altro.</p>
        <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => { tracker.costruisci = !!T.settings.schema; nav.go('tracker'); }}><Wrench size={16} />Costruisci tracker</button>
        <div className="stack" style={{ gap: 8 }}>
          <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={!!oraTracker()} onChange={e => { S({ trackAlert: e.target.checked ? '21:00' : '' }); if (e.target.checked) chiediNotifiche(); }} />Ricordami ogni sera di compilare il Tracker</label>
          {!!oraTracker() && <>
            <label className="f">Ora del promemoria<input className="inp" type="time" style={{ maxWidth: 160 }} value={oraTracker()} onChange={e => e.target.value && S({ trackAlert: e.target.value })} /></label>
            <button className="btn sm" style={{ alignSelf: 'flex-start' }} disabled={calAtt} onClick={async () => {
              if (st.trackCal && !(await ask('Aggiungerlo di nuovo?', `L'hai già messo in Google Calendar alle ${st.trackCal}. Se continui, cancella tu quello vecchio dal calendario, altrimenti ti avvisa due volte.`, 'Aggiungi', false))) return;
              setCalAtt(true); try { const r = await trackerInCalendario(); toast(r === 'google' ? 'Ora premi Salva nella pagina di Google Calendar' : 'Aggiunto a Google Calendar ✓', true); } catch (e) { toast(calErr(e), true); } setCalAtt(false);
            }}><Smartphone size={14} />Avvisami anche sul telefono</button>
            <p className="dim" style={{ margin: 0 }}>{st.trackCal ? `In Google Calendar ogni sera alle ${st.trackCal}. ` : ''}Crea un evento ogni sera in Google Calendar: il telefono ti avvisa anche con FocusLab chiusa, se hai l'app Calendar con le notifiche attive. Il calendario avvisa anche se hai già compilato.</p></>}
        </div></div>
      <AccessoCard /><VerificaCard /><PinCard />
      <div className="card stack" style={{ gap: 12 }}><Tit ic={Database} c="progetti">Dati</Tit><p className="mut" style={{ margin: 0 }}>{sync.state}. {sync.sito ? 'I dati si sincronizzano col tuo account e restano anche su questo dispositivo.' : site ? 'I dati restano in questo browser, su questo dispositivo: per averli anche altrove entra col tuo account, oppure usa il backup.' : 'I dati si sincronizzano col tuo account Claude e restano anche su questo dispositivo.'}{' '}
        {st.lastBackup ? `Ultimo backup: ${dayLabel(st.lastBackup, { day: 'numeric', month: 'long' })}.` : 'Non hai ancora scaricato un backup: te lo ricordo ogni due settimane.'}</p>
        <div className="row"><button className="btn" onClick={exportAll}><Download size={16} />Scarica backup</button>
          <label className="btn" style={{ cursor: 'pointer' }}>Ripristina backup<input type="file" accept=".json" hidden onChange={e => importAll(e.target.files?.[0])} /></label>
          <button className="btn danger" onClick={async () => { if (await ask('Cancellare tutti i dati Focus?', 'Attività, progetti, sessioni, abitudini, obiettivi e note. Il Tracker non viene toccato. Non si può annullare.', 'Cancella tutto')) { replaceAll({ settings: { ...F.settings, onboarded: true } } as any); toast('Dati Focus cancellati'); } }}>Cancella dati Focus</button>
          <button className="btn danger" onClick={async () => { if (await ask('Cancellare tutto da questo dispositivo?', 'Focus, Tracker, impostazioni e PIN. ' + (sync.sito ? 'I dati nel tuo account restano online: rientrando li ritrovi. ' : 'Non esiste un\'altra copia, se non hai un backup. ') + 'Non si può annullare.', 'Cancella tutto')) cancellaQui(); }}>Cancella tutto da qui</button></div></div>
      {site && <div className="card stack" style={{ gap: 12 }}><Tit ic={BookMarked} c="note">Condizioni e privacy</Tit><Link />{st.cond && <p className="dim" style={{ margin: 0 }}>Accettate il {dayLabel(st.cond.d, { day: 'numeric', month: 'long', year: 'numeric' })}.</p>}</div>}
      <div className="card stack" style={{ gap: 12 }}><Tit ic={Mail} c="attivita">Supporto</Tit><p className="mut" style={{ margin: 0 }}>Per domande, problemi o richieste sui tuoi dati scrivi a <b style={{ overflowWrap: 'anywhere', userSelect: 'text' }}>{TITOLARE.email}</b>.</p>
        <div className="row wrap"><a className="btn" style={{ textDecoration: 'none' }} href={'mailto:' + TITOLARE.email + '?subject=FocusLab'}><Mail size={16} />Scrivi un'email</a><a className="btn" style={{ textDecoration: 'none' }} href={SITO.url} target="_blank" rel="noopener"><Globe size={16} />{SITO.nome}</a></div>
        <p className="dim" style={{ margin: 0 }}>FocusLab © 2026 {TITOLARE.nome}. Gratis da usare, tutti i diritti riservati. <a href={CODICE} target="_blank" rel="noopener">Leggi la licenza</a></p></div>
      <div className="card stack" style={{ gap: 12 }}><Tit ic={AppWindow} c="idee">Icona dell'app</Tit>
        <div className="row" style={{ flexWrap: 'nowrap', gap: 12, alignItems: 'flex-start' }}>
          {ico && <img src={ico} width={52} height={52} alt="Icona di FocusLab" style={{ borderRadius: 12, border: 'var(--bw) solid var(--line)', flex: 'none' }} />}
          <p className="mut grow" style={{ margin: 0 }}>{site
            ? 'Questa è l\'icona di FocusLab. Per averla sul desktop o sul telefono, installa il sito come app: su Chrome dal menu «⋮» → Installa FocusLab, su iPhone da Condividi → Aggiungi a Home.'
            : 'Questa è l\'icona di FocusLab. La vedi sull\'app solo se l\'hai installata dal desktop di Claude (menu «...» → Installa come app). Con un\'app creata da Chrome resta l\'icona standard dell\'artifact, che l\'app non può cambiare.'}</p></div></div>
    </div>
    </div></div>;
}

/* ---------- primo avvio ---------- */
function Onboarding({ onAccedi }: { onAccedi?: () => void }) {
  const [step, setStep] = useState(0), [name, setName] = useState(''), [goal, setGoal] = useState(2), [mode, setMode] = useState('pomodoro'), [proj, setProj] = useState(''), [hab, setHab] = useState(''), site = typeof (globalThis as any).claude === 'undefined';
  const finish = () => {
    upd('settings', s => ({ ...s, name: name.trim(), goalMin: Math.round(goal * 60), mode, onboarded: true, tut: false }));
    set('timer', { ...F.timer, mode, total: F.settings.modes[mode][0] * 60 }); nav.go('dash');
    if (proj.trim()) upd('projects', p => [...p, { id: uid(), name: proj.trim(), desc: '', color: COLORS[1], targetH: 20 }]);
    if (hab.trim()) upd('habits', h => [...h, ...hab.split(',').map(x => x.trim()).filter(Boolean).map(n => ({ id: uid(), name: n, days: [] }))]);
  };
  const steps = [
    <><h3>Benvenuto in FocusLab</h3><p className="mut">Scegli una cosa da fare, avvia il timer e guarda i tuoi progressi. Nel <b>Tracker</b> tieni il diario della giornata. Come ti chiami?</p><input className="inp" autoFocus value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && setStep(1)} placeholder="Il tuo nome" />{site && <div className="stack" style={{ gap: 12, marginTop: 16 }}><span className="dim">Senza account quello che scrivi resta su questo dispositivo.</span><Link /></div>}</>,
    <><h3>Il tuo ritmo</h3><p className="mut">Quante ore di concentrazione vuoi fare al giorno? Puoi cambiarlo quando vuoi.</p>
      <div className="row"><input type="range" min="0.5" max="8" step="0.5" value={goal} onChange={e => setGoal(+e.target.value)} className="grow" /><span className="mid" style={{ width: 90 }}>{fmtMin(goal * 60)}</span></div>
      <p className="mut" style={{ marginTop: 18 }}>Quanto dura una sessione?</p><div className="seg">{['pomodoro', 'deep', 'sprint', 'long'].map(k => <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}>{MODES[k].l} · {F.settings.modes[k][0]} min</button>)}</div></>,
    <><h3>Da dove parti?</h3><p className="mut">Un progetto su cui lavori e qualche abitudine, separate da virgola. Puoi anche lasciare vuoto e premere «Inizia».</p>
      <div className="stack" style={{ gap: 10 }}><input className="inp" value={proj} onChange={e => setProj(e.target.value)} placeholder="Progetto, es. Il mio sito" /><input className="inp" value={hab} onChange={e => setHab(e.target.value)} placeholder="Abitudini, es. Leggere, Allenamento" /></div></>,
  ];
  return <div className="ov"><div className="modal" role="dialog" aria-label="Configurazione iniziale">{steps[step]}
    <div className="acts"><span className="dim" style={{ marginRight: 'auto', alignSelf: 'center' }}>{step + 1} di 3</span>{step === 0 && onAccedi && <button className="btn ghost" onClick={onAccedi}>Ho già un account</button>}{step > 0 && <button className="btn ghost" onClick={() => setStep(step - 1)}>Indietro</button>}
      {step < 2 ? <button className="btn w" onClick={() => setStep(step + 1)}>Avanti</button> : <button className="btn w" onClick={finish}>Inizia</button>}</div></div></div>;
}

/* ---------- voto a fine sessione ---------- */
function Rate({ ses, onClose }: { ses: Session; onClose: () => void }) {
  const L = ['', 'Molto distratto', 'Distratto', 'Normale', 'Concentrato', 'Totalmente concentrato'];
  return <Modal title="Com'è andata la concentrazione?" sub={`${fmtMin(ses.sec / 60)}${ses.name ? ' su ' + ses.name : ''}. Il voto entra nel punteggio focus.`} onClose={onClose}>
    <div className="row" style={{ justifyContent: 'center', gap: 8, margin: '10px 0' }}>{[1, 2, 3, 4, 5].map(r => <button key={r} className="cb" data-tip={L[r]} aria-label={`${r} - ${L[r]}`} onClick={() => { rateSession(ses.id, r); onClose(); }}><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 12, lineHeight: 1.1 }}><Star size={17} fill={r >= 4 ? 'currentColor' : 'none'} />{r}</span></button>)}</div>
    <div className="acts"><button className="btn ghost" onClick={onClose}>Salta</button></div></Modal>;
}

/* ---------- scorciatoie da tastiera ---------- */
const KEYS: [string, string][] = [['Spazio', 'Avvia o metti in pausa il timer'], ['N', 'Nuova nota (e vai alle Note)'], ['/', 'Cerca in tutta l\'app'], ['F', 'Senza distrazioni: schermo intero, senza avvisi'],
  ['S', 'Solo timer: riempie la finestra (S o Esc per uscire)'], ['T', 'Apri o chiudi la finestrella del timer'],
  ['D', 'Dashboard'], ['P', 'Planner'], ['A', 'Attività'], ['?', 'Questo elenco']];
function KeysModal({ onClose }: { onClose: () => void }) {
  return <Modal title="Scorciatoie da tastiera" sub="Funzionano quando non stai scrivendo in un campo di testo." onClose={onClose}>
    <div className="stack" style={{ gap: 2, marginTop: 8 }}>{KEYS.map(([k, d]) => <div key={k} className="row" style={{ padding: '7px 0', borderTop: '1.5px solid var(--glass2)', flexWrap: 'nowrap' }}>
      <span className="tag" style={{ minWidth: 64, justifyContent: 'center' }}>{k}</span><span className="grow">{d}</span></div>)}</div>
  </Modal>;
}

/* ---------- timer lasciato avviato con l'app chiusa ---------- */
function Recover({ onClose }: { onClose: () => void }) {
  const st = stale!;
  return <Modal title="Avevi lasciato un timer avviato" sub={`L'app si è chiusa mentre una sessione era in corso${st.name ? ' su "' + st.name + '"' : ''}. Non ho salvato niente, scegli tu cosa fare.`} onClose={onClose}>
    <p className="mut" style={{ margin: '10px 0 0' }}>Il tempo contato fino alla fine della sessione è <b>{fmtMin(st.sec / 60)}</b>. Se stavi davvero lavorando tienilo. Se no scartalo, così le statistiche restano giuste.</p>
    <div className="acts"><button className="btn ghost" onClick={() => { tReset(); onClose(); toast('Scartata'); }}>Scarta</button>
      <button className="btn w" onClick={() => { tFinish(false); onClose(); toast('Sessione salvata'); }}>Salva {fmtMin(st.sec / 60)}</button></div>
  </Modal>;
}

/* ---------- barra di lato: tutte le sezioni, un clic ciascuna ---------- */
function Lato({ ora, go, children }: { ora: string; go: (p: string) => void; children?: React.ReactNode }) {
  const [altro, setAltro] = useState(false);
  const vai = (k: string) => { go(k); setAltro(false); }, { m, preso, prendi } = useTrascina(), prime = m.flatMap(g => g.v).filter(x => x.tel && !x.off).map(x => x.k);
  return <><nav className={'lato' + (altro ? ' aperto' : '')} aria-label="Sezioni">{m.map((g, i) => ({ g, i, v: g.v.filter(x => !x.off) })).filter(x => x.v.length || preso).map(({ g, i, v }) => <div key={i} className="lg">{g.t.trim() && <small>{g.t}</small>}{v.map(x => { const k = x.k, l = nomeV(x), Ic = SEZIONI[k][1]; return (
    <button key={k} data-v={k} onPointerDown={prendi(k)} className={'lv' + (preso === k ? ' preso' : '') + (ora === k ? ' on' : '') + (x.tel ? ' prima' : '')} style={tinta(k)} aria-current={ora === k ? 'page' : undefined} aria-label={l} data-che={CHE[k]} onClick={() => vai(k)}><Ic size={19} /><span>{l}</span></button>); })}</div>)}
    <div className="lg fine" onClick={() => setAltro(false)}>{children}</div></nav>
    <button className={'lv altro' + (altro || !prime.includes(ora) ? ' on' : '')} style={tinta(prime.includes(ora) ? 'dash' : ora)} aria-expanded={altro} onClick={() => setAltro(!altro)}>{altro ? <X size={19} /> : <MenuI size={19} />}<span>{altro ? 'Chiudi' : 'Altro'}</span></button>
    {altro && <div className="velo" onClick={() => setAltro(false)} />}</>;
}
/** «Nuovo», in alto: da qualunque pagina scrivi un'attività, una nota o un'idea */
function Nuovo({ go }: { go: (p: string) => void }) {
  const [ap, setAp] = useState(false), [att, setAtt] = useState(false), ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!ap) return; const c = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setAp(false); }, k = (e: KeyboardEvent) => e.key === 'Escape' && setAp(false);
    addEventListener('mousedown', c); addEventListener('keydown', k); return () => { removeEventListener('mousedown', c); removeEventListener('keydown', k); }; }, [ap]);
  const V: [string, string, any, () => void][] = [['tasks', 'Attività', ListChecks, () => setAtt(true)], ['notes', 'Nota', StickyNote, nuovaNota(go)], ['ideas', 'Idea', Lightbulb, () => go('ideas')]];
  return <div ref={ref} style={{ position: 'relative' }}><button className="btn w sm" aria-label="Nuovo" aria-expanded={ap} onClick={() => setAp(!ap)}><Plus size={16} /><span className="nuovo">Nuovo</span></button>
    {ap && <div className="menu" role="menu">{V.map(([k, l, Ic, f]) => <button key={k} role="menuitem" className="mi" style={tinta(k)} onClick={() => { setAp(false); f(); }}><span className="mic"><Ic size={18} /></span><b>{l}</b></button>)}</div>}
    {att && <TaskEditor defaults={{ today: today() }} onClose={() => setAtt(false)} />}</div>;
}
const nuovaNota = (go: (p: string) => void) => () => { upd('notes', ns => [{ id: uid(), text: '', updated: Date.now() }, ...ns]); go('notes'); toast('Nota nuova: scrivi pure'); };

/* ---------- applicazione ---------- */
export default function App() {
  const s = useStore();
  const [mode, setModeS] = useState(ls('fl-mode', 'focus')), [page, setPage] = useState((p => p === 'timer' ? 'dash' : p)(ls('fl-page', 'dash')));
  const [shield, setShield] = useState(false), [solo, setSolo] = useState(false), [obs, setObs] = useState<string | null>(null), [rate, setRate] = useState<Session | null>(null), [snd, setSnd] = useState(false), [inst, setInst] = useState<string | null>(null);
  const sndRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!snd) return; const c = (e: MouseEvent) => { if (!sndRef.current?.contains(e.target as Node)) setSnd(false); }, k = (e: KeyboardEvent) => e.key === 'Escape' && setSnd(false);
    addEventListener('mousedown', c); addEventListener('keydown', k); return () => { removeEventListener('mousedown', c); removeEventListener('keydown', k); }; }, [snd]);
  const [find, setFind] = useState(false), [keys, setKeys] = useState(false);
  const [recover, setRecover] = useState(false), [acc, setAcc] = useState(!!(recupero.gett || recupero.err)), [pers, setPers] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);
  // il menu di lato: aperto finché non lo chiudi tu; la scelta resta su questo dispositivo
  const [chiuso, setChiuso] = useState(ls('fl-menu', 'aperto') === 'chiuso'), apriMenu = () => { setChiuso(!chiuso); try { localStorage.setItem('fl-menu', chiuso ? 'aperto' : 'chiuso'); } catch (e) { } };
  const [icon] = useState(() => { try { return drawIcon(); } catch (e) { return ''; } });
  // la stessa icona anche nella scheda del browser e nella finestra dell'app
  useEffect(() => {
    if (!icon) return;
    ['icon', 'shortcut icon', 'apple-touch-icon'].forEach(rel => {
      let l = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
      if (!l) { l = document.createElement('link'); l.rel = rel; document.head.appendChild(l); }
      l.type = 'image/png'; l.href = icon;
    });
  }, [icon]);
  // fuori dall'artifact (sito tuo): manifest + service worker, così si installa come app e funziona senza rete
  useEffect(() => {
    if (typeof (globalThis as any).claude !== 'undefined') return;
    if (!document.querySelector('link[rel="manifest"]')) {
      const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.appendChild(l);
    }
    if (!document.querySelector('meta[name="theme-color"]')) {
      const m = document.createElement('meta'); m.name = 'theme-color'; m.content = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim(); document.head.appendChild(m);
    }
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker?.register('sw.js').catch(() => { });
    }
  }, []);
  const setMode = (m: string) => { setModeS(m); try { localStorage.setItem('fl-mode', m); } catch (e) { } };
  const go = (p: string) => { if (p === 'shield') { setSolo(false); setShield(true); return; } if (p === 'solo') { setSolo(true); return; } if (p === 'tracker' || p === 'analytics') { setMode(p); return; } setMode('focus'); setPage(p); try { localStorage.setItem('fl-page', p); } catch (e) { } document.querySelector('.content')?.scrollTo({ top: 0 }); };
  // Il tasto Indietro del telefono torna alla pagina prima invece di chiudere l'app
  const ora = useRef<[string, string]>([mode, page]), pila = useRef<[string, string][]>([]), torno = useRef(false), base = useRef(history.state?.passo || 0);
  useEffect(() => {
    const [m, p] = ora.current; if (m === mode && p === page) return; ora.current = [mode, page];
    if (torno.current) { torno.current = false; return; }
    pila.current.push([m, p]); try { history.pushState({ passo: base.current + pila.current.length }, ''); } catch (e) { pila.current.pop(); }
  }, [mode, page]);
  useEffect(() => {
    const f = (e: PopStateEvent) => {
      const l = pila.current, n = (e.state?.passo || 0) - base.current; if (n >= l.length) return;
      const v = l[Math.max(0, n)] || ['focus', 'dash']; l.length = Math.max(0, n); if (v[0] === ora.current[0] && v[1] === ora.current[1]) return;
      torno.current = true; setMode(v[0]); setPage(v[1]); try { localStorage.setItem('fl-page', v[1]); } catch (e) { }
    };
    addEventListener('popstate', f); return () => removeEventListener('popstate', f);
  }, []);
  nav.go = go; nav.obs = setObs; nav.pers = setPers; nav.acc = () => setAcc(true);
  useEffect(() => {
    // finché i dati non sono arrivati dal cloud non annuncio niente: quello già completato si segna in silenzio
    // e non scrivo niente di mio: su un dispositivo nuovo quelle scritture coprirebbero le impostazioni vere
    startSync().catch(() => { }).finally(() => {
      controllaPremi(true);
      if (!F.settings.dir) upd('settings', s => ({ ...s, dir: DIR_NUOVI }));
      if (!T.settings.dir) { T.settings.dir = DIR_NUOVI; tPersist('_settings'); }
      if (F.settings.onboarded && !F.settings.lastBackup && !F.settings.backupFrom) upd('settings', s => ({ ...s, backupFrom: today() })); // inizio del conteggio per il promemoria del backup
      if (stale) stale.work && stale.sec >= 60 ? setRecover(true) : stale.work ? tReset() : tFinish(false); // pausa o pochi secondi: niente da chiedere
      setPronto(true);
    }); initDesktop().then(() => { if (!desk.api?.fs) desk.api?.install?.state?.().then(setInst).catch(() => { }); });
    events.toast = (m: string) => toast(m); events.onEnd = (ses, w) => { if (ses && w) setRate(ses); };
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSolo(false);
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement;
      if (el?.closest?.('input,textarea,select,[contenteditable]')) return;
      if (e.code === 'Space') { if (el?.closest?.('button')) return; e.preventDefault(); F.timer.startedAt ? tPause() : tStart(); return; }
      if (e.key === '?' || (e.shiftKey && (e.key === '/' || e.code === 'Slash'))) return setKeys(true);
      if (e.key === '/' || e.code === 'Slash') { e.preventDefault(); return setFind(true); }
      if (e.shiftKey) return;
      const c = e.key.toLowerCase();
      if (c === 'n') return nuovaNota(go)();
      if (c === 'f') { setSolo(false); return setShield(true); }
      if (c === 's') return setSolo(x => !x);
      if (c === 't') return void apriMini();
      const p = ({ d: 'dash', p: 'planner', a: 'tasks' } as Record<string, string>)[c];
      if (p) go(p);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  /* `s` cambia identità solo quando i dati cambiano: senza la dipendenza il debounce
     verrebbe riazzerato ad ogni tick del timer e il salvataggio automatico non partirebbe mai. */
  useEffect(() => { if (s.settings.onboarded) navigator.storage?.persist?.().catch(() => { }); }, [s.settings.onboarded]);
  useEffect(() => { autoSave(); if (pronto) controllaPremi(); }, [s, pronto]);
  const [avv, setAvv] = useState(false);
  /* la freccetta per Suite Lab: le prime tre volte si apre da sola, così si capisce a cosa serve */
  const [versoSuite, setVersoSuite] = useState(false);
  useEffect(() => { let n = 3; try { n = +(localStorage.getItem('lab.freccia.v1') || 0); if (n < 3) localStorage.setItem('lab.freccia.v1', String(n + 1)); } catch { } if (n > 2) return; const a = setTimeout(() => setVersoSuite(true), 700), b = setTimeout(() => setVersoSuite(false), 3300); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
  useEffect(() => { const f = (e: PageTransitionEvent) => { if (e.persisted) setVersoSuite(false); }; addEventListener('pageshow', f); return () => removeEventListener('pageshow', f); }, []);
  const [, tick] = useState(0); useEffect(() => { const i = setInterval(() => F.timer.startedAt && tick(x => x + 1), 1000); return () => clearInterval(i); }, []);
  useEffect(() => { document.title = s.timer.startedAt ? `${fmtClock(s.timer.total ? remaining() : elapsed())} · FocusLab` : 'FocusLab'; });
  const salvaTrk = useCallback((d: string) => setObs('tracker:' + d), []); // sempre la stessa funzione: così il Tracker non si ridisegna a ogni secondo del timer
  const Page = (PAGES.find(p => p[0] === page) || PAGES[0])[2];
  const suite = (dove: string) => <a className={'suite' + dove + (versoSuite ? ' apre' : '')} href="https://skilllllab.github.io/lab/" aria-label="Torna a Suite Lab" onClick={e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.currentTarget.firstElementChild!.clientWidth > 100) return; e.preventDefault(); const a = e.currentTarget.href; setVersoSuite(true); setTimeout(() => { location.href = a; }, 480); }}><span aria-hidden="true"><ChevronLeft size={19} strokeWidth={3} />Suite Lab</span></a>;
  const running = !!s.timer.startedAt, anySound = Object.keys(SOUNDS).some(isPlaying);
  return <div className={'app' + (mode === 'tracker' ? ' trk' : '') + (chiuso ? ' stretto' : '')} style={tinta(mode === 'focus' ? page : mode)}>
    <aside className="rail">
      <button className="logo" data-tip={chiuso ? 'Apri il menu' : 'Chiudi il menu'} aria-label={chiuso ? 'Apri il menu' : 'Chiudi il menu'} aria-expanded={!chiuso} onClick={apriMenu}>{icon ? <img src={icon} alt="FocusLab" width={28} height={28} style={{ borderRadius: 9, display: 'block' }} /> : <Sparkles size={22} />}<span className="apch">{chiuso ? <PanelLeftOpen size={21} /> : <PanelLeftClose size={21} />}</span></button>
      <Lato ora={mode === 'focus' ? page : mode} go={go}>
        <button className="lv" style={tinta('planner')} aria-label="Salva" data-che={CHE.salva} onClick={() => setObs(mode === 'tracker' ? 'tracker:' + tracker.cur : 'menu')}><Save size={19} /><span>Salva</span></button>
        <button className={'lv' + (mode === 'focus' && page === 'settings' ? ' on' : '')} style={tinta('settings')} aria-label="Impostazioni" data-che={CHE.settings} onClick={() => go('settings')}><Gear size={19} /><span>Impostazioni</span></button>
        <button className="lv" style={tinta('ideas')} aria-label="Personalizza" data-che={CHE.pers} onClick={() => setPers('menu')}><SlidersHorizontal size={19} /><span>Personalizza</span></button>
        {inst === 'available' && <button className="lv" aria-label="Installa" onClick={() => desk.api.install.request().then(setInst)}><Download size={19} /><span>Installa l'app</span></button>}
      </Lato>
    </aside>
    <div className="main">
      <header className="top">
        {suite('')}
        <div className="hello">{greet()}{s.settings.name ? ', ' + s.settings.name : ''}</div>
        <div className={'tr' + (running && (mode !== 'focus' || Page !== Dashboard) ? ' corre' : '')}>
          <Nuovo go={go} />
          <button className="sync" data-tip={sync.state + '. Tocca per l\'accesso'} aria-label={'Accesso. ' + sync.state} onClick={() => setAcc(true)}><Cloud size={17} /><i className={sync.state.startsWith('Sincronizzato') ? 'ok' : ''} /></button>
          <Campanella aperta={avv} onAperta={setAvv} />
          <button className="chipbtn" aria-label="Cerca" data-tip="Cerca ovunque (/)" onClick={() => setFind(true)}><Search size={16} /></button>
          <TemaTasto /><ColoriTasto />
          <button className="chipbtn" aria-label="Scorciatoie da tastiera" data-tip="Scorciatoie da tastiera (?)" onClick={() => setKeys(true)}><Keyboard size={16} /></button>
          {running && (mode !== 'focus' || Page !== Dashboard) && <button className="chipbtn tempo" aria-label="Torna al timer" onClick={() => go('dash')} data-tip="Torna al timer">{fmtClock(s.timer.total ? remaining() : elapsed())}</button>}
          <div ref={sndRef} style={{ position: 'relative' }}><button className="chipbtn" aria-label="Suoni ambientali" data-tip="Suoni per concentrarti" style={anySound ? { background: 'var(--ink)', color: 'var(--dark)' } : undefined} onClick={() => setSnd(!snd)}><Volume2 size={16} /></button>
            {snd && <div className="card pop"><SoundsPanel /></div>}</div>
          <Profilo />
        </div>
      </header>
      {pronto && s.settings.onboarded && !shield && !solo && <Avvisi zitto={avv} />}
      <main className="content">{suite(' tel')}
        {(memoria.piena || memoria.rotta) && <div className="card row" role="alert" style={{ marginBottom: 16, borderColor: 'var(--red)' }}><p className="grow" style={{ margin: 0 }}>{memoria.piena ? 'Il browser non riesce più a salvare: la memoria è piena o bloccata. Scarica subito un backup, prima di chiudere.' : 'I dati salvati qui erano rovinati e non si aprivano. Ne ho tenuta una copia: ripristina il tuo ultimo backup, o entra nel tuo account.'}</p><button className="btn w" onClick={() => memoria.piena ? exportBackup() : go('settings')}>{memoria.piena ? 'Scarica backup' : 'Apri Impostazioni'}</button></div>}
        {mode === 'focus' ? <Page key={page} /> : mode === 'tracker' ? <TrackerPage onSave={salvaTrk} /> : <AnalyticsPage />}
      </main>
    </div>
    {shield ? <ShieldView onExit={() => setShield(false)} /> : solo && <SoloTimer onExit={() => setSolo(false)} />}
    <MiniHost />
    {obs && <ObsModal kind={obs} onClose={() => setObs(null)} />}
    {rate && <Rate ses={rate} onClose={() => setRate(null)} />}
    {pers && <Personalizza da={pers} tinta={tinta} onClose={() => setPers(null)} />}
    {find && <SearchModal onClose={() => setFind(false)} />}
    {keys && <KeysModal onClose={() => setKeys(false)} />}
    {recover && stale && <Recover onClose={() => setRecover(false)} />}
    {pronto && !s.settings.onboarded && !acc && <Onboarding onAccedi={typeof (globalThis as any).claude === 'undefined' && !conto() ? () => setAcc(true) : undefined} />}
    {pronto && s.settings.onboarded && !daAccettare() && s.settings.tut === false && <div className="ov"><div className="modal" role="dialog" aria-label="Tutorial"><Tutorial breve onFine={() => { upd('settings', x => ({ ...x, tut: true })); toast('Pronto. Scrivi la prima cosa da fare e premi «Inizia».'); }} /></div></div>}
    {pronto && !acc && daAccettare() && <Accetta />}
    {acc && <AccessoModal onClose={() => setAcc(false)} />}
    <Overlays />
  </div>;
}
