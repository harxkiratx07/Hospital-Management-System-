import { Link } from 'react-router-dom';
import useFetch from '../../components/useFetch.js';
import StatCard from '../../components/StatCard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loading from '../../components/Loading.jsx';
import { fmtDate, fmtTime, money } from '../../utils.js';

export default function AdminDashboard() {
  const { data: s, loading, error } = useFetch('/admin/dashboard');
  if (loading) return <Loading />;
  if (error) return <div className="alert alert-error">{error}</div>;
  return (
    <div className="page">
      <div className="page-head"><div><h1>Dashboard</h1><p className="muted">Live statistics from the hospital database.</p></div></div>
      <div className="stat-grid">
        <StatCard label="Patients" value={s.patients} icon="🧑" tone="teal" />
        <StatCard label="Doctors" value={s.doctors} icon="🩺" tone="purple" />
        <StatCard label="Today's appointments" value={s.todayAppointments} icon="🗓" tone="blue" hint={`${s.upcomingAppointments} upcoming in total`} />
        <StatCard label="Admitted patients" value={s.admitted} icon="🛏" tone="amber" hint={`${s.freeRooms} of ${s.totalRooms} rooms free`} />
        <StatCard label="Revenue collected" value={money(s.revenue)} icon="₹" tone="green" />
        <StatCard label="Outstanding bills" value={money(s.outstanding)} icon="🧾" tone="red" />
        <StatCard label="Departments" value={s.departments} icon="🏥" tone="teal" />
        <StatCard label="Medicines low on stock" value={s.lowStock} icon="💊" tone="red" hint={`${s.staff} active staff`} />
      </div>
      <div className="panel">
        <div className="panel-head"><h3>Recent appointments</h3><Link to="/admin/appointments">Manage</Link></div>
        {s.recent.map(a => (
          <div className="list-row" key={a.id}>
            <div className="grow"><strong>{a.patient}</strong><small>with {a.doctor} · {a.department}</small></div>
            <div className="right"><strong>{fmtDate(a.date)}</strong><small>{fmtTime(a.time)}</small></div><StatusBadge value={a.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
