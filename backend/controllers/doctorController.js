const { query } = require('../config/db');
const { HttpError } = require('../middleware/errors');
const { validate, toId } = require('../middleware/validate');

/* Doctors only ever see patients who have (or had) a non-cancelled appointment with THEM.
   The doctor id comes from the session, never from the request. */
async function assertAuthorized(doctorId, patientId) {
  const r = await query(
    "SELECT 1 FROM appointments WHERE doctor_id = ? AND patient_id = ? AND status <> 'Cancelled' LIMIT 1", [doctorId, patientId]);
  if (!r.length) throw new HttpError(403, 'You are not authorised to view this patient\'s records.');
}

async function dashboard(req, res) {
  const id = req.user.doctorId;
  const [s] = await query(
    `SELECT SUM(appointment_date = CURDATE() AND status = 'Booked') AS today,
            SUM(appointment_date > CURDATE() AND status = 'Booked') AS upcoming,
            SUM(status = 'Completed') AS completed, COUNT(DISTINCT patient_id) AS patients
       FROM appointments WHERE doctor_id = ? AND status <> 'Cancelled'`, [id]);
  const todayList = await query(
    `SELECT a.appointment_id AS id, a.appointment_time AS time, a.reason, a.status, p.patient_id AS patientId, p.patient_name AS patient
       FROM appointments a JOIN patients p ON p.patient_id = a.patient_id
      WHERE a.doctor_id = ? AND a.appointment_date = CURDATE() AND a.status <> 'Cancelled' ORDER BY a.appointment_time`, [id]);
  res.json({ today: Number(s.today || 0), upcoming: Number(s.upcoming || 0), completed: Number(s.completed || 0), patients: s.patients, todayList });
}

async function appointments(req, res) {
  const params = [req.user.doctorId];
  let extra = '';
  if (req.query.status) { extra += ' AND a.status = ?'; params.push(String(req.query.status)); }
  if (req.query.date) { extra += ' AND a.appointment_date = ?'; params.push(String(req.query.date)); }
  res.json(await query(
    `SELECT a.appointment_id AS id, a.appointment_date AS date, a.appointment_time AS time, a.reason, a.status,
            p.patient_id AS patientId, p.patient_name AS patient, p.gender, p.date_of_birth AS dateOfBirth
       FROM appointments a JOIN patients p ON p.patient_id = a.patient_id
      WHERE a.doctor_id = ? ${extra} ORDER BY a.appointment_date DESC, a.appointment_time`, params));
}

async function updateStatus(req, res) {
  const id = toId(req.params.id, 'Appointment');
  const d = validate(req.body, { status: { type: 'enum', values: ['Booked', 'Completed', 'Cancelled', 'No-Show'], required: true, label: 'Status' } });
  const [a] = await query('SELECT status FROM appointments WHERE appointment_id = ? AND doctor_id = ?', [id, req.user.doctorId]);
  if (!a) throw new HttpError(404, 'Appointment not found.');
  await query('UPDATE appointments SET status = ? WHERE appointment_id = ? AND doctor_id = ?', [d.status, id, req.user.doctorId]);
  res.json({ message: `Appointment marked ${d.status}.` });
}

async function patients(req, res) {
  res.json(await query(
    `SELECT p.patient_id AS id, p.patient_name AS name, p.gender, p.date_of_birth AS dateOfBirth, p.blood_group AS bloodGroup,
            COUNT(a.appointment_id) AS visits, MAX(a.appointment_date) AS lastVisit
       FROM patients p JOIN appointments a ON a.patient_id = p.patient_id
      WHERE a.doctor_id = ? AND a.status <> 'Cancelled'
      GROUP BY p.patient_id ORDER BY lastVisit DESC`, [req.user.doctorId]));
}

