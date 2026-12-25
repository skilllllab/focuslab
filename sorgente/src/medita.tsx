import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, X, Flower2, Pause, Play, Square, Volume2, VolumeX, TriangleAlert, Wind, Moon, Heart, PersonStanding, Music, BoxSelect, Snowflake, Info, SlidersHorizontal } from 'lucide-react';
import { F, upd, useStore, today, addDays, mondayOf, range, fmtMin, chime, rintocco, respiro, VOCI, TipoRespiro, CHI, Chi, tPause, SOUNDS, isPlaying, toggleSound } from './lib';
import { Vasca, H1, ask, toast, festa, nav, Modal } from './ui';

/* ---------- le cinque respirazioni ---------- */
type K = 'in' | 'pieno' | 'out' | 'vuoto' | 'pronto';
/** `a` = quanto sono pieni i polmoni alla fine del passo (0-1); `giu` = si può chiudere prima toccando la sfera */
interface Passo { k: K; s: number; t: string; a: number; sotto?: string; giu?: boolean }
interface Resp { id: string; n: string; ic: any; per: string; ritmo: string; min: number; come: string[]; consigli: string[]; ciclo?: Passo[]; /** meditazione: nessuna guida al respiro */ med?: boolean }
const p = (k: K, s: number, t: string, a: number): Passo => ({ k, s, t, a });
const RESP: Resp[] = [
  // le due meditazioni: la sfera resta ferma e si riempie soltanto
  { id: 'presenza', med: true, n: 'Attenzione al respiro', ic: Flower2, per: 'È la più semplice, comincia da questa.', ritmo: 'In silenzio · campana all\'inizio e alla fine', min: 5,
    ciclo: [{ k: 'vuoto', s: 60, t: '', a: 0, sotto: ' ' }],
    come: ['Siediti comodo, schiena dritta e mani appoggiate.', 'Chiudi gli occhi, oppure tieni lo sguardo morbido sulla sfera.', 'Lascia andare il respiro da solo e senti dove si muove: naso, petto o pancia.', 'Quando ti accorgi che stai pensando ad altro, torna al respiro, senza rimproverarti.', 'Alla campana aspetta un momento prima di alzarti.'],
    consigli: ['Capita di distrarsi. L\'esercizio è proprio accorgersene e tornare al respiro.', 'Meglio 5 minuti ogni giorno che mezz\'ora ogni tanto.', 'Se stare in silenzio ti agita, apri gli occhi oppure fermati, va bene lo stesso.'] },
  { id: 'corpo', med: true, n: 'Scansione del corpo', ic: PersonStanding, per: 'Un po\' più lunga. Va bene la sera o quando ti senti teso.', ritmo: 'Dai piedi alla testa, una zona alla volta', min: 15,
    come: ['Sdraiati o siediti in una posizione che puoi tenere a lungo.', 'La sfera ti dice una zona del corpo alla volta, dai piedi alla testa.', 'Senti cosa c\'è lì, se caldo, freddo, peso, formicolio o niente. Va bene tutto.', 'Se trovi una tensione, non combatterla: respira e lasciala stare.', 'Quando cambia zona, lascia andare quella di prima.'],
    consigli: ['A occhi chiusi, tieni acceso il rintocco: ti avvisa quando cambia zona.', 'A letto puoi anche addormentarti: non è un errore.', 'Se una zona ti mette a disagio, saltala o torna al respiro.'] },
  { id: 'coerente', n: 'Respiro regolare', ic: Heart, per: 'Per calmarti. È il respiro più facile.', ritmo: 'Inspira 5 · Espira 5', min: 10,
    ciclo: [p('in', 5, 'Inspira', 1), p('out', 5, 'Espira', 0)],
    come: ['Siediti comodo, schiena dritta e spalle morbide.', 'Inspira dal naso per 5 secondi: si gonfia la pancia, non il petto.', 'Espira dal naso per 5 secondi, senza spingere.', 'Un respiro finisce dove comincia l\'altro, senza pause.'],
    consigli: ['Va bene in ogni momento, anche tra due sessioni di focus.', 'Meglio dieci minuti al giorno che un\'ora ogni tanto.'] },
  { id: 'quadrata', n: 'Respiro quadrato', ic: BoxSelect, per: 'Per avere la testa lucida prima di una cosa importante.', ritmo: 'Inspira 4 · Trattieni 4 · Espira 4 · Fermo 4', min: 5,
    ciclo: [p('in', 4, 'Inspira', 1), p('pieno', 4, 'Trattieni', 1), p('out', 4, 'Espira', 0), p('vuoto', 4, 'Resta fermo', 0)],
    come: ['Inspira dal naso per 4 secondi.', 'Tieni l\'aria per 4 secondi, senza stringere la gola.', 'Espira piano per 4 secondi.', 'Resta senz\'aria per 4 secondi, poi ricomincia.'],
    consigli: ['Immagina di disegnare i quattro lati di un quadrato.', 'Se le pause ti pesano, passa al Respiro regolare.'] },
  { id: 'sonno', n: 'Respiro 4-7-8', ic: Moon, per: 'Per rallentare la sera, prima di dormire.', ritmo: 'Inspira 4 · Trattieni 7 · Espira 8', min: 4,
    ciclo: [p('in', 4, 'Inspira', 1), p('pieno', 7, 'Trattieni', 1), p('out', 8, 'Espira', 0)],
    come: ['Appoggia la punta della lingua dietro i denti di sopra.', 'Inspira dal naso per 4 secondi.', 'Trattieni per 7 secondi.', 'Espira dalla bocca per 8 secondi, con un soffio lungo.'],
    consigli: ['Le prime volte bastano 4 o 5 cicli, circa un minuto e mezzo.', 'Falla seduto o a letto: può girare un po\' la testa.'] },
  { id: 'sospiro', n: 'Doppio sospiro', ic: Wind, per: 'Per scaricare la tensione in poco tempo.', ritmo: 'Inspira 2 · Ancora 1 · Espira 6', min: 5,
    ciclo: [p('in', 2, 'Inspira', .75), p('in', 1, 'Ancora un po\'', 1), p('out', 6, 'Espira', 0)],
    come: ['Inspira dal naso.', 'Prima di espirare, aggiungi un secondo sorso d\'aria, corto.', 'Lascia uscire tutto dalla bocca, molto lentamente.'],
    consigli: ['Bastano anche 2 o 3 respiri, quando sei agitato.', 'A calmarti è l\'espirazione lunga, quindi non accorciarla.'] },
  { id: 'wimhof', n: 'Wim Hof', ic: Snowflake, per: 'Per darti la carica. È forte, leggi prima le avvertenze.', ritmo: '30 respiri · pausa a vuoto · 15 secondi pieno', min: 10,
    come: ['Sdraiati o siediti in un posto sicuro. Mai in acqua, in piedi o alla guida.', '30 respiri profondi: inspira a fondo dalla pancia al petto, poi lascia andare l\'aria senza spingere.', 'Dopo l\'ultima espirazione resta senz\'aria, rilassato. Quando senti il bisogno di respirare, tocca la sfera.', 'Respiro di recupero: inspira a fondo e trattieni 15 secondi, poi lascia andare.', 'Questo è un giro. Di solito se ne fanno 3 o 4, poi resta qualche minuto a respirare normale.'],
    consigli: ['Meglio la mattina, a stomaco vuoto.', 'Formicolio alle mani e testa leggera possono capitare. Se ti senti male, fermati e respira normale.', 'La pausa non va mai forzata. L\'app la chiude da sola al tempo previsto.'] },
];
const ZONE = [['Piedi', 'Le dita, la pianta, i talloni'], ['Gambe', 'Polpacci, ginocchia, cosce'], ['Bacino', 'Dove il corpo si appoggia'], ['Pancia', 'Si muove con il respiro'], ['Schiena', 'Dal basso verso l\'alto'], ['Petto', 'Il respiro, il battito'], ['Mani e braccia', 'Dalle dita fino ai gomiti'], ['Spalle e collo', 'Lasciale scendere'], ['Viso e testa', 'Mascella, occhi, fronte'], ['Tutto il corpo', 'Intero, dalla testa ai piedi']];
const AVVISO = ['Mai in acqua, sotto la doccia, alla guida o in piedi: si può svenire.', 'Non farla in gravidanza, con epilessia, problemi di cuore o di pressione, o se sei svenuto in passato.', 'Se prendi farmaci o hai un disturbo dell\'umore o d\'ansia, prima chiedi al tuo medico.'];

