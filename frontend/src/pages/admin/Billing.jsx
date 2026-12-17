import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import DataTable from '../../components/DataTable.jsx';
import Modal, { ConfirmDialog } from '../../components/Modal.jsx';
import Field from '../../components/Field.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loading from '../../components/Loading.jsx';
import { fmtDate, money, todayStr } from '../../utils.js';

const blank = () => ({ patientId: '', admissionId: '', billDate: todayStr(), paymentStatus: 'Pending', paymentMethod: 'Cash', items: [{ description: '', quantity: 1, unitPrice: '' }] });

export default function Billing() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [lk, setLk] = useState({ patients: [], admissions: [] });
  const [form, setForm] = useState(null);   // { id?, ...fields }
  const [del, setDel] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try { const [b, l] = await Promise.all([api.get('/admin/bills'), api.get('/admin/lookups')]); setRows(b); setLk(l); } catch (e) { toast.error(e.message); setRows([]); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const open = async row => {
    setError('');
    if (!row) return setForm(blank());
    try { const b = await api.get(`/admin/bills/${row.id}`); setForm({ id: b.id, patientId: b.patientId, admissionId: b.admissionId || '', billDate: String(b.date).slice(0, 10), paymentStatus: b.status, paymentMethod: b.method, items: b.items.map(i => ({ description: i.description, quantity: i.quantity, unitPrice: i.unitPrice })) }); }
    catch (e) { toast.error(e.message); }
  };
  const setItem = (i, k, v) => setForm(f => ({ ...f, items: f.items.map((it, n) => (n === i ? { ...it, [k]: v } : it)) }));
  const total = form ? form.items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0) : 0;

  const save = async e => {
    e.preventDefault(); setError('');
    if (!form.patientId) return setError('Select a patient.');
    try {
      const { id, ...body } = form;
      if (id) await api.put(`/admin/bills/${id}`, body); else await api.post('/admin/bills', body);
      toast.success(`Bill ${id ? 'updated' : 'created'}.`); setForm(null); load();
    } catch (err) { setError(err.message); }
  };
  const remove = async () => { try { await api.del(`/admin/bills/${del.id}`); toast.success('Bill deleted.'); load(); } catch (e) { toast.error(e.message); } setDel(null); };

  if (!rows) return <Loading />;
  return (
    <div className="page">
      <div className="page-head"><div><h1>Billing</h1><p className="muted">Create itemised bills; totals are calculated on the server.</p></div><button className="btn btn-primary" onClick={() => open(null)}>+ New bill</button></div>
      <DataTable rows={rows} searchKeys={['patient']} filters={[{ key: 'status', label: 'Payment', options: ['Pending', 'Paid', 'Partial'] }, { key: 'method', label: 'Method', options: ['Cash', 'Card', 'UPI', 'Insurance'] }]}
        columns={[{ key: 'id', label: 'Bill #' }, { key: 'date', label: 'Date', render: r => fmtDate(r.date) }, { key: 'patient', label: 'Patient' }, { key: 'itemCount', label: 'Items' }, { key: 'total', label: 'Total', render: r => money(r.total) }, { key: 'method', label: 'Method' }, { key: 'status', label: 'Status', render: r => <StatusBadge value={r.status} /> }]}
        actions={r => <div className="row-actions"><button className="btn btn-ghost btn-sm" onClick={() => open(r)}>Edit</button><button className="btn btn-danger-ghost btn-sm" onClick={() => setDel(r)}>Delete</button></div>} />
      {form && (
        <Modal title={form.id ? `Edit bill #${form.id}` : 'New bill'} onClose={() => setForm(null)} wide>
          <form onSubmit={save}>
            <div className="form-grid">
              <Field label="Patient *"><select value={form.patientId} onChange={e => setForm({ ...form, patientId: e.target.value })}><option value="">Select…</option>{lk.patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
              <Field label="Admission (optional)"><select value={form.admissionId} onChange={e => setForm({ ...form, admissionId: e.target.value })}><option value="">None</option>{lk.admissions.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
              <Field label="Bill date *"><input type="date" value={form.billDate} onChange={e => setForm({ ...form, billDate: e.target.value })} /></Field>
              <Field label="Payment status"><select value={form.paymentStatus} onChange={e => setForm({ ...form, paymentStatus: e.target.value })}><option>Pending</option><option>Paid</option><option>Partial</option></select></Field>
              <Field label="Payment method"><select value={form.paymentMethod} onChange={e => setForm({ ...form, paymentMethod: e.target.value })}><option>Cash</option><option>Card</option><option>UPI</option><option>Insurance</option></select></Field>
            </div>
            <h4>Items</h4>
            {form.items.map((it, i) => (
              <div className="item-row" key={i}>
                <input placeholder="Description" value={it.description} maxLength={160} onChange={e => setItem(i, 'description', e.target.value)} />
                <input type="number" min="1" placeholder="Qty" value={it.quantity} onChange={e => setItem(i, 'quantity', e.target.value)} />
                <input type="number" min="0" step="0.01" placeholder="Price" value={it.unitPrice} onChange={e => setItem(i, 'unitPrice', e.target.value)} />
                <span className="item-total">{money((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0))}</span>
                <button type="button" className="icon-btn" disabled={form.items.length === 1} onClick={() => setForm({ ...form, items: form.items.filter((_, n) => n !== i) })} aria-label="Remove item">×</button>
              </div>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, items: [...form.items, { description: '', quantity: 1, unitPrice: '' }] })}>+ Add item</button>
            <div className="bill-total">Total: <strong>{money(total)}</strong></div>
            {error && <div className="alert alert-error">{error}</div>}
            <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn btn-primary">{form.id ? 'Save bill' : 'Create bill'}</button></div>
          </form>
        </Modal>
      )}
      {del && <ConfirmDialog message={`Delete bill #${del.id} for ${del.patient}?`} onConfirm={remove} onClose={() => setDel(null)} />}
    </div>
  );
}
