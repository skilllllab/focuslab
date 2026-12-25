import React, { useEffect, useRef, useState } from 'react';
import { LayoutGrid, ListChecks, CalendarDays, Target, FolderKanban, Repeat, StickyNote, BarChart3, Award, TrendingUp, Lightbulb, NotebookPen, ChevronUp, ChevronDown, Eye, EyeOff, GripVertical, Smartphone, RotateCcw, Flower2 } from 'lucide-react';
import { useStore, F, upd, MenuG } from './lib';
import { Modal, toast } from './ui';
import { POSTI, posti, salvaPosti } from './riquadri';

/** le sezioni dell'app: nome di partenza e icona */
export const SEZIONI: Record<string, [string, any]> = { dash: ['Dashboard', LayoutGrid], tasks: ['Attività', ListChecks], planner: ['Planner', CalendarDays], habits: ['Abitudini', Repeat], medita: ['Mindfulness', Flower2], tracker: ['Tracker', NotebookPen], projects: ['Progetti', FolderKanban], goals: ['Obiettivi', Target], ideas: ['Idee', Lightbulb], notes: ['Note', StickyNote], progress: ['Progressi', TrendingUp], analytics: ['Analisi', BarChart3], badges: ['Traguardi', Award] };
/** a cosa serve ogni sezione: compare fermandosi col mouse sulla voce del menu */
export const CHE: Record<string, string> = {
  dash: 'Il timer, le attività di oggi e quello che hai già fatto.', tasks: 'Le cose da fare, con priorità, scadenza e passi.', planner: 'La tua giornata a blocchi di ore, con gli avvisi.',
  habits: 'Le cose che vuoi ripetere, con la serie dei giorni.', tracker: 'Come stai: sonno, umore, energia e quello che scegli tu.', medita: 'Meditazioni e respirazioni guidate.',
  projects: 'I lavori grandi, con le ore dedicate e le loro attività.', goals: 'I traguardi che vuoi raggiungere e a che punto sei.', ideas: 'Le idee che ti vengono, da mettere poi tra le attività o nel Planner.', notes: 'I tuoi appunti liberi.',
  progress: 'Se stai migliorando e cosa puoi sistemare.', analytics: 'Grafici, statistiche e resoconti di settimana, mese e anno.', badges: 'Le stelle, i livelli e i traguardi sbloccati.',
  salva: 'Salva la giornata su Obsidian o in un file.', settings: 'Timer, suoni, avvisi, aspetto, dati e documentazione.', pers: 'Cambia le voci del menu, la Dashboard e il Tracker.' };
const PRIME = ['dash', 'tasks', 'planner', 'tracker'];  // quelle sempre in vista sul telefono, se non scegli tu
const v = (...k: string[]) => k.map(x => ({ k: x, ...(PRIME.includes(x) && { tel: true }) }));
const BASE = (): MenuG[] => [{ t: 'Ogni giorno', v: v('dash', 'tasks', 'planner', 'habits', 'tracker', 'medita') }, { t: 'Dove vai', v: v('projects', 'goals', 'ideas', 'notes') }, { t: 'Come va', v: v('progress', 'analytics', 'badges') }];
/** il menu come l'hai fatto tu; le sezioni che non c'erano quando l'hai salvato entrano accanto a quella che le precede di solito */
export const menuOra = (): MenuG[] => { const m = F.settings.menu; if (!m?.length) return BASE(); const g = m.map(x => ({ ...x, v: x.v.filter(y => SEZIONI[y.k]) })), manca = Object.keys(SEZIONI).filter(k => !g.some(x => x.v.some(y => y.k === k))); const base = BASE().flatMap(x => x.v.map(y => y.k)); manca.forEach(k => { const pre = base[base.indexOf(k) - 1], q = g.find(x => x.v.some(y => y.k === pre)) || g[g.length - 1]; q.v.splice(q.v.findIndex(y => y.k === pre) + 1 || q.v.length, 0, { k }); }); return g; };
export const nomeV = (x: { k: string; l?: string }) => x.l?.trim() || SEZIONI[x.k][0];

