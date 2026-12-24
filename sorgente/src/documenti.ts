import { F, T, desk, doneDays, score, pauseIn, mindIn, NOMI_MEDI, numero, NUMERICI, Campo } from './lib';
import { colonneTracker, testo, piena } from './tracker';

/* I file di Word (.docx) e di Excel (.xlsx) sono cartelle zip con dentro testo XML. Li scrivo qui, senza librerie: si aprono anche con LibreOffice. */
const enc = new TextEncoder();
const x = (s: any) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(^|[^\ud800-\udbff])[\udc00-\udfff]/g, '$1').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export function zip(files: [string, string][]) {
  const pezzi: Uint8Array[] = [], indice: Uint8Array[] = []; let pos = 0, dim = 0;
  files.forEach(([nome, testo]) => {
    const n = enc.encode(nome), d = enc.encode(testo); let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); c = (c ^ 0xffffffff) >>> 0;
    const testa = (centro: boolean) => { const v = new DataView(new ArrayBuffer(centro ? 46 : 30)), o = centro ? 2 : 0; v.setUint32(0, centro ? 0x02014b50 : 0x04034b50, true); if (centro) v.setUint16(4, 20, true); v.setUint16(4 + o, 20, true); v.setUint16(12 + o, 0x21, true); v.setUint32(14 + o, c, true); v.setUint32(18 + o, d.length, true); v.setUint32(22 + o, d.length, true); v.setUint16(26 + o, n.length, true); if (centro) v.setUint32(42, pos, true); return new Uint8Array(v.buffer); };
    const a = testa(true); indice.push(a, n); dim += a.length + n.length; const b = testa(false); pezzi.push(b, n, d); pos += b.length + n.length + d.length;
  });
  const f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, files.length, true); f.setUint16(10, files.length, true); f.setUint32(12, dim, true); f.setUint32(16, pos, true);
  return [...pezzi, ...indice, new Uint8Array(f.buffer)] as BlobPart[];
}
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PKG = 'http://schemas.openxmlformats.org/package/2006/';
const rels = (l: [string, string][]) => XML + `<Relationships xmlns="${PKG}relationships">${l.map(([t, u], i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${t}" Target="${u}"/>`).join('')}</Relationships>`;
const tipi = (l: [string, string][]) => XML + `<Types xmlns="${PKG}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${l.map(([p, t]) => `<Override PartName="${p}" ContentType="application/vnd.openxmlformats-officedocument.${t}+xml"/>`).join('')}</Types>`;

