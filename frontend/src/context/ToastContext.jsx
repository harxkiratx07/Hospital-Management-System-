import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const id = useRef(0);
  const dismiss = useCallback(i => setItems(list => list.filter(t => t.id !== i)), []);
  const push = useCallback((type, message) => {
    const t = { id: ++id.current, type, message };
    setItems(list => [...list.slice(-3), t]);
    setTimeout(() => dismiss(t.id), type === 'error' ? 6000 : 3800);
  }, [dismiss]);
  const toast = {
    success: m => push('success', m),
    error: m => push('error', m),
    info: m => push('info', m)
  };
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {items.map(t => (
          <div key={t.id} className={`toast toast-${t.type}`} role="status">
            <span className="toast-icon">{t.type === 'success' ? '✓' : t.type === 'error' ? '!' : 'i'}</span>
            <span className="toast-msg">{t.message}</span>
            <button className="toast-close" onClick={() => dismiss(t.id)} aria-label="Dismiss">×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
