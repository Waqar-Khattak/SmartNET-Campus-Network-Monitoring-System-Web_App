import { useEffect, useRef } from 'react';

/**
 * Calls `callback` repeatedly at `delay` ms intervals.
 * Pass `delay = null` to pause.
 */
export function useInterval(callback, delay) {
  const saved = useRef(callback);

  useEffect(() => {
    saved.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delay === null) return;
    const id = setInterval(() => saved.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}
