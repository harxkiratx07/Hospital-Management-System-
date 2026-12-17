// Tiny dependency-free horizontal bar chart used on the Reports page.
export default function BarChart({ data, color = 'var(--primary)', format = v => v }) {
  const max = Math.max(1, ...data.map(d => Number(d.value)));
  if (!data.length) return <p className="muted">No data yet.</p>;
  return (
    <div className="bars">
      {data.map(d => (
        <div className="bar-row" key={d.label}>
          <span className="bar-label" title={d.label}>{d.label}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${(Number(d.value) / max) * 100}%`, background: d.color || color }} /></div>
          <span className="bar-value">{format(d.value)}</span>
        </div>
      ))}
    </div>
  );
}
