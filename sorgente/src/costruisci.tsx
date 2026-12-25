import React, { useState } from 'react';
import { Moon, Brain, Heart, Clock, HeartPulse, PenLine, Pill, Dumbbell, Utensils, Briefcase, BookOpen, Users, Sparkles, Smile, Leaf, Plus, Trash2, ChevronUp, ChevronDown, Wrench, X, Copy, HelpCircle, Check, Eye } from 'lucide-react';
import { T, schema, tPersist, today, uid, Campo, Sez, Tipo, useStore } from './lib';
import { ask, toast, H1, Modal } from './ui';
import { Voce, pronte, archivio, piena } from './tracker';

export const ICO: Record<string, any> = { sonno: Moon, mente: Brain, cuore: Heart, orologio: Clock, salute: HeartPulse, pillola: Pill, penna: PenLine, sport: Dumbbell, cibo: Utensils, lavoro: Briefcase, libro: BookOpen, persone: Users, umore: Smile, natura: Leaf, stella: Sparkles };
const COL = ['focus', 'planner', 'idee', 'progetti', 'obiettivi', 'traguardi', 'abitudini', 'analisi', 'note'];
const GG = ['D', 'L', 'M', 'M', 'G', 'V', 'S'], GN = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
/** i modi di inserire un dato, con parole semplici */
const TIPI: [Tipo, string, string][] = [
  ['chk', 'Casella da spuntare', 'Fatto o non fatto'], ['scale', 'Voto', 'Da 1 a 10, o come vuoi tu'], ['stelle', 'Stelle', 'Da 1 a 5'], ['facce', 'Faccine', 'Cinque espressioni'], ['perc', 'Percentuale', 'Una barra da 0 a 100'],
  ['num', 'Numero', 'Ore, litri, volte, passi…'], ['time', 'Orario', 'Un\'ora precisa'], ['arco', 'Dalle – alle', 'Calcola le ore da solo'], ['one', 'Una scelta', 'Un\'opzione tra le tue'], ['tags', 'Più scelte', 'Più opzioni insieme'],
  ['yn', 'Sì o no', 'Con un dettaglio, se vuoi'], ['text', 'Testo breve', 'Una riga'], ['long', 'Domanda aperta', 'Rispondi con quanto testo vuoi'], ['dom', 'Domanda del giorno', 'Ogni giorno una diversa'], ['deep', 'Domanda di approfondimento', 'Più profonda, a rotazione'], ['med', 'Farmaco', 'Dose, ora e spunta'], ['info', 'Promemoria', 'Un testo fisso da rileggere'],
];
const nomeT = (t: Tipo) => TIPI.find(x => x[0] === t)?.[1] || t;
const nk = () => 'v_' + uid(), v = (ty: Tipo, l: string, x: Partial<Campo> = {}): Campo => ({ k: nk(), ty, l, ...x }), opz = (...l: string[]) => l.map(x => [x, x] as [string, string]);
const parti = (ty: Tipo): Partial<Campo> => ty === 'scale' ? { mn: 1, mx: 10 } : ty === 'num' ? { st: 1 } : ty === 'one' || ty === 'tags' ? { o: opz('Opzione 1', 'Opzione 2') } : ty === 'info' ? { h: 'Scrivi qui il testo.' } : {};
const sez = (t: string, ic: string, c: string, f: Campo[], x: Partial<Sez> = {}): Sez => ({ id: 'z' + uid(), t, ic, c, f, ...x });

