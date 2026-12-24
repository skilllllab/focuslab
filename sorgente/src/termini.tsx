import React, { useState } from 'react';
import { F, upd, today, sync, inArtifact, esciSito } from './lib';
import { conto, segnaConsenso } from './conto';
import { Modal } from './ui';

/** Da compilare prima di mettere online: senza, l'informativa non vale (GDPR art. 13, par. 1, lett. a) */
export const TITOLARE = { nome: 'Antonio Muscarà', email: 'skilllllab@gmail.com', regione: '' };
export const CODICE = 'https://github.com/musca97/focuslab';
export const SITO = { nome: 'SkillllLab.com', url: 'https://skilllllab.com' };
/** cambiala quando cambia la sostanza dei testi: l'app li ripropone a tutti */
export const VERS = '2026-12-24';
const chi = TITOLARE.nome || '[nome di chi gestisce il sito, da completare]', mail = TITOLARE.email || '[email, da completare]', reg = TITOLARE.regione ? ` Il database sta in: ${TITOLARE.regione}.` : '';
type Capo = [string, string[]];
export const CONDIZIONI: Capo[] = [
  ['1. Di cosa si tratta', [`FocusLab è un'app gratuita per organizzare il lavoro e tenere un diario personale. La gestisce ${chi}, contatto: ${mail}. Queste condizioni sono il contratto tra te e il gestore. Le accetti quando crei un account; se la usi senza, valgono comunque i punti 3, 7 e 8.`, `Il programma è software libero, con licenza GNU AGPL versione 3. Il codice è su ${CODICE.slice(8)}. La licenza riguarda il codice; queste condizioni riguardano il servizio.`]],
  ['2. Chi può usarla', ['Devi avere almeno 14 anni. Se ne hai meno, serve il consenso di chi esercita la responsabilità genitoriale. Se sei minorenne, leggi queste condizioni con un genitore.']],
  ['3. Non è un servizio medico', ['FocusLab non è un dispositivo medico. Non fa diagnosi e non sostituisce medici, psicologi o farmacisti. Voti, grafici, promemoria e consigli servono solo a tenere traccia di quello che scrivi.', 'Non cambiare, iniziare o sospendere una cura per qualcosa che leggi qui. Non affidarti solo all\'app per ricordarti un farmaco: gli avvisi possono non arrivare.', 'In caso di emergenza chiama il 112.']],
  ['4. Account e password', ['L\'account è facoltativo. Se lo crei, usa un\'email tua e tieni segreta la password.', 'I dati online sono cifrati con una chiave che dipende dalla tua password e che il gestore non ha. Se perdi la password e tutti i dispositivi su cui usavi l\'account, i dati online non si possono recuperare, nemmeno dal gestore.']],
  ['5. I tuoi contenuti', ['Quello che scrivi resta tuo. Il gestore non acquista diritti sui tuoi contenuti e non li usa. Sei responsabile di quello che inserisci, compresi i dati di altre persone.']],
  ['6. Uso corretto', ['Non usare l\'app per scopi illeciti, non tentare di entrare negli account altrui e non sovraccaricare il servizio. In caso di abuso grave il gestore può sospendere l\'account, avvisandoti quando possibile.']],
  ['7. Funzionamento e copie', ['L\'app è offerta gratuitamente, così com\'è. Può avere errori, interruzioni o cambiare nel tempo. Scarica ogni tanto un backup da Impostazioni → Dati.', 'Se il servizio online dovesse chiudere, sarai avvisato nell\'app con almeno 30 giorni di anticipo, salvo cause che non dipendono dal gestore.']],
  ['8. Responsabilità', ['Il gestore non risponde dei danni causati da un uso contrario a queste condizioni, da guasti di servizi altrui o dalla perdita di dati che un backup avrebbe evitato.', 'Niente in queste condizioni esclude o limita la responsabilità per dolo o colpa grave, per danni alla persona, o i diritti che la legge riconosce ai consumatori e che non si possono togliere.']],
  ['9. Smettere', ['Puoi smettere quando vuoi ed eliminare account e dati da Impostazioni → «Accesso da PC e telefono».']],
  ['10. Modifiche', ['Se queste condizioni cambiano in modo importante, l\'app te le mostra di nuovo e ti chiede di accettarle. Se non sei d\'accordo, puoi scaricare i tuoi dati ed eliminare l\'account.']],
  ['11. Legge e giudice', ['Vale la legge italiana. Se sei un consumatore, per le controversie è competente il giudice del luogo in cui hai residenza o domicilio, e restano validi i diritti previsti dalla legge del tuo Paese.']],
];
export const PRIVACY: Capo[] = [
  ['Titolare del trattamento', [`${chi}. Per qualsiasi richiesta sui tuoi dati scrivi a ${mail}.`, 'Questa informativa è data ai sensi degli articoli 13 e 9 del Regolamento (UE) 2016/679 (GDPR).']],
  ['Se la usi senza account', ['Quello che scrivi resta nel tuo browser. Il titolare non lo riceve e non può vederlo.']],
  ['Quali dati si trattano con l\'account', ['• Email, data di registrazione e degli accessi, indirizzo IP nei registri tecnici.', '• Un codice derivato dalla password. La password non viene inviata, salvo una sola volta per gli account nati prima della cifratura.', '• I contenuti che inserisci, compresi eventuali dati sulla salute (sonno, umore, farmaci, sostanze). Partono dal tuo dispositivo già cifrati: il titolare non ha la chiave e non può leggerli.', '• Numero, dimensione e data di modifica delle voci cifrate, che restano visibili.', '• La prova dei consensi che hai dato: versione dei testi e data.']],
  ['Perché, e con quale base giuridica', ['• Darti l\'account e gli stessi dati su più dispositivi: esecuzione del contratto (art. 6, par. 1, lett. b).', '• Conservare online i dati sulla salute, cifrati: il tuo consenso esplicito (art. 9, par. 2, lett. a). È facoltativo: senza, puoi usare l\'app senza account.', '• Sicurezza del sito e registri tecnici: legittimo interesse a proteggere il servizio (art. 6, par. 1, lett. f).', 'Nessuna pubblicità, nessuna statistica sull\'uso, nessuna profilazione e nessuna decisione automatizzata ai sensi dell\'art. 22. I consigli dell\'app sono calcolati sul tuo dispositivo.']],
  ['Chi altro riceve dati', [`• Supabase: conserva account e dati cifrati per conto del titolare (responsabile del trattamento, art. 28).${reg}`, '• GitHub: ospita il sito e registra l\'indirizzo IP di chi lo visita, per sicurezza.', '• Google Fonts: fornisce il carattere delle scritte e riceve l\'indirizzo IP.', '• Google Calendar: solo se premi quel pulsante, riceve titolo, orario e descrizione dell\'evento.', 'I dati non vengono venduti né diffusi.']],
  ['Trasferimenti fuori dall\'Unione Europea', ['Questi fornitori possono trattare alcuni dati anche fuori dall\'Unione, per esempio negli Stati Uniti. Supabase applica le clausole contrattuali tipo della Commissione europea (decisione 2021/914). Puoi chiederne informazioni al titolare.']],
  ['Per quanto tempo', ['Account e dati online restano finché non li elimini. I registri tecnici e le copie di sicurezza dei fornitori si cancellano secondo i loro tempi. I dati nel browser restano finché li cancelli tu.']],
  ['I tuoi diritti', ['Puoi chiedere accesso, rettifica, cancellazione, limitazione e portabilità dei dati, e opporti al trattamento basato sul legittimo interesse (articoli da 15 a 22). Hai risposta entro un mese.', 'Molto lo fai da solo: «Scarica backup» ti dà una copia, «Elimina account» cancella.', 'Puoi revocare il consenso in ogni momento eliminando l\'account. La revoca non rende illecito quello che è stato fatto prima.', 'Puoi presentare reclamo al Garante per la protezione dei dati personali: www.garanteprivacy.it.']],
  ['Devi dare questi dati?', ['No. L\'email serve solo per creare l\'account. Tutti i campi del Tracker sono facoltativi.']],
  ['Cookie', ['L\'app non usa cookie di profilazione. Salva i dati nella memoria del browser perché serve a farla funzionare, quindi non richiede un banner.']],
  ['Minori', ['L\'account è riservato a chi ha almeno 14 anni (art. 2-quinquies del Codice privacy). Sotto i 14 anni serve chi esercita la responsabilità genitoriale.']],
  ['Modifiche', ['Se cambia qualcosa di importante, l\'app ti mostra il testo nuovo prima di continuare.']],
];
const Testo = ({ l }: { l: Capo[] }) => <>{l.map(([t, p]) => <section key={t}><h4 style={{ margin: '16px 0 6px' }}>{t}</h4>{p.map((x, i) => <p key={i} className="mut" style={{ margin: '0 0 8px' }}>{x}</p>)}</section>)}</>;
export type Doc = 'condizioni' | 'privacy';
export const Legale = ({ doc, onClose }: { doc: Doc; onClose: () => void }) => <Modal wide title={doc === 'privacy' ? 'Informativa sulla privacy' : 'Condizioni d\'uso'} sub={'Versione del ' + VERS.split('-').reverse().join('/')} onClose={onClose}><Testo l={doc === 'privacy' ? PRIVACY : CONDIZIONI} /><div className="acts"><button className="btn w" onClick={onClose}>Chiudi</button></div></Modal>;
/** i due testi, da aprire dove servono */
export function Link() { const [d, setD] = useState<Doc | null>(null); return <><span className="row wrap" style={{ gap: 8 }}><button type="button" className="btn sm" onClick={() => setD('condizioni')}>Condizioni d'uso</button><button type="button" className="btn sm" onClick={() => setD('privacy')}>Privacy</button></span>{d && <Legale doc={d} onClose={() => setD(null)} />}</>; }
export const Spunta = ({ v, set, children }: { v: boolean; set: (v: boolean) => void; children: React.ReactNode }) => <label className="row" style={{ gap: 10, alignItems: 'flex-start', flexWrap: 'nowrap' }}><input type="checkbox" checked={v} onChange={e => set(e.target.checked)} style={{ marginTop: 3, flex: 'none' }} /><span>{children}</span></label>;
/** il consenso ai dati online: dice perché è sicuro e che si torna indietro, ma il sì sulla salute resta esplicito (GDPR art. 9) */
export const SALUTE = <><b>I tuoi dati sono al sicuro e cifrati: nessuno, a parte te, può leggerli</b> (puoi cancellarli quando vuoi).<br />Acconsento a salvarli online, compresi quelli sulla salute.</>, LETTI = 'Ho almeno 14 anni, accetto le condizioni d\'uso e ho letto l\'informativa sulla privacy.';
export const accetta = () => { upd('settings', s => ({ ...s, cond: { v: VERS, d: today() } })); };
export const daAccettare = () => !inArtifact() && sync.sito && F.settings.cond?.v !== VERS;
/** per chi usava già l'app, o quando i testi cambiano */
export function Accetta() {
  const [a, setA] = useState(false), [b, setB] = useState(false), online = !!conto();
  return <div className="ov"><div className="modal" role="dialog" aria-label="Condizioni e privacy"><h3>Condizioni e privacy</h3><p className="mut">Prima di continuare, leggi come funziona FocusLab e cosa succede ai tuoi dati. I tuoi dati sono al loro posto.</p>
    <div className="stack" style={{ gap: 14 }}><Link /><Spunta v={a} set={setA}>{LETTI}</Spunta>{online && <Spunta v={b} set={setB}>{SALUTE}</Spunta>}</div>
    <div className="acts"><button className="btn ghost" onClick={() => esciSito()}>Esci dall'account</button><button className="btn w" disabled={!a || (online && !b)} onClick={() => { accetta(); if (online) segnaConsenso(VERS).catch(() => { }); }}>Continua</button></div></div></div>;
}
