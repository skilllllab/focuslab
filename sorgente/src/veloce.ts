import { F, today, addDays, parse, ymd, fmtMin, dayLabel, conE, Prio } from './lib';

/** Aggiunta veloce: «Studiare domani alta 45m» diventa titolo, scadenza, priorità e stima.
 *  Le parole valgono solo in fondo alla frase (le date anche all'inizio): «scarpe taglia media nere» resta com'è. */
export type Pezzo = 'due' | 'prio' | 'est' | 'proj';
export interface Capito { title: string; due?: string; oggi?: boolean; priority?: Prio; est?: number; projectId?: string; pezzi: { k: Pezzo; l: string }[] }
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const MESI_L = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const GIORNI = ['domenica', 'luned', 'marted', 'mercoled', 'gioved', 'venerd', 'sabato'];
const G = '(?:oggi|domani|dopodomani|domenica|(?:lun|mart|mercol|giov|ven)(?:ed|erd)[iì]\'?|sabato)';
const DATA = `(${G}(?:\\s+prossim[oa])?|\\d{1,2}/\\d{1,2}(?:/(?:\\d{4}|\\d{2}))?|\\d{1,2}\\s+(?:${MESI_L.join('|')}|${MESI.join('|')})|(?:tra|fra)\\s+\\d{1,2}\\s+(?:giorni|giorno|settimane|settimana))`;
const FINE: [Pezzo, RegExp][] = [
  ['prio', /(?:^|\s)(?:priorit[àa]\s+)?!?(alta|media|bassa)$/],
  ['est', /(?:^|\s)(\d+(?:[.,]\d+)?\s*(?:h|ore|ora)(?:\s*(?:e\s+)?\d{1,2}\s*(?:minuti|min|m)?)?|\d{1,3}\s*(?:minuti|min|m)|mezz'?\s?ora|un'ora)$/],
  ['due', new RegExp(`(?:^|\\s)(?:(?:entro\\s+il|entro|per\\s+il|per|il)\\s+)?${DATA}$`)],
];
const INIZIO = new RegExp(`^${DATA}[,:]?\\s+`);
const CODA = /(?:^|\s)(?:di|del|della|dell'|dello|a|al|alla|da|dal|dalla|in|nel|nella|con|su|sul|sulla|e|o|taglia|qualità|scuola)$/i;
/** la data scritta a parole, o niente se non esiste (31/2) */
export function data(x: string, oggi = today()): string | undefined {
  const w = x.trim().toLowerCase().replace(/\s+prossim[oa]$/, '');
  if (w === 'oggi') return oggi; if (w === 'domani') return addDays(oggi, 1); if (w === 'dopodomani') return addDays(oggi, 2);
  let m = w.match(/^(?:tra|fra)\s+(\d+)\s+(giorn|settiman)/); if (m) return addDays(oggi, +m[1] * (m[2] === 'giorn' ? 1 : 7));
  const i = GIORNI.findIndex(g => w.startsWith(g)); if (i >= 0) return addDays(oggi, (i - parse(oggi).getDay() + 7) % 7 || 7);
  let g = 0, me = 0, a = 0;
  if ((m = w.match(/^(\d+)\/(\d+)(?:\/(\d+))?$/))) { g = +m[1]; me = +m[2]; a = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : 0; }
  else if ((m = w.match(/^(\d+)\s+([a-z]+)$/))) { g = +m[1]; me = MESI.indexOf(m[2].slice(0, 3)) + 1; } else return;
  const fa = (y: number) => { const d = new Date(y, me - 1, g); return d.getMonth() === me - 1 && d.getDate() === g ? ymd(d) : undefined; };
  const y = parse(oggi).getFullYear(); if (a) return fa(a);
  const q = fa(y); return q && q >= oggi ? q : fa(y + 1); // senza anno vale la prossima volta che arriva
}
function minuti(x: string): number {
  const w = x.toLowerCase(); if (/^mezz/.test(w)) return 30; if (/^un'ora/.test(w)) return 60;
  const h = w.match(/^(\d+(?:[.,]\d+)?)\s*(?:h|or[ea])\s*(?:e\s+)?(\d{1,2})?/); if (h) return Math.round(+h[1].replace(',', '.') * 60) + +(h[2] || 0);
  return parseInt(w);
}
/** `salta` sono i pezzi che hai detto di lasciare nel titolo */
export function leggi(testo: string, salta: Pezzo[] = []): Capito {
  const out: Capito = { title: testo.trim(), pezzi: [] }, tenuti: string[] = [];
  let t = testo.trim().replace(/\s+/g, ' ');
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9àèéìòù]/g, '');
  const metti = (k: Pezzo, v: string): boolean => {
    if (k === 'prio') { out.priority = v as Prio; out.pezzi.push({ k, l: 'priorità ' + v }); return true; }
    if (k === 'est') { const n = minuti(v); if (!(n > 0 && n <= 1440)) return false; out.est = n; out.pezzi.push({ k, l: 'stima ' + fmtMin(n) }); return true; }
    const d = data(v); if (!d) return false;
    if (d === today()) out.oggi = true; else out.due = d;
    out.pezzi.push({ k, l: d === today() ? 'oggi' : 'entro ' + dayLabel(d) }); return true;
  };
  if (!salta.includes('proj')) { const m = t.match(/(?:^|\s)#(\S+)/), n = m && norm(m[1]);
    const l = F.projects.filter(p => !p.archived), p = n ? l.find(x => norm(x.name) === n) || l.find(x => norm(x.name).startsWith(n)) : undefined;
    if (m && p) { out.projectId = p.id; out.pezzi.push({ k: 'proj', l: conE(p) + p.name }); t = t.replace(m[0], ' ').replace(/\s+/g, ' ').trim(); } }
  const visti = new Set<Pezzo>();
  for (let giro = true; giro;) {
    giro = false;
    for (const [k, re] of FINE) {
      const m = t.toLowerCase().match(re); if (!m || visti.has(k)) continue;
      const resto = t.slice(0, m.index).trim();
      if (salta.includes(k)) { visti.add(k); tenuti.unshift(t.slice(m.index).trim()); t = resto; giro = true; break; }
      if (CODA.test(resto) || !metti(k, m[1])) continue;
      visti.add(k); t = resto; giro = true; break;
    }
  }
  if (!visti.has('due')) { const m = t.toLowerCase().match(INIZIO); if (m && metti('due', m[1])) t = t.slice(m[0].length); }
  const title = [t, ...tenuti].join(' ').trim();
  if (!title) return { title: testo.trim(), pezzi: [] }; // hai scritto solo «domani»: è il titolo
  out.title = title === title.toLowerCase() || /^[a-zà-ù]/.test(testo.trim()) ? title : title.charAt(0).toUpperCase() + title.slice(1);
  return out;
}
/** i campi dell'attività che ne escono */
export const campiDi = (c: Capito) => ({ title: c.title, ...(c.priority && { priority: c.priority }), ...(c.est && { est: c.est }), ...(c.projectId && { projectId: c.projectId }), ...(c.due ? { due: c.due, today: undefined } : c.oggi ? { today: today() } : {}) });
