import React from 'react';
import { ChevronLeft, ChevronRight, Save, Award, Repeat, FolderKanban, ListChecks, BarChart3, NotebookPen, Star, TrendingUp, CalendarDays, Clock, Flag, Coffee, Flower2 } from 'lucide-react';
import { campi, F, T, useStore, today, addDays, ymd, parse, range, cap, dayLabel, fmtMin, activeDay, doneDays, quote, pctTxt, fatti, premi, conE, Project, mediaTracker, v1, statistiche, Stat, trk, andamento, andamentoMd, pauseIn } from './lib';
import { Bars, Line, Txt } from './ui';
import { Riquadro } from './progressi';

/* Resoconto di un mese («2026-12») o di un anno («2026»). Si calcola ogni volta dallo storico: qui non si salva niente. */
const DOW = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const eAnno = (k: string) => k.length === 4;
const estremi = (k: string): [string, string] => eAnno(k) ? [k + '-01-01', k + '-12-31'] : [k + '-01', ymd(new Date(+k.slice(0, 4), +k.slice(5), 0))];
export const nomePer = (k: string) => eAnno(k) ? k : cap(parse(k + '-01').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }));
/** come si chiama la nota da salvare, e il titolo che si legge nell'app: «monthly:2026-12», «Resoconto di dicembre 2026».
 *  I nomi dei file e delle cartelle in Obsidian restano quelli di sempre (`SUB` in lib.ts). */
export const tipoDi = (k: string) => (eAnno(k) ? 'yearly:' : 'monthly:') + k;
export const titoloDi = (k: string) => eAnno(k) ? 'Resoconto del ' + k : 'Resoconto di ' + nomePer(k).toLowerCase();
/** il periodo spostato di `n` mesi o anni */
export const sposta = (k: string, n: number) => eAnno(k) ? String(+k + n) : ymd(new Date(+k.slice(0, 4), +k.slice(5) - 1 + n, 1)).slice(0, 7);

