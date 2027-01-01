import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiMessage } from '../../api/client.js';
import { useAuthStore } from '../../store/auth.js';
import './auth.css';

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
      <a className="brand" href="/" aria-label="FoodView home">FoodView<i className="brand-dot" aria-hidden="true" /></a>
      <h1 id="auth-title">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
      <p>Discover local food and collect it fresh from the restaurant.</p>
      <div className="auth-mode" role="tablist" aria-label="Account access">
        <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => { setMode('login'); setError(''); }}>Sign in</button>
        <button type="button" role="tab" aria-selected={mode === 'register'} onClick={() => { setMode('register'); setError(''); }}>Create account</button>
      </div>
      {mode === 'register' && <div className="role-switch" aria-label="Account type">
        <button type="button" aria-pressed={role === 'CUSTOMER'} onClick={() => setRole('CUSTOMER')}>Customer</button>
        <button type="button" aria-pressed={role === 'FOOD_PARTNER'} onClick={() => setRole('FOOD_PARTNER')}>Food partner</button>
      </div>}
      <form onSubmit={submit}>
        {mode === 'register' && <div className="field"><label htmlFor="name">Full name</label><input id="name" autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required minLength={2} maxLength={120} /></div>}
        <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></div>
        <div className="field"><label htmlFor="password">Password</label><input id="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required minLength={mode === 'register' ? 10 : 1} /><small>{mode === 'register' ? 'Use at least 10 characters.' : 'Your password stays private.'}</small></div>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
      </form>
    </section>
  </main>;
}
