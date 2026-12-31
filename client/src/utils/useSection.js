// src/utils/useSection.js
import { useCallback, useEffect, useState } from 'react';

/**
 * Loads what one part of a page shows. Keeps the last data while newer data loads,
 * so the page does not blink.
 * @param {Function} load - Returns a promise of the data. Wrap it in useCallback.
 */
export const useSection = (load) => {
  const [state, setState] = useState({ data: null, failed: false, loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    setState(previous => ({ ...previous, failed: false, loading: true }));
    load()
      .then(data => isCurrent && setState({ data, failed: false, loading: false }))
      .catch(() => isCurrent && setState({ data: null, failed: true, loading: false }));
    return () => { isCurrent = false; };
  }, [load, attempt]);

  const reload = useCallback(() => setAttempt(count => count + 1), []);
  return { ...state, reload };
};