/** la fila di passi per una sessione lunga circa `min` minuti: finisce sempre a respiro concluso */
export function sequenza(id: string, min: number, intensa = false): Passo[] {
  const r = RESP.find(x => x.id === id)!, out: Passo[] = [];
  if (id === 'corpo') return ZONE.map(([t, sotto]) => ({ k: 'vuoto' as K, s: min * 60 / ZONE.length, t, a: 0, sotto }));
  if (r.ciclo) { const c = r.ciclo.reduce((a, x) => a + x.s, 0), n = Math.max(1, Math.round(min * 60 / c)); for (let i = 0; i < n; i++) out.push(...r.ciclo); return out; }
  const pausa = intensa ? [30, 60, 90] : [20, 30, 40, 50]; let tot = 0;
  for (let g = 1; g <= 8; g++) {
    const giro: Passo[] = []; for (let i = 1; i <= 30; i++) { const sotto = `Giro ${g} · respiro ${i} di 30`; giro.push({ k: 'in', s: 1.8, t: 'Inspira', a: 1, sotto }, { k: 'out', s: i === 30 ? 3 : 1.6, t: 'Lascia andare', a: i === 30 ? 0 : .25, sotto }); }
    giro.push({ k: 'vuoto', s: pausa[Math.min(g, pausa.length) - 1], t: 'Resta senz\'aria', a: 0, sotto: `Giro ${g} · tocca la sfera quando vuoi respirare`, giu: true }, { k: 'in', s: 3, t: 'Inspira a fondo', a: 1, sotto: `Giro ${g} · recupero` }, { k: 'pieno', s: 15, t: 'Trattieni', a: 1, sotto: `Giro ${g} · recupero` }, { k: 'out', s: 5, t: 'Lascia andare', a: 0, sotto: `Giro ${g} · recupero` });
    const s = giro.reduce((a, x) => a + x.s, 0); if (g > 1 && tot + s / 2 > min * 60) break; out.push(...giro); tot += s;
  }
  return out;
}
const lungo = (l: Passo[]) => l.reduce((a, x) => a + x.s, 0);
type Mov = 'fasi' | 'segue' | 'fermo';
interface Pref { id: string; min: Record<string, number>; suono: boolean; voce: TipoRespiro; chi: Chi; vol: number; mov: Mov; fondo: string; intensa: boolean; letto: boolean; nuovo?: boolean }
const leggiPref = (): Pref => { const b: Pref = { id: 'presenza', min: {}, suono: true, voce: 'naturale', chi: 'classico', vol: .8, mov: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'fermo' : 'segue', fondo: '', intensa: false, letto: false }; try {
  const s = JSON.parse(localStorage.getItem('fl-medi') || '{}'); if (!VOCI.some(x => x[0] === s.voce)) delete s.voce; if (!CHI.some(x => x[0] === s.chi)) delete s.chi;
  // prima la scelta di partenza era «a ogni fase»: chi non l'ha più toccata passa a «si gonfia e si sgonfia»
  if (!s.nuovo && s.mov === 'fasi') delete s.mov; return { ...b, ...s, nuovo: true }; } catch (e) { return b; } };

