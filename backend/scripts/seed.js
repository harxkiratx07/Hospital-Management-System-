// Creates the first admin, the doctors (with login + working hours) and a few demo patients/records.
// Safe to run again: it does nothing if the admin already exists.  Use  node scripts/seed.js --reset  to wipe demo data first.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool, query } = require('../config/db');

const ADMIN = { email: 'admin@narayanhospital.example', password: 'Admin@123' };
const DOCTOR_PASSWORD = 'Doctor@123';
const PATIENT_PASSWORD = 'Patient@123';

// [name, specialization = department, qualification, experience, fee, slug (photo), phone]
const DOCTORS = [
  ['Dr. Arjun Mehta', 'Cardiology', 'MBBS, MD, DM (Cardiology)', 14, 900, 'arjun-mehta', '9814100001'],
  ['Dr. Priya Sharma', 'Neurology', 'MBBS, MD, DM (Neurology)', 11, 900, 'priya-sharma', '9814100002'],
  ['Dr. Rohan Kapoor', 'Orthopedics', 'MBBS, MS (Orthopedics)', 12, 800, 'rohan-kapoor', '9814100003'],
  ['Dr. Neha Verma', 'Pediatrics', 'MBBS, MD (Pediatrics)', 9, 600, 'neha-verma', '9814100004'],
  ['Dr. Simran Kaur', 'Gynecology', 'MBBS, MS (Obstetrics & Gynecology)', 10, 700, 'simran-kaur', '9814100005'],
  ['Dr. Aman Singh', 'Gastroenterology', 'MBBS, MD, DM (Gastroenterology)', 13, 800, 'aman-singh', '9814100006'],
  ['Dr. Kabir Malhotra', 'General Surgery', 'MBBS, MS (General Surgery)', 15, 800, 'kabir-malhotra', '9814100007'],
  ['Dr. Anjali Bedi', 'Dermatology', 'MBBS, MD (Dermatology)', 8, 600, 'anjali-bedi', '9814100008'],
  ['Dr. Harpreet Gill', 'ENT', 'MBBS, MS (ENT)', 10, 600, 'harpreet-gill', '9814100009'],
  ['Dr. Meera Joshi', 'Ophthalmology', 'MBBS, MS (Ophthalmology)', 12, 600, 'meera-joshi', '9814100010'],
  ['Dr. Sandeep Arora', 'Nephrology', 'MBBS, MD, DM (Nephrology)', 16, 900, 'sandeep-arora', '9814100011'],
  ['Dr. Vikram Chauhan', 'Critical Care', 'MBBS, MD (Critical Care)', 18, 1000, 'vikram-chauhan', '9814100012'],
  ['Dr. Rajesh Khanna', 'General Medicine', 'MBBS, MD (Medicine)', 12, 500, 'rajesh-khanna', '9814100013']
];
const emailFor = name => name.replace(/^Dr\.\s*/, '').toLowerCase().replace(/\s+/g, '.') + '@narayanhospital.example';
const pad = n => String(n).padStart(2, '0');
const ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return ds(d); };

