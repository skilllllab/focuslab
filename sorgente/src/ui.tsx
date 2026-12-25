import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X, Sun, Moon, Palette, Check, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { Plasma } from './plasma';
import { F, addDays, mondayOf, parse, range, today, ymd, cap } from './lib';

/** i collegamenti tra le pagine: App ci mette le funzioni vere */
export const nav = { go: (_p: string) => { }, obs: (_k: string) => { }, pers: (_t: string) => { }, acc: () => { } };

/* ---- piccolo bus per toast e conferme ---- */
let toasts: { id: number; m: string }[] = []; let dlg: any = null; let v = 0; const ls = new Set<() => void>();
const emit = () => { v++; ls.forEach(f => f()); };
const useBus = () => useSyncExternalStore(f => { ls.add(f); return () => ls.delete(f); }, () => v);
export let quiet = false; export const setQuiet = (q: boolean) => { quiet = q; };
export function toast(m: string, force = false) { if (quiet && !force) return; const id = Math.random(); toasts = [...toasts, { id, m }]; emit(); setTimeout(() => { toasts = toasts.filter(t => t.id !== id); emit(); }, 2800); }
/** conferma con finestra dell'app (confirm() del browser non funziona qui) */
export const ask = (title: string, text = '', ok = 'Conferma', danger = true) => new Promise<boolean>(res => { dlg = { title, text, ok, danger, res }; emit(); });

/* ---- movimento: scintille quando finisci qualcosa, numeri che salgono ---- */
const fermo = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
export function festa(x: number, y: number, n = 14) {
  if (fermo() || document.hidden || !document.body.animate) return;
  const st = getComputedStyle(document.documentElement), col = ['--s-focus', '--yellow', '--s-abitudini'].map(k => st.getPropertyValue(k));
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'), a = Math.random() * 6.28, d = 24 + Math.random() * (n > 30 ? 260 : 60), z = 4 + Math.random() * (n > 30 ? 5 : 3), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d;
    e.className = 'scint'; e.setAttribute('aria-hidden', 'true'); e.style.cssText = `width:${z}px;height:${z}px;background:${col[i % col.length]}`; document.body.append(e);
    e.animate([{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 1 }, { transform: `translate(${X}px,${Y}px)`, opacity: 1, offset: .55 }, { transform: `translate(${X}px,${Y + 30}px) scale(.2)`, opacity: 0 }], { duration: 650 + Math.random() * 500, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => e.remove();
    setTimeout(() => e.remove(), 1600);
  }
}
/** ogni spunta messa (non tolta) fa partire le scintille, in tutta l'app */
document.addEventListener('click', e => { const b = (e.target as HTMLElement).closest?.('.chk,.hd'); if (b && !b.classList.contains('on')) { const r = b.getBoundingClientRect(); festa(r.left + r.width / 2, r.top + r.height / 2); } }, true);
/** un numero che sale fino al suo valore: «85», «12,5», «40%», «1h 40m». Gli altri testi restano fermi */
export function Conta({ v }: { v: string | number }) {
  const s = String(v), hm = /^(\d+)h (\d+)m$/.exec(s), un = /^(\d+)(?:([.,])(\d+))?(\D*)$/.exec(s), da = useRef(0), [t, setT] = useState(s);
  useEffect(() => {
    const fine = hm ? +hm[1] * 60 + +hm[2] : un ? +(un[1] + (un[3] ? '.' + un[3] : '')) : NaN, inizio = da.current;
    if (isNaN(fine) || fermo() || document.hidden || fine === inizio) { da.current = fine || 0; setT(s); return; }
    const scrivi = (n: number) => hm ? `${Math.floor(n / 60)}h ${Math.floor(n % 60)}m` : n.toFixed(un![3] ? un![3].length : 0).replace('.', un![2] || '.') + un![4];
    let id = 0; const t0 = performance.now(), passo = (x: number) => { const p = Math.min(1, (x - t0) / 800); if (p < 1) { setT(scrivi(inizio + (fine - inizio) * (1 - (1 - p) ** 3))); id = requestAnimationFrame(passo); } else setT(s); };
    id = requestAnimationFrame(passo); da.current = fine; const sicuro = setTimeout(() => setT(s), 1000);
    return () => { cancelAnimationFrame(id); clearTimeout(sicuro); };
  }, [s]);
  return <>{t}</>;
}

export function Overlays() {
  useBus();
  const close = (r: boolean) => { dlg.res(r); dlg = null; emit(); };
  return <>
    <div className="toasts" aria-live="polite">{toasts.map(t => <div className="toast" key={t.id}>{t.m}</div>)}</div>
    {dlg && <div className="ov sopra" onClick={e => e.target === e.currentTarget && close(false)}>
      <div className="modal" role="alertdialog" aria-label={dlg.title}>
        <h3>{dlg.title}</h3>{dlg.text && <p className="mut">{dlg.text}</p>}
        <div className="acts"><button className="btn ghost" onClick={() => close(false)}>Annulla</button><button className={'btn w'} autoFocus onClick={() => close(true)}>{dlg.ok}</button></div>
      </div></div>}
    <Tip />
  </>;
}

export function Modal({ title, sub, onClose, children, wide }: any) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  /* portale su document.body: se il modal apre dentro una `.card` (che ha backdrop-filter), senza portale
   *  `position:fixed` si ancora a quella card invece che allo schermo intero, e il resto della pagina resta visibile sopra/sotto. */
  return createPortal(<div className="ov" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div className="modal" role="dialog" aria-label={title} style={wide ? { width: 'min(680px,100%)' } : undefined}>
      <div className="row" style={{ alignItems: 'flex-start' }}><div className="grow"><h3>{title}</h3>{sub && <p className="mut" style={{ margin: '0 0 8px' }}>{sub}</p>}</div><button className="ib" aria-label="Chiudi" onClick={onClose}><X size={18} /></button></div>
      {children}
    </div></div>, document.body);
}

