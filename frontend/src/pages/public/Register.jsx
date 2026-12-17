import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Field from '../../components/Field.jsx';
import SmartImage from '../../components/SmartImage.jsx';
import { IMG } from '../../services/images.js';
import { todayStr } from '../../utils.js';

const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '', phone: '', gender: '', dateOfBirth: '', bloodGroup: '', address: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setErrors(e => ({ ...e, [k]: undefined })); };

  const validate = () => {
    const e = {};
    if (f.name.trim().length < 2) e.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) e.email = 'Enter a valid email address.';
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = 'At least 8 characters with a letter and a number.';
    if (f.confirm !== f.password) e.confirm = 'Passwords do not match.';
    if (!/^[0-9+\-\s]{7,15}$/.test(f.phone)) e.phone = 'Enter a valid phone number.';
    if (!f.gender) e.gender = 'Select your gender.';
    if (!f.dateOfBirth) e.dateOfBirth = 'Enter your date of birth.';
    return e;
  };

  const submit = async ev => {
    ev.preventDefault();
    const e = validate(); setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true); setError('');
    try {
      const { confirm, ...body } = f;
      await register(body);
      toast.success('Account created. Welcome!');
      navigate('/patient/dashboard', { replace: true });
    } catch (err) { setErrors(err.fields || {}); setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="auth-page">
      <SmartImage className="auth-bg" src={IMG.registerBg} alt="" loading="eager" />
      <div className="auth-shell auth-shell-wide">
        <form className="auth-card" onSubmit={submit} noValidate>
          <h1>Patient registration</h1>
          <p className="muted">Create your free account to book appointments online.</p>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <div className="form-grid">
            <Field label="Full name *" error={errors.name} full><input value={f.name} onChange={e => set('name', e.target.value)} maxLength={120} /></Field>
            <Field label="Email *" error={errors.email}><input type="email" value={f.email} onChange={e => set('email', e.target.value)} autoComplete="username" /></Field>
            <Field label="Phone *" error={errors.phone}><input type="tel" value={f.phone} onChange={e => set('phone', e.target.value)} maxLength={15} /></Field>
            <Field label="Password *" error={errors.password} hint="8+ characters, with a letter and a number"><input type="password" value={f.password} onChange={e => set('password', e.target.value)} autoComplete="new-password" /></Field>
            <Field label="Confirm password *" error={errors.confirm}><input type="password" value={f.confirm} onChange={e => set('confirm', e.target.value)} autoComplete="new-password" /></Field>
            <Field label="Gender *" error={errors.gender}><select value={f.gender} onChange={e => set('gender', e.target.value)}><option value="">Select…</option><option>Male</option><option>Female</option><option>Other</option></select></Field>
            <Field label="Date of birth *" error={errors.dateOfBirth}><input type="date" max={todayStr()} value={f.dateOfBirth} onChange={e => set('dateOfBirth', e.target.value)} /></Field>
            <Field label="Blood group" error={errors.bloodGroup}><select value={f.bloodGroup} onChange={e => set('bloodGroup', e.target.value)}><option value="">Unknown</option>{BLOOD.map(b => <option key={b}>{b}</option>)}</select></Field>
            <Field label="Address" error={errors.address} full><input value={f.address} onChange={e => set('address', e.target.value)} maxLength={255} /></Field>
          </div>
          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
          <p className="auth-alt">Already registered? <Link to="/login">Login</Link></p>
        </form>
      </div>
    </div>
  );
}
