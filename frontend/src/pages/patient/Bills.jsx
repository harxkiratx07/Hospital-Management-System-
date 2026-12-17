import useFetch from '../../components/useFetch.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loading from '../../components/Loading.jsx';
import { fmtDate, money } from '../../utils.js';

export default function PatientBills() {
  const { data, loading, error } = useFetch('/patient/bills');
  if (loading) return <Loading />;
  return (
    <div className="page">
      <div className="page-head"><div><h1>My bills</h1><p className="muted">Charges for your consultations and stays.</p></div></div>
      {error && <div className="alert alert-error">{error}</div>}
      {data && data.length === 0 && <div className="panel pad"><p className="muted">You have no bills yet.</p></div>}
      <div className="bill-list">
        {(data || []).map(b => (
          <div className="panel pad" key={b.id}>
            <div className="panel-head flat"><h3>Bill #{b.id} · {fmtDate(b.date)}</h3><StatusBadge value={b.status} /></div>
            <table className="table mini"><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
              <tbody>{b.items.map((i, k) => <tr key={k}><td>{i.description}</td><td>{i.quantity}</td><td>{money(i.unitPrice)}</td><td>{money(i.lineTotal)}</td></tr>)}</tbody></table>
            <div className="bill-total">Total: <strong>{money(b.total)}</strong> · Paid via {b.method}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