function somme(days: string[]) {
  const set = new Set(days), ss = F.sessions.filter(s => set.has(s.date)), per = new Map<string, number>(); ss.forEach(s => per.set(s.date, (per.get(s.date) || 0) + s.sec));
  const fatte = F.tasks.flatMap(doneDays).filter(d => set.has(d));
  return { sec: ss.reduce((a, s) => a + s.sec, 0), sessioni: ss.length, pausa: pauseIn(days).sec, giorni: [...per.values()].filter(Boolean).length, fatte, per };
}
export function resoconto(k: string) {
  const [da, a] = estremi(k), fine = a > today() ? today() : a, days = da > today() ? [] : range(da, fine), n = somme(days);
  // il periodo prima, fermo allo stesso punto: un mese a metà si confronta con la prima metà di quello prima
  const [pda, pa] = estremi(sposta(k, -1)), pf = a > today() ? addDays(pda, days.length - 1) : pa, p = somme(range(pda, pf < pa ? pf : pa));
  const top = [...n.per].sort((x, y) => y[1] - x[1])[0];
  const dow = DOW.map((nome, i) => { const g = [...n.per].filter(([d]) => parse(d).getDay() === i), tot = g.reduce((s, [, v]) => s + v, 0); return { nome, tot, media: g.length ? tot / g.length : 0 }; }).filter(x => x.tot).sort((x, y) => y.tot - x.tot)[0];
  let serie = 0, cur = 0; days.forEach(d => { cur = activeDay(d) ? cur + 1 : 0; serie = Math.max(serie, cur); });
  const pezzo = (l: string, tip: string, g: string[]) => ({ l, tip, sec: g.reduce((s, d) => s + (n.per.get(d) || 0), 0), fatte: n.fatte.filter(d => g.includes(d)).length });
  const pezzi = eAnno(k) ? Array.from({ length: 12 }, (_, i) => { const m = `${k}-${String(i + 1).padStart(2, '0')}`, dt = parse(m + '-01'); return pezzo(cap(dt.toLocaleDateString('it-IT', { month: 'short' })), cap(dt.toLocaleDateString('it-IT', { month: 'long' })), days.filter(d => d.startsWith(m))); })
    : range(da, a).map(d => pezzo(String(parse(d).getDate()), dayLabel(d), [d]));
  const abit = F.habits.map(h => { const g = days.filter(d => h.days.includes(d)); let m = 0, c = 0; days.forEach(d => { c = h.days.includes(d) ? c + 1 : 0; m = Math.max(m, c); }); return { h, giorni: g.length, serie: m }; }).filter(x => x.giorni).sort((x, y) => y.giorni - x.giorni);
  const trk = mediaTracker(days);
  return { k, days, ...n, prima: p, haPrima: p.sec > 0 || p.fatte.length > 0, inCorso: a >= today(), top, dow, serie, pezzi, mesTop: [...pezzi].sort((x, y) => y.sec - x.sec)[0], progetti: quote(days, 'progetto'), attivita: fatti(days, true).filter(v => !v.abit || v.lavoro).slice(0, 10), abit, premi: premi(days), trk, stat: statistiche(days, ['medie']), vuoto: !n.sec && !n.fatte.length && !abit.length && !trk.length };
}
type R = ReturnType<typeof resoconto>;
const diff = (a: number, b: number) => b ? `${a >= b ? '+' : ''}${Math.round((a - b) / b * 100)}%` : '';
const righe = (r: R): [string, string, string][] => [
  ['Ore di focus', fmtMin(r.sec / 60), r.haPrima ? diff(r.sec, r.prima.sec) : ''], ['Sessioni', String(r.sessioni), r.haPrima ? diff(r.sessioni, r.prima.sessioni) : ''],
  ['Attività completate', String(r.fatte.length), r.haPrima ? diff(r.fatte.length, r.prima.fatte.length) : ''], ['Giorni lavorati', `${r.giorni} su ${r.days.length}`, r.haPrima ? diff(r.giorni, r.prima.giorni) : ''],
  ['Media in un giorno lavorato', fmtMin(r.giorni ? r.sec / r.giorni / 60 : 0), ''], ['Serie più lunga', r.serie + (r.serie === 1 ? ' giorno' : ' giorni'), '']];
/** fin dove si colora la casellina, dove c'è una proporzione */
const quota = (r: R, l: string): { p?: number; di?: string } => { const g = F.settings.goalMin * 60, n = r.days.length;
  return l === 'Ore di focus' ? { p: r.sec / (g * n), di: `dell'obiettivo del periodo (${fmtMin(g * n / 60)})` } : l === 'Giorni lavorati' ? { p: r.giorni / n, di: 'dei giorni' } : l.startsWith('Media') ? { p: r.giorni ? r.sec / r.giorni / g : 0, di: "dell'obiettivo del giorno" } : l.startsWith('Serie') ? { p: r.serie / n, di: 'dei giorni del periodo' } : {}; };
const record = (r: R) => [
  r.top && r.top[1] ? `Il giorno migliore: ${dayLabel(r.top[0], { weekday: 'long', day: 'numeric', month: 'long' })}, con ${fmtMin(r.top[1] / 60)} di focus.` : '',
  eAnno(r.k) && r.mesTop?.sec ? `Il mese migliore: ${r.mesTop.tip.toLowerCase()}, con ${fmtMin(r.mesTop.sec / 60)}.` : '',
  r.dow ? `Il giorno della settimana in cui lavori di più: ${r.dow.nome}, in media ${fmtMin(r.dow.media / 60)} quando lavori.` : ''].filter(Boolean);