/* ---------- la sessione: la sfera respira con te, e il tempo non si vede mai ---------- */
function Sessione({ r, passi, pref, set, fondo, onFine }: { r: Resp; passi: Passo[]; pref: Pref; set: (x: Partial<Pref>) => void; fondo: (k: string) => void; onFine: (sec: number, tutta: boolean) => void }) {
  const lista = useRef<Passo[]>([{ k: 'pronto', s: 5, t: 'Mettiti comodo', a: 0, sotto: r.n }, ...passi]).current, tot = useRef(lungo(passi)).current;
  const zitta = !!r.med, [i, setI] = useState(0), [fermo, setFermo] = useState(false), [liv, setLiv] = useState(0), box = useRef<HTMLDivElement>(null), aria = useRef<ReturnType<typeof respiro> | null>(null);
  const o = useRef({ i: 0, x: 0, prima: performance.now(), fatto: 0, vero: 0, fermo: false, chiuso: false, mov: pref.mov, suono: pref.suono, voce: pref.voce, chi: pref.chi, vol: pref.vol }).current; o.mov = pref.mov; o.voce = pref.voce; o.chi = pref.chi;
  const [suoni, setSuoni] = useState(false);
  useEffect(() => { o.vol = pref.vol; aria.current?.volume(o.vol); }, [pref.vol]); useEffect(() => { if (o.suono !== pref.suono) { o.suono = pref.suono; suona(); } }, [pref.suono]);
  const suona = () => { if (zitta) return; const f = lista[o.i]; if (!o.suono || o.fermo) return aria.current?.fase('zitto', 0); try { aria.current ||= respiro(); aria.current.volume(o.vol); aria.current.fase(f.k, Math.max(.2, f.s - o.x), o.voce, o.chi); } catch (e) { } };
  const chiudi = (tutta: boolean) => { if (o.chiuso) return; o.chiuso = true; aria.current?.stop(); aria.current = null; onFine(Math.round(o.vero), tutta); };
  const avanza = () => { const f = lista[o.i]; if (f.k !== 'pronto') o.fatto += f.s; else if (zitta) chime(); o.i++; if (r.id === 'corpo' && o.i > 1 && o.i < lista.length && o.suono) rintocco(); if (o.i >= lista.length) { chiudi(true); return false; } setI(o.i); return true; };
  const giro = () => {
    if (o.chiuso) return; const ora = performance.now(), dt = (ora - o.prima) / 1000; o.prima = ora; if (o.fermo) return;
    o.x += dt; if (lista[o.i].k !== 'pronto') o.vero += dt; let cambiato = false;
    while (o.x >= lista[o.i].s) { o.x -= lista[o.i].s; if (!avanza()) return; cambiato = true; } if (cambiato) suona();
    const f = lista[o.i], q = Math.min(1, o.x / f.s), da = o.i ? lista[o.i - 1].a : 0, e = .5 - .5 * Math.cos(Math.PI * q);
    // «fasi»: si gonfia quando inspiri e si gonfia quando espiri; «segue»: come i polmoni
    const z = o.mov === 'fermo' || zitta ? 1 : o.mov === 'segue' ? .84 + .34 * (da + (f.a - da) * e) : f.k === 'in' ? 1 + .19 * Math.sin(Math.PI * q) : f.k === 'out' ? 1 + .13 * Math.sin(Math.PI * q) : 1;
    if (box.current) box.current.style.transform = `scale(${z.toFixed(4)})`;
  };
  useEffect(() => {
    let id = 0, blocco: any; const anima = () => { giro(); id = requestAnimationFrame(anima); }; id = requestAnimationFrame(anima);
    const t = setInterval(() => { giro(); setLiv(Math.min(1, (o.fatto + (lista[o.i]?.k === 'pronto' ? 0 : o.x)) / tot)); }, 500);
    // lo schermo del telefono resta acceso
    const sveglio = () => { if (!document.hidden) (navigator as any).wakeLock?.request('screen').then((b: any) => { blocco = b; if (o.chiuso) b.release(); }).catch(() => { }); }; sveglio(); document.addEventListener('visibilitychange', sveglio);
    return () => { cancelAnimationFrame(id); clearInterval(t); o.chiuso = true; aria.current?.stop(); aria.current = null; document.removeEventListener('visibilitychange', sveglio); blocco?.release?.().catch(() => { }); };
  }, []);
  const pausa = () => { giro(); if (o.chiuso) return; o.fermo = !o.fermo; setFermo(o.fermo); suona(); };
  const f = lista[i], tocca = () => { if (f.giu && !o.fermo) { o.x = 0; if (avanza()) suona(); } };
  // la barra spaziatrice qui comanda la meditazione, non il timer di focus
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.ov')) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); smetti(); } else if (e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); lista[o.i]?.giu ? tocca() : pausa(); } else if (/^[a-z/?]$/i.test(e.key)) e.stopImmediatePropagation(); }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); });
  const smetti = async () => { if (!o.fermo) pausa(); if (o.vero < 20 || await ask('Finire qui?', 'Il tempo già fatto viene salvato, se è almeno un minuto.', 'Finisci', false)) chiudi(false); };
  const lato = Math.round(Math.min(380, innerWidth * .68, innerHeight * .46));
  return <div className="medi" role="dialog" aria-label={r.n}>
    <button className="mesci" onClick={smetti}>Esci<X size={17} /></button>
    <button className="mpalla" style={{ width: lato * 1.22, height: lato * 1.22 }} onClick={tocca} aria-label={f.giu ? 'Tocca quando vuoi respirare' : f.t || r.n}><div ref={box}><Vasca size={lato} frac={liv} va={!fermo} caldo><div className="mparola" key={i} aria-live="off">{fermo ? 'In pausa' : f.t}</div></Vasca></div></button>
    <p className="msotto">{f.sotto || r.ritmo}</p>
    <div className="ctrls"><button className="cb" aria-label="Fine" data-tip="Finisci" onClick={smetti}><Square size={18} fill="currentColor" /></button>
      <button className="cb main" aria-label={fermo ? 'Riprendi' : 'Pausa'} onClick={pausa}>{fermo ? <Play size={26} fill="currentColor" style={{ marginLeft: 3 }} /> : <Pause size={26} fill="currentColor" />}</button>
      {r.id !== 'presenza' && <button className="cb" aria-pressed={pref.suono} aria-label={zitta ? 'Rintocco' : 'Suono del respiro'} data-tip={(pref.suono ? 'Spegni ' : 'Accendi ') + (zitta ? 'il rintocco' : 'il suono del respiro')} onClick={() => set({ suono: !pref.suono })}>{pref.suono ? <Volume2 size={20} /> : <VolumeX size={20} />}</button>}
      <button className="cb" aria-expanded={suoni} aria-label="Scegli i suoni" data-tip="Scegli i suoni" onClick={() => setSuoni(!suoni)}><Music size={19} /></button></div>
    {suoni && <div className="msuoni"><Suoni r={r} pref={pref} set={set} fondo={fondo} /></div>}
    {!zitta && <div className="seg">{MOV.map(([k, l]) => <button key={k} className={pref.mov === k ? 'on' : ''} onClick={() => set({ mov: k })}>{l}</button>)}</div>}
  </div>;
}
const MOV: [Mov, string][] = [['segue', 'Si gonfia e si sgonfia'], ['fasi', 'Si gonfia a ogni fase'], ['fermo', 'Ferma']];

