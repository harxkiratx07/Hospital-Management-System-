import StatusBadge from '../../components/StatusBadge.jsx';
import { DAYS, fmtDate, fmtTime, money } from '../../utils.js';

const GENDER = ['Male', 'Female', 'Other'].map(v => ({ value: v, label: v }));
const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(v => ({ value: v, label: v }));
const opts = list => list.map(v => ({ value: v, label: v }));
const PHOTOS = ['arjun-mehta', 'priya-sharma', 'rohan-kapoor', 'neha-verma', 'simran-kaur', 'aman-singh', 'kabir-malhotra', 'anjali-bedi', 'harpreet-gill', 'meera-joshi', 'sandeep-arora', 'vikram-chauhan', 'rajesh-khanna'].map(v => ({ value: v, label: v.replace('-', ' ') }));
const DEPT_IMAGES = ['cardiology', 'neurology', 'orthopedics', 'pediatrics', 'gynecology', 'gastro', 'surgery', 'dermatology', 'ent', 'ophthalmology', 'nephrology', 'icu', 'general'].map(v => ({ value: v, label: v }));
const d10 = v => (v ? String(v).slice(0, 10) : '');
const t5 = v => (v ? String(v).slice(0, 5) : '');
const badge = k => r => <StatusBadge value={r[k]} />;

