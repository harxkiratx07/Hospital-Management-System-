const bcrypt = require('bcryptjs');
const { query, transaction } = require('../config/db');
const { HttpError } = require('../middleware/errors');
const { validate } = require('../middleware/validate');
const { createSession, destroySession } = require('../middleware/auth');

// A fixed hash so unknown e-mails take as long to reject as wrong passwords (no user enumeration).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-1', 10);

const publicUser = u => ({ userId: u.userId, email: u.email, role: u.role, name: u.name, patientId: u.patientId, doctorId: u.doctorId });

async function register(req, res) {
  const d = validate(req.body, {
    name:   { type: 'string', required: true, min: 2, max: 120, label: 'Full name' },
    email:  { type: 'email', required: true, label: 'Email' },
    password: { type: 'password', required: true, label: 'Password' },
    phone:  { type: 'phone', required: true, label: 'Phone' },
    gender: { type: 'enum', values: ['Male', 'Female', 'Other'], required: true, label: 'Gender' },
    dateOfBirth: { type: 'date', required: true, label: 'Date of birth' },
    address: { type: 'string', max: 255, label: 'Address' },
    bloodGroup: { type: 'enum', values: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], label: 'Blood group' }
  });
  if (d.dateOfBirth > new Date().toISOString().slice(0, 10)) throw new HttpError(400, 'Date of birth cannot be in the future.', { dateOfBirth: 'Date of birth cannot be in the future.' });
  const exists = await query('SELECT 1 FROM users WHERE email = ?', [d.email]);
  if (exists.length) throw new HttpError(409, 'An account with this email already exists.', { email: 'An account with this email already exists.' });

  const hash = await bcrypt.hash(d.password, 10);
  const userId = await transaction(async conn => {
    // role is ALWAYS 'patient' here - the browser can never choose its own role
    const [u] = await conn.query('INSERT INTO users (email, password_hash, role) VALUES (?, ?, "patient")', [d.email, hash]);
    await conn.query(
      `INSERT INTO patients (user_id, patient_name, date_of_birth, gender, phone, address, blood_group)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [u.insertId, d.name, d.dateOfBirth, d.gender, d.phone, d.address || null, d.bloodGroup || null]);
    return u.insertId;
  });
  await createSession(res, userId);
  const [p] = await query('SELECT patient_id FROM patients WHERE user_id = ?', [userId]);
  res.status(201).json({ user: publicUser({ userId, email: d.email, role: 'patient', name: d.name, patientId: p.patient_id, doctorId: null }) });
}

async function login(req, res) {
  const d = validate(req.body, {
    email: { type: 'email', required: true, label: 'Email' },
    password: { type: 'string', required: true, max: 72, label: 'Password' }
  });
  const [u] = await query('SELECT user_id, password_hash, role, is_active FROM users WHERE email = ?', [d.email]);
  const ok = await bcrypt.compare(d.password, u ? u.password_hash : DUMMY_HASH);
  if (!u || !ok || !u.is_active) throw new HttpError(401, 'Incorrect email or password.');
  await query('DELETE FROM sessions WHERE expires_at < NOW()');
  await createSession(res, u.user_id);
  const [info] = await query(
    `SELECT u.user_id AS userId, u.email, u.role, p.patient_id AS patientId, d.doctor_id AS doctorId,
            COALESCE(p.patient_name, d.doctor_name, 'Administrator') AS name
       FROM users u LEFT JOIN patients p ON p.user_id = u.user_id LEFT JOIN doctors d ON d.user_id = u.user_id
      WHERE u.user_id = ?`, [u.user_id]);
  res.json({ user: publicUser(info) });
}

async function logout(req, res) {
  await destroySession(req, res);
  res.json({ message: 'Logged out.' });
}

function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

async function changePassword(req, res) {
  const d = validate(req.body, {
    currentPassword: { type: 'string', required: true, max: 72, label: 'Current password' },
    newPassword: { type: 'password', required: true, label: 'New password' }
  });
  const [u] = await query('SELECT password_hash FROM users WHERE user_id = ?', [req.user.userId]);
  if (!(await bcrypt.compare(d.currentPassword, u.password_hash))) throw new HttpError(400, 'Current password is incorrect.', { currentPassword: 'Current password is incorrect.' });
  await query('UPDATE users SET password_hash = ? WHERE user_id = ?', [await bcrypt.hash(d.newPassword, 10), req.user.userId]);
  // log out every other device
  const { createHash } = require('crypto');
  const token = req.cookies.hms_session;
  await query('DELETE FROM sessions WHERE user_id = ? AND session_id <> ?', [req.user.userId, createHash('sha256').update(token).digest('hex')]);
  res.json({ message: 'Password changed.' });
}

module.exports = { register, login, logout, me, changePassword };
