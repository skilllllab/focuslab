import React, { useState } from 'react';
import { ArrowRight, Check, Compass, TrendingUp, Wrench, Gauge, Star, Target, Coffee, ListChecks, CheckCheck, Flame, CalendarDays, Trophy, Timer, Clock, BarChart3, FolderKanban, Repeat } from 'lucide-react';
import { prima, farmaciPrima, campi, unita, pauseIn, F, T, daPrendere, useStore, today, addDays, range, secOn, fmtMin, cap, doneCountIn, habitDue, estAccuracy, distrHours, goalProgress, goalLinks, premi, parse, pad, conE, dayLabel, mondayOf, score, streak, hStreak, doneDays, MODES, COLORS } from './lib';
import { Conta, nav, Bars, Donut, H1 } from './ui';

export interface Consiglio { ok: boolean; peso: number; t: string; ora?: string; prima?: string; consiglio: string; go?: string; btn?: string }
const media = (l: number[]) => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
const num = (v: any) => { const x = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(x) ? undefined : x; };
const NOTI = ['qualita_sonno', 'umore', 'energia', 'motivazione', 'ansia', 'nervosismo', 'dolore'];
/** Quello che dicono il Tracker e il resto dell'app, oltre ai numeri del focus. Solo cose da migliorare:
 *  una voce compare quando ci sono abbastanza giorni compilati per dirlo. */
