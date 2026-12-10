import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { config } from '../lib/config';

export function SettingsPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  async function onLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="screen">
      <h1 style={{ fontSize: '1.25rem', margin: '0 0 12px' }}>Settings</h1>
      <div className="card">
        <p className="label">API</p>
        <p style={{ margin: '4px 0 0', fontSize: '0.875rem' }}>{config.apiUrl}</p>
        <p className="label" style={{ marginTop: 12 }}>
          Tenant host
        </p>
        <p style={{ margin: '4px 0 0', fontSize: '0.875rem' }}>{config.tenantHost}</p>
      </div>
      <p className="muted" style={{ lineHeight: 1.5 }}>
        This is a Capacitor shell around the same ApnaSpace API as the web resident portal — not
        React Native. For a separate repo, copy the <code>apps/mobile</code> folder and set env vars
        in <code>.env</code>.
      </p>
      <button type="button" className="btn btn-primary" style={{ marginTop: 16 }} onClick={onLogout}>
        Sign out
      </button>
    </div>
  );
}