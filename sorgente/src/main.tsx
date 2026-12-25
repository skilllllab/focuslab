import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { Blocco } from './pin';
import './styles.css';

/** backup di emergenza, preso dalla memoria del browser senza passare dall'app */
function copia() {
  const l = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return localStorage.getItem(k); } };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'FocusLab', v: 2, focus: l('focuslab-v2'), tracker: l('focuslab-tracker') })], { type: 'application/json' })); a.download = 'focuslab-backup-emergenza.json'; a.click();
}
class Guard extends React.Component<any, { err: any }> {
  state = { err: null as any };
  static getDerivedStateFromError(err: any) { return { err }; }
  render() {
    if (this.state.err) return <div style={{ padding: 40, color: '#16181d', background: '#ece8db', minHeight: '100vh', font: '16px Inter,system-ui' }}>
      <h2>Qualcosa non ha funzionato.</h2><p>I tuoi dati sono al sicuro. Ricarica l'app. Se il problema resta, scarica una copia da qui.</p>
      <pre style={{ whiteSpace: 'pre-wrap', opacity: .8 }}>{String(this.state.err?.message || this.state.err)}</pre>
      <button onClick={() => location.reload()} style={{ padding: '10px 20px', borderRadius: 30, border: '2px solid #16181d', background: '#16181d', color: '#faf8f2', cursor: 'pointer' }}>Ricarica</button>{' '}
      <button onClick={copia} style={{ padding: '10px 20px', borderRadius: 30, border: '2px solid #16181d', background: 'none', color: '#16181d', cursor: 'pointer' }}>Scarica i miei dati</button></div>;
    return this.props.children;
  }
}
createRoot(document.getElementById('root')!).render(<><Guard><App /></Guard><Blocco /></>);
