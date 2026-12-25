import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Save, Pill, NotebookPen, Wrench } from 'lucide-react';
import { T, F, prima, dedotte, doseUnica, daPrendere, tScrivi, tSegna, tSvuota, schema, campi, unita, numero, useStore, ymd, parse, addDays, today, dayLabel, cap, Campo, Sez } from './lib';
import { toast, H1 } from './ui';
import { Costruttore, Inizio, ICO } from './costruisci';

const DEEP = ['Se potessi modificare una sola abitudine, quale sceglieresti e perché?', 'Cosa ti ha dato energia oggi, e cosa te l\'ha tolta?', 'Quale pensiero è tornato più volte? Cosa ti dice?', 'Cosa hai evitato oggi, e cosa sarebbe successo se lo avessi affrontato?', 'In quale momento ti sei sentito più te stesso?', 'Cosa diresti a un amico che ha vissuto la tua stessa giornata?', 'Quale piccola azione domani renderebbe la giornata migliore?', 'Cosa stai cercando negli altri che potresti darti da solo?', 'Quando hai agito per abitudine e quando per scelta?', 'Di cosa sei grato oggi, anche di piccolo?'];
/* La domanda del giorno: escono tutte, in ordine sparso, prima che una si ripeta. */
const DOMANDE = ['Cosa ti ha fatto sorridere oggi?', 'Se oggi avesse un titolo, quale sarebbe?', 'Qual è stata la decisione più difficile della giornata?', 'Cosa rifaresti identico?', 'Cosa faresti in modo diverso, potendo tornare a stamattina?', 'Chi ti ha fatto stare bene, e come?', 'Quale conversazione ti è rimasta in testa?', 'Di cosa sei orgoglioso, anche se nessuno l\'ha notato?', 'Quando hai perso la pazienza, e cosa c\'era sotto?', 'Cosa hai imparato che ieri non sapevi?', 'Quale paura ti ha frenato?', 'A cosa hai detto sì volendo dire no?', 'A cosa hai detto no, e hai fatto bene?', 'Cosa ti ha sorpreso di te?', 'Quale momento vorresti ricordare tra un anno?', 'Dove è finita la maggior parte della tua attenzione?', 'Cosa ti è pesato di più, e potevi evitarlo?', 'Quando ti sei sentito davvero presente?', 'Cosa stai rimandando da troppo tempo?', 'Qual è il primo passo, piccolissimo, per quella cosa?', 'Di quale persona ti è venuta nostalgia?', 'Cosa ti serve adesso e non hai chiesto a nessuno?', 'Quale tua qualità ti ha aiutato oggi?', 'Quale tuo difetto si è fatto sentire?', 'Cosa ti direbbe di oggi la persona che vuoi diventare?', 'Cosa direbbe di oggi il te di dieci anni fa?', 'Quale regola che ti sei dato non ti serve più?', 'Quando ti sei paragonato a qualcun altro? Era giusto?', 'Cosa hai fatto solo per piacere agli altri?', 'Cosa hai fatto solo per te?', 'Quale luogo ti ha fatto bene?', 'Quale suono, odore o sapore di oggi ti è rimasto?', 'Cosa ti ha fatto arrabbiare, e cosa dice di ciò che per te conta?', 'A chi devi un grazie?', 'A chi devi delle scuse, anche piccole?', 'Cosa puoi perdonarti oggi?', 'Quale notizia o idea ti ha acceso la curiosità?', 'Se avessi avuto due ore in più, come le avresti usate?', 'Cosa toglieresti dalle tue giornate per stare meglio?', 'Cosa aggiungeresti?', 'Quale progetto ti entusiasma di più in questo momento?', 'Cosa ti ha dato la sensazione di andare avanti?', 'Cosa ti ha dato la sensazione di girare in tondo?', 'Quale emozione hai cercato di non sentire?', 'Come tratti il tuo corpo in questi giorni?', 'Cosa ti rilassa davvero, e quando l\'hai fatto l\'ultima volta?', 'Quale rischio valeva la pena correre?', 'Di cosa hai parlato troppo, e di cosa troppo poco?', 'Quale complimento hai ricevuto o fatto?', 'Cosa daresti per scontato, se non ci pensassi?', 'Quale problema di oggi tra un mese non conterà più?', 'E quale invece conterà ancora?', 'Quando ti sei sentito libero?', 'Quando ti sei sentito in gabbia?', 'Cosa vorresti che qualcuno ti chiedesse?', 'Quale piccola gioia puoi prepararti per domani?', 'Cosa ti ha insegnato un errore recente?', 'Se la tua energia fosse il meteo, che tempo faceva oggi?', 'Cosa vuoi lasciare qui e non portare a domani?', 'Quale domanda ti stai facendo senza trovare risposta?'];
const mischia = (seme: number) => { const l = DOMANDE.map((_, i) => i); let x = (seme + 1) * 2654435761 >>> 0; const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x; }; for (let i = l.length - 1; i > 0; i--) { const j = r() % (i + 1);[l[i], l[j]] = [l[j], l[i]]; } return l; };
/** Dipende solo dalla data: resta la stessa per tutta la giornata e su ogni dispositivo. */
export const domanda = (date: string) => { const [a, m, g] = date.split('-').map(Number), n = Math.floor(Date.UTC(a, m - 1, g) / 864e5), giro = Math.floor(n / DOMANDE.length), l = mischia(giro), prima = mischia(giro - 1); if (l[0] === prima[prima.length - 1]) [l[0], l[1]] = [l[1], l[0]]; return DOMANDE[l[n % DOMANDE.length]]; };
type Fd = any;
/* Le voci di prima di «Costruisci tracker» vengono dai dati di chi le usava (`prima` in lib.ts). I farmaci hanno due serie di campi: quelli senza prefisso parlano del giorno prima. */
const IERI = (): Fd[] => prima()?.ieri || [];
const OGGI = (): Fd[] => IERI().map(f => ({ ...f, k: 'oggi_' + f.k, base: f.k, dose: prima()?.dose?.[f.k] }));
const S = (): Fd[] => (prima()?.sez || []).map(s => s.id === 'farmaci' ? { ...s, f: OGGI() } : s);
export const deepQ = (date: string) => { const d = parse(date); const doy = Math.floor((+d - +new Date(d.getFullYear(), 0, 0)) / 864e5); return DEEP[doy % DEEP.length]; };
const filled = (v: any) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length);
const pieno = (d: any, f: Fd) => f.ty === 'med' ? !!d[f.k + '_ok'] || filled(d[f.k + '_mg']) : filled(d[f.k]);
/** la domanda sopra un campo di testo; quella del giorno resta quella a cui hai risposto davvero */
const chiede = (f: Fd, d: any, date: string) => f.deep ? deepQ(date) : f.dom ? d.q11_q || domanda(date) : f.h;
/** i farmaci da mostrare per la giornata `g` in cui si prendono: con la dose unica restano solo quelli giusti,
 *  ma un campo già compilato resta sempre visibile. La dose unica ha una sua «ultima dose», così non riprende quella vecchia. */
