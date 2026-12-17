import { useState } from 'react';
import useFetch from '../../components/useFetch.js';
import { DoctorCard } from '../../components/Cards.jsx';
import Loading from '../../components/Loading.jsx';

export default function Doctors({ embedded = false }) {
  const { data, error, loading } = useFetch('/public/doctors');
  const { data: deps } = useFetch('/public/departments');
  const [q, setQ] = useState('');
  const [dep, setDep] = useState('');
  const list = (data || []).filter(d => (!dep || String(d.departmentId) === dep) && (d.name + ' ' + d.specialization).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className={embedded ? 'page' : 'container page-public'}>
      <div className="page-head">
        <div><h1>Our doctors</h1><p className="muted">Qualified specialists across every department.</p></div>
        <div className="head-filters">
          <input className="search-input" placeholder="Search by name or speciality…" value={q} onChange={e => setQ(e.target.value)} />
          <select className="filter-select" value={dep} onChange={e => setDep(e.target.value)}>
            <option value="">All departments</option>{(deps || []).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
      </div>
      {loading && <Loading />}
      {error && <div className="alert alert-error">{error}</div>}
      <div className="grid grid-4">{list.map(d => <DoctorCard key={d.id} d={d} bookTo={embedded ? `/patient/book?doctor=${d.id}&department=${d.departmentId}` : '/register'} />)}</div>
      {!loading && !list.length && !error && <p className="muted">No doctors match your search.</p>}
    </div>
  );
}
