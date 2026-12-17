const bcrypt = require('bcryptjs');
const { query, transaction } = require('../config/db');
const { HttpError } = require('../middleware/errors');
const { validate, toId } = require('../middleware/validate');
const { book, reschedule, today } = require('../models/appointmentModel');

const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const emailTaken = async (email, exceptUserId = 0) =>
  (await query('SELECT 1 FROM users WHERE email = ? AND user_id <> ?', [email, exceptUserId])).length > 0;

/* ------------------------------ PATIENTS ------------------------------ */
const PATIENT_SELECT = `SELECT p.patient_id AS id, p.patient_name AS name, u.email, p.date_of_birth AS dateOfBirth, p.gender, p.phone,
  p.address, p.blood_group AS bloodGroup, p.medical_history AS medicalHistory, p.created_at AS registeredOn
  FROM patients p LEFT JOIN users u ON u.user_id = p.user_id`;
const patientRules = {
  name: { type: 'string', required: true, min: 2, max: 120, label: 'Full name' },
  phone: { type: 'phone', required: true, label: 'Phone' },
  gender: { type: 'enum', values: ['Male', 'Female', 'Other'], required: true, label: 'Gender' },
  dateOfBirth: { type: 'date', label: 'Date of birth' },
  address: { type: 'string', max: 255, label: 'Address' },
  bloodGroup: { type: 'enum', values: BLOOD, label: 'Blood group' },
  medicalHistory: { type: 'string', max: 4000, label: 'Medical history' }
};

const patients = {
  list: async (req, res) => res.json(await query(`${PATIENT_SELECT} ORDER BY p.patient_id DESC`)),
  get: async (req, res) => {
    const [p] = await query(`${PATIENT_SELECT} WHERE p.patient_id = ?`, [toId(req.params.id)]);
    if (!p) throw new HttpError(404, 'Patient not found.');
    res.json(p);
  },
  create: async (req, res) => {
    const d = validate(req.body, { ...patientRules, email: { type: 'email', required: true, label: 'Email' }, password: { type: 'password', required: true, label: 'Password' } });
    if (await emailTaken(d.email)) throw new HttpError(409, 'An account with this email already exists.');
    const hash = await bcrypt.hash(d.password, 10);
    const id = await transaction(async conn => {
      const [u] = await conn.query('INSERT INTO users (email, password_hash, role) VALUES (?, ?, "patient")', [d.email, hash]);
      const [p] = await conn.query(
        'INSERT INTO patients (user_id, patient_name, date_of_birth, gender, phone, address, blood_group, medical_history) VALUES (?,?,?,?,?,?,?,?)',
        [u.insertId, d.name, d.dateOfBirth || null, d.gender, d.phone, d.address || null, d.bloodGroup || null, d.medicalHistory || null]);
      return p.insertId;
    });
    const [p] = await query(`${PATIENT_SELECT} WHERE p.patient_id = ?`, [id]);
    res.status(201).json(p);
  },
  update: async (req, res) => {
    const id = toId(req.params.id);
    const d = validate(req.body, patientRules);
    const r = await query(
      'UPDATE patients SET patient_name=?, phone=?, gender=?, date_of_birth=?, address=?, blood_group=?, medical_history=? WHERE patient_id=?',
      [d.name, d.phone, d.gender, d.dateOfBirth || null, d.address || null, d.bloodGroup || null, d.medicalHistory || null, id]);
    if (!r.affectedRows) throw new HttpError(404, 'Patient not found.');
    const [p] = await query(`${PATIENT_SELECT} WHERE p.patient_id = ?`, [id]);
    res.json(p);
  },
  remove: async (req, res) => {
    const id = toId(req.params.id);
    const [p] = await query('SELECT user_id FROM patients WHERE patient_id = ?', [id]);
    if (!p) throw new HttpError(404, 'Patient not found.');
    const [adm] = await query("SELECT COUNT(*) AS c FROM admissions WHERE patient_id = ? AND status = 'Admitted'", [id]);
    if (adm.c) throw new HttpError(409, 'This patient is currently admitted. Discharge them before deleting.');
    await transaction(async conn => {
      await conn.query('DELETE FROM prescriptions WHERE patient_id = ?', [id]);
      await conn.query('DELETE FROM bills WHERE patient_id = ?', [id]);          // bill_items cascade
      await conn.query('DELETE FROM admissions WHERE patient_id = ?', [id]);
      await conn.query('DELETE FROM appointments WHERE patient_id = ?', [id]);
      await conn.query('DELETE FROM patients WHERE patient_id = ?', [id]);
      if (p.user_id) await conn.query('DELETE FROM users WHERE user_id = ?', [p.user_id]);
    });
    res.json({ message: 'Patient and all related records deleted.' });
  }
};

