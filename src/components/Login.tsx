import { useState } from 'react';
import { api } from '../api';
import type { Me } from '../api';
import { PROJECT } from '../../shared/project';
import RetinaLive from './RetinaLive';

const detail = (k: string) => PROJECT.details.find(([key]) => key === k)?.[1] ?? '';

export default function Login({ onLogin }: { onLogin: (me: Me) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onLogin(await api.login(username.trim(), password));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-brand" aria-hidden="true">
        <RetinaLive className="login-art" />
      </section>
      <section className="login-side">
        <form className="login" onSubmit={submit}>
          <h1>Research progress tracker</h1>
          <p className="muted">Diabetic retinopathy triage project</p>
          <div className="login-credits">
            <div><span>By</span><strong>{detail('Student')}</strong></div>
            <div><span>Supervisor</span><strong>{detail('Supervisor')}</strong></div>
          </div>
          <label>
            Username
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </section>
    </main>
  );
}
