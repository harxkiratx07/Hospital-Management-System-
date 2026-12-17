const { query } = require('../config/db');
const { toId } = require('../middleware/validate');
const { getSlots } = require('../models/appointmentModel');
const { HttpError } = require('../middleware/errors');

// Public, non-personal hospital information only (no phones or emails of doctors).
async function departments(req, res) {
  res.json(await query(
    `SELECT d.department_id AS id, d.department_name AS name, d.description, d.image_key AS imageKey,
            (SELECT COUNT(*) FROM doctors x JOIN users u ON u.user_id = x.user_id AND u.is_active = 1 WHERE x.department_id = d.department_id) AS doctorCount
       FROM departments d ORDER BY d.department_name`));
}

async function doctors(req, res) {
  const params = [];
  let where = 'u.is_active = 1';
  if (req.query.departmentId) { where += ' AND d.department_id = ?'; params.push(toId(req.query.departmentId, 'Department')); }
  res.json(await query(
    `SELECT d.doctor_id AS id, d.doctor_name AS name, d.specialization, d.qualification,
            d.experience_years AS experience, d.consultation_fee AS fee, d.photo_key AS photoKey,
            d.department_id AS departmentId, dep.department_name AS department
       FROM doctors d JOIN users u ON u.user_id = d.user_id
       JOIN departments dep ON dep.department_id = d.department_id
      WHERE ${where} ORDER BY d.doctor_name`, params));
}

async function doctorSlots(req, res) {
  const id = toId(req.params.id, 'Doctor');
  if (typeof req.query.date !== 'string') throw new HttpError(400, 'Please choose a date.');
  res.json({ date: req.query.date, slots: await getSlots(id, req.query.date) });
}

async function stats(req, res) {
  const [c] = await query(
    `SELECT (SELECT COUNT(*) FROM doctors) AS doctors, (SELECT COUNT(*) FROM departments) AS departments,
            (SELECT COUNT(*) FROM rooms) AS rooms, (SELECT COUNT(*) FROM patients) AS patients`);
  res.json(c);
}

module.exports = { departments, doctors, doctorSlots, stats };
