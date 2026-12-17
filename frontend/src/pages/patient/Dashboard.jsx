import { Link } from 'react-router-dom';
import useFetch from '../../components/useFetch.js';
import StatCard from '../../components/StatCard.jsx';
import SmartImage from '../../components/SmartImage.jsx';
import Loading from '../../components/Loading.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { doctorPhoto, IMG } from '../../services/images.js';
import { fmtDate, fmtTime, money } from '../../utils.js';

export default function PatientDashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch('/patient/dashboard');
  if (loading) return <Loading />;
  if (error) return <div className="alert alert-error">{error}</div>;
  return (
    <div className="page">
      <div className="welcome">
        <div><h1>Hello, {user.name} 👋</h1><p>Manage your appointments, prescriptions and bills in one place.</p>
          <Link className="btn btn-accent" to="/patient/book">Book an appointment</Link></div>
        <SmartImage src={IMG.careTeam} alt="" />
      </div>
      <div className="stat-grid">
        <StatCard label="Upcoming appointments" value={data.upcoming} icon="🗓" tone="teal" />
        <StatCard label="Completed visits" value={data.completed} icon="✓" tone="green" />
        <StatCard label="Prescriptions" value={data.prescriptions} icon="💊" tone="purple" />
        <StatCard label="Amount due" value={money(data.dueAmount)} icon="🧾" tone="amber" />
      </div>
      <div className="panel">
        <div className="panel-head"><h3>Next appointments</h3><Link to="/patient/appointments">View all</Link></div>
        {data.next.length === 0 && <p className="muted pad">No upcoming appointments. <Link to="/patient/book">Book one now</Link>.</p>}
        {data.next.map(a => (
          <div className="list-row" key={a.id}>
            <SmartImage className="mini-avatar" src={doctorPhoto(a.photoKey)} fallback={IMG.fallbackDoctor} alt="" />
            <div className="grow"><strong>{a.doctor}</strong><small>{a.department}</small></div>
            <div className="right"><strong>{fmtDate(a.date)}</strong><small>{fmtTime(a.time)}</small></div>
          </div>
        ))}
      </div>
    </div>
  );
}