/* ---- tooltip globale: data-tip sempre, data-full solo se il testo è tagliato ---- */
function Tip() {
  const [t, setT] = useState<any>(null);
  useEffect(() => {
    // le voci del menu di lato (data-che): nome e a cosa servono, di fianco, dopo un attimo che ci stai sopra
    let att: any, qui: HTMLElement | null = null; const via = () => { clearTimeout(att); qui = null; setT(null); };
    const over = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest?.('[data-tip],[data-full],[data-che]') as HTMLElement;
      if (el && el === qui) return;
      if (!el) return via();
      if (el.dataset.che) { via(); const spento = F.settings.noSpieg; if (matchMedia('(hover:none)').matches || innerWidth <= 720 || (spento && !el.closest('.app.stretto'))) return; qui = el;
        att = setTimeout(() => { if (!el.isConnected) return; const r = el.getBoundingClientRect(); setT({ tit: el.getAttribute('aria-label'), text: spento ? '' : el.dataset.che, x: r.right + 10, y: Math.min(innerHeight - 44, Math.max(44, r.top + r.height / 2)), lato: true }); }, 600); return; }
      clearTimeout(att); qui = null;
      const cut = el.dataset.full && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1);
      const text = el.dataset.tip || (cut ? el.dataset.full : '');
      if (!text) return setT(null);
      const r = el.getBoundingClientRect();
      setT({ text, x: Math.min(innerWidth - 390, Math.max(8, r.left)), y: r.bottom + 8 > innerHeight - 80 ? r.top - 8 : r.bottom + 8, up: r.bottom + 8 > innerHeight - 80 });
    };
    addEventListener('mouseover', over); addEventListener('scroll', via, true); addEventListener('pointerdown', via, true); document.documentElement.addEventListener('mouseleave', via);
    return () => { clearTimeout(att); removeEventListener('mouseover', over); removeEventListener('scroll', via, true); removeEventListener('pointerdown', via, true); document.documentElement.removeEventListener('mouseleave', via); };
  }, []);
  return t ? <div className={'tip' + (t.lato ? ' che' : '')} role="tooltip" style={{ left: t.x, top: t.y, transform: t.lato ? 'translateY(-50%)' : t.up ? 'translateY(-100%)' : undefined }}>{t.tit && <b>{t.tit}</b>}{t.text}</div> : null;
}
/** testo su massimo 2 righe; se non entra, il passaggio del mouse lo mostra intero */
export const Txt = ({ children, className = '', style }: any) => <span className={'clamp ' + className} style={style} data-full={String(children)}>{children}</span>;

/* ---- anello di avanzamento ---- */
/** il titolo di una pagina, sempre con la sua icona nel colore della sezione */
export const H1 = ({ ic: Ic, children }: { ic: any; children: React.ReactNode }) => <h1><span className="hi"><Ic size={22} /></span>{children}</h1>;
export function Ring({ size = 320, stroke = 10, frac = 0, labels = [] as string[], color = 'var(--red)', children }: any) {
  const r = (size - stroke - 6) / 2, c = 2 * Math.PI * r;
  return <div className="ring" style={{ width: size, height: size }}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* anello con contorno sottile: fascia un filo più larga sotto, traccia chiara sopra, arco pieno in cima */}
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke + 3} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--bg2)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeDasharray={c} strokeDashoffset={c * (1 - frac)} style={{ transition: 'stroke-dashoffset .6s' }} />
    </svg>
    <div className="glass" />
    {labels[0] && <span className="lbl" style={{ top: -8 }}>{labels[0]}</span>}
    {labels[1] && <span className="lbl" style={{ bottom: -8 }}>{labels[1]}</span>}
    <div className="in">{children}</div>
  </div>;
}

