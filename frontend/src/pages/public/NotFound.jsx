import { Link } from 'react-router-dom';
import { useAuth, homeFor } from '../../context/AuthContext.jsx';

export default function NotFound({ embedded = false }) {
  const { user } = useAuth();
  return (
    <div className={embedded ? 'notfound embedded' : 'notfound container'}>
      <div className="notfound-code">404</div>
      <h1>Page not found</h1>
      <p>The page you are looking for doesn’t exist or may have been moved.</p>
      <div className="hero-actions">
        <Link className="btn btn-primary" to="/">Go to homepage</Link>
        {user && <Link className="btn btn-ghost" to={homeFor(user.role)}>My dashboard</Link>}
      </div>
    </div>
  );
}
