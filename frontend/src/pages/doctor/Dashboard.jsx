import { Link } from 'react-router-dom';
import useFetch from '../../components/useFetch.js';
import StatCard from '../../components/StatCard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loading from '../../components/Loading.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { fmtTime } from '../../utils.js';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch('/doctor/dashboard');
  if (loading) return <Loading />;
  if (error) return <div className="alert alert-error">{error}</div>;
  return (
    <div className="page">
      <div className="page-head"><div><h1>Good day, {user.name}</h1><p className="muted">Here is your schedule overview.</p></div></div>
      <div className="stat-grid">
        <StatCard label="Today's appointments" value={data.today} icon="🗓" tone="teal" />
        <StatCard label="Upcoming" value={data.upcoming} icon="⏭" tone="purple" />
        <StatCard label="Completed" value={data.completed} icon="✓" tone="green" />
        <StatCard label="My patients" value={data.patients} icon="🧑‍🤝‍🧑" tone="amber" />
      </div>
      <div className="panel">
        <div className="panel-head"><h3>Today's schedule</h3><Link to="/doctor/appointments">All appointments</Link></div>
        {data.todayList.length === 0 && <p className="muted pad">No appointments today.</p>}
        {data.todayList.map(a => (
          <div className="list-row" key={a.id}>
            <div className="time-pill">{fmtTime(a.time)}</div>
            <div className="grow"><Link to={`/doctor/patients/${a.patientId}`}><strong>{a.patient}</strong></Link><small>{a.reason || 'No reason given'}</small></div>
            <StatusBadge value={a.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