const perGiorno = (l: Fd[], g: string, d: any): Fd[] => { const u = prima()?.unica; return l.filter(f => f.ty !== 'med' || daPrendere(f.base || f.k, g) || pieno(d, f))
  .map(f => u && (f.base || f.k) === u.resta && doseUnica(g) ? { ...f, l: u.l, base: u.base } : f); };
/* ---------- nota Markdown dei giorni di prima di «Costruisci tracker»: identica a com'era ---------- */
function trackerMdVecchio(date: string) {
  const d = T.days[date] || {}, MEDS = IERI().filter(f => f.ty === 'med').map(f => f.k); const v = (k: string) => filled(d[k]) ? d[k] : '';
  const L = ['---', 'data: ' + date, 'giorno: ' + parse(date).toLocaleDateString('it-IT', { weekday: 'long' }), 'tipo: tracker-giornaliero', 'tags: [tracker, diario]'];
  if (filled(d.umore)) L.push(`umore: ${d.umore}`);
  if (filled(d.energia)) L.push(`energia: ${d.energia}`);
  if (filled(d.dolore)) L.push(`dolore: ${d.dolore}`);
  const testa = (pre: string, dopo: string) => (prima()?.testa || []).forEach(([k, m]) => { const x = d[pre + k], y = d[pre + k + '_qta'];
    if (m === 'sn') { if (filled(x)) L.push(`${k}${dopo}: ${x === 'si' ? 'si' : 'no'}`); return; }
    if (x === 'si') { const q = parseFloat(y); L.push(`${k}_qta${dopo}: ${filled(y) ? (isNaN(q) ? `"${String(y).replace(/"/g, '\\"')}"` : q) : 1}`); } });
  testa('', '');
  if (filled(d.attivita_fisica_ore)) L.push(`attivita_fisica_ore: ${d.attivita_fisica_ore}`);
  if (MEDS.some(k => filled(d[k + '_ok']))) L.push(`farmaci_ok: ${MEDS.every(k => d[k + '_ok'] || !daPrendere(k, addDays(date, -1)))}`);
  // stessi dati per oggi: le proprietà qui sopra, come nelle note vecchie, parlano di ieri
  testa('oggi_', '_oggi');
  if (MEDS.some(k => filled(d['oggi_' + k + '_ok']))) L.push(`farmaci_ok_oggi: ${MEDS.every(k => !!d['oggi_' + k + '_ok'] || !daPrendere(k, date))}`);
  L.push('collegamenti:', '---', '', '# 📝 Tracker ' + parse(date).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), '');
  const line = (l: string, x: any) => L.push('- **' + l + ':** ' + x);
  if (!prima()) dedotte().filter(c => piena(d, c)).forEach(c => line(c.l, testo(d, c)));
  S().flatMap(s => s.id === 'farmaci' ? [{ ...s, t: 'Farmaci di oggi', f: perGiorno(OGGI(), date, d) }, { ...s, t: 'Farmaci di ieri', f: perGiorno(IERI(), addDays(date, -1), d) }] : [s]).forEach((s: Fd) => {
    if (s.id === 'diario') { L.push('', '## ✍️ ' + s.t); s.f.forEach((f: Fd) => { const x = v(f.k); if (!x) return; L.push('', '### ' + f.l, '> ' + chiede(f, d, date), '', x); }); return; }
    L.push('', '## ' + s.t);
    const fs: Fd[] = []; s.f.forEach((f: Fd) => f.ty === 'pair' ? fs.push(...f.p) : fs.push(f));
    fs.forEach(f => {
      if (f.ty === 'med') { const ok = d[f.k + '_ok'], mg = v(f.k + '_mg'), ora = v(f.k + '_ora'); line(f.l, ok || mg || ora ? (mg ? mg + ' mg' : '✓') + (ora ? ' alle ' + ora : '') : '—'); return; }
      if (f.ty === 'yn') { const x = v(f.k); line(f.l, x === 'si' ? 'Sì' + (v(f.k + '_qta') ? ' — ' + v(f.k + '_qta') : '') : x === 'no' ? 'No' : '—'); return; }
      if (f.ty === 'tags') { if (filled(d[f.k])) line(f.l, d[f.k].join(', ')); return; }
      if (f.se && !(+d[f.se] > 0)) return;
      let x = v(f.k); if (f.ty === 'scale' && x !== '') x += '/10'; if (f.ty === 'one' && x) x = (f.o.find((o: any) => o[0] === x) || [, x])[1];
      if (f.ty === 'text' && !x) return; line(f.l, x === '' ? '—' : x);
    });
  });
  L.push('', '---', '*Tieni separato quello che è successo da come lo interpreti. Se due cose capitano insieme, non è detto che una causi l\'altra.*', '');
  return L.join('\n');
}


/* ---------- le voci di prima, nel formato nuovo: servono da modello e per leggere i giorni vecchi ---------- */
const conv = (f: Fd): Campo => {
  const c: Campo = { k: f.k, ty: f.deep ? 'deep' : f.dom ? 'dom' : f.ty, l: f.deep ? 'Domanda di approfondimento' : f.dom ? 'Domanda del giorno' : f.l.replace(/^\d · /, '') };
  if (f.ty === 'scale') { c.mn = 0; c.mx = 10; } if (f.ty === 'num') { c.st = f.st; c.mx = f.mx; if (/ore\)?$/.test(f.l) || f.k === 'sonno_ore') { c.u = 'ore'; c.l = f.l.replace(' (ore)', ''); } if (/litri/.test(f.l)) { c.u = 'litri'; c.l = 'Acqua'; } }
  if (f.bad) c.bad = true; if (f.ph) c.ph = f.ph; if (f.h) c.h = f.h; if (f.q) c.q = f.q; if (f.o) c.o = f.o.map((x: any) => Array.isArray(x) ? x : [x, x]); if (f.dose) c.dose = f.dose; if (f.base) c.base = f.base;
  if (f.se) c.se = f.se; return c;
};
/** le voci di prima come sezioni, con le stesse chiavi: i giorni già scritti si vedono tali e quali */
export const primaDi = (): Sez[] => prima() ? S().map(s => ({ id: s.id, t: s.t, ic: s.ic, c: s.c, note: s.note, wide: s.wide,
  f: (s.id === 'farmaci' ? perGiorno(s.f, today(), {}) : s.f.flatMap((f: Fd) => f.ty === 'pair' ? f.p : [f])).map(conv) })) : [{ id: 'prima', t: 'Voci di prima', ic: 'penna', c: 'note', f: dedotte().filter(c => !/\(giorno prima\)$/.test(c.l)) }];
