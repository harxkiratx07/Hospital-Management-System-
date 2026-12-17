import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute, { GuestRoute } from './components/ProtectedRoute.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import { AdminLayout, DoctorLayout, PatientLayout } from './layouts/DashboardLayout.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';

import Home from './pages/public/Home.jsx';
import PublicDepartments from './pages/public/Departments.jsx';
import PublicDoctors from './pages/public/Doctors.jsx';
import Login from './pages/public/Login.jsx';
import Register from './pages/public/Register.jsx';
import NotFound from './pages/public/NotFound.jsx';

import PatientDashboard from './pages/patient/Dashboard.jsx';
import BookAppointment from './pages/patient/BookAppointment.jsx';
import PatientAppointments from './pages/patient/Appointments.jsx';
import PatientProfile from './pages/patient/Profile.jsx';
import PatientPrescriptions from './pages/patient/Prescriptions.jsx';
import PatientBills from './pages/patient/Bills.jsx';

import DoctorDashboard from './pages/doctor/Dashboard.jsx';
import DoctorAppointments from './pages/doctor/Appointments.jsx';
import DoctorPatients from './pages/doctor/Patients.jsx';
import PatientRecord from './pages/doctor/PatientRecord.jsx';
import DoctorProfile from './pages/doctor/Profile.jsx';

import AdminDashboard from './pages/admin/Dashboard.jsx';
import Reports from './pages/admin/Reports.jsx';
import Billing from './pages/admin/Billing.jsx';
import AdminAccounts from './pages/admin/AdminAccounts.jsx';
import ManagePage from './pages/admin/ManagePage.jsx';

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public website */}
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="departments" element={<PublicDepartments />} />
          <Route path="doctors" element={<PublicDoctors />} />
          <Route path="login" element={<GuestRoute><Login /></GuestRoute>} />
          <Route path="register" element={<GuestRoute><Register /></GuestRoute>} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Patient area */}
        <Route path="patient" element={<ProtectedRoute role="patient"><PatientLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<PatientDashboard />} />
          <Route path="book" element={<BookAppointment />} />
          <Route path="appointments" element={<PatientAppointments />} />
          <Route path="doctors" element={<PublicDoctors embedded />} />
          <Route path="departments" element={<PublicDepartments embedded />} />
          <Route path="prescriptions" element={<PatientPrescriptions />} />
          <Route path="bills" element={<PatientBills />} />
          <Route path="profile" element={<PatientProfile />} />
          <Route path="*" element={<NotFound embedded />} />
        </Route>

        {/* Doctor area */}
        <Route path="doctor" element={<ProtectedRoute role="doctor"><DoctorLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DoctorDashboard />} />
          <Route path="appointments" element={<DoctorAppointments />} />
          <Route path="patients" element={<DoctorPatients />} />
          <Route path="patients/:id" element={<PatientRecord />} />
          <Route path="profile" element={<DoctorProfile />} />
          <Route path="*" element={<NotFound embedded />} />
        </Route>

        {/* Admin area */}
        <Route path="admin" element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="reports" element={<Reports />} />
          <Route path="billing" element={<Billing />} />
          <Route path="admins" element={<AdminAccounts />} />
          <Route path=":resource" element={<ManagePage />} />
          <Route path="*" element={<NotFound embedded />} />
        </Route>
      </Routes>
    </>
  );
}