/* ------------------------------- DOCTORS ------------------------------- */
const DOCTOR_SELECT = `SELECT d.doctor_id AS id, d.doctor_name AS name, u.email, d.specialization, d.qualification,
  d.experience_years AS experience, d.department_id AS departmentId, dep.department_name AS department, d.phone,
  d.consultation_fee AS fee, d.photo_key AS photoKey, u.is_active AS active,
  (SELECT GROUP_CONCAT(day_of_week ORDER BY day_of_week) FROM doctor_availability a WHERE a.doctor_id = d.doctor_id) AS workDays,
  (SELECT TIME_FORMAT(MIN(start_time), '%H:%i') FROM doctor_availability a WHERE a.doctor_id = d.doctor_id) AS startTime,
  (SELECT TIME_FORMAT(MAX(end_time), '%H:%i') FROM doctor_availability a WHERE a.doctor_id = d.doctor_id) AS endTime
  FROM doctors d JOIN users u ON u.user_id = d.user_id JOIN departments dep ON dep.department_id = d.department_id`;
const doctorRules = {
  name: { type: 'string', required: true, min: 2, max: 120, label: 'Doctor name' },
  specialization: { type: 'string', required: true, max: 100, label: 'Specialization' },
  qualification: { type: 'string', max: 120, label: 'Qualification' },
  experience: { type: 'int', required: true, min: 0, max: 60, label: 'Experience (years)' },
  departmentId: { type: 'int', required: true, min: 1, label: 'Department' },
  phone: { type: 'phone', label: 'Phone' },
  fee: { type: 'number', required: true, label: 'Consultation fee' },
  photoKey: { type: 'string', max: 60, label: 'Photo key' },
  startTime: { type: 'time', default: '09:00:00', label: 'Start time' },
  endTime: { type: 'time', default: '17:00:00', label: 'End time' },
  slotMinutes: { type: 'int', min: 10, max: 120, default: 30, label: 'Slot length (minutes)' }
};
function parseWorkDays(v) {
  const arr = Array.isArray(v) ? v : String(v === undefined || v === null ? '1,2,3,4,5,6' : v).split(',');
  const days = [...new Set(arr.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))];
  if (!days.length) throw new HttpError(400, 'Choose at least one working day.');
  return days;
}
async function saveHours(conn, doctorId, d, days) {
  if (d.startTime >= d.endTime) throw new HttpError(400, 'End time must be after start time.');
  await conn.query('DELETE FROM doctor_availability WHERE doctor_id = ?', [doctorId]);
  for (const day of days) {
    await conn.query('INSERT INTO doctor_availability (doctor_id, day_of_week, start_time, end_time, slot_minutes) VALUES (?,?,?,?,?)',
      [doctorId, day, d.startTime, d.endTime, d.slotMinutes]);
  }
}

