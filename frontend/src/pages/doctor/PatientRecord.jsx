import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import Field from '../../components/Field.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loading from '../../components/Loading.jsx';
import { age, fmtDate, fmtTime } from '../../utils.js';

export default function PatientRecord() {
  const { id } = useParams();
  const toast = useToast();
  const [rec, setRec] = useState(null);
  const [err, setErr] = useState(null);
  const [meds, setMeds] = useState([]);
  const [history, setHistory] = useState('');
  const [rx, setRx] = useState({ medicineId: '', dosage: '', durationDays: 5, notes: '' });

  const load = () => api.get(`/doctor/patients/${id}`).then(r => { setRec(r); setHistory(r.patient.medicalHistory || ''); }).catch(e => setErr(e));
  useEffect(() => { setRec(null); setErr(null); load(); api.get('/doctor/medicines').then(setMeds).catch(() => {}); }, [id]); // eslint-disable-line

  if (err) return <div className="page"><div className="alert alert-error">{err.status === 403 ? 'You are not authorised to view this patient\'s records.' : err.message}</div><Link to="/doctor/patients">← Back to my patients</Link></div>;
  if (!rec) return <Loading />;
  const p = rec.patient;

  const saveHistory = async () => { try { await api.put(`/doctor/patients/${id}/history`, { medicalHistory: history }); toast.success('Medical history saved.'); } catch (e) { toast.error(e.message); } };
  const addRx = async e => {
    e.preventDefault();
    const latest = rec.visits.find(v => v.status !== 'Cancelled');
    try { await api.post(`/doctor/patients/${id}/prescriptions`, { ...rx, appointmentId: latest ? latest.id : undefined }); toast.success('Prescription added.'); setRx({ medicineId: '', dosage: '', durationDays: 5, notes: '' }); load(); }
    catch (e2) { toast.error(e2.message); }
  };

  return (
    <div className="page">
      <Link to="/doctor/patients" className="back-link">← My patients</Link>
      <div className="panel pad record-head">
        <div className="avatar big">{p.name.split(' ').map(w => w[0]).slice(0, 2).join('')}</div>
        <div><h1>{p.name}</h1><p className="muted">{p.gender} · {age(p.dateOfBirth)} yrs · Blood group {p.bloodGroup || 'unknown'} · {p.phone}</p></div>
      </div>
      <div className="two-panels">
        <div className="panel pad">
          <h3>Medical history</h3>
          <textarea rows={6} value={history} maxLength={4000} onChange={e => setHistory(e.target.value)} placeholder="Allergies, chronic conditions, past surgeries…" />
          <div className="form-actions"><button className="btn btn-primary btn-sm" onClick={saveHistory}>Save history</button></div>
        </div>
        <form className="panel pad" onSubmit={addRx}>
          <h3>Add prescription</h3>
          <div className="form-grid">
            <Field label="Medicine *" full><select required value={rx.medicineId} onChange={e => setRx({ ...rx, medicineId: e.target.value })}><option value="">Select…</option>{meds.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
            <Field label="Dosage *"><input required value={rx.dosage} maxLength={80} placeholder="e.g. Twice daily after food" onChange={e => setRx({ ...rx, dosage: e.target.value })} /></Field>
            <Field label="Days *"><input required type="number" min="1" max="365" value={rx.durationDays} onChange={e => setRx({ ...rx, durationDays: e.target.value })} /></Field>
            <Field label="Notes" full><input value={rx.notes} maxLength={255} onChange={e => setRx({ ...rx, notes: e.target.value })} /></Field>
          </div>
          <div className="form-actions"><button className="btn btn-primary btn-sm">Add prescription</button></div>
        </form>
      </div>
      <div className="two-panels">
        <div className="panel"><div className="panel-head"><h3>Visits with you</h3></div>
          {rec.visits.map(v => <div className="list-row" key={v.id}><div className="grow"><strong>{fmtDate(v.date)} · {fmtTime(v.time)}</strong><small>{v.reason || '—'}</small></div><StatusBadge value={v.status} /></div>)}
        </div>
        <div className="panel"><div className="panel-head"><h3>Prescription history</h3></div>
          {rec.prescriptions.length === 0 && <p className="muted pad">No prescriptions yet.</p>}
          {rec.prescriptions.map(r => <div className="list-row" key={r.id}><div className="grow"><strong>{r.medicine}</strong><small>{r.dosage} · {r.durationDays} days · {r.doctor}</small></div><small>{fmtDate(r.date)}</small></div>)}
        </div>
      </div>
    </div>
  );
}
