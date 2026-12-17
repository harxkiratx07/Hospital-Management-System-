// One place that decides which image file belongs to which doctor / department / room.
export const IMG = {
  building: '/assets/hospital/building.svg',
  reception: '/assets/hospital/reception.svg',
  careTeam: '/assets/hospital/care-team.svg',
  emergency: '/assets/hospital/emergency.svg',
  pharmacy: '/assets/hospital/pharmacy.svg',
  loginBg: '/assets/backgrounds/login-bg.svg',
  registerBg: '/assets/backgrounds/register-bg.svg',
  logo: '/assets/logo.svg',
  fallback: '/assets/fallback.svg',
  fallbackDoctor: '/assets/doctors/default.svg'
};
export const doctorPhoto = key => (key ? `/assets/doctors/${key}.svg` : IMG.fallbackDoctor);
export const departmentImage = key => (key ? `/assets/departments/${key}.svg` : IMG.fallback);

export const FACILITIES = [
  { title: 'General Ward', text: 'Bright, clean shared wards with nurse call.', src: '/assets/rooms/ward.svg' },
  { title: 'Private Rooms', text: 'Quiet rooms with attendant bed and TV.', src: '/assets/rooms/private.svg' },
  { title: 'Intensive Care Unit', text: '24/7 monitored critical care.', src: '/assets/rooms/icu.svg' },
  { title: 'Operation Theatre', text: 'Modular theatres with laminar airflow.', src: '/assets/rooms/ot.svg' }
];
export const EQUIPMENT = [
  { title: 'MRI Scanner', src: '/assets/equipment/mri.svg' },
  { title: 'Ultrasound', src: '/assets/equipment/ultrasound.svg' },
  { title: 'Digital X-Ray', src: '/assets/equipment/xray.svg' },
  { title: 'ECG & Cardiac Monitoring', src: '/assets/equipment/ecg.svg' },
  { title: 'Ventilator Support', src: '/assets/equipment/ventilator.svg' },
  { title: 'Pathology Lab', src: '/assets/equipment/lab.svg' }
];
