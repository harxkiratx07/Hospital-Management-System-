import { Link } from 'react-router-dom';
import SmartImage from './SmartImage.jsx';
import { IMG, departmentImage, doctorPhoto } from '../services/images.js';
import { money } from '../utils.js';

export function DoctorCard({ d, bookTo }) {
  return (
    <article className="doctor-card">
      <SmartImage className="doctor-photo" src={doctorPhoto(d.photoKey)} fallback={IMG.fallbackDoctor} alt={`Portrait of ${d.name}`} />
      <div className="doctor-info">
        <span className="chip">{d.department}</span>
        <h3>{d.name}</h3>
        <p className="doctor-qual">{d.qualification}</p>
        <div className="doctor-meta"><span>{d.experience} yrs experience</span><span>{money(d.fee)}</span></div>
        {bookTo && <Link className="btn btn-primary btn-sm btn-block" to={bookTo}>Book appointment</Link>}
      </div>
    </article>
  );
}

export function DepartmentCard({ d, to }) {
  const body = (
    <>
      <SmartImage className="dept-img" src={departmentImage(d.imageKey)} alt={`${d.name} department`} />
      <div className="dept-body"><h3>{d.name}</h3><p>{d.description}</p><span className="dept-count">{d.doctorCount} doctor{d.doctorCount === 1 ? '' : 's'}</span></div>
    </>
  );
  return to ? <Link to={to} className="dept-card">{body}</Link> : <article className="dept-card">{body}</article>;
}
