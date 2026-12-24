import React, { useState } from 'react';
import testo from './documentazione.md?raw';

/* La documentazione completa dentro l'app. Il testo è `documentazione.md`, copia di quello nella cartella delle note: si cambia lì e si ricopia qui. */
const riga = (t: string) => t.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/).filter(Boolean).map((x, i) => /^\*\*/.test(x) ? <b key={i}>{x.slice(2, -2)}</b> : /^`/.test(x) ? <code key={i}>{x.slice(1, -1)}</code> : /^\*[^*]/.test(x) ? <i key={i}>{x.slice(1, -1)}</i> : x);
/** solo i segni usati in quel file: titoli, elenchi, tabelle, avvertenze e paragrafi */
function blocchi(md: string) {
  const l = md.split('\n'), out: React.ReactNode[] = [];
  const prendi = (i: number, re: RegExp) => { const r: string[] = []; while (i < l.length && re.test(l[i])) r.push(l[i++]); return r; };
  for (let i = 0; i < l.length;) {
    const t = l[i]; let r: string[];
    if (!t.trim() || /^-{3,}$/.test(t)) i++;
    else if (/^### /.test(t)) { out.push(<h4 key={i}>{riga(t.slice(4))}</h4>); i++; }
    else if (/^\|/.test(t)) { r = prendi(i, /^\|/); const c = r.filter(x => !/^\|[\s:|-]+$/.test(x)).map(x => x.replace(/^\||\|\s*$/g, '').split('|').map(y => y.trim()));
      out.push(<div className="doct" key={i}><table><thead><tr>{c[0].map((x, j) => <th key={j}>{riga(x)}</th>)}</tr></thead><tbody>{c.slice(1).map((y, k) => <tr key={k}>{y.map((x, j) => <td key={j}>{riga(x)}</td>)}</tr>)}</tbody></table></div>); i += r.length; }
    else if (/^- /.test(t)) { r = prendi(i, /^- /); out.push(<ul key={i}>{r.map(x => <li key={x}>{riga(x.slice(2))}</li>)}</ul>); i += r.length; }
    else if (/^\d+\. /.test(t)) { r = prendi(i, /^\d+\. /); out.push(<ol key={i}>{r.map(x => <li key={x}>{riga(x.replace(/^\d+\. /, ''))}</li>)}</ol>); i += r.length; }
    else if (/^> /.test(t)) { r = prendi(i, /^> /); out.push(<blockquote key={i}>{riga(r.map(x => x.slice(2)).join(' '))}</blockquote>); i += r.length; }
    else { out.push(<p key={i}>{riga(t)}</p>); i++; }
  }
  return out;
}
const PARTI = testo.replace(/\r/g, '').split(/\n(?=## )/).slice(1).map(x => { const a = x.indexOf('\n'); return { t: x.slice(3, a), md: x.slice(a + 1) }; });
const liscio = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function Documento() {
  const [q, setQ] = useState(''), n = liscio(q.trim()), l = n ? PARTI.filter(p => liscio(p.t + ' ' + p.md).includes(n)) : PARTI;
  return <div className="doc"><input className="inp" value={q} placeholder="Cerca nella documentazione…" aria-label="Cerca nella documentazione" onChange={e => setQ(e.target.value)} />
    {l.map(p => <details key={p.t}><summary>{p.t}</summary>{blocchi(p.md)}</details>)}
    {!l.length && <p className="mut">Niente su «{q.trim()}». Prova con una parola più corta.</p>}</div>;
}