/** quale respiro si sente e cosa c'è sotto: uguale nella pagina e durante la sessione */
function Suoni({ r, pref, set, fondo, prova }: { r: Resp; pref: Pref; set: (x: Partial<Pref>) => void; fondo: (k: string) => void; prova?: (v: TipoRespiro, chi?: Chi) => void }) {
  return <>
    {!r.med && <div className="f">Suono del respiro<div className="opts">{VOCI.map(([k, l]) => <button key={k} type="button" className={pref.suono && pref.voce === k ? 'on' : ''} onClick={() => { set({ suono: true, voce: k }); prova?.(k); }}>{l}</button>)}<button type="button" className={pref.suono ? '' : 'on'} onClick={() => set({ suono: false })}>Spento</button></div></div>}
    {!r.med && pref.suono && <div className="f">Chi respira<div className="opts">{CHI.map(([k, l]) => <button key={k} type="button" className={pref.chi === k ? 'on' : ''} aria-pressed={pref.chi === k} onClick={() => { set({ chi: k }); prova?.(pref.voce, k); }}>{l}</button>)}</div></div>}
    {!r.med && pref.suono && <label className="f">Volume del respiro<input type="range" min="10" max="100" step="5" value={Math.round(pref.vol * 100)} onChange={e => set({ vol: +e.target.value / 100 })} onPointerUp={() => prova?.(pref.voce)} /></label>}
    {r.id === 'corpo' && !prova && <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={pref.suono} onChange={e => set({ suono: e.target.checked })} />Rintocco leggero quando cambia zona</label>}
    <label className="f">Sottofondo<select className="inp" value={pref.fondo} onChange={e => fondo(e.target.value)}><option value="">Nessuno</option>{FONDI.map(k => <option key={k} value={k}>{SOUNDS[k]}</option>)}</select></label></>;
}
const FONDI = ['onde', 'pioggia', 'ruscello', 'natura', 'notte', 'vento', 'fuoco', 'temporale', 'rosa', 'marrone'];

