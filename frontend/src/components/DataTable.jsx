import { useMemo, useState } from 'react';

/* Searchable, filterable, sortable, paginated table.
   columns: [{ key, label, render?(row), sortable? }]   filters: [{ key, label, options:[...] }] */
export default function DataTable({ rows, columns, searchKeys = [], filters = [], pageSize = 10, actions, empty = 'No records found.', toolbar }) {
  const [q, setQ] = useState('');
  const [fv, setFv] = useState({});
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    let out = rows.filter(r => {
      if (term && !searchKeys.some(k => String(r[k] ?? '').toLowerCase().includes(term))) return false;
      return filters.every(f => !fv[f.key] || String(r[f.key]) === fv[f.key]);
    });
    if (sort) {
      out = [...out].sort((a, b) => {
        const x = a[sort.key] ?? '', y = b[sort.key] ?? '';
        const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true });
        return sort.dir === 'asc' ? c : -c;
      });
    }
    return out;
  }, [rows, q, fv, sort, searchKeys, filters]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * pageSize, cur * pageSize);
  const toggleSort = key => setSort(s => (s && s.key === key ? (s.dir === 'asc' ? { key, dir: 'desc' } : null) : { key, dir: 'asc' }));

  return (
    <div className="table-card">
      <div className="table-toolbar">
        <input className="search-input" type="search" placeholder="Search…" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} aria-label="Search" />
        {filters.map(f => (
          <select key={f.key} className="filter-select" value={fv[f.key] || ''} onChange={e => { setFv({ ...fv, [f.key]: e.target.value }); setPage(1); }} aria-label={f.label}>
            <option value="">{f.label}: All</option>
            {f.options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
          </select>
        ))}
        <span className="table-count">{filtered.length} record{filtered.length === 1 ? '' : 's'}</span>
        {toolbar}
      </div>
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              {columns.map(c => (
                <th key={c.key} onClick={c.sortable === false ? undefined : () => toggleSort(c.key)} className={c.sortable === false ? '' : 'sortable'}>
                  {c.label}{sort && sort.key === c.key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                </th>
              ))}
              {actions && <th className="col-actions">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {slice.length === 0 && <tr><td colSpan={columns.length + (actions ? 1 : 0)} className="table-empty">{empty}</td></tr>}
            {slice.map(r => (
              <tr key={r.id}>
                {columns.map(c => <td key={c.key} data-label={c.label}>{c.render ? c.render(r) : (r[c.key] ?? '—')}</td>)}
                {actions && <td className="col-actions" data-label="Actions">{actions(r)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="pager">
          <button className="btn btn-ghost btn-sm" disabled={cur === 1} onClick={() => setPage(cur - 1)}>‹ Prev</button>
          <span>Page {cur} of {pages}</span>
          <button className="btn btn-ghost btn-sm" disabled={cur === pages} onClick={() => setPage(cur + 1)}>Next ›</button>
        </div>
      )}
    </div>
  );
}