async function patientRecord(req, res) {
  const pid = toId(req.params.id, 'Patient');
  await assertAuthorized(req.user.doctorId, pid);
  const [p] = await query(
    `SELECT patient_id AS id, patient_name AS name, date_of_birth AS dateOfBirth, gender, phone, blood_group AS bloodGroup,
            medical_history AS medicalHistory FROM patients WHERE patient_id = ?`, [pid]);
  const visits = await query(
    `SELECT a.appointment_id AS id, a.appointment_date AS date, a.appointment_time AS time, a.reason, a.status
       FROM appointments a WHERE a.patient_id = ? AND a.doctor_id = ? ORDER BY a.appointment_date DESC`, [pid, req.user.doctorId]);
  const rx = await query(
    `SELECT pr.prescription_id AS id, pr.created_at AS date, m.medicine_name AS medicine, pr.dosage, pr.duration_days AS durationDays,
            pr.notes, d.doctor_name AS doctor
       FROM prescriptions pr JOIN medicines m ON m.medicine_id = pr.medicine_id JOIN doctors d ON d.doctor_id = pr.doctor_id
      WHERE pr.patient_id = ? ORDER BY pr.created_at DESC`, [pid]);
  res.json({ patient: p, visits, prescriptions: rx });
}

async function updateHistory(req, res) {
  const pid = toId(req.params.id, 'Patient');
  await assertAuthorized(req.user.doctorId, pid);
  const d = validate(req.body, { medicalHistory: { type: 'string', required: true, max: 4000, label: 'Medical history' } });
  await query('UPDATE patients SET medical_history = ? WHERE patient_id = ?', [d.medicalHistory, pid]);
  res.json({ message: 'Medical history updated.' });
}

async function addPrescription(req, res) {
  const pid = toId(req.params.id, 'Patient');
  await assertAuthorized(req.user.doctorId, pid);
  const d = validate(req.body, {
    medicineId: { type: 'int', required: true, min: 1, label: 'Medicine' },
    dosage: { type: 'string', required: true, max: 80, label: 'Dosage' },
    durationDays: { type: 'int', required: true, min: 1, max: 365, label: 'Duration (days)' },
    notes: { type: 'string', max: 255, label: 'Notes' },
    appointmentId: { type: 'int', min: 1, label: 'Appointment' }
  });
  if (d.appointmentId) {
    const ok = await query('SELECT 1 FROM appointments WHERE appointment_id = ? AND doctor_id = ? AND patient_id = ?', [d.appointmentId, req.user.doctorId, pid]);
    if (!ok.length) throw new HttpError(400, 'That appointment does not belong to this doctor and patient.');
  }
  const r = await query(
    'INSERT INTO prescriptions (appointment_id, patient_id, doctor_id, medicine_id, dosage, duration_days, notes) VALUES (?,?,?,?,?,?,?)',
    [d.appointmentId || null, pid, req.user.doctorId, d.medicineId, d.dosage, d.durationDays, d.notes || null]);
  res.status(201).json({ id: r.insertId, message: 'Prescription added.' });
}

async function medicines(req, res) {
  res.json(await query('SELECT medicine_id AS id, medicine_name AS name, category FROM medicines ORDER BY medicine_name'));
}

async function profile(req, res) {
  const [d] = await query(
    `SELECT d.doctor_id AS id, d.doctor_name AS name, u.email, d.specialization, d.qualification, d.experience_years AS experience,
            d.phone, d.consultation_fee AS fee, d.photo_key AS photoKey, dep.department_name AS department
       FROM doctors d JOIN users u ON u.user_id = d.user_id JOIN departments dep ON dep.department_id = d.department_id
      WHERE d.doctor_id = ?`, [req.user.doctorId]);
  const hours = await query('SELECT day_of_week AS day, start_time AS start, end_time AS end FROM doctor_availability WHERE doctor_id = ? ORDER BY day_of_week', [req.user.doctorId]);
  res.json({ ...d, hours });
}

module.exports = { dashboard, appointments, updateStatus, patients, patientRecord, updateHistory, addPrescription, medicines, profile };