function altri(days: string[]): Consiglio[] {
  const out: Consiglio[] = [], n = days.length, FARMACI = farmaciPrima(), P = prima();
  const fix = (t: string, ora: string, consiglio: string, peso = 4, go = 'tracker', btn = 'Apri il Tracker') => out.push({ ok: false, peso, t, ora, consiglio, go, btn });
  const compilati = days.filter(d => d < today() && Object.keys(T.days[d] || {}).some(k => !k.startsWith('_')));
  const valori = (k: string) => days.map(d => num(T.days[d]?.[k])).filter((x): x is number => x !== undefined);
  // media del campo, solo con almeno 3 giorni compilati
  const su = (k: string) => { const l = valori(k); return l.length >= 3 ? media(l) : undefined; };
  const v1 = (x: number) => x.toFixed(1).replace('.0', '').replace('.', ',');
  const sonno = su('sonno_ore');
  if (sonno !== undefined && sonno < 7) fix('Dormi poco', `${v1(sonno)} ore a notte`, 'Prova ad andare a letto mezz\'ora prima per una settimana e guarda se cambiano energia e concentrazione.', 8);
  const sv = days.map(d => String(T.days[d]?.sveglia || '')).filter(x => /^\d\d:\d\d/.test(x)).map(x => +x.slice(0, 2) * 60 + +x.slice(3, 5));
  if (sv.length >= 4) { const m = media(sv), sc = Math.sqrt(media(sv.map(x => (x - m) ** 2))); if (sc > 60) fix('Sveglia irregolare', `cambia di ${fmtMin(sc)}`, 'Scegli un orario di sveglia e tienilo anche nel fine settimana: aiuta il sonno più di una notte lunga.', 6); }
  const ris = su('risvegli'); if (ris !== undefined && ris >= 2) fix('Ti svegli spesso di notte', `${v1(ris)} volte a notte`, 'Niente schermi e caffè nelle ore prima di dormire. Se continua, parlane con il medico.', 5);
  const qs = su('qualita_sonno'); if (qs !== undefined && qs <= 5) fix('Sonno poco riposante', `${v1(qs)}/10`, 'Stanza buia e fresca, e il telefono lontano dal letto.', 5);
  ([['umore', 'Umore basso', 'Segna cosa è successo nei giorni peggiori. Se resta basso per giorni, parlane con chi ti segue.'], ['energia', 'Poca energia', 'Metti le cose difficili nell\'ora in cui stai meglio e tieni le sessioni corte.'], ['motivazione', 'Poca motivazione', 'Parti con una sola sessione breve da 15 minuti sulla cosa più piccola.']] as const)
    .forEach(([k, t, c]) => { const x = su(k); if (x !== undefined && x <= 4) fix(t, `${v1(x)}/10`, c, 6); });
  ([['ansia', 'Ansia alta', 'Prima di iniziare, scrivi cosa ti preoccupa e una sola azione da fare. Se resta alta, parlane con chi ti segue.'], ['nervosismo', 'Nervosismo alto', 'Tra una sessione e l\'altra fai pause vere. Alzati, fai due passi, bevi qualcosa.'], ['dolore', 'Dolore frequente', 'Segnati dove ti fa male e quando, così lo puoi dire al medico.']] as const)
    .forEach(([k, t, c]) => { const x = su(k); if (x !== undefined && x >= (k === 'dolore' ? 5 : 6)) fix(t, `${v1(x)}/10`, c, 6); });
  const acqua = su('acqua_litri'); if (acqua !== undefined && acqua < 1.5) fix('Bevi poco', `${v1(acqua)} litri al giorno`, 'Tieni una bottiglia sulla scrivania e finiscila entro pranzo.', 4);
  const fisica = valori('attivita_fisica_ore'); if (fisica.length >= 3 && fisica.filter(x => x > 0).length / fisica.length < .4) fix('Poco movimento', `${fisica.filter(x => x > 0).length} giorni su ${fisica.length}`, 'Venti minuti di camminata, tre volte a settimana, sono un buon inizio.', 5);
  P?.soglie?.forEach(r => { const x = su(r.k); if (x !== undefined && x >= r.da) fix(r.t, v1(x) + r.u, r.c, r.peso); });
  // «ieri» e «oggi»: quello che è stato segnato il giorno stesso vale più di quello ricordato il giorno dopo
  const del = (d: string, k: string) => T.days[d]?.['oggi_' + k] ?? T.days[addDays(d, 1)]?.[k];
  P?.yn?.forEach(r => { const g = days.filter(d => del(d, r.k) === 'si').length; if (g >= r.min) fix(r.t, `${g} ${g === 1 ? 'giorno' : 'giorni'} su ${n}`, r.c, 7); });
  const soliti = FARMACI.filter(f => days.filter(d => del(d, f + '_ok')).length >= 3);
  if (soliti.length) {
    const saltati = days.filter(d => d < today() && FARMACI.some(f => del(d, f + '_ok')) && soliti.some(f => daPrendere(f, d) && !del(d, f + '_ok'))).length;
    if (saltati) fix('Farmaci non spuntati', `${saltati} ${saltati === 1 ? 'giorno' : 'giorni'}`, 'Se li hai presi, spuntali. Se li hai saltati, metti un promemoria e parlane con il medico.', 10);
  }
  // le voci e i farmaci che ognuno si è creato da solo
  campi().filter(c => ['scale', 'stelle', 'facce', 'perc'].includes(c.ty) && !NOTI.includes(c.k) && !P?.soglie?.some(r => r.k === c.k)).forEach(c => { const x = su(c.k); if (x === undefined) return;
    const mx = c.ty === 'scale' ? c.mx ?? 10 : c.ty === 'perc' ? 100 : 5, q = x / mx; if (c.bad ? q >= .6 : q <= .4) fix(`${c.l}: ${c.bad ? 'valori alti' : 'valori bassi'}`, v1(x) + unita(c), 'Guarda nel Tracker cosa hanno in comune i giorni peggiori, e prova a cambiare una cosa sola.', 5); });
  const miei = campi().filter(c => c.ty === 'med' && !FARMACI.includes(c.k.replace(/^oggi_/, ''))).filter(c => days.filter(d => T.days[d]?.[c.k + '_ok']).length >= 3);
  const persi = miei.length ? compilati.filter(d => miei.some(c => (!c.gg || c.gg.includes(parse(d).getDay())) && !T.days[d]?.[c.k + '_ok'])).length : 0;
  if (persi) fix('Farmaci non spuntati', `${persi} ${persi === 1 ? 'giorno' : 'giorni'}`, 'Se li hai presi, spuntali. Se li hai saltati, parlane con il medico, senza recuperare la dose per conto tuo.', 10);
  const sg = P?.segni, segni = sg ? days.filter(d => { const q = (T.days[d]?.[sg.k] || []).length; return q >= 3 || (q >= 1 && (num(T.days[d]?.sonno_ore) ?? 24) < 6); }).length : 0;
  if (sg && segni >= 2) fix(sg.t, `${segni} giorni`, sg.c, 11);
  if (n >= 7 && compilati.length < n / 2) fix('Tracker poco compilato', `${compilati.length} giorni su ${n}`, 'Bastano due minuti la sera. Se non scrivi niente, non si capisce cosa ti fa stare meglio.', 4);
  // cosa cambia il focus
  ([['attivita_fisica_ore', 'Il movimento ti aiuta', (x: number) => x > 0, 'Nei giorni in cui ti muovi fai più focus. Mettine qualcuno in più nel Planner.'], ...(P?.focus || []).map(r => [r.k, r.t, (x: number) => x <= r.max, r.c])] as [string, string, (x: number) => boolean, string][]).forEach(([k, t, si, c]) => {
    const l = range(addDays(today(), -29), today()).map(d => ({ x: num(T.days[d]?.[k]), m: secOn(d) / 60 })).filter(x => x.x !== undefined), a = l.filter(x => si(x.x!)), b = l.filter(x => !si(x.x!));
    if (a.length >= 4 && b.length >= 4) { const ma = media(a.map(x => x.m)), mb = media(b.map(x => x.m)); if (ma > mb * 1.15) fix(t, `${fmtMin(ma)} contro ${fmtMin(mb)}`, c, 5, 'planner', 'Apri il Planner'); }
  });
  // il resto dell'app
  // le attività, una per una: ognuna compare una volta sola, con il motivo più grave
  const visti = new Set<string>(), oggi = today(), da = (d?: string) => d ? Math.round((+parse(oggi) - +parse(d)) / 864e5) : 0;
  const secDi = (id: string) => F.sessions.filter(s => s.taskId === id).reduce((a, s) => a + s.sec, 0);
  const per = (l: typeof F.tasks, peso: number, t: string, ora: (x: typeof F.tasks[number]) => string, c: string) => l.filter(x => !visti.has(x.id)).slice(0, 4).forEach(x => { visti.add(x.id); fix(`${t}: ${conE(x)}${x.title}`, ora(x), c, peso, 'tasks', 'Apri le attività'); });
  const todo = F.tasks.filter(t => !t.done).sort((a, b) => a.order - b.order);
  per(todo.filter(t => t.due && t.due < oggi).sort((a, b) => a.due!.localeCompare(b.due!)), 8, 'Scaduta', x => `da ${da(x.due)} gg`, 'Falla oggi, spostale la data, oppure cancellala. Lasciata lì ti pesa soltanto.');
  per(todo.filter(t => t.priority === 'alta' && da(t.created) >= 7), 7, 'Priorità alta ferma', x => `da ${da(x.created)} gg`, 'Falle una sessione oggi, o abbassa la priorità.');
  per(todo.filter(t => t.est && secDi(t.id) / 60 > t.est * 1.2), 5, 'Oltre la stima', x => `${fmtMin(secDi(x.id) / 60)} su ${fmtMin(x.est!)}`, 'Spezzala in due pezzi più piccoli e chiudi il primo.');
  per(todo.filter(t => { const l = F.sessions.filter(s => s.taskId === t.id); return l.length && l.every(s => da(s.date) >= 4); }), 5, 'Iniziata e mollata', x => fmtMin(secDi(x.id) / 60), 'Decidi il prossimo passo, piccolo, e mettilo nel Planner.');
  per(todo.filter(t => da(t.created) >= 14 && !secDi(t.id)), 3, 'Mai iniziata', x => `da ${da(x.created)} gg`, 'Se conta, dalle una sessione breve da 15 minuti. Se no, riportala tra le Idee o cancellala.');
  const senzaStima = todo.filter(t => !t.est).length; if (senzaStima >= 2) fix('Attività senza stima', `${senzaStima}`, 'Scrivi quanto pensi di metterci, così non ti riempi troppo la giornata.', 2, 'tasks', 'Apri le attività');
  const senzaProg = todo.filter(t => !t.projectId).length; if (F.projects.length && senzaProg >= 3) fix('Attività senza progetto', `${senzaProg}`, 'Collegale a un progetto, così vedi dove va davvero il tuo tempo.', 2, 'tasks', 'Apri le attività');
  F.goals.filter(o => !o.doneOn && !o.deadline).slice(0, 3).forEach(o => fix(`Obiettivo senza scadenza: ${conE(o)}${o.name}`, '', 'Dagli una data, se no è facile rimandarlo per sempre.', 2, 'goals', 'Apri gli obiettivi'));
  const aperte = F.tasks.filter(t => !t.done).length; if (aperte > 15) fix('Troppe cose aperte', `${aperte} attività`, 'Cancella o rimanda tra le Idee quello che non farai questa settimana.', 4, 'tasks', 'Apri le attività');
  const idee = (F.settings.idee || []).length; if (idee >= 6) fix('Idee in attesa', `${idee}`, 'Rileggile: scegline una da trasformare in attività e cancella quelle che non ti dicono più niente.', 2, 'ideas', 'Apri le Idee');
  const fermi = F.projects.filter(p => F.sessions.some(s => s.projectId === p.id) && !F.sessions.some(s => s.projectId === p.id && days.includes(s.date)));
  if (fermi.length) fix('Progetti fermi', `${fermi.length}`, `"${fermi[0].name}" non ha avuto tempo in questi ${n} giorni. Dagli una sessione o mettilo da parte.`, 4, 'projects', 'Apri i progetti');
  const tardi = F.sessions.filter(s => days.includes(s.date) && [23, 0, 1, 2, 3, 4].includes(new Date(s.start).getHours())).length;
  if (tardi >= 2) fix('Lavori di notte', `${tardi} sessioni`, 'Dopo le 23 il lavoro costa sonno. Sposta quelle sessioni al mattino.', 6, 'planner', 'Apri il Planner');
  if (F.sessions.some(s => days.includes(s.date)) && !F.blocks.some(b => b.days || days.includes(b.date))) fix('Planner vuoto', '', 'Decidi la sera prima quando fare la cosa più importante. Basta anche un blocco solo.', 4, 'planner', 'Apri il Planner');
  return out;
}
/** Quello che sta andando bene, area per area: le stesse di «Da migliorare», guardate dal lato buono. */
function buoni(days: string[]): Consiglio[] {
  const out: Consiglio[] = [], n = days.length;
  const bene = (t: string, ora: string, consiglio: string, go = '', peso = 3) => out.push({ ok: true, peso, t, ora, consiglio, go });
  const volte = (x: number, u: string, p: string) => `${x} ${x === 1 ? u : p}`;
  // abitudini, una per una
  F.habits.forEach(h => { const due = days.filter(d => habitDue(h, d)), ok = due.filter(d => h.days.includes(d)).length, serie = hStreak(h);
    if (due.length && ok / due.length >= .7) bene(`Abitudine: ${conE(h)}${h.name}`, `${ok} su ${due.length}`, serie >= 3 ? `Sei a ${serie} di fila, continua così.` : 'La stai rispettando.', 'habits', 4);
    else if (serie >= 3) bene(`Serie in corso: ${conE(h)}${h.name}`, volte(serie, 'volta', 'volte di fila'), 'Ti stai riprendendo, vai avanti.', 'habits'); });
  // attività, progetti, obiettivi e premi
  const fatte = F.tasks.filter(t => doneDays(t).some(d => days.includes(d)));
  fatte.slice(-5).reverse().forEach(t => { const sec = F.sessions.filter(s => s.taskId === t.id).reduce((a, s) => a + s.sec, 0); bene(`Fatta: ${conE(t)}${t.title}`, sec ? fmtMin(sec / 60) : '', t.est && sec && sec / 60 <= t.est * 1.2 ? 'E sei rimasto nei tempi che avevi stimato.' : 'Fatta, una cosa in meno a cui pensare.', 'tasks'); });
  const alte = fatte.filter(t => t.priority === 'alta').length; if (alte) bene('Priorità alta portate a casa', `${alte}`, 'Hai fatto prima le cose importanti.', 'tasks', 4);
  const inTempo = fatte.filter(t => t.due && doneDays(t).some(d => d <= t.due!)).length; if (inTempo) bene('Scadenze rispettate', `${inTempo}`, 'Chiuse prima della data.', 'tasks', 4);
  if (!F.tasks.some(t => !t.done && t.due && t.due < today()) && F.tasks.length) bene('Niente di scaduto', '', 'Sei in pari con le scadenze.', 'tasks');
  F.projects.map(p => ({ p, sec: F.sessions.filter(s => s.projectId === p.id && days.includes(s.date)).reduce((a, s) => a + s.sec, 0) })).filter(x => x.sec > 0).sort((a, b) => b.sec - a.sec).slice(0, 4)
    .forEach(x => bene(`Progetto che avanza: ${x.p.name}`, fmtMin(x.sec / 60), 'In questo periodo ci hai lavorato.', 'projects'));
  F.goals.forEach(o => { const pr = goalProgress(o), q = o.target ? pr / o.target : 0;
    if (o.doneOn && days.includes(o.doneOn)) bene(`Obiettivo raggiunto: ${conE(o)}${o.name}`, '', 'Ce l\'hai fatta, ora puoi sceglierne un altro.', 'goals', 6);
    else if (!o.doneOn && q >= .5) bene(`Oltre metà: ${conE(o)}${o.name}`, `${Math.round(Math.min(1, q) * 100)}%`, 'Il più è fatto.', 'goals'); });
  const pm = premi(days); if (pm.stelle) bene('Stelle guadagnate', `${pm.stelle} ⭐`, `Con ${volte(pm.tr.length, 'traguardo diverso', 'traguardi diversi')}.`, 'goals', 4);
  // il modo di lavorare
  const ss = F.sessions.filter(s => days.includes(s.date) && s.mode !== 'break' && s.sec > 0);
  const serie = streak(); if (serie >= 3) bene('Serie di giorni', `${serie}`, 'Giorni di fila senza mollare.', '', 5);
  const lunghe = ss.filter(s => s.completed && s.sec >= 45 * 60).length; if (lunghe >= 2) bene('Sessioni lunghe finite', `${lunghe}`, 'Riesci a restare concentrato a lungo.');
  const lisce = ss.filter(s => s.completed && !s.pauses).length; if (lisce >= 3) bene('Sessioni senza interruzioni', `${lisce}`, 'Partite e finite di filato.');
  const presto = ss.filter(s => { const h = new Date(s.start).getHours(); return h >= 5 && h < 12; }).length; if (presto >= 3) bene('Cominci al mattino', volte(presto, 'sessione', 'sessioni'), 'Metti lì la cosa più difficile.');
  const notte = ss.filter(s => [23, 0, 1, 2, 3, 4].includes(new Date(s.start).getHours())).length; if (ss.length >= 5 && !notte) bene('Niente lavoro di notte', '', 'Fa bene al sonno.');
  const sett = ss.length ? Math.max(...days.map(d => secOn(d))) : 0, storia = F.sessions.filter(s => !days.includes(s.date));
  if (sett && storia.length && sett > Math.max(...[...new Set(storia.map(s => s.date))].map(d => secOn(d)))) bene('Nuovo record in un giorno', fmtMin(sett / 60), 'Il tuo giorno migliore di sempre è in questo periodo.', '', 6);
  const piani = days.filter(d => F.blocks.some(b => b.date === d && !b.days)).length; if (piani >= 3) bene('Usi il Planner', volte(piani, 'giorno', 'giorni'), 'Se decidi prima quando fare le cose, poi fai meno fatica.');
  if (F.settings.lastBackup && F.settings.lastBackup >= addDays(today(), -14)) bene('Backup aggiornato', '', 'I tuoi dati sono al sicuro.');
  // Tracker
  const val = (k: string) => days.map(d => num(T.days[d]?.[k])).filter((x): x is number => x !== undefined), su = (k: string) => { const l = val(k); return l.length >= 3 ? media(l) : undefined; };
  const v1 = (x: number) => x.toFixed(1).replace('.0', '').replace('.', ',');
  ([['sonno_ore', 'Dormi abbastanza', (x: number) => x >= 7, ' ore a notte'], ['qualita_sonno', 'Sonno riposante', (x: number) => x >= 7, '/10'], ['umore', 'Umore buono', (x: number) => x >= 7, '/10'], ['energia', 'Buona energia', (x: number) => x >= 7, '/10'],
    ['motivazione', 'Sei motivato', (x: number) => x >= 7, '/10'], ['ansia', 'Ansia bassa', (x: number) => x <= 3, '/10'], ['nervosismo', 'Sei tranquillo', (x: number) => x <= 3, '/10'],
    ['dolore', 'Poco dolore', (x: number) => x <= 2, '/10'], ['acqua_litri', 'Bevi abbastanza', (x: number) => x >= 1.5, ' litri al giorno'], ...(prima()?.soglie || []).filter(r => r.bene).map(r => [r.k, r.bene!, (x: number) => x <= r.fino!, r.u])] as [string, string, (x: number) => boolean, string][])
    .forEach(([k, t, si, u]) => { const x = su(k); if (x !== undefined && si(x)) bene(t, v1(x) + u, 'Lo dice il Tracker: continua così.', 'tracker'); });
  const fisica = val('attivita_fisica_ore'), mosso = fisica.filter(x => x > 0).length; if (mosso >= 2 && mosso / fisica.length >= .4) bene('Ti muovi', `${mosso} giorni su ${fisica.length}`, 'Il movimento aiuta umore, sonno e concentrazione.', 'tracker');
  const del = (d: string, k: string) => T.days[d]?.['oggi_' + k] ?? T.days[addDays(d, 1)]?.[k];
  const FARMACI = farmaciPrima(); (prima()?.yn || []).map(r => [r.k, r.senza]).forEach(([k, t]) => { const l = days.map(d => del(d, k)).filter(Boolean), no = l.filter(x => x === 'no').length; if (l.length >= 3 && no === l.length) bene(t, `${no} giorni`, 'Tutti i giorni compilati.', 'tracker', 4); });
  const soliti = FARMACI.filter(f => days.filter(d => del(d, f + '_ok')).length >= 3), presi = days.filter(d => FARMACI.some(f => del(d, f + '_ok'))), pieni = presi.filter(d => soliti.every(f => !daPrendere(f, d) || del(d, f + '_ok'))).length;
  if (soliti.length && pieni >= 3 && pieni / presi.length >= .9) bene('Farmaci spuntati con costanza', `${pieni} giorni su ${presi.length}`, 'Bene, vai avanti così.', 'tracker', 5);
  const compilati = days.filter(d => Object.keys(T.days[d] || {}).some(k => !k.startsWith('_'))).length; if (compilati >= 5 && compilati / n >= .7) bene('Compili il Tracker', `${compilati} giorni su ${n}`, 'Con questi dati i consigli diventano più precisi.', 'tracker');
  return out;
}
/** Confronta un periodo con quello prima, di pari durata, e ne ricava cosa va bene e cosa cambiare.
 *  Ogni voce nasce da un numero vero: dove i dati non bastano, la voce non compare. */
