import { Link } from 'react-router-dom';

// Shown when a logged-in user types a URL that belongs to another role. No protected data is loaded.
export default function AccessDenied({ home }) {
  return (
    <div className="notfound container" style={{ minHeight: '100vh', justifyContent: 'center' }}>
      <div className="notfound-code">403</div>
      <h1>Access denied</h1>
      <p>You don’t have permission to view this page. It belongs to a different type of account.</p>
      <div className="hero-actions"><Link className="btn btn-primary" to={home}>Back to my dashboard</Link></div>
    </div>
  );
}
