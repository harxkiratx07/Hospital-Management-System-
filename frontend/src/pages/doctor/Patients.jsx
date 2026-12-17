import { Link } from 'react-router-dom';
import useFetch from '../../components/useFetch.js';
import DataTable from '../../components/DataTable.jsx';
import Loading from '../../components/Loading.jsx';
import { age, fmtDate } from '../../utils.js';

export default function DoctorPatients() {
  const { data, loading, error } = useFetch('/doctor/patients');
  if (loading) return <Loading />;
  return (
    <div className="page">
      <div className="page-head"><div><h1>My patients</h1><p className="muted">Patients who have booked with you. You cannot see other doctors' patients.</p></div></div>
      {error && <div className="alert alert-error">{error}</div>}
      <DataTable rows={data || []} searchKeys={['name']} columns={[
        { key: 'name', label: 'Patient' }, { key: 'gender', label: 'Gender' }, { key: 'age', label: 'Age', render: r => age(r.dateOfBirth), sortable: false },
        { key: 'bloodGroup', label: 'Blood group' }, { key: 'visits', label: 'Visits' }, { key: 'lastVisit', label: 'Last visit', render: r => fmtDate(r.lastVisit) }]}
        actions={r => <Link className="btn btn-primary btn-sm" to={`/doctor/patients/${r.id}`}>Open record</Link>} />
    </div>
  );
}