let vec: { p: any; l: Campo[] } | undefined;
const VECCHIE = (): Campo[] => { const p = prima(); if (!p) return dedotte(); if (vec?.p !== p) vec = { p, l: [...S().flatMap(s => s.f.flatMap((f: Fd) => f.ty === 'pair' ? f.p : [f])).map(conv), ...IERI().map(f => ({ ...conv(f), l: f.l + ' (giorno prima)' }))] }; return vec.l; };

/* ---------- leggere una voce ---------- */
export const piena = (d: any, c: Campo) => c.ty === 'med' ? !!d[c.k + '_ok'] || filled(d[c.k + '_mg']) : c.ty === 'chk' ? d[c.k] !== undefined : c.ty === 'arco' ? filled(d[c.k + '_da']) || filled(d[c.k + '_a']) : c.ty !== 'info' && filled(d[c.k]);
const visibile = (d: any, c: Campo, g: string) => piena(d, c) || ((!c.gg?.length || c.gg.includes(parse(g).getDay())) && (!c.se || (filled(d[c.se]) && d[c.se] !== 'no' && d[c.se] !== false && +d[c.se] !== 0)));
/** le voci di una sezione aperta nel giorno `g`, ognuna col giorno a cui appartiene: i farmaci «di ieri» si scrivono nel giorno prima, dove sono stati presi */
const vociDi = (s: Sez, g: string): { c: Campo; g: string }[] => { const ieri = addDays(g, -1), gg = s.far === 'ieri' ? [ieri] : s.far === 'due' ? [g, ieri] : [g];
  return [...s.f.filter(c => c.ty !== 'med').map(c => ({ c, g })), ...gg.flatMap(x => s.f.filter(c => c.ty === 'med').map(c => ({ c, g: x })))].filter(v => visibile(T.days[v.g] || {}, v.c, v.g)); };
