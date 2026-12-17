import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { IMG } from '../services/images.js';

/* One layout component, three themes. Each role passes its own navigation, title and colour theme,
   so Admin, Doctor and Patient dashboards look and behave as separate areas. */
export default function DashboardLayout({ theme, title, nav }) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const signOut = async () => {
    try { await logout(); toast.info('You have been logged out.'); } catch { /* cookie cleared server-side anyway */ }
    navigate('/login', { replace: true });
  };
  const initials = (user?.name || '?').replace(/^Dr\.\s*/, '').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className={`dash theme-${theme}`}>
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <Link to="/" className="sidebar-brand"><img src={IMG.logo} alt="" width="38" height="38" /><span><strong>NARAYAN</strong><small>{title}</small></span></Link>
        <nav className="side-nav" onClick={() => setOpen(false)}>
          {nav.map(group => (
            <div key={group.label || 'main'}>
              {group.label && <div className="side-group">{group.label}</div>}
              {group.items.map(i => (
                <NavLink key={i.to} to={i.to} end={i.end}><span className="side-icon">{i.icon}</span>{i.label}</NavLink>
              ))}
            </div>
          ))}
        </nav>
        <button className="side-logout" onClick={signOut}>⏻ Logout</button>
      </aside>
      {open && <div className="sidebar-scrim" onClick={() => setOpen(false)} />}
      <div className="dash-main">
        <header className="topbar">
          <button className="menu-toggle" aria-label="Open menu" onClick={() => setOpen(true)}>☰</button>
          <div className="topbar-title">{title}</div>
          <div className="topbar-user">
            <div className="avatar">{initials}</div>
            <div className="who"><strong>{user?.name}</strong><small>{user?.role}</small></div>
            <button className="btn btn-ghost btn-sm" onClick={signOut}>Logout</button>
          </div>
        </header>
        <div className="dash-content"><Outlet /></div>
      </div>
    </div>
  );
}

export const PatientLayout = () => (
  <DashboardLayout theme="patient" title="Patient Portal" nav={[{ items: [
    { to: '/patient/dashboard', icon: '▦', label: 'Dashboard', end: true },
    { to: '/patient/book', icon: '＋', label: 'Book Appointment' },
    { to: '/patient/appointments', icon: '🗓', label: 'My Appointments' },
    { to: '/patient/doctors', icon: '🩺', label: 'Doctors' },
    { to: '/patient/departments', icon: '🏥', label: 'Departments' },
    { to: '/patient/prescriptions', icon: '💊', label: 'Prescriptions' },
    { to: '/patient/bills', icon: '🧾', label: 'My Bills' },
    { to: '/patient/profile', icon: '👤', label: 'My Profile' }
  ] }]} />
);

export const DoctorLayout = () => (
  <DashboardLayout theme="doctor" title="Doctor Console" nav={[{ items: [
    { to: '/doctor/dashboard', icon: '▦', label: 'Dashboard', end: true },
    { to: '/doctor/appointments', icon: '🗓', label: 'Appointments' },
    { to: '/doctor/patients', icon: '🧑‍🤝‍🧑', label: 'My Patients' },
    { to: '/doctor/profile', icon: '👤', label: 'My Profile' }
  ] }]} />
);

export const AdminLayout = () => (
  <DashboardLayout theme="admin" title="Administration" nav={[
    { items: [{ to: '/admin/dashboard', icon: '▦', label: 'Dashboard', end: true }, { to: '/admin/reports', icon: '📈', label: 'Reports' }] },
    { label: 'Clinical', items: [
      { to: '/admin/patients', icon: '🧑', label: 'Patients' }, { to: '/admin/doctors', icon: '🩺', label: 'Doctors' },
      { to: '/admin/departments', icon: '🏥', label: 'Departments' }, { to: '/admin/appointments', icon: '🗓', label: 'Appointments' },
      { to: '/admin/prescriptions', icon: '📝', label: 'Prescriptions' }] },
    { label: 'Hospital', items: [
      { to: '/admin/rooms', icon: '🛏', label: 'Rooms' }, { to: '/admin/admissions', icon: '🚑', label: 'Admissions' },
      { to: '/admin/medicines', icon: '💊', label: 'Medicines' }, { to: '/admin/staff', icon: '👥', label: 'Staff' },
      { to: '/admin/billing', icon: '🧾', label: 'Billing' }] },
    { label: 'System', items: [{ to: '/admin/admins', icon: '🔐', label: 'Admin Accounts' }] }
  ]} />
);
