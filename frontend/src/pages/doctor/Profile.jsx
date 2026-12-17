import useFetch from '../../components/useFetch.js';
import SmartImage from '../../components/SmartImage.jsx';
import Loading from '../../components/Loading.jsx';
import { doctorPhoto, IMG } from '../../services/images.js';
import { DAYS, fmtTime, money } from '../../utils.js';

export default function DoctorProfile() {
  const { data: d, loading, error } = useFetch('/doctor/profile');
  if (loading) return <Loading />;
  if (error) return <div className="alert alert-error">{error}</div>;
  return (
    <div className="page">
      <div className="page-head"><div><h1>My profile</h1><p className="muted">Profile changes are made by the hospital administrator.</p></div></div>
      <div className="panel pad profile-card">
        <SmartImage src={doctorPhoto(d.photoKey)} fallback={IMG.fallbackDoctor} alt={d.name} />
        <div>
          <h2>{d.name}</h2><p className="muted">{d.qualification}</p>
          <dl className="kv"><dt>Department</dt><dd>{d.department}</dd><dt>Specialization</dt><dd>{d.specialization}</dd><dt>Experience</dt><dd>{d.experience} years</dd>
            <dt>Consultation fee</dt><dd>{money(d.fee)}</dd><dt>Email</dt><dd>{d.email}</dd><dt>Phone</dt><dd>{d.phone || '—'}</dd></dl>
          <h4>Weekly hours</h4>
          <div className="hours">{d.hours.map(h => <span key={h.day} className="chip">{DAYS[h.day]} {fmtTime(h.start)}–{fmtTime(h.end)}</span>)}</div>
        </div>
      </div>
    </div>
  );
}