export const salvaMenu = (m?: MenuG[]) => upd('settings', s => ({ ...s, menu: m }));
/** mette la voce `k` nel gruppo `i` al posto `j` */
const spostata = (g: MenuG[], k: string, i: number, j: number): MenuG[] => { const x = g.flatMap(a => a.v).find(y => y.k === k)!; return g.map((a, n) => { const r = a.v.filter(y => y.k !== k); return n === i ? { ...a, v: [...r.slice(0, j), x, ...r.slice(j)] } : { ...a, v: r }; }); };
/** trascinare una voce direttamente nel menu di lato, col mouse: l'ordine cambia sotto gli occhi e si salva quando lasci */
export function useTrascina() {
  const [tr, setTr] = useState<{ k: string; m: MenuG[] } | null>(null), via = useRef<(() => void) | null>(null);
  useEffect(() => () => via.current?.(), []);
  const prendi = (k: string) => (e: React.PointerEvent) => {
    if (e.button || e.pointerType !== 'mouse' || via.current) return;
    const nav = (e.currentTarget as HTMLElement).closest('.lato')!, sy = e.clientY, id = e.pointerId; let su = false, m = menuOra();
    const mosso = (ev: PointerEvent) => { if (ev.pointerId !== id) return; if (!su) { if (Math.abs(ev.clientY - sy) < 7) return; su = true; document.body.classList.add('trascina'); } ev.preventDefault();
      let best = Infinity, v = '', dopo = false; nav.querySelectorAll<HTMLElement>('[data-v]').forEach(b => { if (b.dataset.v === k) return; const r = b.getBoundingClientRect(), c = r.top + r.height / 2, d = Math.abs(ev.clientY - c); if (d < best) { best = d; v = b.dataset.v!; dopo = ev.clientY > c; } });
      if (v) { const i = m.findIndex(g => g.v.some(x => x.k === v)); m = spostata(m, k, i, m[i].v.filter(x => x.k !== k).findIndex(x => x.k === v) + (dopo ? 1 : 0)); } setTr({ k, m }); };
    const fine = (ok: boolean) => { via.current = null; removeEventListener('pointermove', mosso); removeEventListener('pointerup', lascia); removeEventListener('pointercancel', annulla); removeEventListener('keydown', tasto, true); document.body.classList.remove('trascina'); if (!su) return;
      const zitto = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', zitto, true); setTimeout(() => removeEventListener('click', zitto, true), 60); if (ok) salvaMenu(m); setTr(null); };
    const lascia = (ev: PointerEvent) => { if (ev.pointerId === id) fine(true); }, annulla = () => fine(false), tasto = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && su) { ev.stopPropagation(); fine(false); } };
    addEventListener('pointermove', mosso, { passive: false }); addEventListener('pointerup', lascia); addEventListener('pointercancel', annulla); addEventListener('keydown', tasto, true); via.current = () => fine(false);
  };
  return { m: tr?.m || menuOra(), preso: tr?.k, prendi };
}