export function resocontoMd(k: string) {
  const r = resoconto(k), anno = eAnno(k), L = ['---', `${anno ? 'anno' : 'mese'}: "${k}"`, `tipo: ${anno ? 'yearly' : 'monthly'}-review`, `tags: [focus, ${anno ? 'yearly' : 'monthly'}-review]`, `ore_focus: ${(r.sec / 3600).toFixed(2)}`, `attivita: ${r.fatte.length}`, 'collegamenti:', '---', '', `# ${titoloDi(k)}`, ''];
  if (r.inCorso) L.push(`_Fino al ${dayLabel(today(), { day: 'numeric', month: 'long' })}._`, '');
  L.push(`| | | Rispetto ${anno ? "all'anno" : 'al mese'} prima |`, '|---|---|---|', ...righe(r).map(x => `| ${x[0]} | ${x[1]} | ${x[2] || '—'} |`));
  const sez = (t: string, l: string[]) => { if (l.length) L.push('', '## ' + t, '', ...l.map(x => '- ' + x)); };
  sez('Record', record(r));
  if (anno) sez('Mese per mese', r.pezzi.filter(x => x.sec || x.fatte).map(x => `${x.tip}: ${fmtMin(x.sec / 60)}, ${x.fatte} attività completate`));
  sez('Progetti', r.progetti.map(x => `${x.nome}: ${fmtMin(x.sec / 60)} (${pctTxt(x.pct)})`));
  sez('Attività principali', r.attivita.map(v => `${conE(v)}${v.nome}: ${fmtMin(v.lavoro / 60)} di focus${v.volte ? `, fatta ${v.volte} ${v.volte === 1 ? 'volta' : 'volte'}` : ''}`));
  sez('Abitudini', r.abit.map(x => `${conE(x.h)}${x.h.name}: ${x.giorni} ${x.giorni === 1 ? 'giorno' : 'giorni'}, serie più lunga ${x.serie}`));
  sez('Traguardi e obiettivi', [...(r.premi.stelle ? [`Stelle guadagnate: ${r.premi.stelle} ⭐`] : []), ...r.premi.tr.map(x => `${conE(x.b)}${x.b.name}${x.n > 1 ? ` ×${x.n}` : ''}`), ...r.premi.ob.filter(x => x.raggiunto).map(x => `${conE(x.g)}${x.g.name}: raggiunto 🎉`)]);
  sez('Tracker, in media', r.trk.map(x => `${x.nome}: ${v1(x.media)}${x.u} (${x.n} ${x.n === 1 ? 'giorno' : 'giorni'})`));
  L.push(...andamentoMd(andamento(r.days, anno), anno)); r.stat.forEach(x => sez(x.t, x.l));
  return L.join('\n') + '\n\n## Le mie aggiunte\n\n';
}
/** I resoconti da salvare: il mese dall'ultimo giorno alle 18 fino al 7, l'anno dal 31 dicembre alle 18 a fine gennaio. */
export function resocontiPronti(now = new Date()): string[] {
  const d = ymd(now), ultimo = ymd(new Date(now.getFullYear(), now.getMonth() + 1, 0)) === d && now.getHours() >= 18, m = d.slice(0, 7), y = d.slice(0, 4), s = F.settings.recap || {}, out: string[] = [];
  const anno = ultimo && now.getMonth() === 11 ? y : now.getMonth() === 0 ? sposta(y, -1) : '', mese = ultimo ? m : now.getDate() <= 7 ? sposta(m, -1) : '';
  if (anno && s.anno !== anno) out.push(anno); if (mese && s.mese !== mese) out.push(mese);
  return out.filter(k => F.sessions.some(x => x.date.startsWith(k)) || F.tasks.some(t => doneDays(t).some(x => x.startsWith(k))));
}
/** Focus (linea piena) e una voce del Tracker (tratteggiata), giorno per giorno o mese per mese. */
export function GraficoTracker({ days, mesi, titolo = 'Focus e Tracker' }: { days: string[]; mesi?: boolean; titolo?: string }) {
  const [k, setK] = React.useState(trk()[0][0]), p = andamento(days, mesi), [, nome] = trk().find(x => x[0] === k) || trk()[0], mx = Math.max(1, ...p.map(x => x.min)), n = p.filter(x => x.val[k] !== undefined).length;
  // la scala giusta per ogni voce: quella dei voti, oppure il primo numero tondo sopra il valore più alto
  const c = campi().find(x => x.k === k), u = trk().find(x => x[0] === k)?.[2] || '', alto = Math.max(0, ...p.map(x => x.val[k] ?? 0)), voto = /^\/\d/.test(u) || u === '%', gradino = 10 ** Math.floor(Math.log10(alto || 1));
  const tot = c ? voto ? (u === '%' ? 100 : +u.slice(1)) : Math.max(1, [1, 2, 5, 10].map(x => x * gradino).find(x => x >= alto) || alto) : k === 'sonno_ore' ? 12 : 10;
  return <div className="card" style={{ marginBottom: 16 }}><div className="ch"><NotebookPen size={18} /><h2>{titolo}</h2>
    <select className="inp" style={{ width: 130, marginLeft: 'auto' }} value={k} onChange={e => setK(e.target.value)} aria-label="Dato del Tracker">{trk().map(([c, l]) => <option key={c} value={c}>{l}</option>)}</select></div>
    {n ? <><Line data={p.map(x => ({ l: x.l, v: x.min / mx * 100, t: `${x.tip}: ${fmtMin(x.min)} di focus` }))} max={100} data2={p.map(x => x.val[k] === undefined ? null : Math.min(100, x.val[k]! / tot * 100))} max2={100} tip2={p.map(x => x.val[k] === undefined ? undefined : `${x.tip}: ${nome.toLowerCase()} ${v1(x.val[k]!)}`)} />
      <p className="dim" style={{ margin: '10px 0 0' }}>Linea piena: focus{mesi ? ' del mese' : ''} (in cima c'è {mesi ? 'il mese' : 'il giorno'} migliore, {fmtMin(mx)}). Linea tratteggiata: {nome.toLowerCase()}{mesi ? ' in media' : ''}, da 0 a {tot}{voto ? '' : u}.</p></>
      : <p className="empty">Nessun dato di «{nome}» nel Tracker in questo periodo.</p>}</div>;
}
/** le statistiche a parole, un riquadro per argomento */
export const Statistiche = ({ l }: { l: Stat[] }) => <>{l.map(x => <div key={x.id} className="card"><div className="ch">{IC[x.id]}<h2>{x.t}</h2></div><div className="stack" style={{ gap: 6 }}>{x.l.map((r, i) => <span key={r} className={i ? 'mut' : ''}>{r}</span>)}</div></div>)}</>;
const IC: Record<Stat['id'], React.ReactNode> = { score: <TrendingUp size={18} />, piani: <CalendarDays size={18} />, stime: <Clock size={18} />, distr: <Flag size={18} />, medie: <NotebookPen size={18} />, tracker: <BarChart3 size={18} />, pause: <Coffee size={18} />, mind: <Flower2 size={18} /> };
export function Resoconto({ k, setK, salva }: { k: string; setK: (k: string) => void; salva: (kind: string) => void }) {
  useStore(); const r = React.useMemo(() => resoconto(k), [k, F, T.days]), anno = eAnno(k), oggi = anno ? today().slice(0, 4) : today().slice(0, 7), colore = (id?: string) => F.projects.find((p: Project) => p.id === id)?.color || 'var(--glass3)';
  const Riq = ({ ic, t, d, children }: { ic: React.ReactNode; t: string; d?: React.ReactNode; children: React.ReactNode }) => <div className="card"><div className="ch">{ic}<h2>{t}</h2>{d && <span className="r">{d}</span>}</div><div className="stack" style={{ gap: 8 }}>{children}</div></div>;
  const riga = (key: string, a: React.ReactNode, b: React.ReactNode, c?: string) => <div key={key} className="row" style={{ flexWrap: 'nowrap', gap: 8 }}>{c && <span className="dot" style={{ background: c }} />}<Txt className="grow">{a}</Txt><span className="dim" style={{ whiteSpace: 'nowrap' }}>{b}</span></div>;
  return <>
    <div className="row" style={{ marginBottom: 16 }}><div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}><button className="ib" aria-label="Periodo precedente" onClick={() => setK(sposta(k, -1))}><ChevronLeft size={18} /></button>
        <b style={{ fontWeight: 500, minWidth: 130, textAlign: 'center' }}>{nomePer(k)}</b>
        <button className="ib" aria-label="Periodo successivo" style={k >= oggi ? { opacity: .35, pointerEvents: 'none' } : undefined} onClick={() => setK(sposta(k, 1))}><ChevronRight size={18} /></button></div>
      {!r.vuoto && <button className="btn w" style={{ marginLeft: 'auto' }} onClick={() => salva(tipoDi(k))}><Save size={15} />Salva</button>}</div>
    {r.vuoto ? <div className="card"><p className="empty">Nessun dato in questo periodo.</p></div> : <>
      <p className="mut" style={{ margin: '0 0 12px' }}>{r.inCorso ? 'Ancora in corso: si aggiorna da solo. ' : ''}{r.haPrima ? `Le percentuali confrontano ${anno ? "l'anno" : 'il mese'} prima${r.inCorso ? ', fino allo stesso giorno' : ''}.` : ''}</p>
      <div className="g4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', marginBottom: 16 }}>{righe(r).map(([l, v, d]) => <Riquadro key={l} l={l} v={v} s={d} {...quota(r, l)} />)}</div>
      <div className="card" style={{ marginBottom: 16 }}><div className="ch"><BarChart3 size={18} /><h2>{anno ? 'Mese per mese' : 'Giorno per giorno'}</h2></div><Bars data={r.pezzi.map(x => ({ l: x.l, v: x.sec / 3600, tip: x.tip }))} fmt={v => fmtMin(v * 60)} />
        {record(r).map(x => <p key={x} style={{ margin: '10px 0 0' }}>{x}</p>)}</div>
      <GraficoTracker days={r.days} mesi={anno} />
      <div className="g2" style={{ alignItems: 'start' }}>
        {r.progetti.length > 0 && <Riq ic={<FolderKanban size={18} />} t="Progetti">{r.progetti.map(x => riga(x.k || '-', x.nome, <>{fmtMin(x.sec / 60)} · <b>{pctTxt(x.pct)}</b></>, colore(x.projectId)))}</Riq>}
        {r.attivita.length > 0 && <Riq ic={<ListChecks size={18} />} t="Attività principali">{r.attivita.map(v => riga(v.key, conE(v) + v.nome, <>{fmtMin(v.lavoro / 60)}{v.volte ? ` · ${v.volte}×` : ''}</>, colore(v.projectId)))}</Riq>}
        {r.abit.length > 0 && <Riq ic={<Repeat size={18} />} t="Abitudini">{r.abit.map(x => riga(x.h.id, conE(x.h) + x.h.name, `${x.giorni} ${x.giorni === 1 ? 'giorno' : 'giorni'} · serie ${x.serie}`))}</Riq>}
        {(r.premi.tr.length > 0 || r.premi.ob.some(x => x.raggiunto)) && <Riq ic={<Award size={18} />} t="Traguardi e obiettivi" d={r.premi.stelle ? <>{r.premi.stelle} <Star size={13} /></> : undefined}>{r.premi.tr.map(x => riga('t' + x.b.id, conE(x.b) + x.b.name, x.n + '×'))}{r.premi.ob.filter(x => x.raggiunto).map(x => riga('o' + x.g.id, conE(x.g) + x.g.name, 'raggiunto 🎉'))}</Riq>}
        {r.trk.length > 0 && <Riq ic={<NotebookPen size={18} />} t="Tracker, in media">{r.trk.map(x => riga(x.nome, x.nome, <><b>{v1(x.media)}{x.u}</b> · {x.n} {x.n === 1 ? 'giorno' : 'giorni'}</>))}</Riq>}
        <Statistiche l={r.stat} />
      </div></>}
  </>;
}