export function consigli(periodo: string[]): Consiglio[] {
  const days = periodo.filter(d => d <= today()), n = days.length, out: Consiglio[] = []; if (!n) return out;
  const prev = range(addDays(periodo[0], -periodo.length), addDays(periodo[0], -1)).slice(0, n);
  const ss = F.sessions.filter(s => days.includes(s.date)), sp = F.sessions.filter(s => prev.includes(s.date));
  out.push(...altri(days), ...buoni(days));
  if (!ss.length && !sp.length) return out.sort((a, b) => b.peso - a.peso);
  const sec = ss.reduce((a, s) => a + s.sec, 0), secP = sp.reduce((a, s) => a + s.sec, 0), g = F.settings.goalMin;
  const ses = Math.round((F.settings.modes[F.settings.mode]?.[0] || 25)) || 25;
  if (secP) {
    const d = Math.round((sec - secP) / secP * 100);
    if (d >= -5) out.push({ ok: true, peso: 5 + d / 20, t: d > 5 ? 'Stai lavorando di più' : 'Ritmo stabile', ora: fmtMin(sec / 60), prima: fmtMin(secP / 60), consiglio: d > 5 ? `Sei al +${d}%. Tieni questo passo prima di alzarlo ancora.` : 'Stesse ore di prima, stai tenendo il passo.' });
    else { const m = (secP - sec) / 60, k = Math.max(1, Math.ceil(m / ses)); out.push({ ok: false, peso: 9, t: 'Meno ore di focus', ora: fmtMin(sec / 60), prima: fmtMin(secP / 60), consiglio: `Per tornare al ritmo di prima mancano ${fmtMin(m)}: ${k === 1 ? 'basta una sessione' : `sono ${k} sessioni`} da ${ses} minuti. Mettine una nel Planner di domani.`, go: 'planner', btn: 'Apri il Planner' }); }
  }
  const att = days.filter(d => secOn(d)).length, attP = prev.filter(d => secOn(d)).length;
  if (n >= 3 && att / n >= .7) out.push({ ok: true, peso: 6, t: 'Sei costante', ora: `${att} giorni su ${n}`, prima: `${attP} su ${prev.length}`, consiglio: 'Meglio lavorare quasi ogni giorno che fare ogni tanto una giornata lunghissima.' });
  else if (n >= 4) out.push({ ok: false, peso: 8, t: 'Troppi giorni vuoti', ora: `${att} giorni su ${n}`, prima: `${attP} su ${prev.length}`, consiglio: 'Nei giorni no fai solo una sessione breve da 15 minuti, così la serie non si spezza.', go: 'dash', btn: 'Vai al timer' });
  const ob = days.filter(d => secOn(d) / 60 >= g).length, tipo = att ? sec / 60 / att : 0;
  if (att) ob / n >= .5 ? out.push({ ok: true, peso: 5, t: 'Raggiungi il tuo obiettivo del giorno', ora: `${ob} giorni su ${n}`, consiglio: `Centri spesso i ${fmtMin(g)} al giorno.${ob === n ? ' Puoi provare ad alzarli di mezz\'ora.' : ''}` })
    : out.push({ ok: false, peso: 6, t: 'Obiettivo del giorno lontano', ora: `${ob} giorni su ${n}`, consiglio: tipo < g * .6 ? `Quando lavori fai in media ${fmtMin(tipo)}, ma l'obiettivo è ${fmtMin(g)}. Abbassalo a ${fmtMin(Math.max(15, Math.ceil(tipo * 1.15 / 15) * 15))}, centralo, e poi rialzalo.` : `Nei giorni in cui lavori sei vicino: ti manca poco più di ${fmtMin(Math.max(5, g - tipo))}.`, go: 'settings', btn: 'Cambia obiettivo' });
  if (ss.length >= 4) {
    const fin = ss.filter(s => s.completed).length / ss.length, rotte = ss.filter(s => !s.completed), dopo = media(rotte.map(s => s.sec / 60));
    fin >= .75 ? out.push({ ok: true, peso: 5, t: 'Porti a termine le sessioni', ora: `${Math.round(fin * 100)}%`, consiglio: 'La durata che hai scelto è quella giusta per te.' })
      : out.push({ ok: false, peso: 7, t: 'Interrompi molte sessioni', ora: `${Math.round((1 - fin) * 100)}% interrotte`, consiglio: `Le fermi in media dopo ${fmtMin(dopo)}. ${dopo < 25 ? 'Scegli la sessione breve da 15 minuti' : dopo < 50 ? 'Scegli il Pomodoro da 25 minuti' : 'Accorcia la durata del timer a quel tempo, oppure usa il Cronometro'}. Meglio finirne una corta che lasciarne una lunga a metà.`, go: 'dash', btn: 'Cambia timer' });
    const pz = media(ss.map(s => s.pauses));
    if (pz > 1.5) out.push({ ok: false, peso: 6, t: 'Ti fermi spesso', ora: `${pz.toFixed(1)} pause per sessione`, prima: sp.length ? media(sp.map(s => s.pauses)).toFixed(1) : undefined, consiglio: 'Quando ti viene in mente altro scrivilo come Distrazione e continua, invece di fermare il timer.', go: 'shield', btn: 'Senza distrazioni' });
    else out.push({ ok: true, peso: 3, t: 'Poche interruzioni', ora: `${pz.toFixed(1)} pause per sessione`, consiglio: 'Quando cominci, poi vai avanti fino in fondo.' });
  }
  const vt = ss.filter(s => s.rating), vm = media(vt.map(s => s.rating!));
  if (vt.length >= 3) { if (vm >= 4) out.push({ ok: true, peso: 5, t: 'Concentrazione alta', ora: vm.toFixed(1) + '/5', consiglio: 'Quello che fai prima di iniziare funziona, rifallo uguale.' });
    else if (vm < 3) out.push({ ok: false, peso: 7, t: 'Concentrazione bassa', ora: vm.toFixed(1) + '/5', consiglio: 'Prova sessioni più corte e metti via il telefono prima di premere play.', go: 'shield', btn: 'Senza distrazioni' }); }
  // in che ore rendi di più, sugli ultimi 30 giorni: serve più storia di una settimana
  const m30 = range(addDays(today(), -29), today()), s30 = F.sessions.filter(s => m30.includes(s.date));
  if (s30.length >= 8) {
    const f = Array.from({ length: 6 }, (_, i) => { const l = s30.filter(s => Math.floor(new Date(s.start).getHours() / 4) === i), r = l.filter(s => s.rating); return { i, sec: l.reduce((a, s) => a + s.sec, 0), v: r.length >= 3 ? media(r.map(s => s.rating!)) : 0 }; });
    const b = [...f].sort((a, c) => c.v - a.v || c.sec - a.sec)[0];
    out.push({ ok: true, peso: 4, t: 'La tua fascia migliore', ora: `${pad(b.i * 4)}:00–${pad(b.i * 4 + 4)}:00`, consiglio: `${b.v ? `Qui ti dai i voti più alti (${b.v.toFixed(1)}/5)` : 'Qui fai più ore'}. Metti in questa fascia la cosa più difficile.`, go: 'planner', btn: 'Pianifica' });
  }
  const ab = F.habits.map(h => { const due = days.filter(d => habitDue(h, d)), ok = due.filter(d => h.days.includes(d)).length; return { h, due: due.length, ok }; }).filter(x => x.due);
  if (ab.length) {
    const due = ab.reduce((a, x) => a + x.due, 0), ok = ab.reduce((a, x) => a + x.ok, 0), p = ok / due;
    if (p >= .7) out.push({ ok: true, go: 'habits', peso: 5, t: 'Abitudini rispettate', ora: `${Math.round(p * 100)}%`, consiglio: `${ok} volte su ${due}, stai prendendo il ritmo.` });
    // una voce per ogni abitudine rimasta indietro, con il consiglio adatto a quanto è indietro
    ab.filter(x => x.ok / x.due < .7 && x.due >= 2).sort((a, b) => a.ok / a.due - b.ok / b.due).forEach(x => {
      const saltati = days.filter(d => d < today() && habitDue(x.h, d) && !x.h.days.includes(d)), perG = [0, 0, 0, 0, 0, 0, 0]; saltati.forEach(d => perG[parse(d).getDay()]++);
      const g = perG.indexOf(Math.max(...perG)), nome = ['la domenica', 'il lunedì', 'il martedì', 'il mercoledì', 'il giovedì', 'il venerdì', 'il sabato'][g];
      const giorno = n >= 14 && perG[g] >= 2 && perG[g] > saltati.length / 5 ? ` La salti soprattutto ${nome}.` : '';
      const c = !x.ok ? 'Non l\'hai ancora fatta: riducila a 2 minuti e legala a una cosa che fai già, per esempio dopo il caffè.'
        : x.ok / x.due < .4 ? 'Dalle un orario fisso nel Planner e preparati la sera prima quello che ti serve.' : 'Ci sei quasi: non saltarla due giorni di fila.';
      out.push({ ok: false, peso: 5 + (1 - x.ok / x.due), t: `Abitudine: ${conE(x.h)}${x.h.name}`, ora: `${x.ok} su ${x.due}`, consiglio: c + giorno, go: 'habits', btn: 'Vedi le abitudini' });
    });
    const rotte = ab.filter(x => x.ok / x.due >= .7 && !hStreak(x.h));
    rotte.forEach(x => out.push({ ok: false, peso: 4, t: `Serie interrotta: ${conE(x.h)}${x.h.name}`, ora: `${x.ok} su ${x.due}`, consiglio: 'Stava andando bene, riprendila oggi prima di perdere il ritmo.', go: 'habits', btn: 'Vedi le abitudini' }));
  }
  if (!F.habits.length) out.push({ ok: false, peso: 2, t: 'Nessuna abitudine', consiglio: 'Scegline una sola e piccola, per esempio dieci minuti di lettura.', go: 'habits', btn: 'Aggiungine una' });
  const fa = doneCountIn(days), faP = doneCountIn(prev);
  if (fa && fa >= faP) out.push({ ok: true, peso: 4, t: 'Completi le attività', ora: String(fa), prima: String(faP), consiglio: 'Continua a scriverne poche e finirle.' });
  const ea = estAccuracy(days);
  if (ea.n >= 3) Math.abs(ea.pct) <= 20 ? out.push({ ok: true, peso: 3, t: 'Stime precise', ora: `${ea.pct >= 0 ? '+' : ''}${ea.pct}%`, consiglio: 'Le tue stime ci prendono, puoi fidarti dei tuoi piani.' })
    : out.push({ ok: false, peso: 4, t: ea.pct > 0 ? 'Le cose durano più del previsto' : 'Le cose durano meno del previsto', ora: `${ea.pct > 0 ? '+' : ''}${ea.pct}%`, consiglio: ea.pct > 0 ? `Quando stimi 60 minuti, scrivine ${Math.round(60 * (1 + ea.pct / 100))}.` : 'Puoi stringere le stime e far entrare una cosa in più.', go: 'tasks', btn: 'Rivedi le stime' });
  const dh = distrHours(days);
  if (dh.n >= 3 && dh.top) out.push({ ok: false, peso: 4, t: 'Quando ti distrai', ora: `${pad(dh.top.from)}:00–${pad(dh.top.from + 4)}:00`, consiglio: 'In queste ore metti cose leggere, o usa «Senza distrazioni».', go: 'planner', btn: 'Sistema il Planner' });
  // sonno e focus: solo se ci sono abbastanza notti da una parte e dall'altra
  const so = m30.map(d => ({ h: parseFloat(String(T.days[d]?.sonno_ore ?? '').replace(',', '.')), m: secOn(d) / 60 })).filter(x => x.h > 0), lu = so.filter(x => x.h >= 7), co = so.filter(x => x.h < 7);
  if (lu.length >= 4 && co.length >= 4) { const a = media(lu.map(x => x.m)), b = media(co.map(x => x.m));
    if (a > b * 1.15) out.push({ ok: false, peso: 5, t: 'Il sonno sembra contare', ora: `${fmtMin(a)} contro ${fmtMin(b)}`, consiglio: 'Dopo 7 ore o più di sonno fai più focus che dopo notti corte. È solo un indizio, ma vale la pena provarci per una settimana.' }); }
  F.goals.filter(o => o.kind === 'ore' && o.deadline && o.deadline > today() && goalLinks(o).length && !o.doneOn).forEach(o => {
    const pr = goalProgress(o), gg = Math.max(1, Math.round((+parse(o.deadline!) - +parse(today())) / 864e5)), serve = (o.target - pr) / gg * 60, passati = Math.max(1, Math.round((+parse(today()) - +parse(o.created)) / 864e5) + 1), passo = pr * 60 / passati;
    passo >= serve ? out.push({ ok: true, peso: 6, t: `In tempo: ${conE(o)}${o.name}`, ora: `${fmtMin(passo)} al giorno`, consiglio: `Con questo passo arrivi prima del ${dayLabel(o.deadline!, { day: 'numeric', month: 'long' })}.` })
      : out.push({ ok: false, peso: 7, t: `In ritardo: ${conE(o)}${o.name}`, ora: `${fmtMin(passo)} al giorno`, consiglio: `Per finire entro il ${dayLabel(o.deadline!, { day: 'numeric', month: 'long' })} ne servono ${fmtMin(serve)} al giorno. Aumenta il ritmo o sposta la scadenza.`, go: 'goals', btn: 'Apri gli obiettivi' });
  });
  return out.sort((a, b) => b.peso - a.peso);
}
const Voce = ({ c }: { c: Consiglio }) => <div className={'cons ' + (c.ok ? 'ok' : 'fix')}>
  <div className="row" style={{ alignItems: 'baseline' }}><b className="grow">{c.t}</b>{c.ora && <span className="num">{c.ora}</span>}</div>
  {c.prima && <span className="dim">Periodo prima: {c.prima}</span>}
  <p>{c.consiglio}</p>
  {!c.ok && c.go && <button className="btn sm" onClick={() => nav.go(c.go!)}>{c.btn}<ArrowRight size={14} /></button>}
