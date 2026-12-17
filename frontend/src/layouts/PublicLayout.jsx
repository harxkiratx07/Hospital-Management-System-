import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext.jsx';
import { IMG } from '../services/images.js';

export default function PublicLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  useLocation();
  const close = () => setOpen(false);
  return (
    <div className="public">
      <div className="top-strip">
        <div className="container top-strip-inner">
          <span>🚑 24/7 Emergency: <a href="tel:1800123456">1800-123-456</a></span>
          <span>OPD: Mon–Sat, 9:00 AM – 5:00 PM</span>
        </div>
      </div>
      <header className="site-header">
        <div className="container nav">
          <Link to="/" className="brand" onClick={close}>
            <img src={IMG.logo} alt="" width="42" height="42" />
            <span><strong>NARAYAN</strong><small>MULTISPECIALITY HOSPITAL</small></span>
          </Link>
          <button className="menu-toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button>
          <nav className={open ? 'nav-links open' : 'nav-links'} onClick={close}>
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/departments">Departments</NavLink>
            <NavLink to="/doctors">Doctors</NavLink>
            <a href="/#facilities">Facilities</a>
            <a href="/#contact">Contact</a>
            {user ? (
              <Link className="btn btn-primary btn-sm" to={homeFor(user.role)}>My Dashboard</Link>
            ) : (
              <>
                <Link className="btn btn-ghost btn-sm" to="/login">Login</Link>
                <Link className="btn btn-primary btn-sm" to="/register">Register</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="site-footer" id="contact">
        <div className="container footer-grid">
          <div>
            <div className="brand brand-light"><img src={IMG.logo} alt="" width="42" height="42" /><span><strong>NARAYAN</strong><small>MULTISPECIALITY HOSPITAL</small></span></div>
            <p>Compassionate care. Advanced healthcare. Better lives.</p>
          </div>
          <div><h4>Quick links</h4><Link to="/departments">Departments</Link><Link to="/doctors">Our doctors</Link><Link to="/register">Patient registration</Link><Link to="/login">Login</Link></div>
          <div><h4>Contact</h4><p>NH-1 Healthcare Avenue<br />Mohali, Punjab, India</p><p>Phone: 1800-123-456<br />care@narayanhospital.example</p></div>
          <div><h4>Timings</h4><p>OPD: Mon–Sat, 9 AM – 5 PM</p><p>Emergency &amp; ICU: 24 × 7</p><p>Pharmacy &amp; Lab: 8 AM – 9 PM</p></div>
        </div>
        <div className="footer-bottom"><div className="container">© {new Date().getFullYear()} Narayan Multispeciality Hospital. All rights reserved.</div></div>
      </footer>
    </div>
  );
}