const doctors = {
  list: async (req, res) => res.json(await query(`${DOCTOR_SELECT} ORDER BY d.doctor_name`)),
  get: async (req, res) => {
    const [d] = await query(`${DOCTOR_SELECT} WHERE d.doctor_id = ?`, [toId(req.params.id)]);
    if (!d) throw new HttpError(404, 'Doctor not found.');
    res.json(d);
  },
  create: async (req, res) => {
    const d = validate(req.body, { ...doctorRules, email: { type: 'email', required: true, label: 'Login email' }, password: { type: 'password', required: true, label: 'Password' } });
    const days = parseWorkDays(req.body.workDays);
    if (await emailTaken(d.email)) throw new HttpError(409, 'An account with this email already exists.');
    const hash = await bcrypt.hash(d.password, 10);
    const id = await transaction(async conn => {
      const [u] = await conn.query('INSERT INTO users (email, password_hash, role) VALUES (?, ?, "doctor")', [d.email, hash]);
      const [r] = await conn.query(
        `INSERT INTO doctors (user_id, doctor_name, specialization, qualification, experience_years, department_id, phone, consultation_fee, photo_key)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [u.insertId, d.name, d.specialization, d.qualification || null, d.experience, d.departmentId, d.phone || null, d.fee, d.photoKey || null]);
      await saveHours(conn, r.insertId, d, days);
      return r.insertId;
    });
    const [row] = await query(`${DOCTOR_SELECT} WHERE d.doctor_id = ?`, [id]);
    res.status(201).json(row);
  },
  update: async (req, res) => {
    const id = toId(req.params.id);
    const d = validate(req.body, { ...doctorRules, active: { type: 'bool', default: 1 }, newPassword: { type: 'password', label: 'New password' } });
    const days = parseWorkDays(req.body.workDays);
    const [cur] = await query('SELECT user_id FROM doctors WHERE doctor_id = ?', [id]);
    if (!cur) throw new HttpError(404, 'Doctor not found.');
    await transaction(async conn => {
      await conn.query(
        `UPDATE doctors SET doctor_name=?, specialization=?, qualification=?, experience_years=?, department_id=?, phone=?, consultation_fee=?, photo_key=? WHERE doctor_id=?`,
        [d.name, d.specialization, d.qualification || null, d.experience, d.departmentId, d.phone || null, d.fee, d.photoKey || null, id]);
      await conn.query('UPDATE users SET is_active = ? WHERE user_id = ?', [d.active, cur.user_id]);
      if (d.newPassword) await conn.query('UPDATE users SET password_hash = ? WHERE user_id = ?', [await bcrypt.hash(d.newPassword, 10), cur.user_id]);
      if (!d.active) await conn.query('DELETE FROM sessions WHERE user_id = ?', [cur.user_id]);
      await saveHours(conn, id, d, days);
    });
    const [row] = await query(`${DOCTOR_SELECT} WHERE d.doctor_id = ?`, [id]);
    res.json(row);
  },
  remove: async (req, res) => {
    const id = toId(req.params.id);
    const [cur] = await query('SELECT user_id FROM doctors WHERE doctor_id = ?', [id]);
    if (!cur) throw new HttpError(404, 'Doctor not found.');
    const [used] = await query(
      `SELECT (SELECT COUNT(*) FROM appointments WHERE doctor_id = ?) + (SELECT COUNT(*) FROM admissions WHERE doctor_id = ?)
            + (SELECT COUNT(*) FROM prescriptions WHERE doctor_id = ?) AS c`, [id, id, id]);
    if (used.c) throw new HttpError(409, 'This doctor has appointment/admission/prescription records. Edit the doctor and untick "Active" instead of deleting.');
    await transaction(async conn => {
      await conn.query('DELETE FROM doctors WHERE doctor_id = ?', [id]);
      await conn.query('DELETE FROM users WHERE user_id = ?', [cur.user_id]);
    });
    res.json({ message: 'Doctor deleted.' });
  }
};

/* ----------------------------- APPOINTMENTS ----------------------------- */
const APPT_SELECT = `SELECT a.appointment_id AS id, a.patient_id AS patientId, p.patient_name AS patient, a.doctor_id AS doctorId,
  d.doctor_name AS doctor, dep.department_name AS department, a.appointment_date AS date, a.appointment_time AS time, a.reason, a.status
  FROM appointments a JOIN patients p ON p.patient_id = a.patient_id JOIN doctors d ON d.doctor_id = a.doctor_id
  JOIN departments dep ON dep.department_id = d.department_id`;
const apptRules = {
  patientId: { type: 'int', required: true, min: 1, label: 'Patient' },
  doctorId: { type: 'int', required: true, min: 1, label: 'Doctor' },
  date: { type: 'date', required: true, label: 'Date' },
  time: { type: 'time', required: true, label: 'Time' },
  reason: { type: 'string', max: 500, label: 'Reason' }
};
const appointments = {
  list: async (req, res) => res.json(await query(`${APPT_SELECT} ORDER BY a.appointment_date DESC, a.appointment_time DESC`)),
  create: async (req, res) => {
    const d = validate(req.body, apptRules);
    const [p] = await query('SELECT 1 FROM patients WHERE patient_id = ?', [d.patientId]);
    if (!p) throw new HttpError(400, 'Selected patient does not exist.');
    const id = await book(d);
    const [row] = await query(`${APPT_SELECT} WHERE a.appointment_id = ?`, [id]);
    res.status(201).json(row);
  },
  update: async (req, res) => {
    const id = toId(req.params.id);
    const d = validate(req.body, { ...apptRules, status: { type: 'enum', values: ['Booked', 'Completed', 'Cancelled', 'No-Show'], required: true, label: 'Status' } });
    const [cur] = await query('SELECT doctor_id, appointment_date, appointment_time FROM appointments WHERE appointment_id = ?', [id]);
    if (!cur) throw new HttpError(404, 'Appointment not found.');
    const moved = cur.doctor_id !== d.doctorId || cur.appointment_date !== d.date || cur.appointment_time !== d.time;
    if (moved) await reschedule(id, { doctorId: d.doctorId, date: d.date, time: d.time });
    await query('UPDATE appointments SET patient_id = ?, reason = ?, status = ? WHERE appointment_id = ?', [d.patientId, d.reason || null, d.status, id]);
    const [row] = await query(`${APPT_SELECT} WHERE a.appointment_id = ?`, [id]);
    res.json(row);
  },
  remove: async (req, res) => {
    const id = toId(req.params.id);
    await query('UPDATE prescriptions SET appointment_id = NULL WHERE appointment_id = ?', [id]);
    const r = await query('DELETE FROM appointments WHERE appointment_id = ?', [id]);
    if (!r.affectedRows) throw new HttpError(404, 'Appointment not found.');
    res.json({ message: 'Appointment deleted.' });
  }
};

/* ------------------------------ ADMISSIONS ------------------------------ */
const ADM_SELECT = `SELECT ad.admission_id AS id, ad.patient_id AS patientId, p.patient_name AS patient, ad.doctor_id AS doctorId, d.doctor_name AS doctor,
  ad.room_id AS roomId, r.room_number AS room, r.room_type AS roomType, ad.admit_date AS admitDate, ad.discharge_date AS dischargeDate,
  ad.diagnosis, ad.status FROM admissions ad JOIN patients p ON p.patient_id = ad.patient_id
  JOIN doctors d ON d.doctor_id = ad.doctor_id JOIN rooms r ON r.room_id = ad.room_id`;
const admissions = {
  list: async (req, res) => res.json(await query(`${ADM_SELECT} ORDER BY ad.status, ad.admit_date DESC`)),
  create: async (req, res) => {
    const d = validate(req.body, {
      patientId: { type: 'int', required: true, min: 1, label: 'Patient' },
      doctorId: { type: 'int', required: true, min: 1, label: 'Doctor' },
      roomId: { type: 'int', required: true, min: 1, label: 'Room' },
      admitDate: { type: 'date', required: true, label: 'Admit date' },
      diagnosis: { type: 'string', max: 255, label: 'Diagnosis' }
    });
    const id = await transaction(async conn => {
      const [[room]] = await conn.query('SELECT status FROM rooms WHERE room_id = ? FOR UPDATE', [d.roomId]);
      if (!room) throw new HttpError(400, 'Selected room does not exist.');
      if (room.status !== 'Available') throw new HttpError(409, `That room is ${room.status.toLowerCase()}. Choose an available room.`);
      const [[open]] = await conn.query("SELECT COUNT(*) AS c FROM admissions WHERE patient_id = ? AND status = 'Admitted'", [d.patientId]);
      if (open.c) throw new HttpError(409, 'This patient is already admitted.');
      const [r] = await conn.query('INSERT INTO admissions (patient_id, doctor_id, room_id, admit_date, diagnosis) VALUES (?,?,?,?,?)',
        [d.patientId, d.doctorId, d.roomId, d.admitDate, d.diagnosis || null]);
      await conn.query("UPDATE rooms SET status = 'Occupied' WHERE room_id = ?", [d.roomId]);
      return r.insertId;
    });
    const [row] = await query(`${ADM_SELECT} WHERE ad.admission_id = ?`, [id]);
    res.status(201).json(row);
  },
  update: async (req, res) => {
    const id = toId(req.params.id);
    const d = validate(req.body, {
      doctorId: { type: 'int', required: true, min: 1, label: 'Doctor' },
      diagnosis: { type: 'string', max: 255, label: 'Diagnosis' },
      dischargeDate: { type: 'date', label: 'Discharge date' }
    });
    await transaction(async conn => {
      const [[cur]] = await conn.query('SELECT room_id, admit_date, status FROM admissions WHERE admission_id = ? FOR UPDATE', [id]);
      if (!cur) throw new HttpError(404, 'Admission not found.');
      if (d.dischargeDate && d.dischargeDate < cur.admit_date) throw new HttpError(400, 'Discharge date cannot be before the admit date.');
      const discharge = d.dischargeDate && cur.status === 'Admitted';
      await conn.query('UPDATE admissions SET doctor_id = ?, diagnosis = ?, discharge_date = ?, status = ? WHERE admission_id = ?',
        [d.doctorId, d.diagnosis || null, d.dischargeDate || null, d.dischargeDate ? 'Discharged' : cur.status, id]);
      if (discharge) await conn.query("UPDATE rooms SET status = 'Available' WHERE room_id = ?", [cur.room_id]);
    });
    const [row] = await query(`${ADM_SELECT} WHERE ad.admission_id = ?`, [id]);
    res.json(row);
  },
  remove: async (req, res) => {
    const id = toId(req.params.id);
    await transaction(async conn => {
      const [[cur]] = await conn.query('SELECT room_id, status FROM admissions WHERE admission_id = ? FOR UPDATE', [id]);
      if (!cur) throw new HttpError(404, 'Admission not found.');
      await conn.query('UPDATE bills SET admission_id = NULL WHERE admission_id = ?', [id]);
      await conn.query('DELETE FROM admissions WHERE admission_id = ?', [id]);
      if (cur.status === 'Admitted') await conn.query("UPDATE rooms SET status = 'Available' WHERE room_id = ?", [cur.room_id]);
    });
    res.json({ message: 'Admission deleted.' });
  }
};

/* ----------------------------- PRESCRIPTIONS ----------------------------- */
const RX_SELECT = `SELECT pr.prescription_id AS id, pr.patient_id AS patientId, p.patient_name AS patient, pr.doctor_id AS doctorId, d.doctor_name AS doctor,
  pr.medicine_id AS medicineId, m.medicine_name AS medicine, pr.dosage, pr.duration_days AS durationDays, pr.notes, pr.created_at AS date
  FROM prescriptions pr JOIN patients p ON p.patient_id = pr.patient_id JOIN doctors d ON d.doctor_id = pr.doctor_id
  JOIN medicines m ON m.medicine_id = pr.medicine_id`;
const rxRules = {
  patientId: { type: 'int', required: true, min: 1, label: 'Patient' },
  doctorId: { type: 'int', required: true, min: 1, label: 'Doctor' },
  medicineId: { type: 'int', required: true, min: 1, label: 'Medicine' },
  dosage: { type: 'string', required: true, max: 80, label: 'Dosage' },
  durationDays: { type: 'int', required: true, min: 1, max: 365, label: 'Duration (days)' },
  notes: { type: 'string', max: 255, label: 'Notes' }
};
const prescriptions = {
  list: async (req, res) => res.json(await query(`${RX_SELECT} ORDER BY pr.created_at DESC`)),
  create: async (req, res) => {
    const d = validate(req.body, rxRules);
    const r = await query('INSERT INTO prescriptions (patient_id, doctor_id, medicine_id, dosage, duration_days, notes) VALUES (?,?,?,?,?,?)',
      [d.patientId, d.doctorId, d.medicineId, d.dosage, d.durationDays, d.notes || null]);
    const [row] = await query(`${RX_SELECT} WHERE pr.prescription_id = ?`, [r.insertId]);
    res.status(201).json(row);
  },
  update: async (req, res) => {
    const id = toId(req.params.id);
    const d = validate(req.body, rxRules);
    const r = await query('UPDATE prescriptions SET patient_id=?, doctor_id=?, medicine_id=?, dosage=?, duration_days=?, notes=? WHERE prescription_id=?',
      [d.patientId, d.doctorId, d.medicineId, d.dosage, d.durationDays, d.notes || null, id]);
    if (!r.affectedRows) throw new HttpError(404, 'Prescription not found.');
    const [row] = await query(`${RX_SELECT} WHERE pr.prescription_id = ?`, [id]);
    res.json(row);
  },
  remove: async (req, res) => {
    const r = await query('DELETE FROM prescriptions WHERE prescription_id = ?', [toId(req.params.id)]);
    if (!r.affectedRows) throw new HttpError(404, 'Prescription not found.');
    res.json({ message: 'Prescription deleted.' });
  }
};

/* -------------------------------- BILLING -------------------------------- */
const BILL_SELECT = `SELECT b.bill_id AS id, b.patient_id AS patientId, p.patient_name AS patient, b.admission_id AS admissionId,
  b.bill_date AS date, b.total_amount AS total, b.payment_status AS status, b.payment_method AS method,
  (SELECT COUNT(*) FROM bill_items i WHERE i.bill_id = b.bill_id) AS itemCount
  FROM bills b JOIN patients p ON p.patient_id = b.patient_id`;
const billRules = {
  patientId: { type: 'int', required: true, min: 1, label: 'Patient' },
  admissionId: { type: 'int', min: 1, label: 'Admission' },
  billDate: { type: 'date', required: true, label: 'Bill date' },
  paymentStatus: { type: 'enum', values: ['Pending', 'Paid', 'Partial'], required: true, label: 'Payment status' },
  paymentMethod: { type: 'enum', values: ['Cash', 'Card', 'UPI', 'Insurance'], required: true, label: 'Payment method' }
};
function cleanItems(items) {
  if (!Array.isArray(items) || !items.length) throw new HttpError(400, 'Add at least one bill item.');
  if (items.length > 50) throw new HttpError(400, 'A bill can have at most 50 items.');
  return items.map(it => validate(it, {
    description: { type: 'string', required: true, max: 160, label: 'Item description' },
    quantity: { type: 'int', required: true, min: 1, max: 10000, label: 'Quantity' },
    unitPrice: { type: 'number', required: true, label: 'Unit price' }
  }));
}
async function saveItems(conn, billId, items) {
  await conn.query('DELETE FROM bill_items WHERE bill_id = ?', [billId]);
  let total = 0;
  for (const it of items) {
    await conn.query('INSERT INTO bill_items (bill_id, description, quantity, unit_price) VALUES (?,?,?,?)', [billId, it.description, it.quantity, it.unitPrice]);
    total += it.quantity * it.unitPrice;
  }
  await conn.query('UPDATE bills SET total_amount = ? WHERE bill_id = ?', [Math.round(total * 100) / 100, billId]);
}
const bills = {
  list: async (req, res) => res.json(await query(`${BILL_SELECT} ORDER BY b.bill_date DESC, b.bill_id DESC`)),
  get: async (req, res) => {
    const id = toId(req.params.id);
    const [b] = await query(`${BILL_SELECT} WHERE b.bill_id = ?`, [id]);
    if (!b) throw new HttpError(404, 'Bill not found.');
    b.items = await query('SELECT description, quantity, unit_price AS unitPrice, line_total AS lineTotal FROM bill_items WHERE bill_id = ?', [id]);
    res.json(b);
  },
  create: async (req, res) => {
    const d = validate(req.body, billRules);
    const items = cleanItems(req.body.items);
    const id = await transaction(async conn => {
      const [r] = await conn.query('INSERT INTO bills (patient_id, admission_id, bill_date, payment_status, payment_method) VALUES (?,?,?,?,?)',
        [d.patientId, d.admissionId || null, d.billDate, d.paymentStatus, d.paymentMethod]);
      await saveItems(conn, r.insertId, items);
      return r.insertId;
    });
    const [b] = await query(`${BILL_SELECT} WHERE b.bill_id = ?`, [id]);
    res.status(201).json(b);
  },
  update: async (req, res) => {
    const id = toId(req.params.id);
    const d = validate(req.body, billRules);
    const items = cleanItems(req.body.items);
    await transaction(async conn => {
      const [r] = await conn.query('UPDATE bills SET patient_id=?, admission_id=?, bill_date=?, payment_status=?, payment_method=? WHERE bill_id=?',
        [d.patientId, d.admissionId || null, d.billDate, d.paymentStatus, d.paymentMethod, id]);
      if (!r.affectedRows) throw new HttpError(404, 'Bill not found.');
      await saveItems(conn, id, items);
    });
    const [b] = await query(`${BILL_SELECT} WHERE b.bill_id = ?`, [id]);
    res.json(b);
  },
  remove: async (req, res) => {
    const r = await query('DELETE FROM bills WHERE bill_id = ?', [toId(req.params.id)]);
    if (!r.affectedRows) throw new HttpError(404, 'Bill not found.');
    res.json({ message: 'Bill deleted.' });
  }
};

/* ----------------------- ADMIN ACCOUNTS (authorised only) ----------------------- */
const admins = {
  list: async (req, res) => res.json(await query("SELECT user_id AS id, email, is_active AS active, created_at AS createdOn FROM users WHERE role = 'admin' ORDER BY user_id")),
  create: async (req, res) => {
    const d = validate(req.body, { email: { type: 'email', required: true, label: 'Email' }, password: { type: 'password', required: true, label: 'Password' } });
    if (await emailTaken(d.email)) throw new HttpError(409, 'An account with this email already exists.');
    const r = await query('INSERT INTO users (email, password_hash, role) VALUES (?, ?, "admin")', [d.email, await bcrypt.hash(d.password, 10)]);
    res.status(201).json({ id: r.insertId, email: d.email, active: 1 });
  },
  remove: async (req, res) => {
    const id = toId(req.params.id);
    if (id === req.user.userId) throw new HttpError(400, 'You cannot delete your own account.');
    const r = await query("DELETE FROM users WHERE user_id = ? AND role = 'admin'", [id]);
    if (!r.affectedRows) throw new HttpError(404, 'Admin not found.');
    res.json({ message: 'Admin deleted.' });
  }
};

/* ------------------------- DASHBOARD + REPORTS ------------------------- */
async function dashboard(req, res) {
  const [c] = await query(
    `SELECT (SELECT COUNT(*) FROM patients) AS patients, (SELECT COUNT(*) FROM doctors) AS doctors,
            (SELECT COUNT(*) FROM departments) AS departments, (SELECT COUNT(*) FROM staff WHERE status = 'Active') AS staff,
            (SELECT COUNT(*) FROM appointments WHERE appointment_date = CURDATE() AND status = 'Booked') AS todayAppointments,
            (SELECT COUNT(*) FROM appointments WHERE status = 'Booked' AND appointment_date >= CURDATE()) AS upcomingAppointments,
            (SELECT COUNT(*) FROM admissions WHERE status = 'Admitted') AS admitted,
            (SELECT COUNT(*) FROM rooms WHERE status = 'Available') AS freeRooms, (SELECT COUNT(*) FROM rooms) AS totalRooms,
            (SELECT COALESCE(SUM(total_amount),0) FROM bills WHERE payment_status = 'Paid') AS revenue,
            (SELECT COALESCE(SUM(total_amount),0) FROM bills WHERE payment_status <> 'Paid') AS outstanding,
            (SELECT COUNT(*) FROM medicines WHERE stock_qty < 100) AS lowStock`);
  const recent = await query(`${APPT_SELECT} ORDER BY a.created_at DESC, a.appointment_id DESC LIMIT 6`);
  res.json({ ...c, recent });
}

async function reports(req, res) {
  const byStatus = await query('SELECT status, COUNT(*) AS count FROM appointments GROUP BY status');
  const byDepartment = await query(
    `SELECT dep.department_name AS name, COUNT(a.appointment_id) AS count FROM departments dep
       LEFT JOIN doctors d ON d.department_id = dep.department_id LEFT JOIN appointments a ON a.doctor_id = d.doctor_id AND a.status <> 'Cancelled'
      GROUP BY dep.department_id ORDER BY count DESC`);
  const revenueByMonth = await query(
    `SELECT DATE_FORMAT(bill_date, '%Y-%m') AS month, SUM(CASE WHEN payment_status='Paid' THEN total_amount ELSE 0 END) AS paid,
            SUM(CASE WHEN payment_status<>'Paid' THEN total_amount ELSE 0 END) AS pending
       FROM bills WHERE bill_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH) GROUP BY month ORDER BY month`);
  const topDoctors = await query(
    `SELECT d.doctor_name AS name, COUNT(a.appointment_id) AS count FROM doctors d
       LEFT JOIN appointments a ON a.doctor_id = d.doctor_id AND a.status IN ('Booked','Completed') GROUP BY d.doctor_id ORDER BY count DESC LIMIT 5`);
  const rooms = await query('SELECT status, COUNT(*) AS count FROM rooms GROUP BY status');
  const lowStock = await query('SELECT medicine_name AS name, stock_qty AS stock FROM medicines WHERE stock_qty < 100 ORDER BY stock_qty LIMIT 10');
  const registrations = await query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count FROM patients GROUP BY month ORDER BY month DESC LIMIT 6`);
  res.json({ byStatus, byDepartment, revenueByMonth, topDoctors, rooms, lowStock, registrations: registrations.reverse(), generatedOn: today() });
}

// Options for the dropdowns in admin forms
async function lookups(req, res) {
  res.json({
    patients: await query('SELECT patient_id AS id, patient_name AS name FROM patients ORDER BY patient_name'),
    doctors: await query('SELECT d.doctor_id AS id, d.doctor_name AS name, d.department_id AS departmentId FROM doctors d ORDER BY d.doctor_name'),
    departments: await query('SELECT department_id AS id, department_name AS name FROM departments ORDER BY department_name'),
    medicines: await query('SELECT medicine_id AS id, medicine_name AS name FROM medicines ORDER BY medicine_name'),
    rooms: await query("SELECT room_id AS id, CONCAT(room_number, ' - ', room_type) AS name, status FROM rooms ORDER BY room_number"),
    admissions: await query("SELECT ad.admission_id AS id, CONCAT('#', ad.admission_id, ' - ', p.patient_name) AS name FROM admissions ad JOIN patients p ON p.patient_id = ad.patient_id ORDER BY ad.admission_id DESC")
  });
}

module.exports = { patients, doctors, appointments, admissions, prescriptions, bills, admins, dashboard, reports, lookups };