/* ---------- da dove si parte ---------- */
/** il tracker predefinito: completo ma generico, senza niente di personale. Le chiavi sono fisse: se lo rimetti dopo averlo cambiato ritrovi quello che avevi scritto */
const p = (k: string, ty: Tipo, l: string, x: Partial<Campo> = {}): Campo => ({ k: 'v_pre_' + k, ty, l, ...x });
const predefinito = (): Sez[] => [
  sez('Sonno', 'sonno', 'planner', [p('dormito', 'arco', 'Ho dormito', { h: 'Metti i due orari: le ore le calcola da solo.' }), p('qualita', 'stelle', 'Come ho dormito'), p('risvegli', 'num', 'Risvegli nella notte', { st: 1, mx: 20, bad: true }), p('schermo', 'time', 'Ho spento il telefono alle')]),
  sez('Come sto', 'umore', 'abitudini', [p('umore', 'facce', 'Umore'), p('energia', 'scale', 'Energia', { mn: 1, mx: 10, h: '1 = a terra, 10 = carico.' }), p('stress', 'scale', 'Stress', { mn: 1, mx: 10, bad: true }), p('sento', 'tags', 'Oggi mi sono sentito', { o: opz('Calmo', 'Contento', 'Motivato', 'Ansioso', 'Annoiato', 'Triste', 'Arrabbiato') })]),
  sez('Corpo', 'salute', 'obiettivi', [p('acqua', 'num', 'Bicchieri d\'acqua', { st: 1, mx: 20 }), p('moto', 'chk', 'Mi sono mosso almeno 30 minuti'), p('mangiato', 'one', 'Come ho mangiato', { o: opz('Poco', 'Giusto', 'Troppo') }), p('caffe', 'num', 'Caffè', { st: 1, mx: 20, bad: true }), p('dolori', 'yn', 'Dolori o fastidi', { ph: 'dove?', bad: true }), p('forza', 'scale', 'Quanto è forte', { mn: 1, mx: 10, bad: true, se: 'v_pre_dolori', h: 'Compare solo se hai risposto «Sì» sui dolori.' }), p('peso', 'num', 'Peso', { st: .1, mx: 400, u: 'kg', gg: [1], h: 'Te lo chiede solo il lunedì.' })]),
  sez('La giornata', 'orologio', 'progetti', [p('concluso', 'perc', 'Quanto ho concluso di quello che volevo'), p('lavoro', 'num', 'Studio o lavoro', { st: .5, mx: 24, u: 'ore' }), p('telefono', 'num', 'Tempo al telefono', { st: .5, mx: 24, u: 'ore', bad: true }), p('chi', 'tags', 'Con chi sono stato', { o: opz('Da solo', 'Famiglia', 'Amici', 'Colleghi') })]),
  sez('La sera', 'penna', 'note', [p('nota', 'info', 'Promemoria', { h: 'Scrivi solo dove hai qualcosa da dire: anche una riga basta.' }), p('bello', 'text', 'La cosa migliore di oggi'), p('racconto', 'long', 'Com\'è andata', { h: 'Racconta la giornata in poche righe.' }), p('domanda', 'dom', 'Domanda del giorno'), p('fondo', 'deep', 'Domanda di approfondimento')], { wide: true }),
];
/** una giornata finta, per far vedere come si compila: non si salva mai */
const FINTA = { v_pre_dormito_da: '23:30', v_pre_dormito_a: '07:15', v_pre_qualita: 4, v_pre_umore: 4, v_pre_energia: 7, v_pre_stress: 3, v_pre_risvegli: 1, v_pre_schermo: '23:00', v_pre_sento: ['Calmo', 'Motivato'], v_pre_acqua: 6, v_pre_moto: true, v_pre_mangiato: 'Giusto', v_pre_caffe: 2, v_pre_dolori: 'si', v_pre_dolori_qta: 'schiena', v_pre_forza: 3, v_pre_peso: 70, v_pre_concluso: 70, v_pre_lavoro: 5, v_pre_telefono: 2.5, v_pre_chi: ['Famiglia'], v_pre_bello: 'Una passeggiata dopo pranzo', v_pre_racconto: 'Mattina lenta, poi ho finito quello che avevo rimandato.' };
const MODELLI: { k: string; t: string; d: string; f: () => Sez[] }[] = [
  { k: 'esempi', t: 'Piccolo esempio', d: 'Quattro voci, una diversa dall\'altra.', f: () => [
    sez('La mattina', 'sonno', 'planner', [v('arco', 'Ho dormito'), v('chk', 'Ho fatto colazione')]),
    sez('La sera', 'umore', 'abitudini', [v('facce', 'Umore'), v('text', 'La cosa migliore di oggi')])] },
  { k: 'bene', t: 'Benessere', d: 'Tre voci: sonno, energia e acqua.', f: () => [sez('Benessere', 'salute', 'obiettivi', [v('stelle', 'Come ho dormito'), v('scale', 'Energia', { mn: 1, mx: 10 }), v('num', 'Bicchieri d\'acqua', { st: 1, mx: 20 })])] },
  { k: 'studio', t: 'Studio e lavoro', d: 'Tre voci: concentrazione, distrazioni e cosa hai concluso.', f: () => [sez('Studio e lavoro', 'libro', 'progetti', [v('scale', 'Concentrazione', { mn: 1, mx: 10 }), v('tags', 'Cosa mi ha distratto', { o: opz('Telefono', 'Rumore', 'Stanchezza'), bad: true }), v('perc', 'Quanto ho concluso')])] },
  { k: 'vuoto', t: 'Da zero', d: 'Pagina bianca: aggiungi solo quello che vuoi.', f: () => [sez('La mia prima sezione', 'stella', 'focus', [])] },
];
/** altre voci pronte, oltre a quelle del Tracker di prima */
const ALTRE: [string, Campo[]][] = [
  ['Sonno', [v('arco', 'Ho dormito'), v('time', 'Sveglia'), v('scale', 'Come ho dormito', { mn: 1, mx: 10 }), v('num', 'Risvegli nella notte', { st: 1, mx: 20, bad: true }), v('num', 'Pisolino', { st: 10, mx: 300, u: 'minuti' })]],
  ['Come sto', [v('scale', 'Il mio umore', { mn: 1, mx: 10 }), v('scale', 'La mia energia', { mn: 1, mx: 10 }), v('scale', 'Voglia di fare', { mn: 1, mx: 10 }), v('scale', 'Agitazione', { mn: 1, mx: 10, bad: true })]],
  ['Pasti', [v('num', 'Bicchieri d\'acqua', { st: 1, mx: 20 }), v('text', 'A colazione'), v('text', 'A pranzo'), v('text', 'A cena')]],
  ['Corpo', [v('num', 'Passi', { st: 500, mx: 100000 }), v('num', 'Peso', { st: .1, mx: 400, u: 'kg' }), v('chk', 'Stretching'), v('num', 'Caffè', { st: 1, mx: 20, bad: true }), v('yn', 'Mal di testa', { ph: 'quando?', bad: true }), v('text', 'Pressione', { ph: 'es. 120/80' })]],
  ['Mente e persone', [v('scale', 'Stress', { mn: 1, mx: 10, bad: true }), v('num', 'Minuti di meditazione', { st: 5, mx: 300, u: 'minuti' }), v('num', 'Tempo al telefono', { st: .5, mx: 24, u: 'ore', bad: true }), v('tags', 'Con chi sono stato', { o: opz('Da solo', 'Famiglia', 'Amici', 'Colleghi') }), v('one', 'Dove sono stato', { o: opz('Casa', 'Fuori', 'Lavoro', 'Viaggio') })]],
  ['Giornata', [v('text', 'Tre cose belle'), v('text', 'La vittoria di oggi'), v('num', 'Soldi spesi', { st: 5, u: '€' }), v('num', 'Pagine lette', { st: 5, mx: 2000 }), v('stelle', 'Voto alla giornata'), v('chk', 'Ho rifatto il letto'), v('chk', 'Casa in ordine')]],
];
/** ha usato il Tracker di prima dell'editor? Solo a lui si propongono quelle voci: a un nuovo utente non direbbero niente, e i farmaci sono personali */
const usavaPrima = () => { const dal = schema()?.dal || '9999'; return Object.entries(T.days).some(([g, d]) => g < dal && Object.keys(d).some(k => !/^(_|v_)/.test(k))); };
const copia = <X,>(x: X): X => JSON.parse(JSON.stringify(x));
const haDati = (c: Campo) => Object.values(T.days).some(d => piena(d, c));