export const CONFIGS = {
  patients: {
    title: 'Patients', subtitle: 'All registered patients and their records.', singular: 'Patient', endpoint: 'patients', wide: true,
    searchKeys: ['name', 'email', 'phone'], filters: [{ key: 'gender', label: 'Gender', options: ['Male', 'Female', 'Other'] }, { key: 'bloodGroup', label: 'Blood', options: BLOOD.map(b => b.value) }],
    columns: [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' }, { key: 'gender', label: 'Gender' }, { key: 'bloodGroup', label: 'Blood' }, { key: 'registeredOn', label: 'Registered', render: r => fmtDate(r.registeredOn) }],
    fields: [
      { name: 'name', label: 'Full name', required: true }, { name: 'email', label: 'Email', type: 'email', required: true, createOnly: true },
      { name: 'password', label: 'Password', type: 'password', required: true, createOnly: true, hint: '8+ chars, letter + number' },
      { name: 'phone', label: 'Phone', required: true }, { name: 'gender', label: 'Gender', type: 'select', options: GENDER, required: true },
      { name: 'dateOfBirth', label: 'Date of birth', type: 'date' }, { name: 'bloodGroup', label: 'Blood group', type: 'select', options: BLOOD },
      { name: 'address', label: 'Address', full: true }, { name: 'medicalHistory', label: 'Medical history', type: 'textarea' }],
    defaults: { gender: 'Male' }, toForm: r => ({ ...r, dateOfBirth: d10(r.dateOfBirth), address: r.address || '', bloodGroup: r.bloodGroup || '', medicalHistory: r.medicalHistory || '' }),
    deleteMessage: r => `Delete ${r.name} and ALL their appointments, bills, admissions and prescriptions? This cannot be undone.`
  },
  doctors: {
    title: 'Doctors', subtitle: 'Create doctor accounts, set departments and working hours.', singular: 'Doctor', endpoint: 'doctors', wide: true,
    searchKeys: ['name', 'email', 'specialization'], filters: [{ key: 'departmentId', label: 'Department', lookup: 'departments' }],
    columns: [{ key: 'name', label: 'Doctor' }, { key: 'department', label: 'Department' }, { key: 'email', label: 'Login email' }, { key: 'experience', label: 'Exp (yrs)' }, { key: 'fee', label: 'Fee', render: r => money(r.fee) },
      { key: 'workDays', label: 'Works', render: r => (r.workDays || '').split(',').filter(Boolean).map(n => DAYS[n]).join(' '), sortable: false },
      { key: 'active', label: 'Status', render: r => <StatusBadge value={r.active ? 'Active' : 'Resigned'} /> }],
    fields: [
      { name: 'name', label: 'Full name (with Dr.)', required: true }, { name: 'email', label: 'Login email', type: 'email', required: true, createOnly: true },
      { name: 'password', label: 'Password', type: 'password', required: true, createOnly: true, hint: '8+ chars, letter + number' },
      { name: 'newPassword', label: 'New password', type: 'password', editOnly: true, hint: 'Leave blank to keep the current one' },
      { name: 'departmentId', label: 'Department', type: 'select', lookup: 'departments', required: true }, { name: 'specialization', label: 'Specialization', required: true },
      { name: 'qualification', label: 'Qualification' }, { name: 'experience', label: 'Experience (years)', type: 'number', min: 0, max: 60, required: true },
      { name: 'fee', label: 'Consultation fee (₹)', type: 'number', min: 0, required: true }, { name: 'phone', label: 'Phone' },
      { name: 'photoKey', label: 'Profile photo', type: 'select', options: PHOTOS, placeholder: 'Default photo' },
      { name: 'startTime', label: 'Start time', type: 'time', required: true }, { name: 'endTime', label: 'End time', type: 'time', required: true },
      { name: 'slotMinutes', label: 'Slot length (min)', type: 'number', min: 10, max: 120, required: true },
      { name: 'workDays', label: 'Working days', type: 'days', required: true }, { name: 'active', label: 'Account', type: 'checkbox', checkLabel: 'Active (can log in and take bookings)', editOnly: true }],
    defaults: { startTime: '09:00', endTime: '17:00', slotMinutes: 30, workDays: [1, 2, 3, 4, 5, 6], active: 1 },
    toForm: r => ({ ...r, workDays: (r.workDays || '').split(',').filter(Boolean).map(Number), startTime: t5(r.startTime) || '09:00', endTime: t5(r.endTime) || '17:00', slotMinutes: 30, qualification: r.qualification || '', phone: r.phone || '', photoKey: r.photoKey || '', newPassword: '' }),
    deleteMessage: r => `Delete ${r.name}? Doctors with appointment history cannot be deleted — untick "Active" in Edit instead.`
  },
  departments: {
    title: 'Departments', subtitle: 'Speciality departments shown on the website.', singular: 'Department', endpoint: 'departments',
    searchKeys: ['name', 'description'], columns: [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'description', label: 'Description' }, { key: 'imageKey', label: 'Image' }],
    fields: [{ name: 'name', label: 'Department name', required: true }, { name: 'imageKey', label: 'Picture', type: 'select', options: DEPT_IMAGES, placeholder: 'Default picture' }, { name: 'description', label: 'Description', full: true }],
    toForm: r => ({ ...r, description: r.description || '', imageKey: r.imageKey || '' })
  },
  appointments: {
    title: 'Appointments', subtitle: 'Book, reschedule or cancel appointments for any patient.', singular: 'Appointment', endpoint: 'appointments',
    searchKeys: ['patient', 'doctor', 'department', 'reason'], filters: [{ key: 'status', label: 'Status', options: ['Booked', 'Completed', 'Cancelled', 'No-Show'] }, { key: 'doctorId', label: 'Doctor', lookup: 'doctors' }],
    columns: [{ key: 'id', label: '#' }, { key: 'date', label: 'Date', render: r => fmtDate(r.date) }, { key: 'time', label: 'Time', render: r => fmtTime(r.time) }, { key: 'patient', label: 'Patient' }, { key: 'doctor', label: 'Doctor' }, { key: 'department', label: 'Department' }, { key: 'status', label: 'Status', render: badge('status') }],
    fields: [
      { name: 'patientId', label: 'Patient', type: 'select', lookup: 'patients', required: true }, { name: 'doctorId', label: 'Doctor', type: 'select', lookup: 'doctors', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true }, { name: 'time', label: 'Time (on the doctor\'s slot grid)', type: 'time', required: true, hint: 'e.g. 10:30 for 30-min slots' },
      { name: 'status', label: 'Status', type: 'select', options: opts(['Booked', 'Completed', 'Cancelled', 'No-Show']), editOnly: true },
      { name: 'reason', label: 'Reason', type: 'textarea' }],
    toForm: r => ({ ...r, date: d10(r.date), time: t5(r.time), reason: r.reason || '' })
  },
  rooms: {
    title: 'Rooms', subtitle: 'Wards, private rooms, ICU and operation theatres.', singular: 'Room', endpoint: 'rooms',
    searchKeys: ['roomNumber', 'roomType'], filters: [{ key: 'roomType', label: 'Type', options: ['General Ward', 'Semi-Private', 'Private', 'ICU', 'Operation Theatre'] }, { key: 'status', label: 'Status', options: ['Available', 'Occupied', 'Maintenance'] }],
    columns: [{ key: 'roomNumber', label: 'Room' }, { key: 'roomType', label: 'Type' }, { key: 'floorNo', label: 'Floor' }, { key: 'dailyCharge', label: 'Daily charge', render: r => money(r.dailyCharge) }, { key: 'status', label: 'Status', render: badge('status') }],
    fields: [{ name: 'roomNumber', label: 'Room number', required: true }, { name: 'roomType', label: 'Type', type: 'select', options: opts(['General Ward', 'Semi-Private', 'Private', 'ICU', 'Operation Theatre']), required: true },
      { name: 'floorNo', label: 'Floor', type: 'number', min: 0, max: 30, required: true }, { name: 'dailyCharge', label: 'Daily charge (₹)', type: 'number', min: 0, required: true },
      { name: 'status', label: 'Status', type: 'select', options: opts(['Available', 'Occupied', 'Maintenance']), required: true }],
    defaults: { roomType: 'General Ward', floorNo: 1, status: 'Available' }
  },
  admissions: {
    title: 'Admissions', subtitle: 'Admit patients to rooms and discharge them. Room status updates automatically.', singular: 'Admission', endpoint: 'admissions',
    searchKeys: ['patient', 'doctor', 'room', 'diagnosis'], filters: [{ key: 'status', label: 'Status', options: ['Admitted', 'Discharged'] }],
    columns: [{ key: 'id', label: '#' }, { key: 'patient', label: 'Patient' }, { key: 'doctor', label: 'Doctor' }, { key: 'room', label: 'Room' }, { key: 'admitDate', label: 'Admitted', render: r => fmtDate(r.admitDate) }, { key: 'dischargeDate', label: 'Discharged', render: r => fmtDate(r.dischargeDate) }, { key: 'status', label: 'Status', render: badge('status') }],
    fields: [
      { name: 'patientId', label: 'Patient', type: 'select', lookup: 'patients', required: true, createOnly: true }, { name: 'doctorId', label: 'Doctor', type: 'select', lookup: 'doctors', required: true },
      { name: 'roomId', label: 'Room (available only)', type: 'select', lookup: 'rooms', lookupFilter: o => o.status === 'Available', required: true, createOnly: true },
      { name: 'admitDate', label: 'Admit date', type: 'date', required: true, createOnly: true }, { name: 'dischargeDate', label: 'Discharge date (discharges the patient)', type: 'date', editOnly: true },
      { name: 'diagnosis', label: 'Diagnosis', full: true }],
    toForm: r => ({ ...r, dischargeDate: d10(r.dischargeDate), diagnosis: r.diagnosis || '' })
  },
  medicines: {
    title: 'Medicines', subtitle: 'Pharmacy stock. Items below 100 units are flagged.', singular: 'Medicine', endpoint: 'medicines',
    searchKeys: ['name', 'category', 'manufacturer'],
    columns: [{ key: 'name', label: 'Medicine' }, { key: 'category', label: 'Category' }, { key: 'manufacturer', label: 'Manufacturer' }, { key: 'unitPrice', label: 'Price', render: r => money(r.unitPrice) },
      { key: 'stockQty', label: 'Stock', render: r => <span className={r.stockQty < 100 ? 'text-danger' : ''}>{r.stockQty}</span> }, { key: 'expiryDate', label: 'Expiry', render: r => fmtDate(r.expiryDate) }],
    fields: [{ name: 'name', label: 'Medicine name', required: true }, { name: 'category', label: 'Category' }, { name: 'manufacturer', label: 'Manufacturer' },
      { name: 'unitPrice', label: 'Unit price (₹)', type: 'number', min: 0, step: '0.01', required: true }, { name: 'stockQty', label: 'Stock quantity', type: 'number', min: 0, required: true }, { name: 'expiryDate', label: 'Expiry date', type: 'date' }],
    defaults: { stockQty: 0, unitPrice: 0 }, toForm: r => ({ ...r, category: r.category || '', manufacturer: r.manufacturer || '', expiryDate: d10(r.expiryDate) })
  },
  staff: {
    title: 'Staff', subtitle: 'Nurses, technicians and support staff.', singular: 'Staff member', endpoint: 'staff',
    searchKeys: ['name', 'role', 'email', 'department'], filters: [{ key: 'status', label: 'Status', options: ['Active', 'On Leave', 'Resigned'] }],
    columns: [{ key: 'name', label: 'Name' }, { key: 'role', label: 'Role' }, { key: 'department', label: 'Department' }, { key: 'phone', label: 'Phone' }, { key: 'salary', label: 'Salary', render: r => money(r.salary) }, { key: 'status', label: 'Status', render: badge('status') }],
    fields: [{ name: 'name', label: 'Full name', required: true }, { name: 'role', label: 'Role', required: true }, { name: 'departmentId', label: 'Department', type: 'select', lookup: 'departments', placeholder: 'None' },
      { name: 'phone', label: 'Phone' }, { name: 'email', label: 'Email', type: 'email' }, { name: 'salary', label: 'Salary (₹)', type: 'number', min: 0 }, { name: 'joinDate', label: 'Join date', type: 'date' },
      { name: 'status', label: 'Status', type: 'select', options: opts(['Active', 'On Leave', 'Resigned']), required: true }],
    defaults: { status: 'Active' }, toForm: r => ({ ...r, departmentId: r.departmentId || '', phone: r.phone || '', email: r.email || '', joinDate: d10(r.joinDate), salary: r.salary ?? '' })
  },
  prescriptions: {
    title: 'Prescriptions', subtitle: 'All prescriptions written by doctors.', singular: 'Prescription', endpoint: 'prescriptions',
    searchKeys: ['patient', 'doctor', 'medicine'],
    columns: [{ key: 'id', label: '#' }, { key: 'date', label: 'Date', render: r => fmtDate(r.date) }, { key: 'patient', label: 'Patient' }, { key: 'doctor', label: 'Doctor' }, { key: 'medicine', label: 'Medicine' }, { key: 'dosage', label: 'Dosage' }, { key: 'durationDays', label: 'Days' }],
    fields: [{ name: 'patientId', label: 'Patient', type: 'select', lookup: 'patients', required: true }, { name: 'doctorId', label: 'Doctor', type: 'select', lookup: 'doctors', required: true },
      { name: 'medicineId', label: 'Medicine', type: 'select', lookup: 'medicines', required: true }, { name: 'dosage', label: 'Dosage', required: true }, { name: 'durationDays', label: 'Duration (days)', type: 'number', min: 1, max: 365, required: true },
      { name: 'notes', label: 'Notes', full: true }],
    defaults: { durationDays: 5 }, toForm: r => ({ ...r, notes: r.notes || '' })
  }
};
