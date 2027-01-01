import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiMessage } from '../../api/client.js';
import { Brand, Button, InlineError, Tabs, TextField } from '../../components/DesignSystem.jsx';
import { useAuthStore } from '../../store/auth.js';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('CUSTOMER');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);
  const navigate = useNavigate();
  const location = useLocation();

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = mode === 'login'
        ? await login({ email: form.email, password: form.password })
        : await register({ ...form, role });
      const fallback = user.role === 'FOOD_PARTNER' ? '/partner/overview' : '/';
      navigate(location.state?.from || fallback, { replace: true });
    } catch (requestError) {
      setError(apiMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page">
    <section className="auth-card" aria-labelledby="auth-title">
      <Brand />
      <h1 id="auth-title">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
      <p className="muted">Discover local food and collect it fresh from the restaurant.</p>
      <Tabs
        id="auth-mode"
        className="auth-mode tabs-inline"
        label="Account access"
        items={[{ id: 'login', label: 'Sign in' }, { id: 'register', label: 'Create account' }]}
        value={mode}
        onChange={(nextMode) => { setMode(nextMode); setError(''); }}
      />
      {mode === 'register' && <div className="role-switch" aria-label="Account type">
        <button type="button" aria-pressed={role === 'CUSTOMER'} onClick={() => setRole('CUSTOMER')}>Customer</button>
        <button type="button" aria-pressed={role === 'FOOD_PARTNER'} onClick={() => setRole('FOOD_PARTNER')}>Food partner</button>
      </div>}
      <div id="auth-mode-panel" role="tabpanel" aria-labelledby={`auth-mode-tab-${mode}`} tabIndex={-1}>
        <form onSubmit={submit}>
          {mode === 'register' && <TextField id="name" label="Full name" autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required minLength={2} maxLength={120} />}
          <TextField id="email" label="Email" type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          <TextField id="password" label="Password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required minLength={mode === 'register' ? 10 : 1} hint={mode === 'register' ? 'Use at least 10 characters.' : 'Your password stays private.'} />
          <InlineError message={error} />
          <Button type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</Button>
        </form>
      </div>
      <p className="auth-back"><Link to="/">Back to browsing</Link></p>
    </section>
  </main>;
}
