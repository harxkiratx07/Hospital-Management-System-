const { query } = require('../config/db');
const { HttpError } = require('../middleware/errors');
const { isRealDate } = require('../middleware/validate');

const MAX_DAYS_AHEAD = 90;
const pad = n => String(n).padStart(2, '0');
const dateStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dateStr(new Date());
const hhmm = t => String(t).slice(0, 5);
const toMin = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const fromMin = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const dayOfWeek = ds => { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };

function assertBookableDate(date) {
  if (!date || !isRealDate(date)) throw new HttpError(400, 'Please choose a valid date.');
  if (date < today()) throw new HttpError(400, 'You cannot book an appointment in the past.');
  const max = new Date(); max.setDate(max.getDate() + MAX_DAYS_AHEAD);
  if (date > dateStr(max)) throw new HttpError(400, `Appointments can be booked up to ${MAX_DAYS_AHEAD} days ahead.`);
}

// Every slot the doctor works on that date (from doctor_availability), with booked ones flagged.
async function getSlots(doctorId, date) {
  assertBookableDate(date);
  const [doc] = await query(
    `SELECT d.doctor_id FROM doctors d JOIN users u ON u.user_id = d.user_id WHERE d.doctor_id = ? AND u.is_active = 1`, [doctorId]);
  if (!doc) throw new HttpError(404, 'Doctor not found.');
  const [av] = await query('SELECT start_time, end_time, slot_minutes FROM doctor_availability WHERE doctor_id = ? AND day_of_week = ?', [doctorId, dayOfWeek(date)]);
  if (!av) return [];
  const taken = await query(
    "SELECT appointment_time FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND status IN ('Booked','Completed')", [doctorId, date]);
  const takenSet = new Set(taken.map(r => hhmm(r.appointment_time)));
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const slots = [];
  for (let m = toMin(av.start_time); m + av.slot_minutes <= toMin(av.end_time); m += av.slot_minutes) {
    const time = fromMin(m);
    const past = date === today() && m <= nowMin;
    slots.push({ time, available: !takenSet.has(time) && !past });
  }
  return slots;
}

async function assertSlotExists(doctorId, date, time) {
  const slots = await getSlots(doctorId, date);
  const slot = slots.find(s => s.time === hhmm(time));
  if (!slot) throw new HttpError(400, 'That time is outside the doctor\'s working hours.');
  if (!slot.available) throw new HttpError(409, 'That time slot is no longer available. Please pick another.');
}

async function book({ patientId, doctorId, date, time, reason }) {
  await assertSlotExists(doctorId, date, time);
  const dup = await query(
    "SELECT appointment_id FROM appointments WHERE patient_id = ? AND appointment_date = ? AND status = 'Booked' AND (appointment_time = ? OR doctor_id = ?)",
    [patientId, date, time, doctorId]);
  if (dup.length) throw new HttpError(409, 'You already have an appointment at that time or with this doctor on that day.');
  try {
    const r = await query(
      'INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, reason) VALUES (?, ?, ?, ?, ?)',
      [patientId, doctorId, date, time, reason || null]);
    return r.insertId;
  } catch (err) {
    // UNIQUE(active_slot) fires if two people grab the same slot at the same moment
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'That time slot was just booked by someone else. Please pick another.');
    throw err;
  }
}

async function reschedule(id, { doctorId, date, time }) {
  await assertSlotExists(doctorId, date, time);
  try {
    await query('UPDATE appointments SET doctor_id = ?, appointment_date = ?, appointment_time = ? WHERE appointment_id = ?', [doctorId, date, time, id]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'That time slot is already booked.');
    throw err;
  }
}

module.exports = { getSlots, book, reschedule, today, hhmm };