/** il cerchio del timer: una sfera con il liquido che sale fino a `frac` */
export function Vasca({ size = 320, frac = 0, labels = [] as string[], color = 'var(--s-focus)', va = false, pausa = false, caldo = false, children }: any) {
  const p = Math.max(0, Math.min(1, frac));
  return <div className={'ring vasca' + (va ? ' va' : '') + (pausa ? ' pau' : '') + (caldo ? ' cal' : '')} style={{ width: size, height: size, '--l': color, '--p': p } as React.CSSProperties}>
    <Plasma size={size} p={p} va={va} pausa={pausa} caldo={caldo} />
    {labels[0] && <span className="lbl" style={{ top: -8 }}>{labels[0]}</span>}
    {labels[1] && <span className="lbl" style={{ bottom: -8 }}>{labels[1]}</span>}
    <div className="in">{children}</div>
  </div>;
}

/* ---- casellina dell'emoji ---- */
const pezzi = (s: string): string[] => { try { return [...new (Intl as any).Segmenter('it', { granularity: 'grapheme' }).segment(s)].map((x: any) => x.segment); } catch (e) { return Array.from(s); } };
/** l'ultima emoji scritta: niente lettere, e scriverne un'altra sostituisce quella di prima */
const soloEmoji = (s: string) => pezzi(s).filter(x => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(x)).pop();
export function EmojiInp({ value, onChange }: { value?: string; onChange: (v?: string) => void }) {
  return <input className="inp emo" value={value || ''} placeholder="🙂" aria-label="Emoji" autoComplete="off" data-tip="Apri le tue emoji (Windows + punto) e scegline una"
    onChange={e => { const t = e.target.value; if (!t) return onChange(undefined); const x = soloEmoji(t); if (x) onChange(x); else toast('Qui va solo un\'emoji: Windows + punto per aprirle'); }} />;
}