function salva(l: Sez[]) {
  const ora = schema(), prima = [...(ora?.sez.flatMap(s => s.f) || []), ...(ora?.arch || [])], nomi = new Map(prima.map(c => [c.k, c]));
  // una voce che cambia modo di inserire riparte con una chiave nuova: quello scritto prima resta com'è
  const mappa = new Map<string, string>(), dati = copia(l); dati.forEach(s => s.f.forEach(c => { const p = nomi.get(c.k); if (p && p.ty !== c.ty && !(p.ty === 'dom' && c.ty === 'long') && haDati(p)) { const k = nk(); mappa.set(c.k, k); c.k = k; } }));
  dati.forEach(s => s.f.forEach(c => { if (c.se && mappa.has(c.se)) c.se = mappa.get(c.se); }));
  const vive = new Set(dati.flatMap(s => s.f.map(c => c.k))), arch = prima.filter((c, i) => !vive.has(c.k) && prima.findIndex(x => x.k === c.k) === i && haDati(c));
  T.settings.schema = { _u: Date.now(), dal: ora?.dal || today(), sez: dati, arch }; tPersist('_settings');
}

const Anteprima = ({ l, es }: { l: Sez[]; es?: Record<string, any> }) => <div className="ante">{l.map(s => { const Ic = ICO[s.ic] || PenLine; return <section key={s.id} className="card cat" style={{ '--c': `var(--s-${s.c})` } as any}><div className="ch"><Ic size={18} /><h2>{s.t || 'Senza nome'}</h2></div>{s.note && <p className="dim">{s.note}</p>}{s.f.map(c => <Voce key={c.k} c={c} g={null} es={es} />)}</section>; })}</div>;

