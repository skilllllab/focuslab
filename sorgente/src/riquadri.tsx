import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GripHorizontal, EyeOff } from 'lucide-react';
import { F, upd, Posto } from './lib';
import { toast } from './ui';

/** un riquadro della Dashboard: `x` = colonna di partenza (0-3), `w` = quante colonne occupa su quattro, `min` = quante almeno */
export interface Rq { k: string; t: string; x: number; w: number; min?: number; el: React.ReactNode }
/** nomi e posti di partenza: l'ordine è anche quello in cui si leggono sul telefono */
export const POSTI: Omit<Rq, 'el'>[] = [
  { k: 'timer', t: 'Timer', x: 0, w: 2, min: 2 }, { k: 'attivita', t: 'Attività', x: 2, w: 2, min: 2 }, { k: 'score', t: 'Punteggio focus', x: 0, w: 1 }, { k: 'badge', t: 'Prossimo traguardo', x: 0, w: 1 }, { k: 'prossimo', t: 'Prossimo', x: 1, w: 1 }, { k: 'abitudini', t: 'Abitudini', x: 1, w: 1 },
  { k: 'tre', t: 'Le tre cose di oggi', x: 2, w: 2 }, { k: 'scrivi', t: 'Scrivi al volo', x: 2, w: 2 }, { k: 'oggi', t: 'Fatto oggi', x: 2, w: 2 }, { k: 'settimana', t: 'Fatto questa settimana', x: 0, w: 4 },
];
/** ordini salvati prima che le attività passassero subito dopo il timer: si spostano una volta sola, poi vale quello che scegli tu */
const attDopoTimer = (s: Posto[]): Posto[] => { const a = s.find(p => p.k === 'attivita'), t = s.find(p => p.k === 'timer'); if (F.settings.dashV || !a || a.off || !t || t.off) return s; const r = s.filter(p => p !== a), i = r.indexOf(t) + 1, w = Math.max(2, Math.min(a.w, 4 - t.w || 4)); return [...r.slice(0, i), { ...a, w, x: t.w > 2 ? 0 : t.x >= 2 ? 0 : 2 }, ...r.slice(i)]; };
/** quello che hai scelto tu, più i riquadri nuovi che non c'erano ancora quando l'hai salvato */
export const posti = (): Posto[] => { const s = attDopoTimer((F.settings.dash || []).filter(p => POSTI.some(q => q.k === p.k))); return [...s, ...POSTI.filter(q => !s.some(p => p.k === q.k)).map(({ k, x, w }) => ({ k, x, w }))]; };
export const salvaPosti = (d?: Posto[]) => upd('settings', s => ({ ...s, dash: d, dashV: 2 }));

const GAP = 20;
type Box = { x: number; y: number; w: number; h: number };
/** ognuno scende finché trova libere le sue colonne: chi viene prima nella lista sta più in alto */
function posa(l: Posto[], H: Record<string, number>, n: number, W: number) {
  const giu = Array(n).fill(0), cw = (W - GAP * (n - 1)) / n, B: Record<string, Box> = {};
  l.forEach(p => { const w = Math.min(p.w, n), x = Math.min(n - w, p.x % n), y = Math.max(...giu.slice(x, x + w)), h = H[p.k] || 0; B[p.k] = { x: x * (cw + GAP), y, w: w * cw + (w - 1) * GAP, h }; if (h) for (let i = x; i < x + w; i++) giu[i] = y + h + GAP; });
  return { B, alto: Math.max(0, ...giu) - GAP, cw };
}
const LARGO: [number, string][] = [[1, 'Stretto'], [2, 'Metà'], [3, 'Largo'], [4, 'Intero']];
const FERMI = 'input,textarea,select,a,label,[contenteditable],[draggable=true],.menu,button:not(.card):not(.ch)';

