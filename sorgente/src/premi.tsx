import React, { useEffect, useRef, useState } from 'react';
import { Award, Camera, Cloud, LogOut, Pencil, Plus, Star, Trash2, UserRound } from 'lucide-react';
import { F, upd, useStore, today, addDays, uid, dayLabel, cap, range, fmtMin, badges, Badge, preso, livello, stelle, LIVELLI, KINDS, BMODES, SCOPES, modeOf, conta, stelleDi, sayBadge, sayVal, controllaPremi, conE, score, MyBadge, BadgeKind, BadgeScope, BadgeMode, sync, esciSito, inArtifact } from './lib';
import { conto } from './conto';
import { Modal, Txt, toast, EmojiInp, nav, H1 } from './ui';

/** La medaglia del livello: disco del colore del livello con la stella dentro. */
export function Medaglia({ size = 44, c }: { size?: number; c: string }) {
  return <span className="medaglia" style={{ width: size, height: size, background: c }}><Star size={size * .5} fill="currentColor" /></span>;
}

/* ---- creare o cambiare un traguardo tuo ---- */
export function MyBadgeEditor({ b, onClose }: { b?: MyBadge; onClose: () => void }) {
  const st = useStore();
  const [d, setD] = useState<Partial<MyBadge>>(b || { kind: 'totale', target: 10, scope: 'all', mode: 'ripeti' });
  const [named, setNamed] = useState(!!b); // finché non scrivi tu il nome, lo propongo io
  const sc = (d.scope || 'all') as BadgeScope;
  const list: { id: string; name: string; emoji?: string }[] = sc === 'project' ? st.projects : sc === 'goal' ? st.goals : sc === 'habit' ? st.habits : [];
  const kinds = (Object.keys(KINDS) as BadgeKind[]).filter(k => KINDS[k].scopes.includes(sc));
  const kind = (kinds.includes(d.kind as BadgeKind) ? d.kind : kinds[0]) as BadgeKind;
  const k = KINDS[kind], mode = modeOf({ kind, mode: d.mode });
  const auto = sayBadge({ id: '', name: '', kind, target: d.target || 0, scope: sc, refId: d.refId, mode });
  const name = named ? (d.name || '') : auto;
  const pick = (p: Partial<MyBadge>) => setD(x => ({ ...x, ...p }));
  const c = conta(kind, d.target || 0, mode, sc, d.refId);
  const save = () => {
    const nm = name.trim();
    if (!nm) return toast('Dai un nome al traguardo');
    if (!(d.target! > 0)) return toast('Il traguardo deve essere maggiore di zero');
    if (k.unit !== 'h' && !Number.isInteger(d.target)) return toast('Qui serve un numero intero');
    if (sc !== 'all' && !d.refId) return toast('Scegli su cosa vale il traguardo');
    const v: MyBadge = { id: b?.id || uid(), name: nm, emoji: d.emoji, kind, mode, target: d.target!, scope: sc, refId: sc === 'all' ? undefined : d.refId };
    upd('settings', s => ({ ...s, myBadges: b ? (s.myBadges || []).map(x => x.id === b.id ? v : x) : [...(s.myBadges || []), v] }));
    controllaPremi(true); // le volte già completate in passato contano, ma senza suonare
    onClose();
  };
  const unit = k.unit === 'h' ? 'ore' : k.unit === 'gg' ? 'giorni' : 'quante';
  return <Modal title={b ? 'Il tuo traguardo' : 'Nuovo traguardo tuo'} sub="Scegli su cosa vale, cosa conta e come si comporta." onClose={onClose}>
    <div className="stack" style={{ gap: 12, marginTop: 10 }}>
      <div className="g2" style={{ gap: 12 }}>
        <label className="f">Su cosa<select className="inp" value={sc} onChange={e => pick({ scope: e.target.value as BadgeScope, refId: undefined })}>{Object.entries(SCOPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        {sc !== 'all' && <label className="f">Quale<select className="inp" value={d.refId || ''} onChange={e => pick({ refId: e.target.value })}>
          <option value="">Scegli…</option>{list.map(x => <option key={x.id} value={x.id}>{conE(x)}{x.name}</option>)}</select></label>}
      </div>
      {sc !== 'all' && !list.length && <p className="dim" style={{ margin: 0 }}>Non hai ancora niente qui: creane uno e poi torna.</p>}
      <div className="g2" style={{ gap: 12 }}>
        <label className="f">Cosa conta<select className="inp" value={kind} onChange={e => pick({ kind: e.target.value as BadgeKind })}>{kinds.map(kk => <option key={kk} value={kk}>{KINDS[kk].l}</option>)}</select></label>
        <label className="f">Si completa a ({unit})<input className="inp" type="number" min={k.unit === 'h' ? '0.5' : '1'} step={k.unit === 'h' ? '0.5' : '1'} value={d.target || ''} onChange={e => pick({ target: +e.target.value })} /></label>
      </div>
      <div className="f"><span>Come si comporta</span><div className="seg">{k.modes.map((m: BadgeMode) => <button key={m} className={mode === m ? 'on' : ''} aria-pressed={mode === m} onClick={() => pick({ mode: m })}>{BMODES[m][0]}</button>)}</div>
        <span className="dim aiuto">{BMODES[mode][1]}</span></div>
      <div className="nomee"><label className="f">Emoji<EmojiInp value={d.emoji} onChange={v => pick({ emoji: v })} /></label>
        <label className="f">Nome<input className="inp" value={name} onChange={e => { setNamed(true); pick({ name: e.target.value }); }} placeholder="es. La mia giornata record" maxLength={60} /></label></div>
      <p className="dim" style={{ margin: 0 }}>Vale <b>{stelleDi(kind, d.target || 0)} ⭐</b> ogni volta. Adesso sei a {sayVal(c.val, k.unit)}{c.hits.length ? `, già completato ${c.hits.length} ${c.hits.length === 1 ? 'volta' : 'volte'}` : ''}{sc !== 'all' && !d.refId ? ' (scegli quale)' : ''}.</p>
    </div>
    <div className="acts">{b && <button className="btn ghost danger" style={{ marginRight: 'auto' }} onClick={() => { upd('settings', s => ({ ...s, myBadges: (s.myBadges || []).filter(x => x.id !== b.id) })); controllaPremi(true); onClose(); }}><Trash2 size={15} />Elimina</button>}
      <button className="btn ghost" onClick={onClose}>Annulla</button><button className="btn w" onClick={save}>Salva</button></div>
  </Modal>;
}

function BadgeCard({ b, onEdit }: { b: Badge; onEdit: () => void }) {
  const s = useStore(), fatto = preso(b), n = b.hits.length, last = b.hits[n - 1];
  const primo = s.sessions.reduce((a, x) => !a || x.date < a ? x.date : a, '');
  return <div className="card bdg" style={{ background: 'var(--card2)', boxShadow: fatto ? 'var(--sh)' : 'none' }}>
    <div className="row" style={{ flexWrap: 'nowrap' }}><span className={'bem' + (n ? ' on' : '')}>{b.emoji || <Award size={18} />}</span><b className="grow">{b.name}</b>
      {b.mine && <button className="ib" aria-label="Modifica traguardo" onClick={onEdit}><Pencil size={14} /></button>}
      <span className="tag" data-tip="Stelle ogni volta che lo completi">+{b.stars} ⭐</span></div>
    <p className="dim" style={{ margin: 0 }}>{b.desc}</p>
    {b.giorno && <span className="tag" style={fatto ? { background: 'var(--olive)', color: 'var(--su)' } : undefined}>{fatto ? 'oggi fatto ✓' : 'oggi non ancora'}</span>}
    {!fatto && <div><div className="bar"><i style={{ width: Math.min(100, b.val / b.target * 100) + '%' }} /></div>
      <span className="dim" style={{ fontSize: 12 }}>{sayVal(b.val, b.unit)} di {sayVal(b.target, b.unit)}{b.gone ? ' · la cosa collegata non c\'è più' : ''}</span></div>}
    {b.giorno && <div className="gg7">{range(addDays(today(), -6), today()).map(g => { const si = b.hits.includes(g), no = !si && g < today() && !!primo && g >= primo;
      return <span key={g} className={si ? 'si' : no ? 'no' : ''} data-tip={`${dayLabel(g, { day: 'numeric', month: 'short' })}: ${si ? 'fatto' : no ? 'non fatto' : g === today() ? 'in corso' : 'nessun dato'}`}><small>{dayLabel(g, { weekday: 'narrow' })}</small>{si ? '✓' : no ? '✕' : '·'}</span>; })}</div>}
    <span className="volte">{b.mode === 'una' ? (last ? `Conquistato il ${dayLabel(last, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Si conquista una volta sola')
      : n ? <><b>Fatto {n} {n === 1 ? 'volta' : 'volte'}</b>, l'ultima il {dayLabel(last, { day: 'numeric', month: 'long' })}</> : 'Mai completato finora'}</span>
  </div>;
}

export function BadgesPage() {
  const s = useStore(); const [ed, setEd] = useState<MyBadge | null | 0>(0);
  const l = badges(), st = stelle(), lv = livello(st);
  return <div className="page">
    <div className="row"><div className="grow"><H1 ic={Award}>Traguardi</H1><p className="sub">Si completano da soli mentre lavori. Ogni volta guadagni stelle, e le stelle ti fanno salire di livello.</p></div>
      <button className="btn w" onClick={() => setEd(null)}><Plus size={16} />Nuovo traguardo</button></div>
    <div className="card" style={{ marginBottom: 20 }}>
      <div className="row" style={{ gap: 16 }}><Medaglia size={68} c={lv.c} /><div className="grow" style={{ minWidth: 200 }}>
        <div className="row" style={{ alignItems: 'baseline' }}><span className="mid">{lv.n}</span><span className="mut">livello {lv.i + 1} di {LIVELLI.length}</span><span className="mid" style={{ marginLeft: 'auto' }}>{st} ⭐</span></div>
        <div className="bar" style={{ margin: '8px 0 4px' }}><i style={{ width: lv.frac * 100 + '%', background: 'var(--yellow)' }} /></div>
        <span className="dim">{lv.next ? `Mancano ${lv.next.da - st} stelle per ${lv.next.n}` : 'Sei al livello più alto'}</span></div></div>
      <div className="livelli">{LIVELLI.map((x, i) => <span key={x.n} className={i > lv.i ? 'no' : ''} data-tip={`${x.da} stelle`}><Medaglia size={30} c={i > lv.i ? 'var(--bg2)' : x.c} /><small>{x.n}</small></span>)}</div>
    </div>
    {([['giorno', 'Ogni giorno', 'Ripartono ogni mattina.'], ['ripeti', 'Ripartono da soli', 'Appena li completi ricominciano da zero, e contano quante volte li hai fatti.'], ['una', 'Una volta sola', 'I più grandi: una volta conquistati restano tuoi.']] as [BadgeMode, string, string][]).map(([m, t, sub]) => {
      const g = l.filter(b => b.mode === m); return g.length ? <section key={m} style={{ marginBottom: 24 }}><h2>{t}</h2><p className="dim" style={{ margin: '2px 0 10px' }}>{sub}</p>
        <div className="g3">{g.map(b => <BadgeCard key={b.id} b={b} onEdit={() => setEd((s.settings.myBadges || []).find(x => x.id === b.mine) || null)} />)}</div></section> : null; })}
    {ed !== 0 && <MyBadgeEditor b={ed || undefined} onClose={() => setEd(0)} />}
  </div>;
}

/** In Dashboard: il traguardo a cui sei più vicino, con quanto ti manca. */
export function NextBadge() {
  useStore();
  const b = badges().filter(x => !preso(x) && !x.gone).sort((a, x) => x.val / x.target - a.val / a.target)[0];
  return <button className="card hov tocca" onClick={() => nav.go('badges')}><div className="ch"><Award size={18} /><h2>Prossimo traguardo</h2></div>
    {b ? <>
      <Txt className="mid" style={{ fontSize: 18, display: 'block' }}>{conE(b) + b.name}</Txt>
      <div className="bar" style={{ margin: '8px 0 6px' }}><i style={{ width: Math.min(100, b.val / b.target * 100) + '%' }} /></div>
      <span className="dim">{b.giorno ? 'Oggi' : 'Ti'} manca{b.unit === 'h' ? 'no ' + fmtMin(Math.ceil((b.target - b.val) * 60)) : Math.ceil(b.target - b.val) === 1 ? (b.unit === 'gg' ? ' 1 giorno' : ' 1') : 'no ' + Math.ceil(b.target - b.val) + (b.unit === 'gg' ? ' giorni' : '')} · +{b.stars} ⭐</span>
    </> : <span className="dim">Completati tutti per oggi. Tocca per crearne uno tuo.</span>}
  </button>;
}

/* ---- il cerchio del profilo in alto a destra ---- */
/** Ritaglia al centro e rimpicciolisce: la foto si salva insieme alle impostazioni, quindi deve pesare poco. */
const riduci = (f: File) => new Promise<string>((ok, no) => {
  const u = URL.createObjectURL(f), i = new Image();
  i.onload = () => { const c = document.createElement('canvas'), l = Math.min(i.width, i.height); c.width = c.height = 160; c.getContext('2d')!.drawImage(i, (i.width - l) / 2, (i.height - l) / 2, l, l, 0, 0, 160, 160); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .85)); };
  i.onerror = () => { URL.revokeObjectURL(u); no(new Error('immagine')); }; i.src = u;
});
export function Profilo() {
  const s = useStore(); const [open, setOpen] = useState(false), [fisso, setFisso] = useState(false), ref = useRef<HTMLDivElement>(null);
  const st = stelle(), lv = livello(st), sc = score([today()]).total, foto = s.settings.photo;
  useEffect(() => { if (!fisso) return; const c = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) { setFisso(false); setOpen(false); } }; addEventListener('mousedown', c); return () => removeEventListener('mousedown', c); }, [fisso]);
  const carica = async (f?: File) => { if (!f) return; try { const p = await riduci(f); upd('settings', x => ({ ...x, photo: p })); toast('Foto aggiornata'); } catch (e) { toast('Non riesco a leggere questa immagine'); } };
  return <div ref={ref} style={{ position: 'relative' }} onMouseEnter={() => setOpen(true)} onMouseLeave={() => !fisso && setOpen(false)}>
    <button className="avatar" style={{ borderColor: lv.c }} aria-label="Il tuo profilo" aria-expanded={open} onClick={() => { setFisso(!fisso); setOpen(!fisso); }}>{foto ? <img src={foto} alt="" /> : s.settings.name ? s.settings.name[0].toUpperCase() : <UserRound size={18} />}</button>
    {open && <div className="popw"><div className="card" style={{ background: 'var(--card)' }}>
      <div className="row" style={{ flexWrap: 'nowrap' }}><Medaglia size={46} c={lv.c} /><div className="grow"><b style={{ fontSize: 17 }}>{lv.n}</b><div className="dim">{s.settings.name || 'Il tuo profilo'}</div></div></div>
      <div className="g2 duo"><div><span className="mid">{st} ⭐</span><small>stelle</small></div><div><span className="mid">{sc}<i>/100</i></span><small>punteggio di oggi</small></div></div>
      <div className="bar"><i style={{ width: lv.frac * 100 + '%', background: 'var(--yellow)' }} /></div>
      <p className="dim" style={{ margin: '4px 0 12px' }}>{lv.next ? `${lv.next.da - st} stelle per ${lv.next.n}` : 'Livello più alto'}</p>
      <div className="row" style={{ gap: 6 }}><label className="btn sm" style={{ cursor: 'pointer' }}><Camera size={14} />{foto ? 'Cambia foto' : 'Carica foto'}<input type="file" accept="image/*" hidden onChange={e => { carica(e.target.files?.[0]); e.target.value = ''; }} /></label>
        {foto && <button className="btn sm ghost" onClick={() => upd('settings', x => ({ ...x, photo: undefined }))}>Togli</button>}
        <button className="btn sm w" onClick={() => { setOpen(false); setFisso(false); nav.go('badges'); }}>Traguardi</button></div>
      {!inArtifact() && <div className="row" style={{ gap: 8, marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--line)' }}>{conto() && sync.sito ? <><span className="dim grow" style={{ overflowWrap: 'anywhere' }}>{conto()!.email}</span><button className="btn sm" onClick={() => { esciSito(); setOpen(false); setFisso(false); toast('Sei uscito. I dati restano su questo dispositivo'); }}><LogOut size={14} />Esci</button></>
        : <><span className="dim grow">Non hai fatto l'accesso</span><button className="btn sm" onClick={() => { setOpen(false); setFisso(false); nav.acc(); }}><Cloud size={14} />Entra</button></>}</div>}
    </div></div>}
  </div>;
}