(async () => {
  if (process.argv.includes('--reset')) {
    await query('SET FOREIGN_KEY_CHECKS = 0');
    for (const t of ['bill_items', 'bills', 'prescriptions', 'admissions', 'appointments', 'doctor_availability', 'doctors', 'patients', 'sessions', 'users']) await query(`TRUNCATE TABLE ${t}`);
    await query('UPDATE rooms SET status = "Available"');
    await query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('Existing demo data removed.');
  }
  const [{ c }] = await query("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'");
  if (c) { console.log('Already seeded (an admin exists). Use --reset to start over.'); return; }

  const hash = pw => bcrypt.hashSync(pw, 10);
  await query('INSERT INTO users (email, password_hash, role) VALUES (?, ?, "admin")', [ADMIN.email, hash(ADMIN.password)]);

  const depRows = await query('SELECT department_id, department_name FROM departments');
  const depId = Object.fromEntries(depRows.map(r => [r.department_name, r.department_id]));
  const docIds = {};
  for (const [name, dep, qual, exp, fee, slug, phone] of DOCTORS) {
    const u = await query('INSERT INTO users (email, password_hash, role) VALUES (?, ?, "doctor")', [emailFor(name), hash(DOCTOR_PASSWORD)]);
    const d = await query(
      `INSERT INTO doctors (user_id, doctor_name, specialization, qualification, experience_years, department_id, phone, consultation_fee, photo_key)
       VALUES (?,?,?,?,?,?,?,?,?)`, [u.insertId, name, dep, qual, exp, depId[dep], phone, fee, slug]);
    docIds[name] = d.insertId;
    for (let day = 1; day <= 6; day++) { // Monday - Saturday
      const end = day === 6 ? '13:00:00' : '17:00:00';
      await query('INSERT INTO doctor_availability (doctor_id, day_of_week, start_time, end_time, slot_minutes) VALUES (?,?,?,?,30)', [d.insertId, day, '09:00:00', end]);
    }
  }

  const patients = [
    ['Rahul Kumar', 'rahul.kumar@example.com', '1990-04-12', 'Male', '9876543210', 'Sector 70, Mohali, Punjab', 'B+', 'Mild hypertension since 2023. No known drug allergies.'],
    ['Priya Sharma', 'priya.sharma@example.com', '1996-09-03', 'Female', '9876501234', 'Phase 5, Mohali, Punjab', 'O+', 'Seasonal allergic rhinitis.'],
    ['Gurmeet Singh', 'gurmeet.singh@example.com', '1978-01-25', 'Male', '9876512345', 'Sector 17, Chandigarh', 'A+', 'Type 2 diabetes (diet and tablets).']
  ];
  const pid = [];
  for (const [name, email, dob, gender, phone, addr, bg, hist] of patients) {
    const u = await query('INSERT INTO users (email, password_hash, role) VALUES (?, ?, "patient")', [email, hash(PATIENT_PASSWORD)]);
    const p = await query('INSERT INTO patients (user_id, patient_name, date_of_birth, gender, phone, address, blood_group, medical_history) VALUES (?,?,?,?,?,?,?,?)',
      [u.insertId, name, dob, gender, phone, addr, bg, hist]);
    pid.push(p.insertId);
  }

  // Appointments: a few completed in the past, a few booked in the future (always on working days, Mon-Fri)
  const nextWeekday = n => { let d = new Date(); d.setDate(d.getDate() + n); while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1); return ds(d); };
  const prevWeekday = n => { let d = new Date(); d.setDate(d.getDate() - n); while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1); return ds(d); };
  const appts = [
    [pid[0], 'Dr. Arjun Mehta', prevWeekday(9), '10:00:00', 'Routine blood pressure check', 'Completed'],
    [pid[1], 'Dr. Anjali Bedi', prevWeekday(6), '11:30:00', 'Skin allergy and itching', 'Completed'],
    [pid[2], 'Dr. Rajesh Khanna', prevWeekday(4), '09:30:00', 'Fever and body ache', 'Completed'],
    [pid[0], 'Dr. Arjun Mehta', nextWeekday(2), '10:30:00', 'Follow-up consultation', 'Booked'],
    [pid[1], 'Dr. Harpreet Gill', nextWeekday(3), '12:00:00', 'Sore throat for a week', 'Booked'],
    [pid[2], 'Dr. Aman Singh', nextWeekday(4), '15:00:00', 'Acidity and stomach pain', 'Booked']
  ];
  const apptIds = [];
  for (const [p, doc, date, time, reason, status] of appts) {
    const r = await query('INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, reason, status) VALUES (?,?,?,?,?,?)', [p, docIds[doc], date, time, reason, status]);
    apptIds.push(r.insertId);
  }
  const med = async n => (await query('SELECT medicine_id FROM medicines WHERE medicine_name = ?', [n]))[0].medicine_id;
  const rx = [
    [apptIds[0], pid[0], 'Dr. Arjun Mehta', 'Amlodipine 5mg', 'Once daily (morning)', 30, 'Monitor BP at home and note readings.'],
    [apptIds[1], pid[1], 'Dr. Anjali Bedi', 'Cetirizine 10mg', 'Once daily at night', 7, 'Avoid known allergens.'],
    [apptIds[2], pid[2], 'Dr. Rajesh Khanna', 'Paracetamol 500mg', 'Three times daily after food', 5, 'Drink plenty of fluids.']
  ];
  for (const [a, p, doc, m, dose, days, notes] of rx) {
    await query('INSERT INTO prescriptions (appointment_id, patient_id, doctor_id, medicine_id, dosage, duration_days, notes) VALUES (?,?,?,?,?,?,?)', [a, p, docIds[doc], await med(m), dose, days, notes]);
  }

  // One discharged admission with a paid bill, one pending consultation bill
  const room = (await query("SELECT room_id FROM rooms WHERE room_number = 'S-201'"))[0].room_id;
  const adm = await query("INSERT INTO admissions (patient_id, doctor_id, room_id, admit_date, discharge_date, diagnosis, status) VALUES (?,?,?,?,?,?, 'Discharged')",
    [pid[0], docIds['Dr. Arjun Mehta'], room, addDays(-40), addDays(-37), 'Observation for chest discomfort']);
  const bill = async (p, a, date, status, method, items) => {
    const b = await query('INSERT INTO bills (patient_id, admission_id, bill_date, payment_status, payment_method) VALUES (?,?,?,?,?)', [p, a, date, status, method]);
    let total = 0;
    for (const [d, q, price] of items) { await query('INSERT INTO bill_items (bill_id, description, quantity, unit_price) VALUES (?,?,?,?)', [b.insertId, d, q, price]); total += q * price; }
    await query('UPDATE bills SET total_amount = ? WHERE bill_id = ?', [total, b.insertId]);
  };
  await bill(pid[0], adm.insertId, addDays(-37), 'Paid', 'UPI', [['Semi-private room (3 days)', 3, 2500], ['Cardiology consultation', 1, 900], ['ECG and blood tests', 1, 1400], ['Medicines', 1, 800]]);
  await bill(pid[2], null, addDays(-4), 'Pending', 'Cash', [['General Medicine consultation', 1, 500], ['Medicines', 1, 150]]);

  console.log('\nSeed complete. Demo logins:');
  console.log(`  Admin   : ${ADMIN.email}  /  ${ADMIN.password}`);
  console.log(`  Doctor  : arjun.mehta@narayanhospital.example  /  ${DOCTOR_PASSWORD}   (all doctors: firstname.lastname@narayanhospital.example)`);
  console.log(`  Patient : rahul.kumar@example.com  /  ${PATIENT_PASSWORD}`);
  console.log('CHANGE THESE PASSWORDS before using the system for real.');
})().catch(e => { console.error('Seed failed:', e.code || e.message); process.exitCode = 1; }).finally(() => pool.end());
