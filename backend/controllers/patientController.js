const { query } = require('../config/db');
const { HttpError } = require('../middleware/errors');
const { validate, toId } = require('../middleware/validate');
const { book } = require('../models/appointmentModel');

/* IMPORTANT: every query below filters by req.user.patientId, which comes from the server-side
   session, never from the URL or request body. A patient cannot ask for someone else's data. */

async function profile(req, res) {
  const [p] = await query(
    `SELECT p.patient_id AS id, p.patient_name AS name, u.email, p.date_of_birth AS dateOfBirth, p.gender, p.phone,
            p.address, p.blood_group AS bloodGroup, p.medical_history AS medicalHistory
       FROM patients p JOIN users u ON u.user_id = p.user_id WHERE p.patient_id = ?`, [req.user.patientId]);
  res.json(p);
}

async function updateProfile(req, res) {
  const d = validate(req.body, {
    name: { type: 'string', required: true, min: 2, max: 120, label: 'Full name' },
    phone: { type: 'phone', required: true, label: 'Phone' },
    gender: { type: 'enum', values: ['Male', 'Female', 'Other'], required: true, label: 'Gender' },
    dateOfBirth: { type: 'date', required: true, label: 'Date of birth' },
    address: { type: 'string', max: 255, label: 'Address' },
    bloodGroup: { type: 'enum', values: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], label: 'Blood group' }
  });
  await query(
    'UPDATE patients SET patient_name=?, phone=?, gender=?, date_of_birth=?, address=?, blood_group=? WHERE patient_id=?',
    [d.name, d.phone, d.gender, d.dateOfBirth, d.address || null, d.bloodGroup || null, req.user.patientId]);
  await profile(req, res);
}

async function listAppointments(req, res) {
  res.json(await query(
    `SELECT a.appointment_id AS id, a.appointment_date AS date, a.appointment_time AS time, a.reason, a.status,
            d.doctor_name AS doctor, d.photo_key AS photoKey, dep.department_name AS department, d.consultation_fee AS fee
       FROM appointments a JOIN doctors d ON d.doctor_id = a.doctor_id
       JOIN departments dep ON dep.department_id = d.department_id
      WHERE a.patient_id = ? ORDER BY a.appointment_date DESC, a.appointment_time DESC`, [req.user.patientId]));
}

async function bookAppointment(req, res) {
  const d = validate(req.body, {
    doctorId: { type: 'int', required: true, min: 1, label: 'Doctor' },
    date: { type: 'date', required: true, label: 'Date' },
    time: { type: 'time', required: true, label: 'Time slot' },
    reason: { type: 'string', max: 500, label: 'Reason' }
  });
  const id = await book({ patientId: req.user.patientId, doctorId: d.doctorId, date: d.date, time: d.time, reason: d.reason });
  res.status(201).json({ id, message: 'Appointment confirmed.' });
}

async function cancelAppointment(req, res) {
  const id = toId(req.params.id, 'Appointment');
  const [a] = await query('SELECT status, appointment_date, appointment_time FROM appointments WHERE appointment_id = ? AND patient_id = ?', [id, req.user.patientId]);
  // Same message whether it does not exist or belongs to someone else.
  if (!a) throw new HttpError(404, 'Appointment not found.');
  if (a.status !== 'Booked') throw new HttpError(400, `Only booked appointments can be cancelled (this one is ${a.status}).`);
  await query("UPDATE appointments SET status = 'Cancelled' WHERE appointment_id = ? AND patient_id = ?", [id, req.user.patientId]);
  res.json({ message: 'Appointment cancelled.' });
}

async function prescriptions(req, res) {
  res.json(await query(
    `SELECT pr.prescription_id AS id, pr.created_at AS date, m.medicine_name AS medicine, pr.dosage,
            pr.duration_days AS durationDays, pr.notes, d.doctor_name AS doctor
       FROM prescriptions pr JOIN medicines m ON m.medicine_id = pr.medicine_id
       JOIN doctors d ON d.doctor_id = pr.doctor_id
      WHERE pr.patient_id = ? ORDER BY pr.created_at DESC`, [req.user.patientId]));
}

async function bills(req, res) {
  const rows = await query(
    `SELECT bill_id AS id, bill_date AS date, total_amount AS total, payment_status AS status, payment_method AS method
       FROM bills WHERE patient_id = ? ORDER BY bill_date DESC`, [req.user.patientId]);
  for (const b of rows) {
    b.items = await query('SELECT description, quantity, unit_price AS unitPrice, line_total AS lineTotal FROM bill_items WHERE bill_id = ?', [b.id]);
  }
  res.json(rows);
}

async function dashboard(req, res) {
  const [s] = await query(
    `SELECT SUM(status='Booked' AND appointment_date >= CURDATE()) AS upcoming, SUM(status='Completed') AS completed,
            SUM(status='Cancelled') AS cancelled, COUNT(*) AS total FROM appointments WHERE patient_id = ?`, [req.user.patientId]);
  const [rx] = await query('SELECT COUNT(*) AS c FROM prescriptions WHERE patient_id = ?', [req.user.patientId]);
  const [due] = await query("SELECT COALESCE(SUM(total_amount),0) AS amt FROM bills WHERE patient_id = ? AND payment_status <> 'Paid'", [req.user.patientId]);
  const next = await query(
    `SELECT a.appointment_id AS id, a.appointment_date AS date, a.appointment_time AS time, d.doctor_name AS doctor, d.photo_key AS photoKey, dep.department_name AS department
       FROM appointments a JOIN doctors d ON d.doctor_id = a.doctor_id JOIN departments dep ON dep.department_id = d.department_id
      WHERE a.patient_id = ? AND a.status = 'Booked' AND a.appointment_date >= CURDATE()
      ORDER BY a.appointment_date, a.appointment_time LIMIT 3`, [req.user.patientId]);
  res.json({ upcoming: Number(s.upcoming || 0), completed: Number(s.completed || 0), cancelled: Number(s.cancelled || 0), total: s.total,
             prescriptions: rx.c, dueAmount: due.amt, next });
}

module.exports = { profile, updateProfile, listAppointments, bookAppointment, cancelAppointment, prescriptions, bills, dashboard };
