const { query } = require('../config/db');
const { HttpError } = require('../middleware/errors');
const { validate, toId } = require('../middleware/validate');

/* Builds list / get / create / update / delete handlers for a simple table.
   cfg = { table, pk, select (SQL with API-friendly aliases, ending before WHERE/ORDER),
           order, schema (validation rules keyed by API field), columns (API field -> column name),
           notFound } */
function crud(cfg) {
  const cols = Object.keys(cfg.columns);
  const barePk = cfg.pk.split('.').pop();

  const list = async (req, res) => res.json(await query(`${cfg.select} ORDER BY ${cfg.order}`));

  const get = async (req, res) => {
    const id = toId(req.params.id);
    const [row] = await query(`${cfg.select} WHERE ${cfg.pk} = ?`, [id]);
    if (!row) throw new HttpError(404, `${cfg.notFound} not found.`);
    res.json(row);
  };

  const create = async (req, res) => {
    const d = validate(req.body, cfg.schema);
    const keys = cols.filter(k => d[k] !== undefined);
    const r = await query(
      `INSERT INTO ${cfg.table} (${keys.map(k => cfg.columns[k]).join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`,
      keys.map(k => d[k]));
    const [row] = await query(`${cfg.select} WHERE ${cfg.pk} = ?`, [r.insertId]);
    res.status(201).json(row);
  };

  const update = async (req, res) => {
    const id = toId(req.params.id);
    const d = validate(req.body, cfg.schema);
    const keys = cols.filter(k => d[k] !== undefined);
    const r = await query(
      `UPDATE ${cfg.table} SET ${keys.map(k => `${cfg.columns[k]} = ?`).join(', ')} WHERE ${barePk} = ?`,
      [...keys.map(k => d[k]), id]);
    if (!r.affectedRows) throw new HttpError(404, `${cfg.notFound} not found.`);
    const [row] = await query(`${cfg.select} WHERE ${cfg.pk} = ?`, [id]);
    res.json(row);
  };

  const remove = async (req, res) => {
    const id = toId(req.params.id);
    const r = await query(`DELETE FROM ${cfg.table} WHERE ${barePk} = ?`, [id]);
    if (!r.affectedRows) throw new HttpError(404, `${cfg.notFound} not found.`);
    res.json({ message: `${cfg.notFound} deleted.` });
  };

  return { list, get, create, update, remove };
}

module.exports = { crud };