</div>;
/** quanto è cambiato rispetto al periodo prima, scritto corto */
const delta = (a: number, b: number) => !b ? (a ? 'prima: niente' : '') : a === b ? 'uguale a prima' : `${a > b ? '+' : ''}${Math.round((a - b) / b * 100)}% su prima`;
/** colore e icona di ogni casellina, per ambito: blu tempo, verde costanza, viola sessioni, petrolio attività, arancio pause, oro voti e obiettivi, prugna punteggio */
const AMBITI: [RegExp, string, any][] = [
  [/score/i, 'var(--s-analisi)', Gauge], [/voto/i, 'var(--s-traguardi)', Star], [/obiettivo/i, 'var(--s-obiettivi)', Target], [/pause/i, 'var(--s-idee)', Coffee],
  [/attivit/i, 'var(--s-progetti)', ListChecks], [/fino in fondo/i, 'var(--s-abitudini)', CheckCheck], [/serie/i, 'var(--s-idee)', Flame], [/giorni/i, 'var(--s-abitudini)', CalendarDays],
  [/migliore/i, 'var(--s-traguardi)', Trophy], [/session|durata/i, 'var(--s-planner)', Timer], [/./, 'var(--s-focus)', Clock]];
/** Una casellina con un numero. Con `p` (da 0 a 1) si colora fino a quel punto; senza, ha solo una tinta leggera del suo colore. */
export const Riquadro = ({ l, v, s, p, di }: { l: string; v: React.ReactNode; s?: string; p?: number; di?: string }) => {
  const [, c, Ic] = l.startsWith('Media') ? AMBITI[AMBITI.length - 1] : AMBITI.find(x => x[0].test(l))!, q = p === undefined || !isFinite(p) ? undefined : Math.max(0, Math.min(1, p));
  return <div className={'card riq' + (q === undefined ? ' tinta0' : '')} style={{ '--c': c, '--q': (q ?? 0) * 100 + '%' } as React.CSSProperties} data-tip={q === undefined ? undefined : `${Math.round(p! * 100)}% ${di || ''}`.trim()}>
    {!!q && <i className={'pieno' + (q === 1 ? ' tutto' : '')} />}
    <div className="rl"><span>{l}</span><span className="ri"><Ic size={15} /></span></div><div className="mid" style={{ fontSize: String(v).length > 12 ? 17 : 30 }}>{typeof v === 'string' || typeof v === 'number' ? <Conta v={v} /> : v}</div>{s && <div className="rs">{s}</div>}</div>;
};
export const Barre = ({ righe, vuoto, pieno }: { righe: { k: string; l: string; v: number; t: string; c: string }[]; vuoto: string; pieno?: number }) => {
  const max = pieno || Math.max(1e-9, ...righe.map(r => r.v));
  return righe.length ? <div className="stack" style={{ gap: 10 }}>{righe.map(r => <div key={r.k}><div className="row" style={{ flexWrap: 'nowrap', gap: 8 }}><span className="grow" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.l}</span><b>{r.t}</b></div>
    <div className="bar"><i style={{ width: `${Math.max(2, r.v / max * 100)}%`, background: r.c }} /></div></div>)}</div> : <p className="empty">{vuoto}</p>;
};
const IC_S: [RegExp, React.ReactNode][] = [[/progetto/i, <FolderKanban size={18} />], [/abitudini/i, <Repeat size={18} />], [/ora|timer/i, <Clock size={18} />], [/tempo/i, <ListChecks size={18} />], [/giorni|settimane/i, <CalendarDays size={18} />], [/./, <BarChart3 size={18} />]];
const Scheda = ({ t, r, children }: { t: string; r?: string; children: React.ReactNode }) => <div className="card" style={{ minWidth: 0 }}><div className="ch">{IC_S.find(x => x[0].test(t))![1]}<h2>{t}</h2>{r && <span className="r">{r}</span>}</div>{children}</div>;

