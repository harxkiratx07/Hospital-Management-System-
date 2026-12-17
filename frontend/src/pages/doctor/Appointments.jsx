import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../components/useFetch.js';
import DataTable from '../../components/DataTable.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loading from '../../components/Loading.jsx';
import { age, fmtDate, fmtTime } from '../../utils.js';

export default function DoctorAppointments() {
  const { data, loading, error, reload } = useFetch('/doctor/appointments');
  const toast = useToast();
  const setStatus = async (id, status) => {
    try { await api.patch(`/doctor/appointments/${id}/status`, { status }); toast.success(`Marked ${status}.`); reload(); }
    catch (e) { toast.error(e.message); }
  };
  if (loading) return <Loading />;
  return (
    <div className="page">
      <div className="page-head"><div><h1>My appointments</h1><p className="muted">Appointments assigned to you.</p></div></div>
      {error && <div className="alert alert-error">{error}</div>}
      <DataTable rows={data || []} searchKeys={['patient', 'reason']} filters={[{ key: 'status', label: 'Status', options: ['Booked', 'Completed', 'Cancelled', 'No-Show'] }]}
        columns={[
          { key: 'date', label: 'Date', render: r => fmtDate(r.date) }, { key: 'time', label: 'Time', render: r => fmtTime(r.time) },
          { key: 'patient', label: 'Patient', render: r => <Link to={`/doctor/patients/${r.patientId}`}>{r.patient}</Link> },
          { key: 'age', label: 'Age', render: r => age(r.dateOfBirth), sortable: false }, { key: 'reason', label: 'Reason' },
          { key: 'status', label: 'Status', render: r => <StatusBadge value={r.status} /> }
        ]}
        actions={r => (
          <select className="filter-select sm" value="" onChange={e => e.target.value && setStatus(r.id, e.target.value)} aria-label="Update status">
            <option value="">Update…</option>
            {['Booked', 'Completed', 'No-Show', 'Cancelled'].filter(s => s !== r.status).map(s => <option key={s}>{s}</option>)}
          </select>
        )} />
    </div>
  );
}