export function MeditaPage() {
  const s = useStore(), [pref, setP] = useState(leggiPref), [passi, setPassi] = useState<Passo[] | null>(null), [avviso, setAvviso] = useState(false), [info, setInfo] = useState<Resp | null>(null), su = useRef<HTMLDivElement>(null);
  const set = (x: Partial<Pref>) => setP(v => { const n = { ...v, ...x }; try { localStorage.setItem('fl-medi', JSON.stringify(n)); } catch (e) { } return n; });
  const r = RESP.find(x => x.id === pref.id) || RESP[0], min = pref.min[r.id] || r.min, seq = React.useMemo(() => sequenza(r.id, min, pref.intensa), [r, min, pref.intensa]), wh = r.id === 'wimhof', giri = wh ? seq.filter(x => x.giu).length : 0;
  const fondoMio = useRef('');
  const spegni = () => { if (fondoMio.current && isPlaying(fondoMio.current)) toggleSound(fondoMio.current); fondoMio.current = ''; }; useEffect(() => spegni, []);
  // in sessione il sottofondo cambia subito; dalla pagina si sceglie soltanto
  const fondo = (k: string) => { set({ fondo: k }); if (!passi) return; spegni(); if (k && !isPlaying(k)) { toggleSound(k); fondoMio.current = k; } };
  const pr = useRef<{ a: ReturnType<typeof respiro>; t: any } | null>(null), zitto = () => { if (pr.current) { clearTimeout(pr.current.t); pr.current.a.stop(); pr.current = null; } }; useEffect(() => zitto, []);
  /** fa sentire un respiro intero: dentro e fuori */
  const prova = (v: TipoRespiro, chi = pref.chi) => { zitto(); try { const a = respiro(); a.volume(pref.vol); a.fase('in', 2.6, v, chi); pr.current = { a, t: setTimeout(() => { a.fase('out', 3.4, v, chi); if (pr.current) pr.current.t = setTimeout(zitto, 3600); }, 2800) }; } catch (e) { } };
  const via = () => {
    zitto();
    if (F.timer.startedAt && F.timer.phase === 'work') { tPause(); toast('Ho messo in pausa il timer di focus'); }
    if (pref.fondo && !isPlaying(pref.fondo)) { toggleSound(pref.fondo); fondoMio.current = pref.fondo; } setPassi(seq);
  };
  const avvia = () => wh && !pref.letto ? setAvviso(true) : via();
  const fine = (sec: number, tutta: boolean) => {
    setPassi(null); spegni(); if (tutta) { chime(); festa(innerWidth / 2, innerHeight * .4, 60); }
    if (sec >= 60) { upd('settings', x => ({ ...x, medi: [...(x.medi || []), { d: today(), ts: Date.now(), s: sec, k: r.id }].slice(-3000) })); toast(`Hai meditato ${fmtMin(sec / 60)}. Resta fermo ancora un momento.`, true); }
    else toast('Meno di un minuto: non l\'ho salvata');
  };
  const m = s.settings.medi || [], sett = range(mondayOf(today()), addDays(mondayOf(today()), 6)), somma = (l: typeof m) => fmtMin(l.reduce((a, x) => a + x.s, 0) / 60);
  const giorni = new Set(m.map(x => x.d)); let serie = 0; for (let d = giorni.has(today()) ? today() : addDays(today(), -1); giorni.has(d); d = addDays(d, -1)) serie++;
  const lato = Math.round(Math.min(270, innerWidth * .66));
  /** sul telefono l'elenco sta sotto la sfera: dopo la scelta si torna su, dove si imposta e si parte */
  const scegli = (id: string) => { zitto(); set({ id }); if (innerWidth <= 1100) setTimeout(() => su.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }), 60); };
  return <div className="page medip">
    <div className="row" style={{ marginBottom: 6 }}><button className="btn sm" onClick={() => nav.go('dash')}><ChevronLeft size={15} />Dashboard</button></div>
    <H1 ic={Flower2}>Mindfulness</H1><p className="sub">Scegli una meditazione o un respiro e impostalo sotto la sfera. La «i» ti spiega come si fa.</p>
    <div className="dash">
      <div className="hero" ref={su}>
        <Vasca size={lato} frac={.58} caldo><div className="big" style={{ fontSize: Math.round(lato * .19) }}>{Math.round(lungo(seq) / 60) || 1}:00</div><div className="mut">{r.n}</div></Vasca>
        <div className="durata"><div className="row" style={{ justifyContent: 'center', gap: 8 }}><button className="ib" aria-label="Un minuto in meno" onClick={() => set({ min: { ...pref.min, [r.id]: Math.max(1, min - 1) } })}>−</button>
          <label className="row" style={{ gap: 6 }}><input className="inp" type="number" min="1" max="60" style={{ width: 74, textAlign: 'center' }} value={min} aria-label="Durata in minuti" onChange={e => set({ min: { ...pref.min, [r.id]: Math.max(1, Math.min(60, Math.round(+e.target.value) || 1)) } })} />minuti</label>
          <button className="ib" aria-label="Un minuto in più" onClick={() => set({ min: { ...pref.min, [r.id]: Math.min(60, min + 1) } })}>+</button></div>
          <div className="row" style={{ justifyContent: 'center', gap: 6 }}>{[3, 5, 10, 15, 20].map(n => <button key={n} className={'btn sm' + (n === min ? ' w' : '')} onClick={() => set({ min: { ...pref.min, [r.id]: n } })}>{n}m</button>)}</div>
          {wh && <div className="f mchiede">Pausa senz'aria<div className="seg"><button className={pref.intensa ? '' : 'on'} aria-pressed={!pref.intensa} onClick={() => set({ intensa: false })}>Dolce<small>20, 30, 40 s</small></button><button className={pref.intensa ? 'on' : ''} aria-pressed={pref.intensa} onClick={() => set({ intensa: true })}>Classica<small>30, 60, 90 s</small></button></div></div>}
          {r.id === 'corpo' && <div className="f mchiede">Rintocco quando cambia zona<div className="seg"><button className={pref.suono ? 'on' : ''} aria-pressed={pref.suono} onClick={() => set({ suono: true })}>Acceso</button><button className={pref.suono ? '' : 'on'} aria-pressed={!pref.suono} onClick={() => set({ suono: false })}>Spento</button></div></div>}</div>
        {wh && <p className="dim" style={{ margin: 0 }}>{giri} {giri === 1 ? 'giro' : 'giri'} completi, circa {Math.round(lungo(seq) / 60)} minuti.</p>}
        <button className="btn w grande" onClick={avvia}><Play size={18} fill="currentColor" />Inizia</button>
        <div className="card stack mimp"><div className="ch" style={{ margin: 0 }}><SlidersHorizontal size={18} /><h2>Imposta: {r.n}</h2></div>
          <Suoni r={r} pref={pref} set={set} fondo={fondo} prova={prova} />
          {!r.med && <div className="f">Movimento della sfera<div className="seg" style={{ alignSelf: 'flex-start' }}>{MOV.map(([k, l]) => <button key={k} className={pref.mov === k ? 'on' : ''} onClick={() => set({ mov: k })}>{l}</button>)}</div></div>}</div>
        <p className="oggi"><span><b>{somma(m.filter(x => x.d === today()))}</b> oggi</span><span><b>{somma(m.filter(x => sett.includes(x.d)))}</b> questa settimana</span><span>serie <b>{serie}</b> {serie === 1 ? 'giorno' : 'giorni'}</span></p>
      </div>
      <div className="stack" style={{ gap: 16 }}>
        <div className="resps" role="radiogroup" aria-label="Meditazioni e respiri">{RESP.map((x, i) => <React.Fragment key={x.id}>{i === 0 && <b className="respt">Meditazioni</b>}{i === 2 && <b className="respt">Respiri</b>}<div className="respw"><button role="radio" aria-checked={x.id === r.id} className={'respb' + (x.id === r.id ? ' on' : '')} onClick={() => scegli(x.id)}><x.ic size={20} /><span><b>{x.n}</b><small>{x.per}</small><small className="rit">{x.ritmo}</small></span></button>
          <button className="respi" aria-label={'Come si fa: ' + x.n} data-tip="Come si fa" onClick={() => setInfo(x)}><Info size={24} /></button></div></React.Fragment>)}</div>
      </div>
    </div>
    {passi && <Sessione r={r} passi={passi} pref={pref} set={set} fondo={fondo} onFine={fine} />}
    {info && <Modal title={info.n} sub={info.per} onClose={() => setInfo(null)}>{info.id === 'wimhof' && <div className="avvm"><TriangleAlert size={18} /><ul>{AVVISO.map(x => <li key={x}>{x}</li>)}</ul></div>}
      <b>Come si fa</b><ol className="passim">{info.come.map(x => <li key={x}>{x}</li>)}</ol><b>Consigli</b><ul className="passim">{info.consigli.map(x => <li key={x}>{x}</li>)}</ul>
      <div className="acts"><button className="btn ghost" onClick={() => setInfo(null)}>Chiudi</button>{info.id !== r.id && <button className="btn w" onClick={() => { scegli(info.id); setInfo(null); }}>Scelgo questo</button>}</div></Modal>}
    {avviso && <Modal title="Prima di cominciare Wim Hof" sub="È una respirazione forte. Leggi queste tre righe." onClose={() => setAvviso(false)}><div className="avvm"><TriangleAlert size={18} /><ul>{AVVISO.map(x => <li key={x}>{x}</li>)}</ul></div>
      <div className="acts"><button className="btn ghost" onClick={() => { setAvviso(false); set({ id: 'coerente' }); }}>Scelgo una più dolce</button><button className="btn w" onClick={() => { setAvviso(false); set({ letto: true }); via(); }}>Ho letto, inizia</button></div></Modal>}
  </div>;
}