/** la serie di giorni con focus più lunga di sempre */
const serieMax = () => { let f = 0, m = 0, p = ''; [...new Set(F.sessions.filter(s => s.sec > 0 && s.mode !== 'break').map(s => s.date))].sort().forEach(d => { f = p && addDays(p, 1) === d ? f + 1 : 1; m = Math.max(m, f); p = d; }); return Math.max(m, streak()); };
/** tutti i numeri del periodo scelto, ognuno confrontato con il periodo prima di pari durata */
export function Numeri({ days }: { days: string[] }) {
  const n = days.length, prev = range(addDays(days[0], -n), addDays(days[0], -1));
  const conta = (ds: string[]) => { const ss = F.sessions.filter(s => ds.includes(s.date) && s.mode !== 'break' && s.sec > 0), sec = ss.reduce((a, s) => a + s.sec, 0), att = new Set(ss.map(s => s.date)).size, vt = ss.filter(s => s.rating);
    return { ss, sec, att, fatte: doneCountIn(ds), media: att ? sec / att : 0, lunga: ss.length ? sec / ss.length : 0, pausa: pauseIn(ds).sec, voto: media(vt.map(s => s.rating!)), score: score(ds).total,
      intere: ss.length ? Math.round(ss.filter(s => s.completed).length / ss.length * 100) : 0 }; };
  const a = conta(days), b = conta(prev), gm = F.settings.goalMin * 60, centrati = days.filter(d => secOn(d) >= gm).length;
  return <div className="kpi">
    <Riquadro l="Ore di focus" v={fmtMin(a.sec / 60)} s={delta(a.sec, b.sec)} p={a.sec / (gm * n)} di={`dell'obiettivo del periodo (${fmtMin(gm * n / 60)})`} />
    <Riquadro l="Media nei giorni lavorati" v={fmtMin(a.media / 60)} s={delta(a.media, b.media)} p={a.media / gm} di="dell'obiettivo del giorno" />
    <Riquadro l="Giorni lavorati" v={`${a.att} su ${n}`} s={delta(a.att, b.att)} p={a.att / n} di="dei giorni" />
    <Riquadro l="Serie di giorni" v={streak()} s="attiva adesso" p={streak() / Math.max(1, serieMax())} di="della tua serie più lunga" />
    <Riquadro l="Sessioni" v={a.ss.length} s={delta(a.ss.length, b.ss.length)} />
    <Riquadro l="Durata media" v={fmtMin(a.lunga / 60)} s={delta(a.lunga, b.lunga)} />
    <Riquadro l="Portate fino in fondo" v={a.ss.length ? a.intere + '%' : '—'} s={b.ss.length ? `prima: ${b.intere}%` : ''} p={a.intere / 100} di="delle sessioni" />
    <Riquadro l="Pause" v={fmtMin(a.pausa / 60)} s={delta(a.pausa, b.pausa)} p={a.pausa / Math.max(1, a.pausa + a.sec)} di="del tempo tra focus e pause" />
    <Riquadro l="Attività completate" v={a.fatte} s={delta(a.fatte, b.fatte)} />
    <Riquadro l="Voto medio" v={a.voto ? a.voto.toFixed(1) + '/5' : '—'} s={b.voto ? `prima: ${b.voto.toFixed(1)}/5` : ''} p={a.voto / 5} di="del voto massimo" />
    <Riquadro l="Punteggio focus" v={a.score + '/100'} s={b.ss.length ? `prima: ${b.score}/100` : ''} p={a.score / 100} />
    <Riquadro l="Obiettivo del giorno" v={`${centrati} ${centrati === 1 ? 'volta' : 'volte'}`} s={`su ${n} giorni`} p={centrati / n} di="dei giorni" />
  </div>;
}

