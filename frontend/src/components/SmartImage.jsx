import { useState } from 'react';
import { IMG } from '../services/images.js';

// <img> that swaps to a fallback picture if the file is missing or fails to load (never a broken icon).
export default function SmartImage({ src, alt = '', fallback = IMG.fallback, className = '', ...rest }) {
  const [current, setCurrent] = useState(src);
  const [failed, setFailed] = useState(false);
  if (src !== current && !failed) setCurrent(src);
  return (
    <img
      className={className}
      src={failed ? fallback : current}
      alt={alt}
      loading="lazy"
      onError={() => { if (!failed) { setFailed(true); } }}
      {...rest}
    />
  );
}