/* ---------- la prima volta ---------- */
export function Inizio({ onFatto }: { onFatto: (costruisci: boolean) => void }) {
  const [guida, setGuida] = useState(false), vecchi = usavaPrima();
  const usa = (l: Sez[], apri: boolean, m = 'Fatto: è tutto come prima, e ora puoi modificarlo') => { salva(l); toast(apri ? 'Ecco la base: modificala come vuoi' : m); onFatto(apri); };
  const [pre] = useState(predefinito);
  return <div className="page"><H1 ic={Wrench}>Il tuo Tracker</H1><p className="sub">Usa quello predefinito, già pronto, e cambialo quando vuoi. Oppure costruisci il tuo da zero.</p>
    {vecchi && <button className="card modello" style={{ '--c': 'var(--s-abitudini)', width: '100%', marginBottom: 16 } as any} onClick={() => usa(pronte(), false)}><b>Riprendi le voci che usavi prima</b><span>Le ritrovi tutte, con i giorni già scritti. Poi togli, aggiungi e sposti quello che vuoi.</span></button>}
    <div className="row" style={{ marginBottom: 18 }}><button className="btn w" onClick={() => usa(pre, false, 'Tracker pronto. Lo cambi con «Costruisci tracker»')}><Check size={16} />Usa il predefinito</button><button className="btn" onClick={() => usa(pre, true)}><Wrench size={16} />Modificalo prima</button><button className="btn" onClick={() => usa(MODELLI[MODELLI.length - 1].f(), true)}><Plus size={16} />Crea il mio da zero</button><button className="btn ghost" onClick={() => setGuida(true)}><HelpCircle size={16} />Come funziona</button></div>
    <div className="esempio"><div className="row" style={{ marginBottom: 12 }}><span className="tag">Tracker predefinito</span><span className="dim">Ha un po' di tutto, compilato con dati finti per farti vedere come si usa. Tocca pure: niente viene salvato.</span></div><Anteprima l={pre} es={FINTA} /></div>
    <details style={{ marginTop: 18 }}><summary>Altri esempi da cui partire</summary><div className="modelli" style={{ marginTop: 12 }}>{MODELLI.slice(0, -1).map((m, i) => <button key={m.k} className="card modello" style={{ '--c': `var(--s-${COL[i + 1]})` } as any} onClick={() => usa(m.f(), true)}><b>{m.t}</b><span>{m.d}</span></button>)}</div></details>
    {vecchi && <p className="dim">Qualunque cosa scegli, i giorni che hai già compilato restano salvati e li puoi rileggere.</p>}
    {guida && <GuidaTracker onClose={() => setGuida(false)} />}</div>;
}
export function GuidaTracker({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0), P: [string, string, React.ReactNode][] = [
    ['1. Le sezioni', 'Sono i riquadri del Tracker, per esempio «Sonno» o «La sera». A ognuna dai un nome, un\'icona e un colore. Con le frecce cambi l\'ordine. Se non vuoi costruirlo, c\'è il tracker predefinito già pronto.', <div className="row">{['sonno', 'mente', 'salute', 'penna'].map((k, j) => { const Ic = ICO[k]; return <span key={k} className="tag" style={{ color: `var(--s-${COL[j + 1]})` }}><Ic size={14} />{['Sonno', 'Mente', 'Corpo', 'La sera'][j]}</span>; })}</div>],
    ['2. Le voci', 'Dentro ogni sezione metti quello che vuoi segnare. Premi «Aggiungi voce» e scegli come inserire il dato. Prova qui: niente viene salvato.', <div><Voce g={null} c={{ k: 'a', ty: 'chk', l: 'Una casella da spuntare' }} /><Voce g={null} c={{ k: 'b', ty: 'scale', l: 'Un voto', mn: 1, mx: 10 }} /><Voce g={null} c={{ k: 'c', ty: 'arco', l: 'Dalle – alle' }} /></div>],
    ['3. Le regole', 'Tocca una voce per aprirla. Puoi farla comparire solo in certi giorni, oppure solo se un\'altra voce è compilata. «Meno è meglio» serve per cose come stress o caffè.', <Voce g={null} c={{ k: 'd', ty: 'num', l: 'Caffè', st: 1, mx: 20, bad: true, h: 'Le voci con «meno è meglio» sono in rosso.' }} />],
    ['4. Salva e usalo', 'Con «Salva» il Tracker cambia. Se togli una voce, quello che avevi scritto resta. Le voci con numeri finiscono da sole nei grafici di Analisi e nei resoconti. Consiglio: comincia con poche voci, cinque bastano.', null]];
  return <Modal title={P[i][0]} sub={P[i][1]} onClose={onClose}><div style={{ margin: '10px 0' }}>{P[i][2]}</div><div className="acts"><span className="dim" style={{ marginRight: 'auto', alignSelf: 'center' }}>{i + 1} di 4</span>{i > 0 && <button className="btn ghost" onClick={() => setI(i - 1)}>Indietro</button>}<button className="btn w" onClick={() => i < 3 ? setI(i + 1) : onClose()}>{i < 3 ? 'Avanti' : 'Ho capito'}</button></div></Modal>;
}

