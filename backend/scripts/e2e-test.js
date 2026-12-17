// End-to-end API test. Start the backend first (npm run dev), then:  npm run test:e2e
const BASE = process.env.API || 'http://localhost:5000';
let pass = 0, fail = 0;
const ok = (cond, name, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? '  PASS' : '  FAIL'}  ${name}${cond ? '' : '  ' + extra}`); };

class Client {
  constructor() { this.cookie = ''; }
  async req(method, url, body) {
    const res = await fetch(BASE + url, { method, headers: { 'Content-Type': 'application/json', ...(this.cookie ? { Cookie: this.cookie } : {}) }, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
    const sc = res.headers.get('set-cookie');
    if (sc) { const m = sc.match(/hms_session=([^;]*)/); this.cookie = m && m[1] ? `hms_session=${m[1]}` : ''; this.rawSetCookie = sc; }
    let data = null; try { data = await res.json(); } catch { /* no body */ }
    return { status: res.status, data };
  }
  get(u) { return this.req('GET', u); } post(u, b) { return this.req('POST', u, b); }
  put(u, b) { return this.req('PUT', u, b); } patch(u, b) { return this.req('PATCH', u, b); } del(u) { return this.req('DELETE', u); }
}

const pad = n => String(n).padStart(2, '0');
const nextDow = (dow, minDays = 2) => { const d = new Date(); d.setDate(d.getDate() + minDays); while (d.getDay() !== dow) d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

(async () => {
  const stamp = Date.now();
  const A = new Client(), P1 = new Client(), P2 = new Client(), D = new Client(), D2 = new Client(), anon = new Client();

  console.log('\n[Public + unauthenticated]');
  let r = await anon.get('/api/public/doctors');
  ok(r.status === 200 && r.data.length >= 13, 'public doctor list works', JSON.stringify(r.data).slice(0, 80));
  ok(!JSON.stringify(r.data).includes('@'), 'public doctor list exposes no emails');
  for (const u of ['/api/admin/dashboard', '/api/admin/patients', '/api/doctor/dashboard', '/api/patient/profile', '/api/auth/me'])
    ok((await anon.get(u)).status === 401, `anonymous blocked from ${u}`);
  ok((await anon.get('/api/nope')).status === 404, 'unknown API route -> 404');

  console.log('\n[Registration + login]');
  const e1 = `test1.${stamp}@example.com`, e2 = `test2.${stamp}@example.com`;
  const reg = b => ({ name: 'Test Patient', email: b, password: 'Secret123', phone: '9812345678', gender: 'Male', dateOfBirth: '1992-05-05', address: 'Mohali' });
  r = await P1.post('/api/auth/register', reg(e1));
  ok(r.status === 201 && r.data.user.role === 'patient', 'patient registers', JSON.stringify(r.data));
  ok(/HttpOnly/i.test(P1.rawSetCookie || ''), 'session cookie is HttpOnly');
  r = await anon.post('/api/auth/register', { ...reg(e1) });
  ok(r.status === 409, 'duplicate email rejected');
  r = await anon.post('/api/auth/register', { ...reg('bad'), password: '123' });
  ok(r.status === 400, 'invalid input rejected');
  r = await anon.post('/api/auth/register', { ...reg(`evil.${stamp}@example.com`), role: 'admin' });
  ok(r.status === 201 && r.data.user.role === 'patient', 'cannot self-register as admin (role ignored)');
  r = await P2.post('/api/auth/register', reg(e2));
  ok(r.status === 201, 'second patient registers');
  r = await anon.post('/api/auth/login', { email: e1, password: 'wrong-pass1' });
  ok(r.status === 401, 'wrong password rejected');
  r = await A.post('/api/auth/login', { email: 'admin@narayanhospital.example', password: 'Admin@123' });
  ok(r.status === 200 && r.data.user.role === 'admin', 'admin logs in');
  r = await D.post('/api/auth/login', { email: 'arjun.mehta@narayanhospital.example', password: 'Doctor@123' });
  ok(r.status === 200 && r.data.user.role === 'doctor', 'doctor logs in');
  r = await D2.post('/api/auth/login', { email: 'rajesh.khanna@narayanhospital.example', password: 'Doctor@123' });
  ok(r.status === 200, 'second doctor logs in');

  console.log('\n[Role-based access]');
  for (const u of ['/api/admin/dashboard', '/api/admin/patients', '/api/admin/doctors', '/api/doctor/dashboard', '/api/doctor/patients'])
    ok((await P1.get(u)).status === 403, `patient forbidden from ${u}`);
  ok((await D.get('/api/admin/patients')).status === 403, 'doctor forbidden from admin API');
  ok((await A.get('/api/patient/profile')).status === 403, 'admin forbidden from patient API');
  ok((await P1.post('/api/admin/departments', { name: 'Hack', description: 'x' })).status === 403, 'patient cannot create departments');

  console.log('\n[Appointment booking]');
  const docs = (await anon.get('/api/public/doctors')).data;
  const arjun = docs.find(d => d.name === 'Dr. Arjun Mehta');
  const date = nextDow(2); // a Tuesday, 2+ days ahead
  r = await P1.get(`/api/public/doctors/${arjun.id}/slots?date=${date}`);
  ok(r.status === 200 && r.data.slots.length > 5, 'slots returned for working day', JSON.stringify(r.data).slice(0, 80));
  const slot = r.data.slots.find(s => s.available).time;
  const sunday = nextDow(0);
  r = await P1.get(`/api/public/doctors/${arjun.id}/slots?date=${sunday}`);
  ok(r.status === 200 && r.data.slots.length === 0, 'no slots on a non-working day');
  r = await P1.post('/api/patient/appointments', { doctorId: arjun.id, date: '2020-01-06', time: '10:00', reason: 'past' });
  ok(r.status === 400, 'past-date booking rejected', JSON.stringify(r.data));
  r = await P1.post('/api/patient/appointments', { doctorId: arjun.id, date, time: '03:00', reason: 'odd hour' });
  ok(r.status === 400, 'time outside working hours rejected');
  r = await P1.post('/api/patient/appointments', { doctorId: arjun.id, date, time: slot, reason: 'Chest check-up' });
  ok(r.status === 201, 'patient 1 books appointment', JSON.stringify(r.data));
  const apptId = r.data.id;
  r = await P2.post('/api/patient/appointments', { doctorId: arjun.id, date, time: slot, reason: 'same slot' });
  ok(r.status === 409, 'overlapping doctor slot rejected for patient 2', JSON.stringify(r.data));
  r = await P1.post('/api/patient/appointments', { doctorId: arjun.id, date, time: slot, reason: 'again' });
  ok(r.status === 409, 'duplicate booking by same patient rejected');
  const khanna = docs.find(d => d.name === 'Dr. Rajesh Khanna');
  r = await P1.post('/api/patient/appointments', { doctorId: khanna.id, date, time: slot, reason: 'clash with own appointment' });
  ok(r.status === 409, 'patient cannot book two doctors at the same time');
  r = await P1.get(`/api/public/doctors/${arjun.id}/slots?date=${date}`);
  ok(r.data.slots.find(s => s.time === slot).available === false, 'booked slot now shown as unavailable');
  // concurrency: 5 patients race for the same slot
  const slot2 = r.data.slots.filter(s => s.available)[1].time;
  const racers = [];
  for (let i = 0; i < 5; i++) {
    const c = new Client();
    await c.post('/api/auth/register', reg(`race${i}.${stamp}@example.com`));
    racers.push(c);
  }
  const results = await Promise.all(racers.map(c => c.post('/api/patient/appointments', { doctorId: arjun.id, date, time: slot2, reason: 'race' })));
  ok(results.filter(x => x.status === 201).length === 1, 'concurrent race: exactly one booking wins', results.map(x => x.status).join(','));

  console.log('\n[Patient data isolation]');
  r = await P1.get('/api/patient/appointments');
  ok(r.status === 200 && r.data.length === 1 && r.data[0].id === apptId, 'patient 1 sees only own appointment');
  r = await P2.get('/api/patient/appointments');
  ok(r.data.length === 0, 'patient 2 sees none of patient 1\'s appointments');
  r = await P2.patch(`/api/patient/appointments/${apptId}/cancel`);
  ok(r.status === 404, 'patient 2 cannot cancel patient 1\'s appointment');
  r = await P1.get('/api/patient/profile');
  ok(r.data.email === e1, 'profile shows own data');
  ok((await P1.get('/api/doctor/patients/1')).status === 403, 'patient cannot open doctor patient-record API');
  r = await P1.put('/api/patient/profile', { name: 'Test Patient Updated', phone: '9800000001', gender: 'Male', dateOfBirth: '1992-05-05', address: 'Chandigarh', bloodGroup: 'O+' });
  ok(r.status === 200 && r.data.name === 'Test Patient Updated', 'patient updates profile');

  console.log('\n[Doctor restrictions]');
  r = await D.get('/api/doctor/appointments');
  ok(r.status === 200 && r.data.some(a => a.id === apptId), 'doctor sees assigned appointment');
  ok(!r.data.some(a => a.doctor === 'Dr. Rajesh Khanna'), 'doctor sees only own appointments');
  const p1id = (await P1.get('/api/patient/profile')).data.id;
  r = await D.get(`/api/doctor/patients/${p1id}`);
  ok(r.status === 200 && r.data.patient.id === p1id, 'doctor opens record of own patient');
  r = await D2.get(`/api/doctor/patients/${p1id}`);
  ok(r.status === 403, 'another doctor cannot open that patient\'s record', String(r.status));
  const meds = (await D.get('/api/doctor/medicines')).data;
  r = await D.post(`/api/doctor/patients/${p1id}/prescriptions`, { medicineId: meds[0].id, dosage: 'Twice daily', durationDays: 5, notes: 'After food', appointmentId: apptId });
  ok(r.status === 201, 'doctor adds prescription');
  r = await D2.post(`/api/doctor/patients/${p1id}/prescriptions`, { medicineId: meds[0].id, dosage: 'x', durationDays: 5 });
  ok(r.status === 403, 'unauthorised doctor cannot prescribe');
  r = await D.patch(`/api/doctor/appointments/${apptId}/status`, { status: 'Completed' });
  ok(r.status === 200, 'doctor updates appointment status');
  r = await D2.patch(`/api/doctor/appointments/${apptId}/status`, { status: 'Cancelled' });
  ok(r.status === 404, 'other doctor cannot change that appointment');
  r = await P1.get('/api/patient/prescriptions');
  ok(r.data.length === 1, 'patient sees own new prescription');
  r = await P1.patch(`/api/patient/appointments/${apptId}/cancel`);
  ok(r.status === 400, 'completed appointment cannot be cancelled');

  console.log('\n[Cancel frees the slot]');
  r = await racers[0].get('/api/patient/appointments');
  const mine = r.data[0];
  const canceller = results.findIndex(x => x.status === 201);
  r = await racers[canceller].get('/api/patient/appointments');
  r = await racers[canceller].patch(`/api/patient/appointments/${r.data[0].id}/cancel`);
  ok(r.status === 200, 'patient cancels own appointment');
  r = await P2.post('/api/patient/appointments', { doctorId: arjun.id, date, time: slot2, reason: 'took freed slot' });
  ok(r.status === 201, 'cancelled slot can be booked again');

  console.log('\n[Admin CRUD]');
  r = await A.get('/api/admin/dashboard');
  ok(r.status === 200 && r.data.patients >= 8, 'dashboard statistics', JSON.stringify(r.data).slice(0, 80));
  ok((await A.get('/api/admin/patients')).data.some(p => p.email === e1), 'admin sees all patients incl. new registration');
  r = await A.post('/api/admin/departments', { name: `Test Dept ${stamp}`, description: 'temp' });
  ok(r.status === 201, 'create department'); const dep = r.data.id;
  r = await A.put(`/api/admin/departments/${dep}`, { name: `Test Dept ${stamp}`, description: 'changed' });
  ok(r.status === 200 && r.data.description === 'changed', 'update department');
  r = await A.post('/api/admin/rooms', { roomNumber: `T-${stamp % 1000}`, roomType: 'Private', floorNo: 2, dailyCharge: 3000 });
  ok(r.status === 201, 'create room'); const room = r.data.id;
  r = await A.post('/api/admin/medicines', { name: `TestMed ${stamp}`, category: 'Test', manufacturer: 'X', unitPrice: 10, stockQty: 50, expiryDate: '2029-01-01' });
  ok(r.status === 201, 'create medicine'); const med = r.data.id;
  r = await A.post('/api/admin/staff', { name: 'Test Staff', role: 'Nurse', departmentId: dep, phone: '9811111111', email: `staff${stamp}@x.com`, salary: 20000, joinDate: '2024-01-01' });
  ok(r.status === 201, 'create staff'); const st = r.data.id;
  r = await A.put(`/api/admin/staff/${st}`, { name: 'Test Staff', role: 'Senior Nurse', departmentId: dep, salary: 25000, status: 'Active' });
  ok(r.status === 200 && r.data.role === 'Senior Nurse', 'update staff');
  r = await A.post('/api/admin/doctors', { name: 'Dr. Test Doctor', email: `doc${stamp}@narayanhospital.example`, password: 'Doctor123', specialization: 'Testing', qualification: 'MBBS', experience: 3, departmentId: dep, fee: 400, workDays: [1, 2, 3], startTime: '10:00', endTime: '12:00', slotMinutes: 20 });
  ok(r.status === 201, 'admin creates doctor account', JSON.stringify(r.data)); const newDoc = r.data.id;
  const ND = new Client();
  ok((await ND.post('/api/auth/login', { email: `doc${stamp}@narayanhospital.example`, password: 'Doctor123' })).data.user.role === 'doctor', 'new doctor can log in');
  const pat = (await A.get('/api/admin/patients')).data.find(p => p.email === e2);
  r = await A.post('/api/admin/admissions', { patientId: pat.id, doctorId: newDoc, roomId: room, admitDate: date, diagnosis: 'Observation' });
  ok(r.status === 201, 'admit patient'); const adm = r.data.id;
  ok((await A.get('/api/admin/rooms')).data.find(x => x.id === room).status === 'Occupied', 'room becomes Occupied');
  r = await A.post('/api/admin/admissions', { patientId: pat.id, doctorId: newDoc, roomId: room, admitDate: date });
  ok(r.status === 409, 'cannot admit into an occupied room');
  r = await A.put(`/api/admin/admissions/${adm}`, { doctorId: newDoc, diagnosis: 'Recovered', dischargeDate: date });
  ok(r.status === 200 && r.data.status === 'Discharged', 'discharge patient');
  ok((await A.get('/api/admin/rooms')).data.find(x => x.id === room).status === 'Available', 'room freed after discharge');
  r = await A.post('/api/admin/bills', { patientId: pat.id, admissionId: adm, billDate: date, paymentStatus: 'Pending', paymentMethod: 'Cash', items: [{ description: 'Room', quantity: 2, unitPrice: 3000 }, { description: 'Meds', quantity: 1, unitPrice: 250.5 }] });
  ok(r.status === 201 && Number(r.data.total) === 6250.5, 'create bill with items (total computed on server)', JSON.stringify(r.data)); const bill = r.data.id;
  r = await A.put(`/api/admin/bills/${bill}`, { patientId: pat.id, admissionId: adm, billDate: date, paymentStatus: 'Paid', paymentMethod: 'UPI', items: [{ description: 'Room', quantity: 1, unitPrice: 3000 }] });
  ok(r.status === 200 && r.data.status === 'Paid' && Number(r.data.total) === 3000, 'update bill');
  r = await P2.get('/api/patient/bills');
  ok(r.data.some(b => b.id === bill) && r.data.every(b => b.items), 'patient sees own bill with items');
  r = await P1.get('/api/patient/bills');
  ok(!r.data.some(b => b.id === bill), 'other patient does not see that bill');
  r = await A.post('/api/admin/prescriptions', { patientId: pat.id, doctorId: newDoc, medicineId: med, dosage: 'Once', durationDays: 3 });
  ok(r.status === 201, 'admin creates prescription'); const rx = r.data.id;
  r = await A.post('/api/admin/appointments', { patientId: pat.id, doctorId: newDoc, date: nextDow(1), time: '10:20', reason: 'admin booked' });
  ok(r.status === 201, 'admin books appointment (20-min slots)', JSON.stringify(r.data)); const ap = r.data.id;
  r = await A.put(`/api/admin/appointments/${ap}`, { patientId: pat.id, doctorId: newDoc, date: nextDow(1), time: '10:20', reason: 'edited', status: 'Cancelled' });
  ok(r.status === 200 && r.data.status === 'Cancelled', 'admin edits appointment');
  r = await A.get('/api/admin/reports');
  ok(r.status === 200 && Array.isArray(r.data.byDepartment), 'reports endpoint');
  r = await A.del(`/api/admin/departments/${dep}`);
  ok(r.status === 409, 'department in use cannot be deleted (friendly 409)');
  ok((await A.del(`/api/admin/prescriptions/${rx}`)).status === 200, 'delete prescription');
  ok((await A.del(`/api/admin/bills/${bill}`)).status === 200, 'delete bill');
  ok((await A.del(`/api/admin/admissions/${adm}`)).status === 200, 'delete admission');
  ok((await A.del(`/api/admin/appointments/${ap}`)).status === 200, 'delete appointment');
  ok((await A.del(`/api/admin/staff/${st}`)).status === 200, 'delete staff');
  ok((await A.del(`/api/admin/rooms/${room}`)).status === 200, 'delete room');
  ok((await A.del(`/api/admin/medicines/${med}`)).status === 200, 'delete medicine');
  ok((await A.del(`/api/admin/doctors/${newDoc}`)).status === 200, 'delete doctor (no records)');
  ok((await A.del(`/api/admin/departments/${dep}`)).status === 200, 'delete department');
  ok((await A.del(`/api/admin/patients/${pat.id}`)).status === 200, 'delete patient + related records');
  ok((await P2.get('/api/auth/me')).status === 401, 'deleted patient session no longer valid');

  console.log('\n[SQL injection + validation]');
  r = await anon.post('/api/auth/login', { email: "admin@narayanhospital.example' OR '1'='1", password: "x' OR '1'='1" });
  ok(r.status === 400 || r.status === 401, 'SQL injection in login rejected', String(r.status));
  r = await A.get(`/api/admin/patients/1%20OR%201=1`);
  ok(r.status === 400, 'non-numeric id rejected');
  r = await A.post('/api/admin/rooms', { roomNumber: 'X', roomType: 'Bogus', floorNo: 1, dailyCharge: 5 });
  ok(r.status === 400, 'invalid enum rejected');

  console.log('\n[Logout + session invalidation]');
  const stolen = P1.cookie;
  r = await P1.post('/api/auth/logout');
  ok(r.status === 200, 'logout');
  ok((await P1.get('/api/patient/profile')).status === 401, 'after logout the API refuses the old session');
  const replay = new Client(); replay.cookie = stolen;
  ok((await replay.get('/api/patient/profile')).status === 401, 'replaying the old cookie fails (session deleted server-side)');

  console.log(`\nResult: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
