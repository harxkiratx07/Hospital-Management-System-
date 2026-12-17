export default function Loading({ full = false, text = 'Loading…' }) {
  return (
    <div className={full ? 'loading loading-full' : 'loading'}>
      <div className="spinner" /><span>{text}</span>
    </div>
  );
}