/* ---------- documento di testo ---------- */
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const pezzo = (t: string, p = '') => `<w:r>${p ? `<w:rPr>${p}</w:rPr>` : ''}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
const riga = (t: string, p = '') => t.replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2').split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(s => /^\*\*[^*]+\*\*$/.test(s) ? pezzo(s.slice(2, -2), '<w:b/>' + p) : pezzo(s, p)).join('');
const par = (stile: string, dentro: string, piu = '') => `<w:p>${stile || piu ? `<w:pPr>${stile ? `<w:pStyle w:val="${stile}"/>` : ''}${piu}</w:pPr>` : ''}${dentro}</w:p>`;
const punto = (t: string, liv: number) => par('ListParagraph', riga(t), `<w:numPr><w:ilvl w:val="${liv}"/><w:numId w:val="1"/></w:numPr>`);
function tabella(r: string[][]) {
  const n = Math.max(...r.map(y => y.length)), w = Math.floor(9638 / n), bordo = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b => `<w:${b} w:val="single" w:sz="4" w:space="0" w:color="C9C9C9"/>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${w * n}" w:type="dxa"/><w:tblBorders>${bordo}</w:tblBorders><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${w}"/>`.repeat(n)}</w:tblGrid>${r.map((y, i) => `<w:tr>${i ? '' : '<w:trPr><w:tblHeader/></w:trPr>'}${Array.from({ length: n }, (_, j) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${i ? '' : '<w:shd w:val="clear" w:color="auto" w:fill="EFEFEF"/>'}</w:tcPr>${par('', riga(y[j] || '', i ? '' : '<w:b/>'), '<w:spacing w:before="40" w:after="40"/>')}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>${par('', '')}`;
}
/** Dalla nota per Obsidian al documento: via le righe tecniche in cima, i collegamenti e la sezione vuota in fondo */
export function docx(md: string): Blob {
  const l = md.replace(/\r/g, '').replace(/^---\n[\s\S]*?\n---\n/, '').replace(/\n🔗 Vedi anche:.*\n?/g, '\n').replace(/\n## Le mie aggiunte\s*$/, '\n').split('\n'), out: string[] = [];
  for (let i = 0; i < l.length; i++) {
    const t = l[i]; let m: RegExpMatchArray | null; if (!t.trim() || /^\s*(-{3,}|\*{3,})\s*$/.test(t)) continue;
    if (/^\|/.test(t)) { const r: string[][] = []; for (; i < l.length && /^\|/.test(l[i]); i++) if (!/^\|[\s:|-]+$/.test(l[i])) r.push(l[i].replace(/^\||\|\s*$/g, '').split('|').map(c => c.trim())); i--; if (r.length) out.push(tabella(r)); }
    else if ((m = t.match(/^(#{1,3}) (.*)/))) out.push(par('Heading' + m[1].length, riga(m[2])));
    else if ((m = t.match(/^(\s*)[-*] \[([ xX])\] (.*)/))) out.push(par('', riga((m[2] === ' ' ? '☐ ' : '☑ ') + m[3]), `<w:ind w:left="${360 + (m[1].length > 1 ? 360 : 0)}" w:hanging="360"/>`));
    else if ((m = t.match(/^(\s*)[-*] (.*)/))) out.push(punto(m[2], m[1].length > 1 ? 1 : 0));
    else if ((m = t.match(/^> ?(.*)/))) out.push(par('', riga(m[1], '<w:i/><w:color w:val="666666"/>')));
    else out.push(par('', riga(t.trim())));
  }
  const st = (id: string, nome: string, prima: number, sz: number) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nome}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${prima}" w:after="100"/><w:outlineLvl w:val="${+id.slice(-1) - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${sz}"/></w:rPr></w:style>`;
  const liv = (n: number, s: string) => `<w:lvl w:ilvl="${n}"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="${s}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${360 * (n + 1)}" w:hanging="260"/></w:pPr></w:lvl>`;
  return new Blob(zip([
    ['[Content_Types].xml', tipi([['/word/document.xml', 'wordprocessingml.document.main'], ['/word/styles.xml', 'wordprocessingml.styles'], ['/word/numbering.xml', 'wordprocessingml.numbering']])],
    ['_rels/.rels', rels([['officeDocument', 'word/document.xml']])],
    ['word/_rels/document.xml.rels', rels([['styles', 'styles.xml'], ['numbering', 'numbering.xml']])],
    ['word/document.xml', XML + `<w:document ${W}><w:body>${out.join('') || par('', '')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ['word/styles.xml', XML + `<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="it-IT"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${st('Heading1', 'heading 1', 0, 36)}${st('Heading2', 'heading 2', 280, 27)}${st('Heading3', 'heading 3', 200, 23)}<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="40"/></w:pPr></w:style></w:styles>`],
    ['word/numbering.xml', XML + `<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${liv(0, '•')}${liv(1, '–')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
  ]), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

/* ---------- foglio di calcolo ---------- */
/** `g` = giorno, `o` = ora: diventano date e ore vere, così il foglio le ordina e ci fa i grafici */
type Cella = string | number | undefined | { g: string } | { o: number };
export interface Foglio { nome: string; col: string[]; righe: Cella[][] }
const seriale = (d: string) => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5) + 25569;
const col = (n: number): string => (n >= 26 ? col(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + n % 26);
export function xlsx(fogli: Foglio[]): Blob {
  const S = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const cella = (v: Cella, r: number, c: number, testa = false) => { const a = col(c) + r; if (v === undefined || v === '') return '';
    if (typeof v === 'number') return isFinite(v) ? `<c r="${a}"><v>${Math.round(v * 100) / 100}</v></c>` : '';
    if (typeof v === 'object') return 'g' in v ? `<c r="${a}" s="2"><v>${seriale(v.g)}</v></c>` : `<c r="${a}" s="3"><v>${(() => { const d = new Date(v.o); return (d.getHours() * 60 + d.getMinutes()) / 1440; })()}</v></c>`;
    return `<c r="${a}"${testa ? ' s="1"' : ''} t="inlineStr"><is><t xml:space="preserve">${x(v.slice(0, 32000))}</t></is></c>`; };
  const largo = (f: Foglio, c: number) => Math.min(48, Math.max(11, f.col[c].length + 3, ...f.righe.slice(0, 200).map(r => typeof r[c] === 'string' ? (r[c] as string).length + 2 : 0)));
  const pagina = (f: Foglio) => XML + `<worksheet ${S}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${f.col.map((_, c) => `<col min="${c + 1}" max="${c + 1}" width="${largo(f, c)}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${f.col.map((t, c) => cella(t, 1, c, true)).join('')}</row>${f.righe.map((r, i) => `<row r="${i + 2}">${r.map((v, c) => cella(v, i + 2, c)).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${col(f.col.length - 1)}${f.righe.length + 1}"/></worksheet>`;
  return new Blob(zip([
    ['[Content_Types].xml', tipi([['/xl/workbook.xml', 'spreadsheetml.sheet.main'], ['/xl/styles.xml', 'spreadsheetml.styles'], ...fogli.map((_, i) => [`/xl/worksheets/sheet${i + 1}.xml`, 'spreadsheetml.worksheet'] as [string, string])])],
    ['_rels/.rels', rels([['officeDocument', 'xl/workbook.xml']])],
    ['xl/_rels/workbook.xml.rels', rels([...fogli.map((_, i) => ['worksheet', `worksheets/sheet${i + 1}.xml`] as [string, string]), ['styles', 'styles.xml']])],
    ['xl/workbook.xml', XML + `<workbook ${S} xmlns:r="${REL}"><sheets>${fogli.map((f, i) => `<sheet name="${x(f.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/styles.xml', XML + `<styleSheet ${S}><numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="hh:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEFEFEF"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`],
    ...fogli.map((f, i) => [`xl/worksheets/sheet${i + 1}.xml`, pagina(f)] as [string, string]),
  ]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
/** I dati che stanno bene in una tabella, una pagina per tipo. Le pagine vuote non ci sono. */
export function fogli(da = '', a = '9999'): Foglio[] {
  const si = (d?: string) => !!d && d >= da && d <= a, min = (s: number) => Math.round(s / 6) / 10, P = (id?: string) => F.projects.find(p => p.id === id)?.name || '', per = (l: Iterable<string>) => { const m = new Map<string, number>(); for (const d of l) m.set(d, (m.get(d) || 0) + 1); return m; };
  const ss = F.sessions.filter(s => si(s.date)).sort((p, q) => p.start - q.start), soste = (F.settings.soste || []).filter(p => si(p.d)), medi = (F.settings.medi || []).filter(m => si(m.d));
  const fatte = per(F.tasks.flatMap(doneDays).filter(si)), abit = per(F.habits.flatMap(h => h.days).filter(si)), nS = per(ss.map(s => s.date)), foc = new Map<string, number>(); ss.forEach(s => foc.set(s.date, (foc.get(s.date) || 0) + s.sec));
  const tg = Object.keys(T.days).filter(d => si(d) && Object.keys(T.days[d]).some(k => !k.startsWith('_'))).sort(), gg = [...new Set([...nS.keys(), ...fatte.keys(), ...abit.keys(), ...soste.map(p => p.d), ...medi.map(m => m.d)])].sort(), pa = pauseIn(gg).per, mi = mindIn(gg).per;
  const cs = colonneTracker(tg), nomi = new Map<string, number>(), tit = (c: Campo) => { const u = c.ty === 'arco' ? 'ore' : c.ty === 'perc' ? '%' : c.u, b = c.l + (u ? ` (${u})` : ''), n = (nomi.get(b) || 0) + 1; nomi.set(b, n); return n > 1 ? `${b} ${n}` : b; };
  const secT = new Map<string, number>(); F.sessions.forEach(s => { if (s.taskId) secT.set(s.taskId, (secT.get(s.taskId) || 0) + s.sec); });
  return ([
    { nome: 'Giorni', col: ['Giorno', 'Focus (min)', 'Sessioni', 'Pausa (min)', 'Mindfulness (min)', 'Attività completate', 'Abitudini fatte', 'Focus Score'], righe: gg.map(d => [{ g: d }, min(foc.get(d) || 0), nS.get(d) || 0, min(pa.get(d) || 0), min(mi.get(d) || 0), fatte.get(d) || 0, abit.get(d) || 0, nS.has(d) ? score([d]).total : undefined]) },
    { nome: 'Sessioni', col: ['Giorno', 'Inizio', 'Fine', 'Nome', 'Progetto', 'Focus (min)', 'Pausa (min)', 'Portata a termine', 'Concentrazione (1-5)'], righe: ss.map(s => [{ g: s.date }, { o: s.start }, { o: s.end }, s.name, P(s.projectId), min(s.sec), min(s.pausa || 0), s.completed ? 'Sì' : 'No', s.rating]) },
    { nome: 'Pause', col: ['Giorno', 'Inizio', 'Durata (min)', 'Durante o dopo'], righe: [...ss.flatMap(s => (s.stacchi || []).map(([p, q]) => ({ d: s.date, ts: p, s: (q - p) / 1000, n: s.name || 'Sessione senza nome' }))), ...soste.map(p => ({ ...p, n: 'Pausa da sola' }))].sort((p, q) => p.ts - q.ts).map(p => [{ g: p.d }, { o: p.ts }, min(p.s), p.n]) },
    // l'ora salvata è quella della fine
    { nome: 'Mindfulness', col: ['Giorno', 'Inizio', 'Tipo', 'Durata (min)'], righe: medi.map(m => [{ g: m.d }, { o: m.ts - m.s * 1000 }, NOMI_MEDI[m.k] || m.k, min(m.s)]) },
    { nome: 'Tracker', col: ['Giorno', ...cs.map(tit)], righe: cs.length ? tg.map(d => [{ g: d }, ...cs.map(c => { const v = T.days[d]; return !piena(v, c) ? undefined : NUMERICI.includes(c.ty) ? numero(v[c.k]) ?? testo(v, c) : testo(v, c); })] as Cella[]) : [] },
    { nome: 'Attività', col: ['Attività', 'Progetto', 'Priorità', 'Scadenza', 'Stima (min)', 'Focus totale (min)', 'Completata il'], righe: F.tasks.flatMap(t => { const r = (d?: string): Cella[] => [t.title, P(t.projectId), String(t.priority || ''), t.due ? { g: t.due } : undefined, t.est, secT.has(t.id) ? min(secT.get(t.id)!) : undefined, d ? { g: d } : undefined], dd = doneDays(t).filter(si); return dd.length ? dd.map(r) : !t.done && (!da || si(t.due)) ? [r()] : []; }) },
    { nome: 'Abitudini', col: ['Giorno', 'Ora', 'Abitudine'], righe: F.habits.flatMap(h => h.days.filter(si).map(d => ({ d, h }))).sort((p, q) => p.d.localeCompare(q.d)).map(({ d, h }) => [{ g: d }, h.ore?.[d] ? { o: h.ore[d] } : undefined, h.name]) },
  ] as Foglio[]).filter(f => f.righe.length);
}
/** Consegna il file: prima la via dell'artifact, poi il download del browser. Ritorna false se hai detto di no o non è riuscito */
export async function salvaFile(filename: string, data: Blob): Promise<boolean> {
  if (desk.dl?.save) try { await desk.dl.save({ filename, data }); return true; } catch (e: any) { if (['declined', 'rate_limited', 'host_unavailable'].includes(e?.code)) return false; }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true; } catch (e) { return false; }
}
