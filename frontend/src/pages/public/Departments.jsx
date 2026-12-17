import { useState } from 'react';
import useFetch from '../../components/useFetch.js';
import { DepartmentCard } from '../../components/Cards.jsx';
import Loading from '../../components/Loading.jsx';

export default function Departments({ embedded = false }) {
  const { data, error, loading } = useFetch('/public/departments');
  const [q, setQ] = useState('');
  const list = (data || []).filter(d => (d.name + ' ' + (d.description || '')).toLowerCase().includes(q.toLowerCase()));
  const bookBase = embedded ? '/patient/book' : '/register';
  return (
    <div className={embedded ? 'page' : 'container page-public'}>
      <div className="page-head">
        <div><h1>Departments</h1><p className="muted">Speciality care centres at Narayan Multispeciality Hospital.</p></div>
        <input className="search-input" placeholder="Search departments…" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      {loading && <Loading />}
      {error && <div className="alert alert-error">{error}</div>}
      <div className="grid grid-4">{list.map(d => <DepartmentCard key={d.id} d={d} to={`${bookBase}?department=${d.id}`} />)}</div>
      {!loading && !list.length && !error && <p className="muted">No departments match your search.</p>}
    </div>
  );
}
