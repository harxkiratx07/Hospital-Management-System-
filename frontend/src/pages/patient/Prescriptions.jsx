import useFetch from '../../components/useFetch.js';
import DataTable from '../../components/DataTable.jsx';
import Loading from '../../components/Loading.jsx';
import { fmtDate } from '../../utils.js';

export default function PatientPrescriptions() {
  const { data, loading, error } = useFetch('/patient/prescriptions');
  if (loading) return <Loading />;
  return (
    <div className="page">
      <div className="page-head"><div><h1>My prescriptions</h1><p className="muted">Medicines prescribed by your doctors.</p></div></div>
      {error && <div className="alert alert-error">{error}</div>}
      <DataTable rows={data || []} searchKeys={['medicine', 'doctor']} empty="No prescriptions yet."
        columns={[{ key: 'date', label: 'Date', render: r => fmtDate(r.date) }, { key: 'medicine', label: 'Medicine' }, { key: 'dosage', label: 'Dosage' },
          { key: 'durationDays', label: 'Days' }, { key: 'doctor', label: 'Doctor' }, { key: 'notes', label: 'Notes' }]} />
    </div>
  );
}
