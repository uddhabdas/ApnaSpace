import { FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { config } from '../lib/config';

export function LoginPage() {
  const { accessToken, login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (accessToken) return <Navigate to="/" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const err = await login(identifier.trim(), password);
    if (err) setError(err);
    setBusy(false);
  }

  return (
    <div className="screen center" style={{ paddingBottom: 24 }}>
      <form onSubmit={onSubmit} style={{ width: '100%', maxWidth: 400 }}>
        <div className="hero">
          <h1>ApnaSpace</h1>
          <p className="muted" style={{ color: 'rgba(255,255,255,0.85)', margin: 0 }}>
            Resident app · {config.tenantHost}
          </p>
        </div>

        <label className="label">
          Email or mobile
          <input
            className="input"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
        </label>

        <label className="label" style={{ display: 'block', marginTop: 14 }}>
          Password
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {error ? <p className="error">{error}</p> : null}

        <button type="submit" className="btn btn-primary" style={{ marginTop: 20 }} disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>

        <p className="muted" style={{ marginTop: 16, lineHeight: 1.5 }}>
          Demo: use your resident credentials for the PG tenant configured in <code>VITE_TENANT_HOST</code>.
          API: {config.apiUrl}
        </p>
      </form>
    </div>
  );
}