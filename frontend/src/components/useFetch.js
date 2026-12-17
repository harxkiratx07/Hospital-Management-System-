import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

// Loads data from the API and exposes { data, error, loading, reload }.
export default function useFetch(url) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const load = useCallback(async () => {
    setState(s => ({ ...s, loading: true, error: '' }));
    try { setState({ data: await api.get(url), error: '', loading: false }); }
    catch (e) { setState({ data: null, error: e.message, loading: false }); }
  }, [url]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}