const giornoFar = (g: string) => g === today() ? 'Presi oggi' : g === addDays(today(), -1) ? 'Presi ieri' : 'Presi ' + dayLabel(g, { weekday: 'long', day: 'numeric', month: 'long' });
/** l'ultima quantità scritta per quel farmaco prima del giorno `g`, e a che ora */
const ultimaDose = (k: string, g: string, dal = ''): { mg: string; ora?: string } | undefined => { for (let i = 1; i <= 400; i++) { const x = addDays(g, -i); if (x < dal) return; const d = T.days[x]; if (d && filled(d[k + '_mg'])) return { mg: String(d[k + '_mg']), ora: d[k + '_ora'] }; } };
/** cosa suggerire: vince l'ultima quantità scritta, poi la dose di partenza. Per le voci di prima la dose fissata vale più di quelle scritte in precedenza (`doseDal`) */
const consiglio = (c: Campo, g: string | null): { mg?: string; ora?: string; fissa?: boolean } => { if (!g) return { mg: c.dose }; const u = ultimaDose(c.k, g, c.dose && !c.k.startsWith('v_') ? prima()?.doseDal || '' : ''); return u || { ...(c.k.startsWith('v_') ? {} : T.settings.last?.[c.base || c.k]), ...(c.dose && { mg: c.dose, fissa: true }) }; };
const FACCE = ['😞', '🙁', '😐', '🙂', '😄'];
export const testo = (d: any, c: Campo): string => {
  const v = d[c.k]; if (!piena(d, c)) return '';
  switch (c.ty) {
    case 'med': return (d[c.k + '_mg'] ? d[c.k + '_mg'] + ' mg' : '✓') + (d[c.k + '_ora'] ? ' alle ' + d[c.k + '_ora'] : '');
    case 'yn': return v === 'si' ? 'Sì' + (d[c.k + '_qta'] ? ' — ' + d[c.k + '_qta'] : '') : 'No';
    case 'chk': return v ? 'Sì' : 'No';
    case 'tags': return [].concat(v).join(', ');
    case 'one': return c.o?.find(o => o[0] === v)?.[1] || String(v);
    case 'facce': return FACCE[+v - 1] + ' ' + v + '/5';
    case 'arco': return `${d[c.k + '_da'] || '?'}–${d[c.k + '_a'] || '?'}` + (filled(v) ? ` (${String(v).replace('.', ',')} ore)` : '');
    default: return v + unita(c);
  }
};
const chiedeN = (c: Campo, d: any, g: string) => c.ty === 'deep' ? deepQ(g) : c.ty === 'dom' ? d[c.k + '_q'] || domanda(g) : c.h || '';
/** quello che c'è scritto quel giorno ma non sta più nel tuo Tracker: resta leggibile */
const fuori = (d: any): { c: Campo; x: string }[] => { const mie = new Set(campi().map(c => c.k)), arch = [...(schema()?.arch || []), ...VECCHIE()], visti = new Set<string>(); return arch.filter(c => !mie.has(c.k) && !visti.has(c.k) && visti.add(c.k) && piena(d, c)).map(c => ({ c, x: testo(d, c) })); };
/** le voci scritte almeno una volta in quei giorni, prima quelle del Tracker di oggi: sono le colonne del foglio di calcolo */
export const colonneTracker = (days: string[]) => { const visti = new Set<string>(); return [...campi(), ...(schema()?.arch || []), ...VECCHIE()].filter(c => !visti.has(c.k) && visti.add(c.k) && days.some(d => piena(T.days[d], c))); };
const chiaveMd = (c: Campo) => /^[a-z_]+$/.test(c.k) && !/^v_/.test(c.k) ? c.k.replace(/^oggi_/, '') : c.l.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || c.k;