/* ---- calendario del mese: si toccano i giorni ---- */
export function MonthPick({ on, toggle, start }: { on: (d: string) => boolean; toggle: (d: string) => void; start: string }) {
  const [m, setM] = useState(start.slice(0, 8) + '01'), p = parse(m), fine = ymd(new Date(p.getFullYear(), p.getMonth() + 1, 0));
  const sposta = (n: number) => setM(ymd(new Date(p.getFullYear(), p.getMonth() + n, 1)));
  return <div className="mcal">
    <div className="row" style={{ flexWrap: 'nowrap' }}><button type="button" className="ib" aria-label="Mese precedente" onClick={() => sposta(-1)}><ChevronLeft size={16} /></button>
      <b className="grow" style={{ textAlign: 'center' }}>{cap(p.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }))}</b>
      <button type="button" className="ib" aria-label="Mese successivo" onClick={() => sposta(1)}><ChevronRight size={16} /></button></div>
    <div className="mg">{['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((l, i) => <small key={i}>{l}</small>)}
      {range(mondayOf(m), addDays(mondayOf(fine), 6)).map(d => <button type="button" key={d} className={(on(d) ? 'on' : '') + (d.slice(0, 7) !== m.slice(0, 7) ? ' fuori' : '') + (d === today() ? ' oggi1' : '')} aria-pressed={on(d)} aria-label={parse(d).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => toggle(d)}>{parse(d).getDate()}</button>)}</div>
  </div>;
}

/* ---- grafici ---- */
export function Bars({ data, fmt, hl, h = 150 }: { data: { l: string; v: number; tip?: string }[]; fmt: (v: number) => string; hl?: number; h?: number }) {
  const max = Math.max(1e-9, ...data.map(d => d.v));
  return <div className={'bars' + (data.length > 14 ? ' fitte' : '')} style={{ height: h }}>{data.map((d, i) =>
    <div key={i} className={'b' + (d.v ? '' : ' z') + (i === hl ? ' hl' : '')} data-tip={`${d.tip || d.l}: ${fmt(d.v)}`}>
      <i style={{ height: Math.max(3, d.v / max * (h - 28)) }} /><span>{d.l}</span></div>)}</div>;
}
export function Donut({ data, fmt }: { data: { l: string; v: number; c: string }[]; fmt: (v: number) => string }) {
  const tot = data.reduce((a, d) => a + d.v, 0); let acc = 0; const R = 60, C = 2 * Math.PI * R;
  if (!tot) return <p className="empty">Nessun tempo registrato nel periodo.</p>;
  return <div className="row" style={{ gap: 24, alignItems: 'center' }}>
    <svg className="torta" width="160" height="160" viewBox="0 0 160 160" style={{ transform: 'rotate(-90deg)', flex: 'none' }}>
      {data.map((d, i) => { const len = d.v / tot * C, el = <circle key={i} cx="80" cy="80" r={R} fill="none" stroke={d.c} strokeWidth="22" strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={-acc}><title>{`${d.l}: ${fmt(d.v)}`}</title></circle>; acc += len; return el; })}
    </svg>
    <div className="legend grow">{data.map((d, i) => <div key={i} data-tip={`${d.l}: ${fmt(d.v)}`}><span className="dot" style={{ background: d.c }} /><Txt className="grow">{d.l}</Txt><b style={{ fontWeight: 500 }}>{Math.round(d.v / tot * 100)}%</b></div>)}</div>
  </div>;
}
/** `data2` sovrappone una seconda serie (tratteggiata, colore `color2`) sulla stessa altezza, scalata sul proprio `max2`:
 *  serve per confrontare due grandezze diverse (es. minuti di focus e una metrica del Tracker) sullo stesso grafico. */
export function Line({ data, max = 100, h = 150, data2, max2 = 100, color2 = 'var(--red)', tip2 }: { data: { l: string; v: number | null; t?: string }[]; tip2?: (string | undefined)[]; max?: number; h?: number; data2?: (number | null)[]; max2?: number; color2?: string }) {
  const st = window.innerWidth <= 720, W = st ? 300 : 600; /* sul telefono il disegno è più stretto: scritte e punti restano leggibili */
  const mk = (vs: (number | null)[], mx: number) => vs.map((v, i) => v == null ? null : [i / Math.max(1, data.length - 1) * W, h - 20 - v / mx * (h - 34)]);
  const path = (pts: (number[] | null)[]) => pts.reduce((a: string, p, i) => p ? a + (a && pts[i - 1] ? ' L' : ' M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1) : a, '');
  const pts = mk(data.map(d => d.v), max), pts2 = data2 ? mk(data2, max2) : null;
  const every = Math.ceil(data.length / (st ? 7 : 10));
  return <svg className="linea" viewBox={`0 0 ${W} ${h}`} width="100%" style={{ overflow: 'visible', height: 'auto', maxHeight: h * 1.6 }}>
    {[0, .5, 1].map(f => <line key={f} x1="0" x2={W} y1={h - 20 - f * (h - 34)} y2={h - 20 - f * (h - 34)} stroke="var(--glass2)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />)}
    <path d={path(pts)} fill="none" stroke="var(--ink)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    {pts2 && <path d={path(pts2)} fill="none" stroke={color2} strokeWidth="2.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />}
    {pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r={st ? 3 : 4} fill="var(--ink)" data-tip={data[i].t || `${data[i].l}: ${data[i].v}`} />)}
    {pts2 && pts2.map((p, i) => p && <circle key={'b' + i} cx={p[0]} cy={p[1]} r={st ? 2.8 : 3.5} fill={color2} stroke="var(--ink)" strokeWidth="1.2" data-tip={tip2?.[i] || `${data[i].l}: ${data2![i]}`} />)}
    {data.map((d, i) => i % every === 0 && <text key={i} x={i / Math.max(1, data.length - 1) * W} y={h - 2} fill="var(--mut)" fontSize="11" fontWeight="700" textAnchor="middle">{d.l}</text>)}
  </svg>;
}

/* ---- aspetto: chiaro, scuro o come il dispositivo. Vale per questo dispositivo, non si sincronizza ---- */
export type Tema = 'chiaro' | 'scuro' | 'auto';
const buio = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
export const tema = (): Tema => { try { return (localStorage.getItem('fl-tema') as Tema) || 'scuro'; } catch (e) { return 'scuro'; } };
export const scuro = () => tema() === 'scuro' || (tema() === 'auto' && !!buio?.matches);
/* il tema è la famiglia di colori: ognuno ha la sua versione chiara e la sua scura (in fondo a styles.css) */
export type Colori = 'corallo' | 'oceano' | 'bosco';
const TEMI: [Colori, string, string, [string, string, string]][] = [['corallo', 'Corallo', 'Caldo', ['#131211', '#ff8a5c', '#6cb8f0']], ['oceano', 'Oceano', 'Blu e fresco', ['#0d1520', '#4cc3f0', '#5fd6c0']], ['bosco', 'Bosco', 'Verde e calmo', ['#101611', '#7ed491', '#f2a56b']]];
export const colori = (): Colori => { try { const c = localStorage.getItem('fl-colori') as Colori; return TEMI.some(t => t[0] === c) ? c : 'corallo'; } catch (e) { return 'corallo'; } };
const dipingi = () => { const d = document.documentElement; d.dataset.tema = scuro() ? 'scuro' : 'chiaro'; if (colori() === 'corallo') delete d.dataset.palette; else d.dataset.palette = colori();
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(d).getPropertyValue('--paper').trim()); };
const applica = () => { dipingi(); emit(); };
export const setColori = (c: Colori) => { try { localStorage.setItem('fl-colori', c); } catch (e) { } applica(); };
export const setTema = (t: Tema) => { try { localStorage.setItem('fl-tema', t); } catch (e) { } applica(); };
buio?.addEventListener?.('change', applica);
dipingi();
export function TemaScelta() { useBus(); const t = tema(); return <div className="f">Aspetto<div className="seg" style={{ alignSelf: 'flex-start' }}>{([['chiaro', 'Chiaro'], ['scuro', 'Scuro'], ['auto', 'Come il dispositivo']] as const).map(([k, l]) => <button key={k} className={t === k ? 'on' : ''} onClick={() => setTema(k)}>{l}</button>)}</div></div>; }
const Campione = ({ c }: { c: string[] }) => <span className="temac" style={{ background: c[0] }}><i style={{ background: c[1] }} /><i style={{ background: c[2] }} /></span>;
/** i temi nelle Impostazioni */
export function ColoriScelta() { useBus(); const o = colori(); return <div className="f">Tema<div className="temi">{TEMI.map(([k, l, d, c]) => <button key={k} className={o === k ? 'on' : ''} aria-pressed={o === k} onClick={() => setColori(k)}><Campione c={c} /><b>{l}</b><small>{d}</small></button>)}</div></div>; }
/** i temi in alto a destra */
export function ColoriTasto() {
  useBus(); const [ap, setAp] = useState(false), ref = useRef<HTMLDivElement>(null), o = colori();
  useEffect(() => { if (!ap) return; const c = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setAp(false); }, k = (e: KeyboardEvent) => e.key === 'Escape' && setAp(false);
    addEventListener('mousedown', c); addEventListener('keydown', k); return () => { removeEventListener('mousedown', c); removeEventListener('keydown', k); }; }, [ap]);
  return <div ref={ref} style={{ position: 'relative' }}><button className="chipbtn" aria-label="Cambia tema" aria-expanded={ap} data-tip={ap ? undefined : 'Cambia tema'} onClick={() => setAp(!ap)}><Palette size={16} /></button>
    {ap && <div className="menu temit" role="menu"><div className="solotel"><TemaScelta /></div>{TEMI.map(([k, l, d, c]) => <button key={k} role="menuitemradio" aria-checked={o === k} className="mi" onClick={() => setColori(k)}><Campione c={c} /><span className="grow"><b>{l}</b><small>{d}</small></span>{o === k && <Check size={17} />}</button>)}</div>}</div>;
}
export function TemaTasto() { useBus(); const b = scuro(); return <button className="chipbtn solopc" aria-label={b ? 'Passa al chiaro' : 'Passa allo scuro'} data-tip={b ? 'Modalità chiara' : 'Modalità scura'} onClick={() => setTema(b ? 'chiaro' : 'scuro')}>{b ? <Sun size={16} /> : <Moon size={16} />}</button>; }
/** Nelle finestre: prima le informazioni di base, il resto sotto una freccetta. `scritte` = cosa c'è già dentro, così non resta nascosto */
export function Altre({ c, scritte = [], children }: { c: string; scritte?: (string | false | undefined | null | 0)[]; children: React.ReactNode }) {
  const [ap, setAp] = useState(false), l = scritte.filter(Boolean) as string[], txt = l.join(', ');
  return <><button type="button" className="altreimp" aria-expanded={ap} onClick={() => setAp(!ap)}><SlidersHorizontal size={16} /><span className="grow"><b>Altre impostazioni</b><small>{l.length ? txt.charAt(0).toUpperCase() + txt.slice(1) : c}</small></span><ChevronDown size={17} className={'chev' + (ap ? ' up' : '')} /></button>
    {ap && <div className="stack" style={{ gap: 12 }}>{children}</div>}</>;
}
