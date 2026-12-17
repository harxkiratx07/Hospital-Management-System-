import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { homeFor, useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Field from '../../components/Field.jsx';
import SmartImage from '../../components/SmartImage.jsx';
import { IMG } from '../../services/images.js';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async e => {
    e.preventDefault();
    const errs = {};
    if (!form.email.trim()) errs.email = 'Email is required.';
    if (!form.password) errs.password = 'Password is required.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true); setError('');
    try {
      const u = await login(form.email.trim(), form.password);
      toast.success(`Welcome back, ${u.name}!`);
      const from = location.state && location.state.from;
      navigate(from && from.startsWith('/' + u.role) ? from : homeFor(u.role), { replace: true });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="auth-page">
      <SmartImage className="auth-bg" src={IMG.loginBg} alt="" loading="eager" />
      <div className="auth-shell">
        <div className="auth-side">
          <img src={IMG.logo} alt="" width="56" height="56" />
          <h2>Welcome to Narayan Multispeciality Hospital</h2>
          <p>Log in to book appointments, view prescriptions and manage your care — or access your doctor / admin console.</p>
          <ul><li>✓ Secure, role-based access</li><li>✓ Book online in under a minute</li><li>✓ Your records stay private</li></ul>
        </div>
        <form className="auth-card" onSubmit={submit} noValidate>
          <h1>Sign in</h1>
          <p className="muted">Enter your account details to continue.</p>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <Field label="Email" error={errors.email}><input type="email" value={form.email} autoComplete="username" onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></Field>
          <Field label="Password" error={errors.password}><input type="password" value={form.password} autoComplete="current-password" onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Your password" /></Field>
          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
          <p className="auth-alt">New patient? <Link to="/register">Create an account</Link></p>
          <p className="auth-note">Doctor and admin accounts are created by the hospital administrator.</p>
        </form>
      </div>
    </div>
  );
}