export function trackerMd(date: string) {
  tSvuota(); const sc = schema(); if (!sc || (date < sc.dal && !Object.keys(T.days[date] || {}).some(x => x.startsWith('v_')))) return trackerMdVecchio(date);
  const d = T.days[date] || {}, L = ['---', 'data: ' + date, 'giorno: ' + parse(date).toLocaleDateString('it-IT', { weekday: 'long' }), 'tipo: tracker-giornaliero', 'tags: [tracker, diario]'], usate = new Set(['data', 'giorno', 'tipo', 'tags', 'collegamenti']);
  campi().forEach(c => { const n = ['scale', 'num', 'stelle', 'facce', 'perc', 'arco'].includes(c.ty) ? numero(d[c.k]) : c.ty === 'yn' && filled(d[c.k]) ? (d[c.k] === 'si' ? 'si' : 'no') : c.ty === 'chk' && d[c.k] !== undefined ? !!d[c.k] : undefined, k = chiaveMd(c); if (n === undefined || usate.has(k)) return; usate.add(k); L.push(`${k}: ${n}`); });
  const med = sc.sez.flatMap(s => vociDi(s, date)).filter(x => x.c.ty === 'med'), gd = (g: string) => T.days[g] || {}; if (med.some(x => piena(gd(x.g), x.c))) L.push('farmaci_ok: ' + med.every(x => gd(x.g)[x.c.k + '_ok']));
  L.push('collegamenti:', '---', '', '# 📝 Tracker ' + parse(date).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  sc.sez.forEach(s => { const v = s.f.filter(c => piena(d, c)), ier = vociDi(s, date).filter(x => x.g !== date && piena(gd(x.g), x.c)); if (!v.length && !ier.length) return; L.push('', '## ' + s.t);
    v.forEach(c => { if (['long', 'dom', 'deep'].includes(c.ty)) { const q = chiedeN(c, d, date); L.push('', '### ' + c.l, ...(q ? ['> ' + q, ''] : []), d[c.k], ''); } else L.push(`- **${c.l}:** ${testo(d, c)}`); }); ier.forEach(x => L.push(`- **${x.c.l} (giorno prima):** ${testo(gd(x.g), x.c)}`)); });
  const f = fuori(d); if (f.length) L.push('', '## Altre voci', ...f.map(x => `- **${x.c.l}:** ${x.x.replace(/\n+/g, ' ')}`));
  return L.join('\n') + '\n';
}

/* ---------- una voce sullo schermo: tiene lei quello che scrivi, così il resto della pagina non si ridisegna a ogni lettera ---------- */
function useVoce(g: string | null, k: string, es?: Record<string, any>) {
  useStore(); const sv = g ? T.days[g]?.[k] : es?.[k], [v, setV] = useState<any>(sv), ult = useRef<any>(sv);
  if (g && sv !== ult.current) { ult.current = sv; setV(sv); }
  return [v, (x: any, ms = 600) => { if (x === '') x = undefined; ult.current = x; setV(x); if (g) tScrivi(g, k, x, ms); }] as const;
}
/** alto quanto il testo. Cresce soltanto mentre scrivi: se si rimpicciolisse a ogni lettera la pagina salterebbe */
function Area({ v, onChange, l }: { v: string; onChange: (x: string) => void; l: string }) {
  const r = useRef<HTMLTextAreaElement>(null), cresci = () => { const e = r.current; if (e && e.scrollHeight > e.clientHeight + 2) e.style.height = e.scrollHeight + 2 + 'px'; };
  useEffect(cresci, [v]);
  return <textarea ref={r} className="inp area" rows={3} value={v} aria-label={l} onChange={e => onChange(e.target.value)} />;
}
const TAP = 60; // un tocco si salva subito
export const Voce = memo(function Voce({ c, g, es }: { c: Campo; /** null = anteprima, non salva niente */ g: string | null; /** valori finti per l'anteprima */ es?: Record<string, any> }) {
  const [v, set] = useVoce(g, c.k, es), [x1, set1] = useVoce(g, c.k + (c.ty === 'med' ? '_mg' : c.ty === 'arco' ? '_da' : c.ty === 'yn' ? '_qta' : '_x'), es), [x2, set2] = useVoce(g, c.k + (c.ty === 'med' ? '_ora' : c.ty === 'arco' ? '_a' : '_y'), es), [ok, setOk] = useVoce(g, c.k + '_ok');
  const lab = (x?: any) => <div className="lab"><span>{c.l || 'Senza nome'}</span>{x != null && x !== '' && <b>{x}</b>}</div>, cls = 'fld' + (c.bad ? ' bad' : ''), aiuto = c.h && !['long', 'info'].includes(c.ty) ? <p className="dim aiutov">{c.h}</p> : null;
  const tasti = (a: number, b: number, f = (i: number) => String(i) as any) => <div className="scale" style={{ gridTemplateColumns: `repeat(${b - a + 1},minmax(0,1fr))` }}>{Array.from({ length: b - a + 1 }, (_, j) => j + a).map(i => <button key={i} type="button" className={filled(v) && +v === i ? 'on' : filled(v) && i < +v && c.ty !== 'facce' ? 'lo' : ''} aria-label={`${c.l} ${i}`} onClick={() => set(+v === i && filled(v) ? undefined : i, TAP)}>{f(i)}</button>)}</div>;
  switch (c.ty) {
    case 'info': return <div className={cls}><p className="mut" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{c.h || c.l}</p></div>;
    case 'chk': return <div className={cls}><button type="button" className="spv" aria-pressed={!!v} onClick={() => set(v ? undefined : true, TAP)}><span className={'chk' + (v ? ' on' : '')}>{v && '✓'}</span><span>{c.l || 'Senza nome'}</span></button>{aiuto}</div>;
    case 'scale': return <div className={cls}>{lab(filled(v) ? v + '/' + (c.mx ?? 10) : '–')}{tasti(c.mn ?? 1, c.mx ?? 10)}{aiuto}</div>;
    case 'stelle': return <div className={cls}>{lab(filled(v) ? v + '/5' : '–')}<div className="stv">{[1, 2, 3, 4, 5].map(i => <button key={i} type="button" className={+v >= i ? 'on' : ''} aria-label={`${c.l} ${i}`} onClick={() => set(+v === i ? undefined : i, TAP)}>★</button>)}</div>{aiuto}</div>;
    case 'facce': return <div className={cls}>{lab()}<div className="facce">{tasti(1, 5, i => FACCE[i - 1])}</div>{aiuto}</div>;
    case 'perc': return <div className={cls}>{lab(filled(v) ? v + '%' : '–')}<input type="range" min="0" max="100" step="5" value={v ?? 0} aria-label={c.l} style={{ width: '100%' }} onChange={e => set(+e.target.value, 250)} />{aiuto}</div>;
    case 'num': { const st = c.st || 1, mx = c.mx ?? 1e6, vai = (d: number) => set(Math.max(0, Math.min(mx, Math.round(((numero(v) || 0) + d) * 100) / 100)), TAP); return <div className={cls}>{lab(c.u)}<div className="step"><button type="button" className="ib" aria-label={'Meno, ' + c.l} onClick={() => vai(-st)}>−</button><input className="inp" inputMode="decimal" value={v ?? ''} placeholder="0" aria-label={c.l} onChange={e => set(e.target.value.replace(/[^\d.,]/g, ''))} /><button type="button" className="ib" aria-label={'Più, ' + c.l} onClick={() => vai(st)}>+</button></div>{aiuto}</div>; }
    case 'time': return <div className={cls}>{lab()}<div className="step"><input className="inp" type="time" value={v || ''} aria-label={c.l} onChange={e => set(e.target.value)} /><button type="button" className="btn sm" onClick={() => { const n = new Date(); set(String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'), TAP); }}>Adesso</button></div>{aiuto}</div>;
    case 'arco': { const conta = (a?: string, b?: string) => { if (!a || !b) return set(undefined); const m = (x: string) => +x.slice(0, 2) * 60 + +x.slice(3, 5), d = (m(b) - m(a) + 1440) % 1440; set(Math.round(d / 6) / 10); };
      return <div className={cls}>{lab(filled(v) ? String(v).replace('.', ',') + ' ore' : '')}<div className="step"><input className="inp" type="time" value={x1 || ''} aria-label={c.l + ', dalle'} onChange={e => { set1(e.target.value); conta(e.target.value, x2); }} /><span className="dim">–</span><input className="inp" type="time" value={x2 || ''} aria-label={c.l + ', alle'} onChange={e => { set2(e.target.value); conta(x1, e.target.value); }} /></div>{aiuto}</div>; }
    case 'text': return <div className={cls}>{lab()}<input className="inp" value={v || ''} placeholder={c.ph || ''} aria-label={c.l} onChange={e => set(e.target.value)} />{aiuto}</div>;
    case 'yn': return <div className={cls}>{lab()}<div className="row"><div className="opts">{[['no', 'No'], ['si', 'Sì']].map(([k, l]) => <button key={k} type="button" className={v === k ? 'on' : ''} onClick={() => set(v === k ? undefined : k, TAP)}>{l}</button>)}</div>{v === 'si' && c.ph && <input className="inp grow" style={{ minWidth: 120 }} value={x1 || ''} placeholder={c.ph} aria-label={c.l + ', dettaglio'} onChange={e => set1(e.target.value)} />}</div>{aiuto}</div>;
    case 'one': return <div className={cls}>{lab()}<div className="opts">{(c.o || []).map(([k, l]) => <button key={k} type="button" className={v === k ? 'on' : ''} onClick={() => set(v === k ? undefined : k, TAP)}>{l}</button>)}</div>{aiuto}</div>;
    case 'tags': { const a: string[] = Array.isArray(v) ? v : []; return <div className={cls}>{lab()}<div className="opts">{(c.o || []).map(([k, l]) => <button key={k} type="button" className={a.includes(k) ? 'on' : ''} onClick={() => { const n = a.includes(k) ? a.filter(y => y !== k) : [...a, k]; set(n.length ? n : undefined, TAP); }}>{l}</button>)}</div>{aiuto}</div>; }
    case 'med': { const lk = c.base || c.k, last = consiglio(c, g), ric = (s: string, x: string) => { if (!g || !x) return; ((T.settings.last ||= {})[lk] ||= {})[s] = x; tSegna('_settings'); };
      return <div className={'med ' + cls}><span style={{ fontWeight: 600 }}>{c.l || 'Senza nome'}{g && last.mg && !last.fissa && !filled(x1) && <small className="dim" style={{ display: 'block', fontWeight: 400 }}>Ultima volta: {last.mg} mg</small>}</span>
        <input className="inp" inputMode="decimal" value={x1 ?? ''} placeholder={last.mg ? last.mg + ' mg' : 'mg'} aria-label={c.l + ', mg'} onChange={e => { set1(e.target.value); ric('mg', e.target.value); if (e.target.value) setOk(true); }} />
        <input className="inp" type="time" value={x2 ?? ''} aria-label={c.l + ', ora'} onChange={e => { set2(e.target.value); ric('ora', e.target.value); if (e.target.value) setOk(true); }} />
        <button type="button" className={'chk' + (ok ? ' on' : '')} style={{ width: 40, height: 40 }} aria-label={c.l + ', preso'} aria-pressed={!!ok} onClick={() => { setOk(ok ? undefined : true, TAP); if (!ok) { if (!filled(x1) && last.mg) set1(last.mg, TAP); if (!filled(x2) && last.ora) set2(last.ora, TAP); } }}>✓</button></div>; }
    default: { const q = g ? chiedeN(c, T.days[g] || {}, g) : c.ty === 'long' ? c.h : 'Qui esce una domanda diversa ogni giorno.';
      return <div className="fld">{lab()}{q && <p className="dim" style={{ margin: '0 0 6px' }}>{q}</p>}{c.q && <details><summary>Domande guida</summary><p className="dim" style={{ margin: '0 0 8px' }}>{c.q}</p></details>}
        <Area v={v || ''} l={c.l} onChange={x => { if (g && c.ty === 'dom') { const d = T.days[g]; if (!x.trim()) tScrivi(g, c.k + '_q', undefined); else if (!d?.[c.k + '_q']) tScrivi(g, c.k + '_q', domanda(g)); } set(x); }} /></div>; }
  }
});

/* ---------- la pagina ---------- */
export const tracker = { cur: today(), costruisci: false };
const peso = (c: Campo) => ['long', 'dom', 'deep'].includes(c.ty) ? 3.2 : c.ty === 'tags' || c.ty === 'one' ? 1.6 : c.ty === 'chk' || c.ty === 'info' ? .7 : c.ty === 'med' ? .8 : 1.2;
const Riquadro = memo(function Riquadro({ s, g }: { s: Sez; g: string }) {
  useStore(); const v = vociDi(s, g), n = v.filter(x => x.c.ty !== 'info'), Ic = ICO[s.ic] || ICO.penna;
  return <section id={'s-' + s.id} className="card cat" style={{ '--c': `var(--s-${s.c})` } as React.CSSProperties}><div className="ch"><Ic size={18} /><h2>{s.t || 'Senza nome'}</h2><span className="r">{n.filter(x => piena(T.days[x.g] || {}, x.c)).length}/{n.length}</span></div>
    {s.note && <p className="dim" style={{ marginTop: -6 }}>{s.note}</p>}{v.map((x, i) => <React.Fragment key={x.c.k + x.g}>{s.far && x.c.ty === 'med' && (v[i - 1]?.c.ty !== 'med' || v[i - 1].g !== x.g) && <b className="farg">{giornoFar(x.g)}</b>}<Voce c={x.c} g={x.g} /></React.Fragment>)}{!v.length && <p className="dim" style={{ margin: 0 }}>Niente da compilare in questo giorno.</p>}</section>;
});
const larga = () => innerWidth > 900;
export const TrackerPage = memo(function TrackerPage({ onSave }: { onSave: (date: string) => void }) {
  useStore(); const [cur, setCurS] = useState(tracker.cur), [cos, setCos] = useState(tracker.costruisci), [due, setDue] = useState(larga); const sc = schema();
  useEffect(() => { tracker.costruisci = false; const f = () => setDue(larga()); addEventListener('resize', f); return () => { removeEventListener('resize', f); tSvuota(); }; }, []);
  // le sezioni si dividono tra due colonne una volta sola: scrivendo non si spostano più
  const col = useMemo(() => { const a: Sez[] = [], b: Sez[] = []; let pa = 0, pb = 0; (sc?.sez || []).filter(s => !s.wide).forEach(s => { const w = 1 + s.f.reduce((x, c) => x + peso(c) * (s.far === 'due' && c.ty === 'med' ? 2 : 1), 0); if (!due || pa <= pb) { a.push(s); pa += w; } else { b.push(s); pb += w; } }); return due ? [a, b] : [a]; }, [sc, due]);
  if (cos) return <Costruttore onClose={() => setCos(false)} />;
  if (!sc) return <Inizio onFatto={c => setCos(c)} />;
  const setCur = (d: string) => { tSvuota(); tracker.cur = d; setCurS(d); document.querySelector('.content')?.scrollTo({ top: 0 }); };
  const d = T.days[cur] || {}, tutti = campi(), v = sc.sez.flatMap(s => vociDi(s, cur)).filter(x => x.c.ty !== 'info'), n = v.filter(x => piena(T.days[x.g] || {}, x.c)).length, pct = Math.round(n / Math.max(1, v.length) * 100);
  const t = today(), title = cur === t ? 'Oggi' : cur === addDays(t, -1) ? 'Ieri' : cap(dayLabel(cur, { weekday: 'long', day: 'numeric', month: 'long' }));
  const guida = tutti.find(c => ['scale', 'stelle', 'facce', 'perc', 'num'].includes(c.ty)), hist = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13)), val = (g: string) => guida && numero(T.days[g]?.[guida.k]), top = Math.max(1, ...(guida?.ty === 'scale' ? [guida.mx ?? 10] : guida?.ty === 'perc' ? [100] : guida?.ty === 'num' ? hist.map(g => val(g) || 0) : [5]));
  const extra = fuori(d);
  return <div className="page">
    <div className="stack" style={{ gap: 14, marginBottom: 20 }}>
      <div className="row"><div className="grow"><H1 ic={NotebookPen}>{title}</H1></div>
        <button className="ib" aria-label="Giorno precedente" onClick={() => setCur(addDays(cur, -1))}><ChevronLeft size={18} /></button>
        <input className="inp" type="date" style={{ width: 170 }} value={cur} onChange={e => e.target.value && setCur(e.target.value)} aria-label="Data" />
        <button className="ib" aria-label="Giorno successivo" onClick={() => setCur(addDays(cur, 1))}><ChevronRight size={18} /></button>
        {cur !== t && <button className="btn sm" onClick={() => setCur(t)}>Oggi</button>}</div>
      <div className="row"><div className="bar grow"><i style={{ width: pct + '%' }} /></div><span className="dim" style={{ minWidth: 110, textAlign: 'right' }}>{n} di {v.length} compilate</span></div>
      <div className="row"><button className="btn sm" onClick={() => setCos(true)}><Wrench size={14} />Costruisci tracker</button><button className="btn sm w" onClick={() => { tSvuota(); onSave(cur); }}><Save size={14} />Salva</button></div>
      {guida && <div className="hist" aria-label={'Ultimi 14 giorni: ' + guida.l}>{hist.map(k => { const x = val(k); return <button key={k} className={(x !== undefined ? '' : 'none ') + (k === cur ? 'cur' : '')} data-tip={`${dayLabel(k)}: ${guida.l.toLowerCase()} ${x ?? '–'}`} onClick={() => setCur(k)}><span className="b" style={{ height: x !== undefined ? x / top * 60 + 4 : 3 }} />{parse(k).getDate()}</button>; })}</div>}
      {sc.sez.length > 1 && <nav className="jump">{sc.sez.map(s => <a key={s.id} href={'#s-' + s.id} className="btn sm tinta" style={{ textDecoration: 'none', flex: 'none', '--c': `var(--s-${s.c})` } as React.CSSProperties} onClick={e => { e.preventDefault(); document.getElementById('s-' + s.id)?.scrollIntoView({ behavior: 'smooth' }); }}>{s.t}</a>)}</nav>}
    </div>
    <div className="tcol">{col.map((l, i) => <div key={i}>{l.map(s => <Riquadro key={s.id} s={s} g={cur} />)}</div>)}</div>
    {sc.sez.filter(s => s.wide).map(s => <div key={s.id} style={{ marginTop: 16 }}><Riquadro s={s} g={cur} /></div>)}
    {!sc.sez.length && <div className="card"><p className="mut">Il tuo Tracker è vuoto.</p><button className="btn w" onClick={() => setCos(true)}><Wrench size={15} />Costruisci tracker</button></div>}
    {extra.length > 0 && <details className="card" style={{ marginTop: 16 }}><summary><b>Altre voci scritte in questo giorno ({extra.length})</b></summary><p className="dim">Non sono più nel tuo Tracker, ma i dati ci sono ancora. Se rimetti la voce da «Costruisci tracker», tornano al loro posto.</p><div className="stack" style={{ gap: 6 }}>{extra.map(({ c, x }) => <div key={c.k}><b>{c.l}:</b> <span style={{ whiteSpace: 'pre-wrap' }}>{x}</span></div>)}</div></details>}
  </div>;
});
export const pronte = () => primaDi();
export const archivio = () => VECCHIE();