export function Personalizza({ da, tinta, onClose }: { da: string; tinta: (k: string) => React.CSSProperties; onClose: () => void }) {
  useStore(); const [t, setT] = useState(da), [presa, setPresa] = useState<string | null>(null), g = menuOra();
  const S = salvaMenu, V = (k: string, x: any) => S(g.map(a => ({ ...a, v: a.v.map(y => y.k === k ? { ...y, ...x } : y) })));
  const metti = (k: string, i: number, j: number) => S(spostata(g, k, i, j));
  const passo = (i: number, j: number, d: number) => { const k = g[i].v[j].k, z = j + d; if (z >= 0 && z < g[i].v.length) return metti(k, i, z); if (g[i + d]) metti(k, i + d, d < 0 ? g[i + d].v.length : 0); };
  const tel = g.flatMap(a => a.v).filter(x => x.tel && !x.off).length, P = posti();
  return <Modal wide title="Personalizza" onClose={onClose}><div className="seg" style={{ margin: '4px 0 14px' }}><button className={t === 'menu' ? 'on' : ''} onClick={() => setT('menu')}>Menu</button><button className={t === 'dash' ? 'on' : ''} onClick={() => setT('dash')}>Dashboard</button></div>
    {t === 'menu' ? <><p className="dim" style={{ marginTop: 0 }}>Trascina una voce o usa le frecce, scrivi il nome che vuoi, nascondi quello che non usi. Il telefonino segna le voci sempre in vista sul telefono, al massimo quattro.</p>
      {g.map((a, i) => <div key={i} className="mgr" onDragOver={e => { if (presa) e.preventDefault(); }} onDrop={() => { if (presa) metti(presa, i, a.v.filter(x => x.k !== presa).length); setPresa(null); }}><input className="inp mgt" value={a.t} aria-label={`Nome del gruppo ${i + 1}`} placeholder="Gruppo senza nome" onChange={e => S(g.map((x, n) => n === i ? { ...x, t: e.target.value } : x))} />
        {a.v.map((x, j) => { const Ic = SEZIONI[x.k][1], nm = nomeV(x), casa = x.k === 'dash'; return <div key={x.k} className={'mvo' + (x.off ? ' via' : '') + (presa === x.k ? ' su' : '')} style={tinta(x.k)} onDragOver={e => { if (presa) e.preventDefault(); }} onDrop={e => { e.stopPropagation(); if (presa && presa !== x.k) metti(presa, i, j); setPresa(null); }}>
          <span className="mpr" draggable onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', nm); const r = (e.currentTarget as HTMLElement).parentElement; if (r) e.dataTransfer.setDragImage(r, 12, 20); setPresa(x.k); }} onDragEnd={() => setPresa(null)}><GripVertical size={16} /><Ic size={18} /></span>
          <input className="inp" value={x.l ?? SEZIONI[x.k][0]} placeholder={SEZIONI[x.k][0]} maxLength={24} aria-label={'Nome di ' + SEZIONI[x.k][0]} onChange={e => V(x.k, { l: e.target.value === SEZIONI[x.k][0] ? undefined : e.target.value })} />
          <button className={'ib' + (x.tel ? ' acceso' : '')} aria-label={'In vista sul telefono: ' + nm} aria-pressed={!!x.tel} data-tip="Sempre in vista sul telefono" disabled={x.off} onClick={() => !x.tel && tel >= 4 ? toast('Sul telefono ce ne stanno quattro: prima togline una') : V(x.k, { tel: !x.tel || undefined })}><Smartphone size={16} /></button>
          <button className="ib" aria-label={'Sposta su: ' + nm} disabled={!i && !j} onClick={() => passo(i, j, -1)}><ChevronUp size={16} /></button><button className="ib" aria-label={'Sposta giù: ' + nm} disabled={i === g.length - 1 && j === a.v.length - 1} onClick={() => passo(i, j, 1)}><ChevronDown size={16} /></button>
          <button className="ib" aria-label={(x.off ? 'Mostra: ' : 'Nascondi: ') + nm} aria-pressed={!!x.off} data-tip={casa ? 'La Dashboard resta sempre' : x.off ? 'Mostra' : 'Nascondi'} disabled={casa} onClick={() => V(x.k, { off: !x.off || undefined, ...(!x.off && { tel: undefined }) })}>{x.off ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>; })}</div>)}
      <div className="acts"><button className="btn ghost" disabled={!F.settings.menu} onClick={() => { S(undefined); toast('Menu com\'era all\'inizio'); }}><RotateCcw size={15} />Com'era all'inizio</button><button className="btn w" onClick={onClose}>Fatto</button></div></>
    : <><p className="dim" style={{ marginTop: 0 }}>Nella Dashboard prendi un riquadro col mouse e lascialo dove vuoi. Dal telefono trascinalo dalla linguetta in alto; toccandola scegli larghezza o lo nascondi.</p>
      <div className="stack" style={{ gap: 10 }}>{POSTI.map(q => { const p = P.find(x => x.k === q.k)!; return <label key={q.k} className="row" style={{ gap: 10 }}><input type="checkbox" checked={!p.off} onChange={e => salvaPosti(P.map(x => x.k === q.k ? { ...x, off: !e.target.checked || undefined } : x))} />{q.t}</label>; })}</div>
      <div className="acts"><button className="btn ghost" disabled={!F.settings.dash} onClick={() => { salvaPosti(undefined); toast('Dashboard com\'era all\'inizio'); }}><RotateCcw size={15} />Com'era all'inizio</button><button className="btn w" onClick={onClose}>Fatto</button></div></>}
  </Modal>;
}
