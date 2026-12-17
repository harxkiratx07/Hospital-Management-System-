import { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Field from '../../components/Field.jsx';
import Loading from '../../components/Loading.jsx';
import { todayStr } from '../../utils.js';

const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function PatientProfile() {
  const toast = useToast();
  const { updateName } = useAuth();
  const [f, setF] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwErr, setPwErr] = useState({});

  useEffect(() => { api.get('/patient/profile').then(p => setF({ ...p, bloodGroup: p.bloodGroup || '', address: p.address || '', dateOfBirth: (p.dateOfBirth || '').slice(0, 10) })).catch(e => toast.error(e.message)); }, [toast]);
  if (!f) return <Loading />;
  const set = (k, v) => setF({ ...f, [k]: v });

  const save = async e => {
    e.preventDefault(); setBusy(true); setErrors({});
    try { const p = await api.put('/patient/profile', f); updateName(p.name); toast.success('Profile updated.'); }
    catch (err) { setErrors(err.fields || {}); toast.error(err.message); } finally { setBusy(false); }
  };
  const changePw = async e => {
    e.preventDefault(); setPwErr({});
    try { await api.post('/auth/change-password', pw); toast.success('Password changed.'); setPw({ currentPassword: '', newPassword: '' }); }
    catch (err) { setPwErr(err.fields || {}); toast.error(err.message); }
  };
  return (
    <div className="page">
      <div className="page-head"><div><h1>My profile</h1><p className="muted">Keep your details up to date.</p></div></div>
      <div className="two-panels">
        <form className="panel pad" onSubmit={save}>
          <h3>Personal details</h3>
          <div className="form-grid">
            <Field label="Full name" error={errors.name} full><input value={f.name} onChange={e => set('name', e.target.value)} /></Field>
            <Field label="Email" hint="Email cannot be changed"><input value={f.email} disabled /></Field>
            <Field label="Phone" error={errors.phone}><input value={f.phone} onChange={e => set('phone', e.target.value)} /></Field>
            <Field label="Gender" error={errors.gender}><select value={f.gender} onChange={e => set('gender', e.target.value)}><option>Male</option><option>Female</option><option>Other</option></select></Field>
            <Field label="Date of birth" error={errors.dateOfBirth}><input type="date" max={todayStr()} value={f.dateOfBirth} onChange={e => set('dateOfBirth', e.target.value)} /></Field>
            <Field label="Blood group"><select value={f.bloodGroup} onChange={e => set('bloodGroup', e.target.value)}><option value="">Unknown</option>{BLOOD.map(b => <option key={b}>{b}</option>)}</select></Field>
            <Field label="Address" full><input value={f.address} onChange={e => set('address', e.target.value)} /></Field>
            <Field label="Medical history (set by your doctor)" full><textarea rows={3} value={f.medicalHistory || 'None recorded'} disabled /></Field>
          </div>
          <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></div>
        </form>
        <form className="panel pad" onSubmit={changePw}>
          <h3>Change password</h3>
          <Field label="Current password" error={pwErr.currentPassword}><input type="password" autoComplete="current-password" value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} /></Field>
          <Field label="New password" error={pwErr.newPassword} hint="8+ characters with a letter and a number"><input type="password" autoComplete="new-password" value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} /></Field>
          <div className="form-actions"><button className="btn btn-primary">Update password</button></div>
        </form>
      </div>
    </div>
  );
}
