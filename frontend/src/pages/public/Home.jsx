import { Link } from 'react-router-dom';
import useFetch from '../../components/useFetch.js';
import SmartImage from '../../components/SmartImage.jsx';
import { DepartmentCard, DoctorCard } from '../../components/Cards.jsx';
import { EQUIPMENT, FACILITIES, IMG } from '../../services/images.js';

export default function Home() {
  const { data: stats } = useFetch('/public/stats');
  const { data: departments } = useFetch('/public/departments');
  const { data: doctors } = useFetch('/public/doctors');
  return (
    <>
      <section className="hero">
        <SmartImage className="hero-bg" src={IMG.building} alt="Narayan Multispeciality Hospital building" loading="eager" />
        <div className="hero-overlay" />
        <div className="container hero-inner">
          <span className="eyebrow">TRUSTED HEALTHCARE FOR EVERY FAMILY</span>
          <h1>Compassionate care.<br /><span>Advanced healthcare.</span><br />Better lives.</h1>
          <p>Experienced specialists, modern facilities and a patient-first approach — book your appointment online in under a minute.</p>
          <div className="hero-actions">
            <Link className="btn btn-accent btn-lg" to="/register">Book an appointment</Link>
            <Link className="btn btn-outline-light btn-lg" to="/doctors">Meet our doctors</Link>
          </div>
        </div>
      </section>

      <section className="quick-strip">
        <div className="container quick-grid">
          <Link to="/doctors" className="quick-card"><span>🩺</span><div><strong>Find a doctor</strong><small>{stats ? stats.doctors : '—'} specialists</small></div></Link>
          <Link to="/departments" className="quick-card"><span>🏥</span><div><strong>Departments</strong><small>{stats ? stats.departments : '—'} speciality centres</small></div></Link>
          <Link to="/register" className="quick-card"><span>📅</span><div><strong>Online booking</strong><small>Pick doctor, date &amp; slot</small></div></Link>
          <a href="tel:1800123456" className="quick-card quick-emergency"><span>🚑</span><div><strong>24/7 Emergency</strong><small>1800-123-456</small></div></a>
        </div>
      </section>

      <section className="section">
        <div className="container two-col">
          <SmartImage className="rounded-img shadow" src={IMG.reception} alt="Hospital reception" />
          <div>
            <span className="section-label">ABOUT NARAYAN HOSPITAL</span>
            <h2>Trusted healthcare with a human touch</h2>
            <p>At Narayan Multispeciality Hospital we bring experienced specialists, modern technology and coordinated care together under one roof.</p>
            <p>From your first online booking to follow-up care, our goal is simple: make quality healthcare accessible, respectful and comfortable for every patient and family.</p>
            <div className="stat-row">
              <div><strong>{stats ? stats.doctors : '—'}</strong><span>Doctors</span></div>
              <div><strong>{stats ? stats.departments : '—'}</strong><span>Departments</span></div>
              <div><strong>{stats ? stats.rooms : '—'}</strong><span>Rooms &amp; beds</span></div>
              <div><strong>{stats ? stats.patients : '—'}</strong><span>Patients registered</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head"><span className="section-label">OUR SPECIALITIES</span><h2>Centres of excellence</h2><p>Comprehensive care across every major speciality.</p></div>
          <div className="grid grid-4">{(departments || []).slice(0, 8).map(d => <DepartmentCard key={d.id} d={d} />)}</div>
          <div className="center"><Link className="btn btn-primary" to="/departments">View all departments</Link></div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head"><span className="section-label">OUR DOCTORS</span><h2>Experienced specialists you can trust</h2></div>
          <div className="grid grid-4">{(doctors || []).slice(0, 4).map(d => <DoctorCard key={d.id} d={d} />)}</div>
          <div className="center"><Link className="btn btn-primary" to="/doctors">See all doctors</Link></div>
        </div>
      </section>

      <section className="section section-alt" id="facilities">
        <div className="container">
          <div className="section-head"><span className="section-label">FACILITIES</span><h2>Comfortable rooms. Advanced equipment.</h2><p>Clean, calm spaces and modern diagnostics for faster, more accurate care.</p></div>
          <div className="grid grid-4">
            {FACILITIES.map(f => (
              <figure className="media-card" key={f.title}><SmartImage src={f.src} alt={f.title} /><figcaption><strong>{f.title}</strong><span>{f.text}</span></figcaption></figure>
            ))}
          </div>
          <div className="grid grid-3 gap-top">
            {EQUIPMENT.map(f => (
              <figure className="media-card media-wide" key={f.title}><SmartImage src={f.src} alt={f.title} /><figcaption><strong>{f.title}</strong></figcaption></figure>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container split-banners">
          <div className="banner banner-red">
            <SmartImage src={IMG.emergency} alt="Ambulance" />
            <div><h3>24 × 7 Emergency &amp; ICU</h3><p>Ambulance, trauma care and critical care specialists always on duty.</p><a className="btn btn-light" href="tel:1800123456">Call 1800-123-456</a></div>
          </div>
          <div className="banner banner-green">
            <SmartImage src={IMG.pharmacy} alt="Pharmacy" />
            <div><h3>In-house Pharmacy &amp; Lab</h3><p>Medicines and diagnostic tests available on campus, with online reports.</p><Link className="btn btn-light" to="/register">Create patient account</Link></div>
          </div>
        </div>
      </section>

      <section className="cta">
        <div className="container cta-inner">
          <SmartImage src={IMG.careTeam} alt="Doctor with patient" className="cta-img" />
          <div><h2>Your health, our priority.</h2><p>Register once to book appointments, view prescriptions and manage your visits online.</p>
            <Link className="btn btn-accent btn-lg" to="/register">Register as a patient</Link></div>
        </div>
      </section>
    </>
  );
}
