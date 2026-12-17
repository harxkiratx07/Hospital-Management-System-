import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext.jsx';
import Loading from './Loading.jsx';
import AccessDenied from '../pages/public/AccessDenied.jsx';

/* Front-end guard (for a good user experience only!). The real protection is on the server:
   every /api/admin, /api/doctor and /api/patient call re-checks the session and the role. */
export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading full />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== role) return <AccessDenied home={homeFor(user.role)} />;
  return children;
}

export function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading full />;
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}
