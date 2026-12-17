import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import DataTable from './DataTable.jsx';
import Modal, { ConfirmDialog } from './Modal.jsx';
import Field from './Field.jsx';
import Loading from './Loading.jsx';
import { DAYS } from '../utils.js';

/* A complete list + create + edit + delete screen, driven by a small config object.
   Every admin management page (patients, doctors, rooms, medicines ...) is built from this. */
export default function ResourcePage({ cfg }) {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [lookups, setLookups] = useState({});
  const [editing, setEditing] = useState(null);   // null | { row | null }
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [data, lk] = await Promise.all([api.get(`/admin/${cfg.endpoint}`), cfg.fields.some(f => f.lookup) || cfg.lookups ? api.get('/admin/lookups') : Promise.resolve({})]);
      setRows(data); setLookups(lk);
    } catch (e) { toast.error(e.message); setRows([]); }
  }, [cfg, toast]);
  useEffect(() => { setRows(null); load(); }, [load]);

  const optionsFor = f => (f.lookup ? (lookups[f.lookup] || []).filter(o => !f.lookupFilter || f.lookupFilter(o)).map(o => ({ value: o.id, label: o.name })) : f.options || []);
  const filters = useMemo(() => (cfg.filters || []).map(f => ({ ...f, options: f.lookup ? (lookups[f.lookup] || []).map(o => ({ value: String(o.id), label: o.name })) : f.options })), [cfg, lookups]);

  const remove = async () => {
    setBusy(true);
    try { const r = await api.del(`/admin/${cfg.endpoint}/${deleting.id}`); toast.success(r.message || 'Deleted.'); setDeleting(null); await load(); }
    catch (e) { toast.error(e.message); setDeleting(null); }
    finally { setBusy(false); }
  };

  if (!rows) return <Loading />;
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>{cfg.title}</h1><p className="muted">{cfg.subtitle}</p></div>
        {cfg.canCreate !== false && <button className="btn btn-primary" onClick={() => setEditing({ row: null })}>+ Add {cfg.singular}</button>}
      </div>
      <DataTable rows={rows} columns={cfg.columns} searchKeys={cfg.searchKeys} filters={filters} pageSize={cfg.pageSize || 10}
        actions={r => (
          <div className="row-actions">
            {cfg.canEdit !== false && <button className="btn btn-ghost btn-sm" onClick={() => setEditing({ row: r })}>Edit</button>}
            {cfg.canDelete !== false && <button className="btn btn-danger-ghost btn-sm" onClick={() => setDeleting(r)}>Delete</button>}
          </div>
        )} />
      {editing && (
        <FormModal cfg={cfg} row={editing.row} optionsFor={optionsFor} onClose={() => setEditing(null)}
          onSaved={async msg => { toast.success(msg); setEditing(null); await load(); }} />
      )}
      {deleting && <ConfirmDialog message={cfg.deleteMessage ? cfg.deleteMessage(deleting) : `Delete this ${cfg.singular.toLowerCase()}? This cannot be undone.`} onConfirm={remove} onClose={() => setDeleting(null)} busy={busy} />}
    </div>
  );
}

function FormModal({ cfg, row, optionsFor, onClose, onSaved }) {
  const isEdit = !!row;
  const [form, setForm] = useState(() => (isEdit ? (cfg.toForm ? cfg.toForm(row) : { ...row }) : { ...(cfg.defaults || {}) }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: undefined })); };

  const visible = cfg.fields.filter(f => !(f.createOnly && isEdit) && !(f.editOnly && !isEdit));

  const submit = async e => {
    e.preventDefault();
    const errs = {};
    for (const f of visible) {
      const v = form[f.name];
      const empty = v === undefined || v === null || String(v).trim() === '' || (Array.isArray(v) && !v.length);
      if (f.required && empty && !(isEdit && f.optionalOnEdit)) errs[f.name] = `${f.label} is required.`;
    }
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true); setFormError('');
    try {
      const body = cfg.toPayload ? cfg.toPayload(form, isEdit) : form;
      if (isEdit) await api.put(`/admin/${cfg.endpoint}/${row.id}`, body); else await api.post(`/admin/${cfg.endpoint}`, body);
      await onSaved(`${cfg.singular} ${isEdit ? 'updated' : 'added'} successfully.`);
    } catch (err) { setErrors(err.fields || {}); setFormError(err.message); }
    finally { setSaving(false); }
  };

  return (
    <Modal title={`${isEdit ? 'Edit' : 'Add'} ${cfg.singular}`} onClose={onClose} wide={cfg.wide}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          {visible.map(f => (
            <Field key={f.name} label={f.label + (f.required && !(isEdit && f.optionalOnEdit) ? ' *' : '')} error={errors[f.name]} hint={f.hint} full={f.full || f.type === 'textarea' || f.type === 'days'}>
              <Control f={f} value={form[f.name]} onChange={v => set(f.name, v)} options={optionsFor(f)} />
            </Field>
          ))}
        </div>
        {cfg.extra && cfg.extra({ form, setForm, errors })}
        {formError && <div className="alert alert-error">{formError}</div>}
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Save changes' : `Add ${cfg.singular}`}</button>
        </div>
      </form>
    </Modal>
  );
}

export function Control({ f, value, onChange, options }) {
  const v = value ?? '';
  switch (f.type) {
    case 'textarea': return <textarea rows={f.rows || 3} value={v} maxLength={f.max} onChange={e => onChange(e.target.value)} />;
    case 'select':
      return (
        <select value={v} onChange={e => onChange(e.target.value)}>
          <option value="">{f.placeholder || 'Select…'}</option>
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    case 'checkbox':
      return <span className="check-line"><input type="checkbox" checked={!!value} onChange={e => onChange(e.target.checked ? 1 : 0)} /> {f.checkLabel}</span>;
    case 'days': {
      const days = Array.isArray(value) ? value : [];
      return (
        <span className="day-picker">
          {DAYS.map((d, i) => (
            <button type="button" key={d} className={days.includes(i) ? 'day on' : 'day'} onClick={() => onChange(days.includes(i) ? days.filter(x => x !== i) : [...days, i].sort())}>{d}</button>
          ))}
        </span>
      );
    }
    default:
      return <input type={f.type || 'text'} value={v} min={f.min} max={f.max} step={f.step} maxLength={f.type === 'text' || !f.type ? f.maxLength || 255 : undefined}
        autoComplete={f.type === 'password' ? 'new-password' : 'off'} onChange={e => onChange(e.target.value)} />;
  }
}
