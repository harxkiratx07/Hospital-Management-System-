// A labelled form control with its own error message line.
export default function Field({ label, error, hint, children, full = false }) {
  return (
    <label className={full ? 'field field-full' : 'field'}>
      <span className="field-label">{label}</span>
      {children}
      {hint && !error && <small className="field-hint">{hint}</small>}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