export function Grafici({ days }: { days: string[] }) {
  const ss = F.sessions.filter(s => days.includes(s.date) && s.mode !== 'break' && s.sec > 0), ore = (l: typeof ss) => l.reduce((a, s) => a + s.sec, 0) / 3600, f = (v: number) => fmtMin(v * 60);
  const andamento = days.length > 31
    ? [...new Set(days.map(mondayOf))].map(m => ({ l: dayLabel(m, { day: 'numeric', month: 'numeric' }), v: ore(ss.filter(s => mondayOf(s.date) === m)), tip: 'Settimana del ' + dayLabel(m, { day: 'numeric', month: 'long' }) }))
    : days.map(d => ({ l: days.length > 7 ? String(parse(d).getDate()) : cap(dayLabel(d, { weekday: 'short' })), v: secOn(d) / 3600, tip: dayLabel(d) }));
  const settimana = [1, 2, 3, 4, 5, 6, 0].map(g => ({ l: ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'][g], v: ore(ss.filter(s => parse(s.date).getDay() === g)) }));
  const fasce = Array.from({ length: 12 }, (_, i) => ({ l: pad(i * 2), v: ore(ss.filter(s => Math.floor(new Date(s.start).getHours() / 2) === i)), tip: `${pad(i * 2)}:00–${pad(i * 2 + 2)}:00` }));
  const gruppi = (chiave: (s: typeof ss[number]) => string) => { const m: Record<string, typeof ss> = {}; ss.forEach(s => (m[chiave(s)] ||= []).push(s)); return Object.entries(m).map(([k, l]) => ({ k, ore: ore(l), n: l.length })).sort((a, b) => b.ore - a.ore); };
  const progetto = (id: string) => F.projects.find(p => p.id === id);
  const top = gruppi(s => { const t = F.tasks.find(x => x.id === s.taskId), h = F.habits.find(x => x.id === s.habitId); return t ? conE(t) + t.title : h ? conE(h) + h.name : s.name || 'Senza attività'; }).slice(0, 8);
  const abitudini = F.habits.map(h => { const due = days.filter(d => habitDue(h, d)), ok = due.filter(d => h.days.includes(d)).length; return { h, ok, due: due.length }; }).filter(x => x.due);
  // ultime 12 settimane, un quadretto per giorno: più è pieno, più ore
  const quadri = range(addDays(mondayOf(today()), -77), addDays(mondayOf(today()), 6)), massimo = Math.max(1, ...quadri.map(d => secOn(d)));
  // i record guardano tutta la storia, non solo il periodo scelto
  const tutte = F.sessions.filter(s => s.mode !== 'break' && s.sec > 0), perGiorno: Record<string, number> = {}, perSett: Record<string, number> = {};
  tutte.forEach(s => { perGiorno[s.date] = (perGiorno[s.date] || 0) + s.sec; perSett[mondayOf(s.date)] = (perSett[mondayOf(s.date)] || 0) + s.sec; });
  const giorni = Object.keys(perGiorno).sort(), meglio = (m: Record<string, number>) => Object.entries(m).sort((a, b) => b[1] - a[1])[0];
  let fila = 0, lunga = 0; giorni.forEach((d, i) => { fila = i && addDays(giorni[i - 1], 1) === d ? fila + 1 : 1; lunga = Math.max(lunga, fila); });
  const g = meglio(perGiorno), w = meglio(perSett), sm = tutte.reduce((a, s) => Math.max(a, s.sec), 0), corto = (d: string) => dayLabel(d, { day: 'numeric', month: 'long' });
  return <>
    <div className="g2" style={{ alignItems: 'start', marginBottom: 16 }}>
      <Scheda t={days.length > 31 ? 'Ore per settimana' : 'Ore al giorno'}><Bars data={andamento} fmt={f} /></Scheda>
      <Scheda t="In che giorni lavori"><Bars data={settimana} fmt={f} /></Scheda>
      <Scheda t="A che ora lavori" r="ora di inizio"><Bars data={fasce} fmt={f} /></Scheda>
      <Scheda t="Ultime 12 settimane"><div style={{ display: 'grid', gridTemplateRows: 'repeat(7,14px)', gridAutoFlow: 'column', gridAutoColumns: 'minmax(0,1fr)', gap: 3 }}>{quadri.map(d => <span key={d} data-tip={`${dayLabel(d)}: ${fmtMin(secOn(d) / 60)}`} style={{ borderRadius: 3, border: '1px solid var(--glass2)', background: secOn(d) ? 'var(--blue)' : 'transparent', opacity: secOn(d) ? .3 + .7 * secOn(d) / massimo : d > today() ? .3 : 1 }} />)}</div></Scheda>
      <Scheda t="Tempo per progetto"><Donut data={gruppi(s => s.projectId || '').map((x, i) => ({ l: progetto(x.k)?.name || 'Senza progetto', v: x.ore, c: progetto(x.k)?.color || 'var(--sage)' }))} fmt={f} /></Scheda>
      <Scheda t="Che timer usi"><Barre vuoto="Nessuna sessione nel periodo." righe={gruppi(s => s.mode).map((x, i) => ({ k: x.k, l: `${(MODES as any)[x.k]?.l || x.k} · ${x.n} ${x.n === 1 ? 'volta' : 'volte'}`, v: x.ore, t: f(x.ore), c: COLORS[i % COLORS.length] }))} /></Scheda>
      <Scheda t="Dove va il tuo tempo" r="prime 8"><Barre vuoto="Nessuna sessione nel periodo." righe={top.map((x, i) => ({ k: x.k, l: x.k, v: x.ore, t: f(x.ore), c: COLORS[i % COLORS.length] }))} /></Scheda>
      <Scheda t="Abitudini"><Barre pieno={1} vuoto="Nessuna abitudine da seguire." righe={abitudini.map((x, i) => ({ k: x.h.id, l: `${conE(x.h)}${x.h.name} · serie ${hStreak(x.h)}`, v: x.ok / x.due, t: `${x.ok}/${x.due}`, c: COLORS[i % COLORS.length] }))} /></Scheda>
    </div>
    <h3 className="gruppo">I tuoi record</h3>
    <div className="kpi">
      <Riquadro l="Ore totali di sempre" v={fmtMin(tutte.reduce((a, s) => a + s.sec, 0) / 60)} s={`${tutte.length} sessioni`} />
      <Riquadro l="Giorno migliore" v={g ? fmtMin(g[1] / 60) : '—'} s={g ? corto(g[0]) : ''} />
      <Riquadro l="Settimana migliore" v={w ? fmtMin(w[1] / 60) : '—'} s={w ? 'dal ' + corto(w[0]) : ''} />
      <Riquadro l="Serie più lunga" v={lunga} s={lunga === 1 ? 'giorno di fila' : 'giorni di fila'} />
      <Riquadro l="Sessione più lunga" v={sm ? fmtMin(sm / 60) : '—'} />
      <Riquadro l="Giorni con focus" v={giorni.length} s="da quando usi l'app" />
      <Riquadro l="Obiettivo del giorno centrato" v={giorni.filter(d => perGiorno[d] / 60 >= F.settings.goalMin).length} s={`su ${giorni.length} giorni con focus`} p={giorni.filter(d => perGiorno[d] / 60 >= F.settings.goalMin).length / Math.max(1, giorni.length)} di="dei giorni con focus" />
      <Riquadro l="Attività completate di sempre" v={F.tasks.reduce((a, t) => a + doneDays(t).length, 0)} />
    </div>
  </>;
}
/** l'argomento di una voce, dalla pagina che apre */
const ARGOMENTI: [string, string[]][] = [['Abitudini', ['habits']], ['Attività, progetti e obiettivi', ['tasks', 'ideas', 'projects', 'goals']], ['Tracker e benessere', ['tracker']], ['Focus e organizzazione', []]];
const argomento = (c: Consiglio) => ARGOMENTI.find(([, p]) => p.includes(c.go || ''))?.[0] || 'Focus e organizzazione';
export function ProgressPage() {
  useStore(); const [n, setN] = useState(7);
  const days = range(addDays(today(), 1 - n), today()), l = consigli(days), ok = l.filter(c => c.ok), fix = l.filter(c => !c.ok), primo = fix[0];
  return <div className="page">
    <div className="row" style={{ marginBottom: 18 }}><div className="grow" style={{ minWidth: 240 }}><H1 ic={TrendingUp}>Progressi</H1><p className="sub" style={{ margin: 0 }}>I tuoi numeri, cosa va bene e cosa cambiare. Ultimi {n} giorni contro i {n} prima.</p></div>
      <div className="seg">{[7, 30, 90].map(x => <button key={x} className={n === x ? 'on' : ''} onClick={() => setN(x)}>{x} giorni</button>)}</div></div>
    <Numeri days={days} />
    {!l.length ? <div className="card" style={{ marginBottom: 16 }}><p className="empty">Servono alcune sessioni di focus: poi qui trovi i confronti e i consigli.</p></div> : <>
      <div className="card primo" style={{ marginBottom: 20 }}><div className="ch"><Compass size={18} /><h2>Da dove partire</h2></div>
        {primo ? <><b className="mid" style={{ fontSize: 21 }}>{primo.t}</b><p style={{ margin: '6px 0 12px', fontSize: 16 }}>{primo.consiglio}</p>{primo.go && <button className="btn w" onClick={() => nav.go(primo.go!)}>{primo.btn}<ArrowRight size={15} /></button>}</>
          : <p style={{ margin: 0, fontSize: 16 }}>Niente da correggere adesso. {cap(ok[0].consiglio)}</p>}</div>
      <div className="g2" style={{ alignItems: 'start', marginBottom: 20 }}>
        <div className="card"><div className="ch"><TrendingUp size={18} /><h2>Va bene</h2><span className="r">{ok.length}</span></div><div className="stack" style={{ gap: 10 }}>{ARGOMENTI.map(([a]) => { const g = ok.filter(c => argomento(c) === a); return g.length ? <React.Fragment key={a}><h3 style={{ margin: '8px 0 0', fontSize: 15 }}>{a} · {g.length}</h3>{g.map((c, i) => <Voce key={c.t + i} c={c} />)}</React.Fragment> : null; })}{!ok.length && <p className="empty">Ancora niente da segnalare: parti dal consiglio qui sopra.</p>}</div></div>
        <div className="card"><div className="ch"><Wrench size={18} /><h2>Da migliorare</h2><span className="r">{fix.length}</span></div><div className="stack" style={{ gap: 10 }}>{ARGOMENTI.map(([a]) => { const g = fix.slice(1).filter(c => argomento(c) === a); return g.length ? <React.Fragment key={a}><h3 style={{ margin: '8px 0 0', fontSize: 15 }}>{a} · {g.length}</h3>{g.map((c, i) => <Voce key={c.t + i} c={c} />)}</React.Fragment> : null; })}{fix.length < 2 && <p className="empty"><Check size={16} /> {fix.length ? 'Solo il consiglio qui sopra.' : 'Niente da correggere.'}</p>}</div></div>
      </div></>}
    <Grafici days={days} />
  </div>;
}