/* ---------- l'editor ---------- */
export function Costruttore({ onClose }: { onClose: () => void }) {
  useStore(); const [l, setL] = useState<Sez[]>(() => copia(schema()?.sez || [])), [ap, setAp] = useState<string | null>(null), [agg, setAgg] = useState<string | null>(null), [guida, setGuida] = useState(false), [vedi, setVedi] = useState(false);
  const inizio = React.useRef(JSON.stringify(l)).current, cambiato = JSON.stringify(l) !== inizio;
  const S = (id: string, x: Partial<Sez>) => setL(a => a.map(s => s.id === id ? { ...s, ...x } : s)), C = (k: string, x: Partial<Campo>) => setL(a => a.map(s => ({ ...s, f: s.f.map(c => c.k === k ? { ...c, ...x } : c) })));
  const su = <X,>(a: X[], i: number, d: number) => { const j = i + d; if (j < 0 || j >= a.length) return a; const b = [...a];[b[i], b[j]] = [b[j], b[i]]; return b; };
  const tutte = l.flatMap(s => s.f), metti = (id: string, c: Campo) => { setL(a => a.map(s => s.id === id ? { ...s, f: [...s.f, c] } : s)); setAgg(null); setAp(c.k); };
  const sposta = (c: Campo, id: string) => setL(a => a.map(s => ({ ...s, f: s.id === id ? [...s.f.filter(x => x.k !== c.k), c] : s.f.filter(x => x.k !== c.k) })));
  const conferma = () => { if (tutte.some(c => c.ty !== 'info' && !c.l.trim())) return toast('C\'è una voce senza nome: scrivilo o toglila'); if (tutte.some(c => (c.ty === 'one' || c.ty === 'tags') && !c.o?.length)) return toast('C\'è una scelta senza opzioni'); salva(l); toast('Tracker salvato ✓'); onClose(); };
  const esci = async () => { if (!cambiato || await ask('Uscire senza salvare?', 'Le modifiche al Tracker andranno perse.', 'Esci')) onClose(); };
  const riparti = async (f: Sez[]) => { if (!tutte.length || await ask('Ripartire da questo modello?', 'Sostituisce le voci qui nell\'editor. Quello che hai già scritto nei giorni passati resta, e finché non salvi non cambia niente.', 'Sostituisci')) { setL(f); setAp(null); } };
  return <div className="page cos">
    <div className="row" style={{ marginBottom: 4 }}><div className="grow"><H1 ic={Wrench}>Costruisci tracker</H1></div><button className="btn sm" onClick={() => setGuida(true)}><HelpCircle size={15} />Come funziona</button><button className="btn sm" aria-pressed={vedi} onClick={() => setVedi(!vedi)}><Eye size={15} />{vedi ? 'Torna all\'editor' : 'Anteprima'}</button></div>
    <p className="sub">Tocca una voce per modificarla. Niente cambia finché non premi Salva.</p>
    {vedi ? <Anteprima l={l} /> : <>
    {l.map((s, i) => { const Ic = ICO[s.ic] || PenLine; return <section key={s.id} className="card cat csez" style={{ '--c': `var(--s-${s.c})` } as any}>
      <div className="row" style={{ flexWrap: 'nowrap', gap: 8 }}><button className="ib" aria-label="Icona e colore" aria-expanded={ap === s.id} data-tip="Icona, colore e nota" onClick={() => setAp(ap === s.id ? null : s.id)}><Ic size={18} /></button>
        <input className="inp grow" style={{ fontWeight: 600 }} value={s.t} placeholder="Nome della sezione" aria-label="Nome della sezione" onChange={e => S(s.id, { t: e.target.value })} />
        <button className="ib" aria-label="Sposta su" disabled={!i} onClick={() => setL(su(l, i, -1))}><ChevronUp size={17} /></button><button className="ib" aria-label="Sposta giù" disabled={i === l.length - 1} onClick={() => setL(su(l, i, 1))}><ChevronDown size={17} /></button>
        <button className="ib" aria-label="Elimina sezione" onClick={async () => { if (!s.f.length || await ask(`Togliere «${s.t}»?`, `Toglie anche ${s.f.length === 1 ? 'la sua voce' : `le sue ${s.f.length} voci`}. I dati già scritti restano.`, 'Togli')) setL(l.filter(x => x.id !== s.id)); }}><Trash2 size={16} /></button></div>
      {ap === s.id && <div className="card2 stack" style={{ gap: 12, marginTop: 10 }}><div className="row" style={{ gap: 6 }}>{Object.entries(ICO).map(([k, X1]) => <button key={k} className={'ib' + (s.ic === k ? ' acceso' : '')} aria-label={'Icona ' + k} aria-pressed={s.ic === k} onClick={() => S(s.id, { ic: k })}><X1 size={17} /></button>)}</div>
        <div className="row" style={{ gap: 8 }}>{COL.map(k => <button key={k} className="pall" aria-label={'Colore ' + k} aria-pressed={s.c === k} style={{ background: `var(--s-${k})` }} onClick={() => S(s.id, { c: k })}>{s.c === k && <Check size={14} strokeWidth={3} />}</button>)}</div>
        <label className="f">Nota sotto il titolo (facoltativa)<input className="inp" value={s.note || ''} onChange={e => S(s.id, { note: e.target.value || undefined })} /></label>
        <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={!!s.wide} onChange={e => S(s.id, { wide: e.target.checked || undefined })} />A tutta larghezza, in fondo alla pagina</label></div>}
      {s.f.some(c => c.ty === 'med') && <div className="f" style={{ marginTop: 10 }}>Quali farmaci segnare<div className="seg" style={{ alignSelf: 'flex-start' }}>{([[undefined, 'Quelli di oggi'], ['ieri', 'Quelli di ieri'], ['due', 'Tutti e due']] as [Sez['far'], string][]).map(([k, n]) => <button key={n} className={s.far === k ? 'on' : ''} aria-pressed={s.far === k} onClick={() => S(s.id, { far: k })}>{n}</button>)}</div></div>}
      <div className="cvoci">{s.f.map((c, j) => <div key={c.k} className={'cvoce' + (ap === c.k ? ' ap' : '')}>
        <div className="row" style={{ flexWrap: 'nowrap', gap: 6 }}><button className="nm" aria-expanded={ap === c.k} onClick={() => setAp(ap === c.k ? null : c.k)}><b>{c.l || 'Senza nome'}</b><small>{nomeT(c.ty)}{c.gg?.length ? ' · solo ' + c.gg.map(x => GN[x].slice(0, 3)).join(', ') : ''}{c.se ? ' · a volte' : ''}</small></button>
          <button className="ib" aria-label={'Sposta su: ' + c.l} disabled={!j} onClick={() => S(s.id, { f: su(s.f, j, -1) })}><ChevronUp size={16} /></button><button className="ib" aria-label={'Sposta giù: ' + c.l} disabled={j === s.f.length - 1} onClick={() => S(s.id, { f: su(s.f, j, 1) })}><ChevronDown size={16} /></button></div>
        {ap === c.k && <Dettaglio c={c} C={C} tutte={tutte} l={l} sez={s.id} sposta={id => sposta(c, id)} copia={() => { const n = { ...copia(c), k: nk(), l: c.l + ' (copia)' }; delete n.base; setL(a => a.map(x => x.id === s.id ? { ...x, f: [...x.f.slice(0, j + 1), n, ...x.f.slice(j + 1)] } : x)); setAp(n.k); }} via={() => { setL(a => a.map(x => ({ ...x, f: x.f.filter(y => y.k !== c.k).map(y => y.se === c.k ? { ...y, se: undefined } : y) }))); setAp(null); }} />}</div>)}</div>
      <button className="btn sm" onClick={() => setAgg(s.id)}><Plus size={14} />Aggiungi voce</button></section>; })}
    <button className="btn" onClick={() => { const n = sez('', 'stella', COL[l.length % COL.length], []); setL([...l, n]); setAp(n.id); }}><Plus size={16} />Aggiungi sezione</button>
    <button className="btn" style={{ marginLeft: 8 }} onClick={() => { const c = v('med', ''); setL([...l, sez('Farmaci', 'pillola', 'progetti', [c])]); setAp(c.k); }}><Plus size={16} />Sezione farmaci</button>
    <details style={{ marginTop: 18 }}><summary>Tracker predefinito e altri modelli</summary><div className="row" style={{ marginTop: 10 }}><button className="btn sm w" data-tip="Sonno, come stai, corpo, la giornata e la sera" onClick={() => riparti(predefinito())}>Tracker predefinito</button>{MODELLI.map(m => <button key={m.k} className="btn sm" data-tip={m.d} onClick={() => riparti(m.f())}>{m.t}</button>)}{usavaPrima() && <button className="btn sm" onClick={() => riparti(pronte())}>Tracker completo di prima</button>}</div></details></>}
    <div className="cbar"><span className="dim grow">{cambiato ? 'Modifiche non salvate' : 'Nessuna modifica'}</span><button className="btn ghost" onClick={esci}>{cambiato ? 'Annulla' : 'Chiudi'}</button><button className="btn w" onClick={conferma}>Salva</button></div>
    {agg && <Aggiungi gia={new Set(tutte.map(c => c.k))} onClose={() => setAgg(null)} metti={c => metti(agg, c)} />}{guida && <GuidaTracker onClose={() => setGuida(false)} />}</div>;
}
function Aggiungi({ onClose, metti, gia }: { onClose: () => void; metti: (c: Campo) => void; gia: Set<string> }) {
  const [t, setT] = useState<'nuova' | 'pronta'>('nuova'), [q, setQ] = useState(''), ok = (c: Campo) => c.l.toLowerCase().includes(q.trim().toLowerCase());
  const G: [string, Campo[]][] = [...(usavaPrima() ? pronte() : []).map(s => [s.t, s.f] as [string, Campo[]]), ...ALTRE, ['Tolte da te', (schema()?.arch || []).filter(c => !archivio().some(x => x.k === c.k))]];
  return <Modal wide title="Aggiungi una voce" onClose={onClose}><div className="seg" style={{ margin: '4px 0 14px' }}><button className={t === 'nuova' ? 'on' : ''} onClick={() => setT('nuova')}>Creala tu</button><button className={t === 'pronta' ? 'on' : ''} onClick={() => setT('pronta')}>Voci pronte</button></div>
    {t === 'nuova' ? <div className="tipi">{TIPI.map(([k, n, d]) => <button key={k} onClick={() => metti({ k: nk(), ty: k, l: k === 'info' ? 'Promemoria' : '', ...parti(k) })}><b>{n}</b><small>{d}</small></button>)}</div>
      : <div className="stack" style={{ gap: 14 }}><input className="inp" value={q} placeholder="Cerca una voce…" aria-label="Cerca una voce" onChange={e => setQ(e.target.value)} />{G.map(([n, f]) => [n, f.filter(c => !gia.has(c.k) && ok(c))] as [string, Campo[]]).filter(x => x[1].length).map(([n, f]) => <div key={n}><b>{n}</b><div className="opts" style={{ marginTop: 6 }}>{f.map(c => <button key={c.k} data-tip={nomeT(c.ty)} onClick={() => metti(copia(c.k.startsWith('v_') && !schema()?.arch.some(a => a.k === c.k) ? { ...c, k: nk() } : { ...c, se: c.se && gia.has(c.se) ? c.se : undefined }))}>{c.l}</button>)}</div></div>)}</div>}
  </Modal>;
}
function Dettaglio({ c, C, tutte, l, sez, sposta, copia, via }: { c: Campo; C: (k: string, x: Partial<Campo>) => void; tutte: Campo[]; l: Sez[]; sez: string; sposta: (id: string) => void; copia: () => void; via: () => void }) {
  const s = (x: Partial<Campo>) => C(c.k, x), n = (e: any) => e.target.value === '' ? undefined : +e.target.value;
  const [righe, setRighe] = useState((c.o || []).map(x => x[1]).join('\n'));
  // rinominando un'opzione il valore salvato resta lo stesso, così i giorni vecchi non si perdono
  const opzioni = (t: string) => { setRighe(t); const v = t.split('\n').map(x => x.trim()).filter(Boolean), old = c.o || []; s({ o: v.filter((x, i) => v.indexOf(x) === i).map((x, i, a) => old.find(o => o[1] === x) || (a.length === old.length && !a.includes(old[i][1]) ? [old[i][0], x] : [x, x]) as [string, string]) }); };
  return <div className="stack" style={{ gap: 12, padding: '10px 0 4px' }}>
    <div className="g2" style={{ gap: 12 }}><label className="f">Nome<input className="inp" autoFocus={!c.l} value={c.l} placeholder="Cosa vuoi segnare?" onChange={e => s({ l: e.target.value })} /></label>
      <label className="f">Come lo inserisci<select className="inp" value={c.ty} onChange={e => { const ty = e.target.value as Tipo; s({ ...parti(ty), ty }); if ((ty === 'one' || ty === 'tags') && !c.o) setRighe('Opzione 1\nOpzione 2'); }}>{TIPI.map(([k, x]) => <option key={k} value={k}>{x}</option>)}</select></label>
      {c.ty === 'scale' && <><label className="f">Da<select className="inp" value={c.mn ?? 1} onChange={e => s({ mn: +e.target.value })}><option value={0}>0</option><option value={1}>1</option></select></label><label className="f">A<select className="inp" value={c.mx ?? 10} onChange={e => s({ mx: +e.target.value })}>{[3, 4, 5, 6, 7, 8, 9, 10].map(x => <option key={x}>{x}</option>)}</select></label></>}
      {c.ty === 'num' && <><label className="f">Unità<input className="inp" value={c.u || ''} placeholder="ore, litri, km…" onChange={e => s({ u: e.target.value || undefined })} /></label><label className="f">Ogni tocco aggiunge<input className="inp" type="number" min="0.01" step="any" value={c.st ?? ''} onChange={e => s({ st: n(e) })} /></label><label className="f">Massimo (facoltativo)<input className="inp" type="number" min="1" step="any" value={c.mx ?? ''} onChange={e => s({ mx: n(e) })} /></label></>}
      {c.ty === 'med' && <label className="f">Dose di partenza (mg)<input className="inp" inputMode="decimal" value={c.dose || ''} placeholder="facoltativa: poi suggerisce l'ultima" onChange={e => s({ dose: e.target.value || undefined })} /></label>}
      {(c.ty === 'text' || c.ty === 'yn') && <label className="f">{c.ty === 'yn' ? 'Se rispondi sì, chiedi…' : 'Suggerimento nel campo'}<input className="inp" value={c.ph || ''} placeholder={c.ty === 'yn' ? 'es. quanto? (vuoto = niente)' : 'es. testa, schiena'} onChange={e => s({ ph: e.target.value || undefined })} /></label>}</div>
    {(c.ty === 'one' || c.ty === 'tags') && <label className="f">Opzioni, una per riga<textarea className="inp" rows={Math.min(10, Math.max(3, righe.split('\n').length + 1))} value={righe} onChange={e => opzioni(e.target.value)} /></label>}
    {!['dom', 'deep'].includes(c.ty) && <label className="f">{c.ty === 'long' ? 'La domanda' : c.ty === 'info' ? 'Il testo' : 'Spiegazione sotto la voce (facoltativa)'}<textarea className="inp" rows={2} value={c.h || ''} onChange={e => s({ h: e.target.value || undefined })} /></label>}
    {c.ty === 'long' && <label className="f">Domande guida, da aprire (facoltative)<textarea className="inp" rows={2} value={c.q || ''} onChange={e => s({ q: e.target.value || undefined })} /></label>}
    <div className="f">In quali giorni<div className="row" style={{ gap: 5 }}>{[1, 2, 3, 4, 5, 6, 0].map(x => { const on = !c.gg?.length || c.gg.includes(x); return <button key={x} className={'btn sm' + (on ? ' w' : '')} aria-pressed={on} aria-label={GN[x]} onClick={() => { const a = c.gg?.length ? c.gg : [0, 1, 2, 3, 4, 5, 6], b = a.includes(x) ? a.filter(y => y !== x) : [...a, x]; s({ gg: b.length === 7 || !b.length ? undefined : b }); }}>{GG[x]}</button>; })}</div></div>
    <div className="g2" style={{ gap: 12 }}><label className="f">Mostrala<select className="inp" value={c.se || ''} onChange={e => s({ se: e.target.value || undefined })}><option value="">Sempre</option>{tutte.filter(x => x.k !== c.k && x.ty !== 'info' && x.ty !== 'med' && x.se !== c.k).map(x => <option key={x.k} value={x.k}>Solo se è compilata «{x.l}»</option>)}</select></label>
      <label className="f">Sezione<select className="inp" value={sez} onChange={e => sposta(e.target.value)}>{l.map(x => <option key={x.id} value={x.id}>{x.t || 'Senza nome'}</option>)}</select></label></div>
    {['scale', 'num', 'tags', 'one', 'yn', 'stelle', 'perc'].includes(c.ty) && <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={!!c.bad} onChange={e => s({ bad: e.target.checked || undefined })} />Meno è meglio (si colora di rosso)</label>}
    <div className="card2"><span className="dim">Prova, non salva niente</span><Voce key={c.ty} c={c} g={null} /></div>
    <div className="row"><button className="btn sm" onClick={copia}><Copy size={14} />Duplica</button><button className="btn sm danger" onClick={via}><X size={14} />Togli la voce</button></div></div>;
}
