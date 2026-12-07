import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../auth/AuthContext';

export function LoginPage() {
  const [search] = useSearchParams();
  return <AuthForm mode="login" expired={search.get('expired')} />;
}
export function SignupPage() { return <AuthForm mode="signup" />; }

function AuthForm({ mode, expired }) {
  const signup = mode === 'signup';
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState(expired ? 'Your session expired. Please log in again.' : '');
  const [busy, setBusy] = useState(false);
  const { signIn, authenticated } = useAuth();
  const navigate = useNavigate();
  if (authenticated) return <Navigate to="/employees" replace />;
  function change(event) { setForm((old) => ({ ...old, [event.target.name]: event.target.value })); }
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      if (signup) {
        await api.post('/user/signup', form);
        const { data } = await api.post('/user/login', { username: form.username, password: form.password });
        signIn(data); navigate('/employees', { replace: true });
      } else {
        const identity = form.email.includes('@') ? { email: form.email } : { username: form.email };
        const { data } = await api.post('/user/login', { ...identity, password: form.password });
        signIn(data); navigate('/employees', { replace: true });
      }
    } catch (err) { setError(err.response?.data?.message || 'Could not connect to the service. Please try again.'); }
    finally { setBusy(false); }
  }
  return <section className="auth-layout"><div className="auth-intro"><span className="eyebrow">PEOPLE OPERATIONS, MADE SIMPLE</span><h1>Your team,<br />in one place.</h1><p>Manage employee records, keep profile details current and find the people you need.</p></div>
    <div className="card auth-card"><div className="auth-mark">{signup ? 'Create your account' : 'Welcome back'}</div><h2>{signup ? 'Get started' : 'Sign in'}</h2><p className="muted">{signup ? 'Create an account to manage your employee list.' : 'Enter your account details to continue.'}</p>
      <form onSubmit={submit}>{error && <div role="alert" className="alert">{error}</div>}
        {signup ? <><div className="field"><label htmlFor="username">Username</label><input id="username" name="username" autoComplete="username" minLength="3" maxLength="30" required value={form.username} onChange={change} /></div><div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={change} /></div></> : <div className="field"><label htmlFor="email">Username or email</label><input id="email" name="email" autoComplete="username" required value={form.email} onChange={change} /></div>}
        <div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 6 : undefined} required value={form.password} onChange={change} /></div>
        <button className="button button-primary button-wide" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</button>
      </form><p className="auth-switch">{signup ? 'Already have an account?' : 'New to HowDesk?'} <Link to={signup ? '/login' : '/signup'}>{signup ? 'Sign in' : 'Create an account'}</Link></p>
    </div></section>;
}