export function Griglia({ r }: { r: Rq[] }) {
  const box = useRef<HTMLDivElement>(null), els = useRef<Record<string, HTMLDivElement | null>>({});
  const [W, setW] = useState(0), [H, setH] = useState<Record<string, number>>({}), [menu, setMenu] = useState<string | null>(null), [voce, setVoce] = useState('');
  const [tr, setTr] = useState<{ k: string; left: number; top: number; l: Posto[] } | null>(null), [quieto, setQuieto] = useState(true);
  const tutti = posti(), n = W >= 960 ? 4 : W >= 620 ? 2 : 1, vivi = tutti.filter(p => !p.off), l = tr ? tr.l : vivi, P = posa(l, H, n, W || 1);
  const vivo = useRef({ H, n, W, vivi }); vivo.current = { H, n, W, vivi };
  const misura = () => { const b = box.current; if (!b) return; setW(b.clientWidth); setH(o => { const x: Record<string, number> = {}; Object.entries(els.current).forEach(([k, e]) => { if (e?.isConnected) x[k] = e.offsetHeight; }); return Object.keys(x).length === Object.keys(o).length && Object.keys(x).every(k => x[k] === o[k]) ? o : x; }); };
  // si misura quando cambia l'elenco, poi ci pensa l'osservatore: mai a ogni ridisegno, se no due misure che si inseguono bloccano la pagina
  useLayoutEffect(() => { misura(); const o = new ResizeObserver(() => misura()); if (box.current) o.observe(box.current); Object.values(els.current).forEach(e => e && o.observe(e)); return () => o.disconnect(); }, [vivi.map(p => p.k).join(), W > 0]);
  useEffect(() => { const t = setTimeout(() => setQuieto(false), 400); return () => clearTimeout(t); }, []); // all'apertura i riquadri sono già al loro posto, senza scivolare
  useEffect(() => { if (!menu) return; const c = (e: Event) => { if (!(e.target as HTMLElement).closest?.('.rqm,.presa')) setMenu(null); }, k = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(null); addEventListener('pointerdown', c); addEventListener('keydown', k); return () => { removeEventListener('pointerdown', c); removeEventListener('keydown', k); }; }, [menu]);
  /** salva l'ordine nuovo: quelli nascosti restano in fondo, col loro posto */
  const salva = (x: Posto[]) => salvaPosti([...x, ...tutti.filter(p => p.off)]);
  const cambia = (k: string, x: Partial<Posto>) => salvaPosti(tutti.map(p => p.k === k ? { ...p, ...x } : p));
  const smetti = useRef<(() => void) | null>(null); useEffect(() => () => smetti.current?.(), []);

  const prendi = (k: string) => (e: React.PointerEvent) => {
    const t = e.target as HTMLElement, presa = !!t.closest('.presa');
    if (e.button || smetti.current || t.closest('.rqm') || !(e.currentTarget as HTMLElement).contains(t)) return;
    // col mouse si prende da dove si vuole, purché non sia un campo o un pulsante; col dito solo dalla presa, se no non si potrebbe scorrere la pagina
    if (!presa && (e.pointerType !== 'mouse' || t.closest(FERMI))) return;
    for (let a: HTMLElement | null = t; a && a !== e.currentTarget; a = a.parentElement) if (a.scrollHeight > a.clientHeight + 1 && getComputedStyle(a).overflowY !== 'visible' && e.clientX > a.getBoundingClientRect().left + a.clientLeft + a.clientWidth) return; // barra di scorrimento
    const el = els.current[k]!, r0 = el.getBoundingClientRect(), dx = e.clientX - r0.left, dy = e.clientY - r0.top, sx = e.clientX, sy = e.clientY, id = e.pointerId, area = el.closest('.content') as HTMLElement;
    let su = false, px = sx, py = sy, raf = 0, l = vivo.current.vivi;
    const muovi = () => {
      const { H, n, W, vivi } = vivo.current, b = box.current!.getBoundingClientRect(), left = px - dx - b.left, top = py - dy - b.top, me = vivi.find(p => p.k === k); if (!me) return;
      const { cw } = posa(vivi, H, n, W), w = Math.min(me.w, n), c = Math.max(0, Math.min(n - w, Math.round(left / (cw + GAP))));
      const x = n === 4 ? c : n === 2 && w === 1 ? Math.min(4 - me.w, Math.floor(me.x / 2) * 2 + c) : me.x;
      // provo tutti i posti in lista e tengo quello che lo mette più vicino a dove lo stai tenendo
      const altri = vivi.filter(p => p.k !== k), da = vivi.indexOf(me); let best = Infinity;
      for (let i = 0; i <= altri.length; i++) { const L = [...altri.slice(0, i), { ...me, x }, ...altri.slice(i)], d = Math.abs(posa(L, H, n, W).B[k].y - top) + Math.abs(i - da) * .01; if (d < best) { best = d; l = L; } }
      setTr({ k, left, top, l });
    };
    const scorri = () => { const a = area.getBoundingClientRect(), v = py < a.top + 70 ? (py - a.top - 70) / 5 : py > a.bottom - 70 ? (py - a.bottom + 70) / 5 : 0; if (v) { area.scrollTop += Math.max(-18, Math.min(18, v)); muovi(); } raf = requestAnimationFrame(scorri); };
    const mosso = (ev: PointerEvent) => { if (ev.pointerId !== id) return; px = ev.clientX; py = ev.clientY; if (!su) { if (Math.hypot(px - sx, py - sy) < 7) return; su = true; setMenu(null); document.body.classList.add('trascina'); getSelection()?.removeAllRanges(); raf = requestAnimationFrame(scorri); } ev.preventDefault(); muovi(); };
    const fine = (ok: boolean) => { smetti.current = null; cancelAnimationFrame(raf); removeEventListener('pointermove', mosso); removeEventListener('pointerup', lascia); removeEventListener('pointercancel', annulla); removeEventListener('keydown', tasto, true); document.body.classList.remove('trascina'); if (!su) return;
      // il clic che arriva dopo aver lasciato il riquadro non deve aprire niente
      const zitto = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', zitto, true); setTimeout(() => removeEventListener('click', zitto, true), 60);
      if (ok) salva(l); setTr(null); };
    const lascia = (ev: PointerEvent) => { if (ev.pointerId === id) fine(true); }, annulla = (ev: PointerEvent) => { if (ev.pointerId === id) fine(false); }, tasto = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && su) { ev.stopPropagation(); fine(false); } };
    addEventListener('pointermove', mosso, { passive: false }); addEventListener('pointerup', lascia); addEventListener('pointercancel', annulla); addEventListener('keydown', tasto, true); smetti.current = () => fine(false);
  };
  const freccia = (p: Posto, t: string) => (e: React.KeyboardEvent) => {
    const d = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<string, number[]>)[e.key]; if (!d) return; e.preventDefault();
    if (d[0]) { if (n === 1) return; const x = Math.max(0, Math.min(4 - p.w, p.x + d[0])); if (x !== p.x) { cambia(p.k, { x }); setVoce(`${t}: colonna ${x + 1}`); } return; }
    // su e giù: salta i riquadri di altre colonne, che non lo farebbero muovere
    const i = vivi.indexOf(p), y0 = P.B[p.k].y, altri = vivi.filter(q => q !== p);
    for (let j = i + d[1]; j >= 0 && j <= altri.length; j += d[1]) { const L = [...altri.slice(0, j), p, ...altri.slice(j)]; if (posa(L, H, n, W).B[p.k].y !== y0) { salva(L); setVoce(t + (d[1] < 0 ? ': spostato su' : ': spostato giù')); return; } }
  };
  const M = menu ? r.find(q => q.k === menu) : null, mp = M && vivi.find(p => p.k === menu), mb = menu && els.current[menu]?.querySelector('.presa')?.getBoundingClientRect();
  return <div ref={box} className={'dashq' + (quieto ? ' quieto' : '')} style={{ height: P.alto > 0 ? P.alto : undefined }}>
    {tr && <div className="ombra" style={{ left: P.B[tr.k].x, top: P.B[tr.k].y, width: P.B[tr.k].w, height: P.B[tr.k].h }} />}
    {W > 0 && vivi.map(p => { const q = r.find(x => x.k === p.k)!, b = P.B[p.k], su = tr?.k === p.k; return <div key={p.k} data-k={p.k} ref={e => { els.current[p.k] = e; }} className={'rq' + (su ? ' su' : '') + (!H[p.k] ? ' vuoto' : '')} style={{ left: su ? tr!.left : b.x, top: su ? tr!.top : b.y, width: b.w }} onPointerDown={prendi(p.k)} onDragStart={e => { if (tr) e.preventDefault(); }}>
      <button className="presa" aria-label={`Sposta ${q.t}`} aria-expanded={menu === p.k} data-tip={tr || menu ? undefined : 'Trascina per spostarlo, tocca per le opzioni'} onKeyDown={freccia(p, q.t)} onClick={() => setMenu(menu === p.k ? null : p.k)}><GripHorizontal size={16} /></button>
      {q.el}</div>; })}
    <span className="solo-voce" aria-live="polite">{voce}</span>
    {M && mp && mb && createPortal(<div className="rqm" role="dialog" aria-label={'Opzioni: ' + M.t} style={{ left: Math.max(10, Math.min(innerWidth - 270, mb.left + mb.width / 2 - 130)), top: Math.min(innerHeight - 170, mb.bottom + 8) }}><b>{M.t}</b>
      {n === 4 && <><span className="dim">Larghezza</span><div className="seg">{LARGO.filter(x => x[0] >= (M.min || 1)).map(([w, t]) => <button key={w} className={mp.w === w ? 'on' : ''} aria-pressed={mp.w === w} onClick={() => cambia(mp.k, { w, x: Math.min(mp.x, 4 - w) })}>{t}</button>)}</div></>}
      <button className="btn sm" onClick={() => { cambia(mp.k, { off: true }); setMenu(null); toast('Nascosto. Lo rimetti da «Personalizza»'); }}><EyeOff size={15} />Nascondi</button></div>, document.body)}
  </div>;
}
