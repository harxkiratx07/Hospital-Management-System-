import { useState } from 'react';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import useFetch from '../../components/useFetch.js';
import DataTable from '../../components/DataTable.jsx';
import Modal, { ConfirmDialog } from '../../components/Modal.jsx';
import Field from '../../components/Field.jsx';
import Loading from '../../components/Loading.jsx';
import { fmtDate } from '../../utils.js';

export default function AdminAccounts() {
  const { data, loading, reload } = useFetch('/admin/admins');
  const { user } = useAuth();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [del, setDel] = useState(null);
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');

  const create = async e => {
    e.preventDefault(); setErr('');
    try { await api.post('/admin/admins', f); toast.success('Admin account created.'); setAdding(false); setF({ email: '', password: '' }); reload(); }
    catch (e2) { setErr(e2.message); }
  };
  const remove = async () => { try { await api.del(`/admin/admins/${del.id}`); toast.success('Admin deleted.'); reload(); } catch (e) { toast.error(e.message); } setDel(null); };
  if (loading) return <Loading />;
  return (
    <div className="page">
      <div className="page-head"><div><h1>Admin accounts</h1><p className="muted">Only existing administrators can create new administrator accounts.</p></div><button className="btn btn-primary" onClick={() => setAdding(true)}>+ Add admin</button></div>
      <DataTable rows={data || []} searchKeys={['email']} columns={[{ key: 'id', label: 'ID' }, { key: 'email', label: 'Email' }, { key: 'createdOn', label: 'Created', render: r => fmtDate(r.createdOn) }]}
        actions={r => r.email === user.email ? <span className="muted">You</span> : <button className="btn btn-danger-ghost btn-sm" onClick={() => setDel(r)}>Delete</button>} />
      {adding && (
        <Modal title="Add admin" onClose={() => setAdding(false)}>
          <form onSubmit={create}>
            <Field label="Email *"><input type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Password *" hint="8+ characters with a letter and a number"><input type="password" required autoComplete="new-password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></Field>
            {err && <div className="alert alert-error">{err}</div>}
            <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-primary">Create admin</button></div>
          </form>
        </Modal>
      )}
      {del && <ConfirmDialog message={`Delete admin ${del.email}?`} onConfirm={remove} onClose={() => setDel(null)} />}
    </div>
  );
}
