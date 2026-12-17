import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../components/useFetch.js';
import DataTable from '../../components/DataTable.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { ConfirmDialog } from '../../components/Modal.jsx';
import Loading from '../../components/Loading.jsx';
import { fmtDate, fmtTime, money } from '../../utils.js';

export default function PatientAppointments() {
  const { data, loading, error, reload } = useFetch('/patient/appointments');
  const toast = useToast();
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const cancel = async () => {
    setBusy(true);
    try { await api.patch(`/patient/appointments/${target.id}/cancel`); toast.success('Appointment cancelled.'); await reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); setTarget(null); }
  };
  if (loading) return <Loading />;
  return (
    <div className="page">
      <div className="page-head"><div><h1>My appointments</h1><p className="muted">Only you can see these.</p></div><Link className="btn btn-primary" to="/patient/book">+ Book appointment</Link></div>
      {error && <div className="alert alert-error">{error}</div>}
      <DataTable rows={data || []} searchKeys={['doctor', 'department', 'reason']} filters={[{ key: 'status', label: 'Status', options: ['Booked', 'Completed', 'Cancelled', 'No-Show'] }]}
        columns={[
          { key: 'date', label: 'Date', render: r => fmtDate(r.date) },
          { key: 'time', label: 'Time', render: r => fmtTime(r.time) },
          { key: 'doctor', label: 'Doctor' }, { key: 'department', label: 'Department' },
          { key: 'fee', label: 'Fee', render: r => money(r.fee) },
          { key: 'reason', label: 'Reason' },
          { key: 'status', label: 'Status', render: r => <StatusBadge value={r.status} /> }
        ]}
        actions={r => r.status === 'Booked' ? <button className="btn btn-danger-ghost btn-sm" onClick={() => setTarget(r)}>Cancel</button> : <span className="muted">—</span>} />
      {target && <ConfirmDialog title="Cancel appointment" confirmText="Yes, cancel it" message={`Cancel your appointment with ${target.doctor} on ${fmtDate(target.date)} at ${fmtTime(target.time)}?`} onConfirm={cancel} onClose={() => setTarget(null)} busy={busy} />}
    </div>
  );
}
