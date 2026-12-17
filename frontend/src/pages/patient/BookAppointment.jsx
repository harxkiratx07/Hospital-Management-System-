import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../components/useFetch.js';
import SmartImage from '../../components/SmartImage.jsx';
import Field from '../../components/Field.jsx';
import { doctorPhoto, IMG } from '../../services/images.js';
import { addDaysStr, fmtDate, fmtTime, money, todayStr } from '../../utils.js';

export default function BookAppointment() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: deps } = useFetch('/public/departments');
  const { data: docs } = useFetch('/public/doctors');
  const [dep, setDep] = useState(params.get('department') || '');
  const [docId, setDocId] = useState(params.get('doctor') || '');
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState(null);
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const doctors = useMemo(() => (docs || []).filter(d => !dep || String(d.departmentId) === dep), [docs, dep]);
  const doctor = (docs || []).find(d => String(d.id) === docId);

  useEffect(() => { if (docId && !doctors.some(d => String(d.id) === docId)) setDocId(''); }, [doctors, docId]);
  useEffect(() => {
    setTime(''); setSlots(null);
    if (!docId || !date) return;
    let alive = true;
    api.get(`/public/doctors/${docId}/slots?date=${date}`).then(r => alive && setSlots(r.slots)).catch(e => { if (alive) { setSlots([]); setError(e.message); } });
    return () => { alive = false; };
  }, [docId, date]);

  const confirm = async () => {
    setBusy(true); setError('');
    try {
      await api.post('/patient/appointments', { doctorId: Number(docId), date, time, reason });
      toast.success('Appointment confirmed!');
      navigate('/patient/appointments');
    } catch (e) {
      setError(e.message); toast.error(e.message);
      if (e.status === 409) { setTime(''); api.get(`/public/doctors/${docId}/slots?date=${date}`).then(r => setSlots(r.slots)).catch(() => {}); }
    } finally { setBusy(false); }
  };

  return (
    <div className="page">
      <div className="page-head"><div><h1>Book an appointment</h1><p className="muted">Choose a department, doctor, date and an available time slot.</p></div></div>
      <div className="book-grid">
        <div className="panel pad">
          <div className="step"><span>1</span> Department &amp; doctor</div>
          <div className="form-grid">
            <Field label="Department"><select value={dep} onChange={e => setDep(e.target.value)}><option value="">All departments</option>{(deps || []).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
            <Field label="Doctor *"><select value={docId} onChange={e => setDocId(e.target.value)}><option value="">Select doctor…</option>{doctors.map(d => <option key={d.id} value={d.id}>{d.name} — {d.specialization}</option>)}</select></Field>
          </div>
          <div className="step"><span>2</span> Date</div>
          <Field label="Appointment date *" hint="Bookings open up to 90 days ahead"><input type="date" min={todayStr()} max={addDaysStr(90)} value={date} onChange={e => setDate(e.target.value)} disabled={!docId} /></Field>
          <div className="step"><span>3</span> Time slot</div>
          {!docId || !date ? <p className="muted">Select a doctor and a date to see available slots.</p>
            : slots === null ? <p className="muted">Loading slots…</p>
            : slots.length === 0 ? <div className="alert alert-info">The doctor does not work on this day. Please choose another date.</div>
            : <div className="slot-grid">{slots.map(s => <button key={s.time} type="button" disabled={!s.available} className={time === s.time ? 'slot on' : 'slot'} onClick={() => setTime(s.time)}>{fmtTime(s.time)}</button>)}</div>}
          <div className="step"><span>4</span> Reason for visit</div>
          <Field label="Describe your problem (optional)"><textarea rows={3} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} /></Field>
        </div>
        <aside className="panel pad summary">
          <h3>Summary</h3>
          {doctor ? (
            <div className="summary-doc"><SmartImage src={doctorPhoto(doctor.photoKey)} fallback={IMG.fallbackDoctor} alt="" /><div><strong>{doctor.name}</strong><small>{doctor.department}</small></div></div>
          ) : <p className="muted">No doctor selected yet.</p>}
          <dl>
            <dt>Date</dt><dd>{date ? fmtDate(date) : '—'}</dd>
            <dt>Time</dt><dd>{time ? fmtTime(time) : '—'}</dd>
            <dt>Consultation fee</dt><dd>{doctor ? money(doctor.fee) : '—'}</dd>
          </dl>
          {error && <div className="alert alert-error">{error}</div>}
          <button className="btn btn-primary btn-block btn-lg" disabled={!docId || !date || !time || busy} onClick={confirm}>{busy ? 'Booking…' : 'Confirm appointment'}</button>
        </aside>
      </div>
    </div>
  );
}
